import { useEffect, useState } from "react";
import { api, useLive } from "../lib/api";
import { dateRange, num } from "../lib/format";
import { StartGame } from "../heroes/StartGame";
import { Button, Chips, Empty, Failed, Loading } from "../ui";

const time = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

function Countdown({ to }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.floor((new Date(to) - now) / 1000));
  if (!left) return <p className="countdown-live">On track now</p>;
  const parts = [["days", Math.floor(left / 86400)], ["hours", Math.floor(left / 3600) % 24], ["minutes", Math.floor(left / 60) % 60], ["seconds", left % 60]];
  return <div role="timer" aria-label={`Starts in ${parts[0][1]} days, ${parts[1][1]} hours`}><dl className="countdown figures">{parts.map(([name, value]) => <div key={name}><dd>{String(value).padStart(2, "0")}</dd><dt>{name}</dt></div>)}</dl></div>;
}

function Weekend({ round }) {
  const classes = [...new Set(round.sessions.map((session) => session.class))];
  const [group, setGroup] = useState(classes.includes("MotoGP") ? "MotoGP" : classes[0]);
  if (!round.sessions.length) return <p className="muted">Session times are not published yet.</p>;
  return (
    <div className="stack">
      <Chips label="Class" value={group} onChange={setGroup} options={classes.map((name) => [name, name])} />
      <dl className="lines figures">{round.sessions.filter((session) => session.class === group).map((session) => <div key={session.id}><dt>{session.name}</dt><dd>{time.format(new Date(session.startsAt))}</dd></div>)}</dl>
      <p className="small muted">All times are Indian time.</p>
    </div>
  );
}

function Riders() {
  const events = useLive("events", ({ signal }) => api("/listings/events", { signal }).then((response) => response.data));
  const coming = (events.data || []).filter((event) => (event.endDate || event.date) >= today()).sort((a, b) => a.date.localeCompare(b.date));
  if (events.loading) return <Loading>Looking for events</Loading>;
  if (events.error) return <Failed error={events.error} retry={events.retry} />;
  if (!coming.length) return <Empty title="No rider events listed">Track days and meet-ups appear here once MotoHub’s owner has confirmed them.</Empty>;
  return <ul className="rounds">{coming.map((event) => <li key={event.id}><span className="figures">{dateRange(event.date, event.endDate)}</span><div><h3>{event.title}</h3><p className="muted">{[event.venue, event.city].filter(Boolean).join(", ")}</p>{event.details && <p>{event.details}</p>}</div>{event.url && <Button href={event.url}>Details</Button>}</li>)}</ul>;
}

export default function Racing() {
  const calendar = useLive("calendar", ({ signal }) => api("/live/calendar", { signal }).then((response) => response.data));
  const table = useLive("standings", ({ signal }) => api("/live/standings", { signal }).then((response) => response.data));
  const rounds = calendar.data?.rounds || [];
  const next = rounds.find((round) => new Date(round.endsAt) > new Date());
  const leader = table.data?.riders[0]?.points || 1;
  return (
    <>
      <StartGame lines={["Racing"]} lead="The MotoGP season in Indian time, the championship table, and rider events near you." />
      {calendar.loading && <Loading>Fetching the calendar</Loading>}
      {calendar.error && <Failed error={calendar.error} retry={calendar.retry} />}
      {next && (
        <section className="live" data-field="ink"><div className="wrap race-next">
          <div className="stack"><p className="muted">Round {next.round}, {dateRange(next.localStart, next.localEnd)}</p><h2>{next.name}</h2><p>{next.circuit}</p><Countdown to={next.sessions[0]?.startsAt || next.startsAt} /></div>
          <Weekend round={next} />
        </div></section>
      )}
      <div className="wrap section race-grid">
        {rounds.length > 0 && <section><div className="section-head"><h2>{calendar.data.season} calendar</h2></div>
          <ol className="rounds cascade">{rounds.map((round) => <li key={round.id} data-past={new Date(round.endsAt) < new Date() || undefined}><b className="figures">{round.round}</b><div><h3>{round.name}</h3><p className="muted">{round.circuit}</p></div><span className="figures">{dateRange(round.localStart, round.localEnd)}</span></li>)}</ol>
        </section>}
        <section><div className="section-head"><h2>{table.data ? `${table.data.season} riders` : "Riders"}</h2></div>
          {table.loading && <Loading>Fetching the table</Loading>}
          {table.error && <Failed error={table.error} retry={table.retry} />}
          {table.data && <table className="standings figures"><thead><tr><th scope="col"><span className="hidden-text">Position</span></th><th scope="col">Rider</th><th scope="col">Wins</th><th scope="col">Points</th></tr></thead><tbody>{table.data.riders.map((rider) => <tr key={rider.position} style={{ "--share": rider.points / leader }}><td>{rider.position}</td><th scope="row">{rider.name}<small className="muted">{rider.bike}, number {rider.number}</small></th><td>{rider.wins ?? 0}</td><td>{num(rider.points)}</td></tr>)}</tbody></table>}
        </section>
      </div>
      <section className="wrap page-end"><div className="section-head"><h2>Rider events</h2></div><Riders /></section>
    </>
  );
}
