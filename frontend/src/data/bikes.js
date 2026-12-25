import catalogue from "./catalogue.json";
import { brands } from "./brands";

const brandBySlug = new Map(brands.map((brand) => [brand.slug, brand]));

export const segments = {
  commuter: "Commuter",
  scooter: "Scooter",
  electric: "Electric",
  naked: "Street",
  retro: "Retro",
  cruiser: "Cruiser",
  sports: "Sports",
  supersport: "Superbike",
  adventure: "Adventure",
  scrambler: "Scrambler",
  touring: "Touring",
};

export const statuses = {
  "on-sale": "On sale",
  expected: "Not on sale yet",
  discontinued: "No longer sold new",
};

export const catalogueDate = catalogue.checked;

export const bikes = catalogue.bikes.map((bike) => {
  const brand = brandBySlug.get(bike.brand);
  return {
    ...bike,
    brandName: brand.name,
    fullName: `${brand.name} ${bike.name}`,
    segmentName: segments[bike.segment],
    path: `/bike/${bike.brand}/${bike.slug}`,
    colors: bike.colors || [],
    // Litres in the tank times real mileage.
    fullTankKm: bike.electric ? bike.rangeKm : bike.kmpl && bike.tank ? Math.round(bike.kmpl * bike.tank) : null,
  };
});

const bySlug = new Map(bikes.map((bike) => [bike.slug, bike]));
export const getBike = (slug) => bySlug.get(slug);
export const getBikes = (slugs) => slugs.map(getBike).filter(Boolean);
export const getBrand = (slug) => brandBySlug.get(slug);
export { brands };

export function similarBikes(bike, limit = 4) {
  return bikes
    .filter((other) => other.slug !== bike.slug && other.status === "on-sale")
    .map((other) => ({
      other,
      distance:
        (other.segment === bike.segment ? 0 : 1.2) +
        Math.abs(Math.log(other.priceLow / bike.priceLow)) * 2 +
        Math.abs(Math.log((other.hp || 5) / (bike.hp || 5))),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit)
    .map((entry) => entry.other);
}

export const sorters = {
  "price-up": { label: "Price, low to high", compare: (a, b) => a.priceLow - b.priceLow },
  "price-down": { label: "Price, high to low", compare: (a, b) => b.priceLow - a.priceLow },
  power: { label: "Most power", compare: (a, b) => (b.hp || 0) - (a.hp || 0) },
  mileage: { label: "Best mileage", compare: (a, b) => (b.kmpl || 0) - (a.kmpl || 0) },
  light: { label: "Lightest", compare: (a, b) => (a.weight || 9999) - (b.weight || 9999) },
  seat: { label: "Lowest seat", compare: (a, b) => (a.seat || 9999) - (b.seat || 9999) },
};

export function searchBikes(list, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((bike) => {
    const text = `${bike.fullName} ${bike.segmentName} ${bike.cc || "electric"}cc`.toLowerCase();
    const tight = text.replace(/[^a-z0-9]/g, "");
    return words.every((word) => text.includes(word) || tight.includes(word.replace(/[^a-z0-9]/g, "") || "\0"));
  });
}
