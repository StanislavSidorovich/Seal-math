// Players and progress: storage, save versions and migrations, the shape of a
// new save (defaultState), the running game's state, autosave, backups.

// ═══════════════════════════════════════════════════════════════
// SPRINT 3 — PROFILE SYSTEM + LEARNING MODE
// ═══════════════════════════════════════════════════════════════
const SAVE_KEY        = "sausage-arctic-math-save-v1";  // legacy (migration)
const PROFILES_KEY    = "sausage-profiles-v1";
const DAMAGED_KEY     = "sausage-profiles-damaged";     // raw text of a profile list we could not read in full
const ACTIVE_KEY      = "sausage-active-profile";
const APP_LANG_KEY    = "sausage-app-lang";
const MAX_PROFILES    = 20;

// Version of the SAVED DATA, not of the game: raise it only when the meaning of
// something already saved changes, and add the step to MIGRATIONS. A plain new
// field needs only a default in defaultState(). Saves up to 2.6 carry no number
// and count as version 0.
const SAVE_VERSION = 2;

// ─── Profile helpers ──────────────────────────────────────────────────────────
function loadProfiles() {
  let text = null, raw = null;
  try { text = localStorage.getItem(PROFILES_KEY); } catch {}
  if (!text) return null;
  try { raw = JSON.parse(text); } catch { keepDamagedCopy(text); return null; }
  if (raw === null) return null;
  if (!Array.isArray(raw)) { keepDamagedCopy(text); return null; }
  // An empty list that reads fine means the players were deleted on purpose:
  // returning null here would bring the pre-profile save back from the dead.
  if (raw.length === 0) return raw;
  const list = raw.map(repairProfile).filter(Boolean);
  if (list.length !== raw.length || list.some((p, i) => p !== raw[i])) keepDamagedCopy(text);
  return list.length > 0 ? list : null;
}

// The next saveProfiles() overwrites whatever could not be read, so its text is
// put aside first. The earliest copy is never replaced; a later one goes to
// "-last", so repeated damage cannot fill the storage.
function keepDamagedCopy(text) {
  try {
    const first = localStorage.getItem(DAMAGED_KEY);
    if (first === text) return;
    localStorage.setItem(first === null ? DAMAGED_KEY : DAMAGED_KEY + "-last", text);
  } catch {}
}

// One damaged profile must not take the others down. A good profile comes back
// as the same object; a repairable one as a new object; anything else as null.
function repairProfile(p) {
  if (!isPlainObject(p)) return null;
  const fix = {};
  if (typeof p.id !== "string" || !p.id) fix.id = typeof p.id === "number" ? String(p.id) : newProfileId();
  if (typeof p.name !== "string")  fix.name  = "Player";
  if (typeof p.emoji !== "string") fix.emoji = "🦭";
  if (!isPlainObject(p.state))     fix.state = {};
  return Object.keys(fix).length ? { ...p, ...fix } : p;
}

function saveProfiles(profiles) {
  if (movedSinceLoad()) return;   // js/move.js
  try { localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles)); } catch {}
}

function getActiveProfileId() {
  try { return localStorage.getItem(ACTIVE_KEY) || null; } catch { return null; }
}

function setActiveProfileId(id) {
  try { localStorage.setItem(ACTIVE_KEY, id); } catch {}
}

function newProfileId() { return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

function createProfile(name, emoji) {
  return {
    id:        newProfileId(),
    name:      name || "Player",
    emoji:     emoji || "🦭",
    createdAt: Date.now(),
    lastPlayed:Date.now(),
    lang:      currentLang,   // inherit the language chosen on the profile screen
    state:     defaultState()
  };
}

// Migrate old single save → first profile
function migrateOldSave() {
  try {
    const oldState = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!isPlainObject(oldState)) return null;
    const profile = createProfile("Player 1", "🦭");
    profile.state = loadProfileState({ state: oldState });
    return profile;
  } catch { return null; }
}

// ─── Profiles state ───────────────────────────────────────────────────────────
let profiles = [];
let activeProfileId = null;

function initProfiles() {
  let loaded = loadProfiles();
  if (!loaded) {
    // Try migration
    const migrated = migrateOldSave();
    if (migrated) {
      profiles = [migrated];
    } else {
      // Brand new install — show profile screen with no profiles, let user create
      profiles = [];
    }
    saveProfiles(profiles);
  } else {
    profiles = loaded;
  }
  activeProfileId = getActiveProfileId();
  // Validate active ID still exists
  if (!profiles.find(p => p.id === activeProfileId)) activeProfileId = null;
}

function getActiveProfile() {
  return profiles.find(p => p.id === activeProfileId) || null;
}

function switchToProfile(id) {
  // Save current state back first
  const curr = getActiveProfile();
  if (curr) {
    curr.state = state;
    curr.lastPlayed = Date.now();
    curr.lang = currentLang;
    saveProfiles(profiles);
  }
  activeProfileId = id;
  setActiveProfileId(id);
  const prof = getActiveProfile();
  if (!prof) return;
  state = loadProfileState(prof);
  currentLang = prof.lang || "en";
  selectedWorld = Math.min(state.unlockedWorld, worlds.length - 1);
  parentGateVerified = false; // re-lock the Parent tab for the newly active player
}

// ─── Save versions ───────────────────────────────────────────────────────────
// Every saved state — a profile being opened, the pre-profile single save, an
// imported backup — goes through loadProfileState():
//   migrateState → setUnknownAside → cleanState → defaults.
// MIGRATIONS[v] turns version v into v + 1. A step gets raw data of any quality,
// returns a new object, never throws, and changes nothing when run twice.
const MIGRATIONS = [
  // 0 → 1: saves from before the welcome slides never recorded that the child
  // had passed them. Anyone with progress has.
  s => (s.solved !== undefined && typeof s.onboarded !== "boolean") ? { ...s, onboarded:true } : s,
  // 1 → 2: up to 2.0 `equipped` was keyed by item type { costume, accessory,
  // pet }; since 2.1 it is keyed by body zone. `pet` is the same in both.
  s => {
    const eq = s.equipped;
    if (!isPlainObject(eq) || !("costume" in eq || "accessory" in eq)) return s;
    return { ...s, equipped: placeOutfit([eq.costume, eq.accessory, ...EQUIP_ZONES.map(z => eq[z])]) };
  },
];

function migrateState(saved) {
  let s = isPlainObject(saved) ? { ...saved } : {};
  const from = Number.isInteger(s.saveVersion) && s.saveVersion >= 0 ? s.saveVersion : 0;
  for (let v = from; v < SAVE_VERSION; v++) s = MIGRATIONS[v](s);
  s.saveVersion = Math.max(from, SAVE_VERSION);   // a newer save keeps its number
  return s;
}

const kindOf = v => Array.isArray(v) ? "array" : v === null ? "null" : typeof v;

// A save can know things this code does not: a newer version's island, friend
// or shop item, or one that is not sold any more. The game cannot draw them, so
// they wait in `setAside` and return by themselves in a version that can.
function setUnknownAside(saved) {
  const s     = { ...saved };
  const base  = defaultState();
  const was   = isPlainObject(s.setAside) ? s.setAside : {};
  const aside = {};
  delete s.setAside;

  // Whole fields a newer version stores in another shape.
  const fields = isPlainObject(was.fields) ? { ...was.fields } : {};
  Object.keys(fields).forEach(key => {
    if (key in base && kindOf(fields[key]) === kindOf(base[key])) { s[key] = fields[key]; delete fields[key]; }
  });
  if (s.saveVersion > SAVE_VERSION) {
    Object.keys(base).forEach(key => {
      const v = s[key];
      if (v === undefined || v === null || key === "activeTrip" || kindOf(v) === kindOf(base[key])) return;
      if (typeof base[key] === "number" && typeof v === "string" && Number.isFinite(Number(v))) return;
      fields[key] = v;
      delete s[key];
    });
  }
  if (Object.keys(fields).length) aside.fields = fields;

  const known = { buildings:buildings.length, animals:animals.length, shop:shop.length,
    achievements:achievementNames.length, decorations:decorations.length };
  Object.entries(known).forEach(([key, count]) => {
    if (Array.isArray(was[key])) s[key] = [...(Array.isArray(s[key]) ? s[key] : []), ...was[key]];
    if (!Array.isArray(s[key])) return;
    const unknown = [...new Set(s[key])].filter(n => Number.isInteger(n) && n >= count);
    if (unknown.length) aside[key] = unknown;
    s[key] = s[key].filter(n => !unknown.includes(n));
  });

  const island = Math.max(...[s.unlockedWorld, was.unlockedWorld].filter(Number.isInteger));
  if (island > worlds.length - 1) aside.unlockedWorld = island;
  if (Number.isInteger(was.unlockedWorld)) s.unlockedWorld = island;   // cleanState() caps it

  if (isPlainObject(s.equipped) || isPlainObject(was.equipped)) {
    const worn = { ...(isPlainObject(s.equipped) ? s.equipped : {}) };
    Object.entries(isPlainObject(was.equipped) ? was.equipped : {}).forEach(([zone, id]) => {
      if (worn[zone] === null || worn[zone] === undefined) worn[zone] = id;
    });
    const unknown = Object.entries(worn).filter(([zone, id]) =>
      Number.isInteger(id) && id >= 0 && !(EQUIP_ZONES.includes(zone) && shop.some(i => i.id === id)));
    if (unknown.length) aside.equipped = Object.fromEntries(unknown);
    s.equipped = worn;                                                 // normalizeEquipped() drops the unknown
  }

  if (Object.keys(aside).length) s.setAside = aside;
  return s;
}

// A saved state from an old version or a hand-edited backup: every field of the
// wrong kind is dropped (the default takes its place), everything else is kept.
function cleanState(saved) {
  const raw  = isPlainObject(saved) ? { ...saved } : {};
  const base = defaultState();
  const newer = raw.saveVersion > SAVE_VERSION;
  const num  = v => {
    const n = typeof v === "string" && v.trim() ? Number(v) : v;
    return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const numbers = (obj, template) => {
    const out = { ...template };
    if (!isPlainObject(obj)) return out;
    Object.entries(obj).forEach(([k, v]) => {
      if (typeof template[k] === "string" || Array.isArray(template[k]) || typeof template[k] === "boolean") {
        if (typeof v === typeof template[k] && Array.isArray(v) === Array.isArray(template[k])) out[k] = v;
      } else if (num(v) !== undefined) out[k] = num(v);
      else if (newer && !(k in template) && Object.keys(template).length) out[k] = v;   // a newer version's detail
    });
    return out;
  };
  Object.entries(base).forEach(([key, def]) => {
    if (!(key in raw) || key === "equipped" || key === "activeTrip") return;
    const v = raw[key];
    if (typeof def === "number") { if (num(v) === undefined) delete raw[key]; else raw[key] = num(v); }
    else if (Array.isArray(def)) { if (!Array.isArray(v)) delete raw[key]; }
    else if (isPlainObject(def)) { if (!isPlainObject(v)) delete raw[key]; }
    else if (typeof v !== typeof def) delete raw[key];
  });
  const ids = (list, max) => [...new Set((list || []).map(Number))].filter(n => Number.isInteger(n) && n >= 0 && n < max);
  if (raw.buildings)    raw.buildings    = ids(raw.buildings, buildings.length);
  if (raw.animals)      raw.animals      = ids(raw.animals, animals.length);
  if (raw.shop)         raw.shop         = ids(raw.shop, shop.length);
  if (raw.achievements) raw.achievements = ids(raw.achievements, achievementNames.length);
  if (raw.decorations)  raw.decorations  = ids(raw.decorations, decorations.length);
  if (raw.unlockedWorld !== undefined) raw.unlockedWorld = Math.min(Math.floor(raw.unlockedWorld), worlds.length - 1);
  if (raw.level !== undefined) raw.level = Math.max(1, Math.floor(raw.level));
  if (raw.missions)    raw.missions    = numbers(raw.missions, {});
  if (raw.animalFeeds) raw.animalFeeds = numbers(raw.animalFeeds, {});
  if (raw.miniOpens)   raw.miniOpens   = numbers(raw.miniOpens, {});   // how often each mini-game was opened
  if (raw.miniPlays)   raw.miniPlays   = numbers(raw.miniPlays, {});   // and played to the end
  if (raw.miniLevels)  raw.miniLevels  = numbers(raw.miniLevels, {});  // the speed last chosen: 0, 1, 2
  if (raw.miniRounds)  raw.miniRounds  = numbers(raw.miniRounds, {});  // finished rounds of the games of js/mini-round.js
  if (raw.streak)      raw.streak      = numbers(raw.streak, base.streak);
  if (raw.daily)       raw.daily       = numbers(raw.daily, base.daily);
  raw.topics = Object.fromEntries(Object.keys({ ...base.topics, ...(isPlainObject(raw.topics) ? raw.topics : {}) })
    .map(t => [t, numbers(raw.topics?.[t], { correct:0, wrong:0, time:0, fast:0 })]));
  // speak() reads these as lists of recent lines.
  if (raw.dialogueHistory) raw.dialogueHistory =
    Object.fromEntries(Object.entries(raw.dialogueHistory).filter(([, lines]) => Array.isArray(lines)));
  // A mission can hold another one, left half-way, to be offered again later;
  // that one is started just like the first, so it is checked just the same.
  const cleanTrip = saved_ => {
    if (!isPlainObject(saved_)) return null;
    const [world, mission, solved, needed] = ["world","mission","solved","needed"].map(k => num(saved_[k]));
    if (!worlds.some(w => w.id === world) || ![0, 1, 2, 3, 4].includes(mission) || solved === undefined || !(needed > 0)) return null;
    const out = {
      ...saved_, world, mission, solved, needed,
      correct:  num(saved_.correct)  ?? 0,
      mistakes: num(saved_.mistakes) ?? 0,
      combo:    num(saved_.combo)    ?? 0,
      stormIntensity: Math.min(100, num(saved_.stormIntensity) ?? 100),
      earned: numbers(saved_.earned, { fish:0, coins:0, stars:0 }),
    };
    if ("held" in out) out.held = cleanTrip(out.held);
    return out;
  };
  raw.activeTrip = cleanTrip(raw.activeTrip);
  return raw;
}

// The second friend of an island (worlds[].bonusAnimal) comes for all five of
// its missions. Which of them a save has earned and does not have yet: a save
// from before these friends, or a restored backup, gets them on load.
function bonusFriendsDue(saved) {
  const have = Array.isArray(saved?.animals) ? saved.animals.map(Number) : [];
  return worlds.filter(w => w.bonusAnimal !== undefined && !have.includes(w.bonusAnimal)
    && Number(saved?.missions?.[`w${w.id}`]) >= 5).map(w => w.bonusAnimal);
}

function loadProfileState(profile) {
  const base = defaultState();
  const raw  = cleanState(setUnknownAside(migrateState(profile.state)));
  const merged = { ...base, ...raw };
  merged.topics   = { ...base.topics,   ...(raw.topics   || {}) };
  Object.keys(base.topics).forEach(t => merged.topics[t] = { ...base.topics[t], ...(raw.topics||{})[t] });
  merged.streak   = { ...base.streak,   ...(raw.streak   || {}) };
  merged.daily    = { ...base.daily,    ...(raw.daily    || {}) };
  merged.equipped = normalizeEquipped(raw.equipped);
  merged.missions = { ...base.missions, ...(raw.missions || {}) };
  if (!merged.dailySpecial) merged.dailySpecial = dailySpecialName();
  // P13: startedAt is a runtime checkpoint ("when did THIS session begin"),
  // not something meant to survive a save/reload. Without this reset, a
  // profile reopened a day later would compute its first elapsed-time as
  // the entire gap since it was last closed, and silently fold that whole
  // gap into Time Played — this, not just backgrounded tabs, is the main
  // reason that stat could read in the thousands of minutes.
  merged.startedAt = Date.now();
  merged.animals = [...merged.animals, ...bonusFriendsDue(merged)];
  return merged;
}

// ─── State ───────────────────────────────────────────────────────────────────
let state = defaultState();
let selectedWorld = 0;
let currentProblem = null;
let trip = { active:false, world:0, mission:0, solved:0, needed:3, correct:0, daily:false, mistakes:0, stormIntensity:100, combo:0 };
let miniGameTimer = null;
let parentGateVerified = false; // re-armed each app load and on profile switch
let parentGateAnswer = null;
let _onPlayersScreen = false; // nobody is playing: no music, no play time
let _pageActive = true; // P13: tracks whether the tab/window is actually in front of the player

function defaultState() {
  const topics = {};
  ["add10","add20","sub20","add100","sub100","carryBorrow","multiply","divide","mixed","missing","patterns","logic","equations","word","adaptive","add3","brackets","orderOfOps","fractions",
   "twoStep","advEquations","reverseMul","fracCompare"]
    .forEach(t => topics[t] = { correct:0, wrong:0, time:0, fast:0 });
  return {
    saveVersion:SAVE_VERSION,
    fish:0, coins:0, stars:0, xp:0, level:1, unlockedWorld:0,
    solved:0, correct:0, wrong:0, timePlayed:0, startedAt:Date.now(),
    topics, buildings:[], animals:[], shop:[], achievements:[], decorations:[],
    muted:false, volume:1.0, music:true, voice:true, streak:{ count:0, last:"", days:[], freezeTokens:1, longestStreak:0 }, daily:{ date:"", solved:0, claimed:false },
    hintsUsed:0, perfectTrips:0, missions:{}, equipped:{ head:null, face:null, neck:null, back:null, pet:null },
    miniGamesPlayed:0, miniOpens:{}, miniPlays:{}, miniLevels:{}, miniRounds:{}, rareTreasures:0, visitors:[], specialCosmetics:[],
    dialogueHistory:{}, dailySpecial:"", doubleRewardsUntil:0, mysteryVisits:0, animalFeeds:{},
    onboarded: false, tourDone: false, gameVersion: GAME_VERSION, guardianCrowned:false,
    comeBack: [],   // problems missed twice, see js/explain.js
    activeTrip: null
  };
}

function loadState() { return defaultState(); } // legacy shim — not used after profile init

let _saveTimer = null;
function save(immediate = false) {
  // P13: previously this always added wall-clock time since the last save,
  // so "Time Played" kept growing even with the tab backgrounded or the
  // window unfocused (e.g. a phone left on the lock screen with the PWA
  // still "open"). Now it only accumulates while the page is actually the
  // active, visible thing — see pauseTimeTracking()/resumeTimeTracking().
  const playing = !_onPlayersScreen;
  if (_pageActive && playing) {
    state.timePlayed += Math.floor((Date.now() - state.startedAt) / 1000);
    state.startedAt = Date.now();
  }
  const curr = getActiveProfile();
  if (curr) {
    curr.state = state;
    if (playing) curr.lastPlayed = Date.now();
    curr.lang = currentLang;
  }
  if (immediate) {
    if (_saveTimer) { clearTimeout(_saveTimer); _saveTimer = null; }
    saveProfiles(profiles);
    return;
  }
  if (_saveTimer) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    saveProfiles(profiles);
    _saveTimer = null;
  }, 600);
}

let _autoSaveInterval = null;
function startTimer() {
  if (_autoSaveInterval) clearInterval(_autoSaveInterval);
  _autoSaveInterval = setInterval(() => { save(true); renderDashboard(); }, 30000);
}

// P13: pause/resume the "Time Played" clock based on whether the tab is
// actually visible and focused, instead of counting wall-clock time
// unconditionally. Flushes whatever time accrued while active before
// freezing, and restarts the clock fresh on return (the hidden/unfocused
// span itself is never counted).
function pauseTimeTracking() {
  if (!_pageActive) return;
  if (!_onPlayersScreen) state.timePlayed += Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
  _pageActive = false;
  save(true);
}

function resumeTimeTracking() {
  if (_pageActive) return;
  _pageActive = true;
  state.startedAt = Date.now();
}

let _timeTrackingBound = false;
function attachTimeTracking() {
  if (_timeTrackingBound) return;
  _timeTrackingBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseTimeTracking(); else resumeTimeTracking();
  });
  window.addEventListener("blur",  pauseTimeTracking);
  window.addEventListener("focus", resumeTimeTracking);
}

// ─── Parent tools ─────────────────────────────────────────────────────────────
function exportProgress() {
  const prof = getActiveProfile();
  const json = JSON.stringify({ profile: prof, state });
  $("saveBox").value = json;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(json).then(()=>toast(t("progressExported"))).catch(()=>toast(t("progressExportedFallback")));
  } else {
    toast(t("progressExportedFallback"));
  }
}

function importProgress() {
  try {
    const raw = JSON.parse($("saveBox").value);
    if (!raw || typeof raw !== "object") throw new Error("Invalid save");
    // Support both old single-state format and new profile format
    const imported = raw.state || raw;
    // Something with no progress in it is not a save, and must not wipe one.
    if (!isPlainObject(imported) ||
        !["solved","fish","coins","stars","level","missions","topics"].some(k => k in imported)) {
      throw new Error("Invalid save");
    }
    state = loadProfileState({ state: imported });
    state.activeTrip = null;
    closeRunningGame();
    const curr = getActiveProfile();
    if (curr) { curr.state = state; saveProfiles(profiles); }
    selectedWorld = Math.min(state.unlockedWorld, worlds.length-1);
    renderMap(); renderAll();
    toast(t("progressImported"));
  } catch {
    toast(t("importFailed"));
  }
}
