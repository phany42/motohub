async function getBajajFromBikedekho() {
  const res = await fetch("https://www.bikedekho.com/bajaj-bikes", {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
  });
  const html = await res.text();
  const imgs = [];
  const regex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    imgs.push(match[1]);
  }
  console.log("All images on Bajaj page:", imgs.filter(i => i.includes("bajaj") || i.includes("brand") || i.includes("logo")));
}

getBajajFromBikedekho();
