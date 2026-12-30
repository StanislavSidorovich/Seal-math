// The world map, the island icons on it, and the quest panel beside it.

function missionKey(worldId = selectedWorld) { return `w${worldId}`; }
function completedMissions(worldId = selectedWorld) { return Math.min(5, state.missions[missionKey(worldId)] || 0); }
function nextMission(worldId = selectedWorld) { return Math.min(4, completedMissions(worldId)); }

function renderMap() {
  $("worldMap").innerHTML = worlds.map(world => {
    const locked   = world.id > state.unlockedWorld;
    const done     = completedMissions(world.id);
    const nameKey  = `world${world.id}`;
    const wName    = t(nameKey) || world.name;
    // QA M-03: the badge used to be concatenated straight onto the island
    // name with no separator, so a wrapping label read "КоролевствоУр. 15" /
    // "KingdomLv 15". <small> is inline, so it needs a real space — and the
    // badge goes on its own line via .island-level so a long name can never
    // collide with it again.
    const levelBadge = locked
      ? ` <small class="island-level">${currentLang === "ru" ? "Ур." : "Lv"} ${recommendedLevels[world.id]}</small>`
      : "";
    return `<button class="island island-${world.id} ${locked?"locked":""} ${world.id===selectedWorld?"selected":""}" data-world="${world.id}" aria-label="${wName}, ${t("missionsDone").replace("{n}", done)}${locked?", "+t("islandLocked"):""}">
      ${islandSvg(world,locked)}<span>${world.id+1}. ${wName}${levelBadge}</span>
    </button>`;
  }).join("");
  document.querySelectorAll(".island").forEach(btn => btn.addEventListener("click", () => chooseIsland(Number(btn.dataset.world))));
  moveTravelSeal();
  drawIslandPath();
}

function chooseIsland(id) {
  const world = worlds[id];
  if (id > state.unlockedWorld) {
    // S5: soft lock — let curious/advanced kids explore ahead of the usual
    // order. Confirming must actually open the island (not just preview it),
    // or the lock icon never goes away and it feels broken on revisit.
    const rec  = recommendedLevels[id];
    const name = t(`world${id}`) || world.name;
    const msg  = t("aheadConfirm")
      .replace("{name}", name).replace("{rec}", rec).replace("{level}", state.level);
    if (!confirm(msg)) return;
    state.unlockedWorld = Math.max(state.unlockedWorld, id);
    save(true);
  }
  selectedWorld = id;
  startWorldMusic(id);
  react("swim");
  renderMap();
  renderQuest();
  speak("before");
  playIslandSound();
  // S5: show island briefing on first visit
  if (!state.missions[`brief_${id}`]) {
    showIslandBriefing(id);
  }
}

function moveTravelSeal() {
  const seal = $("travelSeal");
  const panel = document.querySelector(".map-panel");
  const islandBtn = document.querySelector(`[data-world="${selectedWorld}"]`);
  if (!seal || !panel) return;
  if (!islandBtn) { seal.style.left = "8%"; seal.style.top = "62%"; return; }
  // S9: was a hand-tuned percentage table from an older scattered island
  // layout — never updated when islands moved into a CSS grid, so the seal
  // drifted away from whichever island was actually selected. Now it reads
  // the island's real rendered position, so it can't go stale again.
  const panelRect  = panel.getBoundingClientRect();
  const islandRect = islandBtn.getBoundingClientRect();
  const left = ((islandRect.left + islandRect.width * 0.12 - panelRect.left) / panelRect.width) * 100;
  const top  = ((islandRect.top  + islandRect.height * 0.78 - panelRect.top) / panelRect.height) * 100;
  seal.style.left = `${left}%`;
  seal.style.top  = `${top}%`;
}

// S18: dashed trail connecting the islands in order, like the path on a
// game world-map. Reuses the exact same "read real rendered positions via
// getBoundingClientRect" approach moveTravelSeal() already relies on above,
// so it lines up correctly at any screen size instead of guessing fixed
// percentages. The SVG's own viewBox is set to the panel's actual current
// pixel size, so the stroke never gets stretched/distorted.
function drawIslandPath() {
  const svg   = $("islandPathSvg");
  const panel = document.querySelector(".map-panel");
  if (!svg || !panel) return;
  const panelRect = panel.getBoundingClientRect();
  if (!panelRect.width || !panelRect.height) return;
  svg.setAttribute("viewBox", `0 0 ${panelRect.width} ${panelRect.height}`);
  const points = worlds.map(w => {
    const btn = document.querySelector(`[data-world="${w.id}"]`);
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width * 0.5 - panelRect.left;
    const y = r.top  + r.height * 0.35 - panelRect.top;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).filter(Boolean);
  svg.innerHTML = points.length < 2 ? "" :
    `<polyline points="${points.join(" ")}" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="4" stroke-dasharray="9 9" stroke-linecap="round"/>`;
}

// S17: every decor shape has a dark outline + a fill that's deliberately
// NOT the same as the hill's own colour, so the icon doesn't blend
// invisibly into its own hill. Hoisted to module scope (was local to
// islandSvg()) so islandWatermarkSvg() can reuse the same per-island
// emblems as a cheap "this screen belongs to this island" accent
// elsewhere, without redrawing anything new.
const ISLAND_DECOR_STROKE = `stroke="#1d3a4a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const ISLAND_DECOR = [
  // 0 Snow Beach — sun + scallop shell
  `<circle cx="118" cy="40" r="13" fill="#ffd45a" ${ISLAND_DECOR_STROKE}/>
   <path d="M70 84Q70 56 90 50Q110 56 110 84Z" fill="#fff" ${ISLAND_DECOR_STROKE}/>
   <path d="M90 50V84M80 53V82M100 53V82" stroke="#ffb74d" stroke-width="2.5"/>`,
  // 1 Fish Bay — a little fish (warm orange, pops against the teal hill)
  `<ellipse cx="92" cy="55" rx="26" ry="15" fill="#ff9f4a" ${ISLAND_DECOR_STROKE}/>
   <path d="M66 55 42 40 48 55 42 70Z" fill="#ff9f4a" ${ISLAND_DECOR_STROKE}/>
   <circle cx="110" cy="50" r="3.5" fill="#1d3a4a"/>`,
  // 2 Whale Coast — a dark slate tail fluke, classic whale-against-sky look
  `<path d="M90 88C73 60 53 44 43 24c20 10 35 25 47 41 12-16 27-31 47-41-10 20-30 36-47 64Z" fill="#2c4a63" ${ISLAND_DECOR_STROKE}/>`,
  // 3 Penguin Islands — a standing penguin (already had good contrast)
  `<ellipse cx="90" cy="62" rx="20" ry="28" fill="#26364a" ${ISLAND_DECOR_STROKE}/>
   <ellipse cx="90" cy="66" rx="11" ry="20" fill="#fff"/>
   <path d="M82 38 90 29 98 38Z" fill="#ffb847" ${ISLAND_DECOR_STROKE}/>
   <circle cx="85" cy="42" r="2" fill="#fff"/><circle cx="95" cy="42" r="2" fill="#fff"/>`,
  // 4 Octopus Cave — coral octopus, clearly different from the teal hill
  `<ellipse cx="90" cy="48" rx="24" ry="20" fill="#ff8a73" ${ISLAND_DECOR_STROKE}/>
   <path d="M68 60q-10 10-4 20M79 64q-6 14 2 20M90 66q0 16 0 22M101 64q6 14-2 20M112 60q10 10 4 20"
         fill="none" stroke="#ff8a73" stroke-width="8" stroke-linecap="round"/>
   <circle cx="82" cy="44" r="3" fill="#1d3a4a"/><circle cx="98" cy="44" r="3" fill="#1d3a4a"/>`,
  // 5 Polar Academy — deep navy mortarboard cap, gold tassel
  `<path d="M90 38 130 52 90 66 50 52Z" fill="#274b73" ${ISLAND_DECOR_STROKE}/>
   <rect x="84" y="66" width="12" height="16" rx="2" fill="#fff" ${ISLAND_DECOR_STROKE}/>
   <circle cx="90" cy="38" r="3" fill="#ffd45a"/>
   <path d="M122 54v13q0 5-8 5t-8-5v-9" fill="none" stroke="#ffd45a" stroke-width="2.5"/>`,
  // 6 Northern Kingdom — gold crown (crowns read as crowns when gold, not purple)
  `<path d="M55 80 65 45 80 65 90 35 100 65 115 45 125 80Z" fill="#ffd45a" ${ISLAND_DECOR_STROKE}/>
   <rect x="55" y="78" width="70" height="10" rx="3" fill="#ffd45a" ${ISLAND_DECOR_STROKE}/>
   <circle cx="90" cy="35" r="4" fill="#ff5a7a"/>`,
  // 7 Arctic Champion — gold star (matches the game's own star icon colour)
  `<path d="M90 28 100 52 126 54 106 70 114 96 90 80 66 96 74 70 54 54 80 52Z" fill="#ffd45a" ${ISLAND_DECOR_STROKE}/>`
];

function islandSvg(world, locked) {
  const [c1,c2] = locked ? ["#d6dde0","#aebbc2"] : world.palette;
  const decor = ISLAND_DECOR[world.id];
  return `<svg viewBox="0 0 180 160" aria-hidden="true">
    <ellipse cx="90" cy="116" rx="72" ry="30" fill="${c1}"/>
    <path d="M28 112c22-52 50-72 84-60 22 8 38 28 48 60z" fill="${c2}"/>
    <path d="M47 101h86" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
    ${decor}
  </svg>`;
}

// P15: lightweight per-island accent for the challenge screen — just the
// island's own emblem (sun+shell, fish, whale tail, penguin, octopus,
// mortarboard, crown, star), no hill/ground beneath it, faded into a corner
// watermark. Reuses ISLAND_DECOR directly, so this is zero new art.
function islandWatermarkSvg(worldId) {
  return `<svg viewBox="20 18 140 88" aria-hidden="true">${ISLAND_DECOR[worldId] || ""}</svg>`;
}

function renderQuest() {
  const w       = worlds[selectedWorld];
  const done    = completedMissions();
  const mission = nextMission();
  const details = md(mission) || md(4);
  const islandPct = Math.round((done/5)*100);
  const wName   = t(`world${selectedWorld}`) || w.name;
  $("questTitle").textContent    = wName;
  const rec = recommendedLevels[selectedWorld];
  const wSub = currentLang === "ru" ? (w.subtitleRu || w.subtitle) : w.subtitle;
  $("questText").textContent     = `${wSub}. ${details.story} ${t("recommendedLevel")} ${rec}.`;
  $("dialogBox").textContent     = state.level < rec ? t("underleveledHint").replace("{character}", charName(w.character)).replace("{rec}", rec) : dialogFor(w, mission);
  $("islandProgressText").textContent  = `${t("islandProgress")} ${islandPct}%`;
  $("islandMeter").style.width   = `${islandPct}%`;
  $("missionProgressText").textContent = done >= 5 ? t("islandComplete") : `${t("missionOf")} ${mission+1} / 5`;
  $("missionMeter").style.width  = `${done >= 5 ? 100 : 0}%`;
  $("nextRewardText").textContent = `${t("objective")}: ${details.objective}. ${t("rewardLabel")}: ${details.reward}.`;
  updateStartButton();
  const next = nextIslandOffer();
  if (next !== null) $("dialogBox").textContent = `${t("newIsland")}: ${t(`world${next}`)}!`;
  updateSealQuickBubble(done, mission, rec);
}

function updateStartButton() {
  const done = completedMissions();
  const next = nextIslandOffer();
  $("startChallengeBtn").textContent =
    next !== null ? `${t("sailTo")}: ${t(`world${next}`)} ⛵` :
    done >= 5     ? t("replayMission") : `${t("startMission")} ${nextMission()+1}`;
}

// Small 2-4 word nudge chip beside the seal's head, for players who can't
// read the longer #dialogBox story lines yet. It now names the ACTUAL job of
// the mission about to start ("Спасаем друга!", "Открываем сундук!") instead
// of a generic "Let's go!" — same 5 missions as missionDetails, in the same
// order, so the chip, the mission title and the objective all agree.
// Priority: underleveled warning > island-complete > this mission's job.
function updateSealQuickBubble(done, mission, rec) {
  const el = $("sealQuickBubble");
  if (!el) return;
  el.textContent =
    state.level < rec ? t("sealNudgeTricky") :
    done >= 5         ? t("sealNudgeIslandDone") :
                        t(`sealNudgeM${Math.min(mission, 4)}`);
}
