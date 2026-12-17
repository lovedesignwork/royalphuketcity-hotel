import { reviewPushes } from './review-flex.mjs';
import { normalizeReview, routeEvent } from './review-google.mjs';

// Pub/Sub can wake the receiver even when it has no usable review resource name.
// Only managed Google API responses can create a deliverable review.
export async function ingestReviewSignal(sql, routes, subscription, data, messageId, api) {
  const event = routeEvent(data, routes, subscription);
  if (event) {
    await recordReview(sql, event.route, event.id, 'push', messageId);
    return [event];
  }
  const targets = routes.filter((r) => r.subscription === subscription);
  await Promise.all(targets.map(async (route) => {
    const page = await api.read(route, {});
    for (const raw of page.reviews ?? []) {
      const review = normalizeReview(raw, raw.reviewId, route);
      if (Date.parse(review.createTime) <= new Date(route.activated_at).getTime()) continue;
      await recordReview(sql, route, raw.reviewId, 'push', messageId, review);
    }
  }));
  return targets.map((route) => ({ route, id: null }));
}

/** @param {string|null} messageId */
export async function recordReview(db, route, id, path, messageId = null, review = null) {
  if (!/^[\w-]+$/.test(id)) throw Error('invalid-review-id');
  const silent = review && Date.parse(review.createTime) <= new Date(route.activated_at).getTime();
  // Duplicate signals may hydrate an unreadable push, but may never replace a prepared review.
  await db`insert into rpc_reviews.job(binding_id,brand,location,review_id,first_path,message_id,created_at,review,stage)
    values(${route.id},${route.brand},${route.location},${id},${path},${messageId},${review?.createTime ?? null},
    ${review && !silent ? db.json(review) : null},${silent ? 'silent' : review ? 'prepare' : 'fetch'})
    on conflict(brand,location,review_id) do update set review=excluded.review, created_at=excluded.created_at,
    stage=excluded.stage where rpc_reviews.job.stage='fetch' and rpc_reviews.job.lease is null
    and rpc_reviews.job.binding_id=excluded.binding_id and excluded.created_at is not null`;
}

export async function scanPage(sql, route, list) {
  return sql.begin(async (tx) => {
    const [state] =
      await tx`select * from rpc_reviews.activation where binding_id=${route.id} for update skip locked`;
    if (!state) return false;
    let page;
    try {
      page = await list(route, { page: state.scan_token });
    } catch (e) {
      // An expired token invalidates this scan. The next pass starts at page one.
      if (state.scan_token && e.message === 'google-400') {
        await tx`update rpc_reviews.activation set scan_token=null,last_scan_error='expired-page-token' where binding_id=${route.id}`;
        return false;
      }
      throw e;
    }
    if (!Array.isArray(page.reviews ?? []) || (page.nextPageToken && page.nextPageToken === state.scan_token))
      throw Error('invalid-review-page');
    for (const raw of page.reviews ?? []) {
      const review = normalizeReview(raw, raw.reviewId, route);
      await recordReview(
        tx,
        { ...route, activated_at: state.activated_at },
        raw.reviewId,
        'backup',
        null,
        review,
      );
    }
    await tx`update rpc_reviews.activation set scan_token=${page.nextPageToken || null},last_scan_error=null,
      scan_at=case when ${!page.nextPageToken} then now() else scan_at end,
      baseline_at=case when ${!page.nextPageToken} then coalesce(baseline_at,now()) else baseline_at end
      where binding_id=${route.id}`;
    return Boolean(page.nextPageToken);
  });
}

/** @param {string|null} reviewId */
export async function claim(sql, route, reviewId = null) {
  const [job] =
    await sql`update rpc_reviews.job j set lease=gen_random_uuid(),available_at=now()+interval '3 minutes'
    from (select j.id from rpc_reviews.job j join rpc_reviews.activation a on a.binding_id=j.binding_id
      where j.binding_id=${route.id} and j.stage not in ('done','silent','attention')
      and (a.baseline_at is not null or j.stage='fetch') and j.available_at<=now()
      and (${reviewId}::text is null or j.review_id=${reviewId})
      order by j.available_at,j.detected_at for update of j skip locked limit 1) q
    where j.id=q.id returning j.*`;
  return job;
}

// Commit the exact request before first use. A lease only coordinates workers. The retry key
// protects a request if the process dies after the provider accepts and before Postgres commits.
export async function runJob(sql, route, job, api) {
  const guarded = async (fn) =>
    sql.begin(async (tx) => {
      const [current] =
        await tx`select j.* from rpc_reviews.job j join rpc_reviews.activation a on a.binding_id=j.binding_id
      where j.id=${job.id} and j.lease=${job.lease} and j.available_at>now() for update of j,a`;
      if (!current) throw Error('lease-lost');
      return fn(tx, current);
    });
  const finish = async (tx, stage, delay = 0, code = null) => {
    await tx`update rpc_reviews.job set stage=${stage},lease=null,available_at=now()+${delay}*interval '1 second',last_error=${code} where id=${job.id}`;
  };
  try {
    if (job.stage === 'fetch') {
      const review = normalizeReview(await api.read(route, { id: job.review_id }), job.review_id, route);
      await guarded(async (tx) => {
        const silent = Date.parse(review.createTime) <= new Date(route.activated_at).getTime();
        await tx`update rpc_reviews.job set review=${silent ? null : tx.json(review)},created_at=${review.createTime} where id=${job.id}`;
        await finish(tx, silent ? 'silent' : 'prepare');
      });
      return;
    }
    if (job.stage === 'prepare' || job.stage === 'translate') {
      const followup = job.stage === 'translate';
      let translation,
        needs = false;
      try {
        translation = await api.translate(job.review.comment);
      } catch {
        if (followup) throw Error('translation-unavailable');
        needs = true;
      }
      if (followup && translation.englishOnly) {
        await guarded((tx) => finish(tx, 'done'));
        return;
      }
      const pushes = reviewPushes(route.brand, job.review, translation, followup ? 'translation' : 'review');
      await guarded(async (tx) => {
        const [{ n }] =
          await tx`select coalesce(max(part),0) as n from rpc_reviews.push where job_id=${job.id}`;
        for (let i = 0; i < pushes.length; i++) {
          const body = JSON.stringify({ to: route.group_id, messages: pushes[i] });
          await tx`insert into rpc_reviews.push(job_id,part,body) values(${job.id},${Number(n) + i + 1},${body})`;
        }
        await tx`update rpc_reviews.job set followup_needed=${needs} where id=${job.id}`;
        await finish(tx, followup ? 'followup' : 'deliver');
      });
      return;
    }
    const connection = await api.connection(route);
    // Start the uncertainty clock in a committed transaction before any network side effect.
    const push = await guarded(async (tx, current) => {
      const [p] =
        await tx`select * from rpc_reviews.push where job_id=${job.id} and accepted_at is null order by part limit 1`;
      if (!p) {
        await finish(tx, current.followup_needed ? 'translate' : 'done', current.followup_needed ? 60 : 0);
        return null;
      }
      if (p.first_attempt && Date.now() - new Date(p.first_attempt).getTime() >= 23 * 3600000) {
        await finish(tx, 'attention', 0, 'retry-window');
        return null;
      }
      if (JSON.parse(p.body).to !== route.group_id) throw Error('route-changed');
      await tx`update rpc_reviews.push set first_attempt=coalesce(first_attempt,clock_timestamp()) where retry_key=${p.retry_key}`;
      return p;
    });
    if (!push) return;
    const receipt = await api.push(connection, push);
    await guarded(async (tx) => {
      await tx`update rpc_reviews.push set accepted_at=clock_timestamp(),receipt=${receipt} where retry_key=${push.retry_key}`;
      await finish(tx, job.stage);
    });
  } catch (e) {
    if (e.message === 'lease-lost') return;
    const permanent = /^(route-changed|design-changed|line-4(?!08|09|29)\d\d)$/.test(e.message);
    const code = /^(route-changed|design-changed|line-\d{3}|google-\d{3}|translation-unavailable)$/.test(
      e.message,
    )
      ? e.message
      : 'retry-required';
    await guarded((tx) => finish(tx, permanent ? 'attention' : job.stage, 60, code));
  }
}

export async function sendFrozen(token, push, fetcher = fetch) {
  const response = await fetcher('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      'X-Line-Retry-Key': push.retry_key,
    },
    body: push.body,
    signal: AbortSignal.timeout(10000),
  });
  const receipt =
    response.status === 409
      ? response.headers.get('x-line-accepted-request-id')
      : response.ok
        ? response.headers.get('x-line-request-id')
        : null;
  if (!receipt) throw Error('line-' + response.status);
  return receipt;
}
