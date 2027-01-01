// Ice Slide and Shark Tag: the random courses (500 for every level), hearts, the
// shared loop, the way from the tile to the result card, and the save.
const { createGame, makeElement } = require("./harness");
const { check } = require("./lib");

const COURSES = 500, DT = 1 / 60, FAST = 1 / 30;   // the long run over all courses: 30 frames a second
const near = (a, b, e) => Math.abs(a - b) <= e;
const g = createGame();
const SLIDE = g.run("SLIDE_RUN"), SLIDES = g.run("SLIDE_LEVELS"), SHARK = g.run("SHARK_RUN"), SHARKS = g.run("SHARK_LEVELS");
const makers = { slide: g.run("createSlideRound"), shark: g.run("createSharkRound") };
const LEVELS = ["calm", "normal", "fast"];

// Plays a round to its end; think(r, dt) acts before each frame.
function play(r, think = () => {}, dt = DT) {
  const log = [];
  for (let n = 0; !r.done && n < 120 / dt; n++) { think(r, dt); r.step(dt); for (const e of r.events.splice(0)) log.push({ ...e, t: r.time }); }
  return { r, log, count: n => log.filter(e => e.name === n).length };
}

// ── Players ──
// The attentive child jumps 0.2 s before a crack, goes round snow and kelp, and
// takes what is on the way. `miss` says which dangers (by their number) are missed.
const danger = it => it.type === "crack" || it.type === "drift" || it.type === "kelp";
const careful = (miss = () => false) => ({
  slide: r => {
    const no = it => miss(r.items.filter(danger).indexOf(it));
    const c = r.items.find(i => i.type === "crack" && i.s > r.s), n = r.items.find(i => i.type !== "crack" && i.s > r.s);
    if (c && !no(c) && !r.air && (c.s - r.s) / r.speed < .2) r.jump();
    if (n) r.steer((n.type !== "drift" ? n.u : no(n) ? n.u : n.u > 0 ? n.u - .8 : n.u + .8) - r.u);
  },
  shark: r => {
    const k = r.items.find(i => i.type === "kelp" && i.s + i.len > r.s && i.s < r.s + 1.2), n = r.items.find(i => i.type === "fish" && i.s > r.s + .2);
    let y = n ? n.y : .5;
    if (k && miss(r.items.filter(danger).indexOf(k))) y = k.hangs ? .2 : .88;
    else if (k) y = k.hangs ? Math.max(y, k.y + .06) : Math.min(y, 1 - k.y - .06);
    r.steer(y - r.y);
  },
});

for (const game of ["slide", "shark"]) for (const level of [0, 1, 2]) {
  const name = `${game}, ${LEVELS[level]}`, L = (game === "slide" ? SLIDES : SHARKS)[level], R = game === "slide" ? SLIDE : SHARK;
  const bad = {}, note = (what, seed) => { (bad[what] ||= []).push(seed); }, kinds = new Set();
  let seen = 99, idle = [99, 0], clean = [99, 0];
  for (let seed = 1; seed <= COURSES; seed++) {
    const make = () => makers[game]({ level, seed: seed * 7919 });
    const r = make(), at = it => it.s / L.speed, dangers = r.items.filter(danger);
    kinds.add(JSON.stringify(r.items.map(i => [i.type, i.s, i.u ?? i.y])));
    if (JSON.stringify(r.items) !== JSON.stringify(make().items)) note("repeats", seed);
    if (r.items.filter(i => i.type === "fish").length !== 12) note("fish", seed);
    if (r.items.some(i => danger(i) && at(i) < 12)) note("easy start", seed);
    if (dangers.length < 5) note("enough", seed);
    // Two dangers never in a row: a gift and at least 3.2 s between them.
    dangers.slice(1).forEach((d, i) => {
      const gift = r.items.some(x => !danger(x) && x.s > dangers[i].s + .5 && x.s < d.s);
      if (!gift || at(d) - at(dangers[i]) < 3.2) note("not in a row", seed);
    });
    if (r.items.some(i => i.type === "fish" && (Math.abs(i.u ?? 0) > SLIDE.edge || i.y < SHARK.top || i.y > SHARK.bottom))) note("reach", seed);
    if (dangers.some((d, i) => d.type === dangers[i + 1]?.type && d.hangs === dangers[i + 1]?.hangs && d.type === dangers[i + 2]?.type && d.hangs === dangers[i + 2]?.hangs)) note("mixed", seed);

    // The attentive child: never hurt, gets there, the last stretch is the fastest.
    let top = 0, lastTop = 0, calmFrom = 3, came = new Map();
    const view = g.run("SLIDE_VIEW"), think = careful()[game];
    const a = play(make(), r => {
      think(r);
      if (r.place) calmFrom = r.time + .6;      // a stream's speed does not count
      if (r.time > calmFrom && r.s / L.speed > (game === "slide" ? 39 : 38)) lastTop = Math.max(lastTop, r.speed);
      else if (r.time > calmFrom && r.s / L.speed < (game === "slide" ? 38 : 37)) top = Math.max(top, r.speed);
      // When each danger comes into sight.
      const reach = game === "slide" ? (view.seen - view.seal) / view.depth : (1 - SHARK.place) / L.zoom;
      for (const d of r.items) if (danger(d) && !came.has(d) && d.s - r.s <= reach) came.set(d, r.time);
      for (const [d, t] of came) if (!d.met && r.s >= d.s) { d.met = true; seen = Math.min(seen, r.time - t); }
    }, FAST);
    clean = [Math.min(clean[0], a.r.time), Math.max(clean[1], a.r.time)];
    if (!a.r.done || a.r.lost || a.count("splash") || a.count("drift") || a.count("tickle")) note("passable", seed);
    if (a.r.fish < 11) note("most fish", seed);
    if (game === "shark" && lastTop < top) note("fastest end", seed);

    // One who misses two dangers still gets there.
    const two = play(make(), careful(n => n === 1 || n === 4)[game], FAST);
    if (two.r.lost) note("forgiving", seed);
    // Nobody steers.
    const z = play(make(), undefined, FAST);
    idle = [Math.min(idle[0], z.r.time), Math.max(idle[1], z.r.time)];
    if (z.r.lost !== (level > 0)) note("idle", seed);
    if (level > 0 && z.log.filter(e => e.name === "splash" || e.name === "tickle").length !== 3) note("three hearts", seed);
  }
  const ok = (what, text) => check(`${name}: ${text}`, !bad[what], `${bad[what]?.length} of ${COURSES}, first seed ${bad[what]?.[0]}`);
  check(`${name}: ${COURSES} courses, all different`, kinds.size === COURSES, kinds.size);
  ok("repeats", "a seed gives the same course again");
  ok("fish", "12 fish on every course");
  ok("easy start", "the first 12 seconds have no danger");
  ok("enough", "at least five dangers");
  ok("not in a row", "a gift and 3.2 s between two dangers");
  ok("mixed", "never three alike in a row");
  ok("reach", "every fish is where he can be");
  ok("passable", "an attentive child gets there unhurt");
  ok("most fish", "and takes nearly every fish");
  ok("fastest end", "the last stretch is the fastest");
  ok("forgiving", "who misses two dangers still gets there");
  ok("idle", level ? "a round nobody steers ends early" : "a round nobody steers still gets there");
  ok("three hearts", "it ends at the third time");
  check(`${name}: a finished round lasts 44-60 s`, clean[0] >= 44 && clean[1] <= 60 && (level || idle[1] <= 60), `${clean} ${idle}`);
  check(`${name}: a danger is in sight ${game === "slide" ? 1.2 : 1} s or more before it comes`, seen >= (game === "slide" ? 1.2 : 1), seen.toFixed(2));
  // The pace of the whole round: start, first danger, last stretch.
  check(`${name}: the end is faster than the middle`, L.last > 1 && (L.slow ?? 1) <= 1);
}
check("levels: normal is about a fifth faster, fast clearly more", near(SLIDES[1].speed, 1.2, .01) && SLIDES[0].speed === 1 && SLIDES[2].speed >= 1.4 && SHARKS[1].speed > 1 && SHARKS[2].speed >= SHARKS[1].speed + .2);

// ── The slide: a jump, and what is hit ──
{
  const slide = (level = 0) => makers.slide({ level, seed: 5 });
  // One crack, one tap at a chosen moment: seconds after its edge, minus is before.
  const tapAt = (when, dt, level) => {
    const r = slide(level), c = r.items.find(i => i.type === "crack"); let done = false, edge = null;
    r.items.splice(0, r.items.length, c);
    while (r.s < c.s + 1.2) {
      if (edge === null && r.s >= c.s) edge = r.time;
      const since = edge === null ? (r.s - c.s) / Math.max(.01, r.speed) : r.time - edge;
      if (!done && since >= when - 1e-9) { done = true; r.jump(); }
      r.step(dt);
      if (r.events.some(e => e.name === "splash")) return false;
    }
    return true;
  };
  for (const level of [0, 1, 2]) for (const dt of [1 / 60, 1 / 30]) {
    const say = `slide, ${LEVELS[level]}, ${Math.round(1 / dt)} frames:`;
    check(`${say} a tap 0.3 s early, at the edge and 0.1 s late clears the crack`, [-.3, 0, .1].every(w => tapAt(w, dt, level)));
    check(`${say} far too early or 0.25 s late does not`, !tapAt(-1.2, dt, level) && !tapAt(.25, dt, level));
  }
  const hit = (type, off, air) => { const r = slide(), it = r.items.find(i => i.type === type && !i.up); r.items.splice(0, r.items.length, it); r.s = it.s - .02; r.u = it.u + off; r.steer(r.u); r.step(1e-6); if (air) r.jump(); r.step(.05); r.step(.05); r.step(.05); return it.taken; };
  for (const [type, reach] of Object.entries(SLIDE.reach)) check(`slide: ${type} is met within reach only`, hit(type, -reach + .03) && !hit(type, -reach - .05), type);
  check("slide: snow is jumped over", !hit("drift", 0, true));
  const r = slide(); r.steer(9); for (let i = 0; i < 60; i++) r.step(DT);
  check("slide: he stays on the run", r.u <= SLIDE.edge && r.u > SLIDE.edge - .05);
  const k = slide(); k.hold(-1); for (let i = 0; i < 60; i++) k.step(DT);
  check("slide: a held arrow steers", k.u < -.7);
}

// ── The shark: her limits hold by themselves, whatever the sea ──
{
  const thick = level => { const r = makers.shark({ level, seed: 3 }); r.items.splice(0, r.items.length, { type: "kelp", s: 2, y: .9, len: 60 }); return play(r, r => r.steer(1)); };
  for (const level of [0, 1]) {
    const x = thick(level), at = n => x.log.filter(e => e.name === n).map(e => e.t), t = at("tickle"), free = at("free");
    check(`shark, ${LEVELS[level]}: three tickles at most`, t.length === 3, t.length);
    check(`shark, ${LEVELS[level]}: ${SHARKS[level].rest} quiet seconds after each`, t.slice(1).every((s, i) => s - free[i] >= SHARKS[level].rest));
    check(`shark, ${LEVELS[level]}: hearts ${level ? "run out" : "are not counted"}`, x.r.lost === !!level && x.r.hearts === (level ? 0 : null));
  }
  const speedIn = (type, y) => { const r = makers.shark({ level: 0, seed: 4 }), it = r.items.find(i => i.type === type && (type !== "kelp" || !i.hangs)); r.s = it.s + .1; r.y = y(it); r.steer(r.y - .5); for (let i = 0; i < 20; i++) r.step(DT); return r.speed; };
  check("shark: a stream speeds up, beside it nothing happens", speedIn("stream", i => i.y) > 1.2 && speedIn("stream", i => i.y + (i.y < .5 ? .2 : -.2)) < 1.05);
  check("shark: kelp slows, above it nothing happens", speedIn("kelp", i => 1 - i.y + .1) < .7 && speedIn("kelp", i => 1 - i.y - .05) > .9);
  check("shark: hanging kelp slows from above", g.run("inKelp({ hangs: true, y: .6 }, .5) && !inKelp({ hangs: true, y: .6 }, .62)"));
}
// At 20 frames a second the rules give the same.
for (const game of ["slide", "shark"]) { const x = play(makers[game]({ level: 1, seed: 11 }), careful()[game], .05); check(`${game}: the same round at 20 frames a second`, !x.r.lost && x.r.hearts === 3 && x.r.fish >= 11, `${x.r.hearts} ${x.r.fish}`); }

// ── The loop on a fake page ──
function fakePage() {
  const mk = () => { const l = []; return { l, addEventListener: (t, f) => l.push([t, f]), removeEventListener: (t, f) => { const i = l.findIndex(x => x[0] === t && x[1] === f); if (i >= 0) l.splice(i, 1); },
    fire(t, e = {}) { const ev = { button: 0, pointerId: 1, clientX: 0, clientY: 0, timeStamp: 0, target: {}, preventDefault() { ev.stopped = true; }, ...e }; for (const [n, f] of [...l]) if (n === t) f(ev); return ev; } }; };
  const window = mk(), document = Object.assign(mk(), { hidden: false }), stage = mk(); let cb = null, id = 0;
  const c = require("vm").createContext({ console, Math, window, document, requestAnimationFrame: f => { cb = f; return ++id; }, cancelAnimationFrame: () => { cb = null; } });
  require("vm").runInContext(require("fs").readFileSync(require("path").join(__dirname, "../js/mini-loop.js"), "utf8"), c);
  return { c, window, document, stage, frame: now => { const f = cb; cb = null; f?.(now); }, get waiting() { return !!cb; } };
}
for (const axis of ["x", "y"]) {
  const p = fakePage(), log = { dt: [], px: 0, jumps: 0, dir: 0 };
  const stop = p.c.createMiniLoop(p.stage, { axis, step: d => log.dt.push(d), drag: v => { log.px += v; }, hold: d => { log.dir = d; }, jump: axis === "x" ? () => log.jumps++ : undefined });
  p.frame(1000); p.frame(1016); p.frame(3000);
  check(`loop ${axis}: a long frame counts as 50 ms`, near(log.dt[0], .016, 1e-9) && log.dt[1] === .05, log.dt.join());
  p.document.hidden = true; p.document.fire("visibilitychange");
  check(`loop ${axis}: a hidden page stands still`, !p.waiting);
  p.document.hidden = false; p.document.fire("visibilitychange"); const n = log.dt.length; p.frame(90000); p.frame(90016);
  check(`loop ${axis}: back again, the time away is not counted`, log.dt.length === n + 1 && near(log.dt[n], .016, 1e-9));
  const s = (t, x, y, ms, id = 1) => p.stage.fire(t, { clientX: x, clientY: y, timeStamp: ms, pointerId: id });
  const jumps = axis === "x" ? 1 : 0;
  s("pointerdown", 100, 100, 0); s("pointerup", 103, 102, 120);
  check(`loop ${axis}: a tap jumps only where there is a jump`, log.jumps === jumps);
  log.px = 0; s("pointerdown", 100, 100, 1000); s("pointermove", 130, 120, 1100); s("pointermove", 150, 125, 1400); s("pointerup", 150, 125, 1500);
  check(`loop ${axis}: a drag steers by its shift and does not jump`, log.px === (axis === "x" ? 50 : 25) && log.jumps === jumps);
  s("pointerdown", 100, 100, 2000); s("pointerup", 100, 100, 2300);
  check(`loop ${axis}: a long press is not a jump`, log.jumps === jumps);
  if (axis === "x") {
    s("pointerdown", 100, 200, 3000); s("pointermove", 110, 200, 3400); s("pointerdown", 250, 200, 3500, 2); s("pointerup", 250, 200, 3560, 2);
    check("loop x: a second finger jumps once", log.jumps === 2);
    s("pointermove", 112, 180, 3650); s("pointermove", 113, 160, 3700); s("pointermove", 113, 120, 3740); s("pointerup", 113, 120, 3760);
    check("loop x: a flick up jumps once", log.jumps === 3, String(log.jumps));
    check("loop x: space jumps and does not scroll", p.window.fire("keydown", { key: " " }).stopped && log.jumps === 4);
    check("loop x: space on a button is left to the button", !p.window.fire("keydown", { key: " ", target: { closest: () => ({}) } }).stopped && log.jumps === 4);
  }
  p.window.fire("keydown", { key: axis === "x" ? "ArrowRight" : "ArrowDown" }); check(`loop ${axis}: an arrow is held`, log.dir === 1);
  p.window.fire("blur"); check(`loop ${axis}: a lost window lets the keys go`, log.dir === 0);
  stop(); stop();
  check(`loop ${axis}: stopping leaves no listener and no frame`, !p.waiting && !p.stage.l.length && !p.window.l.length && !p.document.l.length);
}

// ── From the tile to the result card ──
function page() {
  const g = createGame(), byId = {}, rounds = [];
  const element = () => {
    const on = {}, el = Object.assign(makeElement(), { on, kids: [], style: { setProperty() {} }, addEventListener: (t, fn) => { on[t] = fn; } });
    el.appendChild = k => { el.kids.push(k); return k; };
    el.querySelector = () => el.row ||= element();
    return el;
  };
  g.documentStub.createElement = element;
  g.documentStub.getElementById = id => byId[id] || (byId[id] = element());
  g.documentStub.querySelectorAll = () => [];
  g.sandbox.setTimeout = () => 0;
  g.sandbox.requestAnimationFrame = () => 0;
  g.sandbox.heard = []; g.run("playSound = type => heard.push(type)");
  let dice = 1; g.run("Math").random = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
  // The round itself is stood in for: what it is asked for, and its two ends.
  g.sandbox.runMiniRound = (stage, options) => { const r = { ...options, stopped: 0 }; rounds.push(r); return () => { r.stopped++; }; };
  const stage = g.documentStub.getElementById("miniStage");
  const levels = id => { stage.row = undefined; g.run(`playMiniGame("${id}")`); return stage.row.kids; };
  return { ...g, byId, rounds, stage, levels };
}
for (const id of ["slide", "shark"]) {
  const p = page(), lit = list => list.findIndex(b => / last$/.test(b.className));
  let list = p.levels(id);
  check(`${id}: three speeds before the start, the middle one lit`, list.length === 3 && lit(list) === 1 && p.rounds.length === 0);
  const paid = () => p.run("[state.coins, state.stars, state.fish]").join(), before = p.run("[state.coins, state.stars, state.fish]");
  check(`${id}: "New" until it is finished`, p.run(`roundIsNew("${id}")`) === true);
  list[2].on.click();
  check(`${id}: the speed is remembered`, p.run(`state.miniLevels.${id}`) === 2 && p.rounds.length === 1 && p.rounds[0].kind === id && p.rounds[0].make().hearts === 3);
  const two = [p.rounds[0].make(), p.rounds[0].make()].map(r => JSON.stringify(r.items));
  check(`${id}: every round has a course of its own`, two[0] !== two[1]);

  // Left in the middle: to the choice, nothing paid, still new.
  p.run("miniBack()");
  check(`${id}: Back in the middle goes to the choice and pays nothing`, p.stage.className === "mini-stage mini-pick" && p.rounds[0].stopped === 1 && paid() === before.join()
    && !p.run(`state.miniPlays.${id}`) && p.run(`roundIsNew("${id}")`) === true);
  list = p.levels(id);
  check(`${id}: next time the same speed is lit`, lit(list) === 2);
  for (const level of [0, 1, 2]) {
    const was = p.run("[state.coins, state.stars, state.fish]");
    p.levels(id)[level].on.click();
    p.rounds.at(-1).onFinish({ fish: 9, seconds: 50 });
    const now = p.run("[state.coins, state.stars, state.fish]");
    check(`${id}, ${LEVELS[level]}: 5 coins, 2 stars and the fish of the run`, now.map((v, i) => v - was[i]).join() === "5,2,9" && p.stage.innerHTML.includes("+9 "), now.join());
  }
  check(`${id}: three finished rounds, no longer new`, p.run(`state.miniPlays.${id}`) === 3 && p.run(`state.miniRounds.${id}`) === 3 && p.run(`roundIsNew("${id}")`) === false);
}
{
  const g = createGame(), load = st => g.run(`loadProfileState({ state: ${JSON.stringify(st)} })`);
  const old = load({ solved: 5, coins: 12, miniPlays: { slide: 6 }, miniOpens: { slide: 8 } });
  check("save: an old save keeps its counters and gets the new fields", old.coins === 12 && old.miniPlays.slide === 6 && old.miniOpens.slide === 8 && JSON.stringify([old.miniLevels, old.miniRounds]) === "[{},{}]");
  g.run(`state = loadProfileState({ state: { solved: 1, miniPlays: { slide: 6 }, miniLevels: { slide: 9, shark: "x" } } })`);
  check("save: who played the old slide still sees \"New\"", g.run('roundIsNew("slide")') === true && g.run('roundIsNew("pairs")') === false);
  check("save: a wrong speed is brought back into the list", g.run('roundLevel("slide")') === 2 && g.run('roundLevel("shark")') === 1);
  // Every word said or shown, in both languages.
  const src = ["mini-round", "ice-slide", "shark-tag"].map(f => require("fs").readFileSync(require("path").join(__dirname, `../js/${f}.js`), "utf8")).join("");
  const keys = [...src.matchAll(/kit\.say\("(\w+)"|(?:title|how|keys|ask):"(\w+)"|\bt(?:Learn)?\("(\w+)"\)/g)].map(m => m[1] || m[2] || m[3])
    .concat(g.run("ROUND_LEVELS"), ["roundHearts", "roundNoHearts", "tileNew", "tileShark"]);
  const missing = keys.filter(k => !["en", "ru"].every(l => g.run(`STRINGS.${l}.${k}`)));
  check("words: every one in both languages", keys.length > 20 && !missing.length, missing.join());
  const words = g.run("STRINGS.ru"); check("words: nobody has lost", !keys.some(k => /проигр/i.test(words[k])));
  const sounds = Object.values(g.run("ROUND_SOUNDS")), rank = g.run("SOUND_RANK");
  check("sounds: all of them are in the order of importance", sounds.every(s => rank.includes(s)), sounds.join());
}
