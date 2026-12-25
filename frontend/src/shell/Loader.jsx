import { useEffect, useRef, useState } from "react";
import { getState } from "../lib/store";
import { Gears } from "../ui";

// Shows the flat gears straight away, then swaps in the 3D ones if the wait goes on. Most
// pages open sooner than that, and then nothing extra is downloaded.
// Browsers without WebGL simply keep the flat version.
export function Loader({ children = "Starting engine", patience = 600 }) {
  const canvas = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let dispose;
    let gone = false;
    const timer = setTimeout(() => {
      import("../three/ride")
        .then(({ mountLoader }) => {
          if (gone) return;
          dispose = mountLoader(canvas.current, getState().paint);
          setReady(true);
        })
        .catch(() => {});
    }, patience);
    return () => {
      gone = true;
      clearTimeout(timer);
      dispose?.();
    };
  }, [patience]);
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

let endIntro;
export const introOver = new Promise((resolve) => { endIntro = resolve; });

// The engine-start moment, once per visit, for people who arrive at the front door. Someone who
// follows a link to a bike goes straight to it. A tap or key press skips it.
export function Intro() {
  const [stage, setStage] = useState(() => {
    try {
      return sessionStorage.getItem(SEEN) || window.location.pathname !== "/" ? "gone" : "on";
    } catch {
      return "gone";
    }
  });
  useEffect(() => {
    if (stage !== "on") endIntro();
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
  return <div className="intro" data-field="paint" data-done={stage === "done" || undefined}><Loader patience={0} /></div>;
}
