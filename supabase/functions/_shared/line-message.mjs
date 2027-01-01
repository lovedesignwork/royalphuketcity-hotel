// Shared by the deployed worker, offline tests and visual previews. No buttons/actions.
import { parsePhoneNumberFromString } from 'libphonenumber-js';
export const LINE_DEBOUNCE_MS = 5 * 60 * 1000;
export function evaluateDebounce(job, nowMs) {
  const chat = job.row_snapshot ?? job;
  const latestGuestTurn = chat.last_guest_turn;
  if (latestGuestTurn && chat.last_line_notified_turn === latestGuestTurn) return { skip: true };
  const last = Date.parse(chat.last_guest_at || chat.last_guest_message_at || chat.updated_at);
  const remaining = last + LINE_DEBOUNCE_MS - nowMs;
  return remaining > 0 ? { defer: true, retryAfterSeconds: Math.ceil(remaining / 1000) } : {};
}

export const brands = {
  hotel: { name: 'Royal Phuket City Hotel', senderName: 'Royal Phuket City', prefix: 'RPC', color: '#333333', tint: '#F7F4EF', logoBackground: '#333333' },
  yanlong: { name: 'Yan Long', senderName: 'Yan Long', prefix: 'YL', color: '#861D50', tint: '#FBF3F7', logoBackground: '#861D50' },
  twist: { name: 'TWIST Rooftop Restaurant & Bar', senderName: 'TWIST Rooftop', prefix: 'TW', color: '#7C3AED', tint: '#F6F2FC', logoBackground: '#7C3AED' },
  spa: { name: 'Royal Wellness Spa', senderName: 'Royal Wellness Spa', prefix: 'RWS', color: '#F5F0E6', tint: '#F8F4E9', headerText: '#594829' },
};
const messageSender = (brandKey, assetBase) => ({ name: brands[brandKey].senderName, iconUrl: `${assetBase}/${brandKey}-avatar.png` });
const text = (value, options = {}) => ({ type: 'text', text: String(value ?? '') || 'Not provided', size: 'sm', color: '#202937', wrap: true, ...options });
const box = (contents, options = {}) => ({ type: 'box', layout: 'vertical', contents, ...options });
const label = (value) => text(value.toUpperCase(), { size: 'xxs', color: '#78818C' });
const titleCase = (value) => String(value).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
export function inquiryBrand(job) {
  // The hotel contact form can explicitly address TWIST. Never guess from guest prose.
  return job.brand === 'hotel' && job.source_table === 'contact_submissions' && job.row_snapshot.inquiry_type === 'twist' ? 'twist' : job.brand;
}
export function phoneCountry(value) {
  const number = String(value || '').trim().replace(/^00/, '+');
  // Do not infer a country for local, incomplete or non-geographic numbers.
  if (!number.startsWith('+')) return null;
  const parsed = parsePhoneNumberFromString(number, { extract: false });
  return parsed?.isPossible() ? parsed.country || null : null;
}
function countryFlag(country) {
  return { type: 'image', url: `https://flagcdn.com/w40/${country.toLowerCase()}.png`, size: '18px', aspectRatio: '3:2', aspectMode: 'fit', flex: 0 };
}
function phoneLine(value) {
  const country = phoneCountry(value);
  const number = text(value || 'Phone not provided', { size: 'xs', color: '#637083', flex: 1 });
  return country ? box([
    countryFlag(country),
    number,
  ], { layout: 'horizontal', spacing: 'sm', alignItems: 'center' }) : number;
}
function chunks(value, length = 1400) {
  const result = [''];
  for (const char of String(value)) {
    if (result.at(-1).length + char.length > length) result.push('');
    result[result.length - 1] += char;
  }
  return result;
}
export function inquiryDetails(job) {
  const brand = brands[inquiryBrand(job)];
  if (!brand) throw new Error('unknown-brand');
  const r = job.row_snapshot;
  const reservation = job.source_table.endsWith('_reservations') || r.form_type === 'reservation';
  const category = reservation ? 'Reservation request' : titleCase(r.inquiry_type_label || r.inquiry_type || r.event_type || r.form_type || 'General inquiry');
  const reference = r.reference || `${brand.prefix}-${String(job.request_id).slice(0, 8).toUpperCase()}`;
  const details = [['Request', category]];
  for (const [name, value] of [
    ['Subject', r.subject], ['Date', r.date || r.reservation_date || r.event_date],
    ['Time · Phuket', r.time || r.reservation_time], ['Guests', r.guests ?? r.party_size ?? r.guest_count],
    ['Treatment / service', r.service], ['Occasion', r.occasion], ['Seating', r.seating_preference],
    ['Country', r.country], ['Payment', r.payment_status ? titleCase(r.payment_status) : null],
    ['Amount', r.amount != null ? `${Number(r.amount).toLocaleString('en-US', { maximumFractionDigits: 2 })} THB` : null],
  ]) if (value !== null && value !== undefined && value !== '') details.push([name, String(value)]);
  return { brand, reservation, category, reference, details,
    name: r.guest_name || r.name || [r.first_name, r.last_name].filter(Boolean).join(' ') || 'Guest',
    email: r.email, phone: r.phone,
    message: [r.message, r.special_requests].filter(Boolean).join('\n\n') || 'No additional message.',
    received: r.created_at && Number.isFinite(Date.parse(r.created_at)) ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(r.created_at)) : null,
  };
}
function messageLogo(brandKey, assetBase) {
  return {
    type: 'image', url: `${assetBase}/${brandKey}.png`, size: 'full',
    aspectRatio: brandKey === 'yanlong' || brandKey === 'twist' ? '4:1' : '5:2', aspectMode: 'fit',
  };
}

function messageHeader(brandKey, assetBase, heading, reference) {
  const brand = brands[brandKey];
  const color = brand.headerText || '#FFFFFF';
  const logo = box([messageLogo(brandKey, assetBase)], {
    width: '126px', flex: 0, ...(brand.logoBackground ? { backgroundColor: brand.logoBackground, cornerRadius: '4px' } : {}),
  });
  return box([logo, box([
    text(heading, { size: 'xxs', color, align: 'end' }),
    ...(reference ? [text(reference, { size: 'xs', color, weight: 'bold', align: 'end' })] : []),
  ], { spacing: 'sm', flex: 1 })], { layout: 'horizontal', spacing: 'lg', alignItems: 'center', backgroundColor: brand.color, paddingAll: '22px' });
}

function festiveHeader(eventName, assetBase) {
  const heading = eventName === 'Christmas Gala Dinner' ? ['Christmas', 'Gala Dinner'] : ['New Year’s', 'Eve 2027'];
  return box([
    box([messageLogo('twist', assetBase)], { width: '108px', flex: 0 }),
    box(heading.map((line) => text(line, { size: 'md', color: '#FFFFFF', weight: 'bold', align: 'end' })),
      { spacing: 'xs', flex: 1 }),
  ], { layout: 'horizontal', spacing: 'md', alignItems: 'center', backgroundColor: '#60063F', paddingAll: '16px' });
}

const regionNames = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' });
function whatsAppValue(value) {
  const country = phoneCountry(value);
  if (!country) return text(value, { flex: 4 });
  const name = regionNames.of(country);
  return box([
    text(value),
    box([
      countryFlag(country),
      text(name ? `${name} (${country})` : country, { size: 'xs', color: '#526171', flex: 1 }),
    ], { layout: 'horizontal', spacing: 'sm', alignItems: 'center' }),
  ], { spacing: 'xs', flex: 4 });
}
function detailRows(rows) {
  return rows.map(([name, value]) => box([
    text(name, { size: 'xs', color: '#616B7A', flex: 2 }),
    text(value, { size: 'sm', flex: 4 }),
  ], { layout: 'horizontal', spacing: 'md' }));
}

function festiveLineMessage(booking, assetBase) {
  const { status, reference, event_name, table_id, table_zone, guests, child_tickets,
    package_name, ticket_rate, amount_cents, guest_name, guest_email, guest_phone } = booking;
  if (status !== 'paid') throw new Error('unconfirmed-festive-payment');
  if (!Number.isSafeInteger(amount_cents) || amount_cents <= 0) throw new Error('invalid-festive-amount');
  const brand = brands.twist;
  const amount = new Intl.NumberFormat('en-TH', {
    style: 'currency', currency: 'THB', currencyDisplay: 'narrowSymbol', minimumFractionDigits: amount_cents % 100 ? 2 : 0,
  }).format(amount_cents / 100);
  const children = child_tickets ?? 0;
  const adults = guests - children;
  const tickets = child_tickets == null ? `${guests} ${guests === 1 ? 'guest' : 'guests'}` : [
    adults && `${adults} ${adults === 1 ? 'adult' : 'adults'}`,
    children && `${children} ${children === 1 ? 'child' : 'children'}`,
  ].filter(Boolean).join(' · ');
  const rows = [
    ['Table', table_zone ? `${table_id} · ${table_zone}` : table_id],
    ['Tickets', tickets],
    ...(package_name ? [['Package', package_name]] : []),
    ...(ticket_rate === 'early_bird' ? [['Buffet rate', 'Early Bird']] : []),
    ['Reference', reference],
  ];
  const body = box([
    box([
      box([text('Amount paid', { size: 'xs', weight: 'bold' }), text('Pay Solutions', { size: 'xxs', color: '#526171' })], { spacing: 'xs', flex: 3 }),
      text(amount, { size: 'xl', weight: 'bold', color: '#5924A6', align: 'end', flex: 4 }),
    ], { layout: 'horizontal', alignItems: 'center', spacing: 'sm', backgroundColor: brand.tint, cornerRadius: '6px', paddingAll: '12px' }),
    box(detailRows(rows), { spacing: 'sm' }),
    { type: 'separator', color: '#E6E8EB' },
    box([label('Guest'), text(guest_name, { size: 'md', weight: 'bold' }),
      text(guest_email || 'Email not provided', { size: 'xs', color: '#526171' }), phoneLine(guest_phone)], { spacing: 'xs' }),
  ], { spacing: 'lg', paddingAll: '20px' });
  return {
    type: 'flex',
    altText: `Paid TWIST booking · ${event_name} · Table ${table_id} · ${amount} · ${reference}`.slice(0, 400),
    sender: messageSender('twist', assetBase),
    contents: { type: 'bubble', size: 'giga', header: festiveHeader(event_name, assetBase), body },
  };
}

const replyLabel = { email: 'Reply by email', WhatsApp: 'Reply on WhatsApp', phone: 'Call the guest' };
function guestRows(data, method) {
  const guest = data || {};
  const rows = [];
  if (guest.name && !/^(?:guest|website guest|unknown|not provided)$/i.test(guest.name)) rows.push(['Name', guest.name]);
  for (const [key, title] of [['email', 'Email'], ['WhatsApp', 'WhatsApp'], ['phone', 'Phone']]) {
    if (guest[key]) rows.push([title, guest[key]]);
  }
  if (!rows.length) return [text('No guest information provided', { color: '#57606B' })];
  return [
    ...(method && guest[method] && replyLabel[method] ? [text(replyLabel[method], { weight: 'bold' })] : []),
    ...rows.map(([title, value]) => box([
      box([text(title, { size: 'xs', color: '#616B7A' })], { width: '62px', flex: 0 }),
      title === 'WhatsApp' ? whatsAppValue(value) : text(value, { flex: 4 }),
    ], { layout: 'horizontal', spacing: 'sm' })),
    ...(rows.length === 1 && rows[0][0] === 'Name' ? [text('No contact details provided', { color: '#57606B' })] : []),
  ];
}

function lisaChatSummary(job, assetBase) {
  const { brand, reference, received } = inquiryDetails(job);
  const { conversation_id, enquiry, response, status } = job.row_snapshot;
  if (!enquiry || !response || !status || !conversation_id) throw new Error('line-summary-unavailable');
  const accent = brand.headerText || brand.color;
  const body = box([
    box([label(`${job.row_snapshot.chat_channel || 'Website chat'} · Chatwoot #${conversation_id}`),
      text(brand.name, { size: 'lg', weight: 'bold', color: accent })], { spacing: 'sm' }),
    box([label('Guest enquiry'), text(enquiry)], { spacing: 'sm' }),
    box([label('Assistant reply'), text(response)], { spacing: 'sm' }),
    box([text(status, { weight: 'bold', color: accent }),
      ...guestRows(job.row_snapshot.guest_contact, job.row_snapshot.preferred)],
      { spacing: 'sm', paddingAll: '14px', backgroundColor: brand.tint, cornerRadius: '6px' }),
    text([reference, received && received + ' Phuket'].filter(Boolean).join(' · '), { size: 'xxs', color: '#667085' }),
  ], { spacing: 'lg', paddingAll: '22px' });
  return {
    type: 'flex', sender: messageSender(job.brand, assetBase),
    altText: `${brand.name} · Siriya (New) AI chat #${conversation_id} · ${status} · ${enquiry}`.slice(0, 380),
    contents: { type: 'bubble', size: 'giga', header: messageHeader(job.brand, assetBase, 'CHAT SUMMARY', 'Siriya (New) AI'), body },
  };
}

function lisaFollowUp(job, assetBase) {
  const d = inquiryDetails(job);
  const method = job.row_snapshot.follow_up_method;
  const reply = replyLabel[method];
  const contact = method === 'email' ? d.email : d.phone;
  if (!reply || !contact || !job.row_snapshot.message) throw new Error('invalid-follow-up');
  const body = box([
    box([label((job.row_snapshot.chat_channel || 'Website chat') + ' · Awaiting reply'), text(job.row_snapshot.subject || 'Guest follow-up', { size: 'lg', weight: 'bold' })], { spacing: 'sm' }),
    box([label('Guest request'), text(d.message)], { spacing: 'sm' }),
    ...detailRows(d.details.filter(([key]) => ['Date', 'Guests'].includes(key))),
    box([
      ...guestRows({ ...(job.row_snapshot.guest_contact ?? { name: d.name }), [method]: contact }, method),
    ], { spacing: 'sm', paddingAll: '16px', backgroundColor: d.brand.tint, cornerRadius: '6px' }),
    text([d.reference, d.received && d.received + ' Phuket'].filter(Boolean).join(' · '), { size: 'xxs', color: '#667085' }),
  ], { spacing: 'lg', paddingAll: '22px' });
  return {
    type: 'flex', sender: messageSender(job.brand, assetBase),
    altText: `${d.brand.name} · Siriya (New) AI follow-up · ${reply} · ${d.reference}`,
    contents: { type: 'bubble', size: 'giga', header: messageHeader(job.brand, assetBase, 'AUTOMATED ALERT', 'Handled by Siriya (New) AI'), body },
  };
}

export function inquiryLineMessage(job, assetBase) {
  if (!/^https:\/\//.test(assetBase)) throw new Error('invalid-logo-url');
  assetBase = assetBase.replace(/\/$/, '');
  if (job.source_table === 'rpc_guest_chats' && job.row_snapshot.chat_summary) return lisaChatSummary(job, assetBase);
  if (job.source_table === 'rpc_guest_chats' && job.row_snapshot.follow_up_method) return lisaFollowUp(job, assetBase);
  if (job.brand === 'twist' && job.source_table === 'twist_festive_bookings') return festiveLineMessage(job.row_snapshot, assetBase);
  const d = inquiryDetails(job);
  const brandKey = inquiryBrand(job);
  const messageChunks = chunks(d.message);
  const heading = job.source_table === 'rpc_guest_chats' ? 'LIVE CHAT' : 'NEW REQUEST';
  const header = messageHeader(brandKey, assetBase, heading, d.reference);
  const body = box([
    box([text(d.name, { size: 'lg', weight: 'bold' }), text(d.email || 'Email not provided', { size: 'xs', color: '#637083' }), phoneLine(d.phone)], { spacing: 'xs' }),
    box(d.details.map(([name, value]) => box([text(name, { size: 'xs', color: '#737B87', flex: 2 }), text(value, { size: 'sm', flex: 4 })], { layout: 'horizontal', spacing: 'md' })), { spacing: 'md', paddingAll: '18px', backgroundColor: d.brand.tint, cornerRadius: '6px' }),
    text(messageChunks[0]),
    ...(d.received ? [text(d.received, { size: 'xxs', color: '#78818C' })] : []),
  ], { spacing: 'xl', paddingAll: '22px' });
  const bubbles = [{ type: 'bubble', size: 'giga', header, body }, ...messageChunks.slice(1).map((chunk, i) => ({ type: 'bubble', size: 'giga', body: box([label(d.brand.name), text(`${d.reference} · note ${i + 2}/${messageChunks.length}`, { weight: 'bold' }), text(chunk)], { paddingAll: '22px', spacing: 'lg' }) }))];
  const result = { type: 'flex', altText: `${d.brand.name} · ${d.category} · ${d.name}`.slice(0, 400), sender: messageSender(brandKey, assetBase), contents: bubbles.length === 1 ? bubbles[0] : { type: 'carousel', contents: bubbles } };
  if (bubbles.length > 12 || new TextEncoder().encode(JSON.stringify(result.contents)).length > (bubbles.length === 1 ? 30000 : 50000)) throw new Error('message-too-large');
  return result;
}
