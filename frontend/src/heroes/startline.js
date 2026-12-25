import { clamp, lerp, pace, smooth, TAU } from "./scene";
import { drawRider } from "./rider";

// A MotoGP start: the red lights come on together, and the race begins when they go out.
// data.stage is "idle", "red", "go" or "away"; the page runs the clock.
export function makeStartline(s) {
  const { ctx } = s;
  let glow = 0;
  let speed = 0;
  let ran = 0;
  let gone = 0;
  let wheelie = 0;
  let spin = 0;
  let stage = "idle";

  return () => {
    if (s.data.stage !== stage) {
      stage = s.data.stage;
      if (stage === "red") {
        ran = 0;
        speed = 0;
      }
    }
    const quick = s.still ? 1 : pace(s.dt, 30);
    glow = lerp(glow, stage === "red" ? 1 : 0, quick);
    const away = stage === "away";
    speed = away ? Math.min(3.4, speed + s.dt * 2.6) : speed * Math.exp(-s.dt * 3);
    ran += speed * s.dt;
    if (away && ran > 3.2) ran = -1.1;
    gone += s.dt * (stage === "away" ? speed : 0);
    wheelie = lerp(wheelie, away ? clamp(1.15 - speed / 2.4) * 0.42 : 0, s.still ? 1 : pace(s.dt, 7));
    spin += s.dt * speed * 9;

    const wide = s.w > 1000;
    const road = s.h * (wide ? 0.82 : 0.86);
    const size = Math.min(s.h * 0.205, s.w * 0.15);

    // Track, and a kerb whose blocks run past as the bike pulls away.
    ctx.fillStyle = s.tone(0.16);
    ctx.fillRect(0, road - size * 0.32, s.w, s.h);
    const block = size * 0.62;
    const shift = (gone * size * 3) % (block * 2);
    for (let x = -shift - block * 2, i = 0; x < s.w + block; x += block, i += 1) {
      ctx.fillStyle = i % 2 ? s.ink : s.sun(0.85);
      ctx.beginPath();
      ctx.moveTo(x, road + size * 0.62);
      ctx.lineTo(x + block, road + size * 0.62);
      ctx.lineTo(x + block * 0.8, road + size * 0.9);
      ctx.lineTo(x - block * 0.2, road + size * 0.9);
      ctx.fill();
    }

    // The gantry. Lamps are red whatever the paint, because a stop light has to be.
    const post = s.w * (wide ? 0.95 : 0.93);
    const panelW = wide ? Math.min(s.w * 0.3, 430) : Math.min(s.w * 0.62, 320);
    const lamps = 5;
    const lamp = panelW / (lamps * 2.5 + 0.5);
    const panelH = lamp * 5.6;
    const panelX = post - panelW - lamp;
    const panelY = wide ? s.h * 0.1 : s.h * 0.47;
    ctx.fillStyle = s.tone(0.45);
    ctx.fillRect(post - lamp * 0.4, panelY + panelH * 0.2, lamp * 0.8, road - size * 0.3 - panelY - panelH * 0.2);
    ctx.fillRect(panelX + panelW - lamp, panelY + panelH * 0.42, lamp * 2, lamp * 0.8);
    ctx.fillStyle = "#0b1424";
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, lamp * 0.5);
    ctx.fill();
    for (let i = 0; i < lamps * 2; i += 1) {
      const x = panelX + lamp * (1.5 + (i % lamps) * 2.5);
      const y = panelY + lamp * (1.55 + Math.floor(i / lamps) * 2.5);
      if (glow > 0.02) {
        const halo = ctx.createRadialGradient(x, y, lamp * 0.4, x, y, lamp * 2.6);
        halo.addColorStop(0, `rgb(255 60 40 / ${glow * 0.55})`);
        halo.addColorStop(1, "rgb(255 60 40 / 0)");
        ctx.fillStyle = halo;
        ctx.fillRect(x - lamp * 2.6, y - lamp * 2.6, lamp * 5.2, lamp * 5.2);
      }
      ctx.fillStyle = `rgb(${lerp(44, 255, glow)} ${lerp(54, 62, glow)} ${lerp(76, 44, glow)})`;
      ctx.beginPath();
      ctx.arc(x, y, lamp, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgb(255 255 255 / ${0.06 + glow * 0.4})`;
      ctx.beginPath();
      ctx.arc(x - lamp * 0.28, y - lamp * 0.3, lamp * 0.32, 0, TAU);
      ctx.fill();
    }

    // The start line, and the bike shaking on it.
    const grid = s.w * (wide ? 0.55 : 0.3);
    const lineX = grid + size * 1.35 - gone * size * 3;
    ctx.fillStyle = s.sun(0.85);
    if (lineX > -40 && lineX < s.w) {
      ctx.beginPath();
      ctx.moveTo(lineX, road - size * 0.32);
      ctx.lineTo(lineX + size * 0.12, road - size * 0.32);
      ctx.lineTo(lineX - size * 0.1, road + size * 0.62);
      ctx.lineTo(lineX - size * 0.26, road + size * 0.62);
      ctx.fill();
    }
    const shake = s.still || speed > 0.2 ? 0 : Math.sin(s.t * 70) * (0.4 + glow * 0.9);
    const x = grid + ran * size * 2.2;
    if (speed > 0.6) {
      ctx.strokeStyle = s.sun(0.7);
      ctx.lineCap = "round";
      ctx.lineWidth = size * 0.035;
      for (let i = 0; i < 5; i += 1) {
        const y = road - size * (0.25 + i * 0.33);
        ctx.beginPath();
        ctx.moveTo(x - size * (1.3 + (i % 2) * 0.4), y);
        ctx.lineTo(x - size * (1.3 + (i % 2) * 0.4 + smooth(0.6, 3, speed) * (1.6 + (i % 3) * 0.5)), y);
        ctx.stroke();
      }
    }
    drawRider(ctx, { x, y: road + shake, size, spin, tilt: -wheelie, ink: s.ink, body: s.sun(0.9) });
  };
}
