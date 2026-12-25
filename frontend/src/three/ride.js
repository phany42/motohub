import { Color, Group, Mesh } from "three";
import { makeBike } from "./bike";
import { gearGeometry, meshedAngle, metal, pitchRadius, MODULE } from "./parts";
import { calmMotion, createStage } from "./stage";

// The bike riding on its gears. The loader shows it whole; the home page also takes it
// apart as the visitor scrolls.
const BIG = 32;
const SMALL = 13;
const MESH_AT = -0.5;

function buildRide() {
  const world = new Group();
  const radius = pitchRadius(BIG);
  const big = new Mesh(gearGeometry(BIG, { depth: 0.42, spokes: 7 }), metal("#93a7c2", 0.3));
  const small = new Mesh(gearGeometry(SMALL, { depth: 0.36, spokes: 5 }), metal("#22b8d0", 0.3));
  const reach = radius + pitchRadius(SMALL);
  big.position.y = -radius - MODULE * 0.7;
  small.position.set(Math.cos(MESH_AT) * reach, big.position.y + Math.sin(MESH_AT) * reach, 0);
  const bike = makeBike();
  bike.group.scale.setScalar(1.7);
  world.add(big, small, bike.group);
  let angle = 0;
  let time = 0;

  return {
    world, bike, gears: [big, small],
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

export function mountLoader(canvas) {
  const ride = buildRide();
  let time = 0;
  const stage = createStage(canvas, {
    still: calmMotion(),
    onSize(camera) {
      camera.position.set(0.3, 1.2, 9.4);
      camera.lookAt(0.3, -0.55, 0);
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

export function mountHero(canvas, track) {
  const still = calmMotion();
  const ride = buildRide();
  const wanted = new Color("#fb923c");
  let shown = 0;
  let spin = 0;
  let wide = true;
  let grab = null;

  const stage = createStage(canvas, {
    still,
    fov: 28,
    onSize(camera) {
      wide = camera.aspect > 1.05;
      camera.position.set(0, 1.5, wide ? 10.6 : 15.5);
      camera.lookAt(0, wide ? 0.45 : 0.2, 0);
      // Leave the left half for the words on wide screens.
      if (wide) camera.setViewOffset(camera.aspect, 1, -0.23 * camera.aspect, 0, camera.aspect, 1);
      else camera.setViewOffset(camera.aspect, 1, 0, 0.17, camera.aspect, 1);
    },
    onFrame(delta) {
      // One layout read per drawn frame, and only while the scene is on screen.
      const box = track.getBoundingClientRect();
      const length = box.height - window.innerHeight;
      const progress = length > 0 ? Math.min(1, Math.max(0, -box.top / length)) : 0;
      shown += (progress - shown) * (still ? 1 : 1 - Math.exp(-delta * 9));
      const apart = smooth(0.12, 0.5, shown) - smooth(0.8, 0.98, shown);
      if (!grab) spin *= Math.exp(-delta * 1.4);
      ride.bike.explode(apart);
      ride.step(still ? 0 : delta, 1 - smooth(0.05, 0.22, shown) + smooth(0.93, 1, shown));
      ride.world.rotation.y = -0.52 + spin + smooth(0.08, 0.85, shown) * 1.05;
      ride.world.scale.setScalar(1 - apart * (wide ? 0.25 : 0.42));
      ride.gears.forEach((gear) => (gear.position.z = -apart * 1.6));
      ride.bike.group.position.y += apart * 0.3;
      ride.bike.paint.color.lerp(wanted, still ? 1 : 1 - Math.exp(-delta * 6));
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
  };
  const up = () => (grab = null);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  const redraw = () => stage.redraw();
  if (still) window.addEventListener("scroll", redraw, { passive: true });
  stage.run();

  return {
    paint(color) {
      wanted.set(color);
      if (still) stage.redraw();
    },
    dispose() {
      window.removeEventListener("scroll", redraw);
      stage.dispose();
    },
  };
}
