const candidates = [
  "https://raw.githubusercontent.com/abhisheknaiidu/awesome-github-profile-readme/master/assets/bajaj.png",
  "https://cdn.worldvectorlogo.com/logos/bajaj-1.svg",
  "https://seeklogo.com/images/B/bajaj-logo-8A19DCF8FD-seeklogo.com.png",
  "https://logo.clearbit.com/bajajauto.com",
  "https://brandslogos.com/wp-content/uploads/images/large/bajaj-logo.png",
  "https://www.freepnglogos.com/uploads/bajaj-logo-png/bajaj-auto-logo-png-transparent-0.png",
  "https://www.logo.wine/a/logo/Bajaj_Auto/Bajaj_Auto-Logo.wine.svg"
];

async function check() {
  for (const c of candidates) {
    try {
      const res = await fetch(c, { headers: { "User-Agent": "Mozilla/5.0" } });
      console.log(c.slice(0, 50), "->", res.status, res.headers.get("content-type"), res.headers.get("content-length"));
    } catch (e) {
      console.log(c.slice(0, 50), "Error", e.message);
    }
  }
}

check();
