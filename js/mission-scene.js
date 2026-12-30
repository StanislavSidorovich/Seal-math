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
}

// Sausage swims in from off-screen-left toward his usual spot as
// trip.solved/trip.needed increases — on EVERY island, not just ones with
// bespoke scene art, since this is plain CSS positioning independent of the
// background. Percent-based (not px) so it scales with the actual rendered
// width of .challenge-scene, which varies a lot (mobile full-width vs the
// desktop grid column).
//
// NOTE — this is an approximation, not pixel-perfect alignment: the
// background SVGs use their own internal 0–800 coordinate space (scaled to
// "cover" the container via preserveAspectRatio="...slice", which crops
// rather than fits), while #missionSealRig is positioned in plain CSS
// percent relative to .challenge-scene's actual rendered box. The two
// coordinate systems don't translate 1:1 across every aspect ratio/viewport,
// so Sausage will land "in the right neighborhood" near the friend rather
// than exactly on top of them pixel-for-pixel. Good enough for a charming
// mascot animation; true pixel-perfect sync would need reading the SVG's
// actual on-screen transform at runtime (getScreenCTM() or similar), which
// is a fair bit more work — say if that's worth doing later.
//
// P-seal-journey: previously this only tracked progress WITHIN the current
// mission, resetting to START at the top of every mission — so across a
// whole 5-mission island the rig only ever covered the -12%→14% gap, never
// any further, even once the friend was long since rescued (missions 3-5
// are post-rescue per dialogFor()). Now it's a single continuous journey
// across all 5 missions of an island:
//   • missions 1-2 (index 0-1): -12% → 14%, arriving AT the friend exactly
//     when mission 2 completes — matches dialogFor()'s "...that sled will
//     reach me!" line landing on mission index 1.
//   • missions 3-5 (index 2-4): 14% → 32%, a little way on towards the
//     friend. Any further and the seal covers them (60% did, in missions 4-5).
// Mission count and the "reached the friend" mission are pulled from the
// same values used elsewhere (startMission's needed formula, dialogFor's
// 5-line arc) rather than re-guessed here.
const SEAL_SWIM_START_LEFT_PCT  = -12; // just entering frame from the left edge.
                                       // Briefly 0 while the v2 art letterboxed
                                       // itself ~18px inside its own box and -12%
                                       // cropped the tail; #sausage-body-v2 now
                                       // repacks onto v1's exact footprint, so the
                                       // original hand-tuned value is right again.
const SEAL_SWIM_FRIEND_LEFT_PCT = 14;  // arrived, at the friend's side
const SEAL_SWIM_FINAL_LEFT_PCT  = 32;  // island fully cleared, beside the friend
const SEAL_SWIM_MISSION_COUNT   = 5;   // missions per island (0-indexed 0..4)
const SEAL_SWIM_FRIEND_AT_MISSION = 2; // friend reached after this many completed missions (i.e. at the end of mission index 1)

function syncMissionSeal() {
  if (!trip) return;
  const rig = document.querySelector("#missionSealRig");
  if (!rig) return;
  const withinMission = Math.min(1, trip.solved / trip.needed);
  // overall: 0 at the very start of mission 1, 1 once mission 5 is solved —
  // missions already finished (trip.mission) plus how far into the current
  // one we are, all divided by the total mission count.
  const overall = (trip.mission + withinMission) / SEAL_SWIM_MISSION_COUNT;
  const breakpoint = SEAL_SWIM_FRIEND_AT_MISSION / SEAL_SWIM_MISSION_COUNT;
  let left;
  if (overall <= breakpoint) {
    left = SEAL_SWIM_START_LEFT_PCT + (SEAL_SWIM_FRIEND_LEFT_PCT - SEAL_SWIM_START_LEFT_PCT) * (overall / breakpoint);
  } else {
    left = SEAL_SWIM_FRIEND_LEFT_PCT + (SEAL_SWIM_FINAL_LEFT_PCT - SEAL_SWIM_FRIEND_LEFT_PCT) * ((overall - breakpoint) / (1 - breakpoint));
  }
  const next = `${left.toFixed(1)}%`;
  const moved = rig.style.left !== next;
  rig.style.left = next;
  if (moved) {
    rig.classList.add("swimming");
    setTimeout(() => rig.classList.remove("swimming"), 740);
  }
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
}

// ─── Animations ───────────────────────────────────────────────────────────────
function animateFish() {
  const stream = $("fishStream");
  for (let i=0; i<6; i++) {
    const fish = document.createElement("i");
    fish.className   = "fish";
    fish.style.left  = `${20+Math.random()*80}px`;
    fish.style.bottom= `${30+Math.random()*80}px`;
    fish.style.animationDelay = `${i*.05}s`;
    stream.appendChild(fish);
    setTimeout(() => fish.remove(), 1600);
  }
}
