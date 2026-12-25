import { Link } from "react-router-dom";
import { Bookmark, Scale, X } from "lucide-react";
import { getBikes, statuses } from "../data/bikes";
import { studioUrl } from "../lib/cutout";
import { priceRange, shortInr } from "../lib/format";
import { COMPARE_LIMIT, setState, toggleCompare, toggleSaved, useStore } from "../lib/store";
import { Button, Plate } from "../ui";
import { Gear } from "./Gear";
import { play } from "../lib/sounds";
import { useToast } from "./toast";

export function BikePhoto({ bike, width = 480, eager = false }) {
  const { image } = bike;
  const src = image && (image.kind === "studio" ? studioUrl(image.src, width) : image.src);
  return <Plate src={src} alt={bike.fullName} width={width} eager={eager} soft={image?.kind === "studio"} note={image ? "Photo did not load" : "No photo yet"} />;
}

export function PhotoCredit({ bike }) {
  const { image } = bike;
  if (!image?.page) return null;
  return <p className="small muted">Photo by <a href={image.page} target="_blank" rel="noreferrer">{image.credit}</a>, {image.licence}</p>;
}

export function useBikeActions(bike) {
  const toast = useToast();
  const saved = useStore((state) => state.saved.includes(bike.slug));
  const compared = useStore((state) => state.compare.includes(bike.slug));
  return {
    saved, compared,
    save: () => (toggleSaved(bike.slug) ? toast(`Saved ${bike.name}`, { link: ["/saved", "See saved"] }) : toast(`Removed ${bike.name}`, { kind: "tap" })),
    compare: () => {
      const result = toggleCompare(bike.slug);
      play(result === "added" ? "on" : "off");
      if (result === "full") toast(`You can compare ${COMPARE_LIMIT} bikes at a time`, { kind: "fail", link: ["/compare", "Change them"] });
    },
  };
}

export function headline(bike) {
  if (bike.electric) return [[bike.rangeKm, "km range"], [bike.batteryKwh, "kWh"], [bike.topSpeed, "km/h"]];
  return [[bike.cc, "cc"], [bike.hp, "hp"], [bike.kmpl, "km/l"]];
}

export function BikeCard({ bike, eager }) {
  const { saved, compared, save, compare } = useBikeActions(bike);
  return (
    <article className="card">
      <Link to={bike.path} className="card-link">
        <BikePhoto bike={bike} eager={eager} />
        <span className="card-brand">{bike.brandName}</span>
        <h3>{bike.name}</h3>
        <span className="card-price">{bike.status === "on-sale" ? `From ${shortInr(bike.priceLow)}` : statuses[bike.status]}</span>
        <span className="card-specs figures">
          {headline(bike).filter(([value]) => value).map(([value, unit]) => <span key={unit}><b>{value}</b> {unit}</span>)}
        </span>
      </Link>
      <div className="card-tools">
        <Button kind="quiet" icon={Bookmark} label={`Save ${bike.name}`} aria-pressed={saved} onClick={save} />
        <Button kind="quiet" icon={Scale} label={`Compare ${bike.name}`} aria-pressed={compared} onClick={compare} />
      </div>
    </article>
  );
}

export const BikeGrid = ({ bikes, eager = 0, row }) => <ul className="bikes cascade" data-row={row || undefined}>{bikes.map((bike, index) => <li key={bike.slug}><BikeCard bike={bike} eager={index < eager} /></li>)}</ul>;

export function CompareDock({ hidden }) {
  const slugs = useStore((state) => state.compare);
  if (hidden || !slugs.length) return null;
  return (
    <aside className="dock" data-field="ink" aria-label="Bikes to compare">
      <ul>
        {getBikes(slugs).map((bike) => (
          <li key={bike.slug}><span title={priceRange(bike)}>{bike.name}</span><button type="button" aria-label={`Remove ${bike.name}`} onClick={() => toggleCompare(bike.slug)}><X aria-hidden="true" /></button></li>
        ))}
      </ul>
      {slugs.length > 1 ? <Button to="/compare" kind="main">Compare {slugs.length}</Button> : <span className="small muted">Add one more</span>}
      <Button kind="quiet" onClick={() => setState({ compare: [] })}>Clear</Button>
    </aside>
  );
}

// The bike on its gears again, behind each page title. Scrolling the page turns them.
function Gears() {
  return (
    <div className="page-gears" aria-hidden="true">
      <Gear teeth={32} className="big" />
      <Gear teeth={13} className="small" drivenBy={32} at={2.45} />
      <span className="rider motorcycle" />
    </div>
  );
}

export function PageHead({ title, children, aside }) {
  return (
    <div className="page-top" data-field="paint">
      <Gears />
      <div className="page-head wrap">
        <div className="stack"><h1>{title}</h1>{children && <p className="lead">{children}</p>}{aside && <div>{aside}</div>}</div>
      </div>
    </div>
  );
}
