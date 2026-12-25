import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import { bikes, brands, getBike, getBikes } from "../data/bikes";
import { costOf } from "../lib/cost";
import { inr, num, priceRange } from "../lib/format";
import { COMPARE_LIMIT, setState, toggleCompare, useStore } from "../lib/store";
import { makeDrag, PLAY, quarterMile, RIDER_KG } from "../heroes/drag";
import { PageHero } from "../heroes/PageHero";
import { play } from "../lib/sounds";
import { BikePhoto, PageHead } from "../shell/bikes";
import { Button, Empty, Field } from "../ui";

const show = (suffix) => (value) => `${num(value)}${suffix}`;
// "up" means more is better, "down" means less is better. Rows without a side have no winner.
const ROWS = [
  ["Price from", (b) => b.priceLow, inr, "down"],
  ["On-road, about", (b, c) => c.onRoad, inr, "down"],
  ["Loan per month", (b, c) => c.monthly, inr, "down"],
  ["Energy per km", (b, c) => c.perKm, (v) => `₹${v.toFixed(2)}`, "down"],
  ["Engine", (b) => b.cc, show(" cc")],
  ["Power", (b) => b.hp, show(" hp"), "up"],
  ["Torque", (b) => b.nm, show(" Nm"), "up"],
  ["Weight", (b) => b.weight, show(" kg"), "down"],
  ["Power per tonne", (b) => b.hp && b.weight && Math.round((b.hp / b.weight) * 1000), show(" hp"), "up"],
  ["Mileage", (b) => b.kmpl, show(" km/l"), "up"],
  ["Full tank or charge", (b) => b.fullTankKm, show(" km"), "up"],
  ["Top speed", (b) => b.topSpeed, show(" km/h"), "up"],
  ["Seat height", (b) => b.seat, show(" mm")],
  ["Ground clearance", (b) => b.clearance, show(" mm"), "up"],
  ["Gearbox", (b) => b.gearbox, String],
  ["Brakes", (b) => b.brakes, String],
  ["Front suspension", (b) => b.frontSuspension, String],
];

function AddBike({ taken }) {
  return (
    <Field label="Add a bike" value="" onChange={(event) => event.target.value && toggleCompare(event.target.value)}>
      <option value="">Choose one</option>
      {brands.map((brand) => <optgroup key={brand.slug} label={brand.name}>{bikes.filter((bike) => bike.brand === brand.slug && !taken.includes(bike.slug)).map((bike) => <option key={bike.slug} value={bike.slug}>{bike.name}</option>)}</optgroup>)}
    </Field>
  );
}

function Race({ list, children }) {
  const [go, setGo] = useState(0);
  const racers = list.filter((bike) => bike.hp && bike.weight);
  const slugs = racers.map((bike) => bike.slug).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lanes = useMemo(() => racers.map((bike) => ({ bike, race: quarterMile(bike), color: bike.colors[0]?.hex[0] })), [slugs]);
  useEffect(() => { setGo(0); }, [slugs]);
  const data = useMemo(() => ({ lanes, go }), [lanes, go]);
  const order = [...lanes].sort((a, b) => a.race.seconds - b.race.seconds);
  return (
    <PageHero lines={["Compare"]} lead="Up to three bikes side by side. The best figure in each row is marked, where more or less is clearly better." make={makeDrag} data={data} size="race" style={{ "--lanes": lanes.length }}>
      <div className="row race-row">{children}{lanes.length > 0 && <Button kind="main" onClick={() => { play("rev"); setGo(go + 1); }}>{go ? "Race again" : "Race them"}</Button>}</div>
      {lanes.length > 0 && <p className="page-hero-note">A quarter mile, estimated from claimed power and weight with a {RIDER_KG} kg rider. Shown {PLAY} times faster than life.</p>}
      <p className="hidden-text" role="status">{go > 0 && order.map(({ bike, race }) => `${bike.name}, ${race.seconds.toFixed(1)} seconds`).join(". ")}</p>
    </PageHero>
  );
}

export default function Compare() {
  const [params, setParams] = useSearchParams();
  const slugs = useStore((state) => state.compare);
  const settings = useStore((state) => state.cost);

  // A shared link carries its bikes. After that the address follows the list.
  useEffect(() => {
    const shared = (params.get("bikes") || "").split(",").filter(getBike);
    if (shared.length) setState({ compare: shared });
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { setParams(slugs.length ? { bikes: slugs.join(",") } : {}, { replace: true }); }, [slugs, setParams]);

  const list = getBikes(slugs);
  const costs = list.map((bike) => costOf(bike, settings));
  return (
    <>
      {list.length ? (
        <Race list={list}>{list.length < COMPARE_LIMIT && <div className="compare-add"><AddBike taken={slugs} /></div>}</Race>
      ) : (
        <PageHead title="Compare">Up to three bikes side by side. The best figure in each row is marked, where more or less is clearly better.</PageHead>
      )}
      <div className="wrap page-end">
        {!list.length ? (
          <Empty title="Nothing to compare yet" action={<div className="compare-add"><AddBike taken={slugs} /></div>}>Choose a bike here, or tap the scales on any bike card.</Empty>
        ) : (
          <div className="compare-scroll" tabIndex={0} role="region" aria-label="Comparison table">
            <table className="compare" style={{ "--n": list.length }}>
              <thead><tr><td />{list.map((bike) => (
                <th key={bike.slug} scope="col">
                  <Button kind="quiet" icon={X} label={`Remove ${bike.name}`} onClick={() => toggleCompare(bike.slug)} />
                  <Link to={bike.path}><BikePhoto bike={bike} /><span className="muted small">{bike.brandName}</span><h2>{bike.name}</h2></Link>
                  <span className="small muted figures">{priceRange(bike)}</span>
                </th>
              ))}</tr></thead>
              <tbody>{ROWS.map(([name, read, format, side]) => {
                const values = list.map((bike, index) => read(bike, costs[index]) ?? null);
                const numbers = values.filter((value) => value !== null);
                const top = side && numbers.length > 1 && new Set(numbers).size > 1 ? Math[side === "up" ? "max" : "min"](...numbers) : null;
                if (!numbers.length) return null;
                return <tr key={name}><th scope="row">{name}</th>{values.map((value, index) => <td key={list[index].slug} data-best={top !== null && value === top ? "" : undefined}>{value === null || value === false ? <span className="muted">Not published</span> : <>{format(value)}{top !== null && value === top && <span className="hidden-text"> (best)</span>}</>}</td>)}</tr>;
              })}</tbody>
            </table>
          </div>
        )}
        {list.length > 0 && <p className="small muted">On-road, loan and energy figures use the settings on each bike’s cost section, and are estimates.</p>}
      </div>
    </>
  );
}
