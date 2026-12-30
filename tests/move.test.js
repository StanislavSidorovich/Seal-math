// The move from seal.simexio.com to math.simexio.com: the real page left at the
// old address (seal-redirect/) builds the address, the real game receives it.

const vm = require("vm");
const fs = require("fs");
const path = require("path");
const { createGame, ROOT } = require("./harness");
const { check } = require("./lib");

const PROFILES = "sausage-profiles-v1", ACTIVE = "sausage-active-profile", LANG = "sausage-app-lang";
const PAGE = fs.readFileSync(path.join(ROOT, "seal-redirect/public/index.html"), "utf8");
const STUB = PAGE.match(/<script>([\s\S]*)<\/script>/)[1];

function storage(data = {}) {
  const m = new Map(Object.entries(data).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  return {
    getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null,
    get length() { return m.size; }, dump: () => JSON.stringify([...m]),
  };
}

// The old address: what it sends the visitor to, and what it removed.
async function leave(ls, search = "", hostname = "seal.simexio.com") {
  const done = { url: null, unregistered: 0, cachesLeft: null, manual: [] };
  const names = new Set(["sausage-seal-v26", "other-game-v1"]);
  const element = () => ({ appendChild(c) { done.manual.push(c); } });
  await new Promise(finish => {
    const sandbox = {
      localStorage: ls, JSON, Promise, encodeURIComponent, String, setTimeout: (f, ms) => setTimeout(() => { f(); }, Math.min(ms, 20)),
      location: { search, hostname, replace: url => { done.url = url; finish(); } },
      navigator: { serviceWorker: { getRegistrations: async () => [{ unregister: async () => { done.unregistered++; } }] } },
      caches: { keys: async () => [...names], delete: async n => names.delete(n) },
      document: { getElementById: () => element(), createElement: () => element() },
    };
    sandbox.window = sandbox;
    vm.runInNewContext(STUB, sandbox);
    setTimeout(finish, 60);
  });
  done.cachesLeft = [...names];
  return done;
}

// The new address: the game starts on `ls` with this fragment.
function arrive(ls, url, hostname = "math.simexio.com") {
  const at = url === null ? { hash: "" } : new URL(url);
  const g = createGame({ scripts: [] });
  let cleared = null, reloads = 0;
  const own = g.sandbox.localStorage;
  own.clear();
  for (let i = 0; i < ls.length; i++) own.setItem(ls.key(i), ls.getItem(ls.key(i)));
  Object.assign(g.sandbox.window, {
    location: { hash: at.hash, hostname, pathname: at.pathname || "/", search: at.search || "", reload: () => { reloads++; } },
    history: { replaceState: (a, b, to) => { cleared = to; } },
  });
  g.sandbox.decodeURIComponent = decodeURIComponent;
  const { SCRIPTS } = require("./harness");
  for (const f of SCRIPTS) vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), g.sandbox, { filename: f });
  return {
    ls: own, cleared, run: g.run,
    get reloads() { return reloads; },
    players: () => JSON.parse(own.getItem(PROFILES) || "null"),
  };
}

const player = (id, name, state, extra = {}) => ({ id, name, emoji: "🦭", lastPlayed: 1, lang: "ru", state: { saveVersion: 2, ...state }, ...extra });
const link = keys => `https://math.simexio.com/#move=${encodeURIComponent(JSON.stringify({ v: 1, k: keys }))}`;

module.exports = (async () => {
  // Nothing saved.
  const empty = await leave(storage({ "kk-other": "1" }), "?proto=bay");
  check("move empty: just goes over, keeping the query", empty.url === "https://math.simexio.com/?proto=bay", empty.url);
  check("move: the old worker and only the game's cache go", empty.unregistered === 1 && empty.cachesLeft.join() === "other-game-v1");
  const fresh = arrive(storage(), empty.url);
  check("move empty: a new game, no players", fresh.players().length === 0);

  const pages = await leave(storage({ [LANG]: "ru" }), "", "stanislavsidorovich.github.io");
  check("move: the page does nothing on another address", pages.url === null && pages.unregistered === 0 && pages.cachesLeft.length === 2);

  // One player, then several.
  const masha = player("a1", "Маша", { solved: 12, coins: 7, level: 2, shop: [1] });
  const tom = player("b2", "Tom 🐧", { solved: 3 });
  const old = storage({ [PROFILES]: [masha, tom], [ACTIVE]: "b2", [LANG]: "ru", "sh.other": "x" });
  const before = old.dump();
  const gone = await leave(old);
  check("move: the data is in the fragment only", gone.url.startsWith("https://math.simexio.com/#move=") && !gone.url.includes("?"));
  check("move: nothing is deleted or changed at the old address", old.dump() === before);
  const got = arrive(storage(), gone.url);
  check("move: both players arrive as they were", JSON.stringify(got.players()) === JSON.stringify([masha, tom]), JSON.stringify(got.players()));
  check("move: active player and language arrive", got.ls.getItem(ACTIVE) === "b2" && got.ls.getItem(LANG) === "ru");
  check("move: only sausage keys arrive", got.ls.getItem("sh.other") === null);
  check("move: the fragment leaves the address bar", got.cleared === "/", got.cleared);
  check("move: the game opens the moved player", got.run("loadProfileState(profiles.find(p => p.id === 'a1')).coins") === 7);

  // Again, from the same bookmark.
  const again = arrive(got.ls, gone.url);
  check("move twice: nothing changes", again.players().length === 2 && again.ls.getItem(PROFILES) === got.ls.getItem(PROFILES));
  const played = storage({ [PROFILES]: [{ ...masha, state: { ...masha.state, solved: 20, coins: 0, shop: [1, 2] } }], "sausage-moved-v1": got.ls.getItem("sausage-moved-v1") });
  const back = arrive(played, gone.url);
  check("move twice: progress made here stays", back.players().length === 1 && back.players()[0].state.solved === 20);
  check("move twice: a player deleted here does not return", !back.players().some(p => p.id === "b2"));

  // Progress already at the new address.
  const newKid = player("c3", "Аня", { solved: 5 });
  const mixed = arrive(storage({ [PROFILES]: [newKid], [ACTIVE]: "c3", [LANG]: "en" }), gone.url);
  check("move onto progress: everybody is there", mixed.players().map(p => p.id).join() === "c3,a1,b2");
  check("move onto progress: active player and language stay", mixed.ls.getItem(ACTIVE) === "c3" && mixed.ls.getItem(LANG) === "en");

  const twin = state => arrive(storage({ [PROFILES]: [player("a1", "Маша", state)] }), link({ [PROFILES]: JSON.stringify([masha]) })).players();
  const further = twin({ solved: 30, coins: 1, level: 3, shop: [1, 2] });
  check("move same player: the fuller one here stays", further.length === 1 && further[0].state.solved === 30);
  const behind = twin({ solved: 2 });
  check("move same player: the fuller one arriving wins", behind.length === 1 && behind[0].state.solved === 12 && behind[0].state.coins === 7);
  const split = twin({ solved: 40, shop: [3] });
  check("move same player: two different games are both kept", split.length === 2 && split[0].state.solved === 40 && split[1].state.solved === 12 && split[1].name === "Маша 2" && split[0].id !== split[1].id);

  // The single save from before there were players.
  const single = arrive(storage(), (await leave(storage({ "sausage-arctic-math-save-v1": { solved: 8 } }))).url);
  check("move single save: becomes a player", single.players().length === 1 && single.players()[0].state.solved === 8);

  // Broken data.
  const mine = storage({ [PROFILES]: [newKid] });
  for (const bad of ["#move=%E0%A4%A", "#move=notjson", "#move=null", "#move=" + encodeURIComponent('{"v":9,"k":{}}'),
    "#move=" + encodeURIComponent('{"v":1,"k":[1]}'), "#move=" + "1".repeat(1000001)]) {
    const g = arrive(mine, "https://math.simexio.com/" + bad);
    check(`move broken ${bad.slice(0, 30)}: ignored, fragment cleared`, g.players().length === 1 && g.cleared === "/");
  }
  const foreign = arrive(storage(), link({ evil: "1", "sausage-app-lang": 5, [PROFILES]: JSON.stringify([null, 4, masha]) }));
  check("move: foreign keys, wrong types and junk entries are dropped", foreign.ls.getItem("evil") === null && foreign.ls.getItem(LANG) === null && foreign.players().length === 1);
  const torn = arrive(mine, link({ [PROFILES]: "[{broken" }));
  check("move damaged old list: players here stay, the text is kept", torn.players()[0].id === "c3" && torn.ls.getItem("sausage-profiles-damaged") === "[{broken");
  const tornHere = arrive(storage({ [PROFILES]: "[{broken" }), link({ [PROFILES]: JSON.stringify([masha]) }));
  check("move onto a damaged list: players arrive, the text is kept", tornHere.players()[0].id === "a1" && tornHere.ls.getItem("sausage-profiles-damaged") === "[{broken");

  check("move: another host takes nothing", arrive(storage(), gone.url, "stanislavsidorovich.github.io").players().length === 0);

  // A tab that was open while the players arrived elsewhere must not write them away.
  const open = arrive(mine, null);
  open.ls.setItem(PROFILES, JSON.stringify([newKid, masha]));
  open.ls.setItem("sausage-moved-v1", '["a1"]');
  open.run("saveProfiles(profiles)");
  check("move: an older open tab reloads instead of saving over", open.players().length === 2 && open.reloads === 1);

  // Too much for an address.
  const huge = await leave(storage({ [PROFILES]: [player("a1", "Маша", { dialogueHistory: { x: ["я".repeat(200000)] } })] }));
  check("move too large: stays and offers the text to copy", huge.url === null && huge.manual.length >= 4);

  // The farewell service worker.
  const on = {}, names = new Set(["sausage-seal-v26", "other-v1"]), log = [];
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "seal-redirect/public/sw.js"), "utf8"), {
    Promise, caches: { keys: async () => [...names], delete: async n => names.delete(n) },
    self: {
      addEventListener: (t, f) => { on[t] = f; }, skipWaiting: () => log.push("skip"),
      registration: { unregister: async () => log.push("unregister") },
      clients: { matchAll: async () => [{ url: "u", navigate: async u => log.push("navigate " + u) }] },
    },
  });
  on.install({});
  const waits = [];
  on.activate({ waitUntil: p => waits.push(p) });
  await Promise.all(waits);
  check("farewell sw: skips waiting, drops the cache, leaves, reloads", log.join() === "skip,unregister,navigate u" && [...names].join() === "other-v1", log.join());
})();
