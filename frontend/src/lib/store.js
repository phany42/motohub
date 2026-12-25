import { useSyncExternalStore } from "react";
import { getBike } from "../data/bikes";

// Everything a visitor keeps on the site lives here, in this browser. Signing in
// copies it to their account (see account.jsx).
const KEY = "motohub_v2";
const EMPTY = { saved: [], compare: [], recent: [], garage: [], cost: {}, drills: {}, paint: "#fb923c", sound: !window.matchMedia("(prefers-reduced-motion: reduce)").matches };
export const COMPARE_LIMIT = 3;

const known = (list) => [...new Set(Array.isArray(list) ? list : [])].filter(getBike);

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function tidy(state) {
  return {
    ...EMPTY,
    ...state,
    saved: known(state.saved),
    compare: known(state.compare).slice(0, COMPARE_LIMIT),
    recent: known(state.recent).slice(0, 12),
    garage: (Array.isArray(state.garage) ? state.garage : []).filter((entry) => getBike(entry?.slug)).map((entry) => ({ services: [], odometer: 0, nickname: "", ...entry })),
    paint: /^#[0-9a-f]{6}$/i.test(state.paint) ? state.paint : EMPTY.paint,
    cost: state.cost && typeof state.cost === "object" ? state.cost : {},
    drills: state.drills && typeof state.drills === "object" ? state.drills : {},
  };
}

function load() {
  const current = readJson(KEY);
  if (current) return tidy(current);
  // First visit since the redesign: bring over saved, cart, compare and recent bikes.
  const slugs = (key) => (Array.isArray(readJson(key)) ? readJson(key) : []).map((entry) => entry?.slug || entry);
  return tidy({
    saved: [...slugs("motohub_saved"), ...slugs("motohub_cart")],
    compare: slugs("motohub_compare"),
    recent: slugs("motohub_recently_viewed"),
  });
}

let state = load();
const listeners = new Set();

export const getState = () => state;
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setState(change) {
  state = tidy({ ...state, ...(typeof change === "function" ? change(state) : change) });
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private windows can refuse storage. The site still works until the tab closes.
  }
  listeners.forEach((listener) => listener());
}

window.addEventListener("storage", (event) => {
  if (event.key !== KEY) return;
  state = load();
  listeners.forEach((listener) => listener());
});

export const useStore = (pick) => useSyncExternalStore(subscribe, () => pick(state));

export function toggleSaved(slug) {
  const saved = !state.saved.includes(slug);
  setState({ saved: saved ? [slug, ...state.saved] : state.saved.filter((entry) => entry !== slug) });
  return saved;
}

export function toggleCompare(slug) {
  if (state.compare.includes(slug)) {
    setState({ compare: state.compare.filter((entry) => entry !== slug) });
    return "removed";
  }
  if (state.compare.length >= COMPARE_LIMIT) return "full";
  setState({ compare: [...state.compare, slug] });
  return "added";
}

export function markViewed(slug) {
  if (state.recent[0] !== slug) setState({ recent: [slug, ...state.recent] });
}
