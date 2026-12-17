// Offline authorization regression checks using real Next request/response semantics.
// Session/database access is mocked. No route handlers, network or writes execute.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const ts = require("typescript");
const { NextRequest, NextResponse } = require("next/server");
const root = path.resolve(__dirname, "..");

function harness({ user = null, admin = null } = {}) {
  let sessionChecks = 0;
  let signOuts = 0;
  const modules = new Map();
  function load(filename) {
    const resolved = path.resolve(root, filename);
    if (modules.has(resolved)) return modules.get(resolved).exports;
    const module = { exports: {} };
    modules.set(resolved, module);
    const source = ts.transpileModule(fs.readFileSync(resolved, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    function localRequire(name) {
      if (name === "next/server") return { NextResponse };
      if (name === "@/lib/supabase/middleware") return { updateSession: async () => {
        sessionChecks++;
        const response = NextResponse.next();
        response.cookies.set("test-session", "refreshed", { httpOnly: true });
        const query = { select() { return this; }, eq() { return this; }, async maybeSingle() { return { data: admin, error: null }; } };
        return { response, user, supabase: { from: () => query, auth: { signOut: async () => { signOuts++; } } } };
      } };
      if (name.startsWith("@/")) return load(`src/${name.slice(2)}.ts`);
      if (name.startsWith(".")) return load(path.resolve(path.dirname(resolved), `${name}.ts`));
      throw new Error(`Unexpected dependency: ${name}`);
    }
    vm.runInNewContext(source, { require: localRequire, module, exports: module.exports, URL, Headers }, { filename: resolved });
    return module.exports;
  }
  const middleware = load("src/middleware.ts").middleware;
  return {
    run(route, method = "GET", host = "royalphuketcity.com", requestHeaders = {}) {
      return middleware(new NextRequest(`https://${host}${route}`, { method, headers: { host, ...requestHeaders } }));
    },
    get sessionChecks() { return sessionChecks; },
    get signOuts() { return signOuts; },
  };
}

test("anonymous admin APIs stop GET/POST/PATCH/DELETE instead of continuing protected handlers", async () => {
  const env = harness();
  for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
    const response = await env.run("/api/admin/blog", method);
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("x-middleware-next"), null);
    assert.equal(response.headers.get("x-middleware-rewrite"), null);
    assert.equal(response.cookies.get("test-session").value, "refreshed");
    assert.deepEqual(await response.json(), { error: "Unauthorized" });
  }
  assert.equal(env.sessionChecks, 4);
});

test("signed-in non-admin APIs reject with 403 and never carry a continuation header", async () => {
  const env = harness({ user: { id: "ordinary-user" } });
  const response = await env.run("/api/admin/downloads", "POST");
  assert.equal(response.status, 403);
  assert.equal(response.headers.get("x-middleware-next"), null);
  assert.equal(env.signOuts, 1);
});

test("authorized admin requests still continue through middleware", async () => {
  const env = harness({ user: { id: "admin-user" }, admin: { id: "admin-user", role: "admin" } });
  const response = await env.run("/api/admin/blog", "POST");
  assert.equal(response.headers.get("x-middleware-next"), "1");
  assert.equal(env.signOuts, 0);
});

test("localized API aliases reject before any rewrite for both hosts and methods", async () => {
  const env = harness();
  for (const host of ["royalphuketcity.com", "m.royalphuketcity.com"]) {
    for (const locale of ["th", "ru", "ar", "hi", "ja", "ko", "zh"]) {
      for (const route of ["/api", "/api/admin/blog?preview=true", "/api/contact"]) {
        for (const method of ["GET", "POST"]) {
          const response = await env.run(`/${locale}${route}`, method, host);
          assert.equal(response.status, 404);
          assert.equal(response.headers.get("x-middleware-next"), null);
          assert.equal(response.headers.get("x-middleware-rewrite"), null);
        }
      }
    }
  }
  assert.equal(env.sessionChecks, 0);
});

test("Thai admin aliases canonicalize to the protected desktop route with their query intact", async () => {
  const env = harness();
  for (const host of ["royalphuketcity.com", "m.royalphuketcity.com"]) {
    const response = await env.run("/th/admin/login?from=%2Fadmin%2Fblog", "GET", host);
    assert.equal(response.status, 308);
    assert.equal(response.headers.get("location"), "https://royalphuketcity.com/admin/login?from=%2Fadmin%2Fblog");
  }
  assert.equal(env.sessionChecks, 0);
  const destination = await env.run("/admin/blog");
  assert.equal(destination.status, 307);
  assert.equal(new URL(destination.headers.get("location")).pathname, "/admin/login");
});

test("canonical mobile-host admin requests redirect to desktop authentication", async () => {
  const env = harness();
  const response = await env.run("/api/admin/blog?page=2", "POST", "m.royalphuketcity.com");
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "https://royalphuketcity.com/api/admin/blog?page=2");
});

test("the wedding report uses admin authorization and keeps responses private", async () => {
  const anonymous = await harness().run("/internalreport");
  const login = new URL(anonymous.headers.get("location"));
  assert.equal(login.pathname, "/admin/login");
  assert.equal(login.searchParams.get("from"), "/internalreport");
  assert.equal(anonymous.headers.get("x-middleware-next"), null);

  const nonAdmin = await harness({ user: { id: "guest-user" } }).run("/internalreport");
  assert.equal(new URL(nonAdmin.headers.get("location")).searchParams.get("error"), "not-admin");

  const staff = harness({ user: { id: "staff-user" }, admin: { id: "staff-user", role: "admin" } });
  const allowed = await staff.run("/internalreport?market=US&view=ai");
  assert.equal(allowed.headers.get("x-middleware-next"), "1");
  assert.equal(allowed.headers.get("cache-control"), "private, no-store");
  assert.equal((await staff.run("/admin/login?from=%2Finternalreport")).headers.get("location"), "https://royalphuketcity.com/internalreport");
});

test("the report's locale and mobile-host entry points canonicalize before routing", async () => {
  const env = harness();
  for (const [route, host] of [
    ["/th/internalreport?view=ai", "royalphuketcity.com"],
    ["/th/internalreport?view=ai", "m.royalphuketcity.com"],
    ["/internalreport?view=ai", "m.royalphuketcity.com"],
  ]) {
    const result = await env.run(route, "GET", host);
    assert.equal(result.headers.get("location"), "https://royalphuketcity.com/internalreport?view=ai");
    assert.equal(result.headers.get("x-middleware-rewrite"), null);
  }
  assert.equal(env.sessionChecks, 0);
});

test("public APIs and localized public pages keep working", async () => {
  const env = harness();
  const api = await env.run("/api/contact", "POST");
  assert.equal(api.headers.get("x-middleware-next"), "1");
  const page = await env.run("/th/contact");
  assert.equal(new URL(page.headers.get("x-middleware-rewrite")).pathname, "/contact");
  assert.equal(env.sessionChecks, 0);
});

test("localized pages keep their query and use the chosen language on unprefixed visits", async () => {
  const env = harness();
  const host = "royalphuketcity.com";
  for (const locale of ["th", "ru", "ar", "hi", "ja", "ko", "zh"]) {
    const page = await env.run(`/${locale}/contact?topic=wedding`, "GET", host, { "sec-fetch-dest": "document" });
    assert.equal(page.headers.get("x-middleware-rewrite"), `https://${host}/contact?topic=wedding`);
    assert.equal(page.headers.get("x-middleware-request-x-locale"), locale);
    assert.equal(page.headers.get("x-robots-tag"), "noindex, follow");
    assert.equal(page.cookies.get("rpc_locale").value, locale);
    const preferred = await env.run("/contact?topic=wedding", "GET", host, { cookie: `rpc_locale=${locale}` });
    assert.equal(preferred.headers.get("location"), `https://${host}/${locale}/contact?topic=wedding`);
  }
  const english = await env.run("/contact?topic=wedding", "GET", host, { cookie: "rpc_locale=en" });
  assert.equal(english.headers.get("location"), null);
  assert.equal(english.headers.get("x-middleware-request-x-locale"), "en");
  assert.equal(english.headers.get("x-middleware-next"), "1");
  assert.equal(env.sessionChecks, 0);
});

test("published Thai guest and venue pages are indexable while preview routes stay excluded", async () => {
  const env = harness();
  const host = "royalphuketcity.com";
  for (const path of ["/th", "/th/wedding-venues", "/th/meeting-events/team-building", "/th/rooms-suites", "/th/dining", "/th/twist-rooftop-restaurant-bar", "/th/yan-long-chinese-restaurant", "/th/facilities"]) {
    const thai = await env.run(path, "GET", host, { "sec-fetch-dest": "document" });
    assert.equal(thai.headers.get("x-robots-tag"), null);
    assert.equal(thai.headers.get("x-middleware-request-x-locale"), "th");
    assert.equal(thai.cookies.get("rpc_locale").value, "th");
    const english = await env.run(path.slice(3) || "/", "GET", host, { cookie: "rpc_locale=th" });
    assert.equal(english.headers.get("location"), null);
    assert.equal(english.headers.get("x-middleware-request-x-locale"), "en");
  }
  for (const path of ["/en", "/ja", "/th/rooms-suites/premier-deluxe", "/th/contact", "/th/meeting-events/unknown", "/en/wedding-venues", "/ja/wedding-venues"]) {
    const page = await env.run(path, "GET", host);
    assert.equal(page.headers.get("x-robots-tag"), "noindex, follow");
  }
  const mobile = await env.run("/th/wedding-venues", "GET", "m.royalphuketcity.com");
  assert.equal(mobile.headers.get("x-robots-tag"), "noindex, follow");
  const mobileHome = await env.run("/th", "GET", "m.royalphuketcity.com");
  assert.equal(mobileHome.headers.get("x-robots-tag"), "noindex, follow");
});
