// Fish Bay prototype (js/fishbay.js): numbers, packing and opening, what a
// prototype mission counts, and that without the switch nothing changes.

const { createGame, makeElement } = require("./harness");
const { check } = require("./lib");

// The harness shares Math with this process, and earlier suites leave their own
// Math.random behind — so this one brings a seeded generator.
const seeded = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
Math.random = seeded(20261230);

const boot = (opts = {}) => {
  const g = createGame({ fishbay: true, ...opts });
  const elements = {};
  g.documentStub.getElementById = id => elements[id] || (elements[id] = makeElement());
  // The scene needs a real browser; everything around it runs here.
  g.run(`window.FishBay && (window.FishBay.draw = () => {});`);
  g.run(`profiles = [{ id:"p", name:"A", state: defaultState() }]; activeProfileId = "p"; state = profiles[0].state; state.onboarded = true;`);
  g.elements = elements;
  return g;
};
const plain = v => JSON.stringify(v);

// ── 1. Numbers ───────────────────────────────────────────────────────────────
{
  const { sandbox } = boot();
  const B = sandbox.window.FishBay.logic;
  let bad = null;
  for (let i = 0; i < 8000 && !bad; i++) {
    const mission = i % 2, step = (i >> 1) % 4;
    const k = B.makeTask(mission, step);
    const oa = k.a % 10, ob = k.b % 10;
    const right = mission ? k.a - k.b : k.a + k.b;
    const crosses = mission ? oa < ob : oa + ob > 10;
    const ok = k.answer === right && k.a >= 11 && k.a <= 99 && k.b >= 11 && k.b <= 99 && right >= 11 && right <= 99 &&
      oa > 0 && ob > 0 && right % 10 > 0 && crosses === (step > 0) && k.crossing === crosses &&
      Math.floor(k.a / 10) <= 7 && Math.floor(k.b / 10) <= 6;
    if (!ok) bad = plain({ mission, step, k });
  }
  check("bay numbers: right answer, up to 99, first example never crosses a ten, the rest always do", !bad, bad);

  // ── 2. Packing and opening keep every fish, in few moves ──────────────────
  let lost = null, most = 0;
  for (let i = 0; i < 6000 && !lost; i++) {
    const mission = i % 2, k = B.makeTask(mission, (i >> 1) % 4), w = B.startWork(k);
    let moves = 0, given = 0;
    const same = () => B.onDeck(w) + given === k.a + (mission ? 0 : k.b);
    if (!mission) {
      for (const p of i % 4 < 2 ? [0, 1] : [1, 0]) if (B.sweep(w, p)) { moves++; if (!same() || w.box > 10) lost = plain(w); }
      if (B.closeLid(w)) moves++;
      if (B.stowCrate(w)) moves++;
      if (w.crates !== Math.floor(k.answer / 10) || (w.piles[0] + w.piles[1] + w.box) !== k.answer % 10) lost = "deck " + plain([k, w]);
    } else {
      // every order of actions a child may choose
      const acts = [() => { const r = B.giveFish(w); if (r) given += r.moved; return r; }, () => { const r = B.giveCrates(w); if (r) given += r.moved * 10; return r; }, () => B.openCrate(w)];
      for (let n = 0; n < 60 && w.stage !== "answer"; n++) { if (acts[Math.floor(Math.random() * 3)]()) moves++; if (!same()) lost = plain(w); }
      if (w.crates !== Math.floor(k.answer / 10) || w.loose !== k.answer % 10) lost = "deck " + plain([k, w]);
      if (w.opened !== k.crossing) lost = "opened " + plain([k, w]);
    }
    if (w.stage !== "answer") lost = "stuck " + plain([k, w]);
    most = Math.max(most, moves);
  }
  check("bay work: no fish lost, the deck shows the answer, never stuck", !lost, lost);
  check("bay work: at most 6 moves", most <= 6, String(most));

  const w = B.startWork({ op: "+", a: 47, b: 36, answer: 83, crossing: true });
  check("lid and crate do nothing before the crate is full", !B.closeLid(w) && !B.stowCrate(w) && w.crates === 7);
  B.sweep(w, 0);
  const r = B.sweep(w, 1);
  check("47 + 36: ten fit, three jump out", r.moved === 3 && r.bounced === 3 && w.box === 10 && w.stage === "lid");
  check("a full crate takes no more", B.sweep(w, 1) === null);
  check("double lid tap counts once", B.closeLid(w) && !B.closeLid(w) && B.stowCrate(w) && !B.stowCrate(w) && w.crates === 8);
  const s = B.startWork({ op: "-", a: 52, b: 24, answer: 28, crossing: true });
  check("52 − 24: one crate opens, and only one", B.openCrate(s) && !B.openCrate(s) && s.crates === 4 && s.loose === 12);
  const e = B.startWork({ op: "-", a: 47, b: 23, answer: 24, crossing: false });
  check("47 − 23: nothing to open", !B.openCrate(e));
  const d = B.checkDigits({ answer: 83 }, 7, 3), d2 = B.checkDigits({ answer: 83 }, 8, 4);
  check("a wrong plate says what was miscounted", d.tensWrong && !d.onesWrong && !d2.tensWrong && d2.onesWrong && B.checkDigits({ answer: 83 }, 8, 3).ok);
}

// ── 3. Switched off: the missions are the old ones ───────────────────────────
{
  const play = fishbay => {
    const { run } = boot({ fishbay });
    Math.random = seeded(7);
    run(`state.unlockedWorld = 1; selectedWorld = 1; state.missions.w0 = 5;`);
    const log = [];
    for (let m = 0; m < 5; m++) {
      run("startMission(false);");
      for (let n = 0; n < 60 && run("trip.active"); n++) {
        log.push(run("currentProblem.text + '|' + currentProblem.answer + '|' + trip.needed + '|' + !!trip.proto"));
        run("answer(currentProblem.answer, document.createElement('button')); cancelMissionStep();");
        run("(trip.mission === 4 ? trip.stormIntensity <= 0 : trip.solved >= trip.needed) ? completeMission() : makeProblem();");
      }
    }
    log.push(run("JSON.stringify([state.missions, state.fish, state.coins, state.stars, state.animals, state.buildings, state.unlockedWorld])"));
    return log;
  };
  const without = play(false), withOff = play(true);
  check("switch off: the whole island plays exactly as without the file", plain(without) === plain(withOff) && withOff.length > 28, `${without.length} vs ${withOff.length}`);
  check("switch off: no prototype missions", !withOff.some(l => /true$/.test(l)));
  check("switch off: launch is not taken over", boot().run("window.FishBay.onLaunch()") === false);
}

// ── 4. What the prototype counts ─────────────────────────────────────────────
const win = g => { for (let i = 0; i < 4; i++) { g.run("answer(currentProblem.answer); answer(currentProblem.answer); cancelMissionStep();"); if (i < 3) g.run("makeProblem();"); } g.run("completeMission();"); };
{
  const g = boot({ search: "?proto=bay" });
  g.run("state.missions.w0 = 2;");
  check("locked island: the link opens bay mission 1", g.run("window.FishBay.onLaunch()") === true && g.run("trip.world === 1 && trip.mission === 0 && trip.needed === 4 && trip.practice"));
  win(g);
  check("locked island: nothing unlocked or counted", g.run("state.unlockedWorld === 0 && !state.missions.w1 && state.missions.w0 === 2 && !state.animals.length && !state.buildings.length && state.activeTrip === null"));
  check("locked island: the map is back on an open island", g.run("selectedWorld") === 0);
  check("a double call of answer() counts once", g.run("state.solved === 4 && state.correct === 4 && trip.solved === 4"));
  check("topics reach the parent page", g.run("state.topics.add100.correct === 1 && state.topics.carryBorrow.correct === 3"));
}
{
  const g = boot({ search: "?proto=bay" });
  g.run("state.missions.w0 = 5; state.unlockedWorld = 1;");
  g.run("window.FishBay.onLaunch();"); win(g);
  check("open island: mission 1 counts", g.run("state.missions.w1") === 1);
  g.run("window.FishBay.start(1);"); win(g);
  check("open island: mission 2 counts and Nori is rescued", g.run("state.missions.w1 === 2 && state.animals.includes(0)"));
  g.run("window.FishBay.start(0);"); win(g);
  check("again: not counted twice", g.run("state.missions.w1") === 2);
}
{
  const g = boot({ search: "?proto=bay" });
  g.run("state.missions.w0 = 1; startMission(false); trip.solved = 3; state.activeTrip = { ...trip };");
  g.run("window.FishBay.onLaunch(); answer(-1); answer(-1);");
  check("two misses: one wrong answer, no progress, no crash", g.run("state.wrong === 1 && trip.solved === 0 && state.topics.add100.wrong === 1"));
  g.run("state = loadProfileState({ state: JSON.parse(JSON.stringify(state)) }); window.FishBay.onLaunch();");
  check("restart: the same prototype mission goes on", g.run("trip.proto && trip.world === 1 && !!trip.held"));
  g.run("confirmExitMission();");
  check("leaving gives the ordinary half-done mission back", g.run("state.activeTrip && state.activeTrip.world === 0 && state.activeTrip.solved === 3 && !state.missions.w1"));
}
{
  const g = boot({ search: "?proto=off" });
  g.run(`state.activeTrip = { world:1, mission:0, solved:2, needed:4, proto:true, practice:true, held:null };`);
  check("switched off half-way: a practice mission is dropped", g.run("window.FishBay.onLaunch() === false && state.activeTrip === null"));
  g.run(`state.activeTrip = { world:1, mission:0, solved:2, needed:4, proto:true, practice:false, held:null };`);
  check("switched off half-way: a counted one goes on as ordinary", g.run("window.FishBay.onLaunch() === false && !state.activeTrip.proto && state.activeTrip.needed === 5 && state.activeTrip.solved === 2"));
}

// ── 5. An ordinary mission put aside for the prototype ───────────────────────
{
  const half = (extra = "") => {
    const g = boot({ search: "?proto=bay" });
    g.run(`state.missions.w0 = 5; state.unlockedWorld = 1; selectedWorld = 1; ${extra}`);
    return g;
  };
  const aside = `{ active:true, world:0, mission:1, solved:3, needed:5, correct:3, daily:false, mistakes:0, stormIntensity:100, combo:0 }`;
  let g = half(`state.missions.w0 = 1; state.unlockedWorld = 0; selectedWorld = 0; state.activeTrip = ${aside};`);
  g.run("window.FishBay.onLaunch(); confirmExitMission(); startMission(false);");
  check("after the bay: the same island goes on, not from zero", g.run("trip.world === 0 && trip.mission === 1 && trip.solved === 3 && !trip.proto && !trip.fromBay && !state.activeTrip.fromBay"));
  g.run("confirmExitMission(); startMission(false);");
  check("left the ordinary way: starts anew, as always", g.run("trip.solved === 0 && !trip.held"));

  g = half(`state.missions.w0 = 1; state.activeTrip = ${aside};`);
  g.run("window.FishBay.onLaunch(); confirmExitMission(); selectedWorld = 1; startMission(false); confirmExitMission();");
  check("after the bay: another island's mission does not wipe it", g.run("state.activeTrip && state.activeTrip.world === 0 && state.activeTrip.solved === 3"));

  g = half("startMission(true); trip.solved = 2; state.activeTrip = { ...trip }; window.FishBay.onLaunch();");
  win(g);
  check("counted bay mission keeps a half-done daily of the same island", g.run("state.missions.w1 === 1 && state.activeTrip && state.activeTrip.daily && state.activeTrip.solved === 2"));
  g = half("startMission(false); delete trip.proto; trip.needed = 5; trip.solved = 2; state.activeTrip = { ...trip }; window.FishBay.onLaunch();");
  win(g);
  check("counted bay mission drops the same island's story mission", g.run("state.missions.w1 === 1 && state.activeTrip === null"));
}

// ── 6. No sum comes twice; the search always ends ────────────────────────────
{
  const g = boot({ search: "?proto=bay" });
  const B = g.sandbox.window.FishBay.logic;
  let twice = null;
  for (let m = 0; m < 300 && !twice; m++) {
    const shown = [];
    // every example missed once: eight sums in a mission
    for (let i = 0; i < 8; i++) { const k = B.newTask(m % 2, i >> 1, shown); if (shown.includes(B.sumKey(k))) twice = plain([shown, k]); shown.push(B.sumKey(k)); }
  }
  check("no sum twice in a mission, also after a shown solution", !twice, twice);
  check("36 + 47 is the same sum as 47 + 36", B.sumKey({ op: "+", a: 36, b: 47 }) === B.sumKey({ op: "+", a: 47, b: 36 }));
  const only = B.sumKey(B.makeTask(0, 1, () => 0));
  check("nothing new left: still gives a sum", B.newTask(0, 1, [only], () => 0).answer > 0);
  g.run("window.FishBay.onLaunch(); makeProblem(); state = loadProfileState({ state: JSON.parse(JSON.stringify(state)) }); window.FishBay.onLaunch();");
  check("shown sums survive a restart", g.run("trip.shown.length === 3 && new Set(trip.shown).size === 3"));
}

// ── 7. Nori asks in proper Russian ───────────────────────────────────────────
{
  const g = boot();
  const ask = n => g.run(`window.FishBay.asksLine(${n})`);
  g.setLang("ru");
  for (const [n, words] of [[11, "11 рыбок"], [14, "14 рыбок"], [21, "21 рыбку"], [22, "22 рыбки"], [31, "31 рыбку"], [39, "39 рыбок"]])
    check(`Nori asks for ${words}`, ask(n).includes(`просит ${words}.`), ask(n));
  g.setLang("en");
  check("Nori asks in English", ask(21) === "Nori needs 21 fish. Give them to her!", ask(21));
}
