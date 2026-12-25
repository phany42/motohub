const TAU = Math.PI * 2;

// A flat gear drawn with the same tooth shape as the 3D ones, so the two sizes really mesh.
// The large gear fills its box; a driven gear places itself against it.
function outline(teeth) {
  const pitch = teeth / 2;
  const spot = (radius, angle) => `${(Math.cos(angle) * radius).toFixed(2)} ${(Math.sin(angle) * radius).toFixed(2)}`;
  const points = [];
  for (let i = 0; i < teeth; i += 1) {
    for (const [radius, share] of [[pitch - 1.12, -0.31], [pitch, -0.235], [pitch + 0.92, -0.12], [pitch + 0.92, 0.12], [pitch, 0.235], [pitch - 1.12, 0.31]]) {
      points.push(spot(radius, ((i + share) / teeth) * TAU));
    }
  }
  const hole = (radius) => `M${radius} 0A${radius} ${radius} 0 1 0 ${-radius} 0A${radius} ${radius} 0 1 0 ${radius} 0Z`;
  let path = `M${points.join("L")}Z${hole((pitch * 0.13).toFixed(2))}`;
  const spokes = teeth > 20 ? 7 : 5;
  const [inner, rim] = [pitch * 0.34, (pitch - 1.12) * 0.8];
  for (let i = 0; i < spokes; i += 1) {
    const [a, b] = [(i / spokes) * TAU, ((i + 1) / spokes) * TAU];
    const [near, far] = [(pitch * 0.055) / inner, (pitch * 0.05) / rim];
    path += `M${spot(rim, a + far)}A${rim} ${rim} 0 0 1 ${spot(rim, b - far)}L${spot(inner, b - near)}A${inner} ${inner} 0 0 0 ${spot(inner, a + near)}Z`;
  }
  return path;
}
const shapes = new Map();

export function Gear({ teeth, className, drivenBy, at = 0 }) {
  if (!shapes.has(teeth)) shapes.set(teeth, outline(teeth));
  const reach = teeth / 2 + 1;
  const style = { "--from": "0rad" };
  if (drivenBy) {
    const whole = drivenBy + 2;
    const apart = (drivenBy + teeth) / 2;
    const size = (reach * 2) / whole;
    style.width = `${size * 100}%`;
    style.height = `${size * 100}%`;
    style.left = `${(0.5 + (Math.cos(at) * apart) / whole - size / 2) * 100}%`;
    style.top = `${(0.5 + (Math.sin(at) * apart) / whole - size / 2) * 100}%`;
    // Turn it so its teeth sit in the gaps of the gear that drives it.
    style["--from"] = `${(at + Math.PI - Math.PI / teeth + at * (drivenBy / teeth)) % TAU}rad`;
  }
  return <svg className={className} style={style} viewBox={`${-reach} ${-reach} ${reach * 2} ${reach * 2}`} fill="currentColor" fillRule="evenodd"><path d={shapes.get(teeth)} /></svg>;
}
