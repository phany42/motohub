import { useEffect, useRef } from "react";

// The 2D drawing surface behind every page's opening screen. A scene is a function that makes
// a draw(s) function; everything on it is drawn in code, in the colour the site is painted.
// It draws only while it is on screen in a visible tab, and rests when draw returns false.

const numbers = (text) => {
  const parts = text.match(/-?[\d.]+(e-?\d+)?/g)?.slice(0, 3).map(Number) || [0, 0, 0];
  return text.startsWith("color(") ? parts.map((part) => part * 255) : parts;
};
const blend = (from, to, share) => `rgb(${from.map((part, i) => Math.round(part + (to[i] - part) * share)).join(" ")})`;
const isLight = ([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11 > 128;

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const lerp = (from, to, share) => from + (to - from) * share;
export const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
// How far to move this frame so that a value settles at the same pace on any screen.
export const pace = (dt, speed) => 1 - Math.exp(-dt * speed);
export const TAU = Math.PI * 2;

export function Scene({ make, data, onHit, className }) {
  const canvas = useRef(null);
  const live = useRef({ data, onHit });
  live.current.data = data;
  live.current.onHit = onHit;

  useEffect(() => {
    const node = canvas.current;
    const ctx = node.getContext("2d");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const s = {
      ctx, w: 0, h: 0, t: 0, dt: 0, x: -1, y: -1, over: false, down: false, dragX: 0, hit: null,
      still: calm.matches,
      get data() { return live.current.data; },
      // tone: the paint with some of the ink that is written on it. sun: the paint going the other way.
      tone: (share) => blend(s.paint, s.on, share),
      sun: (share) => blend(s.paint, isLight(s.on) ? [0, 0, 0] : [255, 255, 255], share),
      text(words, x, y, size, { weight = 700, stretch = "normal", align = "left", color = s.ink, base = "alphabetic" } = {}) {
        ctx.font = `${weight} ${stretch} ${size}px Anek, sans-serif`;
        ctx.textAlign = align;
        ctx.textBaseline = base;
        ctx.fillStyle = color;
        ctx.fillText(words, x, y);
      },
    };
    const draw = make(s);
    let frame = 0;
    let last = 0;
    let visible = false;
    let gone = false;

    const paint = (now) => {
      frame = 0;
      if (gone || !s.w) return;
      s.dt = s.still ? 0 : Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      s.t += s.dt;
      const style = getComputedStyle(node);
      s.paint = numbers(style.getPropertyValue("--paint"));
      s.on = numbers(style.getPropertyValue("--on-paint"));
      s.ink = blend(s.on, s.on, 0);
      s.ground = blend(s.paint, s.paint, 0);
      s.hit = null;
      ctx.clearRect(0, 0, s.w, s.h);
      const busy = draw(s) !== false;
      node.style.cursor = s.hit && live.current.onHit ? "pointer" : "";
      if (busy && !s.still) wake();
    };
    function wake() {
      if (!frame && visible && !document.hidden && !gone) {
        // After a rest, count from now and not from the last frame drawn.
        if (performance.now() - last > 200) last = performance.now();
        frame = requestAnimationFrame(paint);
      }
    }
    live.current.wake = wake;

    const sizes = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio, 2);
      s.w = width;
      s.h = height;
      node.width = Math.round(width * ratio);
      node.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Setting the size clears the canvas, so draw again before the browser shows it.
      paint(performance.now());
    });
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    // The site can be repainted from anywhere, which changes a style on the root element.
    const colours = new MutationObserver(() => {
      wake();
      setTimeout(wake, 320);
    });
    const move = (event) => {
      if (s.down) s.dragX += event.offsetX - s.x;
      s.x = event.offsetX;
      s.y = event.offsetY;
      s.over = true;
      wake();
    };
    const press = (event) => {
      move(event);
      s.down = true;
      if (event.pointerType === "mouse") node.setPointerCapture(event.pointerId);
    };
    const leave = () => {
      s.over = false;
      s.down = false;
      s.x = -1;
      s.y = -1;
      wake();
    };
    const lift = (event) => {
      s.down = false;
      if (event.pointerType !== "mouse") leave();
    };
    const tap = (event) => {
      s.x = event.offsetX;
      s.y = event.offsetY;
      s.over = true;
      paint(performance.now());
      if (s.hit) live.current.onHit?.(s.hit);
    };
    const onCalm = () => {
      s.still = calm.matches;
      wake();
    };
    const listeners = { pointermove: move, pointerdown: press, pointerup: lift, pointercancel: leave, pointerleave: leave, click: tap };
    Object.entries(listeners).forEach(([name, handler]) => node.addEventListener(name, handler));
    document.addEventListener("visibilitychange", wake);
    calm.addEventListener("change", onCalm);
    sizes.observe(node);
    sight.observe(node);
    colours.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    document.fonts?.ready.then(wake);

    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      colours.disconnect();
      document.removeEventListener("visibilitychange", wake);
      calm.removeEventListener("change", onCalm);
      Object.entries(listeners).forEach(([name, handler]) => node.removeEventListener(name, handler));
    };
  }, [make]);

  useEffect(() => { live.current.wake?.(); }, [data]);
  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
