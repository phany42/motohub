import { useEffect, useRef, useState } from "react";
import { getState } from "../lib/store";
import { Gears } from "../ui";

// Shows the flat gears straight away, then swaps in the 3D ones once they are ready.
// Browsers without WebGL simply keep the flat version.
export function Loader({ children = "Starting engine" }) {
  const canvas = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let dispose;
    let gone = false;
    import("../three/ride")
      .then(({ mountLoader }) => {
        if (gone) return;
        dispose = mountLoader(canvas.current, getState().paint);
        setReady(true);
      })
      .catch(() => {});
    return () => {
      gone = true;
      dispose?.();
    };
  }, []);
  return (
    <div className="loader" role="status">
      <div className="loader-stage" data-ready={ready || undefined}>
        <Gears />
        <canvas ref={canvas} aria-hidden="true" hidden={!ready} />
      </div>
      <p>{children}</p>
    </div>
  );
}

const SEEN = "motohub_intro";

// The engine-start moment, once per visit. A tap or key press skips it.
export function Intro() {
  const [stage, setStage] = useState(() => {
    try {
      return sessionStorage.getItem(SEEN) ? "gone" : "on";
    } catch {
      return "gone";
    }
  });
  useEffect(() => {
    if (stage === "gone") return undefined;
    if (stage === "done") {
      const timer = setTimeout(() => setStage("gone"), 420);
      return () => clearTimeout(timer);
    }
    try {
      sessionStorage.setItem(SEEN, "1");
    } catch {
      // Without storage the intro may play again on a reload.
    }
    const finish = () => setStage("done");
    const timer = setTimeout(finish, 2200);
    window.addEventListener("pointerdown", finish);
    window.addEventListener("keydown", finish);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", finish);
      window.removeEventListener("keydown", finish);
    };
  }, [stage]);
  if (stage === "gone") return null;
  return <div className="intro" data-field="paint" data-done={stage === "done" || undefined}><Loader /></div>;
}
