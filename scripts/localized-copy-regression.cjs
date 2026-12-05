const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

function load(file, mocks = {}) {
  const module = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(source, {
    module,
    exports: module.exports,
    require: (name) => mocks[name] ?? require(name),
  });
  return module.exports;
}

const copy = load("src/lib/i18n/copy.ts");

test("server-rendered copy translates text and accessibility labels while preserving links and form values", async () => {
  const ServerCopy = load("src/components/i18n/ServerCopy.tsx", {
    "@/lib/i18n/copy": copy,
    "@/lib/i18n/server-copy": {
      getPageTranslator: async () => copy.createTranslator({ "Thai Wedding": "태국 결혼식", "Other": "기타" }),
    },
  }).default;
  const create = React.createElement;
  const tree = create("main", {},
    create("h1", {}, "Thai Wedding"),
    create("a", { href: "/ko/wedding-venues/thai-wedding", "aria-label": "Thai Wedding" }, "Thai Wedding"),
    create("select", {}, create("option", {}, "Other")),
    create("span", { translate: "no" }, "Thai Wedding"),
  );
  const html = renderToStaticMarkup(await ServerCopy({ children: tree }));
  assert.match(html, /<h1>태국 결혼식<\/h1>/);
  assert.match(html, /href="\/ko\/wedding-venues\/thai-wedding" aria-label="태국 결혼식"/);
  assert.match(html, /<option value="Other">기타<\/option>/);
  assert.match(html, /<span translate="no">Thai Wedding<\/span>/);
});

test("CMS translations are serialized as text and keep existing article links and anchors", () => {
  const { translateArticleHtml } = load("src/lib/i18n/article-copy.ts", { "./copy": copy });
  const html = translateArticleHtml(
    '<h2 id="section-1">Room details</h2><p><a href="/rooms-suites">View rooms</a></p>',
    copy.createTranslator({ "Room details": "客房信息", "View rooms": "<查看客房>&" }),
  );
  assert.match(html, /<h2 id="section-1">[^<]+<\/h2>/);
  assert.match(html, /<a href="\/rooms-suites">&lt;[^<]+&gt;&amp;<\/a>/);
});
