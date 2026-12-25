import { WebGLRenderer, Scene, PerspectiveCamera, SRGBColorSpace, NeutralToneMapping, DirectionalLight, PointLight, AmbientLight } from "three";
import { studioLight, disposeScene } from "./parts";

export const calmMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Shared set-up for both 3D scenes: draws only while on screen and in a visible tab,
// and hands everything back when the page moves on. Three.js needs a frame loop, so
// this is the one place that animates with JavaScript.
export function createStage(canvas, { fov = 32, onFrame, onSize, still = false, after }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1, 0.1, 100);
  scene.environment = studioLight(renderer);
  scene.environmentIntensity = 0.55;

  const key = new DirectionalLight("#fff6ea", 2.6);
  key.position.set(3, 6, 6);
  const cool = new PointLight("#dcecff", 30, 40);
  cool.position.set(-6, 2.5, 3);
  const warm = new PointLight("#ffffff", 34, 40);
  warm.position.set(6, -1.5, 3.5);
  scene.add(key, cool, warm, new AmbientLight("#8fa7c8", 0.4));

  let frame = 0;
  let gone = false;
  let last = 0;
  let visible = true;
  let held = Boolean(after); // Draws once, then waits, so two scenes never run at the same time.
  after?.then(() => { held = false; start(); });
  const draw = (now) => {
    const delta = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    onFrame(delta, now / 1000);
    renderer.render(scene, camera);
  };
  const loop = (now) => {
    frame = 0;
    draw(now);
    start();
  };
  function start() {
    if (!frame && visible && !held && !gone && !still && !document.hidden) frame = requestAnimationFrame(loop);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  const sizes = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    onSize?.(camera, width, height);
    camera.updateProjectionMatrix();
    draw(performance.now());
  });
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else stop();
  });
  const onTab = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onTab);

  return {
    scene, camera, lights: { key, cool, warm },
    run() {
      sizes.observe(canvas);
      sight.observe(canvas);
      start();
    },
    // A new colour reaches the parts one draw after it is set, so a still scene can ask for two.
    redraw(times = 1) {
      for (let i = 0; i < times; i += 1) draw(performance.now());
    },
    dispose() {
      gone = true;
      stop();
      sizes.disconnect();
      sight.disconnect();
      document.removeEventListener("visibilitychange", onTab);
      disposeScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
