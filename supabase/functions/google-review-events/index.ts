import postgres from 'npm:postgres@3.4.7';
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@5.10.0';
import { createHash, timingSafeEqual } from 'node:crypto';
import { brandConnection } from '../_shared/line-delivery.mjs';
import { listings, matchesManagedProfile, reviewPushes, splitReview } from '../_shared/review-flex.mjs';
import { samplePayloads, previewCode } from '../_shared/review-samples.mjs';
import { ownerToken, googleReviews, translateReview } from '../_shared/review-google.mjs';
import { ingestReviewSignal, scanPage, claim, runJob, sendFrozen } from '../_shared/review-worker.mjs';

const env = Deno.env.toObject();
const endpoint = env.SUPABASE_URL + '/functions/v1/google-review-events/push';
const db = postgres(env.SUPABASE_DB_URL, { max: 2, prepare: false, idle_timeout: 10, connect_timeout: 8 });
const jwks = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
type Brand = keyof typeof listings;
type Route = {
  brand: Brand;
  account: string;
  location: string;
  place_id: string;
  subscription: string;
  topic: string;
  email: string;
};
type Bound = Omit<Route, 'email' | 'topic'> & {
  id: string;
  bot_id: string;
  bot_name: string;
  group_id: string;
  group_name: string;
  design: string;
  activated_at: Date;
  baseline_at: Date | null;
};
const config = (): Route[] => JSON.parse(env.GBP_ROUTES_JSON || '[]');
function authorized(req: Request, secret: string) {
  return Boolean(
    secret &&
      timingSafeEqual(BufferHash(req.headers.get('authorization') || ''), BufferHash('Bearer ' + secret)),
  );
}
function BufferHash(s: string) {
  return createHash('sha256').update(s).digest();
}
function bookingConnection(brand: string) {
  if (!Object.hasOwn(listings, brand)) throw Error('unknown-brand');
  const conn = brandConnection(env, brand);
  if (!conn || !/^C[\da-f]{32}$/.test(conn.recipient)) throw Error('invalid-group');
  return conn;
}
async function identity(brand: string) {
  const conn = bookingConnection(brand);
  const get = async (path: string) => {
    const r = await fetch('https://api.line.me/v2/bot/' + path, {
      headers: { Authorization: 'Bearer ' + conn.token },
      signal: AbortSignal.timeout(7000),
    });
    if (!r.ok) throw Error('identity-unavailable');
    return r.json();
  };
  const [b, g] = await Promise.all([get('info'), get('group/' + conn.recipient + '/summary')]);
  if (!b.userId || !b.displayName || g.groupId !== conn.recipient || !g.groupName)
    throw Error('invalid-identity');
  return { bot_id: b.userId, bot_name: b.displayName, group_id: g.groupId, group_name: g.groupName };
}
const design = (brand: string) =>
  hash(JSON.stringify(samplePayloads(brand)) + reviewPushes.toString() + splitReview.toString());
async function previewIdentity(brand: string, line: Awaited<ReturnType<typeof identity>>) {
  const descriptor = {
    bot_name: line.bot_name,
    group_name: line.group_name,
    destinationRef: hash(line.bot_id + '|' + line.group_id).slice(0, 16),
  };
  return { ...descriptor, previewCode: await previewCode(brand, descriptor) };
}
async function verified(brand: string) {
  const routes = config(),
    found = routes.filter((r) => r.brand === brand);
  if (found.length !== 1) throw Error('location-unconfigured');
  const r = found[0];
  if (
    !Object.hasOwn(listings, brand) ||
    !/^accounts\/\d+$/.test(r.account) ||
    !/^locations\/\d+$/.test(r.location) ||
    !r.place_id ||
    routes.filter((c) => c.location === r.location).length !== 1
  )
    throw Error('invalid-binding');
  const token = await ownerToken(env);
  const get = async (url: string) => {
    const res = await fetch(url, {
      headers: { Authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw Error('google-' + res.status);
    return res.json();
  };
  const [location, setting, line] = await Promise.all([
    get(
      'https://mybusinessbusinessinformation.googleapis.com/v1/' +
        r.location +
        '?readMask=name,title,metadata',
    ),
    get('https://mybusinessnotifications.googleapis.com/v1/' + r.account + '/notificationSetting'),
    identity(brand),
    googleReviews(token, r), // Verify the managed account/location pair can actually read reviews.
  ]);
  if (
    location.name !== r.location ||
    location.metadata?.placeId !== r.place_id ||
    !matchesManagedProfile(brand, {
      place_id: r.place_id,
      title: location.title,
      location: location.name,
      maps: location.metadata?.mapsUri,
    }) ||
    setting.name !== r.account + '/notificationSetting' ||
    setting.pubsubTopic !== r.topic ||
    !setting.notificationTypes?.includes('NEW_REVIEW')
  )
    throw Error('location-or-setting-mismatch');
  const binding = { ...r, ...line, design: design(brand) };
  return {
    binding,
    preview: await previewIdentity(brand, line),
    title: location.title,
    listing: listings[r.brand][1],
    approval: hash(JSON.stringify(binding)),
  };
}
async function active() {
  return db<
    Bound[]
  >`select b.*,a.activated_at,a.baseline_at from rpc_reviews.activation a join rpc_reviews.binding b on b.id=a.binding_id order by b.brand`;
}
function services() {
  let token: Promise<string> | undefined;
  return {
    read: async (route: Bound, options: { id?: string; page?: string }) =>
      googleReviews(await (token ??= ownerToken(env)), route, options),
    translate: (comment: string) => translateReview(comment, env),
    connection: async (route: Bound) => {
      if (design(route.brand) !== route.design) throw Error('design-changed');
      const match = config().find((r) => r.brand === route.brand);
      if (
        !match ||
        (['account', 'location', 'place_id', 'subscription'] as const).some((k) => match[k] !== route[k])
      )
        throw Error('route-changed');
      const ids = await identity(route.brand);
      if ((['bot_id', 'bot_name', 'group_id', 'group_name'] as const).some((k) => ids[k] !== route[k]))
        throw Error('route-changed');
      return bookingConnection(route.brand).token;
    },
    push: sendFrozen,
  };
}
async function drain(route: Bound, api: ReturnType<typeof services>, end: number, id: string | null = null) {
  while (Date.now() < end) {
    const j = await claim(db, route, id);
    if (!j) break;
    await runJob(db, route, j, api);
  }
}
async function backup() {
  const routes = await active(),
    api = services();
  await Promise.all(
    routes.map(async (r) => {
      const end = Date.now() + 47000;
      try {
        // Bound each invocation. A committed page token survives timeouts and restarts.
        for (let n = 0; n < 15 && Date.now() < end; n++) if (!(await scanPage(db, r, api.read))) break;
      } catch {
        await db`update rpc_reviews.activation set last_scan_error='scan-deferred' where binding_id=${r.id}`;
      }
      await drain(r, api, Date.now() + 18000);
    }),
  );
  return Response.json({ active: routes.length });
}
async function receive(req: Request) {
  const bearer = req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!bearer) return new Response(null, { status: 401 });
  let email;
  try {
    const { payload } = await jwtVerify(bearer, jwks, {
      issuer: ['accounts.google.com', 'https://accounts.google.com'],
      audience: endpoint,
      algorithms: ['RS256'],
      requiredClaims: ['iat', 'exp', 'email', 'sub'],
    });
    if (payload.email_verified !== true || !config().some((r) => r.email === payload.email)) throw Error();
    email = payload.email;
  } catch {
    return new Response(null, { status: 401 });
  }
  const envelope = await req.json(),
    subscription = envelope.subscription;
  if (!config().some((r) => r.email === email && r.subscription === subscription))
    return new Response(null, { status: 403 });
  const message = envelope.message;
  if (typeof message?.messageId !== 'string' || !message.messageId) return new Response(null, { status: 400 });
  let data: { type?: string; nonce?: string } = {};
  try {
    const decoded = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(message.data), (c) => c.charCodeAt(0))));
    if (decoded && typeof decoded === 'object') data = decoded;
  } catch {
    // A signed envelope is sufficient to check our own locations, as in Blue Sea's webhook.
  }
  if (data.type === 'RPC_REVIEW_CONNECTION_TEST' && data.nonce && /^[0-9a-f-]{36}$/.test(data.nonce)) {
    await db`insert into rpc_reviews.probe(nonce,subscription,message_id) values(${data.nonce},${subscription},${message.messageId}) on conflict do nothing`;
    return new Response(null, { status: 204 });
  }
  const api = services();
  const work = await ingestReviewSignal(db, await active(), subscription, data, message.messageId, api);
  const end = Date.now() + 40000;
  await Promise.all(work.map(({ route, id }) => drain(route, api, end, id)));
  // If Google reported a review before it became readable, let Pub/Sub retry too.
  const [pending] = await db`select exists(select 1 from rpc_reviews.job
    where message_id=${message.messageId} and stage in ('fetch','prepare','deliver')
    and detected_at > now() - interval '5 minutes') as retry`;
  if (pending.retry) return new Response(null, { status: 503 });
  return new Response(null, { status: 204 });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  const op = new URL(req.url).pathname.split('/').pop();
  try {
    if (op === 'push') return await receive(req);
    const admin = authorized(req, env.GBP_ADMIN_SECRET);
    if (op === 'backup' && (admin || authorized(req, env.LINE_WORKER_SECRET))) return await backup();
    if (!admin) return new Response(null, { status: 401 });
    if (op === 'health') {
      const routes = await active();
      const queue = await db`select stage,count(*)::int from rpc_reviews.job group by stage`;
      return Response.json({ active: routes.length, queue });
    }
    if (op === 'identity') {
      const results = [];
      for (const brand of Object.keys(listings)) {
        results.push({ brand, ...(await previewIdentity(brand, await identity(brand))) });
      }
      return Response.json(results);
    }
    if (op === 'validate') {
      const validated = [];
      for (const brand of Object.keys(listings)) {
        const conn = bookingConnection(brand);
        for (const pushes of samplePayloads(brand))
          for (const messages of pushes) {
            const reply = await fetch('https://api.line.me/v2/bot/message/validate/push', {
              method: 'POST',
              headers: { Authorization: 'Bearer ' + conn.token, 'Content-Type': 'application/json' },
              body: JSON.stringify({ messages }),
              signal: AbortSignal.timeout(8000),
            });
            if (!reply.ok) return Response.json({ brand, status: reply.status }, { status: 422 });
          }
        validated.push(brand);
      }
      return Response.json({ validated });
    }
    const input = await req.json();
    if (op === 'probe') {
      const [trace] =
        await db`select nonce,message_id,received_at,subscription from rpc_reviews.probe where nonce=${input.nonce}`;
      return Response.json(trace || null);
    }
    if (op === 'test-plan' || op === 'test-send') {
      const { binding, preview } = await verified(input.brand);
      const sample = samplePayloads(input.brand)[input.sample];
      if (!sample || sample.length !== 1) throw Error('invalid-sample');
      const body = JSON.stringify({ to: binding.group_id, messages: sample[0] });
      const approval = hash(JSON.stringify(binding) + body);
      if (op === 'test-plan')
        return Response.json({
          approval,
          brand: binding.brand,
          bot: binding.bot_name,
          group: binding.group_name,
          payloadHash: hash(JSON.stringify(sample[0])),
        });
      if (
        input.authorizeTest !== true ||
        input.approval !== approval ||
        input.previewCode !== preview.previewCode
      )
        return new Response(null, { status: 403 });
      // The same approved sample always uses the same request. Concurrent calls share its key.
      await db`insert into rpc_reviews.sample_push(approval,binding,body) values(${approval},${db.json(binding)},${body}) on conflict do nothing`;
      const [p] = await db`select * from rpc_reviews.sample_push where approval=${approval}`;
      if (p.receipt) return Response.json({ receipt: p.receipt, observed: p.accepted_at });
      if (p.attention || Date.now() - new Date(p.first_attempt).getTime() >= 23 * 3600000) {
        await db`update rpc_reviews.sample_push set attention=true where approval=${approval}`;
        return Response.json({ reconciliation: true }, { status: 409 });
      }
      const receipt = await sendFrozen(bookingConnection(binding.brand).token, p);
      const [result] =
        await db`update rpc_reviews.sample_push set receipt=${receipt},accepted_at=coalesce(accepted_at,clock_timestamp())
        where approval=${approval} returning receipt,accepted_at as observed`;
      return Response.json(result);
    }
    if (op === 'binding' || op === 'activate') {
      const result = await verified(input.brand);
      if (op === 'binding') return Response.json(result);
      if (
        input.approval !== result.approval ||
        input.previewCode !== result.preview.previewCode ||
        input.authorizeProduction !== true
      )
        return new Response(null, { status: 403 });
      const b = result.binding;
      const [probe] =
        await db`select nonce from rpc_reviews.probe where nonce=${input.nonce} and subscription=${b.subscription}`;
      if (!probe) throw Error('missing-transport-proof');
      await db.begin(async (tx) => {
        const [row] =
          await tx`insert into rpc_reviews.binding(brand,account,location,place_id,bot_id,bot_name,group_id,group_name,subscription,design)
        values(${b.brand},${b.account},${b.location},${b.place_id},${b.bot_id},${b.bot_name},${b.group_id},${b.group_name},${b.subscription},${b.design}) returning id`;
        await tx`insert into rpc_reviews.activation(binding_id,brand,location) values(${row.id},${b.brand},${b.location})`;
      });
      return await backup();
    }
    return new Response(null, { status: 404 });
  } catch {
    return Response.json({ error: 'Review operation unavailable' }, { status: 503 });
  }
});
