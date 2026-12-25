import { useCallback, useEffect, useState } from "react";

const BASE = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
// Live feeds are answered by the site itself. Accounts and listings may sit on another server.
const LIVE = (import.meta.env.VITE_LIVE_BASE_URL || "/api").replace(/\/$/, "");

export async function api(path, { method = "GET", body, token, signal } = {}) {
  let response;
  try {
    response = await fetch(`${path.startsWith("/live/") ? LIVE : BASE}${path}`, {
      method,
      signal,
      headers: { ...(body && { "Content-Type": "application/json" }), ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("The MotoHub server cannot be reached. Check your connection and try again");
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    throw Object.assign(new Error(payload?.message || "The MotoHub server is not answering right now"), { status: response.status });
  }
  return payload;
}

export async function fetchJson(url, { signal } = {}) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

const memory = new Map();

// Loads once per key and keeps the answer while the tab is open, so going back to a
// page shows it straight away. Pass a null key to wait.
export function useLive(key, load, keepMs = 5 * 60_000) {
  const [, redraw] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const hit = key ? memory.get(key) : null;

  useEffect(() => {
    if (!key) return undefined;
    const existing = memory.get(key);
    if (existing?.data !== undefined && Date.now() - existing.at < keepMs) return undefined;
    const controller = new AbortController();
    load({ signal: controller.signal })
      .then((data) => memory.set(key, { data, at: Date.now() }))
      .catch((error) => {
        if (!controller.signal.aborted) memory.set(key, { data: existing?.data, at: 0, error });
      })
      .finally(() => !controller.signal.aborted && redraw((count) => count + 1));
    return () => controller.abort();
    // The key says what to load; `load` is a new function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const retry = useCallback(() => {
    memory.delete(key);
    setAttempt((count) => count + 1);
  }, [key]);
  return { data: hit?.data, error: hit?.data === undefined ? hit?.error : undefined, loading: Boolean(key) && !hit, retry };
}
