import { useEffect, useRef, useState } from "react";
import { play } from "../lib/sounds";
import { Button } from "../ui";
import { PageHero } from "./PageHero";
import { makeStartline } from "./startline";

const WORDS = { idle: "Try the start", red: "Wait for lights out", go: "Go", away: "Start again" };

// Red lights on, a wait nobody can guess, lights out. MotoGP holds them for two to five seconds.
export function StartGame({ lines, lead }) {
  const [stage, setStage] = useState("idle");
  const [result, setResult] = useState(null);
  const [best, setBest] = useState(null);
  const timer = useRef(0);
  const outAt = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const press = () => {
    if (stage === "red") {
      clearTimeout(timer.current);
      play("fail");
      setResult("early");
      setStage("idle");
    } else if (stage === "go") {
      const time = (performance.now() - outAt.current) / 1000;
      play("rev");
      setResult(time);
      setBest((now) => (now === null ? time : Math.min(now, time)));
      setStage("away");
    } else {
      play("start");
      setResult(null);
      setStage("red");
      timer.current = setTimeout(() => {
        setStage("go");
        // Count from the frame that shows the lights off.
        requestAnimationFrame((now) => { outAt.current = now; });
        outAt.current = performance.now();
      }, 2000 + Math.random() * 3000);
    }
  };
  return (
    <PageHero lines={lines} lead={lead} make={makeStartline} data={{ stage }}>
      <div className="row">
        {/* Pressing down counts, not letting go. Keyboards arrive as a click with no pointer. */}
        <Button kind="main" onPointerDown={(event) => event.button === 0 && press()} onClick={(event) => event.detail === 0 && press()}>{WORDS[stage]}</Button>
        <p className="page-hero-note" role="status">
          {typeof result === "number" ? <><b className="page-hero-result figures">{result.toFixed(3)} s</b>{best < result && ` Your best is ${best.toFixed(3)} s`}</> : result === "early" ? "Jump start. The lights were still on." : stage === "idle" ? "How fast do you react when the lights go out?" : "\u00a0"}
        </p>
      </div>
    </PageHero>
  );
}
