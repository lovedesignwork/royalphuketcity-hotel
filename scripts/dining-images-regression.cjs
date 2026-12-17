const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// Run from the deployment directory as well as the checkout. Archive extraction
// can change Thai filenames even when the original bytes survive.
test("homepage and restaurant photo paths match published filenames exactly", () => {
  const assets = new Set(
    fs.readdirSync("public", { recursive: true })
      .map((file) => "/" + file.split(path.sep).join("/")),
  );
  for (const file of ["src/lib/constants.ts", "src/lib/restaurant-data.ts"]) {
    const source = fs.readFileSync(file, "utf8");
    const refs = Array.from(
      source.matchAll(/["'](\/images\/[^"'\n]+?\.(?:webp|jpe?g|png|avif))["']/gi),
      (match) => decodeURIComponent(match[1]),
    );
    assert.ok(refs.length, "No photo paths found in " + file);
    assert.deepEqual([...new Set(refs.filter((ref) => !assets.has(ref)))], [], file);
  }
});
