const CACHE = "claire-home-life-v32";
const ASSETS = ["./", "./index.html", "./styles.css", "./app.js", "./manifest.webmanifest", "./icon.svg", "./health-setup.html"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => (key.startsWith("claire-home-mk2-") || key.startsWith("claire-home-life-")) && key !== CACHE).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const isNavigation = request.mode === "navigate";
    try {
      const response = await fetch(request, { cache: "no-store" });
      if (response && response.ok) {
        const copy = response.clone();
        const cache = await caches.open(CACHE);
        await cache.put(isNavigation ? "./index.html" : request, copy);
      }
      return response;
    } catch (error) {
      const cache = await caches.open(CACHE);
      return (await cache.match(request)) ||
        (isNavigation ? await cache.match("./index.html") : null) ||
        Response.error();
    }
  })());
});
