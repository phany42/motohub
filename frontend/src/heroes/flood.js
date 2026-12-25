import { flushSync } from "react-dom";

let current = null;

// Repaints the site as a flood of the new colour spreading out from the swatch that was pressed.
// Browsers without view transitions, and visitors who prefer less motion, get the plain change.
export function flood(event, change) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || calm) {
    change();
    return;
  }
  const box = event.currentTarget.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const root = document.documentElement;
  root.style.setProperty("--flood-x", `${x}px`);
  root.style.setProperty("--flood-y", `${y}px`);
  root.style.setProperty("--flood-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
  root.dataset.flood = "";
  const run = document.startViewTransition(() => flushSync(change));
  current = run;
  // A second press skips the first flood, which rejects its promises. That is expected.
  run.ready.catch(() => {});
  run.finished.catch(() => {}).then(() => {
    if (current === run) delete root.dataset.flood;
  });
}
