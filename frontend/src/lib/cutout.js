// Every bike photo is a studio shot on the same pale floor, so it is shown whole.
// The image service only resizes it. The originals are 930 pixels wide.
const LARGEST = 930;

export function studioUrl(src, width) {
  const w = Math.min(LARGEST, Math.round(width * 1.5));
  const url = new URL(src);
  url.searchParams.set("output", "webp");
  url.searchParams.set("q", "86");
  url.searchParams.set("w", String(w));
  url.searchParams.set("h", String(Math.round((w * 2) / 3)));
  return url.href;
}

// Kept so the photo component does not need to know that photos are no longer cut out.
export function useCutout(src) {
  return { url: src, failed: false };
}
