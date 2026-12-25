const RSSParser = require("rss-parser");
const { cached } = require("./cache");

const parser = new RSSParser({
  timeout: 12_000,
  headers: { "User-Agent": "MotorcycleSite/2.0" },
  customFields: { item: [["media:content", "media", { keepArray: true }], ["media:thumbnail", "thumb"], ["content:encoded", "encoded"]] },
});

const FEEDS = [
  { id: "rushlane", name: "RushLane", topic: "India", url: "https://www.rushlane.com/feed" },
  { id: "rideapart", name: "RideApart", topic: "World", url: "https://www.rideapart.com/rss/articles/all/" },
  { id: "ultimate", name: "Ultimate Motorcycling", topic: "World", url: "https://ultimatemotorcycling.com/feed/" },
  { id: "bikeexif", name: "Bike EXIF", topic: "Custom", url: "https://www.bikeexif.com/feed" },
  { id: "webbikeworld", name: "webBikeWorld", topic: "World", url: "https://www.webbikeworld.com/feed/" },
];

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…" };

function toText(html = "") {
  return String(html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(x?)([0-9a-f]+);/gi, (match, hex, code) => {
      const point = parseInt(code, hex ? 16 : 10);
      return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
    })
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\s+/g, " ")
    .trim();
}

function shorten(text, limit) {
  if (text.length <= limit) return text;
  return `${text.slice(0, text.lastIndexOf(" ", limit)).replace(/[,.;:]$/, "")}…`;
}

function httpUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function findImage(item) {
  const inline = String(item.encoded || item.content || "").match(/<img[^>]+src=["']([^"']+)/i)?.[1];
  return httpUrl(item.media?.[0]?.$?.url || item.thumb?.$?.url || item.enclosure?.url || inline);
}

function toArticle(feed, item) {
  const url = httpUrl(item.link);
  const date = new Date(item.isoDate || item.pubDate || "");
  if (!url || !item.title || Number.isNaN(date.getTime())) return null;
  return {
    id: `${feed.id}:${item.guid || url}`,
    title: toText(item.title),
    summary: shorten(toText(item.contentSnippet || item.content), 150),
    url,
    image: findImage(item),
    source: feed.name,
    topic: feed.topic,
    publishedAt: date.toISOString(),
  };
}

async function getNews() {
  return cached("news", 10 * 60_000, async () => {
    const results = await Promise.allSettled(
      FEEDS.map(async (feed) => {
        const parsed = await parser.parseURL(feed.url);
        return parsed.items.map((item) => toArticle(feed, item)).filter(Boolean);
      })
    );
    const seen = new Set();
    const articles = results
      .flatMap((result) => (result.status === "fulfilled" ? result.value : []))
      .filter((article) => !seen.has(article.url) && seen.add(article.url))
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, 80);
    if (!articles.length) throw new Error("No news source answered");
    return {
      articles,
      sources: FEEDS.map((feed, index) => ({ name: feed.name, ok: results[index].status === "fulfilled" })),
    };
  });
}

module.exports = { getNews, toArticle, toText, FEEDS };
