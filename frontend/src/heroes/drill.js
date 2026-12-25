import { clamp, lerp, TAU } from "./scene";

// Each academy drill ridden for you, seen from above: where the bike goes, how it leans, and
// the marks it leaves. One unit is about a metre.
const cone = (x, y) => ({ x, y });
const DRILLS = {
  stop: {
    seconds: 5.5, view: [24, 9],
    at: (u) => { const t = u * 5.5; const v = 9; const brake = 1.35; const a = 6; const hold = Math.min(Math.max(0, t - brake), v / a); return [-11 + v * Math.min(t, brake) + v * hold - 0.5 * a * hold * hold, 0]; },
    cones: [cone(1.15, -1.8), cone(1.15, 1.8)], line: 1.15,
  },
  uturn: {
    seconds: 7, view: [16, 9],
    at: (u) => { const run = 7; const r = 2.3; const all = run * 2 + Math.PI * r; const d = u * all; if (d < run) return [-5 + d, r]; if (d < run + Math.PI * r) { const a = (d - run) / r; return [2 + Math.sin(a) * r, Math.cos(a) * r]; } return [2 - (d - run - Math.PI * r), -r]; },
    box: [-0.5, -3.1, 5.8, 6.2], cones: [],
  },
  eight: {
    seconds: 8, view: [17, 9], loop: true,
    at: (u) => { const a = u * TAU; return [Math.sin(a) * 6, Math.sin(a * 2) * 2.7]; },
    cones: [cone(-3.9, 0), cone(3.9, 0)],
  },
  steer: {
    seconds: 5, view: [26, 9],
    at: (u) => { const x = -13 + u * 26; return [x, Math.sin((x / 7) * TAU) * 1.35]; },
    cones: [-8.75, -5.25, -1.75, 1.75, 5.25, 8.75].map((x) => cone(x, 0)),
  },
  corner: {
    seconds: 6, view: [18, 10],
    at: (u) => { const t = u < 0.45 ? u * 1.18 - u * u * 0.4 : 0.45 + (u - 0.45) * (0.85 + (u - 0.45) * 0.2727); const d = clamp(t) * 25; const r = 5; const arc = (r * Math.PI) / 2; const run = (25 - arc) / 2; if (d < run) return [-9 + d, 3.2]; if (d < run + arc) { const a = (d - run) / r; return [-9 + run + Math.sin(a) * r, 3.2 - r + Math.cos(a) * r]; } return [-9 + run + r, 3.2 - r - (d - run - arc)]; },
    bend: true, cones: [],
  },
  loose: {
    seconds: 7, view: [24, 9], gravel: true,
    at: (u) => { const t = u * 7; const v = 6; const brake = 1.1; const a = 2.1; const hold = Math.min(Math.max(0, t - brake), v / a); const x = -11 + v * Math.min(t, brake) + v * hold - 0.5 * a * hold * hold; return [x, Math.sin(x * 1.6) * 0.12 * clamp(hold)]; },
    cones: [cone(-4.4, -1.8), cone(-4.4, 1.8)], line: -4.4,
  },
};

export function makeDrill(s) {
  const { ctx } = s;
  const stones = Array.from({ length: 260 }, (_, i) => [((i * 0.7548777) % 1) - 0.5, ((i * 0.5698403) % 1) - 0.5, 0.05 + ((i * 7) % 10) * 0.009]);
  let id = null;
  let u = 0;

  return () => {
    if (s.data !== id) {
      id = s.data;
      u = s.still ? 0.62 : 0;
    }
    const drill = DRILLS[id];
    u += s.dt / drill.seconds;
    // Stopping drills hold still for a moment before the next go.
    if (u > (drill.loop ? 1 : 1.12)) u = drill.loop ? u - 1 : 0;
    const now = Math.min(u, 0.9999);
    const wide = s.w > 1000;
    const box = wide ? { x: s.w * 0.7, y: s.h * 0.56, w: s.w * 0.54, h: s.h * 0.86 } : { x: s.w * 0.5, y: s.h * 0.77, w: s.w * 1.02, h: s.h * 0.4 };
    const scale = Math.min(box.w / drill.view[0], box.h / drill.view[1]);
    const bikeScale = (wide ? 1.35 : 1.6) * (drill.view[0] > 20 ? 1.35 : 1);

    ctx.save();
    ctx.translate(box.x, box.y);
    ctx.scale(scale, scale);
    if (drill.gravel) {
      ctx.fillStyle = s.tone(0.26);
      stones.forEach(([x, y, r]) => {
        ctx.beginPath();
        ctx.arc(x * drill.view[0] * 1.1, y * drill.view[1] * 0.8, r, 0, TAU);
        ctx.fill();
      });
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const route = (from, to) => {
      ctx.beginPath();
      for (let i = 0; i <= 120; i += 1) {
        const [x, y] = drill.at(lerp(from, to, i / 120));
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      if (drill.loop && to - from >= 0.999) ctx.closePath();
    };
    // The lane to ride in, then the mark left behind.
    ctx.strokeStyle = s.tone(drill.bend ? 0.17 : 0.11);
    ctx.lineWidth = drill.bend ? 4 : 2.2;
    route(0, 0.9999);
    ctx.stroke();
    ctx.strokeStyle = s.tone(0.5);
    ctx.lineWidth = 0.1;
    ctx.setLineDash([0.35, 0.4]);
    route(0, 0.9999);
    ctx.stroke();
    ctx.setLineDash([]);
    if (drill.box) {
      ctx.strokeStyle = s.ink;
      ctx.lineWidth = 0.1;
      ctx.strokeRect(...drill.box);
      ctx.beginPath();
      ctx.moveTo(drill.box[0], 0);
      ctx.lineTo(drill.box[0] + drill.box[2], 0);
      ctx.stroke();
    }
    if (drill.line !== undefined) {
      ctx.strokeStyle = s.ink;
      ctx.lineWidth = 0.16;
      ctx.beginPath();
      ctx.moveTo(drill.line, -1.4);
      ctx.lineTo(drill.line, 1.4);
      ctx.stroke();
    }
    ctx.strokeStyle = s.ink;
    ctx.lineWidth = 0.17;
    if (drill.loop) route(now - 0.32, now);
    else route(0, now);
    ctx.stroke();
    drill.cones.forEach(({ x, y }) => {
      ctx.fillStyle = s.ink;
      ctx.fillRect(x - 0.3, y - 0.3, 0.6, 0.6);
      ctx.fillStyle = s.sun(0.9);
      ctx.beginPath();
      ctx.arc(x, y, 0.2, 0, TAU);
      ctx.fill();
    });

    // Heading and lean both come from the path, so the bike always does what the line says.
    const step = 0.004;
    const [a, b, c] = [drill.at(Math.max(0, now - step)), drill.at(now), drill.at(Math.min(0.9999, now + step))];
    const ahead = Math.hypot(c[0] - a[0], c[1] - a[1]);
    let heading = Math.atan2(c[1] - a[1], c[0] - a[0]);
    if (ahead < 1e-3) heading = 0;
    let bend = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    bend = Math.atan2(Math.sin(bend), Math.cos(bend));
    const lean = ahead < 0.02 ? 0 : clamp((bend / (ahead / 2)) * 1.5, -1, 1) * 0.42;
    ctx.translate(b[0], b[1]);
    ctx.rotate(heading);
    ctx.scale(bikeScale, bikeScale);
    ctx.strokeStyle = s.ink;
    ctx.lineWidth = 0.2;
    ctx.beginPath();
    ctx.moveTo(-0.95, 0);
    ctx.lineTo(-0.4, 0);
    ctx.moveTo(0.45, 0);
    ctx.lineTo(0.95, 0);
    ctx.stroke();
    ctx.lineWidth = 0.09;
    ctx.beginPath();
    ctx.moveTo(0.42, lean * 0.7 - 0.42);
    ctx.lineTo(0.52, lean * 0.7);
    ctx.lineTo(0.42, lean * 0.7 + 0.42);
    ctx.stroke();
    ctx.fillStyle = s.sun(0.9);
    ctx.beginPath();
    ctx.ellipse(0, lean * 0.6, 0.72, 0.2, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = s.ink;
    ctx.beginPath();
    ctx.ellipse(-0.18, lean, 0.24, 0.34, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0.02, lean * 1.25, 0.19, 0, TAU);
    ctx.fill();
    ctx.restore();
  };
}
