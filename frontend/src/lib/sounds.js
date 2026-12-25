import { getState } from "./store";

// Quiet interface sounds. They only ever follow something the visitor did, and the
// button in the header mutes them all.
const FILES = {
  tap: ["click-soft-tap.wav", 0.22],
  main: ["click-crisp-primary.wav", 0.25],
  on: ["toggle-switch-on.wav", 0.28],
  off: ["toggle-switch-off.wav", 0.28],
  open: ["modal-open-rise.wav", 0.16],
  close: ["modal-close-fall.wav", 0.14],
  done: ["success-subtle-ping.wav", 0.3],
  fail: ["error-soft-thud.wav", 0.3],
  start: ["engine-start.mp3", 0.38],
  rev: ["engine-rev.mp3", 0.38],
};
const cache = new Map();
let last = 0;
let engine = null;

export function play(name) {
  last = performance.now();
  if (!getState().sound) return;
  const [file, volume] = FILES[name];
  if (!cache.has(name)) cache.set(name, new Audio(`/sounds/${file}`));
  const audio = cache.get(name).cloneNode();
  audio.volume = volume;
  if (name === "start" || name === "rev") {
    engine?.pause();
    engine = audio;
  }
  audio.play().catch(() => {});
}

export const hush = () => engine?.pause();

// Every button and chip clicks softly, unless its own action has just made a sound.
document.addEventListener("click", (event) => {
  const pressed = event.target.closest?.("button, .btn, summary");
  if (!pressed || pressed.disabled || performance.now() - last < 120) return;
  play(pressed.dataset.kind === "main" ? "main" : "tap");
});
