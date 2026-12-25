import {
  BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group,
  LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";

// The site's own motorcycle, built from code so it costs no download. It is a generic
// roadster, not a model of any bike on sale. One unit is about a metre, it faces +x and
// both tyres rest on y = 0. Every part knows where to go when the bike comes apart.
const AXLE = 0.31;
const REAR = -0.7;
const FRONT = 0.74;
const quarter = Math.PI / 2;

// Skins a smooth body over ovals placed along x: [x, y, halfHeight, halfWidth, squareness].
function loft(sections, around = 28) {
  const curve = (index) => new CatmullRomCurve3(sections.map((s) => new Vector3(s[index[0]], s[index[1]], s[index[2]])), false, "centripetal");
  const place = curve([0, 1, 2]);
  const steps = (sections.length - 1) * 7;
  const positions = [];
  const faces = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const at = place.getPoint(t);
    const span = Math.min(sections.length - 2, Math.floor(t * (sections.length - 1)));
    const local = t * (sections.length - 1) - span;
    const ease = local * local * (3 - 2 * local);
    const mix = (key) => sections[span][key] + (sections[span + 1][key] - sections[span][key]) * ease;
    const [height, width, square] = [mix(2), mix(3), mix(4)];
    for (let j = 0; j < around; j += 1) {
      const angle = (j / around) * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const power = 2 / square;
      positions.push(at.x, at.y + Math.sign(s) * Math.abs(s) ** power * height, Math.sign(c) * Math.abs(c) ** power * width);
      if (i < steps) {
        const a = i * around + j;
        const b = i * around + ((j + 1) % around);
        faces.push(a, b, a + around, b, b + around, a + around);
      }
    }
  }
  for (const end of [0, steps]) {
    const centre = positions.length / 3;
    const at = place.getPoint(end / steps);
    positions.push(at.x, at.y, 0);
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

export function makeBike(paintColor = "#fb923c") {
  const bike = new Group();
  const parts = [];
  const steel = (color, roughness, metalness = 0.95) => new MeshStandardMaterial({ color, roughness, metalness });
  const paint = new MeshPhysicalMaterial({ color: paintColor, metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
  const rubber = steel("#14181f", 0.82, 0);
  const seat = steel("#1c2028", 0.62, 0);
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
    holder.add(spin);
    const tread = [[0.215, -width * 0.8], [0.262, -width], [0.291, -width * 0.72], [0.307, -width * 0.3], [0.31, 0], [0.307, width * 0.3], [0.291, width * 0.72], [0.262, width], [0.215, width * 0.8]];
    add(spin, new LatheGeometry(tread.map(([r, z]) => new Vector2(r, z)), 64), rubber, [0, 0], [quarter]);
    // Tread grooves catch the light and make the turning visible.
    for (let i = 0; i < 28; i += 1) {
      const angle = (i / 28) * Math.PI * 2;
      const groove = add(spin, new BoxGeometry(0.006, 0.012, width * 1.05), dark, [Math.cos(angle) * 0.304, Math.sin(angle) * 0.304, (i % 2 ? 1 : -1) * width * 0.3], [0, 0, angle]);
      groove.rotateX(i % 2 ? 0.5 : -0.5);
    }
    const rim = [[0.197, -width * 0.72], [0.224, -width * 0.8], [0.224, -width * 0.66], [0.205, -width * 0.5], [0.205, width * 0.5], [0.224, width * 0.66], [0.224, width * 0.8], [0.197, width * 0.72], [0.197, -width * 0.72]];
    add(spin, new LatheGeometry(rim.map(([r, z]) => new Vector2(r, z)), 56), alloy, [0, 0], [quarter]);
    for (let i = 0; i < 5; i += 1) {
      const spoke = plate([[0.036, -0.019], [0.205, -0.03], [0.205, 0.03], [0.036, 0.019]], 0.02, [[0.15, 0, 0.012]], 0.005);
      add(spin, spoke, dark, [0, 0], [0, 0, (i / 5) * Math.PI * 2]);
    }
    add(spin, new CylinderGeometry(0.042, 0.042, width * 1.5, 24), alloy, [0, 0], [quarter]);
    return { holder, spin };
  };

  const rear = wheel("Rear wheel", REAR, 0.082, [-0.62, 0, 0]);
  const front = wheel("Front wheel", FRONT, 0.06, [0.68, -0.02, 0]);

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
  const guard = new TorusGeometry(0.335, 0.046, 8, 28, 1.55);
  add(fork, guard, paint, [FRONT, AXLE], [0, 0, 0.75]).scale.z = 1.45;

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
  for (const z of sides) add(lamp, new CapsuleGeometry(0.014, 0.04, 4, 10), new MeshStandardMaterial({ color: "#ffa13d", emissive: "#ff8a1f", emissiveIntensity: 0.6 }), [0.53, 0.8, z * 0.14], [quarter]);

  const spine = part("Frame", [0, 0, 0]);
  add(spine, new CylinderGeometry(0.034, 0.034, 0.17, 20), frame, [0.468, 0.82], [0, 0, 0.43]);
  for (const z of sides) {
    tube(spine, [[0.46, 0.87, z * 0.03], [0.25, 0.79, z * 0.12], [-0.04, 0.72, z * 0.125], [-0.2, 0.62, z * 0.11], [-0.2, 0.37, z * 0.1]], 0.019, frame);
    tube(spine, [[0.485, 0.77, z * 0.03], [0.4, 0.55, z * 0.1], [0.33, 0.31, z * 0.11], [0.12, 0.215, z * 0.11], [-0.14, 0.24, z * 0.1], [-0.2, 0.37, z * 0.1]], 0.016, frame);
    tube(spine, [[-0.1, 0.7, z * 0.11], [-0.42, 0.75, z * 0.09], [-0.7, 0.83, z * 0.06]], 0.013, frame);
    tube(spine, [[-0.2, 0.46, z * 0.1], [-0.42, 0.66, z * 0.09], [-0.6, 0.79, z * 0.065]], 0.011, frame);
    rod(spine, [-0.16, 0.3, z * 0.12], [-0.17, 0.3, z * 0.24], 0.012, alloy);
  }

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
  add(top, plate([[-0.09, 0], [0.09, 0], [0.09, 0.05], [0.055, 0.092], [-0.055, 0.092], [-0.09, 0.05]], 0.17, [], 0.012), dark, [0, 0.19]);
  add(top, new CylinderGeometry(0.02, 0.02, 0.195, 20), alloy, [-0.03, 0.262], [quarter]);
  add(top, new CylinderGeometry(0.02, 0.02, 0.195, 20), alloy, [0.03, 0.262], [quarter]);

  const pipes = part("Exhaust", [0.12, -0.5, 0.4]);
  tube(pipes, [[0.235, 0.585, 0.03], [0.32, 0.55, 0.05], [0.36, 0.41, 0.075], [0.3, 0.235, 0.1], [0.1, 0.17, 0.125], [-0.18, 0.18, 0.145], [-0.34, 0.235, 0.162]], 0.0225, chrome, 60);
  rod(pipes, [-0.31, 0.225, 0.16], [-0.75, 0.43, 0.185], 0.042, alloy, 0.054);
  rod(pipes, [-0.745, 0.428, 0.185], [-0.785, 0.447, 0.187], 0.054, dark, 0.04);
  rod(pipes, [-0.33, 0.234, 0.161], [-0.35, 0.243, 0.162], 0.05, chrome);

  const cooler = part("Radiator", [0.4, -0.34, 0.3]);
  add(cooler, new BoxGeometry(0.03, 0.2, 0.22), dark, [0.405, 0.545], [0, 0, 0.25]);
  for (let i = 0; i < 11; i += 1) add(cooler, new BoxGeometry(0.036, 0.004, 0.2), alloy, [0.427 - i * 0.0043, 0.46 + i * 0.0172], [0, 0, 0.25]);

  const tank = part("Fuel tank", [0.02, 0.42, 0]);
  add(tank, loft([
    [-0.115, 0.785, 0.028, 0.07, 2.6], [-0.05, 0.808, 0.072, 0.1, 2.5], [0.07, 0.845, 0.108, 0.128, 2.4], [0.2, 0.868, 0.118, 0.152, 2.4],
    [0.31, 0.872, 0.105, 0.148, 2.5], [0.39, 0.868, 0.07, 0.1, 2.5], [0.425, 0.862, 0.024, 0.05, 2.4],
  ], 40), paint);
  add(tank, new CylinderGeometry(0.036, 0.038, 0.014, 28), chrome, [0.19, 0.987], [0, 0, 0.03]);
  for (const z of sides) add(tank, plate([[-0.08, -0.02], [0.09, -0.012], [0.12, 0.018], [-0.06, 0.02]], 0.006), chrome, [0.18, 0.86, z * 0.153], [0, 0, 0]);

  const saddle = part("Seat", [-0.16, 0.42, 0]);
  add(saddle, loft([[-0.62, 0.888, 0.024, 0.07, 2.8], [-0.5, 0.872, 0.036, 0.105, 2.9], [-0.36, 0.836, 0.04, 0.125, 3], [-0.24, 0.818, 0.038, 0.118, 3], [-0.12, 0.822, 0.034, 0.08, 2.8]], 32), seat);

  const tail = part("Tail", [-0.52, 0.3, 0]);
  add(tail, loft([[-0.8, 0.872, 0.014, 0.035, 2.6], [-0.7, 0.848, 0.036, 0.07, 2.6], [-0.54, 0.808, 0.046, 0.095, 2.6], [-0.34, 0.765, 0.04, 0.1, 2.6], [-0.2, 0.75, 0.024, 0.08, 2.6]], 32), paint);
  add(tail, new BoxGeometry(0.014, 0.022, 0.09), new MeshStandardMaterial({ color: "#ff3b30", emissive: "#ff2415", emissiveIntensity: 1.6 }), [-0.803, 0.868], [0, 0, 0.2]);
  rod(tail, [-0.7, 0.82, 0], [-0.87, 0.64, 0], 0.01, dark);
  add(tail, new BoxGeometry(0.008, 0.1, 0.15), alloy, [-0.878, 0.615], [0, 0, -0.55]);

  parts.forEach((entry) => entry.home.copy(entry.group.position));

  return {
    group: bike,
    paint,
    // 0 is a complete bike, 1 is fully apart. Later parts leave a little later.
    explode(amount) {
      parts.forEach(({ group, away, twist, home }, index) => {
        const delay = (index / parts.length) * 0.35;
        const t = Math.min(1, Math.max(0, (amount - delay) / 0.65));
        const ease = t * t * (3 - 2 * t);
        group.position.copy(home).addScaledVector(away, ease);
        group.rotation.set(twist[0] * ease, twist[1] * ease, twist[2] * ease);
      });
    },
    roll(distance) {
      rear.spin.rotation.z -= distance / AXLE;
      front.spin.rotation.z -= distance / AXLE;
    },
  };
}
