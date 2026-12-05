// Generate offline catalogs from public website copy. Visitors do not call a
// translation service. An optional origin adds public CMS content from its sitemap.
const fs = require("node:fs/promises");
const path = require("node:path");
const ts = require("typescript");
const { parseDocument } = require("htmlparser2");

const languages = ["th", "ru", "ar", "hi", "ja", "ko", "zh"];
const catalogDirectory = "src/lib/i18n/catalogs";
const clientDirectory = "src/lib/i18n/client-catalogs";
const dictionaryFile = "src/lib/i18n/translated-messages.json";
const source = new Set();
const dictionary = new Set();
const excluded = /^(script|style|code|pre|noscript|svg|iframe|textarea)$/;
const attributes = ["aria-label", "alt", "title", "placeholder"];
const copyFiles = /^(?:constants|.+-data|around-phuket|article-content|inquiry-categories|pre-footer|spa-treatments|guest-form-validation|twist-festive)\.ts$/;
const normalize = (text) => text.replace(/\s+/g, " ").trim();

async function writeClientCatalogs(selectedLanguages) {
  const strings = new Set();
  const formCopyKeys = new Set();
  function collect(file, code) {
    const document = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
    function walk(node) {
      if (ts.isPropertyAccessExpression(node) && node.expression.getText(document) === "t") {
        formCopyKeys.add(node.name.text);
      }
      if (ts.isJsxText(node)) {
        for (const child of parseDocument(node.text).children) {
          if (child.type === "text") strings.add(normalize(child.data).toLowerCase());
        }
      } else if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
        strings.add(normalize(node.text).toLowerCase());
      }
      ts.forEachChild(node, walk);
    }
    walk(document);
  }
  await Promise.all([
    readTree("src/app", (name) => /\.tsx$/.test(name), (file, code) => {
      if (code.includes("<ClientCopy>")) collect(file, code);
    }),
    readTree("src/components", (name) => /\.tsx$/.test(name), (file, code) => {
      if (code.includes("<ClientCopy>")) collect(file, code);
    }),
    readTree("src/lib", (name) => /^(constants|guest-form-validation|twist-festive)\.ts$/.test(name), collect),
  ]);
  for (const file of ["wedding-copy.ts", "meeting-copy.ts"]) {
    const code = await fs.readFile(path.join("src/lib/i18n", file), "utf8");
    const document = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
    function walk(node) {
      if (ts.isPropertyAssignment(node) && formCopyKeys.has(node.name.getText(document)) &&
          ts.isStringLiteralLike(node.initializer)) {
        strings.add(normalize(node.initializer.text).toLowerCase());
      }
      ts.forEachChild(node, walk);
    }
    walk(document);
  }
  await fs.mkdir(clientDirectory, { recursive: true });
  for (const locale of selectedLanguages) {
    const catalog = JSON.parse(await fs.readFile(path.join(catalogDirectory, `${locale}.json`), "utf8"));
    const clientEntries = Object.entries(catalog).filter(([key]) => strings.has(key.toLowerCase()));
    await fs.writeFile(path.join(clientDirectory, `${locale}.json`), JSON.stringify(Object.fromEntries(clientEntries)) + "\n");
    console.log(`${locale}: ${clientEntries.length} interactive translations`);
  }
}

function add(raw, entries = source) {
  const text = normalize(raw);
  if (!/[A-Za-z]{2}/.test(text) || /^[\d\W_]+$/.test(text)) return;
  if (/^(?:https?:|mailto:|tel:|\/|#|@|[a-z]+[:=]|\{|--)/.test(text)) return;
  if (/^\S+@\S+|^[a-z0-9_-]+\.[a-z0-9]+$/i.test(text)) return;
  entries.add(text);
}

function readHtml(html) {
  function walk(node) {
    if (excluded.test(node.name) || node.attribs?.translate === "no") return;
    if (node.type === "text") add(node.data);
    for (const attr of attributes) if (node.attribs?.[attr]) add(node.attribs[attr]);
    for (const child of node.children ?? []) walk(child);
  }
  walk(parseDocument(html));
}

async function readTree(folder, accept, handle) {
  for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
    if (entry.name === "admin" || entry.name === "internalreport" || entry.name === "api") continue;
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) await readTree(file, accept, handle);
    else if (accept(entry.name)) await handle(file, await fs.readFile(file, "utf8"));
  }
}

function readTypescript(file, code) {
  const document = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  function walk(node) {
    if (ts.isJsxText(node)) readHtml(node.text);
    if (ts.isStringLiteralLike(node)) {
      const parent = node.parent;
      const attribute = ts.isJsxAttribute(parent) ? parent : null;
      if (!ts.isImportDeclaration(parent) &&
          !ts.isExportDeclaration(parent) &&
          !ts.isLiteralTypeNode(parent) &&
          !(ts.isPropertyAssignment(parent) && parent.name === node) &&
          (!attribute || attributes.includes(attribute.name.getText(document)))) {
        // Exclude route slugs, CSS class strings and machine identifiers.
        if (/\s|^[A-Z][a-z]+$/.test(node.text) &&
            !/(?:\S+:\S+\s|\b(?:flex|block|hidden|grid|relative|absolute)\s+[a-z]+-\d|\b(?:px|py|text|bg|border)-[\w\[])/.test(node.text)) {
          if (/<[a-z][^>]*>/i.test(node.text)) readHtml(node.text);
          else add(node.text);
        }
      }
    }
    ts.forEachChild(node, walk);
  }
  walk(document);
}

async function parallel(items, limit, callback) {
  let next = 0;
  await Promise.all(Array.from({ length: limit }, async () => {
    while (next < items.length) {
      const index = next++;
      await callback(items[index]);
    }
  }));
}

async function fetchText(url, retries = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      if (attempt >= retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
    }
  }
}

async function crawl(origin) {
  const sitemap = await fetchText(new URL("/sitemap.xml", origin));
  const routes = new Set(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => new URL(url).pathname));
  for (const route of ["/hotel-policy", "/privacy-policy", "/terms-conditions", "/cookie-policy", "/disclaimer"]) routes.add(route);
  await parallel([...routes], 8, async (route) => {
    try {
      readHtml(await fetchText(new URL(route, origin)));
    } catch (error) {
      console.warn(`${route}: ${error.message}`);
    }
  });
  console.log(`Collected public HTML from ${routes.size} routes.`);
}

async function translate(locale, entries) {
  const translations = Object.create(null);
  const batches = [];
  let batch = [];
  let length = 0;
  for (const entry of entries) {
    const size = encodeURIComponent(entry).length + 4;
    if (batch.length && (length + size > 6500 || batch.length === 80)) {
      batches.push(batch);
      batch = [];
      length = 0;
    }
    batch.push(entry);
    length += size;
  }
  if (batch.length) batches.push(batch);

  await parallel(batches, 5, async (batch) => {
    const url = new URL("https://translate.googleapis.com/translate_a/t");
    url.search = new URLSearchParams({
      client: "dict-chrome-ex",
      sl: "en",
      tl: locale === "zh" ? "zh-CN" : locale,
    }).toString();
    for (const entry of batch) url.searchParams.append("q", entry);
    const result = JSON.parse(await fetchText(url));
    if (result.length !== batch.length || result.some((item) => typeof item !== "string")) {
      throw new Error(`Unexpected response for ${locale} (${batch.length} strings)`);
    }
    batch.forEach((entry, i) => { if (result[i] && result[i] !== entry) translations[entry] = result[i]; });
  });
  return translations;
}

async function main() {
  const [, , origin, ...requestedLanguages] = process.argv;
  if (requestedLanguages.some((locale) => !languages.includes(locale))) {
    throw new Error(`Supported languages: ${languages.join(", ")}`);
  }
  const selectedLanguages = requestedLanguages.length ? [...new Set(requestedLanguages)] : languages;
  if (origin === "--client-only") {
    await writeClientCatalogs(selectedLanguages);
    return;
  }
  await fs.mkdir(catalogDirectory, { recursive: true });
  await Promise.all([
    readTree("src/app", (name) => /\.tsx$/.test(name), readTypescript),
    readTree("src/components", (name) => /\.tsx$/.test(name), readTypescript),
    readTree("src/lib", (name) => copyFiles.test(name), readTypescript),
    readTree("content/blog", (name) => /\.html$/.test(name), (_, html) => readHtml(html)),
    origin && crawl(origin),
  ]);
  const messages = await fs.readFile("src/lib/i18n/messages.ts", "utf8");
  const document = ts.createSourceFile("messages.ts", messages, ts.ScriptTarget.Latest, true);
  const english = document.statements
    .filter(ts.isVariableStatement)
    .flatMap((node) => [...node.declarationList.declarations])
    .find((node) => node.name.getText(document) === "en");
  function collectDictionary(node) {
    if (ts.isStringLiteralLike(node)) dictionary.add(normalize(node.text));
    ts.forEachChild(node, collectDictionary);
  }
  collectDictionary(english.initializer);
  for (const entry of dictionary) source.add(entry);

  const entries = [...source].sort();
  const dictionaries = await fs.readFile(dictionaryFile, "utf8").then(JSON.parse, (error) => {
    if (error.code !== "ENOENT") throw error;
    return {};
  });
  console.log(`Translating ${entries.length} public strings.`);
  await parallel(selectedLanguages, 3, async (locale) => {
    const file = path.join(catalogDirectory, `${locale}.json`);
    const previous = await fs.readFile(file, "utf8").then(JSON.parse, () => ({}));
    const translations = { ...previous, ...await translate(locale, entries.filter((key) => !Object.hasOwn(previous, key))) };
    const ordered = Object.fromEntries(Object.keys(translations).sort().map((key) => [key, translations[key]]));
    await fs.writeFile(file, JSON.stringify(ordered) + "\n");
    if (locale !== "th") {
      dictionaries[locale] = Object.fromEntries([...dictionary]
        .filter((key) => Object.hasOwn(ordered, key))
        .map((key) => [key, ordered[key]]));
    }
    console.log(`${locale}: ${Object.keys(ordered).length} translations`);
  });
  await fs.writeFile(dictionaryFile, JSON.stringify(Object.fromEntries(
    languages.filter((locale) => locale !== "th").map((locale) => [locale, dictionaries[locale]])
  ), null, 2) + "\n");
  await writeClientCatalogs(selectedLanguages);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
