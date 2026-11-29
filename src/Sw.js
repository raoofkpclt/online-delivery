// Minimal service worker: it makes the site installable and nothing more.
// It caches nothing and does not touch requests, so people always get the latest version
// and Firebase keeps working exactly as before.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});