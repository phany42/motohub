export const brandLogoMap = {
  "royal-enfield": "/brands/royal-enfield.svg",
  yamaha: "/brands/yamaha.svg",
  honda: "/brands/honda.svg",
  ktm: "/brands/ktm.svg",
  tvs: "/brands/tvs.svg",
  hero: "/brands/hero.svg",
  suzuki: "/brands/suzuki.svg",
  kawasaki: "/brands/kawasaki.svg",
  triumph: "/brands/triumph.svg",
  bmw: "/brands/bmw.svg",
  ducati: "/brands/ducati.svg",
  "harley-davidson": "/brands/harley-davidson.svg",
  bajaj: "/brands/bajaj.svg",
};

export function getBrandLogo(brandSlug) {
  return brandLogoMap[brandSlug] || `/brands/${brandSlug}.svg`;
}

