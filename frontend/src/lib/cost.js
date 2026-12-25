// Every money calculation on the site goes through this file.

// Five-year third-party premium for a new two-wheeler, set by the regulator by engine
// size. Figures as reported for 2026-27; petrol bikes only.
const THIRD_PARTY = [
  [75, 2901],
  [150, 3851],
  [350, 7365],
  [Infinity, 15117],
];
const ELECTRIC_THIRD_PARTY = 3851;

export function thirdPartyPremium(bike) {
  if (bike.electric) return ELECTRIC_THIRD_PARTY;
  return THIRD_PARTY.find(([limit]) => bike.cc <= limit)[1];
}

export const defaults = {
  roadTaxPct: 12,
  ownDamagePct: 1.7,
  fees: 3000,
  downPct: 20,
  ratePct: 11,
  months: 36,
  kmPerMonth: 800,
  fuelPrice: 105,
  unitPrice: 8,
  years: 5,
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));

export function emi(principal, annualRatePct, months) {
  if (principal <= 0 || months <= 0) return 0;
  const rate = annualRatePct / 1200;
  if (rate === 0) return principal / months;
  return (principal * rate) / (1 - (1 + rate) ** -months);
}

export function costOf(bike, input = {}) {
  const s = { ...defaults, ...input };
  const price = clamp(input.price ?? bike.priceLow, 0, 1e8);
  const roadTax = Math.round((price * clamp(s.roadTaxPct, 0, 40)) / 100);
  const thirdParty = thirdPartyPremium(bike);
  const ownDamage = Math.round((price * clamp(s.ownDamagePct, 0, 20)) / 100);
  const fees = clamp(s.fees, 0, 1e6);
  const onRoad = price + roadTax + thirdParty + ownDamage + fees;

  const down = Math.round((onRoad * clamp(s.downPct, 0, 100)) / 100);
  const loan = onRoad - down;
  const months = Math.round(clamp(s.months, 1, 120));
  const monthly = emi(loan, clamp(s.ratePct, 0, 60), months);
  const interest = Math.max(0, monthly * months - loan);

  // Charging loses roughly a tenth of what comes out of the wall.
  const perKm = bike.electric
    ? bike.batteryKwh && bike.rangeKm ? ((bike.batteryKwh * 1.1) / bike.rangeKm) * clamp(s.unitPrice, 0, 100) : null
    : bike.kmpl ? clamp(s.fuelPrice, 0, 1000) / bike.kmpl : null;
  const energyMonthly = perKm === null ? null : perKm * clamp(s.kmPerMonth, 0, 20000);
  const years = clamp(s.years, 1, 15);

  return {
    price, roadTax, thirdParty, ownDamage, fees, onRoad, down, loan, months, monthly, interest, perKm, energyMonthly,
    ownership: energyMonthly === null ? null : onRoad + interest + energyMonthly * 12 * years,
  };
}
