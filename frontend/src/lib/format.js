const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const plain = new Intl.NumberFormat("en-IN");

export const inr = (value) => rupees.format(Math.round(value || 0));
export const num = (value) => plain.format(value);

export function shortInr(value) {
  if (value >= 1e7) return `₹${(value / 1e7).toFixed(2)} crore`;
  if (value >= 1e5) return `₹${(value / 1e5).toFixed(2)} lakh`;
  return inr(value);
}

export function priceRange(bike) {
  return bike.priceHigh > bike.priceLow ? `${inr(bike.priceLow)} to ${inr(bike.priceHigh)}` : inr(bike.priceLow);
}

export function timeAgo(iso) {
  const minutes = Math.round((Date.now() - new Date(iso)) / 60_000);
  const relative = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto" });
  if (minutes < 60) return relative.format(-Math.max(minutes, 0), "minute");
  if (minutes < 48 * 60) return relative.format(-Math.round(minutes / 60), "hour");
  return relative.format(-Math.round(minutes / 1440), "day");
}

// "2027-03-05" is a date on a calendar, so read it without any time zone shift.
export function dateRange(start, end) {
  const format = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", timeZone: "UTC" });
  return format.formatRange(new Date(`${start}T00:00Z`), new Date(`${end || start}T00:00Z`));
}

export const monthName = (month) => new Intl.DateTimeFormat("en-IN", { month: "long", timeZone: "UTC" }).format(Date.UTC(2026, month - 1, 15));
