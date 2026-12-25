import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { costOf, defaults, emi, thirdPartyPremium } from "../src/lib/cost.js";

const json = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));

test("loan sums", () => {
  assert.equal(Math.round(emi(100000, 12, 12)), 8885);
  assert.equal(emi(12000, 0, 12), 1000);
  assert.equal(emi(0, 10, 12), 0);
});

test("cost adds up and survives bad input", () => {
  const bike = { cc: 452, kmpl: 30, priceLow: 300000 };
  const cost = costOf(bike);
  assert.equal(cost.onRoad, cost.price + cost.roadTax + cost.thirdParty + cost.ownDamage + cost.fees);
  assert.equal(cost.down + cost.loan, cost.onRoad);
  assert.equal(cost.perKm, defaults.fuelPrice / 30);
  for (const value of Object.values(costOf(bike, { roadTaxPct: "x", months: 0, ratePct: -4, downPct: 900 }))) assert.ok(Number.isFinite(value) && value >= 0);
  assert.equal(costOf({ electric: true, priceLow: 100000 }).perKm, null);
  assert.ok(thirdPartyPremium({ cc: 125 }) < thirdPartyPremium({ cc: 650 }));
});

test("every bike has the facts its page needs", async () => {
  const file = await json("../src/data/catalogue.json");
  const bikes = file.bikes || file;
  assert.equal(new Set(bikes.map((bike) => bike.slug)).size, bikes.length);
  for (const bike of bikes) {
    assert.ok(bike.name && bike.brand && bike.segment, bike.slug);
    assert.ok(bike.priceLow > 20000 && bike.priceHigh >= bike.priceLow, `${bike.slug} price`);
    assert.ok(bike.electric ? bike.batteryKwh : bike.cc, `${bike.slug} engine`);
    if (bike.image) assert.ok(bike.image.src.startsWith("https://"), `${bike.slug} image`);
  }
});

test("rides start and end on their own road", async () => {
  for (const ride of await json("../src/data/rides.json")) {
    assert.equal(ride.elevation.length, ride.line.length, ride.slug);
    assert.ok(Math.abs(ride.stops.at(-1).km - ride.distanceKm) < 3, `${ride.slug} distance`);
  }
});

test("library rows are usable", async () => {
  for (const kind of ["bikes", "cars"]) {
    const { models } = await json(`../public/library/${kind}.json`);
    assert.ok(models.length > 1000);
    for (const [id, name, , , photo] of models) assert.ok(/^Q\d+$/.test(id) && /^\P{Ll}/u.test(name) && /^[0-9a-f]{2}\/./.test(photo), `${id} ${name}`);
  }
});

test("every bike has a studio photo from a known source", async () => {
  const data = await json("../src/data/catalogue.json");
  for (const { slug, image } of data.bikes || data) {
    assert.equal(image?.kind, "studio", slug);
    assert.match(new URL(image.src).searchParams.get("url"), /^(cdn\.bikedekho|imgd\.aeplcdn)\.com\//, slug);
    assert.ok(image.credit && image.page && image.licence, `${slug} credit`);
  }
});
