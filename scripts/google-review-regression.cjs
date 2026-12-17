const test = require('node:test');
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { PGlite } = require('@electric-sql/pglite');
const modules = Promise.all(
  ['review-worker', 'review-flex', 'review-google', 'review-samples'].map(
    (f) => import('../supabase/functions/_shared/' + f + '.mjs'),
  ),
);
const route = {
  id: 'ca571385-278d-4def-9a0e-954334d751ef',
  brand: 'hotel',
  account: 'accounts/1',
  location: 'locations/2',
  group_id: 'C' + '0'.repeat(32),
  activated_at: '2025-01-01T00:00:00Z',
  subscription: 'projects/sample/subscriptions/reviews',
};
const raw = (id, comment = 'Hello', createTime = '2025-02-01T10:00:00Z') => ({
  reviewId: id,
  starRating: 'FIVE',
  createTime,
  comment,
  reviewer: { displayName: 'Example' },
});
async function fixture() {
  const db = new PGlite();
  const migration = await readFile(
    'supabase/migrations/20261125031454_google_review_notifications.sql',
    'utf8',
  );
  await db.exec('create role anon;create role authenticated;create role service_role;');
  // Execute the production PostgreSQL schema. Supabase Vault and pg_cron are deployment facilities.
  await db.exec(migration.split('create function rpc_reviews.wake')[0] + 'commit;');
  const adapt = (conn) => {
    const tagged = async (strings, ...args) =>
      (
        await conn.query(
          strings.reduce((s, p, i) => s + (i ? '$' + i : '') + p, ''),
          args,
        )
      ).rows;
    tagged.json = (x) => JSON.stringify(x);
    tagged.begin = (fn) => db.transaction((tx) => fn(adapt(tx)));
    return tagged;
  };
  const sql = adapt(db);
  await sql`insert into rpc_reviews.binding(id,brand,account,location,place_id,bot_id,bot_name,group_id,group_name,subscription,design)
   values(${route.id},'hotel','accounts/1','locations/2','sample','bot','Sample',${route.group_id},'Sample',${route.subscription},'sample')`;
  await sql`insert into rpc_reviews.activation(binding_id,brand,location,activated_at) values(${route.id},'hotel','locations/2',${route.activated_at})`;
  return { db, sql };
}
test('lossless multilingual Flex payloads respect card, byte and push limits', async () => {
  const [, flex, , { samples }] = await modules;
  const original = 'ภาษาไทย 中文 Café e\u0301 𠮷\r\n\n'.repeat(3600),
    english = 'Complete English paragraph.\n\n'.repeat(2500);
  for (const sample of [
    ...samples,
    { ...samples[2], comment: original, translation: { englishOnly: false, english } },
  ]) {
    const all = flex.reviewPushes(sample.brand, sample, sample.translation);
    const actual = {};
    for (const messages of all) {
      assert.ok(messages.length <= 5);
      for (const message of messages) {
        assert.ok(!Object.hasOwn(message, 'quickReply'));
        const cards = message.contents.type === 'bubble' ? [message.contents] : message.contents.contents;
        assert.ok(cards.length <= 12);
        assert.ok(Buffer.byteLength(JSON.stringify(message.contents)) <= 50000);
        for (const card of cards) {
          assert.ok(Buffer.byteLength(JSON.stringify(card)) <= 30000);
          assert.ok(!JSON.stringify(card).includes('"action":'));
          for (const part of card.body.contents.slice(1).filter((item) => item.type === 'box')) {
            const label = part.contents.length === 2 ? part.contents[0].text : 'unlabeled';
            actual[label] = (actual[label] || '') + part.contents.at(-1).text;
          }
        }
      }
    }
    assert.equal(actual.Original ?? actual.unlabeled, sample.comment || 'No written review.');
    if (sample.translation.englishOnly === false)
      assert.equal(actual['English translation'], sample.translation.english);
    if (sample.comment === original) assert.ok(all.length > 1);
  }
});
test('review header pairs each numeric score with its stars and uses local time without a suffix', async () => {
  const [, flex, , { samples }] = await modules;
  for (let rating = 1; rating <= 5; rating++) {
    const sample = { ...samples[0], rating };
    const card = flex.reviewPushes('hotel', sample, sample.translation)[0][0].contents;
    const [logo, score] = card.header.contents;
    assert.equal(card.header.layout, 'horizontal');
    assert.ok(logo.contents[0].url.endsWith('/hotel.png'));
    assert.equal(score.contents[0].text, rating + ' / 5');
    assert.ok(score.contents[1].url.endsWith('/review-stars-' + rating + '.png'));
    const [row, review] = card.body.contents;
    const [name, stamp] = row.contents;
    assert.equal(row.layout, 'horizontal');
    assert.equal(name.text, sample.reviewer);
    assert.equal(name.size, '15.2px');
    assert.deepEqual(stamp.contents.map((part) => part.text), ['24 Nov 2026', '18:35']);
    assert.deepEqual(review.contents.map((part) => part.text), [sample.comment]);
    assert.doesNotMatch(JSON.stringify(card), /Fictional sample|GMT\+7/);
  }
});
test('Google event requires matching account, location and subscription; ignores edits', async () => {
  const [, , { routeEvent }] = await modules;
  const data = {
    type: 'NEW_REVIEW',
    reviewName: 'accounts/1/locations/2/reviews/review-1',
    locationName: 'locations/2',
  };
  assert.equal(routeEvent(data, [route], route.subscription).id, 'review-1');
  assert.equal(routeEvent({ ...data, type: 'UPDATED_REVIEW' }, [route], route.subscription), null);
  assert.equal(routeEvent(data, [route], 'elsewhere'), null);
  assert.equal(
    routeEvent(
      { ...data, reviewName: 'accounts/3/locations/2/reviews/review-1' },
      [route],
      route.subscription,
    ),
    null,
  );
  assert.equal(routeEvent({ ...data, locationName: 'locations/3' }, [route], route.subscription), null);
  assert.equal(routeEvent({ ...data, locationName: undefined }, [route], route.subscription).id, 'review-1');
});
test('an authenticated wake-up without review details discovers a new review once and can deliver immediately', async (t) => {
  const [{ ingestReviewSignal, claim, runJob }] = await modules;
  const { sql, db } = await fixture();
  t.after(() => db.close());
  await sql`update rpc_reviews.activation set baseline_at=now()`;
  const deliveries = [];
  const api = {
    read: async (target) => {
      assert.equal(target.location, route.location);
      return { reviews: [raw('fresh'), raw('historical', '', '2024-01-01T00:00:00Z')] };
    },
    translate: async () => ({ englishOnly: true }),
    connection: async () => 'mock',
    push: async (_, p) => { deliveries.push(JSON.parse(p.body).to); return 'mock-receipt'; },
  };
  const routes = [route, { ...route, subscription: 'another-subscription', location: 'locations/3' }];
  for (const data of [{}, { type: 'NEW_REVIEW' }, { type: 'NEW_REVIEW', reviewName: 'locations/2/reviews/fresh' }]) {
    const work = await ingestReviewSignal(sql, routes, route.subscription, data, 'signal', api);
    assert.equal(work.length, 1);
    const [{ route: target, id }] = work;
    let job;
    while ((job = await claim(sql, target, id))) await runJob(sql, target, job, api);
  }
  assert.deepEqual(deliveries, [route.group_id]);
  assert.deepEqual(await sql`select review_id,stage from rpc_reviews.job`, [{ review_id: 'fresh', stage: 'done' }]);
});
test('translation provider preserves mixed-language paragraphs and rejects incomplete output', async () => {
  const [, , { translateReview }] = await modules;
  const env = { GBP_TRANSLATION_MODEL: 'fictional', GBP_TRANSLATION_KEY: 'fictional' };
  const fake = (status, parts) => async (_url, opts) => {
    const body = JSON.parse(opts.body);
    assert.deepEqual(JSON.parse(body.contents[0].parts[0].text), ['Welcome คุณนก', '谢谢']);
    return Response.json({
      candidates: [
        {
          finishReason: status,
          content: { parts: [{ text: JSON.stringify({ englishOnly: false, paragraphs: parts }) }] },
        },
      ],
    });
  };
  const comment = 'Welcome คุณนก\r\n\r\n谢谢';
  assert.deepEqual(await translateReview(comment, env, fake('STOP', ['Welcome, Nok', 'Thank you'])), {
    englishOnly: false,
    english: 'Welcome, Nok\r\n\r\nThank you',
  });
  await assert.rejects(translateReview(comment, env, fake('MAX_TOKENS', ['Welcome, Nok'])));
  await assert.rejects(translateReview(comment, env, fake('STOP', ['Welcome, Nok'])));
  assert.deepEqual(await translateReview('', {}, () => assert.fail('provider called')), {
    englishOnly: true,
  });
});
test('profile verification checks a stable identifier and distinguishes equal titles', async () => {
  const [, flex] = await modules;
  const location = {
    place_id: 'sample',
    title: flex.listings.hotel[0],
    location: 'locations/' + flex.managedProfiles.hotel.profile,
  };
  assert.ok(flex.matchesManagedProfile('hotel', location));
  assert.equal(flex.matchesManagedProfile('hotel', { ...location, location: 'locations/77' }), false);
  assert.equal(
    flex.matchesManagedProfile('hotel', { ...location, maps: 'https://maps.google.com/?cid=77' }),
    false,
  );
});
test('PostgreSQL queue survives a partial baseline, duplicates, unreadable reviews, outages and partial acceptance', async (t) => {
  const [{ scanPage, recordReview, claim, runJob, sendFrozen }, , google] = await modules;
  const { sql, db } = await fixture();
  t.after(() => db.close());
  const old = raw('past', 'Old', '2024-05-01T00:00:00Z');
  assert.equal(await scanPage(sql, route, async () => ({ reviews: [old], nextPageToken: 'second' })), true);
  await assert.rejects(
    scanPage(sql, route, async () => {
      throw Error('google-503');
    }),
  );
  assert.equal((await sql`select baseline_at from rpc_reviews.activation`)[0].baseline_at, null);
  await recordReview(sql, route, 'new', 'push', 'message1');
  let reads = 0,
    translateOK = false;
  const attempted = [],
    accepted = new Set();
  const review = raw('new', 'ภาษาไทย 中文\n\n'.repeat(2800));
  const api = {
    read: async () => {
      if (++reads === 1) throw Error('google-404');
      return review;
    },
    translate: async () => {
      if (!translateOK) throw Error();
      return { englishOnly: false, english: 'English details.\n\n'.repeat(2000) };
    },
    connection: async () => 'fictional-token',
    push: async (_conn, p) =>
      sendFrozen('fictional', p, async (_url, opts) => {
        assert.equal(JSON.parse(opts.body).to, route.group_id);
        const key = opts.headers['X-Line-Retry-Key'];
        attempted.push([key, opts.body]);
        if (accepted.has(key))
          return new Response(null, {
            status: 409,
            headers: { 'x-line-accepted-request-id': 'receipt-' + key },
          });
        accepted.add(key);
        if (accepted.size === 2) throw Error('simulated network timeout after acceptance');
        return new Response(null, { status: 200, headers: { 'x-line-request-id': 'receipt-' + key } });
      }),
  };
  const tick = async () => {
    const j = await claim(sql, route, 'new');
    if (j) await runJob(sql, route, j, api);
    return !!j;
  };
  await tick();
  assert.equal((await sql`select stage from rpc_reviews.job where review_id='new'`)[0].stage, 'fetch');
  await sql`update rpc_reviews.job set available_at=now() where review_id='new'`;
  await tick();
  assert.equal(await tick(), false);
  await recordReview(sql, route, 'new', 'push', 'message2');
  await scanPage(sql, route, async (_, options) => {
    assert.equal(options.page, 'second');
    return { reviews: [old, review] };
  });
  assert.ok((await sql`select baseline_at from rpc_reviews.activation`)[0].baseline_at);
  await scanPage(sql, route, async () => ({ reviews: [{ ...old, comment: 'edited' }, review] }));
  assert.equal((await sql`select count(*)::int as n from rpc_reviews.job`)[0].n, 2);
  assert.equal((await sql`select stage from rpc_reviews.job where review_id='past'`)[0].stage, 'silent');
  // Claim exclusion and crash/restart after a lease has expired.
  const worker = await claim(sql, route, 'new');
  assert.ok(worker);
  assert.equal(await claim(sql, route, 'new'), undefined);
  await sql`update rpc_reviews.job set available_at=now() where review_id='new'`;
  for (let i = 0; i < 20 && (await tick()); i++) {}
  const [stalled] = await sql`select stage,last_error from rpc_reviews.job where review_id='new'`;
  assert.equal(stalled.stage, 'deliver');
  assert.equal(stalled.last_error, 'retry-required');
  await sql`update rpc_reviews.job set available_at=now() where review_id='new'`;
  for (let i = 0; i < 20 && (await tick()); i++) {}
  assert.equal((await sql`select stage from rpc_reviews.job where review_id='new'`)[0].stage, 'translate');
  assert.deepEqual(attempted[1], attempted[2]);
  assert.notEqual(attempted[0][0], attempted[2][0]);
  translateOK = true;
  await sql`update rpc_reviews.job set available_at=now() where review_id='new'`;
  for (let i = 0; i < 20 && (await tick()); i++) {}
  const [done] = await sql`select stage,first_path,message_id from rpc_reviews.job where review_id='new'`;
  assert.deepEqual(done, { stage: 'done', first_path: 'push', message_id: 'message1' });
  const pushes = await sql`select receipt,body from rpc_reviews.push order by part`;
  assert.ok(pushes.every((p) => p.receipt));
  assert.equal(pushes.length, accepted.size);
  assert.doesNotMatch(pushes.at(-1).body, /ภาษาไทย/);
  assert.match(pushes.at(-1).body, /English translation/);
  await assert.rejects(sql`update rpc_reviews.binding set group_name='other'`);
  await recordReview(
    sql,
    route,
    'expired',
    'backup',
    null,
    google.normalizeReview(raw('expired'), 'expired', route),
  );
  const prep = await claim(sql, route, 'expired');
  await runJob(sql, route, prep, api);
  await sql`update rpc_reviews.push set first_attempt=now()-interval '25 hours' where job_id=${prep.id}`;
  await runJob(sql, route, await claim(sql, route, 'expired'), api);
  assert.equal((await sql`select stage from rpc_reviews.job where id=${prep.id}`)[0].stage, 'attention');
});
