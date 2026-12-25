const { cached, getJson } = require("./cache");

const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

function kmBetween(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}

async function findCity(query) {
  const name = String(query || "").trim().slice(0, 80);
  if (name.length < 2) throw badRequest("Type at least two letters of a city name");
  return cached(`geo:${name.toLowerCase()}`, 24 * 3600_000, async () => {
    const url = `https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name, count: "8", language: "en", format: "json" })}`;
    const { results = [] } = await getJson(url);
    // Indian places first, then by size, because most visitors are in India.
    return results
      .sort((a, b) => (b.country_code === "IN") - (a.country_code === "IN") || (b.population || 0) - (a.population || 0))
      .slice(0, 6)
      .map((place) => ({ id: place.id, name: place.name, region: [place.admin1, place.country].filter(Boolean).join(", "), lat: place.latitude, lon: place.longitude }));
  });
}

function safeWebsite(value) {
  if (!value) return null;
  try {
    const url = new URL(/^https?:/i.test(value) ? value : `https://${value}`);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function toPlace(element, lat, lon) {
  const tags = element.tags || {};
  const placeLat = element.lat ?? element.center?.lat;
  const placeLon = element.lon ?? element.center?.lon;
  const name = tags.name || tags["name:en"] || tags.brand || tags.operator;
  if (!name || placeLat == null || placeLon == null) return null;
  const address = tags["addr:full"] || [tags["addr:housenumber"], tags["addr:street"], tags["addr:suburb"], tags["addr:city"], tags["addr:postcode"]].filter(Boolean).join(", ");
  const repairOnly = tags.shop === "motorcycle_repair" || (tags["service:motorcycle:repair"] === "yes" && tags.shop !== "motorcycle");
  return {
    id: `${element.type}/${element.id}`,
    name,
    kind: repairOnly ? "workshop" : "showroom",
    brand: tags.brand || null,
    address: address || null,
    phone: tags.phone || tags["contact:phone"] || null,
    website: safeWebsite(tags.website || tags["contact:website"]),
    hours: tags.opening_hours || null,
    lat: placeLat,
    lon: placeLon,
    distanceKm: Math.round(kmBetween(lat, lon, placeLat, placeLon) * 10) / 10,
  };
}

async function findDealers(latInput, lonInput, radiusInput = 15) {
  const lat = Number(latInput);
  const lon = Number(lonInput);
  if (latInput === undefined || lonInput === undefined || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) throw badRequest("A valid latitude and longitude are needed");
  const radius = Math.round(Math.min(40, Math.max(2, Number(radiusInput) || 15)) * 1000);
  const at = `around:${radius},${lat.toFixed(3)},${lon.toFixed(3)}`;
  return cached(`dealers:${at}`, 6 * 3600_000, async () => {
    const query = `[out:json][timeout:20];(nwr["shop"="motorcycle"](${at});nwr["shop"="motorcycle_repair"](${at});nwr["service:motorcycle:repair"="yes"](${at}););out center tags 300;`;
    let failure;
    for (const endpoint of OVERPASS) {
      try {
        const body = await getJson(endpoint, {
          method: "POST",
          timeoutMs: 22_000,
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ data: query }).toString(),
        });
        // Overpass reports a query that ran out of time with a 200 and a remark.
        if (body.remark && !body.elements?.length) throw new Error(body.remark);
        return body.elements.map((element) => toPlace(element, lat, lon)).filter(Boolean).sort((a, b) => a.distanceKm - b.distanceKm);
      } catch (error) {
        failure = error;
      }
    }
    throw failure;
  });
}

module.exports = { findCity, findDealers, toPlace, kmBetween };
