// Progress carried over from https://seal.simexio.com, the game's old address.
// localStorage belongs to an address, so the page left there (seal-redirect/)
// sends every "sausage-…" key in the URL fragment, which never reaches a server:
//   https://math.simexio.com/#move=<encodeURIComponent({ v:1, k:{ key: text } })>
// init() calls importMovedProgress() before anything reads the saves.
//
// ANYONE can make such a link, so nothing in it is trusted: every player is
// rebuilt field by field from what the game itself writes (movedCleanProfile).
// A field that does not fit is left out and the game's default takes its place;
// the original stays on the old address. A new field in defaultState() or in a
// nested shape needs its line here, or it does not survive the move.
//
// The old data stays on the old address and arrives again with every visit
// through it, so a merge must be repeatable and must never lose a player:
//   · a save already received (player id + content) is skipped, so a player
//     deleted here does not come back from an old bookmark;
//   · a new player is added next to the ones here;
//   · the same player on both sides: if one side has at least as much of
//     everything that only grows, that one stays; if each has something the
//     other lacks, both stay (the arriving one as "Name 2");
//   · other keys (language, active player…) are taken only where empty here.

const MOVE_PREFIX    = "#move=";
const MOVE_MAX_CHARS = 1000000;              // the same limit as in seal-redirect
const MOVE_DONE_KEY  = "sausage-moved-v1";   // stamps of the saves already received
const MOVE_HOSTS     = ["math.simexio.com", "localhost", "127.0.0.1"];
const MOVE_COUNTERS  = ["solved", "correct", "wrong", "xp", "level", "unlockedWorld", "perfectTrips", "timePlayed"];
const MOVE_SETS      = ["buildings", "animals", "shop", "achievements", "decorations"];

const movedObject = v => !!v && typeof v === "object" && !Array.isArray(v);
const movedParse  = text => { try { return JSON.parse(text); } catch { return undefined; } };
const movedRead   = key => localStorage.getItem(key);

function movedStamp(profile) {
  const text = JSON.stringify(profile.state) || "";
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = (hash * 33 + text.charCodeAt(i)) >>> 0;
  return `${profile.id}:${text.length}:${hash}`;
}

// True when state `a` has everything state `b` has earned.
function movedCovers(a, b) {
  const x = movedObject(a) ? a : {}, y = movedObject(b) ? b : {};
  const n = v => Number(v) || 0;
  const list = v => Array.isArray(v) ? v : [];
  const missions = movedObject(y.missions) ? y.missions : {};
  return MOVE_COUNTERS.every(k => n(x[k]) >= n(y[k]))
    && MOVE_SETS.every(k => list(y[k]).every(item => list(x[k]).includes(item)))
    && Object.keys(missions).every(m => n(x.missions?.[m]) >= n(missions[m]));
}

// ─── What may arrive ─────────────────────────────────────────────────────────
// Each check returns the value, or undefined to leave it out.
const movedNum  = v => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined;
const movedBool = v => typeof v === "boolean" ? v : undefined;
// A position in one of the lists of data.js. Ones this version does not know
// (the pulled Striped Shirt) are kept: saves.js sets them aside, and a number
// cannot carry markup.
const movedIndex = v => Number.isInteger(v) && v >= 0 && v < 1000 ? v : undefined;
const movedMatch = pattern => v => typeof v === "string" && pattern.test(v) ? v : undefined;
const movedWord  = movedMatch(/^[\p{L}\p{N} .,:'\-]{0,40}$/u);     // names of prizes, dates
const movedLine  = v => typeof v === "string" && v.length <= 400 && !/[<>]/.test(v) ? v : undefined;
const movedId    = movedMatch(/^[A-Za-z0-9_-]{1,40}$/);
const movedOneOf = (...values) => v => values.includes(v) ? v : undefined;
const movedList  = (check, max = 500) => v => Array.isArray(v)
  ? v.slice(0, max).map(check).filter(x => x !== undefined) : undefined;
// An object with these fields only.
const movedShape = shape => v => movedObject(v)
  ? Object.fromEntries(Object.keys(v).filter(k => Object.hasOwn(shape, k))
      .map(k => [k, shape[k](v[k])]).filter(([, x]) => x !== undefined))
  : undefined;
// An object with any keys of one pattern.
const movedMap = (pattern, check) => v => movedObject(v)
  ? Object.fromEntries(Object.entries(v).filter(([k]) => pattern.test(k))
      .map(([k, x]) => [k, check(x)]).filter(([, x]) => x !== undefined))
  : undefined;
const movedShapeOf = (keys, check) => movedShape(Object.fromEntries(keys.map(k => [k, check])));

const movedZones = () => movedShapeOf([...EQUIP_ZONES, "body", "costume", "accessory", "pet"],
  v => v === null ? null : movedIndex(v));

function movedTrip(v, inner = false) {
  if (v === null) return null;
  const n = movedNum, b = movedBool;
  return movedShape({
    active:b, world:n, mission:n, solved:n, needed:n, correct:n, daily:b, mistakes:n, stormIntensity:n, combo:n,
    earned: movedShape({ fish:n, coins:n, stars:n }),
    practice:b, finished:b, fromBay:b, proto:b,
    shown: x => movedNum(x) ?? movedBool(x) ?? movedList(movedNum)(x),
    ...(inner ? {} : { held: x => movedTrip(x, true) }),
  })(v);
}

function movedState(v) {
  const base = defaultState();
  const shape = {};
  // Plain numbers and switches: whatever defaultState() says they are.
  Object.entries(base).forEach(([k, def]) => {
    if (typeof def === "number") shape[k] = movedNum;
    else if (typeof def === "boolean") shape[k] = movedBool;
  });
  const lists = { buildings:movedList(movedIndex), animals:movedList(movedIndex), shop:movedList(movedIndex),
    achievements:movedList(movedIndex), decorations:movedList(movedIndex) };
  Object.assign(shape, lists, {
    topics:   movedShapeOf(Object.keys(base.topics), movedShapeOf(["correct","wrong","time","fast"], movedNum)),
    streak:   movedShape({ count:movedNum, last:movedWord, days:movedList(movedWord), freezeTokens:movedNum, longestStreak:movedNum }),
    daily:    movedShape({ date:movedWord, solved:movedNum, claimed:movedBool }),
    missions: movedMap(/^w\d{1,2}$/, movedNum),
    animalFeeds: movedMap(/^\d{1,3}$/, movedNum),
    miniOpens: movedMap(/^[a-z]{1,20}$/, movedNum),   // by the ids of MINI_GAMES
    miniPlays: movedMap(/^[a-z]{1,20}$/, movedNum),
    miniLevels: movedMap(/^[a-z]{1,20}$/, movedNum),
    miniRounds: movedMap(/^[a-z]{1,20}$/, movedNum),
    equipped: movedZones(),
    visitors: movedList(x => movedIndex(x) ?? movedWord(x)),
    specialCosmetics: movedList(movedWord),
    dailySpecial: movedWord,
    gameVersion: movedMatch(/^[\d.]{1,12}$/),
    dialogueHistory: movedMap(/^[A-Za-z]\w{0,30}$/, movedList(movedLine, 100)),
    comeBack: movedList(movedShape({ topic:movedOneOf(...Object.keys(base.topics)), kind:movedLine, text:movedLine,
      answer: x => Number.isFinite(x) ? x : undefined, when:movedOneOf("now","rest","next"), wait:movedNum }), 3),
    activeTrip: x => movedTrip(x),
    setAside: movedShape({ ...lists, unlockedWorld:movedIndex, equipped:movedZones() }),
  });
  return movedShape(shape)(v) || {};
}

// `v` as a player the game could have written itself.
function movedCleanProfile(v, i) {
  const name = typeof v.name === "string"
    ? Array.from(v.name.replace(/[\u0000-\u001f\u007f]/g, "")).slice(0, 40).join("").trim() : "";
  const out = {
    id:    movedId(String(v.id)) && v.id ? String(v.id) : `seal-${i}`,
    name:  name || "Player",
    emoji: PROFILE_EMOJIS.includes(v.emoji) ? v.emoji : "🦭",
  };
  ["createdAt", "lastPlayed"].forEach(k => { if (movedNum(v[k]) !== undefined) out[k] = v[k]; });
  if (movedOneOf("en", "ru")(v.lang)) out.lang = v.lang;
  out.state = movedState(v.state);
  return out;
}

// The other keys that are taken, and what each may hold.
const MOVE_OTHER_KEYS = {
  "sausage-active-profile":        movedId,
  "sausage-app-lang":              movedOneOf("en", "ru"),
  "sausage-proto":                 movedOneOf("bay"),
  // Text the game only ever stores, never reads back.
  "sausage-profiles-damaged":      v => v,
  "sausage-profiles-damaged-last": v => v,
};

// The players in what arrived; null when there is no readable list.
function movedProfiles(keys) {
  const text = keys["sausage-profiles-v1"];
  if (text !== undefined) {
    const list = movedParse(text);
    if (!Array.isArray(list)) return null;
    return list.slice(0, 2 * MAX_PROFILES).map((p, i) => movedObject(p) ? movedCleanProfile(p, i) : null).filter(Boolean);
  }
  // A visitor who has not opened the game since before there were players.
  const single = movedParse(keys["sausage-arctic-math-save-v1"]);
  return movedObject(single) ? [{ id: "seal-single", name: "Player 1", emoji: "🦭", state: movedState(single) }] : null;
}

// One arriving player joins the list, which is changed in place.
function movedJoin(list, incoming) {
  const same = p => movedObject(p) && (p.id === incoming.id || String(p.id).startsWith(`${incoming.id}-seal`));
  const twins = list.filter(same);
  if (!twins.length) { list.push(incoming); return; }
  for (const here of twins) {
    const hereHasAll  = movedCovers(here.state, incoming.state);
    const thereHasAll = movedCovers(incoming.state, here.state);
    if (hereHasAll && !(thereHasAll && incoming.lastPlayed > here.lastPlayed)) return;
    if (thereHasAll) { list[list.indexOf(here)] = { ...incoming, id: here.id, name: here.name }; return; }
  }
  list.push({ ...incoming, id: `${incoming.id}-seal${twins.length}`, name: `${incoming.name || "Player"} ${twins.length + 1}` });
}

// A list that cannot be read is put aside, never written over.
function movedPutAside(text) {
  const slot = movedRead("sausage-profiles-damaged") === null ? "sausage-profiles-damaged" : "sausage-profiles-damaged-last";
  localStorage.setItem(slot, text);
}

function mergeMovedKeys(keys) {
  const arrived = keys["sausage-profiles-v1"];
  const incoming = movedProfiles(keys);
  const hereText = movedRead("sausage-profiles-v1");
  const parsed = hereText ? movedParse(hereText) : [];
  const here = Array.isArray(parsed) ? parsed : null;

  if (incoming === null) {
    // Damaged on the old address: the game knows how to deal with such text.
    if (arrived !== undefined) {
      if (here && here.length === 0) { movedPutAside(arrived); }
      else if (movedRead("sausage-profiles-damaged") !== arrived) movedPutAside(arrived);
    }
  } else {
    const before = movedParse(movedRead(MOVE_DONE_KEY));
    const done = Array.isArray(before) ? before : [];
    const fresh = incoming.filter(p => !done.includes(movedStamp(p)));
    if (fresh.length) {
      if (!here) movedPutAside(hereText);
      const list = here ? [...here] : [];
      fresh.forEach(p => movedJoin(list, p));
      localStorage.setItem("sausage-profiles-v1", JSON.stringify(list));
      // Written after the players: if that failed, the next visit tries again.
      localStorage.setItem(MOVE_DONE_KEY, JSON.stringify([...done, ...fresh.map(movedStamp)].slice(-200)));
    }
  }

  Object.entries(MOVE_OTHER_KEYS).forEach(([key, check]) => {
    if (keys[key] !== undefined && check(keys[key]) !== undefined && movedRead(key) === null) localStorage.setItem(key, keys[key]);
  });
}

// Reads the fragment, clears it from the address bar, merges. Anything that
// is not what seal-redirect/ sends is ignored; the game starts either way.
function importMovedProgress() {
  receiveMoved();
  try { movedSeen = localStorage.getItem(MOVE_DONE_KEY); } catch {}
}

function receiveMoved() {
  const at = window.location;
  if (!at || !String(at.hash || "").startsWith(MOVE_PREFIX) || !MOVE_HOSTS.includes(at.hostname)) return;
  const text = at.hash.slice(MOVE_PREFIX.length);
  try { window.history.replaceState(null, "", at.pathname + at.search); } catch {}
  try {
    if (text.length > MOVE_MAX_CHARS) return;
    const data = JSON.parse(decodeURIComponent(text));
    if (!movedObject(data) || data.v !== 1 || !movedObject(data.k)) return;
    const keys = Object.fromEntries(Object.entries(data.k).filter(([key, value]) =>
      /^sausage-[a-z0-9-]+$/.test(key) && key !== MOVE_DONE_KEY && typeof value === "string"));
    mergeMovedKeys(keys);
  } catch {}
}

// A tab that was open while players arrived in another one still holds the old
// list, and its next autosave would write them away. It reloads instead.
let movedSeen = null;
function movedSinceLoad() {
  try {
    if (localStorage.getItem(MOVE_DONE_KEY) === movedSeen) return false;
    window.location.reload();
    return true;
  } catch { return false; }
}
