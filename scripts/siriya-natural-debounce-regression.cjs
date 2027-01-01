const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { PGlite } = require("@electric-sql/pglite");
const { load, modules } = require("./guest-chat-fixture.cjs");
const {
  prepareConversation,
  detectLanguage,
  knownContactPromptSummary,
  guestContact,
} = modules["./contact"];
const guest = (text) => ({ role: "guest", text });
const assistant = (text) => ({ role: "assistant", text, offer: true });
const hotel = load("src/lib/guest-chat/answer.ts", modules);
const venues = load("src/lib/guest-chat/venues.ts", {
  ...modules,
  "./answer": hotel,
});
const ask = (p) =>
  hotel.answer(p.question, p.history, [], {
    knownContact: p.knownContact,
    requested: p.knownContact.confirmed,
    contacts: p.contacts.map((c) => c.channel),
  });
const venue = (p) =>
  venues.venueAnswer(venues.inboxes[167360], p, p.knownContact.confirmed);

test("full contact history, saved fields and pre-chat details stay out of both model calls", async () => {
  const history = [
    guest("early@example.test"),
    ...Array(17).fill(guest("Hello")),
    assistant("Call +66812345678"),
  ];
  const saved = {
    guest_contact: { name: "Maya", WhatsApp: "+12025550146" },
    email: "saved@example.test",
    phone: "+12025550147",
    chatwootContact: { email: "cw@example.test", phone: "invalid" },
  };
  const p = prepareConversation(history, "Could you check for me?", saved);
  assert.equal(p.history.length, 16);
  assert.deepEqual(
    p.contacts.map((c) => c.value).sort(),
    [
      "early@example.test",
      "saved@example.test",
      "cw@example.test",
      "+12025550146",
      "+12025550147",
    ].sort(),
  );
  assert.equal(p.knownContact.name, "Maya");
  assert.equal(p.knownContact.hasAny, true);
  const privateData = /Maya|@example|1202555|6681234/;
  assert.doesNotMatch(
    JSON.stringify([p.history, knownContactPromptSummary(p.knownContact)]),
    privateData,
  );
  const calls = [];
  const model = load(
    "src/lib/guest-chat/answer.ts",
    modules,
    { OPENAI_API_KEY: "fake" },
    async (_, init) => {
      const body = JSON.parse(init.body);
      calls.push(body);
      const output = body.text.format.name.endsWith("_review")
        ? { verdict: "reject", safe: false, contactIndex: -1 }
        : { kind: "handoff", reply: "Check?", contactIndex: -1 };
      return Response.json({
        output: [
          { content: [{ type: "output_text", text: JSON.stringify(output) }] },
        ],
      });
    },
  );
  const v = load(
    "src/lib/guest-chat/venues.ts",
    { ...modules, "./answer": model },
    { LISA_TWIST_SERVICE: "test" },
    async () => Response.json({}),
  );
  await model.answer(p.question, p.history, [], {
    knownContact: p.knownContact,
    contacts: p.contacts.map((c) => c.channel),
  });
  await v.venueAnswer(v.inboxes[167360], p, false);
  assert.equal(calls.length, 4);
  for (const call of calls) {
    assert.doesNotMatch(call.input, privateData);
    assert.ok(JSON.parse(call.input).knownContacts.hasAny);
    const review = call.text.format.name.endsWith("_review");
    assert.equal(call.reasoning.effort, review ? "none" : "low");
    assert.equal(call.max_output_tokens, review ? 200 : 1200);
  }
  assert.deepEqual(
    guestContact(
      prepareConversation([], "My friend Alex lost an ID"),
      { guestName: "Alex" },
      null,
    ),
    {},
  );
});

test("hotel and venue confirm a known channel once, only a direct affirmative records it", async () => {
  const saved = { chatwootContact: { email: "known@example.test" } };
  for (const reply of [ask, venue]) {
    const first = await reply(
      prepareConversation([], "Please check my request", saved),
    );
    assert.match(first.text, /email address on file/);
    const prior = [guest("Please check my request"), assistant(first.text)];
    for (const yes of ["yes", "sure", "this one", "ได้ค่ะ", "ใช่ค่ะ"]) {
      const p = prepareConversation(prior, yes, saved);
      const result = await reply(p);
      assert.equal(p.contacts[result.contactIndex].value, "known@example.test");
      assert.equal(result.offer, false);
      assert.doesNotMatch(result.text, /[?？]|known@/);
    }
    assert.equal(
      prepareConversation([assistant("Do you like duck?")], "yes", saved)
        .knownContact.acceptedIndex,
      undefined,
    );
    assert.doesNotMatch(
      (await reply(prepareConversation(prior, "Not yet", saved))).text,
      /\?/,
    );
    const confirmed = await reply(
      prepareConversation([], "Could you check?", {
        ...saved,
        requested: true,
      }),
    );
    assert.match(confirmed.text, /email you/);
    assert.doesNotMatch(confirmed.text, /\?/);
  }
});
test("local numbers are redacted and only the missing country code is requested once", async () => {
  for (const reply of [ask, venue]) {
    const p = prepareConversation([guest("I need a call")], "06-79-75-34-67");
    assert.equal(p.knownContact.localPhone, "0679753467");
    assert.ok(p.knownContact.hasLocalOnly);
    assert.doesNotMatch(p.question, /06-79/);
    const initial = await reply(p);
    assert.match(initial.text, /country code/);
    assert.doesNotMatch(initial.text, /name|email|WhatsApp/);
    const prior = [guest("0812345678"), assistant(initial.text)];
    const more = prepareConversation(prior, "One moment");
    assert.ok(more.knownContact.countryCodeAsked);
    assert.doesNotMatch(
      (await reply(more)).text,
      /country code|email|WhatsApp/,
    );
    assert.equal(
      prepareConversation(prior, "+66").contacts[0].value,
      "+66812345678",
    );
  }
});
test("language follows guest words across short replies and fallback booking links stay brand-specific", async () => {
  for (const [lang, q] of [
    ["th", "จองได้ไหมคะ"],
    ["ja", "予約できますか"],
    ["ko", "안녕하세요"],
    ["zh", "你好"],
    ["en", "Can I book?"],
  ]) {
    assert.equal(detectLanguage(q, []), lang);
    for (const short of [
      "LEE +66812345678",
      "EXP-12345",
      "0987654321",
      "[email contact index 0]",
      "OK",
      "2027-02-12",
      "https://example.com",
    ])
      assert.equal(
        detectLanguage(short, [
          guest(q),
          assistant("English reply"),
          guest("OK"),
        ]),
        lang,
      );
  }
  for (const [inbox, url] of [
    [167360, "https://twistphuket.com/reserve"],
    [167361, "https://yanlongphuket.com"],
    [167362, "https://www.royalwellnessspaphuket.com"],
  ]) {
    const result = await venues.venueAnswer(
      venues.inboxes[inbox],
      prepareConversation([], "予約できますか"),
      false,
    );
    assert.ok(result.text.includes(url));
    assert.match(result.text, /[ぁ-ん]/);
  }
  for (const reply of [ask, venue]) {
    const result = await reply(prepareConversation([], "Can you help?"));
    assert.match(result.text, /email.*WhatsApp/);
    assert.doesNotMatch(result.text, /Siriya|can['’]t confirm that detail/i);
    assert.match(
      (await reply(prepareConversation([], "ขอความช่วยเหลือค่ะ"))).text,
      /อีเมล/,
    );
  }
});
test("fake clock, 202 and skip never push or fail a LINE job", async () => {
  const { evaluateDebounce, LINE_DEBOUNCE_MS, deliverLine } =
    await import("../supabase/functions/_shared/line-delivery.mjs");
  const time = Date.UTC(2027, 0, 2);
  const job = {
    source_table: "rpc_guest_chats",
    id: "id",
    lease: "lease",
    row_snapshot: {
      chat_summary: true,
      last_guest_at: new Date(time).toISOString(),
    },
  };
  assert.equal(LINE_DEBOUNCE_MS, 300000);
  assert.deepEqual(evaluateDebounce(job, time + 299999), {
    defer: true,
    retryAfterSeconds: 1,
  });
  assert.deepEqual(evaluateDebounce(job, time + 300000), {});
  delete job.row_snapshot.last_guest_at;
  for (const skip of [false, true]) {
    const calls = [];
    const db = {
      rpc: async (name, args) => {
        calls.push([name, args]);
        return {
          data: name === "claim_brand_line" && calls.length === 1 ? [job] : [],
        };
      },
    };
    const result = await deliverLine(
      db,
      {
        LINE_CHANNEL_ACCESS_TOKEN: "test",
        LINE_RECIPIENT_ID: "C" + "a".repeat(32),
      },
      async (url) => {
        assert.match(url, /chatwoot\/summary$/);
        return skip
          ? Response.json({ skip: true })
          : Response.json(
              { defer: true, retryAfterSeconds: 73 },
              { status: 202 },
            );
      },
    );
    assert.equal(result.failed + result.sent, 0);
    assert.equal(calls[1][0], skip ? "finish_brand_line" : "defer_brand_line");
    if (!skip) assert.equal(calls[1][1].p_delay_seconds, 73);
  }
});

test("Postgres coalesces guest turns and only releases one alert per quiet period", async () => {
  const pg = await PGlite.create();
  try {
    await pg.exec(`create role anon; create role authenticated; create role service_role;
 create schema cron; create function cron.schedule(text,text,text) returns int language sql as 'select 1';
 create table contact_submissions(); create table yanlong_contact_submissions(); create table yanlong_reservations();
 create table twist_inquiries(); create table spa_contact_submissions(); create table spa_reservations();`);
    for (const migration of [
      "20261029021952_brand_line_notifications",
      "20261126164321_royal_guest_chat",
      "20261218022100_lisa_follow_up_alerts",
      "20261218042400_lisa_chat_summaries",
      "20261218060000_chatwoot_channels",
      "20261220155000_guest_reply_details",
      "20270102000000_line_alert_debounce",
    ])
      await pg.exec(
        fs.readFileSync("supabase/migrations/" + migration + ".sql", "utf8"),
      );
    const rows = async (sql, args = []) => (await pg.query(sql, args)).rows;
    const claim = () => rows("select * from claim_brand_line(array['hotel'])");
    const [chat] = await rows(
      "insert into rpc_guest_chats(session_hash,name,email,phone,line_enabled,website_brand,chatwoot_conversation_id) values('x','Guest','','',true,'hotel',10) returning id",
    );
    const turn = async (n) =>
      rows(
        "update rpc_guest_chats set messages=messages || $1::jsonb,last_guest_message_at=now()",
        [
          JSON.stringify([
            { ...guest("Check"), turn: "cw-" + n },
            { ...assistant("Sure"), turn: "cw-" + n },
          ]),
        ],
      );
    const pending = () =>
      rows(
        "select *,extract(epoch from next_attempt_at-now()) as delay from brand_line_outbox where status='pending'",
      );
    for (let i = 1; i <= 3; i++) {
      await turn(i);
      assert.equal((await claim()).length, 0);
      const jobs = await pending();
      assert.equal(jobs.length, 1);
      assert.equal(jobs[0].request_id, chat.id + ":alert:cw-1");
      assert.equal(jobs[0].row_snapshot.last_guest_turn, "cw-" + i);
      assert.ok(jobs[0].delay > 295 && jobs[0].delay <= 300);
      await pg.exec(
        "update brand_line_outbox set next_attempt_at=next_attempt_at-interval '1 minute'",
      );
    }
    const quiet = () =>
      pg.exec(
        "update brand_line_outbox set next_attempt_at=next_attempt_at-interval '5 minutes' where status='pending'",
      );
    await quiet();
    const [leased] = await claim();
    await rows("select defer_brand_line($1,$2,1)", [leased.id, leased.lease]);
    const [deferred] = await pending();
    assert.equal(deferred.attempts, 0);
    assert.equal(deferred.lease, null);
    assert.ok(deferred.delay > 25 && deferred.delay <= 30);
    const send = async (n) => {
      await quiet();
      const [job] = await claim();
      assert.equal(job.row_snapshot.last_guest_turn, "cw-" + n);
      await rows("select mark_guest_chat_line_notified($1,$2)", [
        chat.id,
        "cw-" + n,
      ]);
      await rows("select finish_brand_line($1,$2,'receipt',null)", [
        job.id,
        job.lease,
      ]);
      assert.equal((await claim()).length, 0);
    };
    await send(3);
    await pg.exec(
      "update rpc_guest_chats set ended_at=now(); update rpc_guest_chats set ended_at=null",
    );
    assert.equal((await pending()).length, 0);
    await turn(4);
    assert.equal((await claim()).length, 0);
    await send(4);
    assert.equal(
      (await rows("select * from brand_line_outbox where status='sent'"))
        .length,
      2,
    );
  } finally {
    await pg.close();
  }
});

test("Chatwoot seeds validated pre-chat fields and commits a confirmed reply before sending", async () => {
  const published = load("src/lib/guest-chat/published-answer.ts", {
    "./answer": hotel,
    "./venues": venues,
  });
  let row;
  const db = {
    rpc: async () => ({ data: true }),
    from(table) {
      let write;
      const query = {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        is() {
          return this;
        },
        gt() {
          return this;
        },
        or() {
          return this;
        },
        limit() {
          return { data: [] };
        },
        insert(fields) {
          write = { id: "1", messages: [], revision: 0, ...fields };
          return this;
        },
        update(fields) {
          write = fields;
          return this;
        },
        single() {
          return this.maybeSingle();
        },
        then(resolve) {
          resolve(this.maybeSingle());
        },
        maybeSingle() {
          if (table === "rpc_chat_budgets") return { data: null };
          if (write) row = { ...row, ...write };
          return { data: row };
        },
      };
      return query;
    },
  };
  const conversation = { id: 11, status: "pending", inbox_id: 167128 };
  const replies = [];
  const bot = load(
    "src/lib/guest-chat/website-bot.ts",
    {
      ...modules,
      "./venues": venues,
      "./published-answer": published,
      "@/lib/supabase/server": { createServiceRoleClient: () => db },
    },
    { LISA_CHATWOOT_BOT: "test", VERCEL_ENV: "production" },
    async (_, init) => {
      if (init.body) {
        if (replies.length) assert.equal(row.follow_up, true);
        replies.push(JSON.parse(init.body).content);
      }
      return Response.json(conversation);
    },
  );
  const event = {
    event: "message_created",
    account: { id: 203140 },
    inbox: { id: 167128 },
    conversation,
    message_type: "incoming",
  };
  await bot.handleEvent({
    ...event,
    id: 101,
    content: "Please check a pickup",
    sender: { name: "Maya", email: "a..b@example.test" },
    conversation: {
      ...conversation,
      meta: {
        sender: { email: "maya@example.test", phone_number: "+1 202 555 0146" },
      },
      custom_attributes: { whatsapp: "+66812345678" },
    },
  });
  assert.equal(row.email, "maya@example.test");
  assert.equal(row.phone, "+12025550146");
  assert.equal(row.guest_contact.WhatsApp, "+66812345678");
  assert.equal(row.guest_contact.name, "Maya");
  assert.ok(Date.parse(row.last_guest_message_at));
  assert.match(replies[0], /phone number on file/);
  await bot.handleEvent({ ...event, id: 102, content: "ใช้เบอร์นี้ได้เลย" });
  assert.equal(row.follow_up_method, "phone");
  assert.deepEqual(row.guest_contact, { name: "Maya", phone: "+12025550146" });
  assert.match(replies[1], /โทรศัพท์/);
});
