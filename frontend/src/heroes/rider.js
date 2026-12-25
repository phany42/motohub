import { TAU } from "./scene";

// A small motorcycle and rider seen from the side, for scenes where the 3D bike would be too
// much. One unit is about a metre, it faces right and both tyres rest on y = 0.
const REAR = -0.7;
const FRONT = 0.74;
const AXLE = 0.32;
const path = (d) => new Path2D(d);
const BODY = path("M-.86 -.93 L-.58 -.86 C-.4 -.8 -.28 -.8 -.16 -.84 C-.02 -1.0 .28 -1.06 .4 -.94 L.62 -.98 L.72 -.82 L.56 -.68 L.42 -.4 C.3 -.24 .02 -.2 -.2 -.26 L-.26 -.5 L-.44 -.68 L-.8 -.84 Z");
const RIDER = path("M-.44 -.92 C-.46 -1.12 -.2 -1.42 .06 -1.5 C.18 -1.52 .26 -1.42 .24 -1.32 L.36 -1.12 L.6 -1.06 L.6 -.99 L.32 -1.02 L.14 -1.2 L-.06 -1.02 L.18 -.84 L.2 -.72 L-.02 -.42 L.08 -.34 L.06 -.29 L-.16 -.3 L-.12 -.46 L-.02 -.7 L-.32 -.84 Z");
const HELMET = path("M.12 -1.6 C.1 -1.78 .28 -1.86 .4 -1.8 C.5 -1.75 .53 -1.66 .5 -1.56 L.42 -1.47 L.2 -1.46 Z");

export function drawRider(ctx, { x, y, size, spin = 0, tilt = 0, body, ink, seated = true }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  // Wheelies and slopes both pivot where the rear tyre meets the road.
  ctx.translate(REAR, 0);
  ctx.rotate(tilt);
  ctx.translate(-REAR, 0);
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = "round";
  for (const at of [REAR, FRONT]) {
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    ctx.arc(at, -AXLE, AXLE - 0.05, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 0.028;
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const angle = spin + (i / 5) * TAU;
      ctx.moveTo(at, -AXLE);
      ctx.lineTo(at + Math.cos(angle) * 0.25, -AXLE + Math.sin(angle) * 0.25);
    }
    ctx.stroke();
  }
  ctx.lineWidth = 0.07;
  ctx.beginPath();
  ctx.moveTo(FRONT, -AXLE);
  ctx.lineTo(0.56, -0.86);
  ctx.moveTo(REAR, -AXLE);
  ctx.lineTo(-0.2, -0.36);
  ctx.stroke();
  ctx.lineWidth = 0.09;
  ctx.beginPath();
  ctx.moveTo(-0.1, -0.24);
  ctx.lineTo(-0.72, -0.5);
  ctx.stroke();
  ctx.fillStyle = body || ink;
  ctx.fill(BODY);
  if (seated) {
    ctx.fillStyle = ink;
    ctx.fill(RIDER);
    ctx.fill(HELMET);
  }
  ctx.restore();
}
