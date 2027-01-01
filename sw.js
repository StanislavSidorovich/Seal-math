// Sausage the Seal — service worker
//
// Strategy: network-first, cache-fallback. The game is under active
// development, so we deliberately do NOT cache-first — that would mean
// every update gets stuck behind a stale cached copy until the cache is
// manually cleared. Instead: always try the network first (so anyone
// online always gets the latest version), and only fall back to the
// cached copy when there's no connection (so it still works offline).
//
// The offline copy is always ONE complete version. The files listed below are
// written to the cache only while a new worker installs, all or nothing, and
// never one by one as the page loads them: the game is many scripts, and a
// connection lost halfway would otherwise leave new files next to old ones.
//
// IMPORTANT, the price of that: bump CACHE_VERSION with EVERY release that
// changes any of these files. Online players get the new files either way, but
// without a bump the offline copy stays at the version it was installed with.
// The activate handler deletes every cache of another version.
const CACHE_VERSION = "v35";
const CACHE_NAME = `sausage-seal-${CACHE_VERSION}`;

// NOTE: cache.addAll() below is all-or-nothing — ONE missing file rejects the
// whole install and the app silently loses offline support. Never add a path
// here before the file actually exists in the deployed root.
const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./styles.css",
  "./styles-mobile.css",
  "./css/laptop.css",
  "./js/move.js",
  "./js/core.js",
  "./js/strings.js",
  "./js/i18n.js",
  "./js/data.js",
  "./js/dialogue.js",
  "./js/problems.js",
  "./js/saves.js",
  "./js/sound-engine.js",
  "./js/audio.js",
  "./js/voice-phrases.js",
  "./js/voice.js",
  "./audio/sfx/coin.wav",
  "./audio/sfx/correct-1.wav",
  "./audio/sfx/correct-2.wav",
  "./audio/sfx/correct-3.wav",
  "./audio/sfx/fish-1.wav",
  "./audio/sfx/fish-2.wav",
  "./audio/sfx/tap.wav",
  "./js/friends.js",
  "./js/seal.js",
  "./js/scenes.js",
  "./js/map.js",
  "./js/mission-scene.js",
  "./js/explain.js",
  "./js/mission.js",
  "./js/rewards.js",
  "./js/town.js",
  "./js/album.js",
  "./js/shop.js",
  "./js/school.js",
  "./js/minigames-art.js",
  "./js/minigames.js",
  "./js/mini-loop.js",
  "./js/mini-round.js",
  "./js/ice-slide.js",
  "./js/shark-tag.js",
  "./js/onboarding.js",
  "./js/parent.js",
  "./js/profiles.js",
  "./js/ui.js",
  "./js/main.js",
  "./js/fishbay.js",
  "./css/fishbay.css",
  "./css/explain.css",
  "./css/town.css",
  "./css/minigames.css",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./sealvert.jpeg",   // title screen, portrait
  "./sealhor.jpeg"     // title screen, landscape
];

// The music is not part of the all-or-nothing list: it is large, and a slow or
// lost connection must not cost the game its offline copy. It is asked for
// after that copy is complete, the worker waits for it only so long, and a tune
// that did not arrive is kept the first time the game plays it (see fetch).
const MUSIC_TO_CACHE = [
  "./audio/music/peaceful.mp3",
  "./audio/music/underwater.mp3"
];
// The voice, on the same terms. scripts/voice.mjs writes this list.
// voice:start
const VOICE_TO_CACHE = [
  "./audio/voice/en/task-0.mp3",
  "./audio/voice/en/task-1.mp3",
  "./audio/voice/en/task-2.mp3",
  "./audio/voice/en/task-3.mp3",
  "./audio/voice/en/task-4.mp3",
  "./audio/voice/en/island-done.mp3",
  "./audio/voice/en/next-1.mp3",
  "./audio/voice/en/next-2.mp3",
  "./audio/voice/en/next-3.mp3",
  "./audio/voice/en/next-4.mp3",
  "./audio/voice/en/next-5.mp3",
  "./audio/voice/en/next-6.mp3",
  "./audio/voice/en/next-7.mp3",
  "./audio/voice/ru/task-0.mp3",
  "./audio/voice/ru/task-1.mp3",
  "./audio/voice/ru/task-2.mp3",
  "./audio/voice/ru/task-3.mp3",
  "./audio/voice/ru/task-4.mp3",
  "./audio/voice/ru/island-done.mp3",
  "./audio/voice/ru/next-1.mp3",
  "./audio/voice/ru/next-2.mp3",
  "./audio/voice/ru/next-3.mp3",
  "./audio/voice/ru/next-4.mp3",
  "./audio/voice/ru/next-5.mp3",
  "./audio/voice/ru/next-6.mp3",
  "./audio/voice/ru/next-7.mp3"
];
// voice:end
const MUSIC_WAIT_MS = 15000;

function cacheMusic(cache) {
  const all = Promise.all([...VOICE_TO_CACHE, ...MUSIC_TO_CACHE].map((url) =>
    cache.add(new Request(url, { cache: "reload" })).catch(() => {})));
  return Promise.race([all, new Promise((done) => setTimeout(done, MUSIC_WAIT_MS))]);
}

const PRECACHED = new Set(ASSETS_TO_CACHE.map((path) => new URL(path, self.location.href).pathname));

self.addEventListener("install", (event) => {
  // "reload" goes past the browser's HTTP cache: GitHub Pages serves with
  // max-age=600, and a copy from there may belong to the previous version.
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE.map((url) => new Request(url, { cache: "reload" })))
        .then(() => cacheMusic(cache)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  // Only handle simple same-origin GET requests — let everything else
  // (POST, cross-origin, etc.) go straight to the network untouched.
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // `cache: "no-cache"` is what makes "network-first" actually mean it for the
  // files that change: a bare fetch() still goes through the browser's HTTP
  // cache, and GitHub Pages serves with max-age=600, so for ten minutes after
  // a deploy the browser could answer from its own cache without ever reaching
  // the network and the player would keep seeing the previous build.
  //
  // Scoped to code and markup ONLY, deliberately. Forcing a revalidation on
  // the artwork too costs a round trip before anything can paint, and the
  // title screen's background is a ~95KB JPEG — on a phone that turns into a
  // visible stretch of empty blue behind the Play button on every single
  // launch, for files that never change anyway. Images keep normal HTTP
  // caching and stay instant.
  const isVolatile =
    event.request.mode === "navigate" ||
    /\.(?:html|js|css|json)$/i.test(url.pathname) ||
    url.pathname.endsWith("/");

  event.respondWith(
    fetch(event.request, isVolatile ? { cache: "no-cache" } : undefined)
      .then((networkResponse) => {
        // Pictures outside the list are kept for offline as they are seen.
        // Pages, code and everything in the list belong to the install step.
        if (!isVolatile && !PRECACHED.has(url.pathname) && networkResponse.ok && networkResponse.type === "basic") {
          const responseCopy = networkResponse.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseCopy)));
        }
        // A broken server or gateway (5xx) is no better than no network: play
        // the stored copy if there is one. A 404 stays what it is.
        if (networkResponse.status >= 500) {
          return fromCache(event.request).then((stored) => stored.type === "error" ? networkResponse : stored);
        }
        return networkResponse;
      })
      .catch(() => fromCache(event.request))
  );
});

// Only this worker's own cache: another version may be installing next to it.
// The page itself stands in for navigations only (e.g. "/?proto=bay"); a script
// answered with HTML would be a syntax error instead of a plain failed load.
async function fromCache(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  if (request.mode === "navigate") return (await cache.match("./index.html")) || Response.error();
  return Response.error();
}
