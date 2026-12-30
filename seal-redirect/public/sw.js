// Farewell service worker for seal.simexio.com. It takes the place of the
// game's worker on devices that have it: deletes the offline copy, removes
// itself and reloads open tabs, which then get the page that moves the saved
// game to math.simexio.com. localStorage is not touched.

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith("sausage-seal-")).map((n) => caches.delete(n)));
    await self.registration.unregister();
    const tabs = await self.clients.matchAll({ type: "window" });
    tabs.forEach((tab) => tab.navigate(tab.url).catch(() => {}));
  })());
});
