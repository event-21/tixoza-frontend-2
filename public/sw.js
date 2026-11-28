/*
 * TixOza service worker, shared by both installable apps (TixOza at "/", TixOza Scanner at "/scan").
 * - Pages: network first, so prices, seats and tickets are always live; the last copy is shown when offline.
 * - Next build files (/_next/static, hashed names): cache first.
 * - Icons and the logo: served from cache, refreshed in the background.
 * - API calls go to the backend's own origin and are never touched here; neither are POSTs.
 * Bump VERSION to drop every old cache on the next visit.
 */
const VERSION = "v1";
const PAGES = `tixoza-pages-${VERSION}`;
const ASSETS = `tixoza-assets-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/scan", "/logo.svg", "/icons/tixoza-192.png", "/icons/scanner-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => Promise.all(PRECACHE.map((url) => cache.add(new Request(url, { cache: "reload" })).catch(() => undefined))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("tixoza-") && key !== PAGES && key !== ASSETS).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

/** Pages a signed-in person sees with their own data are not stored for offline use. */
const PRIVATE_PAGE = /^\/(account|tickets|saved|checkout|organizer|admin)(\/|$)/;

async function networkFirstPage(request) {
  const url = new URL(request.url);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic" && !PRIVATE_PAGE.test(url.pathname)) {
      const cache = await caches.open(PAGES);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cache = await caches.open(PAGES);
    return (await cache.match(request, { ignoreSearch: true })) || (await cache.match(OFFLINE_URL)) || Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request);
  const refresh = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => hit);
  return hit || refresh;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
  } else if (url.pathname.startsWith("/icons/") || url.pathname === "/logo.svg") {
    event.respondWith(staleWhileRevalidate(request));
  }
});
