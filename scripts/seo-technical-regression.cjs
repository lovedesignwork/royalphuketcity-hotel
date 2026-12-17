// Offline technical SEO regression checks. Blog data is mocked; no network requests.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const test = require("node:test");
const root = path.resolve(__dirname, "..");

function harness({ posts = [], blogError = false } = {}) {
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
      if (name === "@/lib/blog") return { getPublishedPostSitemapEntries: async () => {
        if (blogError) throw new Error("Database unavailable");
        return posts;
      } };
      if (name.startsWith("@/")) return load(`src/${name.slice(2)}.ts`);
      if (name.startsWith(".")) return load(path.resolve(path.dirname(resolved), `${name}.ts`));
      throw new Error(`Unexpected dependency: ${name}`);
    }
    vm.runInNewContext(source, { require: localRequire, module, exports: module.exports, URL, Date, console }, { filename: resolved });
    return module.exports;
  }
  return { load };
}

test("canonical URLs ignore tracking/hash and normalize locale and trailing slashes", () => {
  const { getPageAlternates } = harness().load("src/lib/seo-utils.ts");
  assert.equal(getPageAlternates("/rooms-suites/?utm_source=test#rooms").canonical, "https://royalphuketcity.com/rooms-suites");
  assert.equal(getPageAlternates("/th/rooms-suites", "th").canonical, "https://royalphuketcity.com/th/rooms-suites");
  assert.equal(getPageAlternates("/th", "en").canonical, "https://royalphuketcity.com/");
  assert.equal(getPageAlternates("/contact").languages, undefined);
});

test("room metadata points to its actual route and branding appears once", () => {
  const { generatePageMetadata, generateRoomMetadata } = harness().load("src/lib/seo-utils.ts");
  const room = generateRoomMetadata({ name: "Premier Deluxe", slug: "premier-deluxe", category: "Room", description: [] });
  assert.equal(room.alternates.canonical, "https://royalphuketcity.com/rooms-suites/premier-deluxe");
  const page = generatePageMetadata({ title: "Contact | Royal Phuket City Hotel", description: "Contact the hotel", path: "/contact" });
  assert.equal(page.title.absolute, "Contact | Royal Phuket City Hotel");
  assert.equal(page.openGraph.url, page.alternates.canonical);
  assert.equal(page.openGraph.images[0].url, "https://royalphuketcity.com/images/og-image.jpg");
});

test("Thai previews remain noindex without prematurely advertising translations", () => {
  const { generatePageMetadata } = harness().load("src/lib/seo-utils.ts");
  const page = generatePageMetadata({ title: "Contact", description: "Contact", path: "/contact", locale: "th" });
  assert.equal(page.robots.index, false);
  assert.equal(page.robots.googleBot.index, false);
  assert.equal(page.alternates.languages, undefined);
});

test("the Thai homepage and English homepage reference each other and canonicalize to themselves", () => {
  const env = harness();
  const { getPageAlternates } = env.load("src/lib/seo-utils.ts");
  const { isIndexableLocale } = env.load("src/lib/seo-indexing.ts");
  const en = "https://royalphuketcity.com/";
  const th = "https://royalphuketcity.com/th";
  for (const locale of ["en", "th"]) {
    const page = getPageAlternates("/th/?utm_source=test", locale);
    assert.equal(page.canonical, locale === "th" ? th : en);
    assert.deepEqual({ ...page.languages }, { en, th, "x-default": en });
    assert.equal(isIndexableLocale(locale, "/"), true);
  }
  assert.equal(isIndexableLocale("ja", "/"), false);
  assert.equal(getPageAlternates("/", "ja").languages, undefined);
});

test("published Thai venue and guest URLs have reciprocal hreflang and a self canonical", () => {
  const env = harness();
  const { generatePageMetadata, getPageAlternates } = env.load("src/lib/seo-utils.ts");
  const { THAI_VENUE_PATHS, THAI_GUEST_PATHS } = env.load("src/lib/seo-indexing.ts");
  for (const path of [...THAI_VENUE_PATHS, ...THAI_GUEST_PATHS]) {
    const en = `https://royalphuketcity.com${path}`;
    const th = `https://royalphuketcity.com/th${path}`;
    const english = getPageAlternates(path);
    const thai = generatePageMetadata({ title: "สถานที่จัดงาน", description: "ภูเก็ต", path, locale: "th" });
    assert.equal(english.canonical, en);
    assert.equal(thai.alternates.canonical, th);
    assert.equal(thai.robots?.index, undefined);
    assert.equal(thai.openGraph.url, th);
    assert.equal(thai.openGraph.locale, "th_TH");
    assert.match(thai.title.absolute, /โรงแรมรอยัล ภูเก็ต ซิตี้$/);
    for (const alternates of [english, thai.alternates]) {
      assert.equal(alternates.languages.en, en);
      assert.equal(alternates.languages.th, th);
      assert.equal(alternates.languages["x-default"], en);
    }
    assert.equal(getPageAlternates(path, "ja").languages, undefined);
  }
  assert.equal(getPageAlternates("/meeting-events/unknown", "th").languages, undefined);
});

test("Thai planning guides link to published local venues and describe different search needs", () => {
  const { load } = harness();
  const { THAI_WEDDING_PLANNING_GUIDE: weddings, THAI_MEETING_PLANNING_GUIDE: meetings } = load("src/lib/venue-planning-data.ts");
  const { THAI_VENUE_PATHS } = load("src/lib/seo-indexing.ts");
  const { localizeHref } = load("src/lib/i18n/path.ts");
  const { getLocalizedMiceType, getMeetingPageCopy } = load("src/lib/i18n/meeting-copy.ts");
  const { getLocalizedWeddingType, getWeddingPageCopy } = load("src/lib/i18n/wedding-copy.ts");
  assert.match(getWeddingPageCopy("th").metaTitle, /สถานที่จัดงานแต่งงานในภูเก็ต/);
  assert.match(getMeetingPageCopy("th").metaTitle, /ห้องประชุมและห้องสัมมนาในภูเก็ต/);
  const titles = new Set();
  for (const route of THAI_VENUE_PATHS) {
    const [, section, slug] = route.split("/");
    if (!slug) continue;
    const item = section === "meeting-events" ? getLocalizedMiceType(slug, "th") : getLocalizedWeddingType(slug, "th");
    assert.match(item.pageTitle, /ภูเก็ต/);
    assert.match(item.metaDescription, /[ก-ฮ]/);
    assert(!titles.has(item.pageTitle));
    titles.add(item.pageTitle);
  }
  for (const guide of [weddings, meetings]) {
    const links = [...guide.options.map(option => option.link), ...guide.links];
    for (const { href } of links) {
      if (href.startsWith("#") || href === "/rooms-suites") continue;
      assert(THAI_VENUE_PATHS.includes(href.split("#")[0]), href);
      assert.equal(localizeHref(href, "th"), "/th" + href);
    }
  }
});

test("preview languages with no indexable routes have a blanket noindex header", async () => {
  const env = harness();
  const headers = await env.load("next.config.ts").default.headers();
  for (const locale of ["ru", "ar", "hi", "ja", "ko", "zh"]) {
    const route = headers.find(({ source }) => source === `/${locale}/:path*`);
    assert(route?.headers.some(({ key, value }) => key.toLowerCase() === "x-robots-tag" && /\bnoindex\b/.test(value)));
  }
  assert(!headers.some(({ source }) => source === "/th/:path*"));
});

test("language links preserve their destination, query and fragment", () => {
  const { localizeHref } = harness().load("src/lib/i18n/path.ts");
  assert.equal(localizeHref("/ja/blog?page=2#more", "ar"), "/ar/blog?page=2#more");
  assert.equal(localizeHref("/ar#rooms", "en"), "/#rooms");
  assert.equal(localizeHref("/m/rooms", "ko"), "/ko/m/rooms");
  assert.equal(localizeHref("/ko/meeting-events/product-launch", "zh"), "/zh/meeting-events/product-launch");
  assert.equal(localizeHref("/admin/settings", "ru"), "/admin/settings");
  assert.equal(localizeHref("//example.com/file", "th"), "//example.com/file");
});

test("sitemap covers every real page type without duplicates or preview/admin/guest URLs", async () => {
  const env = harness();
  const sitemap = await env.load("src/app/sitemap.ts").default();
  const urls = new Set(sitemap.map(({ url }) => url));
  assert.equal(urls.size, sitemap.length);
  assert(urls.has("https://royalphuketcity.com/th"));
  assert(!urls.has("https://royalphuketcity.com/th/"));
  for (const slug of env.load("src/lib/seo-pages-data.ts").SEO_PAGE_SLUGS) assert(urls.has(`https://royalphuketcity.com/${slug}`));
  for (const slug of Object.keys(env.load("src/lib/room-data.ts").ROOM_DETAILS)) assert(urls.has(`https://royalphuketcity.com/rooms-suites/${slug}`));
  for (const slug of env.load("src/lib/wedding-types-data.ts").WEDDING_TYPE_SLUGS) assert(urls.has(`https://royalphuketcity.com/wedding-venues/${slug}`));
  for (const slug of env.load("src/lib/mice-event-types-data.ts").MICE_EVENT_TYPE_SLUGS) assert(urls.has(`https://royalphuketcity.com/meeting-events/${slug}`));
  const venues = [...urls].filter((url) => /\/(?:wedding-venues|meeting-events)(?:\/|$)/.test(new URL(url).pathname) && !new URL(url).pathname.startsWith("/th/"));
  const thai = [...urls].filter((url) => new URL(url).pathname.startsWith("/th/"));
  const guestPages = ["/rooms-suites","/dining","/twist-rooftop-restaurant-bar","/yan-long-chinese-restaurant","/facilities"];
  for (const path of guestPages) assert(urls.has(`https://royalphuketcity.com${path}`));
  assert.deepEqual(thai.sort(), [...venues, ...guestPages.map(path => `https://royalphuketcity.com${path}`)].map((url) => new URL(`/th${new URL(url).pathname}`, url).href).sort());
  for (const entry of sitemap) {
    assert(!/^\/(?:ru|ar|hi|ja|ko|zh|admin|api|m)(?:\/|$)/.test(new URL(entry.url).pathname));
    assert.equal(entry.lastModified, undefined);
    assert.equal(entry.priority, undefined);
    assert.equal(entry.changeFrequency, undefined);
  }
  for (const route of ["hotel-policy", "privacy-policy", "cookie-policy", "terms-conditions", "disclaimer"]) {
    assert(!urls.has(`https://royalphuketcity.com/${route}`), `Noindexed policy route must not be submitted: ${route}`);
  }
});

test("sitemap keeps article timestamps private and encodes slugs", async () => {
  const posts = [
    { slug: "hotel-news", updated_at: "2025-04-05T12:00:00Z", published_at: "2025-03-01T12:00:00Z" },
    { slug: "guide & tips", updated_at: "invalid", published_at: "2025-01-01T00:00:00Z" },
    { slug: "missing-date", updated_at: "2099-01-01T00:00:00Z" },
  ];
  const sitemap = await harness({ posts }).load("src/app/sitemap.ts").default();
  const news = sitemap.find(({ url }) => url.endsWith("/hotel-news"));
  assert.equal(news.lastModified, undefined);
  const guide = sitemap.find(({ url }) => url.endsWith("/guide%20%26%20tips"));
  assert.equal(guide.lastModified, undefined);
  assert.equal(sitemap.find(({ url }) => url.endsWith("/missing-date")).lastModified, undefined);
});

test("sitemap fails regeneration on database failure instead of caching missing articles", async () => {
  await assert.rejects(harness({ blogError: true }).load("src/app/sitemap.ts").default(), /Database unavailable/);
});

test("robots permits rendering resources and noindex pages while excluding APIs", () => {
  const robots = harness().load("src/app/robots.ts").default();
  // Named groups replace the wildcard policy; each must retain API exclusions
  // without blocking the assets or pages needed to read noindex metadata.
  for (const agent of ["*", "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Googlebot", "Googlebot-Image", "bingbot"]) {
    const rule = robots.rules.find(({ userAgent }) => [userAgent].flat().includes(agent));
    assert(rule, `Missing crawler policy: ${agent}`);
    assert.equal(rule.allow, "/");
    for (const route of ["/wedding-venues", "/meeting-events", "/_next/static/app.js", "/_next/image", "/m/contact", "/admin/login"]) {
      assert(!rule.disallow.some((blocked) => route.startsWith(blocked.replace(/\$$/, ""))), `${agent}: ${route}`);
    }
    assert(rule.disallow.includes("/api$"));
    assert(rule.disallow.includes("/api/"));
  }
  assert.equal(robots.sitemap, "https://royalphuketcity.com/sitemap.xml");
});
