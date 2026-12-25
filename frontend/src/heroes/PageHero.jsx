import { Scene } from "./scene";
import { Title } from "./Title";
import "./heroes.css";

export function PageHero({ lines, lead, make, data, onHit, size, style, children }) {
  return (
    <section className="page-hero" data-field="paint" data-size={size} style={style}>
      <Scene make={make} data={data} onHit={onHit} className="page-hero-scene" />
      <div className="wrap page-hero-words">
        <div className="stack"><Title lines={lines} /><p className="lead">{lead}</p>{children}</div>
      </div>
    </section>
  );
}
