// Refreshes the world library (every motorcycle and car model with a photo) from
// Wikidata, which is free and in the public domain. Run: npm run update:library
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../frontend/public/library");
const MAKER_SUFFIX = / (Motor Corporation|Motor Company|Motorcycles?( Ltd| Company)?|Motors|Motorrad|Company|Corporation|Ltd\.?)$/;
const TYPES = { bikes: ["Q23866334", "Q34493"], cars: ["Q3231690"] };

async function ask(query) {
  const response = await fetch("https://query.wikidata.org/sparql", {
    method: "POST",
    headers: { Accept: "text/csv", "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "VehicleLibrary/1.0" },
    body: new URLSearchParams({ query }),
    signal: AbortSignal.timeout(65_000),
  });
  if (!response.ok) throw new Error(`Wikidata answered ${response.status}`);
  return parseCsv(await response.text());
}

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (char !== "\r") cell += char;
  }
  return rows.slice(1);
}

// Wikimedia stores each file under the first two characters of its name's MD5.
function photoPath(url) {
  let name;
  try {
    name = decodeURIComponent(url.split("Special:FilePath/")[1] || "").replace(/ /g, "_");
  } catch {
    return "";
  }
  if (!/\.(jpe?g|png|webp)$/i.test(name)) return "";
  name = name.charAt(0).toUpperCase() + name.slice(1);
  return `${createHash("md5").update(name).digest("hex").slice(0, 2)}/${name}`;
}

async function build(kind) {
  const classes = TYPES[kind].map((id) => `wd:${id}`).join(" ");
  const rows = await ask(`SELECT ?i (SAMPLE(?l) AS ?name) (SAMPLE(?ml) AS ?maker) (MIN(YEAR(?d)) AS ?year) (SAMPLE(?im) AS ?photo) (SAMPLE(?t) AS ?wiki) WHERE {
    VALUES ?c { ${classes} } ?i wdt:P31 ?c; wdt:P18 ?im; rdfs:label ?l. FILTER(LANG(?l)="en")
    OPTIONAL { ?i wdt:P176|wdt:P1716 ?m. ?m rdfs:label ?ml. FILTER(LANG(?ml)="en") }
    OPTIONAL { ?i wdt:P571|wdt:P2754|wdt:P5444 ?d }
    OPTIONAL { ?a schema:about ?i; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t }
  } GROUP BY ?i`);
  const models = rows
    // Real models start with a capital or a number. Anyone can edit a Wikidata label, and the odd
    // ones out were vandalism or general terms, so use the article title or leave the row out.
    .map(([item, name, ...rest]) => [item, /^\p{Ll}/u.test(name) ? rest[3] : name, ...rest])
    .filter(([, name]) => name)
    .map(([item, name, maker, year, photo, wiki]) => [item.split("/").pop(), name, maker.replace(MAKER_SUFFIX, ""), Number(year) || 0, photoPath(photo), wiki === name ? 1 : wiki || 0])
    .filter((model) => model[4] && !/^Q\d+$/.test(model[1]))
    .sort((a, b) => a[1].localeCompare(b[1], "en"));
  if (models.length < 1000) throw new Error(`Only ${models.length} ${kind} came back, so the old file was kept`);
  await fs.mkdir(OUT, { recursive: true });
  await fs.writeFile(path.join(OUT, `${kind}.json`), JSON.stringify({ updated: new Date().toISOString().slice(0, 10), models }));
  console.log(`${kind}: ${models.length} models`);
}

for (const kind of Object.keys(TYPES)) await build(kind);
