const bajajUrls = [
  "https://upload.wikimedia.org/wikipedia/commons/2/2b/Bajaj_Auto_Ltd_logo.svg",
  "https://upload.wikimedia.org/wikipedia/commons/a/ad/Bajaj_Auto_logo.svg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Bajaj_Auto_logo.svg/1200px-Bajaj_Auto_logo.svg.png",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Bajaj_Auto_Ltd_logo.svg/1200px-Bajaj_Auto_Ltd_logo.svg.png",
  "https://cdn.worldvectorlogo.com/logos/bajaj-auto-1.svg",
  "https://cdn.worldvectorlogo.com/logos/bajaj-auto.svg",
  "https://logo.clearbit.com/bajajauto.com",
];

async function checkBajaj() {
  for (const u of bajajUrls) {
    try {
      const res = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0" } });
      console.log(u.slice(0, 60), res.status, res.headers.get("content-type"), res.headers.get("content-length"));
    } catch (e) {
      console.log(u.slice(0, 60), "Error:", e.message);
    }
  }
}

checkBajaj();
