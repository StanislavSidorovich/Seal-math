// The moving picture above the question: placing the island scene, the seal
// swimming, the trail with its goal, the storm, the fish.

// Mounts/unmounts the bespoke scene in #challengeCustomBg. Islands with no
// entry in ISLAND_SCENES just get the container hidden/cleared — no behavior
// change for them, they keep using the existing gradient + generic watermark.
function setupIslandScene(scene, worldId) {
  const bg = scene.querySelector("#challengeCustomBg");
  if (!bg) return;
  const svg = ISLAND_SCENES[worldId];
  if (svg) {
    if (bg.dataset.world !== String(worldId)) {
      bg.innerHTML = svg;
      bg.dataset.world = String(worldId);
    }
    // The art carries an English description; say the island name instead.
    bg.querySelector?.("svg")?.setAttribute("aria-label", t(`world${worldId}`));
    bg.hidden = false;
  } else {
    bg.hidden = true;
    bg.innerHTML = "";
    delete bg.dataset.world;
  }
  // P17: bespoke scenes are drawn at an 800x500 (8:5) canvas and use
  // preserveAspectRatio="...slice" to cover the box, which crops whatever
  // doesn't match that ratio. .challenge-scene's old fixed min-height
  // (320px, tuned for the generic gradient+iceberg fallback used by
  // islands with no bespoke art) doesn't track that ratio, so on wider
  // screens the art got cropped top+bottom — friends/props near the top
  // or bottom of the canvas (the driftwood shelter, shells, etc.) went
  // missing. Only applied when bespoke art is active — the generic
  // fallback's absolutely-positioned iceberg/watermark are tuned for the
  // old fixed height and shouldn't be touched.
  // The generic iceberg would otherwise sit on top of the bespoke art, so this
  // class hides it; the rule lives in styles.css.
  scene.classList.toggle("has-custom-bg", !!svg);
  scene.classList.remove("met");
}

// ─── The seal's trip ─────────────────────────────────────────────────────────
// Every mission is one whole trip: at the first question Sausage is at the left
// edge, each right answer brings him one equal step closer, the last one puts
// him beside the friend. In the storm mission the storm itself is the measure,
// so a mistake blows him back a little.
//
// Two coordinate systems meet here. The scene art is 800×500 and is cropped to
// fill its box ("slice"); the seal is an ordinary element in that box, in px.
// sceneView() asks the browser how the art really lies on the screen, so any
// box size or shape works and nothing is a fixed percent.

// Per scene, in the art's own units: `foot` — the line under his flippers at the
// start and at the end of the trip; `edge` — where the ground under him ends (he
// never goes past it); `gap` — the space left between him and the friend.
const SCENE_TRIPS = {
  0: { foot: [440, 464], edge: 600 },
  1: { foot: [448, 450], edge: 530 },
  2: { foot: [440, 462], edge: 528 },
  3: { foot: [440, 466], edge: 612 },
  4: { foot: [446, 462] },
  5: { foot: [440, 466], edge: 590 },
  6: { foot: [440, 456], edge: 540 },
  7: { foot: [440, 462], edge: 548 }
};
const TRIP_GAP = 8;

// What of the seal's 260×220 frame is ink, once he is turned to the right.
const SEAL_FRAME = { w: 260, h: 220, left: 20, right: 246, foot: 199, top: 0 };

// 0 at the first question, 1 when the friend is reached.
function missionProgress(tr) {
  const p = tr.mission === 4 ? (100 - tr.stormIntensity) / 100 : tr.solved / tr.needed;
  return Math.min(1, Math.max(0, p || 0));
}

// Start and end of the trip: the top left corner of the seal's box, in px.
// view: { w, h, scale, dx, dy } — the box and how the art lies in it.
// friendLeft: the friend's left side in art units, or null without a friend.
function sealRoute(view, sealW, friendLeft, trip = {}) {
  const k = sealW / SEAL_FRAME.w;
  const pad = 4;
  const [y0, y1] = trip.foot || [440, 440];
  // Whole on screen whatever the crop: never below the box, never above it.
  const topFor = foot => Math.max(-SEAL_FRAME.top * k, Math.min(
    foot * view.scale + view.dy - SEAL_FRAME.foot * k, view.h - pad - SEAL_FRAME.foot * k));
  const start = pad - SEAL_FRAME.left * k;
  const meet = friendLeft === null || friendLeft === undefined ? 440
    : Math.min(friendLeft - (trip.gap ?? TRIP_GAP), trip.edge ?? Infinity);
  const nose = Math.min(meet * view.scale + view.dx, view.w - pad);
  return {
    from: { x: start, y: topFor(y0) },
    to:   { x: Math.max(start, nose - SEAL_FRAME.right * k), y: topFor(y1) }
  };
}

// His size belongs to the drawing: SEAL_UNITS of the art's 800, so he stands the
// same beside a friend on every screen, always bigger than baby Nori.
const SEAL_UNITS = 270;
function sealWidth(view) { return SEAL_UNITS * view.scale; }

function routePoint(route, p) {
  return { x: route.from.x + (route.to.x - route.from.x) * p,
           y: route.from.y + (route.to.y - route.from.y) * p };
}

// ─── The move ────────────────────────────────────────────────────────────────
// One smooth curve from where he is, at the speed he already has, to a stop: a
// fifth-degree polynomial per axis. An answer given while he is still moving
// just bends the curve, there is no stop and no restart.
const MOVE_MS = 600;

function moveCurve(x0, v0, x1, T) {
  const d = x1 - x0 - v0 * T;
  // x(0)=x0, x'(0)=v0, x''(0)=0; x(T)=x1, x'(T)=0, x''(T)=0
  const c3 = (10 * d + 4 * v0 * T) / T ** 3;
  const c4 = (-15 * d - 7 * v0 * T) / T ** 4;
  const c5 = (6 * d + 3 * v0 * T) / T ** 5;
  return ms => {
    const t = Math.min(T, Math.max(0, ms));
    return { x: x0 + v0 * t + c3 * t ** 3 + c4 * t ** 4 + c5 * t ** 5,
             v: t >= T ? 0 : v0 + 3 * c3 * t ** 2 + 4 * c4 * t ** 3 + 5 * c5 * t ** 4 };
  };
}

// Leaning into the move and rising a little both follow the speed, so they too
// start and end at nothing.
function sealTransform(x, y, v, sealW) {
  const pace = Math.max(-1, Math.min(1, v / (sealW * .0011)));
  return `translate(${x.toFixed(2)}px,${(y - Math.abs(pace) * sealW * .035).toFixed(2)}px) ` +
         `rotate(${(pace * 5).toFixed(2)}deg) scaleX(-1)`;
}

// Where the seal is now; `trip` tells one mission from the next.
const sealMove = { trip: null, target: null, t0: 0, x: null, y: null, anim: null, size: "" };

function placeSeal(rig, point) {
  sealMove.anim?.cancel();
  Object.assign(sealMove, { anim: null, x: null, y: null, target: point });
  rig.style.transform = sealTransform(point.x, point.y, 0, 1);
}

function moveSeal(rig, point, sealW) {
  const now = performance.now();
  const from = sealMove.target;
  const at = sealMove.x && sealMove.anim
    ? { x: sealMove.x(now - sealMove.t0), y: sealMove.y(now - sealMove.t0) }
    : { x: { x: from.x, v: 0 }, y: { x: from.y, v: 0 } };
  const calm = prefersLessMotion();
  const T = calm ? 200 : MOVE_MS;
  const x = moveCurve(at.x.x, calm ? 0 : at.x.v, point.x, T);
  const y = moveCurve(at.y.x, calm ? 0 : at.y.v, point.y, T);
  const frames = [];
  for (let i = 0; i <= 24; i++) {
    const px = x(T * i / 24);
    frames.push({ transform: sealTransform(px.x, y(T * i / 24).x, calm ? 0 : px.v, sealW) });
  }
  sealMove.anim?.cancel();
  rig.style.transform = sealTransform(point.x, point.y, 0, sealW);
  const anim = rig.animate(frames, { duration: T, easing: "linear" });
  Object.assign(sealMove, { anim, x, y, t0: now, target: point });
  anim.onfinish = () => { if (sealMove.anim === anim) sealMove.anim = null; };
}

// How the art lies in the scene box, read from the page.
function sceneView(scene) {
  const svg = scene.querySelector("#challengeCustomBg > svg");
  const box = scene.getBoundingClientRect();
  const m = svg?.getScreenCTM?.();
  if (!m) return { w: box.width, h: box.height, scale: box.width / 800, dx: 0, dy: 0 };
  return { w: box.width, h: box.height, scale: m.a, dx: m.e - box.left, dy: m.f - box.top };
}

// The friend's left side in art units. #islandFriendSpot is the friend's group in
// every scene; it carries no transform and no motion of its own. Read once per
// mounted scene: the friend sways inside the group, the meeting place must not.
const _friendLeft = new WeakMap();
function friendLeftSide(scene) {
  const svg = scene.querySelector("#challengeCustomBg > svg");
  if (!svg) return null;
  if (!_friendLeft.has(svg)) {
    const box = svg.querySelector("#islandFriendSpot")?.getBBox?.();
    if (!box || !box.width) return null;
    _friendLeft.set(svg, box.x);
  }
  return _friendLeft.get(svg);
}

function syncMissionSeal() {
  const rig = document.querySelector("#missionSealRig");
  const scene = document.querySelector(".challenge-scene");
  if (!trip || !rig || !scene) return;
  const view = sceneView(scene);
  if (!view.w) return;                // not on the screen yet
  watchSceneSize(scene);
  const world = scene.querySelector("#challengeCustomBg")?.dataset.world;
  // The art goes up a moment before the first question; the old one is no guide.
  if (world !== undefined && Number(world) !== trip.world) return;
  const sealW = sealWidth(view);
  rig.style.width = `${sealW.toFixed(1)}px`;
  const p = missionProgress(trip);
  const point = routePoint(sealRoute(view, sealW, friendLeftSide(scene), SCENE_TRIPS[world]), p);
  const size = [view.w, view.h, view.scale, sealW].map(n => n.toFixed(1)).join();
  if (sealMove.trip !== trip || sealMove.size !== size || !sealMove.target) {
    placeSeal(rig, point);            // a new or resumed mission, a turned phone
  } else if (Math.hypot(point.x - sealMove.target.x, point.y - sealMove.target.y) > .5) {
    moveSeal(rig, point, sealW);
  }
  sealMove.trip = trip;
  sealMove.size = size;
  // They greet each other (styles.css), in the pause before the win window.
  scene.classList.toggle("met", p >= 1);
}

let _sceneWatcher = null;
function watchSceneSize(scene) {
  if (_sceneWatcher || typeof ResizeObserver === "undefined") return;
  _sceneWatcher = new ResizeObserver(() => { if (trip?.active) syncMissionSeal(); });
  _sceneWatcher.observe(scene);
}

function missionGoalIcon(world, mission) {
  if (mission === 1) return animalSvg(world.animal);
  if (mission === 2) { const nb = nextBuilding(); if (nb) return buildingSvg(nb.id); }
  // S13: was `["🔍","🏗️","🎁","☀️"][mission]` — a plain index lookup that
  // silently shifted by one for every mission after 1 (which returns above
  // before reaching this array), so Build showed a gift, Treasure showed a
  // sun, and Storm fell through to the "🏁" fallback. Explicit keys instead.
  const icons = { 0:"🔍", 2:"🏗️", 3:"🎁", 4:"☀️" };
  return icons[mission] || "🏁";
}

// % across the track. The 8→92 range this used to return was a double inset:
// .mission-trail is ALREADY inset left:8%/right:8% inside the scene, and the
// start/goal icons hang OUTSIDE the track (left:-6px / right:-6px), so there
// was nothing at either end to stay clear of. The visible effect was that a
// finished mission left the marker stranded short of the goal icon instead of
// arriving at it.
function missionTrailPos(solved, needed) {
  return Math.min(1, solved / needed) * 100;
}

// S15/S16: storm boss mode — progress is driven by stormIntensity (clamped
// 0-100), not the usual solved/needed ratio, since mistakes can push it back
// up. syncStormVisuals() is the single place that draws it (tint + clouds +
// trail + label) so init and every answer share the exact same code path —
// no risk of one spot drawing a stale state.
function stormTrailPos() {
  return Math.min(1, Math.max(0, (100 - trip.stormIntensity) / 100)) * 100;
}
function syncStormVisuals() {
  const pct = trip.stormIntensity / 100;
  const overlayEl = $("stormOverlay");
  if (overlayEl) overlayEl.style.opacity = String(Math.pow(pct, 0.7) * 0.72);
  const cloudsEl = $("stormClouds");
  if (cloudsEl) {
    cloudsEl.style.opacity = String(Math.pow(pct, 0.55) * 0.95); // stays visible longer, only clears near the very end
    cloudsEl.querySelectorAll(".storm-cloud").forEach((c, i) => {
      const drift = (1 - pct) * (45 + i * 20); // each cloud blows away at a slightly different rate
      const dir   = i % 2 === 0 ? -1 : 1;
      c.style.transform = `translateX(${dir * drift}%) scale(${1 - (1-pct)*0.35})`;
    });
  }
  $("missionTrailMarker").style.left = `${stormTrailPos()}%`;
  $("questionsLeft").textContent = currentLang === "ru"
    ? `🌪️ Буря: ${Math.round(trip.stormIntensity)}%`
    : `🌪️ Storm: ${Math.round(trip.stormIntensity)}%`;
}
function adjustStorm(delta) {
  trip.stormIntensity = Math.max(0, Math.min(100, trip.stormIntensity + delta));
  syncStormVisuals();
  syncMissionSeal();
}

// ─── Animations ───────────────────────────────────────────────────────────────
// Three little fish leap up behind Sausage's back and dive again. They live in
// his own box, under him: they travel along and can cover neither his face nor
// the friend. Percent of that box; the box is mirrored, so his tail is at 100%.
const LEAPING_FISH = `<svg viewBox="0 0 44 26" aria-hidden="true"><g stroke="#17324f" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
  <path d="M31 13L42 4Q39 13 42 22Z" fill="#ffb25e"/><path d="M33 13C26 25 9 25 2 13C9 1 26 1 33 13Z" fill="#ff9f4a"/>
  <path d="M15 6Q19 13 15 20" fill="none" stroke="#c9601f" stroke-width="2"/><circle cx="9" cy="11" r="1.900" fill="#17324f" stroke="none"/></g></svg>`;

function animateFish() {
  const rig = $("missionSealRig");
  [[50, 130, 0], [62, 165, .09], [74, 120, .18]].forEach(([left, rise, delay]) => {
    const fish = document.createElement("i");
    fish.className = "seal-fish";
    fish.innerHTML = LEAPING_FISH;
    fish.style.left = `${left}%`;
    fish.style.setProperty?.("--rise", `-${rise}%`);
    fish.style.animationDelay = `${delay}s`;
    rig.prepend(fish);
    setTimeout(() => fish.remove(), 1200);
  });
}
