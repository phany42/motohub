import { clamp, pace, TAU } from "./scene";
import { num } from "../lib/format";

// The bike's own rev counter. The two marks are its real torque and power peaks; the needle
// does the sweep a real clock does at switch-on, idles, and climbs while the button is held.
const FROM = Math.PI * 0.8;
const SWEEP = Math.PI * 1.4;

export function dialTop(bike) {
  return Math.ceil((bike.hpRpm * 1.18) / 1000);
}

export function makeDial(s) {
  const { ctx } = s;
  let value = 0;
  let speed = 0;
  const lit = [0, 0];

  return () => {
    const { bike, held } = s.data;
    const top = dialTop(bike);
    const idle = 1.15;
    let goal = idle + (s.still ? 0 : Math.sin(s.t * 21) * 0.035);
    if (!s.still && s.t < 0.75) goal = top;
    if (held) goal = Math.min(top * 0.985, bike.hpRpm / 1000 + 0.35) + (s.still ? 0 : Math.sin(s.t * 50) * 0.05);
    if (s.still) value = held ? bike.hpRpm / 1000 : idle;
    else {
      // A spring, so the needle overshoots a little and can be turned round at any moment.
      speed += ((goal - value) * (held ? 55 : 48) - speed * 11) * s.dt;
      value = clamp(value + speed * s.dt, 0, top);
    }

    const r = Math.min(s.w * 0.47, s.h / 1.62);
    const x = Math.min(s.w / 2, r + 8);
    const y = r + 6;
    const angle = (rpm) => FROM + (rpm / top) * SWEEP;
    const spot = (rpm, out) => [x + Math.cos(angle(rpm)) * r * out, y + Math.sin(angle(rpm)) * r * out];
    ctx.lineCap = "butt";
    ctx.lineWidth = r * 0.12;
    ctx.strokeStyle = s.tone(0.16);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.93, FROM, FROM + SWEEP);
    ctx.stroke();
    ctx.strokeStyle = s.ink;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.93, FROM, angle(value));
    ctx.stroke();

    const skip = top > 13 ? 2 : 1;
    for (let i = 0; i <= top * 2; i += 1) {
      const rpm = i / 2;
      const whole = i % 2 === 0;
      ctx.lineWidth = whole ? 2.5 : 1.25;
      ctx.beginPath();
      ctx.moveTo(...spot(rpm, 0.84));
      ctx.lineTo(...spot(rpm, whole ? 0.76 : 0.8));
      ctx.stroke();
      if (whole && rpm % skip === 0) s.text(String(rpm), ...spot(rpm, 0.65), r * 0.12, { weight: 800, stretch: "condensed", align: "center", base: "middle" });
    }
    [bike.nmRpm, bike.hpRpm].forEach((rpm, i) => {
      if (!rpm) return;
      const at = rpm / 1000;
      lit[i] += ((value >= at - 0.12 ? 1 : 0) - lit[i]) * (s.still ? 1 : pace(s.dt, 12));
      const [mx, my] = spot(at, 0.93);
      ctx.fillStyle = s.sun(0.9);
      ctx.beginPath();
      ctx.arc(mx, my, r * (0.035 + lit[i] * 0.028), 0, TAU);
      ctx.fill();
    });

    const [tx, ty] = spot(value, 0.8);
    ctx.strokeStyle = s.ink;
    ctx.lineCap = "round";
    ctx.lineWidth = r * 0.028;
    ctx.beginPath();
    ctx.moveTo(x - (tx - x) * 0.14, y - (ty - y) * 0.14);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = s.ink;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.065, 0, TAU);
    ctx.fill();
    s.text(num(Math.round((value * 1000) / 50) * 50), x, y + r * 0.4, r * 0.24, { weight: 800, stretch: "condensed", align: "center" });
    s.text("rpm", x, y + r * 0.53, r * 0.105, { align: "center", weight: 500 });
  };
}
