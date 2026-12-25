import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { bikes, catalogueDate, segments } from "../data/bikes";
import rides from "../data/rides.json";
import { api, useLive } from "../lib/api";
import { dateRange, num, timeAgo } from "../lib/format";
import { useStore } from "../lib/store";
import { getBikes } from "../data/bikes";
import { BikeGrid } from "../shell/bikes";
import { Button, Chips } from "../ui";

const onSale = bikes.filter((bike) => bike.status === "on-sale");
const best = (key, low) => onSale.filter((bike) => bike[key]).reduce((a, b) => ((low ? b[key] < a[key] : b[key] > a[key]) ? b : a));
const PAINTS = [["Sunrise orange", "#fb923c"], ["Signal cyan", "#16b4cd"], ["Racing red", "#c81e24"], ["Forest green", "#2f6b46"], ["Pearl white", "#e8ecf2"], ["Midnight", "#1b2438"]];

function Hero() {
  const track = useRef(null);
  const canvas = useRef(null);
  const scene = useRef(null);
  const [paint, setPaint] = useState(PAINTS[0][1]);
  const [flat, setFlat] = useState(false);
  const records = useMemo(() => {
    const [power, seat, mileage, tank] = [best("hp"), best("seat", true), best("kmpl"), best("fullTankKm")];
    return [
      [`${num(power.hp)} hp`, "Most powerful engine", power],
      [`${num(tank.fullTankKm)} km`, "Longest ride on one tank", tank],
      [`${num(mileage.kmpl)} km/l`, "Best mileage", mileage],
      [`${num(seat.seat)} mm`, "Lowest seat", seat],
    ];
  }, []);

  useEffect(() => {
    let gone = false;
    import("../three/ride")
      .then(({ mountHero }) => {
        if (!gone) scene.current = mountHero(canvas.current, track.current);
      })
      .catch(() => !gone && setFlat(true));
    return () => {
      gone = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  return (
    <section className="hero" ref={track} data-flat={flat || undefined} aria-label="MotoHub">
      <div className="hero-stage">
        <canvas ref={canvas} role="img" aria-label="A 3D motorcycle riding on two meshed gears. It comes apart as you scroll." />
      </div>
      <div className="wrap hero-words">
        <div className="hero-open">
          <h1>Know the bike before you buy it</h1>
          <p className="lead">{bikes.length} motorcycles and scooters sold in India, with specs and prices checked on {dateRange(catalogueDate)}.</p>
          <div className="row"><Button to="/browse" kind="main">Find a bike</Button><Button to="/compare">Compare three</Button></div>
          <div className="paints" role="group" aria-label="Paint the bike">
            {PAINTS.map(([name, hex]) => <button key={hex} type="button" style={{ "--paint": hex }} aria-pressed={paint === hex} aria-label={name} title={name} onClick={() => { setPaint(hex); scene.current?.paint(hex); }} />)}
          </div>
        </div>
        <div className="hero-records">
          <h2>Every part has a number</h2>
          <ul>
            {records.map(([value, text, bike]) => (
              <li key={text}><Link to={bike.path}><b className="figures">{value}</b><span>{text}<strong>{bike.fullName}</strong></span></Link></li>
            ))}
          </ul>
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
      <BikeGrid bikes={shown} />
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
    <section className="live">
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
  return <section className="section wrap"><div className="section-head"><h2>You looked at</h2></div><BikeGrid bikes={recent} /></section>;
}

export default function Home() {
  return (
    <>
      <Hero />
      <Lineup />
      <Live />
      <RidesStrip />
      <section className="library-call">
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
