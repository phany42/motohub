import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { bikes, getBike } from "../data/bikes";
import rides from "../data/rides.json";
import { fetchJson, useLive } from "../lib/api";
import { defaults } from "../lib/cost";
import { inr, monthName, num } from "../lib/format";
import { useStore } from "../lib/store";
import { PageHero } from "../heroes/PageHero";
import { makeRidge } from "../heroes/ridge";
import { Button, Field } from "../ui";

const RESERVE = 0.8; // Plan to refuel with a fifth of the tank left.
const WEATHER = [[0, "Clear"], [2, "Some cloud"], [3, "Overcast"], [48, "Fog"], [57, "Drizzle"], [67, "Rain"], [77, "Snow"], [82, "Showers"], [86, "Snow showers"], [99, "Thunderstorm"]];
const sky = (code) => WEATHER.find(([limit]) => code <= limit)?.[1] || "Unknown";

function MapLine({ ride, at }) {
  const view = useMemo(() => {
    const all = [...ride.line, ...ride.stops.map((stop) => [stop.lat, stop.lon])];
    const [south, north] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
    const [west, east] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
    const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
    const scale = Math.min(520 / ((east - west) * squeeze || 1), 330 / (north - south || 1));
    const [w, h] = [(east - west) * squeeze * scale, (north - south) * scale];
    return ([lat, lon]) => [(700 - w) / 2 + (lon - west) * squeeze * scale, (440 - h) / 2 + (north - lat) * scale];
  }, [ride]);
  const seen = new Set();
  const here = at !== null && view(ride.line[Math.min(at, ride.line.length - 1)]);
  return (
    <svg className="route-map" data-field="ink" viewBox="0 0 700 440" role="img" aria-label={`Route through ${ride.stops.map((stop) => stop.name).join(", ")}`}>
      <polyline className="route-under" points={ride.line.map((p) => view(p).join(",")).join(" ")} />
      <polyline key={ride.slug} className="route-line" pathLength="1" points={ride.line.map((p) => view(p).join(",")).join(" ")} />
      {ride.stops.map((stop) => {
        if (seen.has(stop.name)) return null;
        seen.add(stop.name);
        const [x, y] = view([stop.lat, stop.lon]);
        const right = x > 520;
        return <g key={stop.name}><circle cx={x} cy={y} r="6" /><text x={x + (right ? -12 : 12)} y={y + 5} textAnchor={right ? "end" : "start"}>{stop.name}</text></g>;
      })}
      {here && <circle className="route-here" cx={here[0]} cy={here[1]} r="8" />}
    </svg>
  );
}

function Heights({ ride, at, setAt }) {
  const { elevation, distanceKm } = ride;
  const [low, high] = [Math.min(...elevation), Math.max(...elevation)];
  const floor = Math.max(0, low - (high - low) * 0.12);
  const place = (height, i) => [(i / (elevation.length - 1)) * 700, 172 - ((height - floor) / (high - floor || 1)) * 150];
  const line = elevation.map((height, i) => place(height, i).map((n) => n.toFixed(1)).join(",")).join(" ");
  const move = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    setAt(Math.round(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * (elevation.length - 1)));
  };
  const spot = at === null ? null : place(elevation[at], at);
  const km = at === null ? 0 : Math.round((at / (elevation.length - 1)) * distanceKm);
  return (
    <figure className="heights">
      <figcaption><span>Height along the road</span><span className="figures">{at === null ? `Lowest ${num(low)} m, highest ${num(high)} m` : `${num(elevation[at])} m at ${km} km`}</span></figcaption>
      <svg viewBox="0 0 700 176" preserveAspectRatio="none" tabIndex={0} role="slider" aria-label="Position along the route" aria-valuemin={0} aria-valuemax={distanceKm} aria-valuenow={km} aria-valuetext={at === null ? "Start" : `${km} km, ${elevation[at]} metres`}
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={(event) => { const step = { ArrowRight: 4, ArrowLeft: -4 }[event.key]; if (step) { event.preventDefault(); setAt(Math.min(elevation.length - 1, Math.max(0, (at ?? 0) + step))); } }}>
        <polygon points={`0,176 ${line} 700,176`} /><polyline points={line} />
        {spot && <line x1={spot[0]} x2={spot[0]} y1="0" y2="176" />}
      </svg>
      <div className="axis small muted figures" aria-hidden="true"><span>0 km</span><span>{Math.round(distanceKm / 2)} km</span><span>{distanceKm} km</span></div>
    </figure>
  );
}

function Stops({ ride }) {
  const places = ride.stops;
  const weather = useLive(`weather:${ride.slug}`, ({ signal }) => fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${places.map((s) => s.lat)}&longitude=${places.map((s) => s.lon)}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`, { signal }).then((data) => [data].flat()), 15 * 60_000);
  return (
    <div>
      <h3>Stops and weather now</h3>
      <ol className="stops figures">
        {places.map((stop, index) => {
          const now = weather.data?.[index]?.current;
          return <li key={`${stop.name}${stop.km}`}><span>{stop.name}<small className="muted">{stop.km} km</small></span><span>{now ? <>{Math.round(now.temperature_2m)}°C<small className="muted">{sky(now.weather_code)}, wind {Math.round(now.wind_speed_10m)} km/h</small></> : <small className="muted">{weather.error ? "No weather" : "Checking"}</small>}</span></li>;
        })}
      </ol>
      {weather.error && <Button onClick={weather.retry}>Check the weather again</Button>}
    </div>
  );
}

function Fuel({ ride }) {
  const garage = useStore((state) => state.garage);
  const petrol = useStore((state) => state.cost.fuelPrice) || defaults.fuelPrice;
  const [slug, setSlug] = useState("");
  const usable = bikes.filter((bike) => bike.fullTankKm);
  const bike = getBike(slug) || garage.map((entry) => getBike(entry.slug)).find((entry) => entry?.fullTankKm) || getBike("himalayan-450");
  const leg = bike.fullTankKm * RESERVE;
  const stops = Math.max(0, Math.ceil(ride.distanceKm / leg) - 1);
  const litres = bike.electric ? null : ride.distanceKm / bike.kmpl;
  const word = bike.electric ? "charging" : "fuel";
  return (
    <div className="stack">
      <h3>Will your bike make it?</h3>
      <Field label="Bike" value={bike.slug} onChange={(event) => setSlug(event.target.value)}>{usable.map((entry) => <option key={entry.slug} value={entry.slug}>{entry.fullName}</option>)}</Field>
      <p>{stops === 0 ? `One full ${bike.electric ? "charge" : "tank"} covers it, with a fifth to spare.` : `Plan ${stops} ${word} ${stops === 1 ? "stop" : "stops"}, one at least every ${Math.floor(leg)} km.`}{litres && ` It will use about ${litres.toFixed(1)} litres, or ${inr(litres * petrol)}.`}</p>
      <p className="small muted">Worked out from {bike.electric ? "the claimed range" : "real-world mileage"}. Mountain roads and luggage use more.</p>
    </div>
  );
}

export default function Rides() {
  const [params, setParams] = useSearchParams();
  const [at, setAt] = useState(null);
  const ride = rides.find((entry) => entry.slug === params.get("ride")) || rides[0];
  const [from, to] = ride.season;
  const month = new Date().getMonth() + 1;
  const good = from <= to ? month >= from && month <= to : month >= from || month <= to;
  const points = [...new Map(ride.stops.map((stop) => [stop.name, stop])).values()].map((stop) => `${stop.lat},${stop.lon}`);
  const loop = ride.stops[0].name === ride.stops.at(-1).name;
  const link = `https://www.google.com/maps/dir/${[...points, ...(loop ? [points[0]] : [])].join("/")}`;
  return (
    <>
      <PageHero lines={["Rides"]} lead="Eight Indian routes measured on real roads, with the weather at each stop right now." make={makeRidge} data={{ ride, at }}>
        <div className="row"><Button onClick={() => { setAt(null); setParams({ ride: rides[(rides.indexOf(ride) + 1) % rides.length].slug }, { replace: true, preventScrollReset: true }); }}>Next ride</Button><p className="page-hero-note" role="status"><b>{ride.name}</b><br />Heights are stretched to show the climbs.</p></div>
      </PageHero>
      <div className="wrap page-end rides">
        <nav aria-label="Rides"><ul className="ride-list">{rides.map((entry) => <li key={entry.slug}><button type="button" aria-current={entry === ride || undefined} onClick={() => { setAt(null); setParams({ ride: entry.slug }, { replace: true, preventScrollReset: true }); }}><strong>{entry.name}</strong><span className="muted small figures">{entry.distanceKm} km, {entry.region}</span></button></li>)}</ul></nav>
        <article className="stack ride">
          <MapLine ride={ride} at={at} />
          <Heights ride={ride} at={at} setAt={setAt} />
          <div className="section-head"><div className="stack"><h2>{ride.name}</h2><p className="lead">{ride.summary}</p></div><Button href={link} kind="main">Open in Google Maps</Button></div>
          <dl className="key-figures figures"><div><dt>km</dt><dd>{ride.distanceKm}</dd></div><div><dt>hours without stops</dt><dd>{ride.routerHours}</dd></div><div><dt>level</dt><dd>{ride.level}</dd></div><div><dt>{good ? "in season now" : "not the season now"}</dt><dd>{monthName(from).slice(0, 3)} to {monthName(to).slice(0, 3)}</dd></div></dl>
          <div className="ride-more"><Stops ride={ride} /><Fuel key={ride.slug} ride={ride} /></div>
          <p className="small muted">Road data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>, heights and weather from <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>. Check closures and permits before you leave.</p>
        </article>
      </div>
    </>
  );
}
