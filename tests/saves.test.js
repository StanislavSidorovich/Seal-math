// Saved games: every version that ever shipped must open without losses.
//
// fixtures/old-saves.json holds saves written by the historical game.js files
// themselves (taken from git, played for 13 missions with purchases), not
// shapes typed from memory. "single" is the one exception: no code that wrote
// the pre-profile save is in git, so it is the 1.0 state without the fields
// that came later.

const { createGame, makeElement } = require("./harness");
const { check } = require("./lib");
const SAVES = require("./fixtures/old-saves.json");

const PROFILES = "sausage-profiles-v1", SINGLE = "sausage-arctic-math-save-v1", DAMAGED = "sausage-profiles-damaged";
const clone = v => JSON.parse(JSON.stringify(v));

// A game that has just started on this storage.
// The fixtures were played on this day; the daily challenge and the streak are
// reset on any other, so the game's clock stands here.
const PLAYED_ON = Date.parse("2026-12-30T12:00:00Z");
class FixtureDate extends Date {
  constructor(...args) { super(...(args.length ? args : [PLAYED_ON])); }
  static now() { return PLAYED_ON; }
}

function boot(storage = {}) {
  const g = createGame();
  g.sandbox.Date = FixtureDate;
  const elements = {};
  g.documentStub.getElementById = id => elements[id] || (elements[id] = makeElement());
  const ls = g.sandbox.localStorage;
  ls.clear();
  Object.entries(storage).forEach(([k, v]) => ls.setItem(k, typeof v === "string" ? v : JSON.stringify(v)));
  g.run("initProfiles();");
  g.json = expr => { const s = g.run(`JSON.stringify(${expr})`); return s === undefined ? undefined : JSON.parse(s); };
  g.open = id => g.json(`(() => { activeProfileId = ${JSON.stringify(id)}; state = loadProfileState(getActiveProfile()); return state; })()`);
  g.load = state => g.json(`loadProfileState({ state: ${JSON.stringify(state)} })`);
  g.stored = () => JSON.parse(ls.getItem(PROFILES));
  return Object.assign(g, { ls, elements });
}

const game = boot();
const VERSION = game.run("SAVE_VERSION");

// Fields whose stored value may differ after loading, each checked by itself.
const SPECIAL = ["startedAt", "equipped", "shop", "saveVersion", "setAside"];
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function lost(before, after) {
  return Object.keys(before).filter(k => !SPECIAL.includes(k) && !sameJson(before[k], after[k]));
}

// ── 1. Every historical save opens with everything in it ─────────────────────
const wornNow = { head: 0, face: 6, neck: null, back: null, pet: 7 };   // pirate, goggles, fish
for (const [name, saved] of Object.entries(SAVES)) {
  const single = name === "single";
  const before = single ? saved : saved[0].state;
  const g = boot(single ? { [SINGLE]: saved } : { [PROFILES]: saved });
  const list = g.json("profiles");
  check(`save ${name}: one player`, list.length === 1 && list[0].name === (single ? "Player 1" : "Маша"));
  if (!single) check(`save ${name}: language kept`, list[0].lang === "ru" && list[0].emoji === "🐧");
  const after = g.open(list[0].id);
  const gone = lost(before, after);
  check(`save ${name}: nothing lost`, gone.length === 0, gone.map(k => `${k}: ${JSON.stringify(before[k])} → ${JSON.stringify(after[k])}`).join("; "));
  for (const k of ["coins", "fish", "stars", "level", "animals", "buildings", "achievements", "topics", "missions", "streak", "decorations"]) {
    if (k === "decorations" && single) continue;
    check(`save ${name}: has ${k} to check`, JSON.stringify(before[k]).length > 0 && before[k] !== 0 && !sameJson(before[k], []));
  }
  check(`save ${name}: purchases kept`, sameJson(after.shop, [0, 6, 7]), JSON.stringify(after.shop));
  check(`save ${name}: outfit on body zones`, sameJson(after.equipped, wornNow), JSON.stringify(after.equipped));
  check(`save ${name}: current version, no welcome slides again`, after.saveVersion === VERSION && after.onboarded === true);

  // What the game writes next opens to the same thing.
  g.run("save(true);");
  const again = boot({ [PROFILES]: g.stored() });
  const second = again.open(list[0].id);
  second.startedAt = after.startedAt; second.timePlayed = after.timePlayed;
  check(`save ${name}: save and reopen changes nothing`, sameJson(second, after));
}
check("save 2.6 mid-mission: the mission is still there", SAVES["2.6-trip"][0].state.activeTrip.solved === 2
  && sameJson(game.load(SAVES["2.6-trip"][0].state).activeTrip, SAVES["2.6-trip"][0].state.activeTrip));

// The Striped Shirt was on sale in the web build between 2.4 and 2.5.
{
  const s = game.load(SAVES["2.4-shirt"][0].state);
  check("unsold item: kept aside", sameJson(s.setAside, { shop: [12], equipped: { body: 12 } }), JSON.stringify(s.setAside));
}

// ── Deleted players stay deleted ─────────────────────────────────────────────
// The pre-profile save is still in storage; an empty but readable list means the
// player removed everyone, a damaged one still falls back on the old save.
{
  const g = boot({ [PROFILES]: [], [SINGLE]: SAVES.single });
  check("all players deleted: the old single save stays gone", g.json("profiles").length === 0);
  const again = boot({ [PROFILES]: g.stored(), [SINGLE]: SAVES.single });
  check("all players deleted: still gone at the next start", again.json("profiles").length === 0);
  for (const [name, text] of [["unreadable", "{oops"], ["not a list", "{}"], ["nothing usable in it", "[null, 7]"]]) {
    const d = boot({ [PROFILES]: text, [SINGLE]: SAVES.single });
    check(`player list ${name}: the old single save comes back`, d.json("profiles").map(x => x.name).join() === "Player 1");
  }
}

// ── 2. The migrations themselves ─────────────────────────────────────────────
check("MIGRATIONS has one step per version", game.run("MIGRATIONS.length") === VERSION);
for (const [name, saved] of Object.entries(SAVES)) {
  const s = name === "single" ? saved : saved[0].state;
  check(`migrations twice = once (${name})`, game.run(`(() => {
    const once = migrateState(${JSON.stringify(s)});
    const twice = migrateState({ ...once, saveVersion: 0 });
    return JSON.stringify(once) === JSON.stringify(twice);
  })()`));
}
check("a migration does not touch its argument", game.run(`(() => {
  const s = { solved: 1, equipped: { costume: 0 } }, was = JSON.stringify(s);
  migrateState(s); return JSON.stringify(s) === was; })()`));
for (const junk of [null, undefined, 5, "x", [], {}, { equipped: 7 }, { equipped: { costume: "a", accessory: {} } }, { saveVersion: "9" }, { saveVersion: -3 }, { saveVersion: 1.5 }, { setAside: 4 }, { setAside: { shop: "x", fields: [], equipped: 1, unlockedWorld: "7" } }]) {
  let s = null;
  try { s = game.load(junk); } catch (e) { s = { error: e.message }; }
  check(`junk state ${JSON.stringify(junk)} opens as a playable one`, s.level === 1 && s.saveVersion === VERSION && s.equipped && s.equipped.head === null && Array.isArray(s.shop), JSON.stringify(s).slice(0, 120));
}
check("an empty save still gets the welcome slides", game.load({}).onboarded === false);
check("a new profile is born at the current version", game.json("createProfile('A').state.saveVersion") === VERSION);

// ── 3. A save from a newer version ───────────────────────────────────────────
{
  const newer = clone(SAVES["2.6"][0]);
  Object.assign(newer.state, {
    saveVersion: 99, boat: { hull: 3 }, unlockedWorld: 9,
    shop: [0, 6, 7, 40], animals: [1, 0, 5, 30], buildings: [0, 1, 20],
    equipped: { head: 41, face: 6, neck: null, back: null, pet: 7, tail: 40 },
    visitors: { today: ["Pip"] },
  });
  newer.state.streak.mood = "happy";
  newer.state.topics.geometry = { correct: 4, wrong: 1, time: 9, fast: 0, best: "square" };
  const g = boot({ [PROFILES]: [newer] });
  const s = g.open(newer.id);
  check("newer save: version number kept", s.saveVersion === 99);
  check("newer save: unknown fields kept", sameJson(s.boat, { hull: 3 }) && s.streak.mood === "happy" && s.topics.geometry.best === "square");
  check("newer save: known progress kept", s.coins === newer.state.coins && s.missions.w1 === 5 && s.equipped.face === 6);
  check("newer save: nothing the game cannot draw", s.unlockedWorld === 7 && s.shop.every(i => i < 12) && s.animals.every(i => i < 8)
    && s.equipped.head === null && !("tail" in s.equipped) && Array.isArray(s.visitors));
  let crashed = null;
  try { g.run("checkAchievements(); renderDashboard(); state.coins += 5; save(true);"); } catch (e) { crashed = e.message; }
  check("newer save: the game runs on it", !crashed, crashed);

  // Played here, saved, opened again: still the newer save.
  const g2 = boot({ [PROFILES]: g.stored() });
  const s2 = g2.open(newer.id);
  check("newer save: survives being saved here", s2.saveVersion === 99 && s2.coins === newer.state.coins + 5 && sameJson(s2.boat, { hull: 3 }));
  check("newer save: unknown things still aside", sameJson(s2.setAside, {
    fields: { visitors: { today: ["Pip"] } }, buildings: [20], animals: [30], shop: [40], unlockedWorld: 9, equipped: { head: 41, tail: 40 } }), JSON.stringify(s2.setAside));

  // The version that knows them gets them back.
  g2.run(`while (shop.length < 42) shop.push({ id: shop.length, name: "new", cost: 1, type: "costume", className: "king" });
          while (animals.length < 31) animals.push({ id: animals.length, name: "new" });
          while (buildings.length < 21) buildings.push({ id: buildings.length, name: "new", cost: 1 });
          while (worlds.length < 10) worlds.push({ ...worlds[7], id: worlds.length });
          { const old = defaultState; defaultState = () => ({ ...old(), visitors: {} }); }`);
  const back = g2.load(g2.stored()[0].state);
  check("a version that knows them takes them back", back.shop.includes(40) && back.animals.includes(30) && back.buildings.includes(20)
    && back.unlockedWorld === 9 && back.equipped.head === 41 && sameJson(back.visitors, { today: ["Pip"] }), JSON.stringify(back.setAside));
}

// ── 4. Damaged storage ───────────────────────────────────────────────────────
{
  const text = JSON.stringify(SAVES["2.5"]).slice(0, 900);          // cut off in the middle
  const g = boot({ [PROFILES]: text });
  check("unreadable list: the game starts with no players", g.json("profiles").length === 0 && g.ls.getItem(PROFILES) === "[]");
  check("unreadable list: its text is kept", g.ls.getItem(DAMAGED) === text);

  g.ls.setItem(PROFILES, "{second");
  g.run("initProfiles();");
  check("damaged again: the first copy stays, the last is kept too", g.ls.getItem(DAMAGED) === text && g.ls.getItem(DAMAGED + "-last") === "{second");
}
{
  const g = boot({ [PROFILES]: { not: "a list" }, [SINGLE]: SAVES.single });
  check("not a list: copy kept, the old single save is found", g.ls.getItem(DAMAGED) === '{"not":"a list"}' && g.json("profiles")[0].state.coins === SAVES.single.coins);
}
{
  const good = SAVES["2.5"][0], other = { ...clone(SAVES["2.0"][0]), id: "b" };
  const list = [good, null, "text", { ...other, id: 77 }, { name: "No id", emoji: "🐻", state: other.state }, { id: "c", name: 5, state: "gone" }, other];
  const g = boot({ [PROFILES]: list });
  const got = g.json("profiles");
  check("damaged players: the others stay", sameJson(got.map(p => p.name), ["Маша", "Маша", "No id", "Player", "Маша"]), JSON.stringify(got.map(p => p.name)));
  check("damaged players: good ones untouched", sameJson(got[0], good) && sameJson(got[4], other));
  check("damaged players: every player can be chosen", got.every(p => typeof p.id === "string" && p.id && typeof p.emoji === "string"));
  check("damaged players: the original text is kept", g.ls.getItem(DAMAGED) === JSON.stringify(list));
  let crashed = null;
  try { g.run("renderProfileList();"); got.forEach(p => { g.open(p.id); g.run("save(true);"); }); } catch (e) { crashed = e.message; }
  check("damaged players: list and every state open", !crashed, crashed);
  const g2 = boot({ [PROFILES]: g.stored() });
  check("damaged players: repaired once, then no more copies", g2.ls.getItem(DAMAGED) === null && g2.json("profiles").length === 5);
}
{
  const list = [SAVES["2.5"][0], null];
  const g = boot({ [PROFILES]: list });
  check("damaged last player: copy kept", g.json("profiles").length === 1 && g.ls.getItem(DAMAGED) === JSON.stringify(list));
}
{
  const g = boot({ [PROFILES]: SAVES["2.6"] });
  check("healthy list: no copy made", g.ls.getItem(DAMAGED) === null);
  check("first run: no players, no copy", (() => { const e = boot(); return e.json("profiles").length === 0 && e.ls.getItem(DAMAGED) === null; })());
}

// ── 5. Several players keep their own progress ───────────────────────────────
{
  const a = clone(SAVES["2.0"][0]), b = clone(SAVES["2.6"][0]);
  a.id = "a"; b.id = "b"; b.lang = "en";
  const g = boot({ [PROFILES]: [a, b] });
  g.open("a");
  g.run(`state.coins = 1; switchToProfile("b");`);
  check("switching: the other save is migrated and loaded", g.run("state.coins") === b.state.coins && g.run("state.saveVersion") === VERSION && g.run("currentLang") === "en");
  check("switching: the first player was saved", g.stored()[0].state.coins === 1 && g.stored()[0].state.equipped.head === 0);
}

{
  const g = boot({ [PROFILES]: [SAVES["2.5"][0]] });
  g.run(`parentGateVerified = true; selectProfile(profiles[0].id);`);
  check("choosing a player locks the Parent tab again", g.run("parentGateVerified") === false);
}

// ── 5a. A new adventure keeps the whole wardrobe, a full reset nothing ───────
{
  const newer = clone(SAVES["2.6"][0]);
  Object.assign(newer.state, { saveVersion: 99, unlockedWorld: 9, shop: [0, 6, 7, 40], animals: [1, 30], buildings: [0, 20],
    achievements: [0, 1, 200], equipped: { head: 41, face: 6 }, specialCosmetics: { crown: 1 }, visitors: { today: 1 } });
  const g = boot({ [PROFILES]: [newer] });
  g.open(newer.id);
  g.run("newAdventure(); save(true);");
  const s = g.stored()[0].state;
  check("new adventure: unknown shop, outfit, achievements kept", sameJson(s.setAside, {
    shop: [40], equipped: { head: 41 }, achievements: [200], fields: { specialCosmetics: { crown: 1 } } }), JSON.stringify(s.setAside));
  check("new adventure: newer version number kept, progress new", s.saveVersion === 99 && s.solved === 0 && s.shop.length === 3 && s.equipped.face === 6);
  g.run("resetEverything();");
  const r = g.stored()[0].state;
  check("full reset: nothing left", !("setAside" in r) && r.shop.length === 0 && r.saveVersion === VERSION);
  g.run("newAdventure();");
  check("new adventure on an ordinary save adds nothing", g.run("!('setAside' in state) && state.saveVersion") === VERSION);
}

// ── 5b. Damaged details inside a good save ───────────────────────────────────
{
  const trip = { world: 1, mission: 2, solved: 1, needed: 5, correct: 1, daily: false };
  const load = t => game.load({ solved: 1, activeTrip: t }).activeTrip;
  for (const [name, bad] of [["mission 7", { mission: 7 }], ["mission 1.5", { mission: 1.5 }], ["needed 0", { needed: 0 }], ["no needed", { needed: null }], ["unknown island", { world: 55 }]]) {
    check(`mission with ${name} is dropped`, load({ ...trip, ...bad }) === null);
    const kept = load({ ...trip, held: { ...trip, ...bad } });
    check(`held mission with ${name} is dropped, the other stays`, kept.solved === 1 && kept.held === null);
  }
  for (const junk of ["x", 5, [], {}, true]) check(`held ${JSON.stringify(junk)} is dropped`, load({ ...trip, held: junk }).held === null);
  const good = load({ ...trip, held: { ...trip, world: 0, daily: true, fromBay: true, held: { ...trip, mission: 9 } } });
  check("a good held mission stays", good.held.world === 0 && good.held.daily === true && good.held.fromBay === true && good.held.held === null);
  check("no held field appears by itself", !("held" in load(trip)));

  // The prototype is off, its saved mission holds a damaged one: the game starts.
  const g = createGame({ fishbay: true });
  const el = {};
  g.documentStub.getElementById = id => el[id] || (el[id] = makeElement());
  const save = { ...clone(SAVES["2.6"][0]), id: "h" };
  save.state.activeTrip = { ...trip, mission: 0, proto: true, practice: true, held: { world: 77, mission: "x" } };
  g.sandbox.localStorage.setItem(PROFILES, JSON.stringify([save]));
  let crashed = null;
  try { g.run(`initProfiles(); selectProfile("h");`); } catch (e) { crashed = e.stack; }
  check("a damaged held mission does not stop the start", !crashed && g.run("state.activeTrip") === null, crashed);

  const talk = boot();
  talk.run(`state = loadProfileState({ state: { solved: 1, dialogueHistory: { town: "x", correct: 5, wrong: { a: 1 }, reward: ["kept"] } } });`);
  check("damaged phrase history is dropped, good kept", sameJson(talk.json("state.dialogueHistory"), { reward: ["kept"] }));
  try { talk.run(`["town", "correct", "wrong", "reward"].forEach(speak);`); } catch (e) { crashed = e.message; }
  check("speaking works after it", !crashed, crashed);
}

// ── 6. Backups ───────────────────────────────────────────────────────────────
{
  const src = boot({ [PROFILES]: SAVES["2.6-trip"] });
  const before = src.open(SAVES["2.6-trip"][0].id);
  src.run("exportProgress();");
  const text = src.elements.saveBox.value;
  const dst = boot({ [PROFILES]: [{ id: "n", name: "New", emoji: "🦭", lang: "ru", state: {} }] });
  dst.open("n");
  dst.elements.saveBox = { value: text };
  dst.run("importProgress();");
  const after = dst.json("state");
  const gone = lost({ ...before, activeTrip: null }, after);
  check("export → import: nothing lost", gone.length === 0 && sameJson(after.equipped, before.equipped) && sameJson(after.shop, before.shop), gone.join());
  check("export → import: written to the player", dst.stored()[0].state.coins === before.coins && dst.stored()[0].name === "New");
}
for (const [name, saved] of Object.entries(SAVES)) {
  const state = name === "single" ? saved : saved[0].state;
  const backup = name === "single" ? state : { profile: saved[0], state };
  const g = boot({ [PROFILES]: [{ id: "n", name: "New", emoji: "🦭", lang: "ru", state: {} }] });
  g.open("n");
  g.elements.saveBox = { value: JSON.stringify(backup) };
  g.run("importProgress();");
  const after = g.json("state");
  const gone = lost({ ...state, activeTrip: null }, after);
  check(`old backup ${name}: restored in full`, gone.length === 0 && sameJson(after.equipped, wornNow) && after.saveVersion === VERSION, gone.join());
}
{
  const g = boot({ [PROFILES]: SAVES["2.6"] });
  g.open(SAVES["2.6"][0].id);
  const coins = g.run("state.coins");
  for (const bad of ["", "{", "[]", "null", '{"state":[]}', '{"hello":1}']) {
    g.elements.saveBox = { value: bad };
    g.run("importProgress();");
  }
  check("a bad backup changes nothing", g.run("state.coins") === coins && g.stored()[0].state.coins === coins);
}

// ── Music switch: a new field, so old saves get it on; off stays off ────────
{
  const g = boot();
  check("music: a save from before the switch has music on", g.load({ solved: 3, muted: false }).music === true);
  check("music: switched off stays off", g.load({ solved: 3, music: false }).music === false);
  check("music: a wrong type falls back to on", g.load({ solved: 3, music: "no" }).music === true);
  g.run("state = defaultState(); state.music = false; state.onboarded = true; newAdventure();");
  check("music: a new adventure keeps the switch", g.run("state.music") === false);
}

// ── 7. Economy: one campaign against what there is to buy (a loose bound) ────
{
  const g = boot();
  const e = g.json(`(() => {
    state = defaultState(); state.onboarded = true;
    const got = { fish:0, coins:0, stars:0 };
    for (const w of worlds) for (let m = 0; m < 5; m++) {
      selectedWorld = w.id;
      startMission(false);
      for (let i = 0; i < trip.needed; i++) { trip.solved++; trip.correct++; gainRewards(); }
      completeMission();
      for (const k in got) got[k] += trip.earned[k];
    }
    const sum = list => list.reduce((n, x) => n + x.cost, 0);
    return { got, shop: sum(shop), decorations: sum(decorations), buildings: sum(buildings), built: state.buildings.length };
  })()`);
  const goods = e.shop + e.decorations;
  console.log(`[economy] campaign without mistakes: ${e.got.coins} coins (all goods ${goods}), ${e.got.stars} stars (all buildings ${e.buildings}, built ${e.built}/8), ${e.got.fish} fish (feeding costs 2)`);
  check("economy: a campaign pays for a third of the goods and never for five times as much", e.got.coins > goods / 3 && e.got.coins < goods * 5);
  check("economy: a campaign pays for all buildings", e.got.stars >= e.buildings && e.built === 8, `${e.built}`);
}
