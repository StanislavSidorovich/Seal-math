// What Ice Slide and Shark Tag share: the choice of speed, the road to the
// finish, hearts, the fish count, the speech bubble and the frame around a round.
// Each game's rules and picture are in js/ice-slide.js and js/shark-tag.js.

// The three speeds, easiest first. The last one chosen is kept per game in
// state.miniLevels; a game never played opens on the middle one.
const ROUND_LEVELS = ["roundCalm", "roundNormal", "roundFast"];
const ROUND_GAMES = {
  slide: { axis:"x", title:"minigame_slide_title", how:"slideHow", keys:"slideKeys", ask:"slideAsk", rules: o => createSlideRound(o), view: (...a) => slideView(...a) },
  shark: { axis:"y", title:"minigame_shark_title", how:"sharkHow", keys:"sharkKeys", ask:"sharkAsk", rules: o => createSharkRound(o), view: (...a) => sharkView(...a) },
};
const ROUND_FISH = 12;      // on every course
const ROUND_HEARTS = 3;

const roundClamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Moves v towards to, the same on a fast and a slow phone.
const roundEase = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));

// Chance from a seed (mulberry32): the same seed always gives the same course.
function roundDice(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    between: (a, b) => a + next() * (b - a),
    pick: list => list[Math.floor(next() * list.length)],
    mix(list) { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; },
  };
}
// Puts n things of kind a and the rest of kind b in a row, never three alike running.
function roundRow(dice, n, a, count, b) {
  for (let tries = 0; ; tries++) {
    const row = dice.mix(Array.from({ length: n }, (_, i) => (i < count ? a : b)));
    if (tries > 60 || !row.some((x, i) => i > 1 && x === row[i - 1] && x === row[i - 2])) return row;
  }
}

// ─── The picture ─────────────────────────────────────────────────────────────
const roundFish = i => {
  const [a, b] = MINI_FISH_COLORS[i % MINI_FISH_COLORS.length];
  return `<div style="--fish:${a};--fish-deep:${b}">${miniArt("fish")}</div>`;
};

// A picture with an anchor: (ax, ay) is the point of it that put() places.
// Drawn once in its largest size, after that only moved and scaled.
function roundSprite(parent, html, w, h, ax, ay, cls = "") {
  const el = document.createElement("div");
  el.className = `mr-sprite ${cls}`;
  el.style.cssText = `width:${w}px;height:${h}px;left:${-w * ax}px;top:${-h * ay}px;transform-origin:${ax * 100}% ${ay * 100}%`;
  el.innerHTML = html;
  parent.appendChild(el);
  let shown = false, order = null;
  return {
    el,
    put(x, y, sx = 1, sy = sx, turn = 0) {
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${turn ? ` rotate(${turn.toFixed(1)}deg)` : ""} scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
      if (!shown) { el.classList.add("on"); shown = true; }
    },
    hide() { if (shown) { el.classList.remove("on"); shown = false; } },
    order(n) { if (n !== order) { el.style.zIndex = n; order = n; } },
  };
}

// make()  a new round: the rules alone, with no page in them
// view(world, rules, kit)  draws it: { perUnit, draw(dt), event(name, item) }
// onFinish({ fish, seconds })  once, after the scene at the finish. Hearts gone:
// a short scene, then one button that starts a new round here.
// Returns stop(): ends it at any moment, empties the stage, never calls onFinish.
function runMiniRound(stage, { kind, axis, make, view, onFinish }) {
  const calm = !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  let rules, scene, hud, bubble, sayLeft, mood, turned = false, stopped = false, stopLoop = null;

  const kit = {
    calm,
    say(key, x, y, seconds = 1.1) {
      const text = tLearn(key), half = t(key).length * (stage.clientHeight < 340 ? 5 : 6) + 24;   // reckoned: measuring it costs a hitch
      if (y < 96) x += half + 50;   // no room above him: beside him
      const bx = roundClamp(x, half, stage.clientWidth - half), by = Math.max(y, 96);
      bubble.firstChild.innerHTML = text;
      bubble.style.transform = `translate3d(${bx.toFixed()}px,${by.toFixed()}px,0) translate(-50%,-100%)`;
      bubble.classList.add("on");
      sayLeft = seconds;
    },
    // His face: "happy", "oops" or "" for the usual one.
    mood(el, name, seconds = .9) {
      if (mood && (mood.el !== el || mood.name !== name)) mood.el.classList.remove(mood.name);
      if (name && mood?.name !== name) el.classList.add(name);
      mood = name ? { el, name, left: seconds } : null;
    },
  };
  const build = () => {
    sayLeft = 0; mood = null;
    stage.innerHTML = `<div class="mr-world"></div>
      <div class="mr-top"><div class="mr-way"><i></i><em>${miniArt("flag")}</em><b><span><svg viewBox="0 0 260 220"><use href="#sausage-head"/></svg></span></b></div>
      <div class="mr-fish">${miniArt("fish")}<span>0</span></div></div>
      ${rules.hearts === null ? "" : `<div class="mr-hearts">${`<i>${miniArt("heart")}</i>`.repeat(ROUND_HEARTS)}</div>`}
      <div class="mr-say"><span></span></div>${rules.time > 4 ? "" : `<div class="mr-hint mr-hint-${axis}"><i></i></div>`}`;
    const q = s => stage.querySelector(s);
    bubble = q(".mr-say");
    hud = { fill: q(".mr-way i"), head: q(".mr-way b"), count: q(".mr-fish span"), width: q(".mr-way").clientWidth, hint: q(".mr-hint"),
            hearts: [...stage.querySelectorAll(".mr-hearts i")], fish: -1, left: -1 };
    scene = view(q(".mr-world"), rules, kit);
  };
  const draw = dt => {
    scene.draw(dt);
    for (const { name, item } of rules.events.splice(0)) { roundSound(name); scene.event(name, item); }
    hud.fill.style.transform = `scaleX(${rules.progress().toFixed(4)})`;
    hud.head.style.transform = `translate3d(${(rules.progress() * hud.width).toFixed(1)}px,0,0)`;
    if (hud.fish !== rules.fish) hud.count.textContent = hud.fish = rules.fish;
    if (hud.left !== rules.hearts) { hud.left = rules.hearts; hud.hearts.forEach((h, i) => h.classList.toggle("gone", i >= rules.hearts)); }
    if (rules.time > 4 && hud.hint) { hud.hint.remove(); hud.hint = null; }
    if (sayLeft > 0 && (sayLeft -= dt) <= 0) bubble.classList.remove("on");
    if (mood && (mood.left -= dt) <= 0) kit.mood(mood.el, "");
  };
  const step = dt => {
    if (turned) { turned = false; build(); }   // a turned phone: the same round, drawn for the new size
    rules.step(dt);
    draw(dt);
    if (!rules.done) return;
    if (rules.lost) { stopLoop(); offerAgain(); return; }
    const result = { fish: rules.fish, seconds: rules.time };
    stop();
    onFinish(result);
  };
  function offerAgain() {
    const again = document.createElement("button");
    again.type = "button";
    again.className = "primary mr-again";
    again.innerHTML = tLearn("roundAgain");
    again.addEventListener("click", begin);
    stage.appendChild(again);
    again.focus({ preventScroll: true });
  }
  function begin() {
    if (stopped) return;
    stopLoop?.();
    rules = make();
    build();
    draw(0);
    stage.focus({ preventScroll: true });   // space must jump, not press the button that opened the game
    stopLoop = createMiniLoop(stage, { axis, step,
      drag: px => rules.steer(px / scene.perUnit), hold: dir => rules.hold(dir), jump: rules.jump && (() => rules.jump()) });
  }

  stage.className = `mini-stage mini-round mr-${kind}${calm ? " mr-calm" : ""}`;
  stage.tabIndex = -1;
  // Told of a new size once, instead of measuring the stage on every frame.
  const size = () => `${stage.clientWidth}x${stage.clientHeight}`;
  let built = size();
  const watch = window.ResizeObserver ? new ResizeObserver(() => { if (size() !== built) { built = size(); turned = true; } }) : null;
  watch?.observe(stage);
  begin();
  function stop() {
    if (stopped) return;
    stopped = true;
    stopLoop?.(); watch?.disconnect();
    stage.innerHTML = "";
    stage.removeAttribute("tabindex");
  }
  stop.rules = () => rules;   // for the checks
  return stop;
}

// The game's own sounds, one per event (js/audio.js).
const ROUND_SOUNDS = { jump:"tap", splash:"lid", fish:"fish", tickle:"coin", over:"wrong", sea:"achievement", gate:"achievement" };
function roundSound(name) { if (ROUND_SOUNDS[name]) playSound(ROUND_SOUNDS[name]); }

// ─── From the tile to the result card ────────────────────────────────────────
const roundLevel = id => roundClamp(Math.floor(state.miniLevels[id] ?? 1), 0, ROUND_LEVELS.length - 1);
// "New" on the tile until the game has been finished once. Counted apart from
// miniPlays: there the old Ice Slide (up to 2.7.4) has its rounds.
const roundIsNew = id => !!ROUND_GAMES[id] && !state.miniRounds[id];

let _levelsFor = null;   // whose speeds are on the screen now

// The speed is chosen before every round: three buttons, the last choice lit.
function startRoundGame(id) {
  const game = ROUND_GAMES[id], stage = $("miniStage"), last = roundLevel(id);
  ++miniGen;
  _levelsFor = id;
  $("miniTitle").textContent = t(game.title);
  $("miniText").textContent  = t(game.ask);
  stage.className = "mini-stage mini-levels";
  stage.innerHTML = `<div class="level-pic mini-tile-pic mini-tile-${id}" aria-hidden="true">${miniTileArt(id)}</div><div class="level-row"></div>`;
  const row = stage.querySelector(".level-row");
  ROUND_LEVELS.forEach((name, level) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `level-btn level-${level}${level === last ? " last" : ""}`;
    b.innerHTML = `<b>${tLearn(name)}</b><small aria-hidden="true">${level ? miniArt("heart").repeat(ROUND_HEARTS) : miniArt("flag")}</small>`;
    b.setAttribute("aria-label", `${t(name)}. ${t(level ? "roundHearts" : "roundNoHearts")}`);
    b.addEventListener("click", () => playRound(id, level));
    row.appendChild(b);
    if (level === last) b.focus({ preventScroll: true });
  });
}

function playRound(id, level) {
  const game = ROUND_GAMES[id];
  state.miniLevels[id] = level;
  save();
  _levelsFor = null;
  $("miniText").textContent = t(window.matchMedia?.("(pointer: fine)")?.matches ? game.keys : game.how);
  _miniCleanup = runMiniRound($("miniStage"), {
    kind: id, axis: game.axis, view: game.view,
    make: () => game.rules({ level, seed: Math.floor(Math.random() * 4294967296) }),
    onFinish: ({ fish }) => {
      state.miniRounds[id] = (state.miniRounds[id] || 0) + 1;
      finishMiniGame(5, id, fish);
    },
  });
}
function startIceSlide() { startRoundGame("slide"); }
function startSharkTag() { startRoundGame("shark"); }
