// Small cache for free public APIs: shares requests in flight, limits how often we
// call them, and serves the last good answer if a source is down.
const entries = new Map();
const MAX_ENTRIES = 300;
const STALE_OK_MS = 6 * 60 * 60_000;

async function cached(key, ttlMs, load) {
  const now = Date.now();
  const hit = entries.get(key);
  if (hit?.value !== undefined && now - hit.at < ttlMs) return { data: hit.value, at: hit.at, stale: false };
  // While a refresh runs, visitors get the last answer at once instead of waiting for the source.
  const recent = hit?.value !== undefined && now - hit.at < ttlMs + STALE_OK_MS;
  if (hit?.pending) return recent ? { data: hit.value, at: hit.at, stale: true } : hit.pending;

  const pending = (async () => {
    try {
      const value = await load();
      const at = Date.now();
      entries.delete(key);
      entries.set(key, { value, at });
      if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value);
      return { data: value, at, stale: false };
    } catch (error) {
      if (hit?.value !== undefined) {
        // Wait a minute before trying a failing source again.
        entries.set(key, { value: hit.value, at: Date.now() - ttlMs + 60_000 });
        return { data: hit.value, at: hit.at, stale: true };
      }
      entries.delete(key);
      throw error;
    }
  })();
  entries.set(key, { ...hit, pending });
  // With an earlier value in hand, a failed refresh is handled above and cannot reject here.
  return recent ? { data: hit.value, at: hit.at, stale: true } : pending;
}

async function getJson(url, { timeoutMs = 12_000, ...options } = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "User-Agent": "MotorcycleSite/2.0", Accept: "application/json", ...options.headers },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`${new URL(url).hostname} answered ${response.status}`);
  return response.json();
}

module.exports = { cached, getJson, clearCache: () => entries.clear() };
