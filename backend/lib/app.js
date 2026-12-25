const crypto = require("crypto");
const path = require("path");
const express = require("express");
const cors = require("cors");
const { createStore } = require("./store");
const { createAccounts } = require("./accounts");
const { createListings } = require("./listings");
const { getNews } = require("./news");
const { getCalendar, getStandings } = require("./racing");
const { findCity, findDealers } = require("./places");

const LOCAL_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173", "http://127.0.0.1:4173"];

function originTester(patterns) {
  const tests = patterns.map((pattern) => new RegExp(`^${pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[a-z0-9-]*")}$`));
  return (origin) => tests.some((test) => test.test(origin));
}

function rateLimit(max, windowMs) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [key, entry] of hits) if (entry.until < now) hits.delete(key);
    const entry = hits.get(req.ip);
    if (!entry || entry.until < now) hits.set(req.ip, { count: 1, until: now + windowMs });
    else if (++entry.count > max) return res.status(429).json({ success: false, message: "Too many tries. Wait a few minutes and try again" });
    next();
  };
}

function safeEqual(a, b) {
  const hash = (value) => crypto.createHash("sha256").update(String(value)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
}

function createApp({ dataDir, distDir, adminToken = "", origins = [], allowAllOrigins = false, authLimit = 20 }) {
  const app = express();
  const store = createStore(dataDir);
  const accounts = createAccounts(store);
  const listings = createListings(store);
  const originAllowed = originTester([...LOCAL_ORIGINS, ...origins]);
  const slowGuessing = rateLimit(authLimit, 15 * 60_000);

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(cors({ origin: (origin, done) => done(null, !origin || allowAllOrigins || originAllowed(origin)), allowedHeaders: ["Content-Type", "Authorization"] }));
  app.use((req, res, next) => {
    res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "SAMEORIGIN" });
    next();
  });
  app.use("/api", express.json({ limit: "200kb" }));

  const send = (res, data, status = 200) => res.status(status).json({ success: true, data });
  const live = (load, maxAge) => async (req, res) => {
    const { data, at, stale } = await load(req);
    res.set("Cache-Control", `public, max-age=${maxAge}`);
    res.json({ success: true, data, updatedAt: new Date(at).toISOString(), stale });
  };

  app.get("/api/ping", (req, res) => send(res, { status: "ok" }));

  app.get("/api/live/news", live(() => getNews(), 300));
  app.get("/api/live/calendar", live(() => getCalendar(), 600));
  app.get("/api/live/standings", live(() => getStandings(), 600));
  app.get("/api/live/cities", live((req) => findCity(req.query.q), 3600));
  app.get("/api/live/dealers", live((req) => findDealers(req.query.lat, req.query.lon, req.query.radius), 3600));

  app.get("/api/listings/:type", async (req, res) => send(res, await listings.list(req.params.type)));

  app.post("/api/auth/register", slowGuessing, async (req, res) => send(res, await accounts.register(req.body || {}), 201));
  app.post("/api/auth/login", slowGuessing, async (req, res) => send(res, await accounts.login(req.body || {})));

  const signedIn = async (req, res, next) => {
    req.session = await accounts.authenticate(req.headers.authorization);
    res.set("Cache-Control", "no-store");
    next();
  };
  app.get("/api/auth/me", signedIn, async (req, res) => send(res, { user: accounts.publicUser(req.session.user), state: await accounts.getState(req.session.user.id) }));
  app.post("/api/auth/logout", signedIn, async (req, res) => {
    await accounts.logout(req.session);
    send(res, null);
  });
  app.delete("/api/auth/me", signedIn, async (req, res) => {
    await accounts.remove(req.session.user.id);
    send(res, null);
  });
  app.put("/api/user/state", signedIn, async (req, res) => send(res, await accounts.saveState(req.session.user.id, req.body)));

  const ownerOnly = (req, res, next) => {
    if (!adminToken) return res.status(503).json({ success: false, message: "Admin is switched off. Set ADMIN_TOKEN on the server to use it" });
    const given = String(req.headers.authorization || "").replace(/^Bearer /, "");
    if (!given || !safeEqual(given, adminToken)) return res.status(401).json({ success: false, message: "That admin key is not right" });
    next();
  };
  app.use("/api/admin", rateLimit(authLimit * 5, 15 * 60_000), ownerOnly);
  app.get("/api/admin/check", (req, res) => send(res, { ok: true }));
  app.post("/api/admin/:type", async (req, res) => send(res, await listings.add(req.params.type, req.body), 201));
  app.put("/api/admin/:type/:id", async (req, res) => send(res, await listings.edit(req.params.type, req.params.id, req.body)));
  app.delete("/api/admin/:type/:id", async (req, res) => {
    await listings.remove(req.params.type, req.params.id);
    send(res, null);
  });

  app.use("/api", (req, res) => res.status(404).json({ success: false, message: "Not found" }));

  if (distDir) {
    app.use("/assets", express.static(path.join(distDir, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
    app.use(express.static(distDir, { index: false, maxAge: "1h", setHeaders: (res, file) => file.endsWith("sw.js") && res.set("Cache-Control", "no-cache") }));
    app.get(/.*/, (req, res, next) => {
      res.set("Cache-Control", "no-cache");
      res.sendFile(path.join(distDir, "index.html"), (error) => error && next(error));
    });
  }

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status || error.statusCode || (req.path.startsWith("/api/live/") ? 502 : 500);
    if (status >= 500) console.error(`${req.method} ${req.path}: ${error.message}`);
    const message = status < 500 ? error.message : status === 502 ? "The live source is not answering right now" : "Something went wrong on the server";
    res.status(status).json({ success: false, message });
  });

  return app;
}

module.exports = { createApp };
