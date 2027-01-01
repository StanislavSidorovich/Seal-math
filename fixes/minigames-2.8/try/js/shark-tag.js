// «Салки с акулой». First the rules (no page, tested in Node), then the picture.
// Place in the sea is measured in seconds of an even swim; y is 0 at the top, 1 at the sand.
const SHARK_RUN = {
  finish: 44.5, gate: 3.2,           // the swim, then the gap in the rock, seconds
  tickle: 1.5, rest: 6, most: 3,     // seconds of tickling, seconds of peace after it, times a round
  top: 0.2, bottom: 0.88, gap: 0.52, // how far he can steer; the height of the gap in the rock
  stream: 1.4, kelp: 0.5,            // speed times
  reach: { fish: 0.12, stream: 0.13 }, ahead: 0.25,
};
const SHARK_SEA = [
  // what, where, height (kelp: how tall), length
  ["fish", 4.5, .4], ["fish", 5.6, .55], ["fish", 6.7, .7], ["fish", 8.5, .5], ["fish", 10, .35],
  ["stream", 12.8, .32, 2.2], ["fish", 13.8, .32], ["kelp", 16.2, .5, 1], ["fish", 18.6, .6], ["kelp", 20.8, .42, 1],
  ["stream", 22.8, .62, 2.2], ["fish", 23.8, .62], ["kelp", 26.5, .55, 1], ["stream", 28, .32, 2.2], ["fish", 29, .32],
  ["kelp", 30.6, .38, 1], ["fish", 33, .7], ["kelp", 35.5, .5, 1], ["stream", 37.2, .3, 2.2], ["fish", 38.2, .3],
  ["kelp", 40, .45, 1], ["fish", 42.4, .5],
];

function createSharkRound() {
  const C = SHARK_RUN;
  const items = SHARK_SEA.map(([type, s, y, len = 0]) => ({ type, s, y, len, taken: false }));
  let target = 0.5, dir = 0;
  const r = {
    items, events: [], time: 0, s: 0, y: 0.5, speed: 0.6, fish: 0, phase: "swim", done: false,
    gap: 0.3, tickleLeft: 0, restLeft: 0, tickles: 0, gateTime: 0, place: null,
    progress: () => Math.min(1, r.s / C.finish),
    steer(dy) { target = roundClamp(target + dy, C.top, C.bottom); },
    hold(d) { dir = d; },
    step(dt) {
      r.time += dt;
      if (dir) r.steer(dir * 0.8 * dt);
      if (r.s > C.finish - 1.3) target = roundEase(target, C.gap, 7, dt);   // the current leads him to the gap
      r.y = roundEase(r.y, target, 12, dt);
      if (r.phase === "gate") {
        r.gateTime += dt;
        r.s = C.finish + 0.85 * Math.min(1, r.gateTime);
        r.done = r.gateTime >= C.gate;
        return;
      }
      const at = items.find(it => it.len && r.s >= it.s && r.s < it.s + it.len &&
        (it.type === "kelp" ? r.y > 1 - it.y + 0.04 : Math.abs(r.y - it.y) < C.reach.stream));
      if (at && at !== r.place && r.tickleLeft <= 0) tell(at.type, at);
      r.place = at || null;

      const pace = r.tickleLeft > 0 ? 0.3 : at ? C[at.type] : 1;
      r.speed = roundEase(r.speed, pace, 8, dt);
      const from = r.s;
      r.s += r.speed * dt;
      for (const it of items) if (it.type === "fish" && !it.taken && it.s - C.ahead > from && it.s - C.ahead <= r.s && Math.abs(it.y - r.y) < C.reach.fish) {
        it.taken = true; r.fish++; tell("fish", it);
      }
      shark(dt, at);
      if (r.s >= C.finish) { r.phase = "gate"; r.tickleLeft = 0; tell("gate"); }
    },
  };
  const tell = (name, item) => r.events.push({ name, item });
  // gap: 1 far behind, 0 the feather touches. Only kelp lets her come that close.
  const shark = (dt, at) => {
    if (r.tickleLeft > 0) {
      if ((r.tickleLeft -= dt) <= 0) { r.tickleLeft = 0; r.restLeft = C.rest; tell("free"); }
      return;
    }
    r.restLeft = Math.max(0, r.restLeft - dt);
    const calm = r.restLeft > 0 || r.tickles >= C.most;
    if (at?.type === "kelp") r.gap -= 0.36 * dt;
    else r.gap += roundClamp((calm ? 0.9 : at ? 0.8 : r.s > 36 ? 0.38 : 0.6) - r.gap, -0.15 * dt, (calm ? 0.5 : 0.22) * dt);
    if (calm) r.gap = Math.max(r.gap, 0.15);
    if (r.gap <= 0) { r.gap = 0; r.tickles++; r.tickleLeft = C.tickle; tell("tickle"); }
  };
  return r;
}

function sharkView(world, r, kit) {
  const C = SHARK_RUN, w = world.clientWidth, h = world.clientHeight, P = w * (kit.calm ? .315 : .42), sx = w * .45;   // calm: a quarter slower
  const S = Math.min(w * .54, h * .5, 270), W = S * .6, H = W * 130 / 232;
  const X = s => sx + (s - r.s) * P;
  const layer = cls => { const el = document.createElement("div"); el.className = cls; world.appendChild(el); return el; };
  const behind = layer("mr-layer"), middle = layer("mr-layer"), over = layer("mr-layer");

  // The sand: a piece, its mirror, the piece again, so the edges always meet. Each is
  // cut a little inside the drawing, whose sides have an outline.
  const fw = Math.round(Math.max(w, 480)), fh = fw * .15;
  const floor = roundSprite(behind, [0, 1, 0].map((m, i) => `<div class="mr-floor" style="left:${i * fw}px;width:${fw}px${m ? ";transform:scaleX(-1)" : ""}">${miniArt("sea-floor")}</div>`).join(""), fw * 3, fh, 0, 1);
  const bubbles = Array.from({ length: 5 }, (_, i) => ({ i, el: roundSprite(behind, "", 7 + i * 2, 7 + i * 2, .5, .5, "mr-bubble") }));

  const streamArt = (L, T) => `<svg viewBox="0 0 ${L} ${T}"><rect x="0" y="0" width="${L}" height="${T}" rx="${T / 2}" fill="#c9fbff" opacity=".42"/>${[.1, .32, .54, .76].map((a, i) =>
    `<path d="M${a * L} ${T * (i % 2 ? .68 : .34)}h${L * .13}m-9 -8l10 8l-10 8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</svg>`;
  // Kelp fills the whole stretch that slows him, whatever the screen's shape.
  const kelpArt = (L, T) => { const n = Math.max(1, Math.round(L / (T * .5))); return `<div class="mr-kelp">${Array.from({ length: n }, () => roundArt("kelp").replace("<svg", '<svg preserveAspectRatio="none"')).join("")}</div>`; };
  const fishW = W * .32;
  const things = r.items.map((it, i) => {
    if (it.type === "stream") return { it, el: roundSprite(behind, streamArt(it.len * P, h * C.reach.stream * 2), it.len * P, h * C.reach.stream * 2, 0, .5) };
    if (it.type === "kelp") return { it, el: roundSprite(over, kelpArt(it.len * P, h * it.y), it.len * P, h * it.y, 0, 1) };
    return { it, el: roundSprite(middle, roundFish(i), fishW, fishW * .53, .5, .5) };
  });

  // The swimming body is new, the head is his own, so hats, goggles and scarves stay on.
  const wear = equippedOverlayParts().filter(ridesHead).map(p => `<use href="#${p}" width="260" height="220"/>`).join("");
  const face = (cls, art) => `<g class="${cls}">${miniArt(art).replace("<svg", '<svg width="260" height="220"')}</g>`;
  const seal = roundSprite(middle, `<svg viewBox="26 8 232 130" style="transform:scaleX(-1)">${roundArt("seal-swim").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "")}<use href="#sausage-head" width="260" height="220"/>${face("mini-face-happy", "face-happy")}${face("mini-face-oops", "face-wince")}${wear}</svg>`, W, H, .5, .5, "mr-swimmer");
  const [body, arm] = roundArts("shark", "shark-arm");
  const shark = roundSprite(middle, `<div class="mr-ring">${body}</div><div class="mr-ring mr-arm">${arm}</div>`, S, S * 190 / 270, .5, .5);
  const star = `<svg viewBox="0 0 20 20"><path d="M10 1L12.500 7.500L19 10L12.500 12.500L10 19L7.500 12.500L1 10L7.500 7.500Z" fill="#ffe15a" stroke="#17324f" stroke-width="2"/></svg>`;
  const stars = [[-.5, -.7], [.5, -.6], [-.3, .8], [.6, .6]].map(([x, y]) => ({ x, y, el: roundSprite(over, star, 20, 20, .5, .5) }));

  // The gap lets him through and holds her: taller than he is, lower than she is.
  const open = S * .5, mid = h * C.gap, cw = S * .46, upH = mid - open / 2, loH = h - mid - open / 2;
  const rock = (T, flip) => `<svg viewBox="0 0 100 ${T}" preserveAspectRatio="none"><g${flip ? ` transform="translate(0 ${T}) scale(1 -1)"` : ""} fill="#8ba3c0" stroke="#17324f" stroke-width="3.4" stroke-linejoin="round"><path d="M4 -8L14 ${T * .3}L5 ${T * .6}L20 ${T - 14}Q50 ${T + 8} 80 ${T - 14}L95 ${T * .6}L84 ${T * .3}L97 -8Z"/><path d="M36 ${T * .25}l16 ${T * .14}l-10 ${T * .12}" fill="none" opacity=".5"/></g></svg>`;
  const cliffs = [roundSprite(over, rock(upH, false), cw, upH, .5, 0), roundSprite(over, rock(loH, true), cw, loH, .5, 1)];

  let sharkY = r.y, tilt = 0, lastY = r.y, stuck = false, greeted = r.time > 0.5;
  const sealAt = { x: sx, y: r.y * h };
  const mood = (m, seconds) => { seal.el.classList.remove("happy", "oops"); if (m) seal.el.classList.add(m); moodLeft = seconds; };
  let moodLeft = 0;

  return {
    perUnit: h,
    draw(dt) {
      const gate = r.phase === "gate" ? r.gateTime : 0, wave = kit.calm ? 0 : Math.sin(r.time * 7);
      floor.put(-((r.s * P) % (fw * 2)), h + 2);
      for (const b of bubbles) {
        if (kit.calm) { b.el.put(w * (.1 + b.i * .2), h * (.3 + b.i * .1)); continue; }
        const t = (r.time * .16 + b.i * .21) % 1;
        b.el.put((((b.i * .23 * w - r.s * P * .5) % w) + w) % w, h * (1 - t * .9));
      }
      for (const { it, el } of things) {
        const x = X(it.s);
        if (it.taken || x > w + 30 || x + it.len * P < -30) { el.hide(); continue; }
        el.put(x, it.type === "kelp" ? h + 2 : it.y * h);
      }
      if (dt) { tilt = roundEase(tilt, roundClamp((r.y - lastY) / dt * 45, -24, 24), 9, dt); lastY = r.y; }
      if ((moodLeft -= dt) <= 0 && moodLeft + dt > 0) mood("", 0);

      const away = roundClamp((gate - .9) / .9, 0, 1);
      sealAt.x = sx + (w * .76 - sx) * away; sealAt.y = r.y * h;
      const shake = r.tickleLeft > 0 && !kit.calm ? Math.sin(r.time * 30) * 4 : 0;
      seal.put(sealAt.x, sealAt.y + wave * 1.5, 1, 1, (kit.calm ? 0 : tilt) + shake);

      const cliffX = X(C.finish + .3);
      cliffs.forEach((c, i) => (cliffX < w + cw ? c.put(cliffX, i ? h + 2 : -2) : c.hide()));

      // At gap 0 the tip of the feather is on his tail.
      sharkY = roundEase(sharkY, r.phase === "gate" ? C.gap : r.y, r.tickleLeft > 0 ? 8 : 2.6, dt);
      let x = sx - W * .5 - S * .62 - r.gap * w * .18;
      if (gate) x += (cliffX + S * .12 - x) * roundClamp(gate / 1.2, 0, 1);
      if (gate > 1.2 && !kit.calm) x += Math.sin(r.time * 22) * 2.5;
      shark.put(x, sharkY * h + S * .04, 1, 1, wave * 1.5 - 3);
      if (gate > 1.3 && !stuck) { stuck = true; mood("happy", 9); kit.say("stuck", x + S * .3, mid - S * .32, 3); }
      for (const s of stars) if (r.tickleLeft > 0) s.el.put(sealAt.x + s.x * W, sealAt.y + s.y * H, kit.calm ? 1 : .8 + .3 * Math.sin(r.time * 14 + s.x * 9)); else s.el.hide();
      if (!greeted) { greeted = true; kit.say("sharkStart", x + S * .5, sharkY * h - S * .3, 1.8); }
    },
    event(name) {
      const y = sealAt.y - H * .6;
      if (name === "kelp") { mood("oops", .8); kit.say("kelp", sealAt.x, y, 1); }
      if (name === "stream") { mood("happy", .8); kit.say("stream", sealAt.x, y, .8); }
      if (name === "tickle") { mood("happy", C.tickle); shark.el.classList.add("tickling"); kit.say("tag", sx - W * .6, y, .6); }
      if (name === "free" || name === "gate") shark.el.classList.remove("tickling");
      if (name === "free") kit.say("giggle", sealAt.x, y, 1);
    },
  };
}

// The way in: const stop = playSharkTag(stage, result => …, { lang }).
function playSharkTag(stage, onFinish, { lang = "ru" } = {}) {
  return runMiniRound(stage, { kind: "shark", axis: "y", rules: createSharkRound(), view: sharkView, onFinish, lang });
}
