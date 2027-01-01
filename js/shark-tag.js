// Shark Tag («Салки с акулой»). First the rules (no page in them, tested in Node),
// then the picture. A place in the sea is measured in seconds of an even swim at
// the calm speed; y is 0 at the top, 1 at the sand.
const SHARK_RUN = {
  time: 44.5, gate: 3.2, over: 2.4,  // the swim; the gap in the rock; the scene with no hearts left
  tickle: 1.5, most: 3,              // seconds of tickling; times a round where there are no hearts
  top: 0.2, bottom: 0.88, gap: 0.52, // how far he can steer; the height of the gap in the rock
  stream: 1.4, kelp: 0.5, slip: 0.04, // speed times; how deep into the tips of the kelp he may go
  reach: { fish: 0.12, stream: 0.13 }, ahead: 0.25,
  place: 0.45,                       // where he swims, across the width
};
// speed, every, last: as in SLIDE_LEVELS. tall: how much of the sea kelp takes.
// rest: seconds of peace after a tickle. near: how close she keeps, 1 is far.
// zoom: how much of the width one second of the calm swim takes.
const SHARK_LEVELS = [
  { speed: 1,    hearts: null,         every: [4.8, 5.6], tall: [.38, .56], rest: 6, near: .6,  last: 1.08, zoom: .42 },
  { speed: 1.15, hearts: ROUND_HEARTS, every: [4.5, 5.2], tall: [.56, .66], rest: 4, near: .55, last: 1.1,  zoom: .4 },
  { speed: 1.4,  hearts: ROUND_HEARTS, every: [4.1, 4.8], tall: [.56, .68], rest: 3, near: .5,  last: 1.1,  zoom: .34 },
];
const SHARK_LAST = 37;   // the last, fastest stretch begins here, seconds

// The sea from a seed: fish alone at first, then kelp (from the sand or hanging
// from the ice), gift, kelp, gift (a stream with a fish in it, or a fish alone).
function makeSharkSea(level, seed) {
  const L = SHARK_LEVELS[level], dice = roundDice(seed), out = [];
  const add = (type, at, y, len = 0, hangs = false) => out.push({ type, at, y, len, hangs });
  const start = dice.pick([[.4, .55, .7, .5], [.65, .5, .35, .5], [.5, .35, .35, .6], [.35, .5, .7, .75], [.6, .7, .5, .35]]);
  start.forEach((y, i) => add("fish", 4.5 + i * 1.3, y));

  const times = [];
  for (let at = dice.between(12, 13); at <= 41; at += dice.between(...L.every)) times.push(at);
  const sides = roundRow(dice, times.length, "sand", Math.round(times.length * dice.between(.45, .65)), "ice");
  const free = times.map((at, i) => {        // the middle of the free water beside the kelp
    const y = i ? dice.between(...L.tall) : L.tall[0], hangs = sides[i] === "ice";
    add("kelp", at, y, 1, hangs);
    return ["fish", at + .8, hangs ? (y + SHARK_RUN.bottom) / 2 : (1 - y + SHARK_RUN.top) / 2];
  });
  let fish = ROUND_FISH - start.length - 2;
  const gaps = times.slice(0, -1), streams = new Set(dice.mix(gaps).slice(0, Math.ceil(gaps.length / 2)));
  gaps.forEach(at => {
    const y = dice.between(.3, .72);
    // The stream is over before the next kelp comes into sight.
    if (streams.has(at)) add("stream", at + 1.3, y, 1.5);
    add("fish", at + 2.2, y); fish--;
  });
  dice.mix(free).slice(0, fish).forEach(s => add(...s));
  add("fish", 42.7, dice.between(.4, .6)); add("fish", 43.6, SHARK_RUN.gap);
  return out.sort((a, b) => a.at - b.at).map(({ type, at, y, len, hangs }) => ({ type, s: at * L.speed, y, len: len * L.speed, hangs, taken: false }));
}
const inKelp = (it, y) => (it.hangs ? y < it.y - SHARK_RUN.slip : y > 1 - it.y + SHARK_RUN.slip);

function createSharkRound({ level = 1, seed = 1 } = {}) {
  const C = SHARK_RUN, L = SHARK_LEVELS[level], finish = C.time * L.speed;
  const items = makeSharkSea(level, seed);
  let target = 0.5, dir = 0;
  const r = {
    items, events: [], time: 0, s: 0, y: 0.5, speed: 0.6, fish: 0, phase: "swim", finish, hearts: L.hearts, zoom: L.zoom,
    gap: 0.3, tickleLeft: 0, restLeft: 0, tickles: 0, gateTime: 0, overTime: 0, place: null, done: false, lost: false,
    progress: () => Math.min(1, r.s / finish),
    steer(dy) { target = roundClamp(target + dy, C.top, C.bottom); },
    hold(d) { dir = d; },
    step(dt) {
      r.time += dt;
      if (r.phase === "over") { r.overTime += dt; r.done = r.lost = r.overTime >= C.over; return; }
      if (dir) r.steer(dir * 0.8 * dt);
      if (r.s > finish - 1.3 * L.speed) target = roundEase(target, C.gap, 7, dt);   // the current leads him to the gap
      r.y = roundEase(r.y, target, 12, dt);
      if (r.phase === "gate") {
        r.gateTime += dt;
        r.s = finish + 0.85 * Math.min(1, r.gateTime);
        r.done = r.gateTime >= C.gate;
        return;
      }
      const at = items.find(it => it.len && r.s >= it.s && r.s < it.s + it.len &&
        (it.type === "kelp" ? inKelp(it, r.y) : Math.abs(r.y - it.y) < C.reach.stream));
      if (at && at !== r.place && r.tickleLeft <= 0) tell(at.type, at);
      r.place = at || null;

      const pace = r.tickleLeft > 0 ? 0.3 : (at ? C[at.type] : 1) * (r.s >= SHARK_LAST * L.speed ? L.last : 1);
      r.speed = roundEase(r.speed, L.speed * pace, 8, dt);
      const from = r.s;
      r.s += r.speed * dt;
      for (const it of items) if (it.type === "fish" && !it.taken && it.s - C.ahead > from && it.s - C.ahead <= r.s && Math.abs(it.y - r.y) < C.reach.fish) {
        it.taken = true; r.fish++; tell("fish", it);
      }
      shark(dt, at);
      if (r.phase === "swim" && r.s >= finish) { r.phase = "gate"; r.tickleLeft = 0; tell("gate"); }
    },
  };
  const tell = (name, item) => r.events.push({ name, item });
  // gap: 1 far behind, 0 the feather touches. Only kelp lets her come that close.
  const shark = (dt, at) => {
    if (r.tickleLeft > 0) {
      if ((r.tickleLeft -= dt) <= 0) { r.tickleLeft = 0; r.restLeft = L.rest; tell("free"); }
      return;
    }
    r.restLeft = Math.max(0, r.restLeft - dt);
    const calm = r.restLeft > 0 || (r.hearts === null && r.tickles >= C.most);
    if (at?.type === "kelp") r.gap -= 0.36 * dt;
    else r.gap += roundClamp((calm ? 0.9 : at ? 0.8 : r.s > SHARK_LAST * L.speed ? 0.38 : L.near) - r.gap, -0.15 * dt, (calm ? 0.5 : 0.22) * dt);
    if (calm) r.gap = Math.max(r.gap, 0.15);
    if (r.gap > 0) return;
    r.gap = 0; r.tickles++;
    tell("tickle");
    if (r.hearts !== null && --r.hearts === 0) { r.phase = "over"; tell("over"); }
    else r.tickleLeft = C.tickle;
  };
  return r;
}

function sharkView(world, r, kit) {
  const C = SHARK_RUN, w = world.clientWidth, h = world.clientHeight, P = w * r.zoom * (kit.calm ? .75 : 1), sx = w * SHARK_RUN.place;   // calm: a quarter slower
  const S = Math.min(w * .54, h * .5, 270), W = S * .6, H = W * 130 / 232;
  const X = s => sx + (s - r.s) * P;
  const layer = cls => { const el = document.createElement("div"); el.className = cls; world.appendChild(el); return el; };
  const behind = layer("mr-layer"), middle = layer("mr-layer"), over = layer("mr-layer");

  // The sand: a piece, its mirror, the piece again, so the edges always meet. Each is
  // cut a little inside the drawing, whose sides have an outline.
  const fw = Math.round(Math.max(w, 480)), fh = fw * .15;
  const floor = roundSprite(behind, [0, 1, 0].map((m, i) => `<div class="mr-floor" style="left:${i * fw}px;width:${fw}px${m ? ";transform:scaleX(-1)" : ""}">${miniArt("sea-floor")}</div>`).join(""), fw * 3, fh, 0, 1);
  const bubbles = Array.from({ length: 5 }, (_, i) => ({ i, el: roundSprite(behind, "", 7 + i * 2, 7 + i * 2, .5, .5, "mr-bubble") }));

  const streamArt = `<div class="mr-stream">${miniArt("stream-arrow").repeat(4)}</div>`;
  // Kelp fills the whole stretch that slows him, whatever the screen's shape.
  const kelpArt = (L, T) => { const n = Math.max(1, Math.round(L / (T * .5))); return `<div class="mr-kelp">${miniArt("kelp").replace("<svg", '<svg preserveAspectRatio="none"').repeat(n)}</div>`; };
  const fishW = W * .32;
  const things = r.items.map((it, i) => {
    if (it.type === "stream") return { it, el: roundSprite(behind, streamArt, it.len * P, h * C.reach.stream * 2, 0, .5) };
    if (it.type === "kelp") return { it, el: roundSprite(over, kelpArt(it.len * P, h * it.y), it.len * P, h * it.y, 0, it.hangs ? 0 : 1, it.hangs ? "mr-hangs" : "") };
    return { it, el: roundSprite(middle, roundFish(i), fishW, fishW * .53, .5, .5) };
  });

  const seal = roundSprite(middle, miniSwimHtml(), W, H, .5, .5, "mr-swimmer");
  const shark = roundSprite(middle, miniSharkHtml(), S, S * 190 / 270, .5, .5);
  const stars = [[-.5, -.7], [.5, -.6], [-.3, .8], [.6, .6]].map(([x, y]) => ({ x, y, el: roundSprite(over, miniArt("star"), 20, 20, .5, .5) }));

  // The gap lets him through and holds her: taller than he is, lower than she is.
  const open = S * .5, mid = h * C.gap, cw = S * .46, upH = mid - open / 2, loH = h - mid - open / 2;
  const cliffs = [roundSprite(over, miniArt("cliff"), cw, upH, .5, 0), roundSprite(over, miniArt("cliff"), cw, loH, .5, 1, "mr-hangs")];

  let sharkY = r.y, tilt = 0, lastY = r.y, stuck = false, greeted = r.time > 0.5;
  const sealAt = { x: sx, y: r.y * h };
  const mood = (m, seconds) => kit.mood(seal.el, m, seconds);
  const face = name => { shark.el.classList.toggle("laugh", name === "laugh"); shark.el.classList.toggle("oops", name === "oops"); };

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
        el.put(x, it.type !== "kelp" ? it.y * h : it.hangs ? -2 : h + 2);
      }
      if (dt) { tilt = roundEase(tilt, roundClamp((r.y - lastY) / dt * 45, -24, 24), 9, dt); lastY = r.y; }

      const away = roundClamp((gate - .9) / .9, 0, 1);
      sealAt.x = sx + (w * .76 - sx) * away; sealAt.y = r.y * h;
      const caught = r.tickleLeft > 0 || r.phase === "over", shake = caught && !kit.calm ? Math.sin(r.time * 30) * 4 : 0;
      seal.put(sealAt.x, sealAt.y + wave * 1.5, 1, 1, (kit.calm ? 0 : tilt) + shake);

      const cliffX = X(r.finish + .3);
      cliffs.forEach((c, i) => (cliffX < w + cw ? c.put(cliffX, i ? h + 2 : -2) : c.hide()));

      // At gap 0 the tip of the feather is on his tail.
      sharkY = roundEase(sharkY, r.phase === "gate" ? C.gap : r.y, caught ? 8 : 2.6, dt);
      let x = sx - W * .5 - S * .62 - r.gap * w * .18;
      if (gate) x += (cliffX + S * .12 - x) * roundClamp(gate / 1.2, 0, 1);
      if (gate > 1.2 && !kit.calm) x += Math.sin(r.time * 22) * 2.5;
      shark.put(x, sharkY * h + S * .04, 1, 1, wave * 1.5 - 3);
      if (gate > 1.3 && !stuck) { stuck = true; face("oops"); mood("happy", 9); kit.say("stuck", x + S * .3, mid - S * .32, 3); }
      for (const s of stars) if (caught) s.el.put(sealAt.x + s.x * W, sealAt.y + s.y * H, kit.calm ? 1 : .8 + .3 * Math.sin(r.time * 14 + s.x * 9)); else s.el.hide();
      if (!greeted) { greeted = true; kit.say("sharkStart", x + S * .5, sharkY * h + (h < 340 ? S * .5 : -S * .3), 1.8); }
    },
    event(name) {
      const y = sealAt.y - H * .6;
      if (name === "kelp") { mood("oops", .8); kit.say("kelp", sealAt.x, y, 1); }
      if (name === "stream") { mood("happy", .8); kit.say("stream", sealAt.x, y, .8); }
      if (name === "tickle") { mood("happy", C.tickle); face("laugh"); shark.el.classList.add("tickling"); kit.say("tag", sx - W * .6, y, .6); }
      if (name === "over") { mood("happy", 9); kit.say("sharkOver", sx - W * .2, y, 3); }
      if (name === "free" || name === "gate") { shark.el.classList.remove("tickling"); face(""); }
      if (name === "free") kit.say("giggle", sealAt.x, y, 1);
    },
  };
}
