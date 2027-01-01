// Service worker for "Happy Birthday, Salma".
// Goal: a FULLY OFFLINE app. On install it precaches the entire build (app shell
// + every image, font, video, song and data file) from a manifest generated at
// build time, so once the app has opened on a phone it keeps working even if the
// website is down or there is no signal. Online, it still fetches fresh and
// auto-updates to the newest deploy.
//
// VERSION is stamped in at build time so each deploy is a new worker with its own
// cache; activating it purges the old cache and, via the page's registration,
// reloads to the latest version.

const VERSION = "__BUILD__";
const CACHE = "salma-" + VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Always keep the app shell ("/") available offline.
      try {
        const shell = await fetch("/", { cache: "no-cache" });
        if (shell && shell.ok) await cache.put("/", shell.clone());
      } catch { /* offline during install — runtime caching will fill it */ }

      // Precache everything listed in the build manifest. Each file is fetched on
      // its own and failures are ignored, so one missing file never breaks install;
      // anything skipped is still picked up later by the cache-first fetch handler.
      try {
        const res = await fetch("/precache-manifest.json", { cache: "no-cache" });
        if (res && res.ok) {
          const { files } = await res.json();
          await Promise.allSettled(
            (files || []).map(async (url) => {
              try {
                const r = await fetch(url, { cache: "no-cache" });
                if (r && r.ok) await cache.put(url, r.clone());
              } catch { /* ignore a single failed file */ }
            })
          );
        }
      } catch { /* no manifest reachable — runtime caching still applies */ }

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

// A daily-notes push arrived: show it as a notification, even if the app is closed.
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch { data = { body: event.data ? event.data.text() : "" }; }
  const title = data.title || "For Salma \uD83E\uDD0D";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: data.tag || "salma-note",
      renotify: true,
    })
  );
});

// Tapping a notification opens (or focuses) the app.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const c of all) { if ("focus" in c) return c.focus(); }
      if (self.clients.openWindow) return self.clients.openWindow("/");
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Page navigations: try the network so a live update shows, but fall back to the
  // cached page whenever the network fails OR the server answers with an error
  // (e.g. the site is down). The app never shows a broken page.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            cache.put("/", fresh.clone());
            return fresh;
          }
          throw new Error("bad status " + (fresh && fresh.status));
        } catch {
          return (await cache.match(req)) || (await cache.match("/")) || Response.error();
        }
      })()
    );
    return;
  }

  // Everything else (hashed JS/CSS, images, audio, video, fonts, data): cache first,
  // so it works offline; fill the cache from the network the first time it is seen.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req);
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res && res.ok && res.type === "basic") cache.put(req, res.clone());
        return res;
      } catch {
        return cached || Response.error();
      }
    })()
  );
});
