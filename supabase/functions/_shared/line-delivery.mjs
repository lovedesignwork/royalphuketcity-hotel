export { LINE_DEBOUNCE_MS, evaluateDebounce } from './line-message.mjs';
import { brands, inquiryLineMessage, evaluateDebounce } from './line-message.mjs';

export function brandConnection(env, brand) {
  const prefix = `LINE_${brand.toUpperCase()}`;
  const token = env[`${prefix}_CHANNEL_ACCESS_TOKEN`] || env.LINE_CHANNEL_ACCESS_TOKEN;
  const recipient = env[`${prefix}_RECIPIENT_ID`] || env.LINE_RECIPIENT_ID;
  return token && /^[UCR][a-f0-9]{32}$/i.test(recipient || '') ? { token, recipient } : null;
}

// Lisa uses the hotel's verified group across all four websites. Never fall
// back to a brand's unrelated booking destination for guest contact details.
export async function lisaDestination(env, fetcher = fetch) {
  const token = env.LINE_CHANNEL_ACCESS_TOKEN;
  const recipient = env.LINE_RECIPIENT_ID;
  if (!token || !/^C[a-f0-9]{32}$/i.test(recipient || '')) return { ok: false };
  const get = async (path) => {
    const response = await fetcher('https://api.line.me/v2/bot/' + path, {
      headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(6000),
    });
    return response.ok ? response.json() : {};
  };
  const [bot, group] = await Promise.all([get('info'), get(`group/${recipient}/summary`)]);
  // LINE_EXPECTED_BOT_ID belongs to the old incoming webhook. Pin the current
  // DirectLine sender and recipient together, independently of that webhook.
  const digest = async (value) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))
    .map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const pair = await digest(`${bot.userId}:${recipient}`);
  const botVerified = !!bot.userId && bot.displayName === 'DirectLine' && pair === env.LINE_LISA_DESTINATION_SHA256;
  const groupVerified = group.groupId === recipient && group.groupName === 'RPC Notification'
    && group.groupName === env.LINE_EXPECTED_GROUP_NAME;
  return { ok: botVerified && groupVerified, botVerified, groupVerified, bot: bot.displayName, group: group.groupName,
    ...(!env.LINE_LISA_DESTINATION_SHA256 && bot.userId && groupVerified ? { pair, groupFingerprint: await digest(recipient) } : {}) };
}

export async function pushLine(job, token, fetcher = fetch) {
  const response = await fetcher('https://api.line.me/v2/bot/message/push', {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'X-Line-Retry-Key': job.id },
    body: JSON.stringify({ to: job.recipient, messages: job.payload }), signal: AbortSignal.timeout(12000),
  });
  const receipt = response.status === 409 ? response.headers.get('x-line-accepted-request-id') : response.ok ? response.headers.get('x-line-request-id') : null;
  if (!receipt) throw new Error(`line-${response.status}`);
  return receipt;
}

async function summarize(job, fetcher) {
  const response = await fetcher('https://royalphuketcity.com/api/chatwoot/summary', {
    method: 'POST', headers: { 'x-line-job': job.id, authorization: `Bearer ${job.lease}` },
    redirect: 'error', signal: AbortSignal.timeout(23000),
  });
  if (!response.ok) throw new Error('line-summary-unavailable');
  const result = await response.json();
  if (response.status === 202 && result.defer && Number.isInteger(result.retryAfterSeconds)) return result;
  if (response.status === 200 && result.skip === true) return { skip: true };
  const { enquiry, response: answer, status, guest_contact, preferred, latestGuestTurn } = result;
  if (![enquiry, answer, status].every(v => typeof v === 'string' && v.trim() && v.length <= 1000)) {
    throw new Error('line-summary-unavailable');
  }
  return { enquiry, response: answer, status, guest_contact, preferred, latestGuestTurn };
}

export async function deliverLine(db, env, fetcher = fetch) {
  const configured = Object.keys(brands).filter((brand) => brandConnection(env, brand));
  if (!configured.length) return { configured: false, sent: 0, failed: 0 };
  let sent = 0, failed = 0;
  const deadline = Date.now() + 42000;
  for (let i = 0; i < 12 && Date.now() < deadline; i++) {
    const { data, error } = await db.rpc('claim_brand_line', { p_brands: configured });
    if (error) throw new Error('line-queue-unavailable');
    let job = data?.[0];
    if (!job) break;
    try {
      const lisa = job.source_table === 'rpc_guest_chats';
      let turn = job.row_snapshot?.last_guest_turn;
      if (lisa && job.row_snapshot?.chat_summary && !job.payload) {
        let result = evaluateDebounce(job, Date.now());
        if (!result.defer && !result.skip) result = await summarize(job, fetcher);
        if (result.defer || result.skip) {
          const lease = { p_id: job.id, p_lease: job.lease };
          const { error } = result.defer
            ? await db.rpc('defer_brand_line', { ...lease, p_delay_seconds: result.retryAfterSeconds })
            : await db.rpc('finish_brand_line', { ...lease, p_provider_id: 'skipped', p_error: null });
          if (error) throw new Error('line-receipt-save-failed');
          continue;
        }
        turn = result.latestGuestTurn ?? turn;
        job = { ...job, row_snapshot: { ...job.row_snapshot, ...result } };
      }
      if (lisa && !(await lisaDestination(env, fetcher)).ok) throw new Error('line-destination-unverified');
      const connection = lisa ? { token: env.LINE_CHANNEL_ACCESS_TOKEN, recipient: env.LINE_RECIPIENT_ID } : brandConnection(env, job.brand);
      if (!connection) throw new Error('line-not-configured');
      if (!job.payload) {
        const { data: prepared, error: prepareError } = await db.rpc('prepare_brand_line', {
          p_id: job.id, p_lease: job.lease,
          p_payload: [inquiryLineMessage(job, env.LINE_ASSET_BASE_URL || `${env.SUPABASE_URL}/storage/v1/object/public/line-brand-assets`)],
          p_recipient: connection.recipient,
        });
        if (prepareError || !prepared?.[0]) throw new Error('line-prepare-failed');
        job = prepared[0];
      }
      // A configured destination change must never redirect a retry containing guest data.
      if (job.recipient !== connection.recipient) throw new Error('line-recipient-changed');
      const receipt = await pushLine(job, connection.token, fetcher);
      if (lisa && turn) {
        const { error } = await db.rpc('mark_guest_chat_line_notified', { p_chat_id: job.request_id.split(':')[0], p_turn: turn });
        if (error) throw new Error('line-receipt-save-failed');
      }
      const { error: finishError } = await db.rpc('finish_brand_line', { p_id: job.id, p_lease: job.lease, p_provider_id: receipt, p_error: null });
      if (finishError) throw new Error('line-receipt-save-failed');
      sent++;
    } catch (error) {
      failed++;
      const code = /^(line-\d{3}|line-summary-unavailable|line-destination-unverified|line-not-configured|line-prepare-failed|line-receipt-save-failed|line-recipient-changed|message-too-large)$/.test(error.message) ? error.message : 'delivery-uncertain';
      const { error: finishError } = await db.rpc('finish_brand_line', { p_id: job.id, p_lease: job.lease, p_provider_id: null, p_error: code });
      // No guest details, tokens, or provider response bodies in logs.
      console.error('LINE notification deferred', { id: job.id, code, receiptSaved: !finishError });
      if (finishError) break;
    }
  }
  return { configured: true, sent, failed };
}
