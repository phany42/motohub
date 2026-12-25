import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Gauge } from "lucide-react";
import { bikes, catalogueDate, getBikes, segments } from "../data/bikes";
import rides from "../data/rides.json";
import { api, useLive } from "../lib/api";
import { dateRange, num, timeAgo } from "../lib/format";
import { play } from "../lib/sounds";
import { getState, setState, useStore } from "../lib/store";
import { BikeGrid } from "../shell/bikes";
import { introOver } from "../shell/Loader";
import { flood } from "../heroes/flood";
import { makeHills } from "../heroes/hills";
import { Scene } from "../heroes/scene";
import { Title } from "../heroes/Title";
import "../heroes/heroes.css";
import { Button, Chips } from "../ui";

const onSale = bikes.filter((bike) => bike.status === "on-sale");
const best = (key, low) => onSale.filter((bike) => bike[key]).reduce((a, b) => ((low ? b[key] < a[key] : b[key] > a[key]) ? b : a));
const PAINTS = [["Sunrise orange", "#fb923c"], ["Signal cyan", "#16b4cd"], ["Racing red", "#c81e24"], ["Forest green", "#2f6b46"], ["Pearl white", "#e8ecf2"], ["Midnight", "#1b2438"]];

// Each stop on the way down lights one part of the bike and shows the record it holds.
const STOPS = (() => {
  const [power, tank, mileage, seat] = [best("hp"), best("fullTankKm"), best("kmpl"), best("seat", true)];
  return [
    ["Engine", `${num(power.hp)} hp`, "Most powerful engine", power],
    ["Fuel tank", `${num(tank.fullTankKm)} km`, "Longest ride on one tank", tank],
    ["Cylinder head", `${num(mileage.kmpl)} km/l`, "Best mileage", mileage],
    ["Seat", `${num(seat.seat)} mm`, "Lowest seat", seat],
  ];
})();

function Hero() {
  const track = useRef(null);
  const canvas = useRef(null);
  const scene = useRef(null);
  const marker = useRef(null);
  const started = useRef(false);
  const paint = useStore((state) => state.paint);
  const [flat, setFlat] = useState(false);
  const [stop, setStop] = useState(-1);
  const [revs, setRevs] = useState(0);

  useEffect(() => {
    let gone = false;
    import("../three/ride")
      .then(({ mountHero }) => {
        if (gone) return;
        scene.current = mountHero(canvas.current, track.current, {
          after: introOver,
          paint: getState().paint,
          stops: STOPS.map(([part]) => part),
          onStop: setStop,
          onPoint: (x, y) => { marker.current.style.translate = `${x}cqw ${y}cqh`; },
        });
      })
      .catch(() => !gone && setFlat(true));
    return () => {
      gone = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => { scene.current?.paint(paint); }, [paint]);

  const rev = () => {
    play(started.current ? "rev" : "start");
    started.current = true;
    scene.current?.rev();
    setRevs(revs + 1);
  };

  return (
    <section className="hero" data-field="paint" ref={track} data-flat={flat || undefined} aria-label="MotoHub">
      <div className="hero-back"><Scene make={makeHills} data={{ track, rev: revs }} className="hero-hills" /></div>
      <div className="wrap hero-title"><Title lines={["Know the bike", "before you", "buy it"]} rev={revs} /></div>
      <div className="hero-stage"><div className="hero-view">
        <canvas ref={canvas} role="img" aria-label="A 3D motorcycle riding on two meshed gears. It comes apart as you scroll." />
        <div className="hero-marker" ref={marker} data-on={stop >= 0 || undefined} aria-hidden="true"><i key={stop} /></div>
      </div></div>
      <div className="wrap hero-words">
        <div className="hero-open">
          <p className="lead">{bikes.length} motorcycles and scooters sold in India, with specs and prices checked on {dateRange(catalogueDate)}.</p>
          <div className="row"><Button to="/browse" kind="main">Find a bike</Button><Button to="/compare">Compare three</Button></div>
          <div className="row hero-play">
            <div className="paints" role="group" aria-label="Paint the bike">
              {PAINTS.map(([name, hex]) => <button key={hex} type="button" style={{ "--swatch": hex }} aria-pressed={paint === hex} aria-label={name} title={name} onClick={(event) => flood(event, () => setState({ paint: hex }))} />)}
            </div>
            <Button kind="quiet" icon={Gauge} onClick={rev}>Rev the engine</Button>
          </div>
        </div>
        <div className="hero-tour">
          <div className="hero-records" data-touring={stop >= 0 || undefined}>
            <h2>Every part has a number</h2>
            <ul>
              {STOPS.map(([part, value, text, bike], index) => (
                <li key={part} data-on={index === stop || undefined}><Link to={bike.path}><b className="figures">{value}</b><span>{text}<strong>{bike.fullName}</strong></span></Link></li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

const PICKS = {
  commuter: "Cheap to buy, cheaper to run.",
  naked: "Quick, light and upright for city streets.",
  retro: "Old looks, relaxed engines.",
  adventure: "Long suspension and big tanks for bad roads.",
  sports: "Clip-ons and full fairings.",
  cruiser: "Low seats and long highways.",
  electric: "Charged at home, no gears to learn.",
};

function Lineup() {
  const [segment, setSegment] = useState("naked");
  const list = onSale.filter((bike) => bike.segment === segment || (segment === "commuter" && bike.segment === "scooter"));
  const shown = [...list].sort((a, b) => Boolean(b.image) - Boolean(a.image) || a.priceLow - b.priceLow).slice(0, 4);
  return (
    <section className="section wrap">
      <div className="section-head">
        <div className="stack"><h2>Pick your kind of riding</h2><p className="muted" aria-live="polite">{PICKS[segment]}</p></div>
        <Button to={`/browse?type=${segment}`}>All {segments[segment].toLowerCase()} bikes</Button>
      </div>
      <Chips label="Kind of bike" value={segment} onChange={setSegment} options={Object.keys(PICKS).map((key) => [key, segments[key]])} />
      <BikeGrid row bikes={shown} />
    </section>
  );
}

function Live() {
  const calendar = useLive("calendar", ({ signal }) => api("/live/calendar", { signal }).then((r) => r.data));
  const news = useLive("news", ({ signal }) => api("/live/news", { signal }).then((r) => r.data));
  const next = calendar.data?.rounds.find((round) => new Date(round.endsAt) > new Date());
  const stories = news.data?.articles.slice(0, 5) || [];
  const days = next && Math.max(0, Math.ceil((new Date(next.startsAt) - Date.now()) / 86_400_000));
  return (
    <section className="live" data-field="ink">
      <div className="wrap live-grid">
        <Link to="/events" className="next-race">
          {next ? (
            <>
              <span className="next-days figures">{days}</span>
              <div><h3>{days === 1 ? "day" : "days"} to the {next.name}</h3><p className="muted">{next.circuit}, {dateRange(next.localStart, next.localEnd)}</p></div>
            </>
          ) : (
            <div><h3>MotoGP calendar</h3><p className="muted">{calendar.error ? "The race feed is not answering. Open the page to try again." : "Fetching the next race"}</p></div>
          )}
        </Link>
        <div>
          <div className="section-head"><h2>Fresh from the press</h2><Button to="/news">All news</Button></div>
          <ul className="headlines">
            {stories.map((story) => <li key={story.id}><a href={story.url} target="_blank" rel="noreferrer"><span>{story.title}</span><small className="muted">{story.source}, {timeAgo(story.publishedAt)}</small></a></li>)}
            {!stories.length && <li className="muted">{news.error ? "News is not loading right now." : "Fetching headlines"}</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}

function RideLine({ ride }) {
  const low = Math.min(...ride.elevation);
  const high = Math.max(...ride.elevation);
  const points = ride.elevation.map((height, i) => `${((i / (ride.elevation.length - 1)) * 300).toFixed(1)},${(78 - ((height - low) / (high - low || 1)) * 70).toFixed(1)}`);
  return <svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true"><polyline points={points.join(" ")} vectorEffect="non-scaling-stroke" /></svg>;
}

function RidesStrip() {
  return (
    <section className="section wrap">
      <div className="section-head"><h2>Roads worth a full tank</h2><Button to="/routes">All {rides.length} rides</Button></div>
      <ul className="ride-strip">
        {["ladakh-axis", "western-ghats-loop", "eastern-rainline"].map((slug) => rides.find((ride) => ride.slug === slug)).filter(Boolean).map((ride) => (
          <li key={ride.slug}>
            <Link to={`/routes?ride=${ride.slug}`}>
              <RideLine ride={ride} />
              <h3>{ride.name}</h3>
              <p className="muted">{ride.distanceKm} km through {ride.region}. Highest point {num(Math.max(...ride.elevation))} m.</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Recent() {
  const recent = getBikes(useStore((state) => state.recent)).slice(0, 4);
  if (recent.length < 2) return null;
  return <section className="section wrap"><div className="section-head"><h2>You looked at</h2></div><BikeGrid row bikes={recent} /></section>;
}

export default function Home() {
  return (
    <>
      <Hero />
      <Lineup />
      <Live />
      <RidesStrip />
      <section className="library-call" data-field="paint">
        <div className="wrap">
          <h2>And 11,700 more from the rest of the world</h2>
          <p className="lead">From 1890s motorcycles to this year’s cars: every model on Wikidata that has a photo.</p>
          <Button to="/library" kind="main">Open the library</Button>
        </div>
      </section>
      <Recent />
    </>
  );
}
