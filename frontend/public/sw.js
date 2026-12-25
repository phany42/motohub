// Keeps the site opening on a weak signal. Pages always try the network first, so a new
// release shows straight away. Other sites' images and data are left to the browser.
const CACHE = "motohub-v5";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add("/")).then(() => self.skipWaiting(), () => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE && name.startsWith("motohub")).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

async function store(request, response) {
  if (response.ok) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then((response) => (response.ok ? store("/", response) : response)).catch(async () => (await caches.match("/")) || Response.error()));
  } else if (url.pathname.startsWith("/assets/")) {
    // Built files carry a hash in their name, so a cached copy is never out of date.
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((response) => store(request, response))));
  } else if (/^\/(library|brands|sounds)\//.test(url.pathname)) {
    event.respondWith(fetch(request).then((response) => store(request, response)).catch(async () => (await caches.match(request)) || Response.error()));
  }
});
