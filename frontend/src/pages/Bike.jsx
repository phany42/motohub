import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bookmark, Scale, Warehouse } from "lucide-react";
import { useTitle } from "../App";
import { getBike, similarBikes, statuses } from "../data/bikes";
import { num, priceRange } from "../lib/format";
import { usePaint } from "../lib/paint";
import { markViewed, setState, useStore } from "../lib/store";
import { BikeGrid, BikePhoto, headline, PhotoCredit, useBikeActions } from "../shell/bikes";
import { Costs } from "../shell/Costs";
import { useToast } from "../shell/toast";
import { flood } from "../heroes/flood";
import { RevDial } from "../heroes/RevDial";
import { Button, Empty } from "../ui";

const unit = (value, suffix) => (value === undefined || value === null ? null : `${typeof value === "number" ? num(value) : value}${suffix}`);
const yes = (value) => (value === undefined || value === null ? null : value === true ? "Yes" : value === false ? "No" : value);

export const SPECS = [
  ["Engine", [
    ["Displacement", (b) => unit(b.cc, " cc")], ["Cylinders", (b) => b.cylinders], ["Cooling", (b) => b.cooling],
    ["Power", (b) => b.hp && `${b.hp} hp${b.hpRpm ? ` at ${num(b.hpRpm)} rpm` : ""}`], ["Torque", (b) => b.nm && `${b.nm} Nm${b.nmRpm ? ` at ${num(b.nmRpm)} rpm` : ""}`],
    ["Gearbox", (b) => b.gearbox], ["Clutch", (b) => b.clutch], ["Final drive", (b) => b.drive],
  ]],
  ["Range and speed", [
    ["Mileage", (b) => b.kmpl && `${b.kmpl} km/l${b.kmplSource ? (b.kmplSource === "owners" ? ", reported by owners" : ", ARAI test") : ""}`],
    ["Fuel tank", (b) => unit(b.tank, " litres")], ["Battery", (b) => unit(b.batteryKwh, " kWh")], ["Range", (b) => b.fullTankKm && `${num(b.fullTankKm)} km${b.electric ? " claimed" : " on a full tank"}`], ["Top speed", (b) => unit(b.topSpeed, " km/h")],
  ]],
  ["Size", [["Weight", (b) => unit(b.weight, " kg")], ["Seat height", (b) => unit(b.seat, " mm")], ["Ground clearance", (b) => unit(b.clearance, " mm")], ["Wheelbase", (b) => unit(b.wheelbase, " mm")]]],
  ["Chassis and safety", [
    ["Brakes", (b) => b.brakes], ["Front brake", (b) => b.frontBrake], ["Rear brake", (b) => b.rearBrake], ["Front suspension", (b) => b.frontSuspension], ["Rear suspension", (b) => b.rearSuspension],
    ["Front tyre", (b) => b.frontTyre], ["Rear tyre", (b) => b.rearTyre], ["Tubeless tyres", (b) => yes(b.tubeless)], ["Riding modes", (b) => yes(b.modes)], ["Traction control", (b) => yes(b.traction)],
  ]],
];

function Paints({ bike, value, onChange }) {
  if (!bike.colors.length) return null;
  const color = bike.colors[value];
  return (
    <div className="paint-pick">
      <p>{color.name}</p>
      <div className="paints" role="group" aria-label="Colours on sale">
        {bike.colors.map((entry, index) => <button key={entry.name} type="button" aria-pressed={index === value} aria-label={entry.name} title={entry.name} style={{ "--swatch": entry.hex[0], "--swatch-2": entry.hex[1] || entry.hex[0] }} onClick={(event) => flood(event, () => onChange(index))} />)}
      </div>
    </div>
  );
}

function BikePage({ bike }) {
  const toast = useToast();
  const [paint, setPaint] = useState(0);
  const { saved, compared, save, compare } = useBikeActions(bike);
  const owned = useStore((state) => state.garage.some((entry) => entry.slug === bike.slug));
  useTitle(bike.fullName);
  useEffect(() => { markViewed(bike.slug); }, [bike.slug]);
  const color = bike.colors[paint]?.hex;
  usePaint(color?.[0]);
  const park = () => {
    setState((state) => ({ garage: [...state.garage, { id: crypto.randomUUID(), slug: bike.slug }] }));
    toast(`${bike.name} is in your garage`, { link: ["/garage", "Open garage"] });
  };
  const figures = [...headline(bike), [bike.weight, "kg"], [bike.seat, "mm seat"], !bike.electric && [bike.fullTankKm, "km per tank"]].filter((entry) => entry && entry[0]);

  return (
    <>
      <section className="bay">
          <div className="bay-photo">
            <BikePhoto key={bike.slug} bike={bike} width={1000} eager />
            <PhotoCredit bike={bike} />
            <dl className="figures key-figures">{figures.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{num(value)}</dd></div>)}</dl>
          </div>
          <div className="stack bay-words" data-field="paint" data-two={color?.[1] ? "" : undefined} style={color?.[1] && { "--paint-2": color[1] }}>
            <RevDial bike={bike} />
            <Link to={`/brands/${bike.brand}`} className="link">{bike.brandName}</Link>
            <h1>{bike.name}</h1>
            <div>
              <p className="price figures">{priceRange(bike)}</p>
              <p className="muted small">{bike.status === "on-sale" ? `${bike.segmentName}, ex-showroom` : `${statuses[bike.status]}. ${bike.status === "expected" ? "Expected price" : "Last known price"}`}</p>
            </div>
            <Paints bike={bike} value={paint} onChange={setPaint} />
            <div className="row">
              <Button kind="main" icon={Scale} aria-pressed={compared} onClick={compare}>{compared ? "In compare" : "Compare"}</Button>
              <Button icon={Bookmark} aria-pressed={saved} onClick={save}>{saved ? "Saved" : "Save"}</Button>
              {owned ? <Button to="/garage" icon={Warehouse}>In your garage</Button> : <Button icon={Warehouse} onClick={park}>I own this</Button>}
            </div>
          </div>
      </section>
      <section className="section wrap"><div className="section-head"><h2>What it costs to own</h2></div><Costs key={bike.slug} bike={bike} /></section>
      <section className="section wrap">
        <div className="section-head"><h2>Specifications</h2></div>
        <div className="specs">
          {SPECS.map(([group, rows]) => {
            const filled = rows.map(([name, read]) => [name, read(bike)]).filter(([, value]) => value);
            return filled.length > 0 && <div key={group}><h3>{group}</h3><dl className="lines">{filled.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></div>;
          })}
        </div>
      </section>
      <section className="section wrap"><div className="section-head"><h2>Close rivals</h2></div><BikeGrid row bikes={similarBikes(bike)} /></section>
    </>
  );
}

export default function Bike() {
  const bike = getBike(useParams().bikeSlug);
  useTitle(bike ? bike.fullName : "Bike not found");
  if (!bike) return <Empty title="We do not list that bike" action={<Button to="/browse" kind="main">See all bikes</Button>}>It may have been renamed, or it is in the world library.</Empty>;
  return <BikePage key={bike.slug} bike={bike} />;
}
