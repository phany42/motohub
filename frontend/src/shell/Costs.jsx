import { useState } from "react";
import { costOf, defaults } from "../lib/cost";
import { inr } from "../lib/format";
import { setState, useStore } from "../lib/store";
import { Button, Slider } from "../ui";

const pct = (value) => `${value}%`;

export function Costs({ bike }) {
  const settings = { ...defaults, ...useStore((state) => state.cost) };
  const [price, setPrice] = useState(bike.priceLow);
  const cost = costOf(bike, { ...settings, price });
  const set = (key) => (value) => setState((state) => ({ cost: { ...state.cost, [key]: value } }));
  const lines = [["Ex-showroom price", cost.price], ["Road tax and registration", cost.roadTax], ["Third-party insurance, 5 years", cost.thirdParty], ["Own-damage insurance, 1 year", cost.ownDamage], ["Handling and accessories", cost.fees]];
  const parts = [["Loan", cost.loan, "var(--text)"], ["Interest", cost.interest, "var(--mark)"], ["Down payment", cost.down, "var(--control)"]];
  const total = parts.reduce((sum, [, value]) => sum + value, 0);

  return (
    <div className="costs">
      <div className="stack">
        {bike.priceHigh > bike.priceLow && <Slider label="Variant price" min={bike.priceLow} max={bike.priceHigh} step={500} value={price} show={inr} onChange={setPrice} />}
        <Slider label="Road tax and registration" min={2} max={22} step={0.5} value={settings.roadTaxPct} show={pct} onChange={set("roadTaxPct")} />
        <Slider label="Down payment" min={0} max={100} step={5} value={settings.downPct} show={(value) => `${pct(value)}, ${inr(cost.down)}`} onChange={set("downPct")} />
        <Slider label="Loan interest per year" min={0} max={24} step={0.25} value={settings.ratePct} show={pct} onChange={set("ratePct")} />
        <Slider label="Loan length" min={6} max={60} step={6} value={settings.months} show={(value) => `${value} months`} onChange={set("months")} />
        <Slider label="Riding per month" min={100} max={4000} step={100} value={settings.kmPerMonth} show={(value) => `${value} km`} onChange={set("kmPerMonth")} />
        {bike.electric
          ? <Slider label="Electricity per unit" min={3} max={20} step={0.5} value={settings.unitPrice} show={(value) => `₹${value}`} onChange={set("unitPrice")} />
          : <Slider label="Petrol per litre" min={85} max={130} step={0.5} value={settings.fuelPrice} show={(value) => `₹${value}`} onChange={set("fuelPrice")} />}
        <div><Button kind="quiet" onClick={() => { setState({ cost: {} }); setPrice(bike.priceLow); }}>Reset to typical values</Button></div>
      </div>
      <div className="stack bill" aria-live="off">
        <div className="bill-top">
          <div><span className="muted">On-road, about</span><b className="figures">{inr(cost.onRoad)}</b></div>
          <div><span className="muted">{cost.loan > 0 ? `Per month for ${cost.months} months` : "No loan needed"}</span><b className="figures">{inr(cost.monthly)}</b></div>
        </div>
        <div className="split" aria-hidden="true">{parts.map(([name, value, color]) => value > 0 && <i key={name} style={{ flexGrow: value / total, background: color }} />)}</div>
        <ul className="split-key">{parts.map(([name, value, color]) => <li key={name}><i style={{ background: color }} />{name}<b className="figures">{inr(value)}</b></li>)}</ul>
        <dl className="lines figures">{lines.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{inr(value)}</dd></div>)}
          {cost.energyMonthly !== null && <div><dt>{bike.electric ? "Charging" : "Petrol"} per month</dt><dd>{inr(cost.energyMonthly)}</dd></div>}
          {cost.ownership !== null && <div><dt>Everything over {settings.years} years, before service and resale</dt><dd>{inr(cost.ownership)}</dd></div>}
        </dl>
        <p className="small muted">An estimate. Road tax is set by each state, from a few percent to over 20%, so ask your dealer for the exact figure and move the slider to match.</p>
      </div>
    </div>
  );
}
