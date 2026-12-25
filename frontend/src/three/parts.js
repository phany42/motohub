import { ExtrudeGeometry, MeshStandardMaterial, Path, PMREMGenerator, Shape } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const MODULE = 0.16; // Gears only mesh when they share a tooth size.
export const pitchRadius = (teeth) => (teeth * MODULE) / 2;

export function gearGeometry(teeth, { depth = 0.34, spokes = 6 } = {}) {
  const pitch = pitchRadius(teeth);
  const outer = pitch + MODULE * 0.92;
  const root = pitch - MODULE * 1.12;
  const step = (Math.PI * 2) / teeth;
  const shape = new Shape();
  const point = (radius, angle) => [Math.cos(angle) * radius, Math.sin(angle) * radius];
  // Tooth 0 is centred on angle 0; widths narrow from root to tip like a real tooth.
  for (let i = 0; i < teeth; i += 1) {
    const centre = i * step;
    const corners = [[root, -0.31], [pitch, -0.235], [outer, -0.12], [outer, 0.12], [pitch, 0.235], [root, 0.31]];
    corners.forEach(([radius, share], index) => shape[i + index === 0 ? "moveTo" : "lineTo"](...point(radius, centre + share * step)));
  }
  shape.closePath();

  const hub = Math.max(pitch * 0.2, 0.16);
  const bore = new Path();
  bore.absarc(0, 0, hub * 0.55, 0, Math.PI * 2, true);
  shape.holes.push(bore);
  const inner = hub * 1.55;
  const rim = root * 0.82;
  if (rim - inner > 0.18) {
    const gap = 0.13;
    for (let i = 0; i < spokes; i += 1) {
      const from = (i / spokes) * Math.PI * 2;
      const to = ((i + 1) / spokes) * Math.PI * 2;
      const hole = new Path();
      hole.absarc(0, 0, rim, from + (gap * 0.5) / rim, to - (gap * 0.5) / rim, false);
      hole.absarc(0, 0, inner, to - (gap * 0.75) / inner, from + (gap * 0.75) / inner, true);
      hole.closePath();
      shape.holes.push(hole);
    }
  }
  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 20 });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

// The angle that puts a gear's teeth in the gaps of the gear that drives it.
export function meshedAngle(driverAngle, driverTeeth, teeth, direction) {
  return direction + Math.PI - Math.PI / teeth + (direction - driverAngle) * (driverTeeth / teeth);
}

export const metal = (color, roughness = 0.32) => new MeshStandardMaterial({ color, metalness: 0.92, roughness });

export function studioLight(renderer) {
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const { texture } = generator.fromScene(room, 0.04);
  room.dispose?.();
  generator.dispose();
  return texture;
}

export function disposeScene(scene) {
  scene.traverse((node) => {
    if (!node.geometry?.userData.shared) node.geometry?.dispose();
    [node.material].flat().forEach((material) => material?.dispose());
  });
  scene.environment?.dispose();
}
