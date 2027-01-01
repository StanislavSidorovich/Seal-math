// Release 2.6 guards: a restored old save, reward numbers that match what was
// really credited, and one name for the hero.

const fs = require("fs");
const path = require("path");
const { createGame, makeElement, SCRIPTS } = require("./harness");
const { check } = require("./lib");

// ── 1. A backup made by an old version restores without losses or crashes ────
{
  const { run, documentStub } = createGame();
  // Pre-v2.1 equipment (by item type), no streak tokens, one topic only, and
  // two damaged fields.
  const old = {
    fish: 40, coins: 33, stars: 7, xp: 55, level: 6, unlockedWorld: 2,
    solved: 90, correct: 80, wrong: 10, missions: { w0: 5, w1: 2 },
    animals: [1, 0], buildings: [0, 1], shop: [2, 5],
    equipped: { accessory: 4 }, topics: { add10: { correct: 12, wrong: 1 } },
    streak: { count: 3, last: "2026-01-02" }, achievements: null, daily: "broken",
  };
  const elements = {};
  documentStub.getElementById = id => elements[id] || (elements[id] = makeElement());
  elements.saveBox = makeElement();
  elements.saveBox.value = JSON.stringify(old);

  run(`profiles = [{ id:"p", name:"Old", state: defaultState() }]; activeProfileId = "p"; state = profiles[0].state; importProgress();`);
  const s = run("state");
  check("import old save: counters kept", s.fish === 40 && s.coins === 33 && s.stars === 7 && s.level === 6 && s.solved === 90);
  check("import old save: progress kept", s.missions.w0 === 5 && s.missions.w1 === 2 && s.unlockedWorld === 2 && s.animals.length === 2 && s.shop.length === 2);
  check("import old save: equipment moved to body zones", s.equipped.head === 4 && !("accessory" in s.equipped), JSON.stringify(s.equipped));
  check("import old save: missing topics filled", !!s.topics.multiply && s.topics.add10.correct === 12 && s.topics.add10.time === 0);
  check("import old save: broken fields get defaults", Array.isArray(s.achievements) && typeof s.daily === "object" && s.daily.solved === 0);
  check("import old save: streak completed", s.streak.count === 3 && Array.isArray(s.streak.days));
  check("import old save: saved to the profile", run("profiles[0].state === state"));
  let crashed = null;
  try { run("checkAchievements(); renderDashboard(); weakness('word'); updateStreak();"); }
  catch (e) { crashed = e.message; }
  check("import old save: the game runs on it", !crashed, crashed);

  elements.saveBox.value = '{"hello":1}';
  run("importProgress();");
  check("import of a non-save leaves progress alone", run("state.fish") === 40);
}

// ── 2. The reward window shows exactly what was credited ─────────────────────
for (const setup of [
  { name: "plain mission", pre: "" },
  { name: "double rewards", pre: "state.doubleRewardsUntil = Date.now() + 60000;" },
  { name: "storm mission", pre: "state.missions.w0 = 4;", storm: true },
  { name: "daily bonus", pre: "state.daily = { date: todayKey(), solved: 4, claimed: false };", daily: true },
  { name: "rare treasure", pre: "state.missions.w0 = 4; Math.random = () => 0.1;" },
]) {
  const { run, documentStub } = createGame();
  const elements = {};
  documentStub.getElementById = id => elements[id] || (elements[id] = makeElement());
  run(`profiles = [{ id:"p", name:"A", state: defaultState() }]; activeProfileId = "p"; state = profiles[0].state;
       currentLang = "ru"; selectedWorld = 0; state.animals = [1];`);
  run(setup.pre);
  const before = run("({ fish: state.fish, coins: state.coins, stars: state.stars })");
  run(`startMission(${!!setup.daily});`);
  run(`for (let i = 0; i < trip.needed; i++) { trip.solved++; trip.correct++; gainRewards(); if (${!!setup.daily}) updateDaily(true); }`);
  run("completeMission();");
  const after = run("({ fish: state.fish, coins: state.coins, stars: state.stars })");
  const body = elements.rewardText.innerHTML;
  const shown = w => Number((body.match(new RegExp(`\\+(\\d+) ${w}`)) || [])[1]);
  const spent = Number((body.match(/\(−(\d+) ⭐\)/) || [0, 0])[1]);
  check(`${setup.name}: fish shown = credited`, shown("рыб") === after.fish - before.fish, `${shown("рыб")} vs ${after.fish - before.fish}`);
  check(`${setup.name}: coins shown = credited`, shown("монет") === after.coins - before.coins, `${shown("монет")} vs ${after.coins - before.coins}`);
  check(`${setup.name}: stars shown = credited`, Number((body.match(/\+(\d+) зв/) || [])[1]) - spent === after.stars - before.stars, body);
}

// ── 3. The hero is Сосиска everywhere in Russian ─────────────────────────────
{
  for (const f of [...SCRIPTS, "index.html", "manifest.json"]) {
    const text = fs.readFileSync(path.join(__dirname, "..", f), "utf8");
    check(`${f}: no «Колбаска»`, !/колбас/i.test(text));
  }
  const { run, setLang } = createGame();
  setLang("ru");
  run("state.level = 12;");
  let bad = null;
  for (let i = 0; i < 1500 && !bad; i++) {
    const topic = ["word", "twoStep", "logic"][i % 3];
    const p = run(`generateProblem(${JSON.stringify(topic)})`);
    // 2–4 take «рыбки», never «рыбок».
    if (/колбас/i.test(p.text + p.hint) || /(^|[^\d])[234] (рыбок|пингвинов|снежков|тюленей)/.test(p.text)) bad = p.text;
  }
  check("RU problems: hero's name and noun forms", !bad, bad);
}

// ── 4. Every friend has something to say ─────────────────────────────────────
{
  const { run, setLang } = createGame();
  for (const lang of ["en", "ru"]) {
    setLang(lang);
    const mute = run("animals.filter(a => !rescueQuote(a)).map(a => a.name)");
    check(`${lang}: every rescued friend has a quote`, mute.length === 0, mute.join(", "));
  }
  // Nori is a girl: nothing she says or that is said of her may be masculine.
  const nori = run(`[...RESCUE_DIALOGUES_RU.Nori, ...[0,1,2,3,4,5].map(m => dialogFor(worlds[1], m)), t(ruGender("Nori", "rescued", "rescuedShe"))]`);
  const he = nori.filter(s => /(^|[^а-яё])(я (знал|ждал|заметил)|ждал|застрял|замёрз|спасён|рад)(?![а-яё])/i.test(s));
  check("ru: Nori speaks of herself as a girl", he.length === 0 && nori.some(s => s.includes("спасена")), he.join(" | "));
  check("ru: Pip still speaks as a boy", run("dialogFor(worlds[0], 1)").includes("Застрял и"));
}

// ── 5. Changing player stops a running mini-game ─────────────────────────────
for (const [game, leave] of [["startSnowballCatch", "launchGame"], ["startSnowballCatch", "showProfileScreen"]]) {
  const { run, documentStub } = createGame();
  const elements = {};
  documentStub.getElementById = id => elements[id] || (elements[id] = makeElement());
  const live = new Set();
  const track = el => {
    el.addEventListener = (type, fn) => { if (/keydown|pointermove/.test(type)) live.add(fn); };
    el.removeEventListener = (type, fn) => live.delete(fn);
  };
  track(documentStub);
  elements.miniStage = makeElement();
  track(elements.miniStage);
  run(`profiles = [{ id:"p", name:"A", state: defaultState() }]; activeProfileId = "p"; state = profiles[0].state; ${game}();`);
  const started = live.size, gen = run("miniGen");
  try { run(`${leave}();`); } catch (e) { /* the shallow DOM stub ends the boot early */ }
  check(`${game} → ${leave}: listeners removed`, started > 0 && live.size === 0, `${started} → ${live.size}`);
  check(`${game} → ${leave}: loops and timer stopped`, run("miniGen") > gen && run("miniGameTimer") === null);
  run("stopMiniGame();");
}

// ── 6. A damaged saved mission ───────────────────────────────────────────────
{
  const { run } = createGame();
  const trip = t => run(`cleanState({ solved: 1, activeTrip: ${JSON.stringify(t)} }).activeTrip`);
  const storm = trip({ world: "0", mission: 4, solved: 2, needed: 7 });
  check("storm without intensity starts at 100", storm.stormIntensity === 100);
  check("world written as text becomes a number", storm.world === 0);
  check("text intensity becomes a number", trip({ world: 1, mission: 4, solved: 0, needed: 7, stormIntensity: "40" }).stormIntensity === 40);
  check("unknown island drops the mission", trip({ world: "length", mission: 1, solved: 0, needed: 5 }) === null);
}

// ── 7. No word problem answers 0 ─────────────────────────────────────────────
{
  const { run, setLang } = createGame();
  setLang("ru");
  const zero = run(`(() => { for (const level of [2, 12]) { state.level = level;
    for (let i = 0; i < 4000; i++) { const p = generateWordProblem(level); if (!(p.answer > 0)) return p.text; } } return null; })()`);
  check("word problems never answer 0", !zero, zero);
}
