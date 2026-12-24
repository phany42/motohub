/**
 * Curated authentic motorcycle imagery pool.
 * All URLs are landscape-oriented high-definition motorcycle photos (tracks, superbikes, touring, rallies).
 * No phones, lockscreens, or non-motorcycle placeholders.
 */

export const HERO_IMAGES = {
  events: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1600&h=800&q=85",
  news: "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1600&h=800&q=85",
  routes: "https://images.unsplash.com/photo-1515777315835-281b94c9589f?auto=format&fit=crop&w=1600&h=800&q=85",
  dealers: "https://images.unsplash.com/photo-1558981359-219d6364c9c8?auto=format&fit=crop&w=1600&h=800&q=85",
  garage: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1600&h=800&q=85",
  compare: "https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=1600&h=800&q=85",
  cart: "https://images.unsplash.com/photo-1558980394-4c7c9299fe96?auto=format&fit=crop&w=1600&h=800&q=85",
  saved: "https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?auto=format&fit=crop&w=1600&h=800&q=85",
  academy: "https://images.unsplash.com/photo-1571188654248-7a89213915f7?auto=format&fit=crop&w=1600&h=800&q=85",
  admin: "https://images.unsplash.com/photo-1547549082-6bc09f2049ae?auto=format&fit=crop&w=1600&h=800&q=85",
};

export const MOTOGP_IMAGES = [
  "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&h=700&q=80", // Superbike apex lean
  "https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=1200&h=700&q=80", // Circuit track racer
  "https://images.unsplash.com/photo-1571188654248-7a89213915f7?auto=format&fit=crop&w=1200&h=700&q=80", // Full lean cornering
  "https://images.unsplash.com/photo-1547549082-6bc09f2049ae?auto=format&fit=crop&w=1200&h=700&q=80", // Track straight speed
  "https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?auto=format&fit=crop&w=1200&h=700&q=80", // Red racing superbike
];

export const WSBK_IMAGES = [
  "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1200&h=700&q=80", // Yamaha track beast
  "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1200&h=700&q=80", // Superbike track asphalt
  "https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=1200&h=700&q=80", // Ducati track racer
  "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&h=700&q=80", // Knee down cornering
  "https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?auto=format&fit=crop&w=1200&h=700&q=80", // Crimson superbike
];

export const RACING_IMAGES = [
  ...MOTOGP_IMAGES,
  ...WSBK_IMAGES,
];

export const CATEGORY_EVENT_IMAGES = {
  Expo: "https://images.unsplash.com/photo-1558981359-219d6364c9c8?auto=format&fit=crop&w=1200&h=700&q=80",
  Endurance: "https://images.unsplash.com/photo-1558980664-3a031cf67ea8?auto=format&fit=crop&w=1200&h=700&q=80",
  Adventure: "https://images.unsplash.com/photo-1558981420-87aa9dad1c89?auto=format&fit=crop&w=1200&h=700&q=80",
  Track: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&h=700&q=80",
  "Community Ride": "https://images.unsplash.com/photo-1558981285-6f0c94958bb6?auto=format&fit=crop&w=1200&h=700&q=80",
  EV: "https://images.unsplash.com/photo-1558980394-4c7c9299fe96?auto=format&fit=crop&w=1200&h=700&q=80",
  Vintage: "https://images.unsplash.com/photo-1558981408-db0ecd8a1ee4?auto=format&fit=crop&w=1200&h=700&q=80",
  Summit: "https://images.unsplash.com/photo-1558981420-87aa9dad1c89?auto=format&fit=crop&w=1200&h=700&q=80",
  Workshop: "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1200&h=700&q=80",
  Showcase: "https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=1200&h=700&q=80",
  Training: "https://images.unsplash.com/photo-1547549082-6bc09f2049ae?auto=format&fit=crop&w=1200&h=700&q=80",
  Conclave: "https://images.unsplash.com/photo-1558981285-6f0c94958bb6?auto=format&fit=crop&w=1200&h=700&q=80",
};

function hashString(str = "") {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Returns a high-quality motorcycle racing image deterministically based on series and round.
 */
export function getLiveEventImage(item) {
  if (!item) return RACING_IMAGES[0];
  const series = String(item.series || "").toUpperCase();
  const pool = series === "MOTOGP" ? MOTOGP_IMAGES : series === "WSBK" ? WSBK_IMAGES : RACING_IMAGES;
  const key = `${item.id || ""}-${item.name || ""}-${item.startDate || ""}`;
  const idx = hashString(key) % pool.length;
  return pool[idx];
}

/**
 * Returns a theme-appropriate motorcycle image for CMS/local events.
 */
export function getCmsEventImage(item) {
  if (item?.image && !item.image.includes("picsum.photos")) {
    return item.image;
  }
  if (item?.type && CATEGORY_EVENT_IMAGES[item.type]) {
    return CATEGORY_EVENT_IMAGES[item.type];
  }
  const key = `${item?.id || ""}-${item?.name || ""}`;
  const idx = hashString(key) % RACING_IMAGES.length;
  return RACING_IMAGES[idx];
}
