import { useEffect, useState } from "react";

// Studio photos arrive on a pale grey floor. This lifts the bike off it in the
// browser: grey reachable from the edges becomes see-through, and the bike's own
// shadow is kept as soft black.
const results = new Map();
let chain = Promise.resolve();

function lift(image) {
  const canvas = document.createElement("canvas");
  const w = (canvas.width = image.naturalWidth);
  const h = (canvas.height = image.naturalHeight);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, w, h);
  const p = pixels.data;
  const total = w * h;
  const light = (i) => (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3;
  const spread = (i) => Math.max(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) - Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]);

  const outside = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const visit = (i, from) => {
    if (outside[i]) return;
    const blank = p[i * 4 + 3] < 20;
    if (!blank) {
      if (spread(i) > 16 || light(i) < 105) return;
      // Floor shading changes slowly. A jump means we have reached the bike.
      if (from >= 0 && p[from * 4 + 3] >= 20 && Math.abs(light(i) - light(from)) > 7) return;
    }
    outside[i] = 1;
    queue[tail++] = i;
  };
  for (let x = 0; x < w; x += 1) { visit(x, -1); visit((h - 1) * w + x, -1); }
  for (let y = 0; y < h; y += 1) { visit(y * w, -1); visit(y * w + w - 1, -1); }
  while (head < tail) {
    const i = queue[head++];
    const x = i % w;
    if (x > 0) visit(i - 1, i);
    if (x < w - 1) visit(i + 1, i);
    if (i >= w) visit(i - w, i);
    if (i < total - w) visit(i + w, i);
  }
  // If most of the frame is not plain floor, this is not a studio photo.
  if (tail < total * 0.25) return null;

  // How bright the bare floor is, taken from the top corners.
  let floor = 0;
  let count = 0;
  for (let i = 0; i < total * 0.2; i += 7) if (outside[i] && p[i * 4 + 3] > 20) { floor += light(i); count += 1; }
  floor = count ? floor / count : 238;

  // Floor seen through wheels and frames is cut off from the edges, so match it by shade.
  for (let i = 0; i < total; i += 1) if (!outside[i] && spread(i) < 9 && Math.abs(light(i) - floor) < 9 && i > w && i < total - w) outside[i] = 2;

  const alpha = new Uint8ClampedArray(total);
  for (let i = 0; i < total; i += 1) {
    if (outside[i]) {
      alpha[i] = p[i * 4 + 3] < 20 ? 0 : Math.max(0, 1 - light(i) / floor - 0.03) * 190;
      continue;
    }
    // Soften the rim, where photo pixels are part bike and part floor.
    const x = i % w;
    const rim = (x > 0 && outside[i - 1]) || (x < w - 1 && outside[i + 1]) || (i >= w && outside[i - w]) || (i < total - w && outside[i + w]);
    alpha[i] = rim ? 255 * Math.min(1, Math.max(0.15, (floor - light(i) + spread(i)) / 90)) : 255;
  }
  for (let i = 0; i < total; i += 1) {
    const q = i * 4;
    if (outside[i]) p[q] = p[q + 1] = p[q + 2] = 4;
    else if (alpha[i] < 255) {
      const a = alpha[i] / 255;
      for (let c = 0; c < 3; c += 1) p[q + c] = Math.min(255, Math.max(0, (p[q + c] - floor * (1 - a)) / a));
    }
    p[q + 3] = alpha[i];
  }
  context.putImageData(pixels, 0, 0);
  return new Promise((done) => canvas.toBlob((blob) => done(blob ? URL.createObjectURL(blob) : null), "image/webp", 0.9));
}

function loadImage(src) {
  return new Promise((done, fail) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => done(image);
    image.onerror = () => fail(new Error("Photo did not load"));
    image.src = src;
  });
}

export function cutout(src) {
  if (!results.has(src)) {
    const loading = loadImage(src);
    loading.catch(() => {});
    // One at a time, between frames, so a page of cards never stutters.
    const job = chain.then(async () => {
      const image = await loading;
      await new Promise((done) => (window.requestIdleCallback || setTimeout)(done, { timeout: 300 }));
      return (await lift(image)) || src;
    });
    chain = job.catch(() => {});
    results.set(src, job);
    job.catch(() => results.delete(src));
  }
  return results.get(src);
}

const ready = new Map();

export function useCutout(src) {
  const [result, setResult] = useState({ src: null, url: null, failed: false });
  useEffect(() => {
    if (!src) return undefined;
    let live = true;
    cutout(src)
      .then((url) => {
        ready.set(src, url);
        if (live) setResult({ src, url, failed: false });
      })
      .catch(() => live && setResult({ src, url: null, failed: true }));
    return () => {
      live = false;
    };
  }, [src]);
  if (ready.has(src)) return { url: ready.get(src), failed: false };
  return result.src === src ? result : { url: null, failed: false };
}

export function studioUrl(src, width) {
  const url = new URL(src);
  url.searchParams.set("output", "webp");
  url.searchParams.set("q", "88");
  url.searchParams.set("w", String(width));
  url.searchParams.set("h", String(Math.round((width * 2) / 3)));
  return url.href;
}
