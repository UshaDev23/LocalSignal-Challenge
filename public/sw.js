const key = "signal-3";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        c.addAll([
          "/",
          "/style.css",
          "/app.js",
          "/account.js",
          "/sdk/supabase.js",
          "/icon.svg",
          "/manifest.webmanifest",
          "/icons/lucide.min.js",
          "/leaflet/leaflet.css",
          "/leaflet/leaflet.js",
        ]),
      ),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin === location.origin && u.pathname != "/api")
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
