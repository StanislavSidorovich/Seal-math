// What the two new games share on the screen: sprites, the road to the finish,
// the fish count, one speech bubble, and the frame around a round.
const MINI_ROUND_FISH = 12;
const MINI_ROUND_COLORS = [["#ffb52e", "#ef7d1a"], ["#ff8f9c", "#d94a68"], ["#ffe15a", "#e3a41c"]];

const roundClamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Moves v towards to, the same on a fast and a slow phone.
const roundEase = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));

const roundArt = name => freshIds(MINI_ROUND_ART[name]);
// Parts that share a gradient have to be given their new ids together.
const roundArts = (...names) => freshIds(names.map(n => MINI_ROUND_ART[n]).join("@@")).split("@@");
const roundFish = i => {
  const [a, b] = MINI_ROUND_COLORS[i % MINI_ROUND_COLORS.length];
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

// rules:  the round (createSlideRound / createSharkRound), no page in it
// view(stage, rules, kit): draws it; returns { perUnit, draw(dt), event(name, item) }
// onFinish({ fish, finished: true, seconds }) comes once, after the finish scene.
// Returns stop(): ends the round at any moment, empties the stage, never calls
// onFinish, and answers { fish, finished, seconds }.
function runMiniRound(stage, { kind, axis, rules, view, onFinish, lang }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let scene, hud, bubble, sayLeft = 0, turned = false, stopped = false;

  const kit = {
    calm,
    text: key => miniRoundText(lang, key),
    say(key, x, y, seconds = 1.1) {
      bubble.firstChild.textContent = kit.text(key);
      const half = bubble.offsetWidth / 2 + 6;
      if (y < 96) x += half + 50;   // no room above him: beside him
      const bx = roundClamp(x, half, stage.clientWidth - half), by = Math.max(y, 96);
      bubble.style.transform = `translate3d(${bx.toFixed()}px,${by.toFixed()}px,0) translate(-50%,-100%)`;
      bubble.classList.add("on");
      sayLeft = seconds;
    },
  };
  const build = () => {
    sayLeft = 0;
    stage.innerHTML = `<div class="mr-world"></div>
      <div class="mr-top"><div class="mr-way"><i></i><em>${roundArt("flag")}</em><b><span><svg viewBox="0 0 260 220"><use href="#sausage-head"/></svg></span></b></div>
      <div class="mr-fish">${miniArt("fish")}<span>0</span></div></div><div class="mr-say"><span></span></div>
      <div class="mr-hint mr-hint-${axis}"><i></i></div>`;
    const q = s => stage.querySelector(s), way = q(".mr-way");
    bubble = q(".mr-say");
    hud = { fill: q(".mr-way i"), head: q(".mr-way b"), count: q(".mr-fish span"), width: way.clientWidth, hint: q(".mr-hint"), fish: -1 };
    scene = view(q(".mr-world"), rules, kit);
  };
  const draw = dt => {
    scene.draw(dt);
    for (const { name, item } of rules.events.splice(0)) scene.event(name, item);
    hud.fill.style.transform = `scaleX(${rules.progress().toFixed(4)})`;
    hud.head.style.transform = `translate3d(${(rules.progress() * hud.width).toFixed(1)}px,0,0)`;
    if (hud.fish !== rules.fish) hud.count.textContent = hud.fish = rules.fish;
    if (rules.time > 4 && hud.hint) { hud.hint.remove(); hud.hint = null; }
    if (sayLeft > 0 && (sayLeft -= dt) <= 0) bubble.classList.remove("on");
  };
  const answer = () => ({ fish: rules.fish, finished: rules.done, seconds: rules.time });

  stage.className = `mini-stage mini-round mr-${kind}${calm ? " mr-calm" : ""}`;
  stage.tabIndex = -1;
  stage.focus({ preventScroll: true });   // space must jump, not press the button that opened the game
  build();
  draw(0);
  const stopLoop = createMiniLoop(stage, {
    axis,
    step(dt) {
      // A turned phone: same round, the picture is built again for the new size.
      if (turned) { turned = false; build(); }
      rules.step(dt);
      draw(dt);
      if (rules.done) { const result = answer(); stop(); onFinish(result); }
    },
    drag: px => rules.steer(px / scene.perUnit),
    hold: dir => rules.hold(dir),
    jump: rules.jump && (() => rules.jump()),
  });
  // Told of a new size once, instead of measuring the stage on every frame.
  const size = () => `${stage.clientWidth}x${stage.clientHeight}`;
  let built = size();
  const watch = new ResizeObserver(() => { if (size() !== built) { built = size(); turned = true; } });
  watch.observe(stage);
  function stop() {
    if (!stopped) { stopped = true; stopLoop(); watch.disconnect(); stage.innerHTML = ""; }
    return answer();
  }
  stop.rules = rules;
  return stop;
}
