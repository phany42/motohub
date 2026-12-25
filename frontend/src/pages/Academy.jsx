import { useEffect, useState } from "react";
import { drills, guides } from "../data/academy";
import { setState, useStore } from "../lib/store";
import { makeDrill } from "../heroes/drill";
import { PageHero } from "../heroes/PageHero";
import { useToast } from "../shell/toast";
import { Button } from "../ui";

const clock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

function Timer({ drill }) {
  const toast = useToast();
  const [end, setEnd] = useState(null);
  const [left, setLeft] = useState(drill.minutes * 60);
  useEffect(() => {
    if (!end) return undefined;
    // Count to a fixed end time, so a sleeping tab does not run slow.
    const tick = () => {
      const seconds = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) {
        setEnd(null);
        setLeft(drill.minutes * 60);
        setState((state) => ({ drills: { ...state.drills, [drill.id]: (state.drills[drill.id] || 0) + 1 } }));
        toast(`${drill.name} done`);
      }
    };
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [end, drill, toast]);
  return (
    <div className="row">
      <span className="timer figures" role="timer">{clock(left)}</span>
      <Button kind={end ? "plain" : "main"} onClick={() => { setEnd(end ? null : Date.now() + left * 1000); }}>{end ? "Pause" : left < drill.minutes * 60 ? "Carry on" : `Start ${drill.minutes} minutes`}</Button>
      {!end && left < drill.minutes * 60 && <Button kind="quiet" onClick={() => setLeft(drill.minutes * 60)}>Reset</Button>}
    </div>
  );
}

export default function Academy() {
  const done = useStore((state) => state.drills);
  const [open, setOpen] = useState(drills[0].id);
  const drill = drills.find((entry) => entry.id === open);
  return (
    <>
      <PageHero lines={["Riding", "academy"]} lead="Six drills to practise with a timer, and short guides to read before you ride." size="low" make={makeDrill} data={open}>
        <div className="row"><Button onClick={() => setOpen(drills[(drills.indexOf(drill) + 1) % drills.length].id)}>Next drill</Button><p className="page-hero-note" role="status"><b>{drill.name}</b><br />Seen from above, not to scale.</p></div>
      </PageHero>
      <section className="wrap academy">
        <ul className="ride-list">{drills.map((entry) => <li key={entry.id}><button type="button" aria-current={entry.id === open || undefined} onClick={() => setOpen(entry.id)}><strong>{entry.name}</strong><span className="muted small figures">{entry.level}, {entry.minutes} minutes{done[entry.id] ? `, done ${done[entry.id]} ${done[entry.id] === 1 ? "time" : "times"}` : ""}</span></button></li>)}</ul>
        <article className="stack drill"><h2>{drill.name}</h2><p className="lead">{drill.why}</p><ol className="steps">{drill.steps.map((step) => <li key={step}>{step}</li>)}</ol><Timer key={drill.id} drill={drill} /></article>
      </section>
      <section className="section wrap"><div className="section-head"><h2>Short guides</h2></div>
        <div className="guides">{guides.map((guide) => <details key={guide.id}><summary><h3>{guide.name}</h3></summary><ul>{guide.points.map((point) => <li key={point}>{point}</li>)}</ul></details>)}</div>
        <p className="small muted">Practise in an empty, dry area, off public roads, in full gear. These pages do not replace a trained instructor.</p>
      </section>
    </>
  );
}
