// Ice Slide («Ледяная горка»). First the rules (no page in them, tested in Node),
// then the picture. A place on the run is measured in seconds of an even ride at
// the calm speed, u across it from -1 to 1.
const SLIDE_RUN = {
  time: 46.5, sea: 2.8, over: 2.2,   // the run at an even ride; the jump into the sea; the scene with no hearts left
  air: 0.85, forgive: 0.15,          // a jump; a late or an early tap is forgiven this much
  splash: 1, crack: 0.5, edge: 0.78, // in the water; crack length; how far he can steer
  boost: [1.35, 1.2], drift: [0.45, 0.9],   // speed times, for seconds
  reach: { fish: 0.3, drift: 0.46, boost: 0.36 },
};
// speed: times the calm one. every: seconds from one danger to the next.
// slow: speed times before the first crack. last: the same in the last stretch.
const SLIDE_LEVELS = [
  { speed: 1,   hearts: null,         every: [4.3, 5.1], slow: 0.75, last: 1.25 },
  { speed: 1.2, hearts: ROUND_HEARTS, every: [3.8, 4.6], slow: 0.9,  last: 1.22 },
  { speed: 1.5, hearts: ROUND_HEARTS, every: [3.4, 4.1], slow: 1,    last: 1.2 },
];
const SLIDE_LAST = 38;   // the last, fastest stretch begins here, seconds

// A course from a seed. Times are seconds of an even ride at this level: fish
// alone at first, then danger, gift, danger, gift (arrows or a fish), and three
// fish before the sea.
function makeSlideTrack(level, seed) {
  const L = SLIDE_LEVELS[level], dice = roundDice(seed), out = [], side = dice.pick([-1, 1]);
  const add = (type, at, u = 0, up = 0) => out.push({ type, at, u, up });
  const start = dice.pick([[.3, .45, .5, .1], [0, .25, .5, .25], [.5, .25, -.1, -.45], [.4, .4, -.1, -.45], [-.2, .2, -.2, .3]]);
  start.forEach((u, i) => add("fish", 5.6 + i * .8 + (i > 1 ? .8 : 0), u * side));

  const times = [];
  for (let at = dice.between(12, 13.2); at <= 42.2; at += dice.between(...L.every)) times.push(at);
  const kinds = roundRow(dice, times.length, "crack", Math.max(4, Math.round(times.length * dice.between(.5, .65))), "drift");
  const beside = times.map((at, i) => {      // where a fish can hang by the danger itself
    if (kinds[i] === "crack") { add("crack", at); return ["fish", at + .25 / L.speed, dice.between(-.35, .35), 1]; }
    const u = dice.pick([-.5, -.5, -.25, 0, .25, .5, .5]);
    add("drift", at, u);
    return ["fish", at, u === 0 ? dice.pick([-.62, .62]) : u > 0 ? u - .8 : u + .8];
  });
  // Arrows come right after a danger, so their speed is over before the next one.
  const gaps = times.slice(0, -1).map((at, i) => ({ at, room: times[i + 1] - at, quiet: times[i + 1] < SLIDE_LAST }));
  const arrows = new Set(dice.mix(gaps.filter(g => g.quiet)).slice(0, Math.max(2, gaps.length - 4)));
  let fish = ROUND_FISH - start.length - 3;
  gaps.forEach(g => {
    if (arrows.has(g)) add("boost", g.at + 1.1, dice.between(-.5, .5));
    else { add("fish", g.at + g.room * .6, dice.between(-.6, .6)); fish--; }
  });
  dice.mix(beside).slice(0, fish).forEach(s => add(...s));
  const last = dice.pick([-1, 1]) * .3;
  [-last, 0, last].forEach((u, i) => add("fish", 44 + i * .6, u));
  return out.sort((a, b) => a.at - b.at).map(({ type, at, u, up }) => ({ type, s: at * L.speed, u, up, taken: false }));
}

function createSlideRound({ level = 1, seed = 1 } = {}) {
  const C = SLIDE_RUN, L = SLIDE_LEVELS[level], finish = C.time * L.speed;
  const items = makeSlideTrack(level, seed), firstCrack = items.find(it => it.type === "crack").s;
  let target = 0, dir = 0, wet = 0, queued = false, effect = 1, effectLeft = 0;
  const r = {
    items, events: [], time: 0, s: 0, u: 0, speed: 0.5, fish: 0, phase: "ride", finish, firstCrack, hearts: L.hearts,
    air: 0, splashLeft: 0, seaTime: 0, overTime: 0, done: false, lost: false,
    progress: () => Math.min(1, r.s / finish),
    steer(du) { target = roundClamp(target + du, -C.edge, C.edge); },
    hold(d) { dir = d; },
    jump() {
      if (r.phase !== "ride" || r.splashLeft > 0) return;
      if (r.air > 0) { if (r.air <= C.forgive) queued = true; return; }
      r.air = C.air; wet = 0;
      tell("jump");
    },
    step(dt) {
      r.time += dt;
      if (r.phase === "sea") { r.seaTime += dt; r.done = r.seaTime >= C.sea; return; }
      if (r.phase === "over") { r.overTime += dt; r.done = r.lost = r.overTime >= C.over; return; }
      if (dir) r.steer(dir * 1.9 * dt);
      r.u = roundEase(r.u, target, 14, dt);
      if (r.splashLeft > 0) { swim(dt); return; }

      if ((effectLeft -= dt) <= 0) effect = 1;
      const pace = r.time < 2.5 ? 0.6 + r.time * 0.16 : r.s > firstCrack - 1.8 && r.s < firstCrack + C.crack ? L.slow : r.s >= SLIDE_LAST * L.speed ? L.last : 1;
      r.speed = roundEase(r.speed, L.speed * pace * effect, 6, dt);
      const from = r.s;
      r.s += r.speed * dt;
      if (r.air > 0 && (r.air -= dt) <= 0) { r.air = 0; if (queued) { queued = false; r.jump(); } }
      for (const it of items) if (!it.taken && it.type !== "crack" && it.s > from && it.s <= r.s) meet(it);

      const crack = items.find(it => it.type === "crack" && r.s >= it.s && r.s < it.s + C.crack);
      if (!crack || r.air > 0) wet = 0;
      else if ((wet += dt) > C.forgive) { wet = 0; fall(crack); }
      if (r.s >= finish) { r.phase = "sea"; r.air = 0; tell("sea"); }
    },
  };
  const tell = (name, item) => r.events.push({ name, item });
  const fall = crack => {
    tell("splash", crack);
    if (r.hearts !== null && --r.hearts === 0) { r.phase = "over"; tell("over"); return; }
    r.splashLeft = C.splash; r.out = crack.s + C.crack + 0.1;
  };
  // In the water he waits, then climbs out on the far side.
  const swim = dt => {
    if (r.splashLeft < 0.35) r.s += (r.out - r.s) * Math.min(1, dt / r.splashLeft);
    if ((r.splashLeft -= dt) <= 0) { r.splashLeft = 0; r.s = r.out; r.speed = 0.6 * L.speed; effect = 1; }
  };
  const meet = it => {
    if (Math.abs(it.u - r.u) > C.reach[it.type]) return;
    if (it.type === "fish" ? it.up && !r.air : r.air > 0) return;   // high fish need a jump; snow is jumped over
    it.taken = true;
    if (it.type === "fish") r.fish++;
    else [effect, effectLeft] = C[it.type];
    tell(it.type, it);
  };
  return r;
}

// One vanishing point. z = 1 at the lower edge, larger is farther. He rides at
// seal; things come into sight at seen; a second of the calm ride takes depth.
const SLIDE_VIEW = { seal: 1.22, seen: 9, depth: 1.6 };
function slideView(world, r, kit) {
  const C = SLIDE_RUN, SEAL_Z = SLIDE_VIEW.seal, DEPTH = SLIDE_VIEW.depth * (kit.calm ? .75 : 1), FAR = 46, SEEN = SLIDE_VIEW.seen;   // calm: everything nears a quarter slower
  const w = world.clientWidth, h = world.clientHeight, hz = h * .29, ground = h - hz, half = Math.min(w * .6, h * .62), cx = w / 2;
  const zOf = s => SEAL_Z + (s - r.s) * DEPTH;
  const X = (u, z) => cx + u * half / z, Y = z => hz + ground / z;
  const pt = (u, z) => `${X(u, z).toFixed(1)} ${Y(z).toFixed(1)}`;
  const layer = (cls, html) => { const el = document.createElement("div"); el.className = cls; el.innerHTML = html; world.appendChild(el); return el; };
  const svg = inner => `<svg viewBox="0 0 ${w} ${h}">${inner}</svg>`;

  const wide = Math.max(w, 620);
  layer("mr-layer", `<div style="left:12%;top:13%;width:70px">${miniArt("cloud")}</div><div style="left:66%;top:17%;width:58px">${miniArt("cloud")}</div>
    <div style="left:${(w - wide) / 2}px;width:${wide}px;bottom:${h - hz - 1}px">${miniArt("ice-ridge")}</div>` +
    svg(`<defs><linearGradient id="mrIce" x2="0" y2="1"><stop stop-color="#d9f0ff"/><stop offset="1" stop-color="#9fd0f2"/></linearGradient></defs>
      <path d="M${pt(-1.1, .9)}L${pt(-1.1, FAR)}L${pt(1.1, FAR)}L${pt(1.1, .9)}Z" fill="url(#mrIce)"/>
      ${[-.42, .06, .5].map(u => `<path d="M${pt(u, .9)}L${pt(u, FAR)}" stroke="#fff" stroke-width="2.5" opacity=".55"/>`).join("")}`));
  const flat = layer("mr-layer", "");
  // The banks lie over the ice, so a crack never has to be cut to the run's shape.
  const bank = k => `<path d="M${pt(k * 1.05, .9)}L${pt(k * 1.05, FAR)}H${k < 0 ? 0 : w}V${h}Z" fill="#f3faff"/>
    <path d="M${pt(k * 1.05, .9)}L${pt(k * 1.05, FAR)}L${pt(k * 1.22, FAR)}L${pt(k * 1.22, .9)}Z" fill="#fff" stroke="#17324f" stroke-width="3" stroke-linejoin="round"/>`;
  layer("mr-layer", svg(`${bank(-1)}${bank(1)}<path d="M0 ${hz - 1}H${w}V${hz + h * .012}H0Z" fill="#3f93cf"/>`));
  const tall = layer("mr-layer", "");

  // ── things on the run
  const NEAR = .9, size = k => half * k / NEAR;
  const things = r.items.map((it, i) => {
    if (it.type === "crack") return { it, el: roundSprite(flat, miniArt("crack"), size(2.3), ground * .4, .5, 1), flags: [-1.13, 1.13].map(u => ({ u, el: roundSprite(tall, miniArt("flag"), h * .14, h * .22, .2, .95) })) };
    if (it.type === "boost") return { it, el: roundSprite(flat, miniArt("boost"), size(.5), ground * .3, .5, .5) };
    if (it.type === "drift") return { it, el: roundSprite(tall, miniArt("drift"), size(.66), size(.3), .5, .8) };
    return { it, el: roundSprite(tall, roundFish(i), size(.27), size(.15), .5, 1) };
  });
  const SPAN = 6, pines = Array.from({ length: 7 }, (_, i) => ({
    s: i * SPAN / 7, u: [-1.65, 2.2, -1.9, 1.65, -2.4, 1.75, 2.8][i], el: roundSprite(tall, miniArt("pine"), h * .3, h * .42, .5, .95) }));
  const glints = Array.from({ length: 3 }, (_, i) => ({ s: i * SPAN / 3, u: [-.6, .5, -.1][i], el: roundSprite(flat, "", 46, 5, .5, .5, "mr-glint") }));

  // ── Sausage on his ring
  const sealW = Math.min(w * .4, h * .34), T = sealW * 1.02, sealY = Y(SEAL_Z);
  const shadow = roundSprite(tall, "", T, T * .24, .5, .5, "mr-shadow");
  const seal = roundSprite(tall, miniTubeHtml(), T, T * .5, .5, .9);
  const splash = roundSprite(tall, miniArt("splash"), T * 1.44, T * .75, .5, .8);
  shadow.order(8999); seal.order(9000); splash.order(9100);

  // ── the sea at the end, ready from the start so that it opens without a hitch
  const ramp = Math.min(w * .48, h * .5), shore = h * .55, sea = layer("mr-layer mr-sea-scene", `<div style="inset:0;background:linear-gradient(#7fb9f2,#dff1ff 55%)"></div>
    <div style="left:${(w - wide) / 2}px;width:${wide}px;bottom:${h - shore - 8}px">${miniArt("snow-hills")}</div>
    <div style="left:0;right:0;top:${shore}px;bottom:0;background:linear-gradient(#6fc4ec,#2b7fc0)"></div>
    <div style="left:-4%;width:108%;top:${h * .64}px">${miniArt("waves")}</div>
    <div style="left:-6px;top:${h * .62 - ramp * .82}px;width:${ramp}px">${miniArt("ramp")}</div>
    <div style="left:${w * .06}px;top:${h * .84}px;width:${half * .6}px">${miniArt("ice-floe")}</div><div style="left:${w * .06 + half * .1}px;top:${h * .86 - half * .36}px;width:${half * .4}px">${animalSvg(1)}</div>`);
  world.appendChild(tall);   // he and the splash are drawn over that scene
  let seaNear = false, seaShown = false, landed = false, hinted = r.s > r.firstCrack, tilt = 0, lastU = r.u;
  const rider = seal.el.querySelector(".mini-seal"), mood = (m, seconds) => kit.mood(rider, m, seconds);

  const drawSea = () => {
    if (!seaShown) {
      seaShown = true;
      sea.classList.add("near", "on");
      for (const t of things) { t.el.hide(); t.flags?.forEach(f => f.el.hide()); }
      pines.forEach(p => p.el.hide()); shadow.hide(); splash.hide();
    }
    const f = Math.min(1, r.seaTime / 1.1), x = ramp * .6 + (w * .68 - ramp * .6) * f, y = h * (.56 + .22 * f) - Math.sin(f * Math.PI) * h * .22;
    const bob = f < 1 || kit.calm ? 0 : Math.sin(r.seaTime * 5) * 3;
    seal.put(x, y + bob, 1, 1, kit.calm ? 0 : (1 - f) * 18);
    if (f === 1) {
      const k = Math.min(1, (r.seaTime - 1.1) / .2), gone = roundClamp((r.seaTime - 1.9) / .4, 0, 1);
      if (gone < 1) splash.put(x, y + T * .1, 1, k * (1 - gone)); else splash.hide();
      if (!landed) { landed = true; mood("happy", 9); kit.say("seaDone", w * .5, h * .34, 3); }
    }
  };

  // No hearts left: he spins on his ring like a top, with stars around his head.
  const stars = [0, 1, 2].map(() => roundSprite(tall, miniArt("star"), 24, 24, .5, .5));
  stars.forEach(s => s.order(9200));
  const drawOver = () => {
    const x = X(r.u, SEAL_Z), f = Math.min(1, r.overTime / .5), a = r.overTime * 5;
    if (kit.calm) seal.put(x, sealY); else seal.put(x, sealY - Math.sin(f * Math.PI) * h * .06, Math.cos(a * 1.6) < 0 ? -1 : 1, 1, Math.sin(a) * 9);
    if (f < 1) splash.put(x, sealY + T * .1, 1, 1 - f * .9); else splash.hide();
    stars.forEach((s, i) => { const b = (kit.calm ? 0 : a) + i * 2.1; s.put(x + Math.cos(b) * T * .36, sealY - sealW * .82 + Math.sin(b) * T * .09); });
  };

  return {
    perUnit: half / SEAL_Z,
    draw(dt) {
      if (r.phase === "sea") return drawSea();
      if (r.phase === "over") return drawOver();
      if (!seaNear && r.s > r.finish - 2.5) { seaNear = true; sea.classList.add("near"); }
      for (const { it, el, flags } of things) {
        const z = zOf(it.s);
        if (it.type === "crack") {
          const z2 = z + C.crack * DEPTH, z1 = Math.max(z, .8);
          if (z > SEEN || z2 < .98) { el.hide(); flags.forEach(f => f.el.hide()); continue; }
          el.put(cx, Y(z1), NEAR / z1, ground * (1 / z1 - 1 / z2) / (ground * .4));
          for (const f of flags) { if (z < .75) { f.el.hide(); continue; } f.el.put(X(f.u, z), Y(z), 1 / z); f.el.order((z < SEAL_Z ? 15000 : 5000) - Math.round(it.s * 10)); }
          continue;
        }
        if (z > SEEN || z < .72 || (it.taken && it.type === "fish")) { el.hide(); continue; }
        if (it.type === "boost") { el.put(X(it.u, z), Y(z), NEAR / z, NEAR * NEAR / (z * z)); continue; }
        el.put(X(it.u, z), Y(z) - (it.up ? h * .2 / z : 0), NEAR / z);
        el.order((z < SEAL_Z ? 15000 : 5000) - Math.round(it.s * 10));
      }
      for (const p of pines) {
        const first = (.5 - SEAL_Z) / DEPTH, d = first + (((p.s - r.s - first) % SPAN) + SPAN) % SPAN, z = SEAL_Z + d * DEPTH;
        p.el.put(X(p.u, z), Y(z), .9 / z);
        p.el.order((d < 0 ? 15000 : 5000) - Math.round((r.s + d) * 10));
      }
      if (!kit.calm) for (const g of glints) {
        const d = -.3 + (((g.s - r.s + .3) % SPAN) + SPAN) % SPAN, z = SEAL_Z + d * DEPTH;
        g.el.put(X(g.u, z), Y(z), 1 / z);
      }
      const t = r.air > 0 ? 1 - r.air / C.air : 0, up = 4 * t * (1 - t) * h * .17, x = X(r.u, SEAL_Z);
      if (dt) { tilt = roundEase(tilt, roundClamp((r.u - lastU) / dt * 9, -14, 14), 10, dt); lastU = r.u; }
      const under = r.splashLeft > 0 ? Math.min(1, (C.splash - r.splashLeft) * 6, r.splashLeft * 5) : 0;
      shadow.put(x, sealY - T * .03, 1 - up / h);
      seal.put(x, sealY - up + under * T * .1, 1, 1, kit.calm ? 0 : tilt);
      if (under) splash.put(x, sealY + T * .1, 1, under); else splash.hide();
      if (!hinted && r.s > r.firstCrack - .6 * r.speed) { hinted = true; if (!r.air) kit.say("jumpNow", cx, h * .5, .9); }
    },
    event(name) {
      const x = X(r.u, SEAL_Z), y = sealY - sealW;
      if (name === "jump") kit.say("hop", x, y - h * .17, .6);
      if (name === "splash") { mood("oops"); kit.say("splash", x, y, 1); }
      if (name === "drift") { mood("oops"); kit.say("drift", x, y, .9); }
      if (name === "over") kit.say("slideOver", x, y, 3);
      if (name === "boost") { mood("happy"); kit.say("boost", x, y, .8); }
    },
  };
}
