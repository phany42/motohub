import { useState } from "react";
import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { bikes, brands, getBike } from "../data/bikes";
import { costOf } from "../lib/cost";
import { inr, num } from "../lib/format";
import { setState, useStore } from "../lib/store";
import { BikePhoto, PageHead } from "../shell/bikes";
import { useToast } from "../shell/toast";
import { Button, Dialog, Empty, Field } from "../ui";

// Common intervals. The owner's manual always wins, and the page says so.
const JOBS = [["Engine oil and filter", 5000, true], ["Chain clean and lube", 600, true], ["Air filter", 12000, true], ["Brake pads", 15000, false], ["Tyres", 25000, false], ["General service", 5000, false]];
const jobsFor = (bike) => JOBS.filter(([name, , petrolOnly]) => !petrolOnly || (!bike.electric && (name !== "Chain clean and lube" || /chain/i.test(bike.drive || "chain"))));
const today = () => new Intl.DateTimeFormat("en-CA").format(new Date());
const change = (id, update) => setState((state) => ({ garage: state.garage.map((entry) => (entry.id === id ? { ...entry, ...update(entry) } : entry)) }));

function LogDialog({ entry, bike, open, onClose }) {
  const toast = useToast();
  const blank = { task: jobsFor(bike)[0][0], km: entry.odometer || "", date: today(), cost: "" };
  const [form, setForm] = useState(blank);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const submit = (event) => {
    event.preventDefault();
    const service = { ...form, id: crypto.randomUUID(), km: Number(form.km) || 0, cost: Number(form.cost) || 0 };
    change(entry.id, (now) => ({ odometer: Math.max(now.odometer, service.km), services: [service, ...now.services] }));
    toast("Service logged");
    setForm(blank);
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title={`Log work on the ${bike.name}`}>
      <form className="stack" onSubmit={submit}>
        <Field label="Work done" value={form.task} onChange={set("task")}>{jobsFor(bike).map(([name]) => <option key={name}>{name}</option>)}<option>Repair</option></Field>
        <Field label="Odometer, km" type="number" inputMode="numeric" min="0" max="999999" required value={form.km} onChange={set("km")} />
        <Field label="Date" type="date" max={today()} required value={form.date} onChange={set("date")} />
        <Field label="Cost in rupees" type="number" inputMode="numeric" min="0" value={form.cost} onChange={set("cost")} />
        <Button type="submit" kind="main">Log service</Button>
      </form>
    </Dialog>
  );
}

function Parked({ entry }) {
  const bike = getBike(entry.slug);
  const settings = useStore((state) => state.cost);
  const toast = useToast();
  const [logging, setLogging] = useState(false);
  const [km, setKm] = useState(null);
  const spent = entry.services.reduce((sum, service) => sum + (service.cost || 0), 0);
  const { energyMonthly } = costOf(bike, settings);
  const remove = () => {
    setState((state) => ({ garage: state.garage.filter((other) => other.id !== entry.id) }));
    toast(`${bike.name} left the garage`, { kind: "tap" });
  };
  const [sure, setSure] = useState(false);
  return (
    <article className="parked">
      <div className="stack">
        <Link to={bike.path}><BikePhoto bike={bike} /></Link>
        <Field label="Nickname" maxLength={40} placeholder={bike.name} value={entry.nickname} onChange={(event) => change(entry.id, () => ({ nickname: event.target.value }))} />
        <form className="odo" onSubmit={(event) => { event.preventDefault(); event.currentTarget.querySelector("input").blur(); }}>
          <Field label="Odometer, km" type="number" inputMode="numeric" min="0" max="999999" value={km ?? entry.odometer} onChange={(event) => setKm(event.target.value)} onBlur={() => { if (km !== null) change(entry.id, () => ({ odometer: Math.max(0, Math.round(Number(km) || 0)) })); setKm(null); }} />
        </form>
      </div>
      <div className="stack">
        <div className="section-head"><div><p className="muted">{bike.fullName}</p><h2>{entry.nickname || bike.name}</h2></div><Button kind="main" onClick={() => setLogging(true)}>Log service</Button></div>
        <dl className="key-figures figures"><div><dt>km on the clock</dt><dd>{num(entry.odometer)}</dd></div><div><dt>spent on service</dt><dd>{inr(spent)}</dd></div>{energyMonthly !== null && <div><dt>{bike.electric ? "charging" : "petrol"} per month, about</dt><dd>{inr(energyMonthly)}</dd></div>}</dl>
        <h3>Next due</h3>
        <ul className="due">
          {jobsFor(bike).map(([name, every]) => {
            const last = entry.services.filter((service) => service.task === name).reduce((max, service) => Math.max(max, service.km), -1);
            const used = last < 0 ? null : entry.odometer - last;
            const left = used === null ? null : every - used;
            return <li key={name} data-late={left !== null && left <= 0 ? "" : undefined} style={{ "--share": used === null ? 0 : Math.min(1, Math.max(0, used / every)) }}><span>{name}</span><span className="figures">{left === null ? <span className="muted">Not logged yet, usually every {num(every)} km</span> : left > 0 ? `In ${num(left)} km` : `Overdue by ${num(-left)} km`}</span></li>;
          })}
        </ul>
        {entry.services.length > 0 && <><h3>Service history</h3><ul className="history figures">{[...entry.services].sort((a, b) => b.date.localeCompare(a.date)).map((service) => <li key={service.id}><span>{service.task}<small className="muted">{service.date} at {num(service.km)} km</small></span><span>{service.cost ? inr(service.cost) : ""}</span><Button kind="quiet" icon={Trash2} label={`Delete ${service.task}, ${service.date}`} onClick={() => change(entry.id, (now) => ({ services: now.services.filter((other) => other.id !== service.id) }))} /></li>)}</ul></>}
        <div><Button kind={sure ? "danger" : "quiet"} onClick={() => (sure ? remove() : setSure(true))} onBlur={() => setSure(false)}>{sure ? "Remove bike and its history" : "Remove from garage"}</Button></div>
      </div>
      <LogDialog key={entry.odometer} entry={entry} bike={bike} open={logging} onClose={() => setLogging(false)} />
    </article>
  );
}

export default function Garage() {
  const garage = useStore((state) => state.garage);
  const add = (event) => event.target.value && setState((state) => ({ garage: [...state.garage, { id: crypto.randomUUID(), slug: event.target.value }] }));
  const picker = <div className="compare-add"><Field label="Add your bike" value="" onChange={add}><option value="">Choose one</option>{brands.map((brand) => <optgroup key={brand.slug} label={brand.name}>{bikes.filter((bike) => bike.brand === brand.slug).map((bike) => <option key={bike.slug} value={bike.slug}>{bike.name}</option>)}</optgroup>)}</Field></div>;
  return (
    <>
      <PageHead title="My garage" aside={garage.length > 0 && picker}>Service dates, running costs and history for the bikes you own.</PageHead>
      <div className="wrap page-end">
        {garage.length ? garage.map((entry) => <Parked key={entry.id} entry={entry} />) : <Empty title="Nobody parked here yet" action={picker}>Add your bike to track its services. It is kept in this browser, and in your account if you sign in.</Empty>}
        {garage.length > 0 && <p className="small muted">Intervals are common ones. Follow your owner’s manual where it differs.</p>}
      </div>
    </>
  );
}
