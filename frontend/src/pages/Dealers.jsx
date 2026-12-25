import { useEffect, useState } from "react";
import { LocateFixed, Navigation, Phone } from "lucide-react";
import { api, useLive } from "../lib/api";
import { PageHead } from "../shell/bikes";
import { Button, Chips, Empty, Failed, Field, Loading } from "../ui";

const CITIES = [["Bengaluru", 12.9716, 77.5946], ["Hyderabad", 17.385, 78.4867], ["Mumbai", 19.076, 72.8777], ["Delhi", 28.6139, 77.209], ["Pune", 18.5204, 73.8567], ["Chennai", 13.0827, 80.2707]];

export default function Dealers() {
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState("");
  const [place, setPlace] = useState(null);
  const [radius, setRadius] = useState("8");
  const [kind, setKind] = useState("");
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setAsked(query.trim().length > 2 ? query.trim() : ""), 350);
    return () => clearTimeout(timer);
  }, [query]);
  const cities = useLive(asked ? `cities:${asked.toLowerCase()}` : null, ({ signal }) => api(`/live/cities?q=${encodeURIComponent(asked)}`, { signal }).then((response) => response.data), Infinity);
  // Two decimals is about a kilometre: close enough to search, and less exact than a home address.
  const key = place && `${place.lat.toFixed(2)}&lon=${place.lon.toFixed(2)}&radius=${radius}`;
  const found = useLive(key && `dealers:${key}`, ({ signal }) => api(`/live/dealers?lat=${key}`, { signal }).then((response) => response.data), 30 * 60_000);
  const own = useLive("own-dealers", ({ signal }) => api("/listings/dealers", { signal }).then((response) => response.data));

  const choose = (name, lat, lon) => {
    setPlace({ name, lat, lon });
    setQuery("");
    setNotice("");
  };
  const locate = () => {
    if (!navigator.geolocation) return setNotice("This browser cannot share a location. Type your city instead.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setLocating(false); choose("you", coords.latitude, coords.longitude); },
      () => { setLocating(false); setNotice("Your location was not shared. Type your city instead."); },
      { timeout: 10_000, maximumAge: 600_000 }
    );
  };
  const list = (found.data || []).filter((entry) => !kind || entry.kind === kind);
  const listed = (own.data || []).filter((entry) => place && entry.city.toLowerCase() === place.name.toLowerCase());

  return (
    <>
      <PageHead title="Dealers near you">Showrooms and workshops from OpenStreetMap, anywhere in the world.</PageHead>
      <div className="wrap page-end stack">
        <form className="dealer-search" onSubmit={(event) => { event.preventDefault(); const city = cities.data?.[0]; if (city) choose(city.name, city.lat, city.lon); }}>
          <div className="dealer-field">
            <Field label="City or town" type="search" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
            {asked && query.trim() && (
              <ul className="suggest" aria-label="Matching places">
                {cities.loading && <li className="muted">Searching</li>}
                {cities.error && <li className="muted">City search is not answering right now</li>}
                {cities.data?.length === 0 && <li className="muted">No place by that name</li>}
                {cities.data?.map((city) => <li key={city.id}><button type="button" onClick={() => choose(city.name, city.lat, city.lon)}>{city.name} <span className="muted small">{city.region}</span></button></li>)}
              </ul>
            )}
          </div>
          <Button icon={LocateFixed} disabled={locating} onClick={locate}>{locating ? "Finding you" : "Use my location"}</Button>
        </form>
        {notice && <p role="alert">{notice}</p>}
        <Chips label="Large cities" value={place?.name} onChange={(name) => choose(...CITIES.find((city) => city[0] === name))} options={CITIES.map(([name]) => [name, name])} />
        {!place && <Empty title="Where are you?">Pick a city, or use your location. It is rounded to about a kilometre and is not stored.</Empty>}
        {place && (
          <>
            <div className="section-head dealer-head"><h2>Near {place.name}</h2><div className="row"><Chips label="Kind of place" value={kind} onChange={setKind} options={[["", "All"], ["showroom", "Showrooms"], ["workshop", "Workshops"]]} /><Field label="Within" value={radius} onChange={(event) => setRadius(event.target.value)}>{["4", "8", "15", "25"].map((km) => <option key={km} value={km}>{km} km</option>)}</Field></div></div>
            {listed.length > 0 && <ul className="places cascade">{listed.map((entry) => <li key={entry.id}><div><h3>{entry.name}</h3><p className="muted">{[entry.brand, entry.address].filter(Boolean).join(", ")}</p></div>{entry.phone && <Button href={`tel:${entry.phone}`} icon={Phone}>Call</Button>}</li>)}</ul>}
            {found.loading && <Loading>Searching the map</Loading>}
            {found.error && <Failed error={found.error} retry={found.retry} />}
            {found.data && !list.length && <Empty title="Nothing mapped here">Try a wider circle. Volunteers draw OpenStreetMap, so some towns have gaps.</Empty>}
            <ul className="places cascade">
              {list.map((entry) => (
                <li key={entry.id}>
                  <div><h3>{entry.name}</h3><p className="muted">{[entry.kind === "showroom" ? "Showroom" : "Workshop", entry.address].filter(Boolean).join(", ")}</p>{entry.hours && <p className="small muted">Hours: {entry.hours}</p>}</div>
                  <span className="figures">{entry.distanceKm} km</span>
                  <div className="row">{entry.phone && <Button href={`tel:${entry.phone}`} icon={Phone} label={`Call ${entry.name}`} />}{entry.website && <Button href={entry.website}>Website</Button>}<Button href={`https://www.google.com/maps/dir/?api=1&destination=${entry.lat},${entry.lon}`} icon={Navigation}>Directions</Button></div>
                </li>
              ))}
            </ul>
            {list.length > 0 && <p className="small muted">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>. Call before you travel.</p>}
          </>
        )}
      </div>
    </>
  );
}
