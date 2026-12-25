const { getNews } = require("./news");
const { getCalendar, getStandings } = require("./racing");
const { findCity, findDealers } = require("./places");

// The live feeds, and how many seconds a browser may keep each answer.
const FEEDS = {
  news: [() => getNews(), 300],
  calendar: [() => getCalendar(), 600],
  standings: [() => getStandings(), 600],
  cities: [(query) => findCity(query.q), 3600],
  dealers: [(query) => findDealers(query.lat, query.lon, query.radius), 3600],
};

async function readFeed(name, query) {
  const [load, maxAge] = FEEDS[name];
  const { data, at, stale } = await load(query);
  return { maxAge, body: { success: true, data, updatedAt: new Date(at).toISOString(), stale } };
}

function liveError(error) {
  const status = error.status || error.statusCode || 502;
  return { status, message: status < 500 ? error.message : "The live source is not answering right now" };
}

// The same feeds as a Vercel function, so the site has live data without a second server.
async function serverless(req, res) {
  const { feed, ...query } = req.query;
  if (!Object.hasOwn(FEEDS, feed)) return res.status(404).json({ success: false, message: "Not found" });
  try {
    const { maxAge, body } = await readFeed(feed, query);
    res.setHeader("Cache-Control", `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 12}`);
    res.status(200).json(body);
  } catch (error) {
    const { status, message } = liveError(error);
    if (status >= 500) console.error(`live/${feed}: ${error.message}`);
    res.status(status).json({ success: false, message });
  }
}

module.exports = { FEEDS, readFeed, liveError, serverless };
