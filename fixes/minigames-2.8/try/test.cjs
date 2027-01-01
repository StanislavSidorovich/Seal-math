// Rules of the two new mini-games and of their loop, without a browser:
//   node fixes/minigames-2.8/try/test.cjs
const fs = require("fs"), path = require("path"), vm = require("vm");
const lib = require("../../../tests/lib"), { check } = lib;
const art = require("./build-art.cjs");
const FILES = ["mini-round-texts", "mini-round-art", "mini-loop", "mini-round", "ice-slide", "shark-tag"];
const load = (extra = {}) => { const c = vm.createContext({ console, Math, ...extra }); for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(__dirname, "js", f + ".js"), "utf8"), c, { filename: f }); return c; };
const get = (c, name) => vm.runInContext(name, c);
const g = load(), DT = 1 / 60, near = (a, b, e) => Math.abs(a - b) <= e;

// Plays a round to its end; think(r, dt) acts before each frame.
function play(make, think = () => {}, dt = DT) {
  const r = make(), log = [];
  for (let n = 0; !r.done && n < 120 / Math.min(dt, .05); n++) { think(r, dt); r.step(dt); for (const e of r.events.splice(0)) log.push({ ...e, t: r.time }); }
  return { r, log, count: n => log.filter(e => e.name === n).length };
}
const C = get(g, "SLIDE_RUN"), K = get(g, "SHARK_RUN");
const slide = side => () => g.createSlideRound({ side }), shark = () => g.createSharkRound();
const inRange = t => t >= 45 && t <= 60;
const to = (r, key, v) => r.steer(v - r[key]);

// ── The slide
const jumper = lead => r => { const c = r.items.find(i => i.type === "crack" && i.s + C.crack > r.s); if (c && !r.air && c.s - r.s < lead && c.s > r.s) r.jump(); };
const best = r => { jumper(.15)(r); const n = r.items.find(i => i.s > r.s && i.type !== "crack"); if (n) { const want = n.type === "drift" ? -n.u : n.u; to(r, "u", want); } };
const worst = r => { const n = r.items.find(i => i.s > r.s && i.type !== "crack"); if (n) to(r, "u", n.type === "drift" ? n.u : -Math.sign(n.u || 1) * C.edge); };
for (const side of [1, -1]) {
  const a = play(slide(side), best), b = play(slide(side), worst), c = play(slide(side));
  check(`slide ${side}: a clean ride takes 45-60 s`, inRange(a.r.time), a.r.time.toFixed(1));
  check(`slide ${side}: the clumsiest ride takes 45-60 s`, inRange(b.r.time), b.r.time.toFixed(1));
  check(`slide ${side}: a ride nobody steers still reaches the sea`, c.r.done && inRange(c.r.time), c.r.time.toFixed(1));
  check(`slide ${side}: clean ride, no splash, no snow, all 12 fish`, !a.count("splash") && !a.count("drift") && a.r.fish === 12, JSON.stringify([a.count("splash"), a.count("drift"), a.r.fish]));
  check(`slide ${side}: every crack splashes who does not jump, once`, b.count("splash") === 4 && b.count("drift") === 3, `${b.count("splash")} ${b.count("drift")}`);
  console.log(`горка ${side}: чисто ${a.r.time.toFixed(1)} с, хуже некуда ${b.r.time.toFixed(1)} с, без рук ${c.r.time.toFixed(1)} с`);
}
check("slide: 12 fish on the run", get(g, "SLIDE_TRACK").filter(i => i[0] === "fish").length === 12);
// One crack, one tap at a chosen moment: seconds after the edge, minus is before it.
const tapAt = (when, dt) => {
  let done = false, edge = null;
  const r = g.createSlideRound();
  while (r.s < 16.5) {
    if (edge === null && r.s >= 15) edge = r.time;
    const since = edge === null ? (r.s - 15) / Math.max(.01, r.speed) : r.time - edge;
    if (!done && since >= when - 1e-9) { done = true; r.jump(); }
    r.step(dt);
    if (r.events.some(e => e.name === "splash")) return false;
  }
  return true;
};
for (const dt of [1 / 60, 1 / 30]) {
  check(`jump: a tap 0.3 s early clears the crack (${dt.toFixed(3)})`, tapAt(-.3, dt));
  check(`jump: a tap at the edge clears it (${dt.toFixed(3)})`, tapAt(0, dt));
  check(`jump: a tap 0.1 s late is forgiven (${dt.toFixed(3)})`, tapAt(.1, dt));
  check(`jump: a tap 0.25 s late is not (${dt.toFixed(3)})`, !tapAt(.25, dt));
}
check("jump: a tap 0.14 s late is forgiven at 120 frames", tapAt(.14, 1 / 120));
check("jump: a tap far too early does not count", !tapAt(-1.2, DT));
{
  const again = left => { const r = g.createSlideRound(); for (; r.s < 3;) r.step(DT); r.jump(); while (r.air > left) r.step(DT); r.jump(); r.step(.05); r.step(.05); r.step(.05); return r.air > .5; };
  check("jump: a tap 0.1 s before landing jumps again on landing", again(.1));
  check("jump: a tap in mid-air does nothing", !again(.5));
  const hit = (type, u, air) => { const r = g.createSlideRound(), it = r.items.find(i => i.type === type && !i.up); r.items.splice(0, r.items.length, it); r.s = it.s - .05; to(r, "u", 0); r.u = u; r.steer(u); if (air) r.jump(); r.step(.05); r.step(.05); return it.taken; };
  const at = t => g.createSlideRound().items.find(i => i.type === t).u;
  check("slide: fish are caught within reach only", hit("fish", at("fish") + .28) && !hit("fish", at("fish") + .33));
  check("slide: snow is hit within reach only", hit("drift", at("drift") + .44) && !hit("drift", at("drift") + .49));
  check("slide: snow is jumped over", !hit("drift", at("drift"), true));
  check("slide: arrows are taken within reach only", hit("boost", at("boost") + .34) && !hit("boost", at("boost") - .4));
  const r = g.createSlideRound(); r.steer(9); check("slide: he stays on the run", (() => { for (let i = 0; i < 60; i++) r.step(DT); return r.u <= C.edge; })());
  const gap = play(slide(1), r => { if (!r.seen && r.s > 2) { r.seen = 1; r.hold(1); } });
  check("slide: a held arrow steers", gap.r.u > .7);
}

// ── The shark
const nextPlace = r => r.items.find(i => i.s + i.len > r.s);
const swimWell = r => { const k = r.items.find(i => i.type === "kelp" && i.s + i.len > r.s && i.s < r.s + 1), n = r.items.find(i => i.type !== "kelp" && i.s + i.len > r.s + .1); to(r, "y", k ? Math.min(1 - k.y - .08, n && n.s < r.s + 1 ? n.y : 1) : n ? n.y : .5); };
const sink = r => to(r, "y", K.bottom);
const a = play(shark, swimWell), b = play(shark, sink), c = play(shark);
console.log(`салки: чисто ${a.r.time.toFixed(1)} с, по дну ${b.r.time.toFixed(1)} с, без рук ${c.r.time.toFixed(1)} с; щекоток ${a.r.tickles}/${b.r.tickles}/${c.r.tickles}, рыбок ${a.r.fish}/${b.r.fish}/${c.r.fish}`);
for (const [n, x] of [["clean", a], ["worst", b], ["idle", c]]) check(`shark: ${n} swim takes 45-60 s and gets there`, x.r.done && inRange(x.r.time), x.r.time.toFixed(1));
check("shark: a clean swim is never tickled and takes 12 fish", a.r.tickles === 0 && a.r.fish === 12, `${a.r.tickles} ${a.r.fish}`);
check("shark: she does catch who swims through kelp", b.r.tickles >= 1);
// Many clumsy children: random heights, changed at random moments.
let most = 0, rest = 99, long = 0, short = 99, lost = 0;
for (let seed = 1; seed <= 400; seed++) {
  let v = seed, rnd = () => (v = (v * 16807) % 2147483647) / 2147483647, before = 0, want = .5;
  const x = play(shark, r => { if (rnd() < .03) want = rnd() < .6 ? .88 : rnd(); to(r, "y", want); if (r.fish < before) lost++; before = r.fish; }, 1 / 30);
  most = Math.max(most, x.count("tickle")); long = Math.max(long, x.r.time); short = Math.min(short, x.r.time);
  let free = null; for (const e of x.log) { if (e.name === "free") free = e.t; if (e.name === "tickle" && free !== null) rest = Math.min(rest, e.t - free); }
}
// The same with kelp everywhere: the limits must hold by themselves, not by the map.
const thick = play(() => { const r = g.createSharkRound(); r.items.splice(0, r.items.length, { type: "kelp", s: 2, y: .9, len: 40 }); return r; }, sink);
const gaps = thick.log.filter(e => e.name === "tickle").map(e => e.t), frees = thick.log.filter(e => e.name === "free").map(e => e.t);
check("shark: never more than 3 times", most <= 3 && thick.count("tickle") === 3, `${most} ${thick.count("tickle")}`);
check("shark: 6 quiet seconds after each", rest >= 6 && gaps.slice(1).every((t, i) => t - frees[i] >= 6), `${rest.toFixed(2)}`);
check("shark: tickling lasts 1.5 s", frees.every((t, i) => near(t - gaps[i], 1.5, .05)));
check("shark: fish are never taken back", lost === 0);
check("shark: 400 random swims take 45-60 s", short >= 45 && long <= 60, `${short.toFixed(1)}-${long.toFixed(1)}`);
console.log(`400 случайных заплывов: ${short.toFixed(1)}-${long.toFixed(1)} с, щекоток не больше ${most}, отдых не меньше ${rest === 99 ? "(повторов не было)" : rest.toFixed(1) + " с"}`);
{
  const catches = d => { const r = g.createSharkRound(), it = r.items[0]; r.items.splice(1); r.s = it.s - K.ahead - .02; r.y = it.y + d; r.steer(it.y + d - .5); r.step(.05); return it.taken; };
  check("shark: fish are caught within reach only", catches(.1) && catches(-.1) && !catches(.14));
  const speedIn = (type, y) => { const r = g.createSharkRound(), it = r.items.find(i => i.type === type); r.s = it.s + .1; r.y = y(it); r.steer(r.y - .5); for (let i = 0; i < 20; i++) r.step(DT); return r.speed; };
  check("shark: a stream speeds up, above it nothing happens", speedIn("stream", i => i.y) > 1.2 && speedIn("stream", i => i.y + .2) < 1.05);
  check("shark: kelp slows, above it nothing happens", speedIn("kelp", i => 1 - i.y + .1) < .7 && speedIn("kelp", i => 1 - i.y - .05) > .9);
}

// ── Slow frames: the loop never gives more than 50 ms, and the rules stand it
for (const [n, make, think] of [["slide", slide(1), best], ["shark", shark, swimWell]]) { const x = play(make, think, .05); check(`${n}: the same round at 20 frames a second`, inRange(x.r.time) && x.r.fish >= 11, `${x.r.time.toFixed(1)} ${x.r.fish}`); }

// ── The loop itself, on a fake page
function fakePage() {
  const mk = () => { const l = []; return { l, addEventListener: (t, f) => l.push([t, f]), removeEventListener: (t, f) => { const i = l.findIndex(x => x[0] === t && x[1] === f); if (i >= 0) l.splice(i, 1); }, fire(t, e = {}) { const ev = { button: 0, pointerId: 1, clientX: 0, clientY: 0, timeStamp: 0, target: {}, preventDefault() { ev.stopped = true; }, ...e }; for (const [n, f] of [...l]) if (n === t) f(ev); return ev; } }; };
  const window = mk(), document = Object.assign(mk(), { hidden: false }), stage = mk(); let cb = null, id = 0;
  const c = load({ window, document, requestAnimationFrame: f => { cb = f; return ++id; }, cancelAnimationFrame: () => { cb = null; } });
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
  s("pointerdown", 100, 100, 0); s("pointerup", 103, 102, 120);
  check(`loop ${axis}: a tap jumps only where there is a jump`, log.jumps === (axis === "x" ? 1 : 0));
  log.px = 0; s("pointerdown", 100, 100, 1000); s("pointermove", 130, 120, 1100); s("pointermove", 150, 125, 1400); s("pointerup", 150, 125, 1500);
  check(`loop ${axis}: a drag steers by its shift and does not jump`, log.px === (axis === "x" ? 50 : 25) && log.jumps === (axis === "x" ? 1 : 0));
  s("pointerdown", 100, 100, 2000); s("pointerup", 100, 100, 2300);
  check(`loop ${axis}: a long press is not a jump`, log.jumps === (axis === "x" ? 1 : 0));
  if (axis === "x") {
    s("pointerdown", 100, 200, 3000); s("pointermove", 110, 200, 3400); s("pointerdown", 250, 200, 3500, 2); s("pointerup", 250, 200, 3560, 2);
    check("loop x: a second finger jumps once", log.jumps === 2);
    s("pointermove", 112, 180, 3650); s("pointermove", 113, 160, 3700); s("pointermove", 113, 120, 3740); s("pointerup", 113, 120, 3760);
    check("loop x: a flick up jumps once", log.jumps === 3, String(log.jumps));
    check("loop x: space jumps and does not scroll", p.window.fire("keydown", { key: " " }).stopped && log.jumps === 4);
    check("loop x: space on a button is left to the button", !p.window.fire("keydown", { key: " ", target: { closest: () => ({}) } }).stopped && log.jumps === 4);
  }
  const plus = axis === "x" ? "ArrowRight" : "ArrowDown";
  p.window.fire("keydown", { key: plus }); check(`loop ${axis}: an arrow is held`, log.dir === 1);
  p.window.fire("blur"); check(`loop ${axis}: a lost window lets the keys go`, log.dir === 0);
  stop(); stop();
  check(`loop ${axis}: stopping leaves no listener and no frame`, !p.waiting && !p.stage.l.length && !p.window.l.length && !p.document.l.length);
}

// ── Texts and art
const T = get(g, "MINI_ROUND_TEXTS");
check("texts: both languages have the same keys, none empty", JSON.stringify(Object.keys(T.ru)) === JSON.stringify(Object.keys(T.en)) && [T.ru, T.en].every(l => Object.values(l).every(Boolean)));
check("art: mini-round-art.js is built from ../src/art", fs.readFileSync(art.out, "utf8") === art.text);
const own = FILES.filter(f => f !== "mini-round-art").map(f => fs.readFileSync(path.join(__dirname, "js", f + ".js"), "utf8")).join("\n") + fs.readFileSync(path.join(__dirname, "try.js"), "utf8");
check("nothing here touches the saves", !/localStorage|sessionStorage|indexedDB|saveProfile/.test(own));
const names = s => [...s.matchAll(/^(?:function|const|let|var|class)\s+([\w$]+)/gm)].map(m => m[1]);
const game = new Set(fs.readdirSync(path.join(__dirname, "../../../js")).flatMap(f => names(fs.readFileSync(path.join(__dirname, "../../../js", f), "utf8"))));
const clash = FILES.flatMap(f => names(fs.readFileSync(path.join(__dirname, "js", f + ".js"), "utf8"))).filter(n => game.has(n));
check("no name is taken by the game already", !clash.length, clash.join());

console.log(`ИТОГО: ${lib.counts.pass} прошло, ${lib.counts.fail} нет`);
process.exit(lib.counts.fail ? 1 : 0);
