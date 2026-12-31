"use strict";

const CACHE_NAME = "badminton-calculator-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.png",
  "./icon-192.png",
];
const NAVIGATION_TIMEOUT_MS = 2000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        ASSETS.map(async (asset) => {
          const response = await fetch(new Request(asset, { cache: "reload" }));
          if (!response.ok) {
            throw new Error(`Failed to precache ${asset}: ${response.status}`);
          }
          await cache.put(asset, response);
        }),
      );
      await self.skipWaiting();
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then(async (keys) => {
      await Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    }),
  );
});

async function networkFirstWithTimeout(request) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NAVIGATION_TIMEOUT_MS);
  try {
    const response = await fetch(request, { signal: controller.signal });
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
      await cache.put("./index.html", response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request, { ignoreSearch: true })
      || await caches.match("./index.html")
      || await caches.match("./");
    if (cached) return cached;
    return Response.error();
  } finally {
    clearTimeout(timer);
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const networkPromise = fetch(request).then(async (response) => {
    if (response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  }).catch(() => cached);
  return cached || networkPromise;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isIndexPath = url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
  if (request.mode === "navigate" || isIndexPath) {
    event.respondWith(networkFirstWithTimeout(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
