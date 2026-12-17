// Import public, guest-facing copy. Staff edits to imported entries take precedence.
import { createRequire } from "node:module";
import { createClient } from "@supabase/supabase-js";
const require = createRequire(import.meta.url);
const { parse } = require("next/dist/compiled/node-html-parser");
const origin = "https://royalphuketcity.com";
const clean = (s) => s.replace(/\s+/g, " ").trim();

// Keep the parent and subheading for each physical column, including merged headings.
function tableFacts(table) {
  const labels = [],
    occupiedUntil = [];
  for (const [row, tr] of table.querySelectorAll("thead tr").entries()) {
    let col = 0;
    for (const cell of tr.querySelectorAll("th,td")) {
      while ((occupiedUntil[col] || 0) > row) col++;
      const width = Number(cell.getAttribute("colspan")) || 1;
      for (let n = 0; n < width; n++, col++) {
        const name = clean(cell.structuredText);
        labels[col] ||= [];
        if (name) labels[col].push(name);
        occupiedUntil[col] = row + (Number(cell.getAttribute("rowspan")) || 1);
      }
    }
  }
  return table.querySelectorAll("tbody tr").flatMap((tr) => {
    const cells = tr
      .querySelectorAll("td,th")
      .map((cell) => clean(cell.structuredText));
    if (!cells[0] || cells.length !== labels.length) return [];
    const fields = cells
      .slice(1)
      .flatMap((value, i) =>
        value && value !== "-" && labels[i + 1]?.length
          ? [labels[i + 1].join(" ") + ": " + value]
          : [],
      );
    return fields.length ? [cells[0] + " — " + fields.join(". ") + "."] : [];
  });
}
const apply = process.argv.includes("--apply");
const db =
  apply &&
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
function category(path) {
  if (/policy|terms|disclaimer|accessibility/.test(path)) return "Policies";
  if (/rooms?|suites?|accommodation|arrival-departure/.test(path))
    return "Rooms and stays";
  if (
    /dining|restaurant|twist|yan-long|breakfast|dim-sum|cafe|dinner|chinese-meal|street-food/.test(
      path,
    )
  )
    return "Dining";
  if (/facilit|spa|fitness|with-pool/.test(path))
    return "Wellness and facilities";
  if (
    /meeting|venue|event|wedding|conference|banquet|fact-sheet|product-launch/.test(
      path,
    )
  )
    return "Meetings and weddings";
  if (/promotion/.test(path)) return "Offers";
  if (
    /around|transport|attraction|airport|itinerary|things-to-do|night-market|walking-street|rainy-day|architecture|sustainability\//.test(
      path,
    )
  )
    return "Getting around";
  if (/blog|artist|sustainability|green|clients/.test(path))
    return "Hotel stories";
  return "Hotel and contact";
}
async function read(path) {
  const res = await fetch(origin + path, {
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok || new URL(res.url).origin !== origin)
    throw Error("Page unavailable " + path);
  return await res.text();
}
const sitemap = parse(await read("/sitemap.xml"));
const urls = new Set(
  sitemap
    .querySelectorAll("loc")
    .map((el) => new URL(el.text))
    .filter((u) => u.origin === origin)
    .map((u) => u.pathname),
);
for (const path of [
  "/hotel-policy",
  "/terms-conditions",
  "/privacy-policy",
  "/cookie-policy",
  "/disclaimer",
])
  urls.add(path);
let saved = 0,
  failed = 0;
const paths = [...urls];
async function worker() {
  while (paths.length) {
    const path = paths.shift();
    try {
      const dom = parse(await read(path));
      const main = dom.querySelector("main");
      if (!main) throw Error("Missing main content");
      for (const n of main.querySelectorAll(
        'script,style,form,nav,footer,dialog,[aria-hidden="true"]',
      ))
        n.remove();
      const title = (
        main.querySelector("h1")?.text ||
        dom.querySelector("title")?.text ||
        path
      ).trim();
      const details = [];
      for (const table of main.querySelectorAll("table")) {
        const rows = tableFacts(table);
        details.push(...rows);
      }
      if (path === "/facilities") {
        for (const heading of main.querySelectorAll("h2")) {
          const lines = heading.parentNode.structuredText
            .split(/\n+/)
            .map(clean);
          const name = clean(heading.text);
          if (lines[1] === name && lines[2])
            details.push(name + " — " + lines[0] + ". " + lines[2] + ".");
        }
      }
      const lines = [
        ...new Set(
          main.structuredText
            .split(/\n+/)
            .map((s) => s.replace(/\s+/g, " ").trim())
            .filter(Boolean),
        ),
      ];
      if (lines.join(" ").length < 20) throw Error("Empty source");
      const row = {
        source: origin + path,
        category: category(path),
        title,
        body: [...details, ...lines].join("\n"),
        published: true,
      };
      if (db) {
        const { error } = await db
          .from("rpc_guest_information")
          .upsert(row, { onConflict: "source", ignoreDuplicates: true });
        if (error) throw Error(error.message);
        const { error: updateError } = await db
          .from("rpc_guest_information")
          .update({ ...row, updated_at: new Date().toISOString() })
          .eq("source", row.source)
          .eq("staff_edited", false);
        if (updateError) throw Error(updateError.message);
      }
      saved++;
    } catch (e) {
      failed++;
      console.error(path, e.message);
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
// Compact, guest-ready answers from the same constants used in the site's hotel schema.
const { HOTEL_INFO } = await import("../src/lib/constants.ts");
const basics = [
  [
    "Check-in time",
    "Rooms and stays",
    "Check-in begins at " + HOTEL_INFO.checkIn + " Phuket time.",
  ],
  [
    "Check-out time",
    "Rooms and stays",
    "Check-out is by " + HOTEL_INFO.checkOut + " Phuket time.",
  ],
  [
    "Hotel address",
    "Hotel and contact",
    "You’ll find Royal Phuket City Hotel at " + HOTEL_INFO.address + ".",
  ],
  [
    "Front desk telephone",
    "Hotel and contact",
    "You can call the hotel on " + HOTEL_INFO.phone + ".",
  ],
  [
    "Reservations email",
    "Hotel and contact",
    "You can email reservations at " + HOTEL_INFO.email + ".",
  ],
];
for (const [title, category, body] of basics) {
  if (db) {
    const { error } = await db.from("rpc_guest_information").upsert(
      {
        title,
        category,
        body,
        source: origin + "/contact#" + title.toLowerCase().replaceAll(" ", "-"),
        published: true,
      },
      { onConflict: "source", ignoreDuplicates: true },
    );
    if (error) throw Error(error.message);
  }
}
console.log(
  JSON.stringify({
    pages: saved,
    failed,
    mode: apply ? "import" : "read only",
  }),
);
if (failed) process.exitCode = 1;
