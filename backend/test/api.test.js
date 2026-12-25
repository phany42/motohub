const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { createApp } = require("../lib/app");
const { cached, clearCache } = require("../lib/cache");
const { toRiders, toRound } = require("../lib/racing");
const { toArticle } = require("../lib/news");
const { toPlace } = require("../lib/places");

let dir, server, base;
const call = async (url, { method = "GET", token, body } = {}) => {
  const res = await fetch(base + url, { method, headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: res.status, headers: res.headers, ...(await res.json()) };
};

before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "motohub-"));
  await fs.writeFile(path.join(dir, "users.json"), JSON.stringify([{ id: "old", email: "old@example.com", name: "Old", token: "a".repeat(48) }]));
  server = createApp({ dataDir: dir, adminToken: "owner-key", origins: ["https://site-*-team.vercel.app"], authLimit: 200 }).listen(0);
  await new Promise((done) => server.once("listening", done));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server.closeAllConnections();
  server.close();
  await fs.rm(dir, { recursive: true });
});

test("admin changes need the owner's key", async () => {
  const body = { title: "Sunday ride", city: "Pune", date: "2027-01-10" };
  assert.equal((await call("/api/admin/events", { method: "POST", body })).status, 401);
  assert.equal((await call("/api/admin/events", { method: "POST", body, token: "guess" })).status, 401);
  const made = await call("/api/admin/events", { method: "POST", body, token: "owner-key" });
  assert.equal(made.status, 201);
  assert.equal((await call("/api/listings/events")).data[0].title, "Sunday ride");
  assert.equal((await call(`/api/admin/events/${made.data.id}`, { method: "DELETE" })).status, 401);
  assert.equal((await call(`/api/admin/events/${made.data.id}`, { method: "DELETE", token: "owner-key" })).status, 200);
  assert.deepEqual((await call("/api/listings/events")).data, []);
});

test("listings reject bad input", async () => {
  const add = (type, body) => call(`/api/admin/${type}`, { method: "POST", body, token: "owner-key" });
  assert.equal((await add("events", { title: "x", city: "y", date: "soon" })).status, 400);
  assert.equal((await add("events", { title: "x", city: "y", date: "2027-02-02", endDate: "2027-02-01" })).status, 400);
  assert.equal((await add("dealers", { name: "x", city: "y", url: "javascript:alert(1)" })).status, 400);
  assert.equal((await add("__proto__", { name: "x" })).status, 404);
});

test("accounts need the right password", async () => {
  const email = "rider@example.com";
  assert.equal((await call("/api/auth/register", { method: "POST", body: { email, password: "short" } })).status, 400);
  const made = await call("/api/auth/register", { method: "POST", body: { email, password: "long enough" } });
  assert.equal(made.status, 201);
  assert.equal(made.data.user.passwordHash, undefined);
  assert.equal((await call("/api/auth/register", { method: "POST", body: { email, password: "another one" } })).status, 409);
  assert.equal((await call("/api/auth/login", { method: "POST", body: { email } })).status, 401);
  assert.equal((await call("/api/auth/login", { method: "POST", body: { email, password: "wrong pass" } })).status, 401);
  const { data } = await call("/api/auth/login", { method: "POST", body: { email, password: "long enough" } });
  const saved = await call("/api/user/state", { method: "PUT", token: data.token, body: { savedSlugs: ["hunter-350", "hunter-350", "<b>"], compareSlugs: ["a", "b", "c", "d"] } });
  assert.deepEqual(saved.data.savedSlugs, ["hunter-350"]);
  assert.equal(saved.data.compareSlugs.length, 3);
  assert.equal((await call("/api/auth/logout", { method: "POST", token: data.token })).status, 200);
  assert.equal((await call("/api/auth/me", { token: data.token })).status, 401);
  // The other device stays signed in.
  assert.deepEqual((await call("/api/auth/me", { token: made.data.token })).data.state.savedSlugs, ["hunter-350"]);
  const stored = await fs.readFile(path.join(dir, "users.json"), "utf8");
  assert.ok(!stored.includes("long enough") && !stored.includes(made.data.token));
});

test("an old password-less account cannot be taken over", async () => {
  const email = "old@example.com";
  assert.equal((await call("/api/auth/login", { method: "POST", body: { email } })).status, 401);
  assert.equal((await call("/api/auth/login", { method: "POST", body: { email, password: "" } })).status, 401);
  assert.equal((await call("/api/auth/register", { method: "POST", body: { email, password: "long enough" } })).status, 409);
  assert.equal((await call("/api/auth/me", { token: "a".repeat(48) })).status, 401);
});

test("only known sites may call the server from a browser", async () => {
  const origin = async (value) => (await fetch(`${base}/api/ping`, { headers: { Origin: value } })).headers.get("access-control-allow-origin");
  assert.equal(await origin("https://site-abc1-team.vercel.app"), "https://site-abc1-team.vercel.app");
  assert.equal(await origin("https://site-x.evil.com/-team.vercel.app"), null);
  assert.equal(await origin("https://evil.com"), null);
});

test("dealer search refuses anything but numbers", async () => {
  assert.equal((await call("/api/live/dealers?lat=12)%3Bout%3B&lon=77")).status, 400);
  assert.equal((await call("/api/live/dealers")).status, 400);
  assert.equal((await call("/api/nope")).status, 404);
});

test("the cache shares requests and keeps the last good answer", async () => {
  clearCache();
  let calls = 0;
  const load = async () => { calls += 1; if (calls > 1) throw new Error("down"); return "good"; };
  await Promise.all([cached("k", 0, load), cached("k", 0, load)]);
  assert.equal(calls, 1);
  await new Promise((done) => setTimeout(done, 3));
  const again = await cached("k", 0, load);
  assert.deepEqual([again.data, again.stale], ["good", true]);
  await assert.rejects(cached("other", 0, async () => { throw new Error("down"); }));
});

test("live records are normalised", () => {
  const round = toRound({ id: "1", name: "GRAND PRIX OF THAILAND ", country: "TH", date_start: "2027-03-05T08:00:00+07:00", date_end: "2027-03-07T18:00:00+07:00", broadcasts: [{ id: "s", type: "SESSION", name: "RACE", date_start: "2027-03-07T15:00:00+0700", date_end: "2027-03-07T16:00:00+0700", category: { name: "MotoGP™" } }] }, 0);
  assert.equal(round.name, "Grand Prix of Thailand");
  assert.equal(round.sessions[0].startsAt, "2027-03-07T08:00:00.000Z");
  assert.equal(round.sessions[0].class, "MotoGP");
  const feed = { id: "f", name: "Feed", topic: "World" };
  assert.equal(toArticle(feed, { title: "x", link: "javascript:alert(1)", isoDate: "2026-12-01" }), null);
  assert.equal(toArticle(feed, { title: "A &amp; B", link: "https://a.test/1", isoDate: "2026-12-01", content: "<p>Hi</p>" }).title, "A & B");
  const place = toPlace({ type: "node", id: 1, lat: 12.9, lon: 77.6, tags: { shop: "motorcycle", name: "Shop", website: "javascript:alert(1)" } }, 12.9, 77.6);
  assert.equal(place.distanceKm, 0);
  assert.equal(place.kind, "showroom");
  const table = { classification: { rider: [{ position: 1, points: 459, rider: { full_name: "Marc Marquez", number: 93 }, constructor: { name: "Ducati" }, team_name: "Ducati Lenovo Team" }] } };
  const [leader] = toRiders(table);
  assert.deepEqual([leader.position, leader.name, leader.points, leader.team], [1, "Marc Marquez", 459, "Ducati Lenovo Team"]);
});
