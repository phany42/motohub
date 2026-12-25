import { num } from "../lib/format";
import { clamp, lerp, pace, TAU } from "./scene";
import { drawRider } from "./rider";

// A ride as the land itself: its road drawn from above, stood up to its measured height, and
// turned slowly so the climbs show. Choosing another ride bends one road into the next.
const POINTS = 200;

function shape({ line, elevation, stops }) {
  const [lats, lons] = [line.map((p) => p[0]), line.map((p) => p[1])];
  const [south, north, west, east] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const reach = Math.max((east - west) * squeeze, north - south) / 2 || 1;
  const [low, high] = [Math.min(...elevation), Math.max(...elevation)];
  // Higher rides stand taller, but a coast road still shows its rises.
  const stand = 0.32 + 0.5 * Math.sqrt(high / 5400);
  const points = Array.from({ length: POINTS }, (_, i) => {
    const at = Math.round((i / (POINTS - 1)) * (line.length - 1));
    const up = Math.round((i / (POINTS - 1)) * (elevation.length - 1));
    return [
      ((line[at][1] - (west + east) / 2) * squeeze) / reach,
      0.06 + ((elevation[up] - low) / (high - low || 1)) * stand,
      (-(line[at][0] - (south + north) / 2)) / reach,
    ];
  });
  const seen = new Set();
  const marks = stops.filter((stop) => !seen.has(stop.name) && seen.add(stop.name)).map((stop) => {
    let near = 0;
    let best = Infinity;
    line.forEach((p, i) => {
      const gap = (p[0] - stop.lat) ** 2 + ((p[1] - stop.lon) * squeeze) ** 2;
      if (gap < best) [best, near] = [gap, i];
    });
    return { name: stop.name, at: Math.round((near / (line.length - 1)) * (POINTS - 1)) };
  });
  return { points, marks };
}

export function makeRidge(s) {
  const { ctx } = s;
  let ride = null;
  let goal = null;
  let now = null;
  let blend = 1;
  let grown = 0;
  let along = 0;
  let turn = 0;

  return () => {
    if (s.data.ride !== ride) {
      ride = s.data.ride;
      goal = shape(ride);
      if (!now || s.still) now = goal.points.map((p) => [...p]);
      else blend = 0;
      along = 0;
    }
    blend = Math.min(1, blend + s.dt / 1.3);
    grown = s.still ? 1 : Math.min(1, grown + s.dt / 1.5);
    const near = s.still ? 1 : pace(s.dt, 5.5);
    now.forEach((p, i) => p.forEach((value, axis) => { p[axis] = lerp(value, goal.points[i][axis], near); }));

    const wide = s.w > 1000;
    const size = Math.min(s.w * (wide ? 0.215 : 0.36), s.h * 0.55);
    const [midX, midY] = [s.w * (wide ? 0.69 : 0.5), s.h * (wide ? 0.64 : 0.78)];
    turn += s.dt * 0.1;
    const yaw = 0.5 + turn + s.dragX * 0.008;
    const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
    const pitch = 0.5;
    const place = ([x, y, z], height = y) => {
      const back = -x * n + z * c;
      return [midX + (x * c + z * n) * size, midY + back * size * pitch - height * size * 0.95, back];
    };
    const rise = 1 - (1 - grown) ** 3;
    const tops = now.map((p) => place(p, p[1] * rise));
    const feet = now.map((p) => place(p, 0));

    // Far walls first, so near ones cover them.
    const walls = Array.from({ length: POINTS - 1 }, (_, i) => i).sort((a, b) => tops[a][2] - tops[b][2]);
    walls.forEach((i) => {
      const [a, b, d, e] = [tops[i], tops[i + 1], feet[i + 1], feet[i]];
      const facing = Math.abs(b[0] - a[0]) / (Math.hypot(b[0] - a[0], (b[2] - a[2]) * size) || 1);
      ctx.fillStyle = s.tone(0.08 + facing * 0.17 + (a[2] + 1.2) * 0.05);
      ctx.beginPath();
      ctx.moveTo(a[0] - 0.4, a[1]);
      ctx.lineTo(b[0] + 0.4, b[1]);
      ctx.lineTo(d[0] + 0.4, d[1]);
      ctx.lineTo(e[0] - 0.4, e[1]);
      ctx.fill();
      ctx.strokeStyle = s.ink;
      ctx.lineCap = "round";
      ctx.lineWidth = 2.2 + (a[2] + 1) * 1.3;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    });

    // The rider follows the road, or goes where the visitor points on the height chart.
    const held = s.data.at === null || s.data.at === undefined ? null : s.data.at / (ride.elevation.length - 1);
    if (held === null) along = (along + (s.dt / 38) * (blend === 1 ? 1 : 0)) % 1;
    else along = lerp(along, held, s.still ? 1 : pace(s.dt, 14));
    const spot = (s.still && held === null ? ride.elevation.indexOf(Math.max(...ride.elevation)) / (ride.elevation.length - 1) : along) * (POINTS - 1);
    const i = Math.min(POINTS - 2, Math.floor(spot));
    const at = [0, 1].map((axis) => lerp(tops[i][axis], tops[i + 1][axis], spot - i));
    const [back, front] = [tops[Math.max(0, i - 2)], tops[Math.min(POINTS - 1, i + 3)]];
    const left = front[0] < back[0];
    const slope = clamp(Math.atan2(front[1] - back[1], Math.abs(front[0] - back[0]) + 6), -0.6, 0.6);
    const share = spot / (POINTS - 1);
    const metres = ride.elevation[Math.round(share * (ride.elevation.length - 1))];

    const taken = [];
    const label = (words, x, y, w) => {
      ctx.fillStyle = s.ground;
      ctx.fillRect(x - w / 2 - 4, y - 14, w + 8, 18);
      s.text(words, x, y, 15, { align: "center" });
    };
    const free = (x, y, w) => {
      if (x < 8 || x + w > s.w - 8 || (wide && x < s.w * 0.42)) return false;
      if (taken.some((box) => x < box[0] + box[2] + 10 && x + w + 10 > box[0] && Math.abs(y - box[1]) < 20)) return false;
      taken.push([x, y, w]);
      return true;
    };
    const readout = `${num(metres)} m`;
    ctx.save();
    ctx.translate(at[0], at[1] - 1);
    ctx.rotate(slope);
    if (left) ctx.scale(-1, 1);
    const bikeSize = wide ? 22 : 17;
    drawRider(ctx, { x: 0, y: 0, size: bikeSize, spin: along * 900, ink: s.ink, body: s.sun(0.9) });
    ctx.restore();
    const labelY = at[1] - bikeSize * 2.5;
    ctx.font = "800 condensed 30px Anek, sans-serif";
    const labelW = ctx.measureText(readout).width;
    const labelX = clamp(at[0] - labelW / 2, 10, s.w - labelW - 10);
    taken.push([labelX - 6, labelY - 6, labelW + 12], [labelX - 6, labelY - 24, labelW + 12], [at[0] - 26, at[1] - 16, 52], [at[0] - 26, at[1] - 34, 52]);
    s.text(readout, labelX, labelY, 30, { weight: 800, stretch: "condensed" });

    if (grown === 1 && blend === 1) {
      goal.marks.forEach((mark) => {
        const [x, y] = tops[mark.at];
        ctx.fillStyle = s.ground;
        ctx.strokeStyle = s.ink;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.font = "700 15px Anek, sans-serif";
        const w = ctx.measureText(mark.name).width;
        if (free(x - w / 2, y - 14, w)) label(mark.name, x, y - 13, w);
        else if (free(x - w / 2, y + 22, w)) label(mark.name, x, y + 24, w);
      });
    }
  };
}
