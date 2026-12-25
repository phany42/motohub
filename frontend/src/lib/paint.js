import { useEffect } from "react";
import { getState, subscribe } from "./store";

// The site is painted in one colour at a time: the one picked for the bike on the home page,
// or on a bike's own page, the colour being looked at there.
const INK = [11, 20, 36];
const WHITE = [255, 255, 255];
const READABLE = 5;

const parse = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const print = (rgb) => `#${rgb.map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;
const light = (rgb) => {
  const [r, g, b] = rgb.map((part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a, b) {
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

// Picks ink or white words for a paint. A mid-tone that suits neither is moved a little
// darker or lighter until its words read clearly.
export function mix(hex) {
  let paint = parse(hex);
  const on = contrast(paint, INK) >= contrast(paint, WHITE) ? INK : WHITE;
  const away = on === INK ? WHITE : [0, 0, 0];
  while (contrast(paint, on) < READABLE) paint = paint.map((part, i) => part + (away[i] - part) * 0.05);
  return { paint: print(paint), on: print(on) };
}

let local = null;
function apply() {
  const { paint, on } = mix(local || getState().paint);
  const { style } = document.documentElement;
  style.setProperty("--paint", paint);
  style.setProperty("--on-paint", on);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", paint);
}
apply();
subscribe(apply);

export function usePaint(hex) {
  useEffect(() => {
    if (!hex) return undefined;
    local = hex;
    apply();
    return () => {
      local = null;
      apply();
    };
  }, [hex]);
}
