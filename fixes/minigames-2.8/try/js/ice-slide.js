// «Ледяная горка». First the rules (no page, tested in Node), then the picture.
// Place on the run is measured in seconds of an even ride, u across it from -1 to 1.
const SLIDE_RUN = {
  finish: 46.5, sea: 2.8,            // the run, then the jump into the sea, seconds
  air: 0.85, forgive: 0.15,          // a jump; a late or an early tap is forgiven this much
  splash: 1, crack: 0.5, edge: 0.78, // in the water; crack length; how far he can steer
  boost: [1.35, 1.2], drift: [0.45, 0.9],   // speed times, for seconds
  reach: { fish: 0.3, drift: 0.46, boost: 0.36 },
};
const SLIDE_TRACK = [
  ["fish", 6, .3], ["fish", 6.7, .45], ["fish", 7.4, .5], ["fish", 10, -.3], ["fish", 10.7, -.5],
  ["crack", 15],
  ["drift", 20, -.5], ["fish", 20, .45], ["boost", 22.3, .35], ["crack", 25], ["fish", 25.25, .1, 1],
  ["drift", 28.5, .5], ["fish", 28.5, -.45], ["crack", 32.5], ["boost", 35, -.15],
  ["drift", 37.5, -.5], ["fish", 37.5, .4], ["crack", 41],
  ["fish", 43, .3], ["fish", 43.7, 0], ["fish", 44.4, -.3],
];

// side: 1 or -1, the same run or its mirror.
function createSlideRound({ side = 1 } = {}) {
  const C = SLIDE_RUN;
  const items = SLIDE_TRACK.map(([type, s, u = 0, up = 0]) => ({ type, s, u: u * side, up, taken: false }));
  let target = 0, dir = 0, wet = 0, queued = false, effect = 1, effectLeft = 0;
  const r = {
    items, events: [], time: 0, s: 0, u: 0, speed: 0.5, fish: 0, phase: "ride",
    air: 0, splashLeft: 0, seaTime: 0, done: false,
    progress: () => Math.min(1, r.s / C.finish),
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
      if (dir) r.steer(dir * 1.9 * dt);
      r.u = roundEase(r.u, target, 14, dt);
      if (r.splashLeft > 0) { swim(dt); return; }

      if ((effectLeft -= dt) <= 0) effect = 1;
      // Slow at the push and before the first crack, fastest in the last stretch.
      const pace = r.s < 3 ? 0.6 + r.s * 0.14 : r.s > 13.2 && r.s < 15.5 ? 0.75 : r.s >= 38 ? 1.25 : 1;
      r.speed = roundEase(r.speed, pace * effect, 6, dt);
      const from = r.s;
      r.s += r.speed * dt;
      if (r.air > 0 && (r.air -= dt) <= 0) { r.air = 0; if (queued) { queued = false; r.jump(); } }
      for (const it of items) if (!it.taken && it.type !== "crack" && it.s > from && it.s <= r.s) meet(it);

      const crack = items.find(it => it.type === "crack" && r.s >= it.s && r.s < it.s + C.crack);
      if (!crack || r.air > 0) wet = 0;
      else if ((wet += dt) > C.forgive) { wet = 0; r.splashLeft = C.splash; r.out = crack.s + C.crack + 0.1; tell("splash", crack); }
      if (r.s >= C.finish) { r.phase = "sea"; r.air = 0; tell("sea"); }
    },
  };
  const tell = (name, item) => r.events.push({ name, item });
  // In the water he waits, then climbs out on the far side.
  const swim = dt => {
    if (r.splashLeft < 0.35) r.s += (r.out - r.s) * Math.min(1, dt / r.splashLeft);
    if ((r.splashLeft -= dt) <= 0) { r.splashLeft = 0; r.s = r.out; r.speed = 0.6; effect = 1; }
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

// One vanishing point. z = 1 at the lower edge, larger is farther; he rides at SEAL_Z.
function slideView(world, r, kit) {
  const C = SLIDE_RUN, SEAL_Z = 1.22, DEPTH = kit.calm ? 1.2 : 1.6, FAR = 46, SEEN = 9;   // calm: everything nears a quarter slower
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
  const jag = (y, d) => Array.from({ length: 10 }, (_, i) => `${i * 30 - 5} ${y + (i % 2 ? d : -d)}`);
  const crackArt = `<svg viewBox="0 0 260 60" preserveAspectRatio="none"><path d="M${jag(54, 4).join("L")}L${jag(8, 4).reverse().join("L")}Z" fill="#2687c6" stroke="#17324f" stroke-width="4" stroke-linejoin="round"/><path d="M${jag(15, 4).join("L")}" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/></svg>`;
  const boostArt = `<svg viewBox="0 0 60 66" preserveAspectRatio="none">${[0, 21, 42].map(y => `<path d="M4 ${y + 20}L30 ${y + 3}L56 ${y + 20}V${y + 12}L30 ${y - 4}L4 ${y + 12}Z" transform="translate(0 3)" fill="#3fdcae" stroke="#17324f" stroke-width="2.6" stroke-linejoin="round"/>`).join("")}</svg>`;
  const things = r.items.map((it, i) => {
    if (it.type === "crack") return { it, el: roundSprite(flat, crackArt, size(2.3), ground * .4, .5, 1), flags: [-1.13, 1.13].map(u => ({ u, el: roundSprite(tall, roundArt("flag"), h * .14, h * .22, .2, .95) })) };
    if (it.type === "boost") return { it, el: roundSprite(flat, boostArt, size(.5), ground * .3, .5, .5) };
    if (it.type === "drift") return { it, el: roundSprite(tall, roundArt("drift"), size(.66), size(.3), .5, .8) };
    return { it, el: roundSprite(tall, roundFish(i), size(.27), size(.15), .5, 1) };
  });
  const SPAN = 6, pines = Array.from({ length: 7 }, (_, i) => ({
    s: i * SPAN / 7, u: [-1.65, 2.2, -1.9, 1.65, -2.4, 1.75, 2.8][i], el: roundSprite(tall, roundArt("pine"), h * .3, h * .42, .5, .95) }));
  const glints = Array.from({ length: 3 }, (_, i) => ({ s: i * SPAN / 3, u: [-.6, .5, -.1][i], el: roundSprite(flat, "", 46, 5, .5, .5, "mr-glint") }));

  // ── Sausage on his ring
  const sealW = Math.min(w * .4, h * .34), T = sealW * 1.02, sealY = Y(SEAL_Z);
  const [back, front] = roundArts("tube-back", "tube-front");
  const shadow = roundSprite(tall, "", T, T * .24, .5, .5, "mr-shadow");
  const seal = roundSprite(tall, `<div class="mr-ring">${back}</div><div class="mr-rider">${miniSealHtml()}</div><div class="mr-ring">${front}</div>`, T, T * .5, .5, .9);
  const splash = roundSprite(tall, roundArt("splash"), T * 1.44, T * .75, .5, .8);
  shadow.order(8999); seal.order(9000); splash.order(9100);

  // ── the sea at the end, ready from the start so that it opens without a hitch
  const shore = h * .55, sea = layer("mr-layer mr-sea-scene", `<div style="inset:0;background:linear-gradient(#7fb9f2,#dff1ff 55%)"></div>
    <div style="left:${(w - wide) / 2}px;width:${wide}px;bottom:${h - shore - 8}px">${miniArt("snow-hills")}</div>
    <div style="left:0;right:0;top:${shore}px;bottom:0;background:linear-gradient(#6fc4ec,#2b7fc0)"></div>
    ${svg(`<path d="M-5 ${h * .36}C${w * .12} ${h * .4} ${w * .16} ${h * .6} ${w * .36} ${h * .58}L${w * .33} ${h * .66}C${w * .14} ${h * .7} ${w * .06} ${h * .6} -5 ${h * .58}Z" fill="#dff2ff" stroke="#17324f" stroke-width="3.4" stroke-linejoin="round"/>`)}
    <div style="left:-4%;width:108%;top:${h * .64}px">${miniArt("waves")}</div>
    <div style="left:${w * .06}px;top:${h * .84}px;width:${half * .6}px">${miniArt("ice-floe")}</div><div style="left:${w * .06 + half * .1}px;top:${h * .86 - half * .36}px;width:${half * .4}px">${animalSvg(1)}</div>`);
  world.appendChild(tall);   // he and the splash are drawn over that scene
  let seaNear = false, seaShown = false, landed = false, hinted = r.s > 15, tilt = 0, lastU = r.u;
  const mood = m => miniSealReact(seal.el, m);

  const drawSea = () => {
    if (!seaShown) {
      seaShown = true;
      sea.classList.add("near", "on");
      for (const t of things) { t.el.hide(); t.flags?.forEach(f => f.el.hide()); }
      pines.forEach(p => p.el.hide()); shadow.hide(); splash.hide();
    }
    const f = Math.min(1, r.seaTime / 1.1), x = w * (.12 + .54 * f), y = h * (.5 + .28 * f) - Math.sin(f * Math.PI) * h * .26;
    const bob = f < 1 || kit.calm ? 0 : Math.sin(r.seaTime * 5) * 3;
    seal.put(x, y + bob, 1, 1, kit.calm ? 0 : (1 - f) * 18);
    if (f === 1) {
      const k = Math.min(1, (r.seaTime - 1.1) / .2), gone = roundClamp((r.seaTime - 1.9) / .4, 0, 1);
      if (gone < 1) splash.put(x, y + T * .1, 1, k * (1 - gone)); else splash.hide();
      if (!landed) { landed = true; mood("happy"); kit.say("seaDone", w * .5, h * .34, 3); }
    }
  };

  return {
    perUnit: half / SEAL_Z,
    draw(dt) {
      if (r.phase === "sea") return drawSea();
      if (!seaNear && r.s > C.finish - 2) { seaNear = true; sea.classList.add("near"); }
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
      const first = things.find(o => o.it.type === "crack").it;
      if (!hinted && r.s > first.s - .9) { hinted = true; if (!r.air) kit.say("jumpNow", cx, h * .5, .9); }
    },
    event(name) {
      const x = X(r.u, SEAL_Z), y = sealY - sealW;
      if (name === "jump") { mood("happy"); kit.say("hop", x, y - h * .17, .6); }
      if (name === "splash") { mood("oops"); kit.say("splash", x, y, 1); }
      if (name === "drift") { mood("oops"); kit.say("drift", x, y, .9); }
      if (name === "boost") { mood("happy"); kit.say("boost", x, y, .8); }
    },
  };
}

// The way in: const stop = playIceSlide(stage, result => …, { lang }).
function playIceSlide(stage, onFinish, { lang = "ru" } = {}) {
  return runMiniRound(stage, { kind: "slide", axis: "x", rules: createSlideRound({ side: Math.random() < .5 ? -1 : 1 }), view: slideView, onFinish, lang });
}
