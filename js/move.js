// Progress carried over from https://seal.simexio.com, the game's old address.
// localStorage belongs to an address, so the page left there (seal-redirect/)
// sends every "sausage-…" key in the URL fragment, which never reaches a server:
//   https://math.simexio.com/#move=<encodeURIComponent({ v:1, k:{ key: text } })>
// Loaded first: it has to run before anything reads the saves.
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

// The players in what arrived; null when there is no readable list.
function movedProfiles(keys) {
  const text = keys["sausage-profiles-v1"];
  if (text !== undefined) {
    const list = movedParse(text);
    if (!Array.isArray(list)) return null;
    return list.map((p, i) => movedObject(p) ? { ...p, id: String(p.id || `seal-${i}`) } : null).filter(Boolean);
  }
  // A visitor who has not opened the game since before there were players.
  const single = movedParse(keys["sausage-arctic-math-save-v1"]);
  return movedObject(single) ? [{ id: "seal-single", name: "Player 1", emoji: "🦭", state: single }] : null;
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

  Object.entries(keys).forEach(([key, value]) => {
    if (key === "sausage-profiles-v1" || key.startsWith("sausage-profiles-damaged")) return;
    if (movedRead(key) === null) localStorage.setItem(key, value);
  });
}

// Reads the fragment, clears it from the address bar, merges. Anything that
// is not what seal-redirect/ sends is ignored; the game starts either way.
function importMovedProgress() {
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

importMovedProgress();
try { movedSeen = localStorage.getItem(MOVE_DONE_KEY); } catch {}
