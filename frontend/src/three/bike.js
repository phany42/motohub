import {
  Box3, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group,
  LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// The site's own motorcycle, built from code so it costs no download. It is a generic
// roadster, not a model of any bike on sale. One unit is about a metre, it faces +x and
// both tyres rest on y = 0. Every part knows where to go when the bike comes apart.
const AXLE = 0.31;
const REAR = -0.7;
const FRONT = 0.74;
const quarter = Math.PI / 2;

// A smooth value through a row of numbers, so bodies have no steps between sections.
function through(values, at) {
  const i = Math.min(values.length - 2, Math.floor(at));
  const t = at - i;
  const [a, b, c, d] = [values[Math.max(0, i - 1)], values[i], values[i + 1], values[Math.min(values.length - 1, i + 2)]];
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

// Skins a smooth body over ovals placed along x: [x, y, halfHeight, halfWidth, squareness].
// A patch covers only part of it, from one angle to another and slightly proud: a stripe or a pad.
function loft(sections, around = 28, patch = null) {
  const last = sections.length - 1;
  const [start, end, first, final, proud] = patch || [0, last, 0, Math.PI * 2, 0];
  const steps = Math.round((end - start) * 8);
  const column = [0, 1, 2, 3, 4].map((key) => sections.map((section) => section[key]));
  const ring = patch ? around + 1 : around;
  const positions = [];
  const faces = [];
  for (let i = 0; i <= steps; i += 1) {
    const at = start + (i / steps) * (end - start);
    const [x, y, height, width, square] = column.map((values) => through(values, at));
    // A patch narrows to a point at both ends.
    const middle = (first + final) / 2;
    const taper = patch ? Math.sin((i / steps) * Math.PI) ** 0.45 : 1;
    for (let j = 0; j < ring; j += 1) {
      const angle = middle + (first + (j / around) * (final - first) - middle) * taper;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const power = 2 / square;
      positions.push(x, y + Math.sign(s) * Math.abs(s) ** power * (height + proud), Math.sign(c) * Math.abs(c) ** power * (width + proud));
      if (i < steps && (!patch || j < around)) {
        const a = i * ring + j;
        const b = i * ring + ((j + 1) % ring);
        faces.push(a, b, a + ring, b, b + ring, a + ring);
      }
    }
  }
  for (const end of patch ? [] : [0, steps]) {
    const centre = positions.length / 3;
    positions.push(sections[end ? last : 0][0], sections[end ? last : 0][1], 0);
    for (let j = 0; j < around; j += 1) {
      const a = end * around + j;
      const b = end * around + ((j + 1) % around);
      faces.push(...(end ? [a, b, centre] : [b, a, centre]));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

// A thin curved mudguard that follows a wheel: radius, arc, half width.
function guard(radius, from, to, halfWidth) {
  const [long, wide] = [36, 12];
  const positions = [];
  const faces = [];
  for (let i = 0; i <= long; i += 1) {
    const angle = from + (i / long) * (to - from);
    const narrow = 1 - 0.35 * Math.abs((i / long) * 2 - 1) ** 6;
    for (let j = 0; j <= wide; j += 1) {
      const side = (j / wide) * 2 - 1;
      const r = radius - 0.05 * Math.abs(side) ** 3;
      positions.push(Math.cos(angle) * r, Math.sin(angle) * r, side * halfWidth * narrow);
      if (i < long && j < wide) {
        const a = i * (wide + 1) + j;
        faces.push(a, a + wide + 1, a + 1, a + 1, a + wide + 1, a + wide + 2);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

// Joins every mesh that shares a material and moves together, so the whole bike takes a
// few dozen draw calls instead of several hundred.
function join(root) {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const byMaterial = new Map();
  const visit = (node) => {
    [...node.children].forEach((child) => {
      if (child.userData.turns) return join(child);
      visit(child);
      if (!child.isMesh) return undefined;
      const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
      Object.keys(geometry.attributes).forEach((name) => name !== "position" && name !== "normal" && geometry.deleteAttribute(name));
      geometry.applyMatrix4(toRoot.clone().multiply(child.matrixWorld));
      byMaterial.set(child.material, [...(byMaterial.get(child.material) || []), geometry]);
      child.geometry.dispose();
      child.removeFromParent();
      return undefined;
    });
  };
  visit(root);
  root.children.filter((child) => !child.userData.turns).forEach((child) => child.removeFromParent());
  byMaterial.forEach((list, material) => root.add(new Mesh(mergeGeometries(list), material)));
}

function plate(points, depth, holes = [], bevel = 0.008) {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  holes.forEach(([x, y, r]) => shape.holes.push(new Path().absarc(x, y, r, 0, Math.PI * 2, true)));
  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 12 });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function disc(radius, holes) {
  const shape = new Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  shape.holes.push(new Path().absarc(0, 0, radius * 0.62, 0, Math.PI * 2, true));
  for (let i = 0; i < holes; i += 1) {
    const angle = (i / holes) * Math.PI * 2;
    const at = radius * (i % 2 ? 0.74 : 0.88);
    shape.holes.push(new Path().absarc(Math.cos(angle) * at, Math.sin(angle) * at, radius * 0.032, 0, Math.PI * 2, true));
  }
  const geometry = new ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false, curveSegments: 36 });
  geometry.translate(0, 0, -0.004);
  return geometry;
}

function buildMould() {
  const bike = new Group();
  const parts = [];
  const steel = (color, roughness, metalness = 0.95) => new MeshStandardMaterial({ color, roughness, metalness });
  const paint = new MeshPhysicalMaterial({ color: "#fb923c", metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, side: DoubleSide });
  const trim = new MeshPhysicalMaterial({ color: "#f3f6fb", metalness: 0.1, roughness: 0.35, clearcoat: 1 });
  const rubber = steel("#14181f", 0.82, 0);
  const seat = steel("#8a4a2b", 0.55, 0);
  const frame = steel("#3a4558", 0.42, 0.75);
  const dark = steel("#262d39", 0.5, 0.7);
  const alloy = steel("#a3b1c4", 0.34);
  const chrome = steel("#e4ebf5", 0.14);
  const gold = steel("#d79a3e", 0.28);

  // A named part, and how far it travels when the bike is pulled apart.
  const part = (name, [x, y, z], twist = [0, 0, 0]) => {
    const group = new Group();
    group.name = name;
    bike.add(group);
    parts.push({ group, away: new Vector3(x, y, z), twist, home: new Vector3() });
    return group;
  };
  const add = (parent, geometry, material, [x, y, z = 0] = [0, 0], [rx = 0, ry = 0, rz = 0] = []) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    parent.add(mesh);
    return mesh;
  };
  const tube = (parent, points, radius, material, detail = 28) =>
    add(parent, new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), detail, radius, 10), material);
  const rod = (parent, from, to, radius, material, radiusEnd = radius) => {
    const [a, b] = [new Vector3(...from), new Vector3(...to)];
    const mesh = add(parent, new CylinderGeometry(radiusEnd, radius, a.distanceTo(b), 18), material);
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize());
    return mesh;
  };
  const bolt = (parent, x, y, z, size = 0.012) => add(parent, new CylinderGeometry(size, size, 0.014, 6), chrome, [x, y, z], [quarter]);
  const sides = [-1, 1];

  const wheel = (name, x, width, away) => {
    const holder = part(name, away);
    holder.position.set(x, AXLE, 0);
    const spin = new Group();
    spin.userData.turns = true;
    holder.add(spin);
    const tread = [[0.215, -width * 0.8], [0.262, -width], [0.291, -width * 0.72], [0.307, -width * 0.3], [0.31, 0], [0.307, width * 0.3], [0.291, width * 0.72], [0.262, width], [0.215, width * 0.8]];
    add(spin, new LatheGeometry(tread.map(([r, z]) => new Vector2(r, z)), 64), rubber, [0, 0], [quarter]);
    // Tread blocks catch the light and make the turning visible.
    for (let i = 0; i < 40; i += 1) {
      const angle = (i / 40) * Math.PI * 2;
      for (const side of [-1, 1]) {
        const block = add(spin, new BoxGeometry(0.007, 0.03, width * 0.62), rubber, [Math.cos(angle + side * 0.04) * 0.3035, Math.sin(angle + side * 0.04) * 0.3035, side * width * 0.42], [0, 0, angle + side * 0.04]);
        block.rotateY(-side * 0.42);
        block.rotateX(side * 0.35);
      }
    }
    const rim = [[0.197, -width * 0.72], [0.224, -width * 0.8], [0.224, -width * 0.66], [0.205, -width * 0.5], [0.205, width * 0.5], [0.224, width * 0.66], [0.224, width * 0.8], [0.197, width * 0.72], [0.197, -width * 0.72]];
    add(spin, new LatheGeometry(rim.map(([r, z]) => new Vector2(r, z)), 56), alloy, [0, 0], [quarter]);
    for (let i = 0; i < 5; i += 1) {
      const spoke = plate([[0.036, -0.019], [0.205, -0.03], [0.205, 0.03], [0.036, 0.019]], 0.02, [[0.15, 0, 0.012]], 0.005);
      add(spin, spoke, dark, [0, 0], [0, 0, (i / 5) * Math.PI * 2]);
    }
    add(spin, new CylinderGeometry(0.042, 0.042, width * 1.5, 24), alloy, [0, 0], [quarter]);
    add(spin, new CylinderGeometry(0.02, 0.02, width * 1.9, 20), chrome, [0, 0], [quarter]);
    // A thin painted line around each rim.
    for (const side of [-1, 1]) add(spin, new TorusGeometry(0.2175, 0.0026, 6, 64), paint, [0, 0, side * width * 0.8]);
    rod(spin, [0.197, 0, 0], [0.172, 0, width * 0.3], 0.0045, dark);
  };

  wheel("Rear wheel", REAR, 0.082, [-0.62, 0, 0]);
  wheel("Front wheel", FRONT, 0.06, [0.68, -0.02, 0]);

  const brakes = part("Brakes", [0.74, 0.1, 0.5]);
  add(brakes, disc(0.156, 24), chrome, [FRONT, AXLE, 0.072]);
  add(brakes, plate([[-0.03, -0.05], [0.03, -0.05], [0.036, 0.05], [-0.03, 0.05]], 0.045), gold, [FRONT - 0.13, AXLE + 0.07, 0.074], [0, 0, 0.5]);
  for (const y of [-0.026, 0.026]) add(brakes, new CylinderGeometry(0.015, 0.015, 0.03, 16), chrome, [FRONT - 0.13 - y * 0.45, AXLE + 0.07 + y, 0.108], [quarter]);

  const rearDrive = part("Chain", [-0.5, -0.16, 0.42]);
  const sprocket = (x, y, r, teeth) => {
    const outline = Array.from({ length: teeth * 2 }, (_, i) => {
      const angle = (i / (teeth * 2)) * Math.PI * 2;
      const at = i % 2 ? r * 0.93 : r * 1.05;
      return [Math.cos(angle) * at, Math.sin(angle) * at];
    });
    const holes = [[0, 0, r * 0.3], ...Array.from({ length: 5 }, (_, i) => [Math.cos(i * 1.2566) * r * 0.62, Math.sin(i * 1.2566) * r * 0.62, r * 0.15])];
    return add(rearDrive, plate(outline, 0.01, holes, 0), gold, [x, y, -0.1]);
  };
  sprocket(REAR, AXLE, 0.105, 34);
  sprocket(-0.13, 0.355, 0.042, 14);
  // Chain links laid along the loop around both sprockets.
  const loop = new CatmullRomCurve3(
    [[REAR, AXLE + 0.108], [-0.42, AXLE + 0.088], [-0.13, 0.4], [-0.086, 0.355], [-0.13, 0.312], [-0.42, AXLE - 0.098], [REAR, AXLE - 0.108], [REAR - 0.108, AXLE]].map(([x, y]) => new Vector3(x, y, -0.1)), true);
  const link = new CapsuleGeometry(0.008, 0.013, 3, 6);
  for (let i = 0; i < 74; i += 1) {
    const at = loop.getPointAt(i / 74);
    const along = loop.getTangentAt(i / 74);
    add(rearDrive, link, i % 2 ? chrome : dark, [at.x, at.y, at.z], [0, 0, Math.atan2(along.y, along.x) - quarter]);
  }

  const fork = part("Fork", [0.42, 0.24, 0]);
  const crown = [0.455, 0.93];
  for (const z of sides) {
    rod(fork, [FRONT, AXLE, z * 0.098], [FRONT - 0.115, AXLE + 0.25, z * 0.098], 0.027, dark, 0.03);
    rod(fork, [FRONT - 0.11, AXLE + 0.24, z * 0.098], [crown[0], crown[1], z * 0.098], 0.022, gold);
    bolt(fork, FRONT, AXLE, z * 0.13, 0.018);
  }
  for (const [x, y] of [[0.555, 0.71], [0.463, 0.912]]) add(fork, new BoxGeometry(0.065, 0.026, 0.25), alloy, [x, y], [0, 0, 0.43 + quarter - quarter]);
  const nose = add(fork, guard(0.352, 0.5, 2.62, 0.082), paint, [FRONT, AXLE]);
  nose.name = "Front mudguard";
  for (const z of sides) {
    rod(fork, [FRONT + Math.cos(0.72) * 0.31, AXLE + Math.sin(0.72) * 0.31, z * 0.077], [FRONT, AXLE + 0.012, z * 0.098], 0.0055, dark);
    rod(fork, [FRONT + Math.cos(2.3) * 0.31, AXLE + Math.sin(2.3) * 0.31, z * 0.077], [FRONT - 0.075, AXLE + 0.16, z * 0.098], 0.0055, dark);
    // Rubber gaiters where the fork slides.
    for (let i = 0; i < 6; i += 1) add(fork, new TorusGeometry(0.026, 0.006, 8, 20), rubber, [FRONT - 0.118 - i * 0.0065, AXLE + 0.257 + i * 0.0142, z * 0.098], [quarter, 0.43, 0]);
  }
  // Brake hose from the bar to the front caliper.
  tube(fork, [[0.45, 0.98, 0.16], [0.56, 0.9, 0.17], [0.57, 0.7, 0.135], [0.6, 0.52, 0.12], [FRONT - 0.14, AXLE + 0.12, 0.09]], 0.0048, rubber, 40);

  const bars = part("Handlebar", [0.28, 0.55, 0], [0, 0, 0.12]);
  tube(bars, [[0.36, 1.045, -0.37], [0.4, 1.06, -0.24], [0.445, 0.975, -0.08], [0.445, 0.975, 0.08], [0.4, 1.06, 0.24], [0.36, 1.045, 0.37]], 0.0125, chrome, 48);
  for (const z of sides) {
    rod(bars, [0.374, 1.052, z * 0.27], [0.352, 1.041, z * 0.39], 0.019, rubber);
    rod(bars, [0.42, 1.05, z * 0.25], [0.41, 1.034, z * 0.37], 0.006, alloy);
    rod(bars, [0.4, 1.06, z * 0.25], [0.36, 1.19, z * 0.31], 0.006, dark);
    add(bars, new CylinderGeometry(0.05, 0.05, 0.014, 28), dark, [0.355, 1.21, z * 0.325], [0, 0, quarter]);
    add(bars, new CylinderGeometry(0.044, 0.044, 0.003, 28), chrome, [0.346, 1.21, z * 0.325], [0, 0, quarter]);
  }
  add(bars, new CylinderGeometry(0.052, 0.046, 0.035, 32), dark, [0.475, 1.0], [0, 0, 0.6]);
  add(bars, new CylinderGeometry(0.044, 0.044, 0.004, 32), new MeshStandardMaterial({ color: "#0b2b33", emissive: "#22d3ee", emissiveIntensity: 0.55 }), [0.465, 1.016], [0, 0, 0.6]);

  const lamp = part("Headlight", [0.62, 0.34, 0]);
  add(lamp, new SphereGeometry(0.098, 32, 20, 0, Math.PI * 2, 0, quarter), dark, [0.575, 0.87], [0, 0, quarter]);
  add(lamp, new TorusGeometry(0.095, 0.01, 10, 40), chrome, [0.578, 0.87], [0, quarter]);
  add(lamp, new SphereGeometry(0.09, 32, 16, 0, Math.PI * 2, 0, 0.75), new MeshStandardMaterial({ color: "#fff6dc", emissive: "#ffe3a8", emissiveIntensity: 1.5, roughness: 0.2 }), [0.52, 0.87], [0, 0, -quarter]);
  add(lamp, new TorusGeometry(0.05, 0.004, 8, 36), chrome, [0.603, 0.87], [0, quarter]);
  for (const z of sides) rod(lamp, [0.56, 0.87, z * 0.098], [0.5, 0.86, z * 0.108], 0.009, dark);
  for (const z of sides) add(lamp, new CapsuleGeometry(0.014, 0.04, 4, 10), new MeshStandardMaterial({ color: "#ffa13d", emissive: "#ff8a1f", emissiveIntensity: 0.6 }), [0.53, 0.8, z * 0.14], [quarter]);

  const spine = part("Frame", [0, 0, 0]);
  add(spine, new CylinderGeometry(0.034, 0.034, 0.17, 20), frame, [0.468, 0.82], [0, 0, 0.43]);
  for (const z of sides) {
    tube(spine, [[0.46, 0.87, z * 0.03], [0.25, 0.79, z * 0.12], [-0.04, 0.72, z * 0.125], [-0.2, 0.62, z * 0.11], [-0.2, 0.37, z * 0.1]], 0.019, frame);
    tube(spine, [[0.485, 0.77, z * 0.03], [0.4, 0.55, z * 0.1], [0.33, 0.31, z * 0.11], [0.12, 0.215, z * 0.11], [-0.14, 0.24, z * 0.1], [-0.2, 0.37, z * 0.1]], 0.016, frame);
    tube(spine, [[-0.1, 0.7, z * 0.11], [-0.42, 0.75, z * 0.09], [-0.7, 0.83, z * 0.06]], 0.013, frame);
    tube(spine, [[-0.2, 0.46, z * 0.1], [-0.42, 0.66, z * 0.09], [-0.6, 0.79, z * 0.065]], 0.011, frame);
    rod(spine, [-0.16, 0.3, z * 0.12], [-0.17, 0.3, z * 0.2], 0.009, alloy);
    rod(spine, [-0.168, 0.3, z * 0.19], [-0.172, 0.3, z * 0.275], 0.015, rubber);
    add(spine, plate([[-0.2, 0.27], [-0.13, 0.28], [-0.14, 0.4], [-0.2, 0.39]], 0.008, [[-0.165, 0.36, 0.012]], 0.003), alloy, [0, 0, z * 0.118]);
    // Gear lever on one side, brake pedal on the other.
    rod(spine, [-0.15, 0.292, z * 0.16], [0.0, 0.262, z * 0.175], 0.006, chrome);
    rod(spine, [0.0, 0.262, z * 0.16], [0.0, 0.262, z * 0.215], 0.009, rubber);
  }

  // Airbox and side panels fill the triangle behind the engine, as on a real roadster.
  const box = part("Side panels", [-0.22, 0.14, 0.5]);
  add(box, loft([[-0.33, 0.655, 0.02, 0.05, 3], [-0.27, 0.64, 0.055, 0.075, 3.4], [-0.16, 0.615, 0.085, 0.084, 3.6], [-0.06, 0.61, 0.08, 0.08, 3.4], [-0.02, 0.61, 0.05, 0.06, 3]], 28), dark);
  for (const z of sides) {
    add(box, plate([[-0.34, 0.69], [-0.13, 0.67], [-0.075, 0.6], [-0.12, 0.53], [-0.2, 0.545]], 0.01, [], 0.012), paint, [0, 0, z * 0.1]);
    add(box, plate([[-0.255, 0.645], [-0.15, 0.632], [-0.13, 0.606], [-0.21, 0.612]], 0.004, [], 0.003), trim, [0, 0, z * 0.119]);
  }
  // Throttle body between the airbox and the cylinder.
  rod(box, [-0.03, 0.6, 0], [0.06, 0.585, 0], 0.034, rubber, 0.028);
  rod(box, [0.0, 0.596, 0], [0.035, 0.59, 0], 0.041, alloy);

  const swing = part("Swingarm and shock", [-0.3, -0.34, 0]);
  for (const z of sides) tube(swing, [[-0.2, 0.37, z * 0.085], [-0.42, 0.35, z * 0.115], [REAR, AXLE, z * 0.125]], 0.024, alloy);
  add(swing, new BoxGeometry(0.06, 0.05, 0.2), alloy, [-0.34, 0.36]);
  rod(swing, [-0.36, 0.38, 0], [-0.19, 0.63, 0], 0.013, chrome);
  const spring = Array.from({ length: 90 }, (_, i) => {
    const t = i / 89;
    const angle = t * Math.PI * 2 * 7;
    return [-0.345 + t * 0.14 + Math.cos(angle) * 0.036 * 0.83, 0.402 + t * 0.206 - Math.cos(angle) * 0.036 * 0.56, Math.sin(angle) * 0.036];
  });
  tube(swing, spring, 0.0068, gold, 260);

  const engine = part("Engine", [0.06, -0.2, 0.62]);
  add(engine, loft([[-0.19, 0.36, 0.05, 0.07, 3], [-0.14, 0.355, 0.1, 0.105, 3.4], [0.02, 0.34, 0.115, 0.12, 3.6], [0.16, 0.335, 0.1, 0.105, 3.2], [0.215, 0.33, 0.05, 0.07, 2.6]]), dark);
  for (const [x, r] of [[0.085, 0.09], [-0.085, 0.07]]) {
    add(engine, new CylinderGeometry(r, r * 1.08, 0.04, 40), alloy, [x, 0.34, 0.132], [quarter]);
    add(engine, new CylinderGeometry(r * 0.66, r * 0.7, 0.012, 40), dark, [x, 0.34, 0.157], [quarter]);
    for (let i = 0; i < 6; i += 1) bolt(engine, x + Math.cos(i * 1.047) * r * 0.87, 0.34 + Math.sin(i * 1.047) * r * 0.87, 0.156, 0.007);
  }
  // Oil line, sump fins and drain bolt.
  tube(engine, [[0.14, 0.4, 0.125], [0.2, 0.44, 0.13], [0.2, 0.55, 0.1], [0.165, 0.62, 0.09]], 0.006, chrome, 24);
  for (let i = 0; i < 6; i += 1) add(engine, new BoxGeometry(0.2, 0.006, 0.15), dark, [0.01, 0.222 - i * 0.0001, -0.05 + i * 0.02], [quarter]);
  const barrel = new Group();
  barrel.position.set(0.12, 0.43, 0);
  barrel.rotation.z = -0.26;
  engine.add(barrel);
  add(barrel, new CylinderGeometry(0.062, 0.062, 0.18, 28), dark, [0, 0.09]);
  for (let i = 0; i < 8; i += 1) add(barrel, plate([[-0.088, -0.092], [0.088, -0.092], [0.088, 0.092], [-0.088, 0.092]], 0.005, [], 0.004), alloy, [0, 0.022 + i * 0.0205], [quarter]);

  const head = part("Cylinder head", [0.16, 0.12, 0.62]);
  const top = new Group();
  top.position.set(0.12, 0.43, 0);
  top.rotation.z = -0.26;
  head.add(top);
  add(top, plate([[-0.09, 0], [0.09, 0], [0.09, 0.05], [0.055, 0.092], [-0.055, 0.092], [-0.09, 0.05]], 0.17, [], 0.012), alloy, [0, 0.19]);
  add(top, new CylinderGeometry(0.02, 0.02, 0.195, 20), chrome, [-0.03, 0.262], [quarter]);
  add(top, new CylinderGeometry(0.02, 0.02, 0.195, 20), chrome, [0.03, 0.262], [quarter]);

  // Spark plug and its lead.
  add(top, new CylinderGeometry(0.011, 0.011, 0.04, 12), trim, [0.0, 0.255, 0.1], [quarter]);
  tube(top, [[0, 0.255, 0.12], [-0.03, 0.29, 0.13], [-0.09, 0.3, 0.09]], 0.005, rubber, 20);
  for (const x of [-0.07, 0.07]) for (const z of [-0.06, 0.06]) add(top, new CylinderGeometry(0.008, 0.008, 0.012, 6), chrome, [x * 0.72, 0.297, z]);

  const pipes = part("Exhaust", [0.12, -0.5, 0.4]);
  tube(pipes, [[0.235, 0.585, 0.03], [0.32, 0.55, 0.05], [0.36, 0.41, 0.075], [0.3, 0.235, 0.1], [0.1, 0.17, 0.125], [-0.18, 0.18, 0.145], [-0.34, 0.235, 0.162]], 0.0225, chrome, 60);
  rod(pipes, [-0.31, 0.225, 0.16], [-0.75, 0.43, 0.185], 0.042, alloy, 0.054);
  rod(pipes, [-0.745, 0.428, 0.185], [-0.785, 0.447, 0.187], 0.054, dark, 0.04);
  rod(pipes, [-0.33, 0.234, 0.161], [-0.35, 0.243, 0.162], 0.05, chrome);
  // Heat shield and a flange at the cylinder head.
  tube(pipes, [[0.325, 0.29, 0.118], [0.2, 0.205, 0.137], [0.04, 0.186, 0.152]], 0.012, dark, 24);
  rod(pipes, [0.225, 0.588, 0.028], [0.245, 0.582, 0.031], 0.034, dark);

  const cooler = part("Radiator", [0.4, -0.34, 0.3]);
  add(cooler, new BoxGeometry(0.03, 0.2, 0.22), dark, [0.405, 0.545], [0, 0, 0.25]);
  for (let i = 0; i < 11; i += 1) add(cooler, new BoxGeometry(0.036, 0.004, 0.2), alloy, [0.427 - i * 0.0043, 0.46 + i * 0.0172], [0, 0, 0.25]);

  const tank = part("Fuel tank", [0.02, 0.42, 0]);
  const shell = [
    [-0.125, 0.79, 0.012, 0.045, 2.3], [-0.09, 0.8, 0.045, 0.082, 2.3], [-0.01, 0.822, 0.078, 0.108, 2.35], [0.1, 0.848, 0.106, 0.136, 2.4],
    [0.21, 0.863, 0.116, 0.153, 2.45], [0.31, 0.868, 0.104, 0.146, 2.45], [0.385, 0.866, 0.074, 0.112, 2.4], [0.428, 0.86, 0.032, 0.062, 2.3], [0.44, 0.858, 0.008, 0.02, 2.2],
  ];
  add(tank, loft(shell, 48), paint);
  // Stripe and knee pads are cut from the tank's own surface, so they never sink into it.
  for (const flip of [0, 1]) {
    const across = (angle) => (flip ? Math.PI - angle : angle);
    const [a, b] = flip ? [across(0.62), across(0.34)] : [0.34, 0.62];
    add(tank, loft(shell, 14, [1.2, 7, a, b, 0.0022]), trim);
    const [c, d] = flip ? [across(0.02), across(-0.62)] : [-0.62, 0.02];
    add(tank, loft(shell, 14, [1.2, 3.6, c, d, 0.006]), rubber);
  }
  add(tank, new CylinderGeometry(0.036, 0.038, 0.014, 28), chrome, [0.19, 0.987], [0, 0, 0.03]);

  const saddle = part("Seat", [-0.16, 0.42, 0]);
  add(saddle, loft([[-0.62, 0.888, 0.024, 0.07, 2.8], [-0.5, 0.872, 0.036, 0.105, 2.9], [-0.36, 0.836, 0.04, 0.125, 3], [-0.24, 0.818, 0.038, 0.118, 3], [-0.12, 0.822, 0.034, 0.08, 2.8]], 32), seat);
  // Stitched ribs across the seat.
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    add(saddle, new TorusGeometry(0.092 + 0.012 * Math.sin(t * Math.PI), 0.0035, 6, 20, 1.5), seat, [-0.5 + t * 0.26, 0.818 - t * 0.043 - 0.012 * Math.sin(t * Math.PI), 0], [0, quarter, 0]).rotateZ(0.82);
  }

  const tail = part("Tail", [-0.52, 0.3, 0]);
  add(tail, loft([[-0.8, 0.872, 0.014, 0.035, 2.6], [-0.7, 0.848, 0.036, 0.07, 2.6], [-0.54, 0.808, 0.046, 0.095, 2.6], [-0.34, 0.765, 0.04, 0.1, 2.6], [-0.2, 0.75, 0.024, 0.08, 2.6]], 32), paint);
  add(tail, new BoxGeometry(0.014, 0.022, 0.09), new MeshStandardMaterial({ color: "#ff3b30", emissive: "#ff2415", emissiveIntensity: 1.6 }), [-0.803, 0.868], [0, 0, 0.2]);
  rod(tail, [-0.7, 0.82, 0], [-0.87, 0.64, 0], 0.01, dark);
  for (const z of sides) {
    rod(tail, [-0.76, 0.76, 0], [-0.77, 0.765, z * 0.11], 0.005, dark);
    add(tail, new CapsuleGeometry(0.012, 0.035, 4, 10), new MeshStandardMaterial({ color: "#ffa13d", emissive: "#ff8a1f", emissiveIntensity: 0.6 }), [-0.77, 0.765, z * 0.13], [quarter]);
  }
  add(tail, new BoxGeometry(0.008, 0.1, 0.15), alloy, [-0.878, 0.615], [0, 0, -0.55]);

  parts.forEach((entry) => {
    entry.home.copy(entry.group.position);
    join(entry.group);
    entry.group.traverse((node) => { if (node.isMesh) node.geometry.userData.shared = true; });
    entry.centre = new Box3().setFromObject(entry.group).getCenter(new Vector3()).sub(entry.home);
  });
  return { bike, parts, paint };
}

let mould;

// Shaping the metal is the slow part, so it happens once. The loader and the home page each
// get their own bike from the same geometry.
export function makeBike() {
  mould ||= buildMould();
  const bike = mould.bike.clone(true);
  const paint = mould.paint.clone();
  // Each part gets its own copy of the materials, so one can stay lit while the rest dim.
  const parts = mould.parts.map(({ away, twist, home, centre }, index) => {
    const group = bike.children[index];
    const own = new Map();
    group.traverse((node) => {
      if (!node.isMesh) return;
      if (!own.has(node.material)) {
        const copy = node.material.clone();
        own.set(node.material, { copy, full: node.material === mould.paint ? paint.color : node.material.color.clone(), glow: copy.emissiveIntensity, coat: copy.clearcoat || 0 });
      }
      node.material = own.get(node.material).copy;
    });
    return { group, away, twist, home, centre, lit: 1, lift: 0, skins: [...own.values()] };
  });
  const wheels = ["Rear wheel", "Front wheel"].map((name) => bike.getObjectByName(name).children.find((child) => child.userData.turns));
  const byName = new Map(parts.map((entry) => [entry.group.name, entry]));
  const scratch = new Color();

  return {
    group: bike,
    paint,
    // 0 is a complete bike, 1 is fully apart. Later parts leave a little later. A named
    // part comes forward and stays lit while the others go dark.
    pose(amount, chosen, ease) {
      parts.forEach((entry, index) => {
        const { group, away, twist, home, centre, skins } = entry;
        const delay = (index / parts.length) * 0.35;
        const t = Math.min(1, Math.max(0, (amount - delay) / 0.65));
        const out = t * t * (3 - 2 * t);
        const mine = group.name === chosen;
        entry.lit += ((!chosen || mine ? 1 : 0.2) - entry.lit) * ease;
        entry.lift += ((mine ? 1 : 0) - entry.lift) * ease;
        const size = 1 + entry.lift * 0.22;
        group.scale.setScalar(size);
        group.position.copy(home).addScaledVector(away, out).addScaledVector(centre, 1 - size);
        group.rotation.set(twist[0] * out, twist[1] * out, twist[2] * out);
        skins.forEach(({ copy, full, glow, coat }) => {
          copy.color.copy(scratch.copy(full).multiplyScalar(entry.lit));
          copy.emissiveIntensity = glow * entry.lit;
          if (coat) copy.clearcoat = coat * entry.lit;
        });
      });
    },
    // Where a part's middle is right now, in world space.
    find(name, target) {
      const entry = byName.get(name);
      return entry.group.localToWorld(target.copy(entry.centre));
    },
    roll(distance) {
      wheels.forEach((wheel) => { wheel.rotation.z -= distance / AXLE; });
    },
  };
}
