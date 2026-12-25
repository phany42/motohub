import rides from "../data/rides.json";
import { contrast } from "../lib/paint";
import { clamp, lerp, smooth, TAU } from "./scene";

// The country behind the bike on the home page. Every ridge is the measured height profile of
// one of MotoHub's rides, so the skyline is Ladakh, then Sikkim, then the Western Ghats.
const profile = (slug) => {
  const { elevation } = rides.find((ride) => ride.slug === slug);
  const [low, high] = [Math.min(...elevation), Math.max(...elevation)];
  const there = elevation.map((height) => (height - low) / (high - low));
  // There and back again, so the ridge repeats without a seam.
  return [...there, ...there.slice(1, -1).reverse()];
};
const RIDGES = [
  { heights: profile("ladakh-axis"), base: 0.66, rise: 0.2, step: 15, speed: 9, tone: 0.07 },
  { heights: profile("eastern-rainline"), base: 0.78, rise: 0.21, step: 19, speed: 26, tone: 0.13 },
  { heights: profile("western-ghats-loop"), base: 0.92, rise: 0.2, step: 26, speed: 64, tone: 0.2 },
];

export function makeHills(s) {
  const { ctx } = s;
  const streaks = Array.from({ length: 26 }, (_, i) => ({ y: (i * 0.618) % 1, x: (i * 0.371) % 1, long: 0.4 + ((i * 7) % 10) / 14 }));
  let revs = 0;
  let seen = 0;
  let road = 340;
  let lookX = 0;

  return () => {
    const { track, rev } = s.data;
    if (rev !== seen) {
      seen = rev;
      if (!s.still) revs = Math.min(1.6, revs + 1);
    }
    revs *= Math.exp(-s.dt * 1.1);
    const box = track.current?.getBoundingClientRect();
    const length = box ? box.height - window.innerHeight : 0;
    const scrolled = !s.still && length > 0 ? clamp(-box.top / length) : 0;
    // The land drops away as the bike comes apart, and returns when it is whole again.
    const away = smooth(0.03, 0.2, scrolled) - smooth(0.9, 1, scrolled);
    if (away > 0.995) return;
    road += s.dt * (1 + revs * 6) * (1 - away);
    lookX = lerp(lookX, s.over ? s.x / s.w - 0.5 : 0, 0.06);

    const wide = s.w / s.h > 1.05;
    // Words stand on this land. Where the paint has little contrast to spare, it goes darker or
    // lighter away from the words and never towards them.
    const roomy = contrast(s.paint, s.on) > 7;
    const land = roomy ? s.tone : s.sun;
    const night = roomy && s.on[0] > 128;
    const sink = away * s.h * 0.75;
    const sunX = s.w * (wide ? 0.71 : 0.5) - lookX * 14;
    const sunY = s.h * (wide ? 0.45 : 0.42) + sink * 0.5;
    const sunR = Math.min(s.h * 0.37, s.w * 0.42) * (1 + revs * 0.03) * (1 - away);
    ctx.fillStyle = night ? s.tone(0.16) : s.sun(0.34);
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.max(0, sunR), 0, TAU);
    ctx.fill();

    RIDGES.forEach((ridge) => {
      const { heights } = ridge;
      const from = road * ridge.speed + lookX * ridge.speed;
      const base = ridge.base * s.h + sink;
      ctx.fillStyle = land(ridge.tone);
      ctx.beginPath();
      ctx.moveTo(0, s.h);
      for (let x = 0; x <= s.w + 5; x += 5) {
        const at = (x + from) / ridge.step;
        const i = Math.floor(at);
        const share = at - i;
        const a = heights[i % heights.length];
        const b = heights[(i + 1) % heights.length];
        ctx.lineTo(x, base - lerp(a, b, share * share * (3 - 2 * share)) * ridge.rise * s.h);
      }
      ctx.lineTo(s.w + 5, s.h);
      ctx.fill();
    });

    // Wind, only when the engine is revved.
    if (revs > 0.03) {
      ctx.strokeStyle = s.on[0] > 128 ? s.tone(0.7) : s.sun(0.75);
      ctx.lineCap = "round";
      ctx.globalAlpha = clamp(revs) * 0.8;
      streaks.forEach((streak) => {
        streak.x -= s.dt * (0.5 + revs * 1.7) * (0.7 + streak.long);
        if (streak.x < -streak.long) streak.x = 1 + streak.long * 0.3;
        ctx.lineWidth = 1 + streak.long * 2;
        ctx.beginPath();
        ctx.moveTo(streak.x * s.w, (0.12 + streak.y * 0.8) * s.h);
        ctx.lineTo((streak.x + streak.long * 0.28 * clamp(revs, 0, 1)) * s.w, (0.12 + streak.y * 0.8) * s.h);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
  };
}
