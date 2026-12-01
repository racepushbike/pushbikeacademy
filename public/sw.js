// Minimal service worker to enable PWA installation without caching dynamic auth/API routes
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Pass through network requests directly so Supabase & Next.js RSC stay fresh
});
