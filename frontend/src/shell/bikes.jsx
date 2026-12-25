import { useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Scale, X } from "lucide-react";
import { getBikes, statuses } from "../data/bikes";
import { studioUrl, useCutout } from "../lib/cutout";
import { priceRange, shortInr } from "../lib/format";
import { COMPARE_LIMIT, setState, toggleCompare, toggleSaved, useStore } from "../lib/store";
import { Button } from "../ui";
import { useToast } from "./toast";

export function BikePhoto({ bike, width = 480, eager = false }) {
  const { image } = bike;
  const studio = image?.kind === "studio" ? studioUrl(image.src, width) : null;
  const cut = useCutout(studio);
  const [broken, setBroken] = useState(false);
  if (!image || cut.failed || broken) {
    return <div className="photo photo-none"><span>{bike.name}</span><small>{image ? "Photo did not load" : "No free photo yet"}</small></div>;
  }
  if (studio) {
    return <div className="photo" data-ready={cut.url ? "" : undefined}>{cut.url && <img src={cut.url} alt={bike.fullName} width={width} height={Math.round((width * 2) / 3)} />}</div>;
  }
  return (
    <div className="photo" data-ready="" data-kind={image.kind}>
      <img src={width < 500 ? image.src.replace("/960px-", "/500px-") : image.src} crossOrigin="anonymous" onError={() => setBroken(true)} alt={bike.fullName} loading={eager ? "eager" : "lazy"} decoding="async" width={width} height={Math.round((width * 2) / 3)} />
    </div>
  );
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
      if (result === "full") toast(`You can compare ${COMPARE_LIMIT} bikes at a time`, { kind: "fail", link: ["/compare", "Change them"] });
    },
  };
}

export function headline(bike) {
  if (bike.electric) return [[bike.rangeKm, "km range"], [bike.batteryKwh, "kWh"], [bike.topSpeed, "km/h"]];
  return [[bike.cc, "cc"], [bike.hp, "hp"], [bike.kmpl, "km/l"]];
}

export function BikeCard({ bike }) {
  const { saved, compared, save, compare } = useBikeActions(bike);
  const paint = bike.colors.find((color) => color.hex[0])?.hex[0];
  return (
    <article className="card" style={paint && { "--paint": paint }}>
      <Link to={bike.path} className="card-link">
        <BikePhoto bike={bike} />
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

export const BikeGrid = ({ bikes }) => <ul className="bikes">{bikes.map((bike) => <li key={bike.slug}><BikeCard bike={bike} /></li>)}</ul>;

export function CompareDock({ hidden }) {
  const slugs = useStore((state) => state.compare);
  if (hidden || !slugs.length) return null;
  return (
    <aside className="dock" aria-label="Bikes to compare">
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

export function PageHead({ title, children, aside }) {
  return (
    <div className="page-head wrap">
      <div className="stack"><h1>{title}</h1>{children && <p className="lead">{children}</p>}</div>
      {aside}
    </div>
  );
}
