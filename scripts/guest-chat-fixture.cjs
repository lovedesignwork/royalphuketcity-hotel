const fs = require("node:fs");
const ts = require("typescript");

function load(file, imports = {}, env = {}, fetch) {
  const output = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  new Function("exports", "require", "process", "fetch", output)(
    exports,
    (key) => imports[key] ?? (key === "server-only" ? {} : require(key)),
    { env },
    fetch,
  );
  return exports;
}
const modules = {
  "./contact": load("src/lib/guest-chat/contact.ts"),
  "./host": load("src/lib/guest-chat/host.ts"),
};
module.exports = { load, modules };
