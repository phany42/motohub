import { num } from "../lib/format";
import { clamp, pace, TAU } from "./scene";

// Every model in the library as one dot, gathered around its maker. Switching between bikes and
// cars regroups the same dots; searching lights the ones that match.
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

const chance = (seed) => Math.abs(Math.sin(seed * 127.1 + 3.7) * 43758.5453) % 1;

function gather(models, w, h) {
  const makers = new Map();
  models.forEach((model, index) => {
    const name = model.maker || "";
    if (!makers.has(name)) makers.set(name, []);
    makers.get(name).push(index);
  });
  const named = [...makers].filter(([name]) => name).sort((a, b) => b[1].length - a[1].length);
  const groups = named.filter(([, list]) => list.length > 3).slice(0, 90);
  const inGroup = new Set(groups.map(([name]) => name));
  const loose = [...makers].filter(([name]) => !inGroup.has(name)).flatMap(([, list]) => list);

  const wide = w > 1000;
  const area = wide ? { x: w * 0.7, y: h * 0.53, rx: w * 0.27, ry: h * 0.42 } : { x: w * 0.5, y: h * 0.74, rx: w * 0.45, ry: h * 0.21 };
  // Dots share the space evenly, however many there are.
  const gap = Math.sqrt((area.rx * area.ry * Math.PI * 0.4) / models.length) * 0.98;
  const placed = [];
  const spots = new Array(models.length);
  groups.forEach(([name, list], order) => {
    const r = Math.sqrt(list.length) * gap * 0.62 + gap * 1.4;
    let best = null;
    // Walk outwards from the middle until the circle fits beside the others.
    for (let step = 0; step < 900 && !best; step += 1) {
      const out = Math.sqrt(step / 900) * 1.02;
      const angle = step * GOLDEN + order;
      const x = area.x + Math.cos(angle) * out * Math.max(0, area.rx - r * 0.6);
      const y = area.y + Math.sin(angle) * out * Math.max(0, area.ry - r * 0.6);
      if (placed.every((other) => Math.hypot(other.x - x, other.y - y) > other.r + r)) best = { x, y };
    }
    if (!best) {
      loose.push(...list);
      return;
    }
    placed.push({ name, r, count: list.length, ...best });
    list.forEach((index, i) => {
      const out = Math.sqrt(i + 0.5) * gap * 0.6;
      spots[index] = [best.x + Math.cos(i * GOLDEN) * out, best.y + Math.sin(i * GOLDEN) * out];
    });
  });
  // Makers with only a few models drift around the edge.
  loose.forEach((index, i) => {
    const angle = chance(i + 0.5) * TAU;
    const out = 1.02 + chance(i) * 0.24;
    spots[index] = [area.x + Math.cos(angle) * out * area.rx, area.y + Math.sin(angle) * out * area.ry];
  });
  return { spots, groups: placed, dot: clamp(gap * 0.44, 0.9, 4), area };
}

export function makeSwarm(s) {
  const { ctx } = s;
  let models = null;
  let plan = null;
  let size = "";
  let dots = [];
  let lit = null;
  let moving = 0;

  return () => {
    const { data } = s;
    if (!data.models.length) return false;
    const key = `${s.w}x${s.h}`;
    if (data.models !== models || key !== size) {
      const fresh = data.models !== models;
      models = data.models;
      size = key;
      plan = gather(models, s.w, s.h);
      dots = models.map((_, i) => {
        const old = dots.length ? dots[i % dots.length] : null;
        if (old) return { x: old.x, y: old.y, wait: old.wait };
        const angle = i * GOLDEN;
        return { x: plan.area.x + Math.cos(angle) * s.w * 0.6, y: plan.area.y + Math.sin(angle) * s.h * 0.9, wait: (i % 97) / 97 };
      });
      if (fresh) moving = 0;
    }
    if (data.found !== lit?.source) lit = { source: data.found, set: data.found.length === models.length ? null : new Set(data.found.map((model) => model.id)) };

    moving += s.dt;
    let busy = false;
    const calm = [new Path2D(), new Path2D()];
    dots.forEach((dot, i) => {
      const [x, y] = plan.spots[i];
      if (s.still) [dot.x, dot.y] = [x, y];
      else if (moving > dot.wait * 0.7) {
        const near = pace(s.dt, 4.5);
        dot.x += (x - dot.x) * near;
        dot.y += (y - dot.y) * near;
      }
      if (Math.abs(x - dot.x) + Math.abs(y - dot.y) > 0.3) busy = true;
      const path = calm[!lit.set || lit.set.has(models[i].id) ? 1 : 0];
      const r = plan.dot;
      path.moveTo(dot.x + r, dot.y);
      path.arc(dot.x, dot.y, r, 0, TAU);
    });
    ctx.fillStyle = s.tone(0.24);
    ctx.fill(calm[0]);
    ctx.fillStyle = s.ink;
    ctx.fill(calm[1]);

    if (busy && moving < 1.2) return true;
    const over = s.over && plan.groups.find((group) => Math.hypot(group.x - s.x, group.y - s.y) < group.r + 3);
    if (over) {
      ctx.strokeStyle = s.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(over.x, over.y, over.r + 1, 0, TAU);
      ctx.stroke();
      s.hit = over.name;
    }
    const named = [...plan.groups.slice(0, s.w > 1000 ? 7 : 4).filter((group) => group !== over), over].filter(Boolean);
    named.forEach((group) => {
      const words = group === over ? `${group.name}, ${num(group.count)}` : group.name;
      const px = group === over ? 19 : 15;
      ctx.font = `800 expanded ${px}px Anek, sans-serif`;
      const w = ctx.measureText(words).width + 14;
      const x = clamp(group.x, w / 2 + 6, s.w - w / 2 - 6);
      ctx.fillStyle = s.ground;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, group.y - px * 0.75, w, px * 1.5, 4);
      ctx.fill();
      s.text(words, x, group.y + 1, px, { weight: 800, stretch: "expanded", align: "center", base: "middle" });
    });
    return busy;
  };
}
