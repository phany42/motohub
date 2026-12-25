import { useState } from "react";
import { num } from "../lib/format";
import { play } from "../lib/sounds";
import { Button } from "../ui";
import { makeDial } from "./dial";
import { Scene } from "./scene";
import "./heroes.css";

export function RevDial({ bike }) {
  const [held, setHeld] = useState(false);
  if (!bike.hpRpm) return null;
  const hold = () => {
    if (!held) play("rev");
    setHeld(true);
  };
  const drop = () => setHeld(false);
  const keys = (event) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (event.type === "keyup") drop();
    else if (!event.repeat) hold();
  };
  return (
    <div className="bay-dial">
      <Scene make={makeDial} data={{ bike, held }} />
      <p className="figures">{bike.hp} hp at {num(bike.hpRpm)} rpm{bike.nm && bike.nmRpm ? `, ${bike.nm} Nm at ${num(bike.nmRpm)} rpm` : ""}</p>
      <Button onPointerDown={hold} onPointerUp={drop} onPointerLeave={drop} onPointerCancel={drop} onContextMenu={(event) => event.preventDefault()} onKeyDown={keys} onKeyUp={keys} onBlur={drop}>Hold to rev</Button>
    </div>
  );
}
