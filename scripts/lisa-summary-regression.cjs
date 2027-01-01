const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const ts = require("typescript");
const crypto = require("node:crypto");

function compile(file, imports) {
  const source = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  }).outputText;
  const exports = {};
  new Function("exports", "require", "process", source)(
    exports,
    (name) => imports[name],
    { env: { VERCEL_ENV: "production" } },
  );
  return exports;
}

test("a claimed discussion becomes one private, non-interactive summary without contacting LINE or OpenAI", async () => {
  const { deliverLine } =
    await import("../supabase/functions/_shared/line-delivery.mjs");
  const recipient = "C" + "a".repeat(32);
  const env = {
    LINE_CHANNEL_ACCESS_TOKEN: "dummy",
    LINE_RECIPIENT_ID: recipient,
    LINE_ASSET_BASE_URL: "https://example.test/images",
    LINE_EXPECTED_GROUP_NAME: "RPC Notification",
    LINE_LISA_DESTINATION_SHA256: crypto
      .createHash("sha256")
      .update("sample:" + recipient)
      .digest("hex"),
  };
  const job = {
    id: crypto.randomUUID(),
    lease: crypto.randomUUID(),
    source_table: "rpc_guest_chats",
    request_id: crypto.randomUUID() + ":summary",
    brand: "spa",
    attempts: 1,
    row_snapshot: {
      chat_summary: true,
      conversation_id: 42,
      created_at: "2026-12-18T00:00:00Z",
    },
    payload: null,
    status: "sending",
    lease_until: new Date(Date.now() + 120000).toISOString(),
  };
  const chat = {
    website_brand: "spa",
    id: job.request_id.split(":")[0],
    line_enabled: true,
    ended_at: new Date().toISOString(),
    chatwoot_conversation_id: 42,
    messages: [
      {
        turn: "cw-1",
        role: "guest",
        text: "เปิดกี่โมง guest@example.test +12025550146",
      },
      { turn: "cw-1", role: "assistant", text: "เปิด 10:00 น. ค่ะ" },
    ],
  };
  const marked = [];
  let claimed = false,
    frozen,
    receipt,
    calls = 0;
  const db = {
    from(table) {
      const row = table === "brand_line_outbox" ? job : chat;
      let ok = true;
      return {
        select() {
          return this;
        },
        eq(key, val) {
          ok &&= row[key] === val;
          return this;
        },
        is(key, val) {
          return this.eq(key, val);
        },
        not(key, _, val) {
          ok &&= row[key] !== val;
          return this;
        },
        gt(key, val) {
          ok &&= row[key] > val;
          return this;
        },
        async maybeSingle() {
          return { data: ok ? row : null };
        },
      };
    },
    async rpc(name, args) {
      if (name === "claim_brand_line") {
        if (claimed) return { data: [] };
        claimed = true;
        return { data: [job] };
      }
      if (name === "prepare_brand_line") {
        frozen = args.p_payload;
        return {
          data: [{ ...job, payload: frozen, recipient: args.p_recipient }],
        };
      }
      if (name === "mark_guest_chat_line_notified") marked.push(args);
      receipt = args.p_provider_id;
      return {};
    },
  };
  const discussion = compile("src/lib/guest-chat/discussion.ts", {
    "./answer": {
      structured: async (_model, _name, _prompt, input) => {
        calls++;
        assert.doesNotMatch(JSON.stringify(input), /guest@example|1202555/);
        assert.match(JSON.stringify(input), /เปิดกี่โมง/);
        return {
          enquiry: "Asked about opening hours. guest@example.test",
          response: "Siriya (New) said 10:00.",
        };
      },
    },
  });
  const { POST } = compile("src/app/api/chatwoot/summary/route.ts", {
    "@/lib/supabase/server": { createServiceRoleClient: () => db },
    "@/lib/guest-chat/discussion": discussion,
    "../../../../../supabase/functions/_shared/line-message.mjs": await import("../supabase/functions/_shared/line-message.mjs"),
  });
  const url = "https://royalphuketcity.com/api/chatwoot/summary";
  const request = (lease) =>
    new Request(url, {
      method: "POST",
      headers: { "x-line-job": job.id, authorization: "Bearer " + lease },
    });
  assert.equal((await POST(request(crypto.randomUUID()))).status, 403);
  assert.equal(calls, 0);
  const fake = async (target, init) => {
    if (target.endsWith("/info"))
      return Response.json({ userId: "sample", displayName: "DirectLine" });
    if (target.endsWith("/summary") && target !== url)
      return Response.json({
        groupId: recipient,
        groupName: "RPC Notification",
      });
    if (target === url) return POST(new Request(target, init));
    assert.equal(target, "https://api.line.me/v2/bot/message/push");
    assert.equal(init.headers["X-Line-Retry-Key"], job.id);
    assert.deepEqual(JSON.parse(init.body), {
      to: recipient,
      messages: frozen,
    });
    assert.match(init.body, /Chatwoot #42/i);
    assert.match(init.body, /Asked about opening hours/);
    assert.match(init.body, /Siriya \(New\) said 10:00/);
    assert.doesNotMatch(init.body, /guest@example|quickReply|"action"|"button"/);
    if (chat.guest_contact) {
      assert.match(init.body, /Maya/);
      assert.match(init.body, /maya@example.test/);
      assert.match(init.body, /Reply on WhatsApp/);
      assert.match(init.body, /12025550146/);
      assert.doesNotMatch(frozen[0].altText, /Maya|maya@example|1202555/);
    } else {
      assert.match(init.body,/No guest information provided/);
      assert.doesNotMatch(init.body,/1202555/);
    }
    return new Response("{}", {
      headers: { "x-line-request-id": "mock-receipt" },
    });
  };
  assert.equal((await deliverLine(db, env, fake)).sent, 1);
  assert.equal(receipt, "mock-receipt");
  assert.equal(calls, 1);
  chat.guest_contact = {name:"Maya", email:"maya@example.test", WhatsApp:"+12025550146"};
  chat.follow_up = true;
  chat.follow_up_method = "WhatsApp";
  claimed = false;
  assert.equal((await deliverLine(db, env, fake)).sent, 1);
  assert.deepEqual(marked, Array(2).fill({p_chat_id:chat.id,p_turn:"cw-1"}));
  job.request_id = chat.id + ":alert:cw-1";
  chat.ended_at = null;
  chat.last_guest_message_at = new Date().toISOString();
  const active = await POST(request(job.lease));
  assert.equal(active.status, 202);
  assert.equal((await active.json()).defer, true);
  chat.last_guest_message_at = new Date(Date.now()-300000).toISOString();
  chat.last_line_notified_turn = "cw-1";
  assert.deepEqual(await (await POST(request(job.lease))).json(), {skip:true});
  assert.equal(calls, 2);
  chat.messages.push({turn:"cw-2",role:"guest",text:"Thanks"});
  const quiet = await (await POST(request(job.lease))).json();
  assert.equal(quiet.latestGuestTurn, "cw-2");
  assert.equal(quiet.preferred, "WhatsApp");
  assert.equal(calls, 3);
  job.lease_until = "2000-01-01T00:00:00Z";
  assert.equal((await POST(request(job.lease))).status, 403);
});
