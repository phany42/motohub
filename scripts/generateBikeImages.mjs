import fs from "fs/promises";
import path from "path";
import axios from "axios";
import { allBikes, brandShowcase } from "../frontend/src/data/bikes.js";

const root = process.cwd();
const outPath = path.join(root, "frontend", "src", "data", "bikeImages.js");

const brandPageSlug = {
  "royal-enfield": "royal-enfield",
  yamaha: "yamaha",
  honda: "honda",
  ktm: "ktm",
  tvs: "tvs",
  hero: "hero",
  suzuki: "suzuki",
  kawasaki: "kawasaki",
  triumph: "triumph",
  bmw: "bmw",
  ducati: "ducati",
  "harley-davidson": "harley-davidson",
  bajaj: "bajaj",
};

const brandSynonyms = {
  "royal-enfield": ["royal", "enfield", "re"],
  yamaha: ["yamaha"],
  honda: ["honda"],
  ktm: ["ktm"],
  tvs: ["tvs"],
  hero: ["hero"],
  suzuki: ["suzuki"],
  kawasaki: ["kawasaki", "ninja", "z900"],
  triumph: ["triumph"],
  bmw: ["bmw", "motorrad"],
  ducati: ["ducati"],
  "harley-davidson": ["harley", "davidson", "harley-davidson"],
  bajaj: ["bajaj", "pulsar", "dominar"],
};

function normalizeText(value) {
  return value
    .toLowerCase()
    .replace(/[()/.]/g, " ")
    .replace(/[^a-z0-9+\- ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(value) {
  return normalizeText(value)
    .split(" ")
    .filter(Boolean)
    .map((token) =>
      token
        .replace(/^version$/, "v")
        .replace(/^and$/, "")
        .replace(/^the$/, "")
        .replace(/^model$/, "")
    )
    .filter(Boolean);
}

function scoreMatch(bike, candidateName) {
  const bikeTokens = tokenize(bike.name);
  const candidateTokens = tokenize(candidateName);

  const brandHints = brandSynonyms[bike.brandSlug] ?? [];
  const bikeSet = new Set(bikeTokens);
  const candidateSet = new Set(candidateTokens);

  let score = 0;

  for (const token of bikeSet) {
    if (candidateSet.has(token)) {
      score += 3;
    }

    if (token.length > 2) {
      const partial = [...candidateSet].some((item) => item.includes(token) || token.includes(item));
      if (partial) {
        score += 1;
      }
    }
  }

  const bikeNumbers = bikeTokens.filter((token) => /^\d+$/.test(token));
  const candidateNumbers = candidateTokens.filter((token) => /^\d+$/.test(token));

  for (const num of bikeNumbers) {
    if (candidateNumbers.includes(num)) {
      score += 6;
    }
  }

  const bikeJoined = normalizeText(bike.name);
  const candJoined = normalizeText(candidateName);
  if (candJoined.includes(bikeJoined) || bikeJoined.includes(candJoined)) {
    score += 10;
  }

  if (brandHints.some((hint) => candJoined.includes(hint))) {
    score += 2;
  }

  if (candJoined.includes("scooter") || candJoined.includes("rayzr") || candJoined.includes("fascino")) {
    score -= 6;
  }

  return score;
}

function toCleanPng(sourceUrl) {
  if (!sourceUrl) {
    return null;
  }

  const noProtocol = sourceUrl.replace(/^https?:\/\//i, "");
  const encoded = encodeURIComponent(noProtocol);
  return `https://wsrv.nl/?url=${encoded}&output=png&w=1200&h=800&fit=contain&bg=ffffff`;
}

async function fetchBrandCatalog(brandSlug) {
  const pageSlug = brandPageSlug[brandSlug] || brandSlug;
  const url = `https://www.bikedekho.com/${pageSlug}-bikes`;

  try {
    const response = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        "Accept-Language": "en-US,en;q=0.9",
      },
      timeout: 30000,
    });

    const html = response.data;
    const matches = [...html.matchAll(/"name":"([^"]+)","image":"([^"]+)"/g)];
    const unique = new Map();

    for (const match of matches) {
      const name = match[1];
      const image = match[2];
      if (!name || !image) continue;
      if (!image.startsWith("http")) continue;
      if (!unique.has(name)) {
        unique.set(name, image);
      }
    }

    return [...unique.entries()].map(([name, image]) => ({ name, image }));
  } catch (error) {
    console.error(`failed brand fetch ${brandSlug}:`, error.message);
    return [];
  }
}

async function fetchCommonsFallback(term) {
  const query = encodeURIComponent(`${term} motorcycle`);
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${query}&gsrnamespace=6&gsrlimit=4&prop=imageinfo&iiprop=url&format=json`;

  try {
    const response = await axios.get(url, {
      headers: { "User-Agent": "MotoHubBot/1.0 (motohub@example.com)" },
      timeout: 30000,
    });

    const pages = response.data?.query?.pages ? Object.values(response.data.query.pages) : [];
    const candidate = pages
      .filter((page) => page?.imageinfo?.[0]?.url)
      .map((page) => ({ title: page.title || "", image: page.imageinfo[0].url }))
      .sort((a, b) => {
        const aPng = a.title.toLowerCase().endsWith(".png") ? 1 : 0;
        const bPng = b.title.toLowerCase().endsWith(".png") ? 1 : 0;
        return bPng - aPng;
      })[0];

    return candidate?.image ?? null;
  } catch {
    return null;
  }
}

async function main() {
  const brandCatalogMap = {};
  for (const brand of brandShowcase) {
    brandCatalogMap[brand.slug] = await fetchBrandCatalog(brand.slug);
  }

  const output = {};
  const report = [];

  for (const bike of allBikes) {
    const candidates = brandCatalogMap[bike.brandSlug] ?? [];

    let best = null;
    for (const candidate of candidates) {
      const score = scoreMatch(bike, candidate.name);
      if (!best || score > best.score) {
        best = { ...candidate, score };
      }
    }

    let selected = best?.score >= 6 ? best.image : null;

    if (!selected) {
      selected = await fetchCommonsFallback(`${bike.brand} ${bike.name}`);
    }

    output[bike.id] = toCleanPng(selected) || `https://wsrv.nl/?url=${encodeURIComponent("images.unsplash.com/photo-1558980394-d3f558f36b97")}&output=png&w=1200&h=800&fit=cover`;
    report.push({ bike: `${bike.brand} ${bike.name}`, score: best?.score ?? -1, source: selected || "fallback" });
  }

  const lines = [
    "export const bikeImageMap = ",
    JSON.stringify(output, null, 2),
    ";\n",
  ];

  await fs.writeFile(outPath, lines.join(""), "utf8");

  const weak = report.filter((item) => item.score < 6);
  console.log(`generated ${Object.keys(output).length} image mappings`);
  console.log(`weak matches: ${weak.length}`);
  if (weak.length) {
    console.log(weak.slice(0, 20));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
