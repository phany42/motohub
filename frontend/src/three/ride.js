import { Color, Group, Mesh, Vector3 } from "three";
import { makeBike } from "./bike";
import { gearGeometry, meshedAngle, metal, pitchRadius, MODULE } from "./parts";
import { mix } from "../lib/paint";
import { calmMotion, createStage } from "./stage";

// The bike riding on its gears. The loader shows it whole; the home page also takes it
// apart as the visitor scrolls.
const BIG = 32;
const SMALL = 13;
const MESH_AT = -0.5;
// The scene stands in a field of its own paint, so the gears take whichever steel shows up.
const DARK_STEEL = "#39455c";
const PALE_STEEL = "#cdd6e4";
const steelFor = (paint) => (mix(paint).on === "#ffffff" ? PALE_STEEL : DARK_STEEL);

function buildRide() {
  const world = new Group();
  const radius = pitchRadius(BIG);
  const steel = metal(DARK_STEEL, 0.34);
  const big = new Mesh(gearGeometry(BIG, { depth: 0.42, spokes: 7 }), steel);
  const small = new Mesh(gearGeometry(SMALL, { depth: 0.36, spokes: 5 }), steel);
  const reach = radius + pitchRadius(SMALL);
  big.position.y = -radius - MODULE * 0.7;
  small.position.set(Math.cos(MESH_AT) * reach, big.position.y + Math.sin(MESH_AT) * reach, 0);
  const bike = makeBike();
  bike.group.scale.setScalar(1.7);
  world.add(big, small, bike.group);
  let angle = 0;
  let time = 0;

  return {
    world, bike, steel, gears: [big, small],
    step(delta, speed = 1) {
      time += delta;
      angle += delta * speed * 0.62;
      big.rotation.z = angle;
      small.rotation.z = meshedAngle(angle, BIG, SMALL, MESH_AT);
      bike.roll((delta * speed * 0.62 * (radius + MODULE)) / 1.7);
      // Tyres tremble over the teeth, and the bike leans as if holding a line.
      bike.group.position.y = Math.abs(Math.sin(angle * BIG * 0.5)) * 0.014 * speed;
      bike.group.rotation.z = Math.sin(time * 1.6) * 0.014 * speed;
      bike.group.rotation.x = Math.sin(time * 1.05) * 0.035 * speed;
    },
  };
}

export function mountLoader(canvas, paint) {
  const ride = buildRide();
  ride.bike.paint.color.set(paint);
  ride.steel.color.set(steelFor(paint));
  let time = 0;
  const stage = createStage(canvas, {
    still: calmMotion(),
    onSize(camera) {
      camera.position.set(0.3, 1.2, 9.4);
      camera.lookAt(0.3, -0.4, 0);
    },
    onFrame(delta) {
      time += delta;
      ride.step(delta, 1.7);
      ride.world.rotation.y = -0.5 + Math.sin(time * 0.6) * 0.2;
    },
  });
  stage.scene.add(ride.world);
  stage.run();
  return stage.dispose;
}

const smooth = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

// How the home page scroll is divided. Home.jsx places its words to match.
export const TOUR = { from: 0.29, to: 0.85 };

// Takes the bike apart, stops at each named part in turn, then puts it back together.
// onStop(index) says which part is showing, or -1. onPoint(x, y) follows it on screen.
export function mountHero(canvas, track, { paint, stops, onStop, onPoint, after }) {
  const still = calmMotion();
  const ride = buildRide();
  const wanted = new Color(paint);
  const steel = new Color(steelFor(paint));
  ride.bike.paint.color.copy(wanted);
  ride.steel.color.copy(steel);
  const point = new Vector3();
  const slide = new Vector3();
  const aim = new Vector3();
  let shown = 0;
  let spin = 0;
  let revs = 0;
  let stop = -1;
  let wide = true;
  let grab = null;

  const stage = createStage(canvas, {
    still,
    after,
    fov: 28,
    onSize(camera) {
      wide = !window.matchMedia("(max-width: 54rem), (max-aspect-ratio: 21/20)").matches; // As in app.css.
      camera.position.set(0, 1.5, wide ? 9.4 : 10.4);
      camera.lookAt(0, wide ? 0.45 : 0.2, 0);
    },
    onFrame(delta) {
      // One layout read per drawn frame, and only while the scene is on screen.
      const box = track.getBoundingClientRect();
      const length = box.height - window.innerHeight;
      const progress = !still && length > 0 ? Math.min(1, Math.max(0, -box.top / length)) : 0;
      const before = shown;
      shown += (progress - shown) * (1 - Math.exp(-delta * 9));
      const ease = still ? 1 : 1 - Math.exp(-delta * 7);
      const apart = smooth(0.08, TOUR.from + 0.02, shown) - smooth(TOUR.to, 0.97, shown);

      const at = Math.floor(((shown - TOUR.from) / (TOUR.to - TOUR.from)) * stops.length);
      const now = shown >= TOUR.from && at < stops.length ? at : -1;
      if (now !== stop) onStop((stop = now));

      if (!grab) spin *= Math.exp(-delta * 1.4);
      revs *= Math.exp(-delta * 1.3);
      // Scrolling itself drives the gears, forwards or backwards.
      const push = delta ? Math.max(-3, Math.min(3, ((shown - before) / delta) * 6)) : 0;
      // On wide screens the bike opens low, in front of the headline, then rises beside the numbers.
      const words = 1 - smooth(0.04, 0.24, shown);
      const { aspect } = stage.camera;
      if (wide) stage.camera.setViewOffset(aspect, 1, -0.2 * aspect, -0.1 * words, aspect, 1);
      else stage.camera.setViewOffset(aspect, 1, 0, 0.02, aspect, 1);
      ride.bike.pose(apart, stops[now], ease);
      ride.step(still ? 0 : delta, 1 - smooth(0.05, 0.22, shown) + smooth(0.93, 1, shown) + push + revs * 7);
      ride.bike.group.rotation.z += revs * 0.055;
      ride.world.rotation.y = -0.52 + spin + smooth(0.06, TOUR.to, shown) * 1.05;
      ride.world.scale.setScalar(1 - apart * (wide ? 0.25 : 0.42));
      ride.gears.forEach((gear) => (gear.position.z = -apart * 1.6));
      ride.bike.group.position.y += apart * 0.3;

      // Lean the view towards the part being shown.
      ride.world.position.set(0, 0, 0);
      ride.world.updateMatrixWorld(true);
      if (now >= 0) aim.set(0, 0.7, 0).sub(ride.bike.find(stops[now], point)).multiplyScalar(0.45).setZ(0.5);
      else aim.set(0, 0, 0);
      slide.lerp(aim, ease * 0.7);
      ride.world.position.copy(slide);
      if (now >= 0) {
        ride.world.updateMatrixWorld(true);
        ride.bike.find(stops[now], point).project(stage.camera);
        onPoint((point.x + 1) * 50, (1 - point.y) * 50);
      }
      const wash = still ? 1 : 1 - Math.exp(-delta * 9);
      ride.bike.paint.color.lerp(wanted, wash);
      ride.steel.color.lerp(steel, wash);
      stage.lights.warm.color.lerp(wanted, wash);
    },
  });
  stage.scene.add(ride.world);

  // Drag sideways to look around the bike. Vertical swipes still scroll the page.
  const down = (event) => {
    grab = { x: event.clientX, spin };
    canvas.setPointerCapture(event.pointerId);
  };
  const move = (event) => {
    if (grab) spin = grab.spin + (event.clientX - grab.x) * 0.008;
    if (grab && still) stage.redraw();
  };
  const up = () => (grab = null);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  stage.run();

  return {
    paint(color) {
      wanted.set(color);
      steel.set(steelFor(color));
      if (still) stage.redraw(2);
    },
    rev() {
      if (!still) revs = Math.min(1.4, revs + 1);
    },
    dispose: stage.dispose,
  };
}
