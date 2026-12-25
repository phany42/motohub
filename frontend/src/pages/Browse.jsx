import { useNavigate, useSearchParams } from "react-router-dom";
import { bikes, brands, searchBikes, segments, sorters } from "../data/bikes";
import { shortInr } from "../lib/format";
import { PageHero } from "../heroes/PageHero";
import { makePistons } from "../heroes/pistons";
import { BikeGrid } from "../shell/bikes";
import { Button, Chips, Empty, Field } from "../ui";

const BUDGETS = [100000, 150000, 200000, 300000, 500000, 1000000];
const ENGINES = { small: ["Up to 160 cc", 0, 160], mid: ["161 to 400 cc", 161, 400], big: ["401 to 800 cc", 401, 800], litre: ["Over 800 cc", 801, Infinity] };

export default function Browse() {
  // The address holds every filter, so a filtered list can be shared or bookmarked.
  const [params, setParams] = useSearchParams();
  const go = useNavigate();
  const get = (key) => params.get(key) || "";
  const set = (key, value) => setParams((now) => {
    const next = new URLSearchParams(now);
    if (value) next.set(key, value);
    else next.delete(key);
    return next;
  }, { replace: true });
  const type = segments[get("type")] ? get("type") : "";
  const sort = sorters[get("sort")] ? get("sort") : "price-up";
  const engine = ENGINES[get("engine")];
  const budget = Number(get("budget")) || 0;

  const list = searchBikes(bikes, get("q"))
    .filter((bike) => (!type || bike.segment === type) && (!get("brand") || bike.brand === get("brand")) && (!budget || bike.priceLow <= budget))
    .filter((bike) => !engine || (bike.cc >= engine[1] && bike.cc <= engine[2]))
    .sort((a, b) => (b.status === "on-sale") - (a.status === "on-sale") || sorters[sort].compare(a, b));
  const filtered = ["q", "type", "brand", "budget", "engine"].some((key) => get(key));

  return (
    <>
      <PageHero lines={["Bikes sold", "in India"]} lead={`Ex-showroom prices, real mileage and full specs for ${bikes.length} motorcycles and scooters.`} make={makePistons} data={new Set(list.map((bike) => bike.slug))} onHit={go}>
        <p className="page-hero-note">One piston for each petrol engine, from least to most power. The ones that match your filters keep running.</p>
      </PageHero>
      <section className="wrap filters" aria-label="Filters">
        <Chips label="Type" value={type} onChange={(value) => set("type", value)} options={[["", "All types"], ...Object.entries(segments).filter(([key]) => bikes.some((bike) => bike.segment === key))]} />
        <div className="filter-row">
          <Field label="Search" type="search" placeholder="Name or engine size" value={get("q")} onChange={(event) => set("q", event.target.value)} />
          <Field label="Brand" value={get("brand")} onChange={(event) => set("brand", event.target.value)}><option value="">Any brand</option>{brands.map((brand) => <option key={brand.slug} value={brand.slug}>{brand.name}</option>)}</Field>
          <Field label="Budget" value={get("budget")} onChange={(event) => set("budget", event.target.value)}><option value="">Any price</option>{BUDGETS.map((value) => <option key={value} value={value}>Under {shortInr(value)}</option>)}</Field>
          <Field label="Engine" value={engine ? get("engine") : ""} onChange={(event) => set("engine", event.target.value)}><option value="">Any size</option>{Object.entries(ENGINES).map(([key, [text]]) => <option key={key} value={key}>{text}</option>)}</Field>
          <Field label="Sort by" value={sort} onChange={(event) => set("sort", event.target.value)}>{Object.entries(sorters).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}</Field>
        </div>
        <div className="row"><p role="status">{list.length} {list.length === 1 ? "bike" : "bikes"}</p>{filtered && <Button kind="quiet" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}</div>
      </section>
      <div className="wrap page-end">
        <h2 className="hidden-text">Results</h2>
        {list.length ? <BikeGrid bikes={list} eager={4} /> : <Empty title="No bike fits all of that" action={<Button kind="main" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}>Try a higher budget or another type. Older and foreign models are in the world library.</Empty>}
      </div>
    </>
  );
}
