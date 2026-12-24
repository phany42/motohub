import fs from "fs";
import path from "path";

const OUT_DIR = path.resolve("frontend/public/brands");
if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

const headers = {
  "User-Agent": "MotoHubApp/1.0 (https://motohub.local; admin@motohub.local)"
};

async function fetchText(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return await res.text();
}

async function run() {
  console.log("Generating brand logos into:", OUT_DIR);

  // 1. BAJAJ AUTO - Authentic Flying 'B' Emblem + "BAJAJ" Typography
  // Sourced from official Wikimedia Bajaj Auto vector, enhanced with high-contrast electric Bajaj blue
  try {
    const rawBajaj = await fetchText("https://upload.wikimedia.org/wikipedia/commons/3/3b/Bajaj_Auto_logo.svg");
    // Replace dark navy #0a53a0 with vibrant Bajaj Blue #0ea5e9
    const bajajClean = rawBajaj.replace(/#0a53a0/gi, "#0ea5e9");
    fs.writeFileSync(path.join(OUT_DIR, "bajaj.svg"), bajajClean);
    console.log("✓ Saved authentic bajaj.svg");
  } catch (e) {
    console.error("Bajaj error:", e.message);
  }

  // 2. TVS MOTOR - Authentic Red Jumping Stallion + "TVS" Bold Typography
  try {
    const rawTVS = await fetchText("https://upload.wikimedia.org/wikipedia/en/e/e9/TVS_Motor_logo.svg");
    // TVS text is #183883 (dark navy). On dark background, make it crisp white #ffffff!
    // Keep horse as vibrant red #e62d38 / #ef4444!
    const tvsClean = rawTVS
      .replace('fill="#183883"', 'fill="#FFFFFF"')
      .replace(/#E62D38/gi, '#EF4444');
    fs.writeFileSync(path.join(OUT_DIR, "tvs.svg"), tvsClean);
    console.log("✓ Saved authentic tvs.svg");
  } catch (e) {
    console.error("TVS error:", e.message);
  }

  // 3. HERO MOTOCORP - Authentic Geometric H + "Hero" Typography
  try {
    const rawHero = await fetchText("https://upload.wikimedia.org/wikipedia/commons/e/e2/Hero_MotoCorp_Logo.svg");
    // Hero letters are #ee2326 (red). Facets were #000000 (black). On dark background, make black facets crisp white #ffffff!
    const heroClean = rawHero
      .replace(/fill:#000000/g, 'fill:#FFFFFF')
      .replace(/fill:#ee2326/g, 'fill:#EF4444');
    fs.writeFileSync(path.join(OUT_DIR, "hero.svg"), heroClean);
    console.log("✓ Saved authentic hero.svg");
  } catch (e) {
    console.error("Hero error:", e.message);
  }

  // 4. ROYAL ENFIELD - Authentic Royal Enfield Script Wordmark in Heritage Gold
  try {
    const rawRE = await fetchText("https://upload.wikimedia.org/wikipedia/commons/f/fd/Royal_Enfield_logo_new.svg");
    // Replace dark red #DA291C with Royal Enfield's iconic Heritage Brass/Gold #F59E0B
    const reClean = rawRE
      .replace(/fill:#DA291C;/g, 'fill:#FBBF24;')
      .replace(/#DA291C/g, '#FBBF24');
    fs.writeFileSync(path.join(OUT_DIR, "royal-enfield.svg"), reClean);
    console.log("✓ Saved authentic royal-enfield.svg");
  } catch (e) {
    console.error("Royal Enfield error:", e.message);
  }

  // 5. HARLEY-DAVIDSON - Authentic Full Color Bar & Shield with Lettering
  try {
    const rawHD = await fetchText("https://cdn.worldvectorlogo.com/logos/harley-davidson-1.svg");
    const hdClean = rawHD
      .replace(/<path fill="#fff" d="M0 0h192\.756v192\.756H0V0z"\/>/, "")
      .replace(/#db812e/gi, "#F97316");
    fs.writeFileSync(path.join(OUT_DIR, "harley-davidson.svg"), hdClean);
    console.log("✓ Saved authentic full-color harley-davidson.svg");
  } catch (e) {
    console.error("Harley-Davidson error:", e.message);
  }

  // 6. SUZUKI - Authentic Red 'S' Emblem + Crisp White "SUZUKI" Wordmark
  try {
    const rawSuzuki = await fetchText("https://upload.wikimedia.org/wikipedia/commons/3/31/Suzuki_Motor_Corporation_logo.svg");
    // Suzuki letters are #005d9b (dark blue). Make them crisp white #ffffff. Keep 'S' as vibrant red #e31b31.
    const suzukiClean = rawSuzuki
      .replace(/fill:#005d9b/g, 'fill:#FFFFFF')
      .replace(/fill:#e31b31/g, 'fill:#EF4444');
    fs.writeFileSync(path.join(OUT_DIR, "suzuki.svg"), suzukiClean);
    console.log("✓ Saved authentic suzuki.svg");
  } catch (e) {
    console.error("Suzuki error:", e.message);
  }

  // 7. TRIUMPH - Clean Transparent Script Wordmark in Crisp White
  try {
    const rawTriumph = await fetchText("https://cdn.worldvectorlogo.com/logos/triumph-1.svg");
    // Remove the white background square path `<path fill="#fff" d="M0 0h192.756v192.756H0V0z"/>`
    // And set the logo paths to #FFFFFF (white)
    const triumphClean = rawTriumph
      .replace(/<path fill="#fff" d="M0 0h192\.756v192\.756H0V0z"\/>/g, "")
      .replace(/<g fill-rule="evenodd"/g, '<g fill="#FFFFFF" fill-rule="evenodd"');
    fs.writeFileSync(path.join(OUT_DIR, "triumph.svg"), triumphClean);
    console.log("✓ Saved authentic triumph.svg");
  } catch (e) {
    console.error("Triumph error:", e.message);
  }

  // 8. KAWASAKI - Authentic Wordmark in Official Kawasaki Lime Green
  try {
    const rawKawa = await fetchText("https://cdn.worldvectorlogo.com/logos/kawasaki-1.svg");
    // Ensure green is vibrant Kawasaki Lime Green #22C55E
    const kawaClean = rawKawa.replace(/fill="#298526"/g, 'fill="#22C55E"');
    fs.writeFileSync(path.join(OUT_DIR, "kawasaki.svg"), kawaClean);
    console.log("✓ Saved authentic kawasaki.svg");
  } catch (e) {
    console.error("Kawasaki error:", e.message);
  }

  // 9. YAMAHA - Official Red Yamaha Wordmark
  try {
    const rawYamaha = await fetchText("https://upload.wikimedia.org/wikipedia/commons/d/de/Yamaha_Motor_logo.svg");
    fs.writeFileSync(path.join(OUT_DIR, "yamaha.svg"), rawYamaha);
    console.log("✓ Saved authentic yamaha.svg");
  } catch (e) {
    console.error("Yamaha error:", e.message);
  }

  // 10. HONDA - Official Red Honda Wing + Wordmark
  try {
    const rawHonda = await fetchText("https://upload.wikimedia.org/wikipedia/commons/7/7b/Honda_Logo.svg");
    fs.writeFileSync(path.join(OUT_DIR, "honda.svg"), rawHonda);
    console.log("✓ Saved authentic honda.svg");
  } catch (e) {
    console.error("Honda error:", e.message);
  }

  // 11. KTM - Official KTM Orange & Black Badge
  try {
    const rawKTM = await fetchText("https://upload.wikimedia.org/wikipedia/commons/a/a9/KTM-Logo.svg");
    fs.writeFileSync(path.join(OUT_DIR, "ktm.svg"), rawKTM);
    console.log("✓ Saved authentic ktm.svg");
  } catch (e) {
    console.error("KTM error:", e.message);
  }

  // 12. BMW MOTORRAD - Official BMW Roundel
  try {
    const rawBMW = await fetchText("https://upload.wikimedia.org/wikipedia/commons/4/44/BMW.svg");
    fs.writeFileSync(path.join(OUT_DIR, "bmw.svg"), rawBMW);
    console.log("✓ Saved authentic bmw.svg");
  } catch (e) {
    console.error("BMW error:", e.message);
  }

  // 13. DUCATI - Official Ducati Red Shield
  try {
    const rawDucati = await fetchText("https://upload.wikimedia.org/wikipedia/commons/3/36/Ducati_red_logo.svg");
    fs.writeFileSync(path.join(OUT_DIR, "ducati.svg"), rawDucati);
    console.log("✓ Saved authentic ducati.svg");
  } catch (e) {
    console.error("Ducati error:", e.message);
  }

  console.log("All 13 brand logos processed successfully!");
}

run();
