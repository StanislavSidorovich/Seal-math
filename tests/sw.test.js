// The service worker: the offline copy must always be one complete version.
// Runs the real sw.js against a small in-memory network and cache.

const vm = require("vm");
const fs = require("fs");
const path = require("path");
const { ROOT } = require("./harness");
const { check } = require("./lib");

const ORIGIN = "https://game.test";
const BASE = ORIGIN + "/app/";

function worker(edit = s => s) {
  const stores = new Map(), on = {}, asked = [];
  const net = { online: true, version: "old", broken: new Set(), hang: new Set(), status: {} };
  class Req {
    constructor(url, opts = {}) { this.url = new URL(url, BASE).href; this.method = opts.method || "GET"; this.mode = opts.mode || "no-cors"; this.cache = opts.cache || "default"; }
  }
  const res = (body, status = 200, type = "basic") => ({ body, status, type, ok: status >= 200 && status < 300, clone() { return res(body, status, type); } });
  const fetch = async (req, opts) => {
    const url = new URL(req.url).pathname.replace("/app/", "");
    asked.push({ url, cache: (opts && opts.cache) || req.cache });
    if (net.hang.has(url)) await new Promise(() => {});
    if (!net.online || net.broken.has(url)) throw new TypeError("Failed to fetch");
    return res(`${net.version}:${url}`, net.status[url] || 200);
  };
  const open = async name => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name), key = r => new URL(typeof r === "string" ? r : r.url, BASE).href;
    return {
      match: async r => m.get(key(r)), put: async (r, v) => { m.set(key(r), v); },
      add: async r => { const v = await fetch(r); if (!v.ok) throw new TypeError("bad"); m.set(key(r), v); },
      addAll: async list => {
        const got = await Promise.all(list.map(async r => { const q = r instanceof Req ? r : new Req(r); const v = await fetch(q); if (!v.ok) throw new TypeError("bad"); return [key(q), v]; }));
        got.forEach(([k, v]) => m.set(k, v));
      },
    };
  };
  const self = { location: { href: BASE + "sw.js", origin: ORIGIN }, addEventListener: (t, f) => { on[t] = f; }, skipWaiting() {}, clients: { claim() {} } };
  vm.runInNewContext(edit(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8")), {
    self, URL, Set, Promise, fetch, Request: Req, Response: { error: () => res("network error", 0, "error") },
    setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 20)),
    caches: { open, keys: async () => [...stores.keys()], delete: async k => stores.delete(k) },
  });
  const fire = async (type, event = {}) => {
    const waits = []; let answer;
    on[type]({ ...event, waitUntil: p => waits.push(p), respondWith: p => { answer = p; } });
    const r = answer && await answer;
    await Promise.all(waits);
    return r;
  };
  const get = (url, mode) => fire("fetch", { request: new Req(url, { mode }) });
  const cached = () => [...[...stores.values()][0]].map(([k, v]) => [k.replace(BASE, ""), v.body]);
  return { net, asked, fire, get, cached, stores };
}

module.exports = (async () => {
  const w = worker();
  await w.fire("install");
  const whole = JSON.stringify(w.cached());
  check("sw install: goes past the HTTP cache", w.asked.length > 30 && w.asked.every(a => a.cache === "reload"));
  check("sw install: the whole game is stored", w.cached().length === w.asked.length && w.cached().some(([k]) => k === "js/main.js"));

  // A new version is out and the connection drops after some of its files.
  w.net.version = "new";
  w.net.broken.add("js/saves.js");
  check("sw online: the network comes first", (await w.get("./", "navigate")).body === "new:" && (await w.get("js/core.js")).body === "new:js/core.js");
  await w.get("index.html?proto=bay", "navigate");
  await w.get("js/brand-new.js");
  await w.get("icon-192.png");
  check("sw mid-update: a script that fails comes from the stored copy", (await w.get("js/saves.js")).body === "old:js/saves.js");
  check("sw mid-update: the offline copy is untouched", JSON.stringify(w.cached()) === whole);
  w.net.online = false;
  const page = [await w.get("./", "navigate"), await w.get("js/core.js"), await w.get("js/saves.js"), await w.get("icon-192.png")];
  check("sw offline after it: one version, the old one", page.every(r => r.body.startsWith("old:")), page.map(r => r.body).join());
  check("sw offline: a page with a query opens", (await w.get("./?proto=bay", "navigate")).body === "old:index.html");
  check("sw offline: a missing script is an error, not HTML", (await w.get("js/brand-new.js")).type === "error");

  w.net.online = true;
  w.net.status["js/core.js"] = w.net.status["js/brand-new.js"] = 503;
  check("sw server error: the stored copy is played", (await w.get("js/core.js")).body === "old:js/core.js");
  check("sw server error: with no copy the answer is passed on", (await w.get("js/brand-new.js")).status === 503);
  w.net.status["js/core.js"] = 404;
  check("sw: a 404 is not replaced", (await w.get("js/core.js")).status === 404);
  w.net.status = {};

  // Other pictures are kept as they are seen, but never an error page.
  w.net.online = true;
  w.net.status["b.png"] = 404;
  await w.get("a.png"); await w.get("b.png");
  const names = w.cached().map(([k]) => k);
  check("sw: only good answers are stored", names.includes("a.png") && !names.includes("b.png"));
  check("sw: other sites are left alone", (await w.get("https://other.test/x.png")) === undefined);

  // The music is extra: without it the offline copy is still made.
  const quiet = worker();
  quiet.net.broken.add("audio/music/peaceful.mp3");
  quiet.net.status["audio/music/underwater.mp3"] = 500;
  await quiet.fire("install");
  const kept = quiet.cached().map(([k]) => k);
  check("sw install: missing music does not stop it", kept.includes("js/main.js") && !kept.some(k => k.startsWith("audio/music/")));
  await quiet.get("audio/music/peaceful.mp3").catch(() => {});
  quiet.net.broken.clear();
  await quiet.get("audio/music/peaceful.mp3");
  quiet.net.online = false;
  check("sw: a tune that missed the install is kept once it has played", (await quiet.get("audio/music/peaceful.mp3")).body === "old:audio/music/peaceful.mp3");
  check("sw install: with a good connection the music is stored", w.cached().filter(([k]) => k.startsWith("audio/music/")).length === 2);

  // The voice is extra in the same way.
  const talking = worker(s => s.replace(/VOICE_TO_CACHE = \[[^\]]*\]/, 'VOICE_TO_CACHE = ["./audio/voice/ru/a.mp3", "./audio/voice/ru/b.mp3"]'));
  talking.net.status["audio/voice/ru/a.mp3"] = 404;
  await talking.fire("install");
  const spoken = talking.cached().map(([k]) => k);
  check("sw install: a missing phrase does not stop it, the others are kept", spoken.includes("js/main.js") && spoken.includes("audio/voice/ru/b.mp3") && !spoken.includes("audio/voice/ru/a.mp3"));

  const slow = worker();
  slow.net.hang.add("audio/music/peaceful.mp3");
  await slow.fire("install");
  check("sw install: a download that never ends does not hold the install", slow.cached().some(([k]) => k === "js/main.js"));

  const broken = worker();
  broken.net.broken.add("js/town.js");
  let failed = false;
  try { await broken.fire("install"); } catch { failed = true; }
  check("sw install: one missing file stops it, nothing is stored", failed && broken.cached().length === 0);
})();
