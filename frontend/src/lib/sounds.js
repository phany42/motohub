import { getState } from "./store";

// Quiet interface sounds, off until the visitor turns them on in the menu.
const FILES = {
  tap: ["click-crisp-primary", 0.25],
  on: ["toggle-switch-on", 0.3],
  done: ["success-subtle-ping", 0.35],
  fail: ["error-soft-thud", 0.35],
};
const cache = new Map();

export function play(name) {
  if (!getState().sound) return;
  const [file, volume] = FILES[name];
  if (!cache.has(name)) cache.set(name, new Audio(`/sounds/${file}.wav`));
  const audio = cache.get(name).cloneNode();
  audio.volume = volume;
  audio.play().catch(() => {});
}
