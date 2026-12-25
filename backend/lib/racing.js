const { cached, getJson } = require("./cache");

// The public data feed behind motogp.com. It is not a documented API, so every
// caller must cope with it being unavailable.
const BASE = "https://api.motogp.pulselive.com/motogp/v1";
const STANDINGS = "https://api.motogp.pulselive.com/motogp/v2/results/world-standings";

const SMALL_WORDS = new Set(["of", "the", "and"]);
function titleCase(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word, index) => (index && SMALL_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ");
}

function isoDate(value) {
  // The feed writes offsets as +0700, which some browsers reject.
  const date = new Date(String(value || "").replace(/([+-]\d\d)(\d\d)$/, "$1:$2"));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toRound(event, index) {
  return {
    id: event.id,
    round: index + 1,
    name: titleCase(event.name),
    circuit: event.circuit?.name || "Circuit to be confirmed",
    country: event.country || null,
    timeZone: event.time_zone || null,
    startsAt: isoDate(event.date_start),
    endsAt: isoDate(event.date_end),
    // Local calendar dates at the track, so they never shift with the viewer's clock.
    localStart: String(event.date_start).slice(0, 10),
    localEnd: String(event.date_end).slice(0, 10),
    sessions: (event.broadcasts || [])
      .filter((session) => session.type === "SESSION")
      .map((session) => ({ id: session.id, class: session.category?.name?.replace("™", "") || "", name: titleCase(session.name).replace(/\bNr\.\s*/i, ""), startsAt: isoDate(session.date_start), endsAt: isoDate(session.date_end) }))
      .filter((session) => session.startsAt)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
  };
}

async function loadSeason(year) {
  const events = await getJson(`${BASE}/events?seasonYear=${year}`, { timeoutMs: 20_000 });
  return events
    .filter((event) => event.kind === "GP")
    .sort((a, b) => String(a.date_start).localeCompare(String(b.date_start)))
    .map(toRound)
    .filter((round) => round.startsAt && round.endsAt);
}

async function getCalendar(now = new Date()) {
  const year = now.getUTCFullYear();
  return cached(`calendar:${year}`, 60 * 60_000, async () => {
    const current = await loadSeason(year).catch(() => []);
    if (current.some((round) => new Date(round.endsAt) > now)) return { season: year, rounds: current };
    // Season over: move to next year as soon as its calendar is out.
    const next = await loadSeason(year + 1).catch(() => []);
    if (next.length) return { season: year + 1, rounds: next };
    if (current.length) return { season: year, rounds: current };
    throw new Error("The race calendar is not available");
  });
}

function toRiders(table) {
  return (table?.classification?.rider || []).slice(0, 12).map((row) => ({
    position: row.position,
    name: row.rider?.full_name,
    number: row.rider?.number ?? null,
    bike: row.constructor?.name || null,
    team: row.team_name || null,
    points: row.points,
    wins: row.race_wins ?? null,
  }));
}

async function getStandings() {
  return cached("standings", 60 * 60_000, async () => {
    const seasons = (await getJson(`${BASE}/results/seasons`)).sort((a, b) => b.year - a.year);
    for (const season of seasons.slice(0, 2)) {
      const categories = await getJson(`${BASE}/results/categories?seasonUuid=${season.id}`).catch(() => []);
      const category = categories.find((entry) => /^MotoGP/.test(entry.name));
      if (!category) continue;
      const table = await getJson(`${STANDINGS}?season=${season.id}&category=${category.id}&type=rider`).catch(() => null);
      const riders = toRiders(table);
      if (riders.length && riders[0].points > 0) return { season: season.year, riders };
    }
    throw new Error("Standings are not available");
  });
}

module.exports = { getCalendar, getStandings, toRiders, toRound, titleCase };
