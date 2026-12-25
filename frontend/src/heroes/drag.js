import { clamp } from "./scene";
import { drawRider } from "./rider";

export const STRIP = 402; // A quarter mile, in metres.
export const RIDER_KG = 75;

// How far each bike has gone at every fiftieth of a second, from its claimed power and weight.
// Tyres set the limit at first, then power, then the air. An estimate, not a test result.
export function quarterMile(bike) {
  const mass = bike.weight + RIDER_KG;
  const watts = bike.hp * 745.7 * 0.85;
  const top = (bike.topSpeed || 400) / 3.6;
  const step = 0.02;
  let [speed, gone] = [0, 0];
  const track = [0];
  while (gone < STRIP && track.length < 3000) {
    const push = Math.min(mass * 9.81 * 0.85, watts / Math.max(speed, 1));
    speed = Math.min(top, speed + ((push - 0.36 * speed * speed - mass * 0.15) / mass) * step);
    gone += speed * step;
    track.push(gone);
  }
  return { track, seconds: (track.length - 1) * step, speed: Math.round(speed * 3.6) };
}

export const PLAY = 3; // The race is shown three times faster than life.

export function makeDrag(s) {
  const { ctx } = s;
  let run = 0;
  let clock = 0;
  let wheels = [];
  let settle = 0;

  return () => {
    const { lanes, go } = s.data;
    if (go !== run) {
      run = go;
      clock = 0;
      wheels = [];
    }
    if (!lanes.length) return false;
    const racing = run > 0;
    if (racing) clock += s.still ? 999 : s.dt * PLAY;
    settle += s.dt;
    const wide = s.w > 1000;
    // The page leaves this much room under its words: --lane in heroes.css.
    const lane = wide ? 96 : 72;
    const top = s.h - lane * lanes.length - 6;
    const size = Math.min(lane * 0.5, 62);
    const start = Math.max(size * 1.3, (s.w - 1472) / 2 + size);
    const finish = s.w - Math.max(size * 0.5, (s.w - 1472) / 2) - (wide ? 190 : 104);
    let busy = !s.still && settle < 0.2;

    ctx.fillStyle = s.tone(0.12);
    ctx.fillRect(0, top, s.w, lane * lanes.length + 6);
    // Finish line.
    const check = lane / 6;
    for (let y = 0; y < lanes.length * 6; y += 1) for (let x = 0; x < 2; x += 1) {
      ctx.fillStyle = (x + y) % 2 ? s.ink : s.sun(0.85);
      ctx.fillRect(finish + size + x * check, top + 3 + y * check, check, check);
    }
    lanes.forEach(({ bike, race, color }, i) => {
      const road = top + lane * (i + 1) - lane * 0.13;
      ctx.fillStyle = s.tone(0.35);
      ctx.fillRect(0, road + 2, s.w, 2);
      const at = Math.min(race.track.length - 1, clock / 0.02);
      const low = Math.floor(at);
      const gone = race.track[low] + ((race.track[low + 1] ?? race.track[low]) - race.track[low]) * (at - low);
      const share = clamp(gone / STRIP);
      const done = racing && share >= 1;
      if (racing && !done) busy = true;
      const x = start + share * (finish - start);
      const last = wheels[i] ?? x;
      const pace3 = s.dt ? (x - last) / s.dt : 0;
      wheels[i] = x;
      const early = racing && !done ? clamp(1 - clock / 2.6) * clamp((bike.hp / bike.weight - 0.2) * 1.6) : 0;
      if (pace3 > 40 && !done) {
        ctx.strokeStyle = s.sun(0.7);
        ctx.lineCap = "round";
        ctx.lineWidth = 2.5;
        for (let k = 0; k < 3; k += 1) {
          ctx.beginPath();
          ctx.moveTo(x - size * 1.25, road - size * (0.4 + k * 0.45));
          ctx.lineTo(x - size * 1.25 - pace3 * 0.12 * (1 + (k % 2) * 0.5), road - size * (0.4 + k * 0.45));
          ctx.stroke();
        }
      }
      drawRider(ctx, { x, y: road, size, spin: (x - start) / (size * 0.32), tilt: -early * 0.5, ink: s.ink, body: color });
      if (done) {
        s.text(`${race.seconds.toFixed(1)} s`, finish + size + check * 2 + 10, road - lane * 0.2, wide ? 34 : 24, { weight: 800, stretch: "condensed" });
      }
      const words = bike.name;
      if (!racing || done) s.text(words, start + size * 1.5, road - lane * 0.24, wide ? 20 : 15, { weight: 800, stretch: "expanded", color: s.ink });
    });
    return busy;
  };
}
