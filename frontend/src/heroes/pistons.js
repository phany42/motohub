import { bikes } from "../data/bikes";
import { num } from "../lib/format";
import { clamp, pace, TAU } from "./scene";

// Every petrol bike in the catalogue as one working piston. The bore follows its engine size
// and the cylinder's height follows its power. Filtering the list stops the ones that do not fit.
const ENGINES = bikes.filter((bike) => bike.cc && bike.hp).sort((a, b) => a.hp - b.hp || a.cc - b.cc);
const TOP = Math.max(...ENGINES.map((bike) => bike.hp));
const bore = (bike) => 0.55 + Math.sqrt(bike.cc / 1000);
const WIDTH = ENGINES.reduce((sum, bike) => sum + bore(bike), 0);

export function makePistons(s) {
  const { ctx } = s;
  const alive = ENGINES.map(() => 0);
  let crank = 0;
  let shown = 0;

  return () => {
    const fits = s.data;
    crank += s.dt * 3.4;
    shown = s.still ? 1 : Math.min(1, shown + s.dt / 1.1);
    const side = Math.max(16, (s.w - 1472) / 2, s.w * 0.02);
    const unit = (s.w - side * 2) / WIDTH;
    const floor = s.h - Math.min(46, s.h * 0.1);
    const tall = s.h * (s.w > 1000 ? 0.7 : 0.5);
    const short = s.h * 0.07;
    let left = side;
    let picked = null;

    ENGINES.forEach((bike, i) => {
      const width = bore(bike) * unit;
      const inner = Math.max(2, width * 0.74);
      const x = left + width / 2;
      left += width;
      const arrive = 1 - (1 - clamp(shown * 2.2 - (i / ENGINES.length) * 1.2)) ** 3;
      const height = (short + (bike.hp / TOP) ** 0.85 * (tall - short)) * arrive;
      if (height < 2) return;
      const on = fits.has(bike.slug);
      alive[i] += ((on ? 1 : 0) - alive[i]) * (s.still ? 1 : pace(s.dt, 6));
      const over = s.over && Math.abs(s.x - x) <= width / 2 && s.y > floor - height - 40;
      if (over) picked = { bike, x, height };

      const stroke = Math.min(height * 0.34, inner * 1.5 + 8);
      const angle = crank + i * 0.42;
      const lift = (0.5 + Math.sin(angle) * 0.5 * alive[i]) * stroke;
      const top = floor - height;
      const head = top + 5 + stroke - lift;
      const thick = Math.min(inner * 0.8, height * 0.3);
      ctx.fillStyle = s.tone(over ? 0.3 : 0.1 + alive[i] * 0.04);
      ctx.beginPath();
      ctx.roundRect(x - inner / 2 - 1.5, top, inner + 3, height, [Math.min(6, inner / 3), Math.min(6, inner / 3), 0, 0]);
      ctx.fill();
      // The gap above the piston glows as it fires on the way down.
      const fire = alive[i] * clamp(Math.sin(angle + 0.5)) ** 6;
      if (fire > 0.02) {
        ctx.globalAlpha = fire;
        ctx.fillStyle = s.sun(0.75);
        ctx.fillRect(x - inner / 2 + 1, top + 3, inner - 2, Math.max(0, head - top - 4));
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = ctx.fillStyle = s.tone(0.28 + alive[i] * 0.72);
      ctx.fillRect(x - inner / 2, head, inner, thick);
      ctx.lineWidth = Math.max(1.5, inner * 0.16);
      ctx.beginPath();
      ctx.moveTo(x, head + thick * 0.6);
      ctx.lineTo(x + Math.cos(angle) * inner * 0.22 * alive[i], floor);
      ctx.stroke();
      if (inner > 7) {
        ctx.strokeStyle = s.ground;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x - inner / 2, head + thick * 0.28);
        ctx.lineTo(x + inner / 2, head + thick * 0.28);
        ctx.stroke();
      }
    });
    ctx.fillStyle = s.ink;
    ctx.fillRect(side, floor, s.w - side * 2, 3);

    if (picked) {
      const { bike, x, height } = picked;
      const align = x > s.w - 170 ? "right" : x < 170 ? "left" : "center";
      const y = Math.max(44, floor - height - 34);
      // A plate behind the label keeps it readable over a taller neighbour.
      ctx.font = "800 expanded 19px Anek, sans-serif";
      const wide = Math.max(ctx.measureText(bike.fullName).width, 130) + 20;
      const from = align === "right" ? x - wide + 10 : align === "left" ? x - 10 : x - wide / 2;
      ctx.fillStyle = s.ground;
      ctx.fillRect(from, y - 22, wide, 50);
      s.text(bike.fullName, x, y, 19, { weight: 800, stretch: "expanded", align });
      s.text(`${num(bike.cc)} cc, ${num(bike.hp)} hp`, x, y + 20, 16, { align, weight: 500 });
      s.hit = bike.path;
    }
  };
}
