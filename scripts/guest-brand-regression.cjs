const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const { PGlite } = require("@electric-sql/pglite");

function compile(path, deps, env = {}, fetch = undefined) {
  const out = {};
  const js = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  new Function("exports", "require", "process", "fetch", js)(
    out,
    (key) => deps[key] ?? (key === "server-only" ? {} : require(key)),
    { env },
    fetch,
  );
  return out;
}
const guest = (name, ...args) =>
  compile("src/lib/guest-chat/" + name + ".ts", ...args);
const brands = guest("brands", { "./types": guest("types", {}) });
const contact = guest("contact", {});

test("a rejected venue draft still asks for missing contact or acknowledges a verified reply method", async () => {
  const draft = {
    reply: "Confirmed!",
    topic: "Check availability for two",
    needsContact: true,
    contactIndex: -1,
  };
  const review = { safe: false, contactIndex: -1 };
  const venues = guest(
    "venues",
    {
      "./answer": {
        structured: async (_, name) =>
          name === "venue_review" ? review : draft,
      },
    },
    { LISA_TWIST_SERVICE: "fixture" },
    async () => Response.json({}),
  );
  const ask = (q, history = [], requested = false) =>
    venues.venueAnswer(
      venues.inboxes[167275],
      contact.prepareConversation(history, q),
      requested,
    );
  const q = "Could you check a table for two tomorrow at 7?";
  const offer = await ask(q);
  assert.equal(offer.offer, true);
  assert.match(offer.text, /email address or WhatsApp/);
  assert.match(
    (await ask("ช่วยเช็กโต๊ะสำหรับสองคนพรุ่งนี้หนึ่งทุ่มค่ะ")).text,
    /อีเมล.*WhatsApp/,
  );
  const history = [
    { role: "guest", text: q },
    { role: "assistant", text: offer.text },
  ];
  const phoneReply = await ask(
    "My name is Alex. Please call me at +1 202 555 0147 after checking.",
    history,
  );
  assert.equal(phoneReply.contactIndex, 0);
  assert.equal(phoneReply.offer, false);
  assert.match(phoneReply.text, /call you/);
  assert.equal(
    (await ask("Please don’t call me at +1 202 555 0147", history))
      .contactIndex,
    -1,
  );
  assert.match(
    (await ask("โทรกลับที่เบอร์ +1 202 555 0147 ค่ะ", history)).text,
    /ทางโทรศัพท์/,
  );
  review.contactIndex = 0;
  const email = "Please reply by email to test@example.test";
  const answer = await ask(email, history);
  assert.equal(answer.contactIndex, 0);
  assert.equal(answer.offer, false);
  assert.match(answer.text, /email you/);
  assert.doesNotMatch(answer.text, /Confirmed|example.test/);
  assert.match(
    (await ask("ตอบทางอีเมล test@example.test ค่ะ", history)).text,
    /ทางอีเมล/,
  );
  assert.equal((await ask(email, history, true)).contactIndex, -1);
  assert.equal(
    (await ask("[email contact index 0]", [{ role: "guest", text: email }]))
      .contactIndex,
    -1,
  );
  assert.equal((await ask("No thanks")).contactIndex, -1);
  draft.contactIndex = 0;
  review.contactIndex = -1;
  assert.equal(
    (await ask("Do not contact me at test@example.test")).contactIndex,
    -1,
  );
});

test("venue storage rejects unscoped entries, hotel records and unrelated categories", async () => {
  const db = await PGlite.create();
  try {
    await db.exec(
      "create role anon;create role authenticated;create role service_role;",
    );
    await db.exec(
      fs.readFileSync(
        "supabase/migrations/20261218020030_venue_guest_information.sql",
        "utf8",
      ),
    );
    const insert = (brand, category) =>
      db.query(
        "insert into rpc_venue_information(brand,category,title,body) values ($1,$2,'Test','Test') returning published",
        [brand, category],
      );
    for (const brand of ["twist", "yanlong", "spa"]) {
      for (const category of brands.brandCategories[brand])
        assert.equal((await insert(brand, category)).rows[0].published, false);
    }
    for (const brand of [null, "hotel", "other"])
      await assert.rejects(insert(brand, "Offers"));
    await assert.rejects(insert("spa", "Private dining"));
    await db.exec("set role authenticated");
    await assert.rejects(
      db.query("select * from rpc_venue_information"),
      /permission denied/,
    );
  } finally {
    await db.close();
  }
});

test("all four website inboxes and private tests use only their own current published information", async () => {
  const contexts = [];
  const answers = {
    answer: async (_, q, rows) => ({ text: rows[0].title }),
    structured: async (_, name, __, ctx) => {
      contexts.push(ctx);
      return name === "venue_review"
        ? { safe: true }
        : {
            reply: ctx.catalogue.staffUpdates[0].title,
            topic: "Test",
            contactIndex: -1,
          };
    },
  };
  const venues = guest(
    "venues",
    { "./answer": answers },
    {
      LISA_TWIST_SERVICE: "one",
      LISA_YANLONG_SERVICE: "two",
      LISA_SPA_SERVICE: "three",
    },
    async (url) => ({
      ok: true,
      json: async () => ({ site: new URL(url).hostname }),
    }),
  );
  const published = guest("published-answer", {
    "./answer": answers,
    "./venues": venues,
    "./contact": contact,
  });
  const audit = [];
  const db = {
    rpc: async () => ({ data: true }),
    from(table) {
      const filters = { table };
      audit.push(filters);
      const query = {
        eq(k, v) {
          filters[k] = v;
          return this;
        },
        select() {
          return this;
        },
        order() {
          return this;
        },
        or(expr) {
          filters.expiration = expr;
          return this;
        },
        limit() {
          return {
            data: [
              {
                title:
                  table === "rpc_guest_information" ? "hotel" : filters.brand,
                category: "Offers",
                body: "Test",
              },
            ],
          };
        },
        update(record) {
          filters.record = record;
          return this;
        },
        insert(record) {
          filters.record = record;
          return this;
        },
        maybeSingle() {
          return {
            data:
              filters.id && filters.brand !== "spa" ? null : { id: "saved" },
          };
        },
        then(resolve) {
          resolve({ data: [] });
        },
      };
      return query;
    },
  };
  const route = compile("src/app/api/admin/guest-chat/route.ts", {
    "next/server": {
      NextResponse: { json: (data, init) => Response.json(data, init) },
    },
    "@/lib/supabase/server": {
      createServiceRoleClient: () => db,
      createClient: async () => ({
        auth: { getUser: async () => ({ data: { user: { id: "staff" } } }) },
        from: () => ({
          select() {
            return this;
          },
          eq() {
            return this;
          },
          maybeSingle: async () => ({ data: { id: "staff" } }),
        }),
      }),
    },
    "@/lib/guest-chat/brands": brands,
    "@/lib/guest-chat/contact": contact,
    "@/lib/guest-chat/published-answer": published,
  });
  const post = (b) => route.POST({ json: async () => b });
  const list = (brand) =>
    route.GET({
      nextUrl: new URL("https://example.org/?section=knowledge&brand=" + brand),
    });
  const sample = {
    title: "Test",
    category: "Offers",
    body: "Private fixture",
    published: false,
  };
  for (const bad of ["", undefined, "all", "__proto__", "unknown"]) {
    assert.equal((await post({ ...sample, brand: bad })).status, 422);
    assert.equal((await list(bad)).status, 422);
  }
  for (const [inbox, brand, site] of [
    [167128, "hotel"],
    [167360, "twist", "twistphuket.com"],
    [167361, "yanlong", "yanlongphuket.com"],
    [167362, "spa", "www.royalwellnessspaphuket.com"],
  ]) {
    assert.equal(published.venueForBrand(brand), venues.inboxes[inbox]);
    assert.equal((await list(brand)).status, 200);
    assert.equal(audit.at(-1).brand, site ? brand : undefined);
    assert.equal((await post({ ...sample, brand })).status, 200);
    assert.equal(audit.at(-1).record.brand, site ? brand : undefined);
    const r = await post({
      brand,
      action: "test",
      question: "Current offers?",
      history: [],
    });
    assert.equal((await r.json()).text, brand);
    const row = audit.at(-1);
    assert.equal(row.published, true);
    assert.match(row.expiration, /^expires_at.is.null,expires_at.gt./);
    assert.equal(
      row.table,
      site ? "rpc_venue_information" : "rpc_guest_information",
    );
    if (site)
      for (const ctx of contexts.slice(-2)) {
        assert.equal(ctx.catalogue.site, site);
        assert.deepEqual(
          ctx.catalogue.staffUpdates.map((e) => e.title),
          [brand],
        );
      }
  }
  const edit = { ...sample, id: "spa-entry", updated_at: "old" };
  assert.equal((await post({ ...edit, brand: "twist" })).status, 409);
  assert.equal((await post({ ...edit, brand: "spa" })).status, 200);
  assert.equal(audit.at(-1).updated_at, "old");
  assert.equal(
    (await post({ ...sample, brand: "spa", category: "Events" })).status,
    422,
  );
});
