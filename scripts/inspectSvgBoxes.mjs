import fs from "fs";

const urls = {
  "royal-enfield": "https://upload.wikimedia.org/wikipedia/commons/f/fd/Royal_Enfield_logo_new.svg",
  "tvs": "https://upload.wikimedia.org/wikipedia/en/e/e9/TVS_Motor_logo.svg",
  "hero": "https://upload.wikimedia.org/wikipedia/commons/f/f3/Hero_Motocorp_logo.svg",
  "suzuki": "https://upload.wikimedia.org/wikipedia/commons/3/31/Suzuki_Motor_Corporation_logo.svg",
  "harley-davidson": "https://upload.wikimedia.org/wikipedia/commons/d/de/Harley-Davidson_logo.svg",
  "triumph": "https://cdn.worldvectorlogo.com/logos/triumph-1.svg",
};

async function inspect() {
  for (const [slug, url] of Object.entries(urls)) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
      const text = await res.text();
      const vb = text.match(/viewBox="([^"]+)"/);
      const w = text.match(/width="([^"]+)"/);
      const h = text.match(/height="([^"]+)"/);
      console.log(slug, "viewBox:", vb ? vb[1] : "none", "w:", w ? w[1] : "", "h:", h ? h[1] : "");
    } catch (e) {
      console.log(slug, "Error:", e.message);
    }
  }
}

inspect();
