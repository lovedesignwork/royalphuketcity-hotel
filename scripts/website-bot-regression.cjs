const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const ts = require("typescript");
const ids = [
  167128, 167360, 167361, 167362, 167171, 167166, 167259, 167227, 167228,
  167167, 167275, 167170, 167221, 167169,
];
const registry = {};
new Function(
  "exports",
  "require",
  ts.transpileModule(fs.readFileSync("src/lib/guest-chat/venues.ts", "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  }).outputText,
)(registry, () => ({}));
test("verified social inboxes use the matching brand catalogue", () => {
  for (const [id, brand, channel] of [
    [167171, "hotel", "Facebook Messenger"],
    [167228, "hotel", "LINE · Weddings"],
    [167167, "twist", "Facebook Messenger"],
    [167275, "twist", "LINE"],
    [167170, "yanlong", "Facebook Messenger"],
    [167221, "yanlong", "LINE"],
    [167169, "spa", "Facebook Messenger"],
  ]) {
    const v = registry.inboxes[id];
    assert.equal(v.brand, brand);
    assert.equal(v.channel, channel);
    assert.equal(
      v.site,
      Object.values(registry.inboxes).find(
        (i) => !i.channel && i.brand === brand,
      ).site,
    );
  }
});
test("baht signs do not switch an English conversation to Thai or hide a verified price", async () => {
  const source = ts.transpileModule(
    fs.readFileSync("src/lib/guest-chat/venues.ts", "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const venues = {};
  const structured = async (_, name, instructions, context) => {
    if (name === "venue_review") return { safe: true };
    return {
      reply:
        context.language === "English"
          ? "Peking Duck is ฿1,300."
          : "เป็ดปักกิ่งราคา 1,300 บาทค่ะ",
      topic: "Price",
      contactIndex: -1,
      guestName: "",
      needsContact: false,
    };
  };
  new Function("exports", "require", "process", "fetch", source)(
    venues,
    (name) => (name === "./answer" ? { structured } : require("./guest-chat-fixture.cjs").modules[name]),
    { env: { LISA_YANLONG_SERVICE: "fixture" } },
    async () => ({
      ok: true,
      json: async () => ({ menu: [{ title: "Peking Duck", priceTHB: 1300 }] }),
    }),
  );
  const ask = (question) =>
    venues.venueAnswer(
      venues.inboxes[167361],
      { question, history: [], contacts: [] },
      false,
    );
  assert.equal(
    (await ask("Is Peking duck ฿1,300?")).text,
    "Peking Duck is ฿1,300.",
  );
  assert.match((await ask("เป็ดปักกิ่งราคาเท่าไหร่คะ")).text, /เป็ดปักกิ่ง/);
});
const code = ts.transpileModule(
  fs.readFileSync("src/lib/guest-chat/website-bot.ts", "utf8"),
  {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  },
).outputText;
const bot = {};
new Function("exports", "require", code)(bot, (n) =>
  n === "node:crypto" ? crypto : n === "./venues" ? registry : {},
);
test("only a recent Chatwoot signature over the exact event is valid", () => {
  const body = "{}",
    stamp = String(Math.floor(Date.now() / 1000)),
    key = crypto.randomBytes(18).toString("hex");
  const sig =
    "sha256=" +
    crypto
      .createHmac("sha256", key)
      .update(stamp + "." + body)
      .digest("hex");
  assert.ok(bot.verified(body, stamp, sig, key));
  for (const args of [
    [body + " ", stamp, sig, key],
    [body, stamp, sig, ""],
    [body, stamp, "", key],
    [body, String(Number(stamp) - 400), sig, key],
  ])
    assert.equal(bot.verified(...args), false);
});
const pending = {
  id: 48,
  inbox_id: 167128,
  status: "pending",
  meta: { assignee_type: "AgentBot", assignee: { type: "agent_bot", id: 8 } },
};
const base = {
  event: "message_created",
  message_type: "incoming",
  account: { id: 203140 },
  id: 100,
  inbox: { id: 167128 },
  content: "Hi",
  conversation: pending,
};
test("only signed-inbox resolution events can end a Lisa session", () => {
  const event = {
    event: "conversation_status_changed",
    account_id: 203140,
    inbox_id: 167128,
    id: 88,
    status: "resolved",
  };
  assert.equal(bot.classify(event), "resolved");
  assert.equal(
    bot.classify({ ...event, event: "conversation_resolved" }),
    "resolved",
  );
  for (const change of [
    { status: "open" },
    { account_id: 123 },
    { inbox_id: 111 },
    { id: null },
  ]) {
    assert.equal(bot.classify({ ...event, ...change }), null);
  }
});
test("only verified Chatwoot inboxes can trigger guest replies", () => {
  for (const id of ids)
    assert.equal(
      bot.classify({
        ...base,
        inbox: { id },
        conversation: { ...pending, inbox_id: id },
      }),
      "guest",
    );
  for (const change of [
    { account: { id: 1 } },
    { inbox: { id: 167176 }, conversation: { ...pending, inbox_id: 167176 } },
    { inbox: { id: 167292 }, conversation: { ...pending, inbox_id: 167292 } },
    { private: true },
    { message_type: "outgoing", sender: { type: "agent_bot" } },
    { conversation: { ...pending, status: "open" } },
    {
      conversation: {
        ...pending,
        meta: { assignee_type: "User", assignee: { id: 1 } },
      },
    },
  ])
    assert.equal(bot.classify({ ...base, ...change }), null);
});
test("only known senderless greetings on their matching Messenger page allow the original answer", () => {
  for (const [inbox_id, content] of [
    [
      167167,
      "Hi Sample, thanks for contacting us! We're currently away but usually respond within 3 hours. In the meantime, you can contact us at +66 000 000 000, or visit https://twistphuket.com/.",
    ],
    [
      167170,
      "สวัสดีค่ะ คุณ Sample ขอขอบคุณที่ติดต่อเรา เราได้รับข้อความของคุณแล้วและรู้สึกยินดีที่คุณติดต่อมา เราจะตอบกลับในไม่ช้าค่ะ Hello Sample Thank you for contacting with Yan Long Restaurant.",
    ],
    [
      167169,
      "Royal Wellness Spa สวัสดีครับ ขอขอบคุณที่ติดต่อเรา เราได้รับข้อความของคุณแล้วและรู้สึกยินดีที่คุณติดต่อเข้ามา ทางเราจะรีบตอบกลับโดยเร็วที่สุดครับ",
    ],
    [
      167171,
      "สวัสดีค่ะ คุณ Sample ขอขอบคุณที่ติดต่อ Royal Phuket City เราได้รับข้อความของคุณแล้วและรู้สึกยินดีที่คุณติดต่อมา เราจะตอบกลับในไม่ช้าค่ะ Hello Sir/Madam. Thank you for contacting with Royal Phuket City Hotel.",
    ],
  ]) {
    const greeting = { id: 101, message_type: 1, content };
    const apply = (messages, id = inbox_id) =>
      bot.stillPending({ ...pending, inbox_id: id, messages }, id, 100);
    assert.equal(apply([greeting]), true);
    assert.equal(apply([greeting], 167259), false);
    for (const change of [
      { sender_id: 45 },
      { sender_type: "User" },
      { content: "I can check that for you." },
      { message_type: 0 },
    ]) {
      assert.equal(apply([greeting, { ...greeting, ...change }]), false);
    }
  }
});
test("staff reply, assignment, closure or a later message invalidates an in-flight draft", () => {
  assert.equal(
    bot.classify({
      ...base,
      message_type: "outgoing",
      sender: { type: "user" },
    }),
    "staff",
  );
  assert.equal(bot.stillPending(pending, 167128, 100), true);
  for (const change of [
    { status: "open" },
    { status: "resolved" },
    { meta: { assignee_type: "User", assignee: { id: 1 } } },
    { messages: [{ id: 101, message_type: 0 }] },
    { messages: [{ id: 99, message_type: 1, sender_type: "User" }] },
  ])
    assert.equal(
      bot.stillPending({ ...pending, ...change }, 167128, 100),
      false,
    );
});
