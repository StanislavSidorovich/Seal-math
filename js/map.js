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
      ? ` <small class="island-level">${currentLang === "ru" ? "Уровень" : "Level"} ${recommendedLevels[world.id]}</small>`
      : "";
    return `<button class="island island-${world.id} ${locked?"locked":""} ${world.id===selectedWorld?"selected":""}" data-world="${world.id}" aria-label="${wName}, ${t("missionsDone").replace("{n}", done)}${locked?", "+t("islandLocked"):""}">
      ${islandSvg(world,locked)}<span class="island-name">${world.id+1}. ${wName}${levelBadge}</span>
    </button>`;
  }).join("");
  document.querySelectorAll(".island").forEach(btn => btn.addEventListener("click", () => chooseIsland(Number(btn.dataset.world))));
  drawMapBackground();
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
  react("swim");
  renderMap();
  renderQuest();
  playSound("tap");
  if ($("toMapBtn").offsetParent) scrollPage();
  // S5: show island briefing on first visit
  if (!state.missions[`brief_${id}`]) {
    showIslandBriefing(id);
  }
}

// Where an island's drawing sits inside the map panel, in the panel's own
// pixels. Offsets, not getBoundingClientRect: a selected or hovered island is
// lifted by a transform, and the route and the seal should not wobble with it.
// The drawing is the button's first child, as wide as the button, 180x160.
function islandArtBox(btn) {
  const w = btn.offsetWidth;
  return { x: btn.offsetLeft, y: btn.offsetTop, w, h: w * 160 / 180 };
}

// The sea and sky behind the islands. A tall panel (phone, narrow tablet) and a
// broad one take different drawings.
function drawMapBackground() {
  const panel = document.querySelector(".map-panel");
  if (!panel || !panel.clientWidth) return;
  let bg = panel.querySelector(".map-bg");
  if (!bg) {
    panel.insertAdjacentHTML("afterbegin", `<svg class="map-bg" preserveAspectRatio="xMidYMin slice" aria-hidden="true"></svg>`);
    bg = panel.querySelector(".map-bg");
  }
  const shape = panel.clientWidth > panel.clientHeight ? "wide" : "phone";
  if (bg.dataset.shape === shape) return;
  bg.dataset.shape = shape;
  bg.setAttribute("viewBox", MAP_ART[shape].box);
  bg.innerHTML = freshIds(MAP_ART[shape].svg);
}

// The seal waits beside the selected island, level with its ice, so that he
// never lies across an island's name.
function moveTravelSeal() {
  const seal = $("travelSeal");
  const panel = document.querySelector(".map-panel");
  const islandBtn = document.querySelector(`[data-world="${selectedWorld}"]`);
  if (!seal || !panel) return;
  if (!islandBtn || !panel.clientWidth) { seal.style.left = "8%"; seal.style.top = "62%"; return; }
  const art = islandArtBox(islandBtn);
  const w = seal.offsetWidth || 92;
  const h = w * 220 / 260;
  const left = Math.max(2, art.x - w * 0.45);
  const top  = art.y + art.h * 0.9 - h;
  seal.style.left = `${left / panel.clientWidth * 100}%`;
  seal.style.top  = `${top / panel.clientHeight * 100}%`;
}

// The route from island to island, drawn from where the islands really are, so
// it holds at any width and in either language. Open stretches are a bright
// dashed line, the ones still ahead are small dots.
function drawIslandPath() {
  const svg   = $("islandPathSvg");
  const panel = document.querySelector(".map-panel");
  if (!svg || !panel) return;
  const W = panel.clientWidth, H = panel.clientHeight;
  if (!W || !H) return;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const stops = worlds.map(world => {
    const btn = document.querySelector(`[data-world="${world.id}"]`);
    if (!btn) return null;
    const art = islandArtBox(btn);
    return { id: world.id, x: art.x + art.w / 2, y: art.y + art.h * 0.72, h: art.h };
  }).filter(Boolean);
  let open = "", closed = "";
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i-1], b = stops[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    // Along a row the line swells up and down in turn; to the next row it
    // leaves downwards and arrives from above.
    const bend = Math.abs(dy) < a.h / 2 ? (i % 2 ? -1 : 1) * a.h * 0.22 : 0;
    const c1 = bend ? [a.x + dx / 3, a.y + bend] : [a.x, a.y + dy * 0.75];
    const c2 = bend ? [b.x - dx / 3, b.y + bend] : [b.x, b.y - dy * 0.75];
    const d = `M${a.x} ${a.y}C${c1.join(" ")} ${c2.join(" ")} ${b.x} ${b.y}`;
    if (b.id <= state.unlockedWorld) open += d; else closed += d;
  }
  svg.innerHTML =
    (open ? `<path d="${open}" class="route-shade"/><path d="${open}" class="route-open"/>` : "") +
    (closed ? `<path d="${closed}" class="route-closed"/>` : "");
}

// Island icons on the map, [open, locked]. Sources: art/v3/islands/.
const ISLAND_ART = [
  // 0-beach: open, locked
  [`<defs>
<linearGradient id="v3beach-t" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#dff3fc"/>
</linearGradient>
<linearGradient id="v3beach-s" x2="0" y2="1">
<stop stop-color="#a5dcf0"/>
<stop offset="1" stop-color="#4f9fca"/>
</linearGradient>
<radialGradient id="v3beach-y" cx=".38" cy=".25" r=".85">
<stop stop-color="#fff3b0"/>
<stop offset="0.6" stop-color="#ffd45a"/>
<stop offset="1" stop-color="#f5a93a"/>
</radialGradient>
<linearGradient id="v3beach-g" x2="0" y2="1">
<stop stop-color="#fff0c2"/>
<stop offset="1" stop-color="#eec07c"/>
</linearGradient>
<linearGradient id="v3beach-c" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#ffd9b0"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<g stroke="#17324f">
<path d="M128 6V12M157 18L152 23M99 18L104 23M169 46H163" fill="none" stroke-width="10"/>
<path d="M128 6V12M157 18L152 23M99 18L104 23M169 46H163" fill="none" stroke="#ffc83f" stroke-width="4"/>
</g>
<circle cx="128" cy="46" r="26" fill="url(#v3beach-y)"/>
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#2b9fc0" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3beach-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3beach-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#fff" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M20 106C30 88 56 72 92 74C126 74 148 88 160 104C148 114 122 118 88 118C56 118 34 114 20 106Z" fill="url(#v3beach-g)"/>
<path d="M112 104Q120 100 128 104M136 97Q141 94 147 97" fill="none" stroke="#c98f4b" stroke-width="3"/>
<path d="M46 104L38 91C16 72 28 36 68 32C108 36 120 72 98 91L90 104Z" fill="url(#v3beach-c)"/>
<path d="M68 98V46M59 97L44 53M77 97L92 53M52 97L31 70M84 97L105 70" fill="none" stroke="#f08a4a" stroke-width="4.500"/>
<path d="M44 104C44 96 92 96 92 104C92 111 44 111 44 104Z" fill="#ffb98a"/>
<g transform="translate(134 104)">
<path d="M0-13L4-4L14-4L6 2L9 12L0 6L-9 12L-6 2L-14-4L-4-4Z" fill="#ff7f6b" stroke-width="3"/>
</g>
</g>`,
   `<defs>
<linearGradient id="v3beachL-t" x2="0" y2="1">
<stop stop-color="#e0f2fc"/>
<stop offset="1" stop-color="#d4e8f5"/>
</linearGradient>
<linearGradient id="v3beachL-s" x2="0" y2="1">
<stop stop-color="#bfd7e8"/>
<stop offset="1" stop-color="#94b3cf"/>
</linearGradient>
<radialGradient id="v3beachL-y" cx=".38" cy=".25" r=".85">
<stop stop-color="#d5e9f6"/>
<stop offset="0.6" stop-color="#c3daeb"/>
<stop offset="1" stop-color="#adc8de"/>
</radialGradient>
<linearGradient id="v3beachL-g" x2="0" y2="1">
<stop stop-color="#d5e9f6"/>
<stop offset="1" stop-color="#bad3e5"/>
</linearGradient>
<linearGradient id="v3beachL-c" x2="0" y2="1">
<stop stop-color="#e0f2fc"/>
<stop offset="1" stop-color="#cbe1ef"/>
</linearGradient>
<linearGradient id="v3beachL-k" x2="0" y2="1">
<stop stop-color="#ffe28a"/>
<stop offset="1" stop-color="#f0a92e"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<g stroke="#2b4a68">
<path d="M128 6V12M157 18L152 23M99 18L104 23M169 46H163" fill="none" stroke-width="10"/>
<path d="M128 6V12M157 18L152 23M99 18L104 23M169 46H163" fill="none" stroke="#bcd4e7" stroke-width="4"/>
</g>
<circle cx="128" cy="46" r="26" fill="url(#v3beachL-y)"/>
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#8cadca" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#e0f2fc" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3beachL-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3beachL-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#e0f2fc" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#e0f2fc" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M20 106C30 88 56 72 92 74C126 74 148 88 160 104C148 114 122 118 88 118C56 118 34 114 20 106Z" fill="url(#v3beachL-g)"/>
<path d="M112 104Q120 100 128 104M136 97Q141 94 147 97" fill="none" stroke="#9cbad4" stroke-width="3"/>
<path d="M46 104L38 91C16 72 28 36 68 32C108 36 120 72 98 91L90 104Z" fill="url(#v3beachL-c)"/>
<path d="M68 98V46M59 97L44 53M77 97L92 53M52 97L31 70M84 97L105 70" fill="none" stroke="#a2bfd7" stroke-width="4.500"/>
<path d="M44 104C44 96 92 96 92 104C92 111 44 111 44 104Z" fill="#bbd4e6"/>
<g transform="translate(134 104)">
<path d="M0-13L4-4L14-4L6 2L9 12L0 6L-9 12L-6 2L-14-4L-4-4Z" fill="#a3c0d8" stroke-width="3"/>
</g>
<g transform="translate(66 34) scale(.86)">
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#17324f" stroke-width="15"/>
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#dcecf5" stroke-width="7"/>
<rect x="63" y="58" width="54" height="42" rx="10" fill="url(#v3beachL-k)"/>
<path d="M71 65H100" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<circle cx="90" cy="76" r="5.500" fill="#17324f" stroke="none"/>
<path d="M90 78V88" fill="none" stroke-width="5"/>
</g>
</g>`],
  // 1-fishbay: open, locked
  [`<defs>
<linearGradient id="v3fishbay-t" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#dff3fc"/>
</linearGradient>
<linearGradient id="v3fishbay-s" x2="0" y2="1">
<stop stop-color="#a5dcf0"/>
<stop offset="1" stop-color="#4f9fca"/>
</linearGradient>
<linearGradient id="v3fishbay-w" x2="0" y2="1">
<stop stop-color="#4fd3dd"/>
<stop offset="1" stop-color="#0f8fae"/>
</linearGradient>
<radialGradient id="v3fishbay-f" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffd08a"/>
<stop offset="0.6" stop-color="#ff9f4a"/>
<stop offset="1" stop-color="#e0702a"/>
</radialGradient>
<linearGradient id="v3fishbay-d" x2="0" y2="1">
<stop stop-color="#d79a5e"/>
<stop offset="1" stop-color="#a5683a"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#2b9fc0" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3fishbay-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3fishbay-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#fff" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M26 107C34 96 60 91 92 92C126 93 148 101 147 108C144 118 108 123 74 121C44 119 24 113 26 107Z" fill="url(#v3fishbay-w)"/>
<path d="M38 107Q46 102 54 107M72 114Q80 109 88 114" fill="none" stroke="#c9f6fa" stroke-width="3"/>
<path d="M54 97Q50 84 40 80M74 95Q75 86 71 80M88 96Q96 90 98 82" fill="none" stroke="#fff" stroke-width="5"/>
<path d="M54 97Q50 84 40 80M74 95Q75 86 71 80M88 96Q96 90 98 82" fill="none" stroke="#6fd4e6" stroke-width="2.500"/>
<path d="M99 106V117M117 113V124M138 107V118" fill="none" stroke-width="11"/>
<path d="M99 104V117M117 111V124M138 105V118" fill="none" stroke="#b87a48" stroke-width="4.500"/>
<path d="M92 98L146 84L166 93V99L114 115L92 104Z" fill="#8a5530"/>
<path d="M92 98L146 84L166 93L114 109Z" fill="url(#v3fishbay-d)"/>
<path d="M103 95L125 106M116 92L138 102M130 88L152 97" fill="none" stroke="#7a4826" stroke-width="2.200"/>
<g transform="rotate(-24 78 46)">
<path d="M44 46C32 42 22 32 17 22C15 36 18 42 22 47C17 52 14 60 16 72C24 63 34 53 44 49Z" fill="url(#v3fishbay-f)"/>
<path d="M66 27C72 14 88 12 98 18C96 24 94 27 92 30Z" fill="#ffb25e"/>
<path d="M36 47C50 25 82 17 106 28C120 34 128 42 129 47C126 55 116 63 102 67C78 73 50 66 36 47Z" fill="url(#v3fishbay-f)"/>
<path d="M102 29C94 40 94 56 101 66" fill="none" stroke="#c9601f" stroke-width="3"/>
<path d="M52 50C70 64 90 65 98 64" fill="none" stroke="#ffe0ae" stroke-width="5" opacity=".9"/>
<path d="M66 40Q71 45 66 50M78 36Q84 43 79 50" fill="none" stroke="#e07f35" stroke-width="3"/>
<path d="M82 52C74 56 72 64 76 70C84 69 90 63 90 56Z" fill="#ffb25e" stroke-width="3"/>
<circle cx="110" cy="41" r="7" fill="#fff" stroke-width="2.500"/>
<circle cx="111.500" cy="41" r="4" fill="#17324f" stroke="none"/>
<path d="M116 54Q121 58 126 51" fill="none" stroke-width="3"/>
</g>
</g>`,
   `<defs>
<linearGradient id="v3fishbayL-t" x2="0" y2="1">
<stop stop-color="#e0f2fc"/>
<stop offset="1" stop-color="#d4e8f5"/>
</linearGradient>
<linearGradient id="v3fishbayL-s" x2="0" y2="1">
<stop stop-color="#bfd7e8"/>
<stop offset="1" stop-color="#94b3cf"/>
</linearGradient>
<linearGradient id="v3fishbayL-w" x2="0" y2="1">
<stop stop-color="#a9c5db"/>
<stop offset="1" stop-color="#7fa3c3"/>
</linearGradient>
<radialGradient id="v3fishbayL-f" cx=".38" cy=".25" r=".85">
<stop stop-color="#c5dbec"/>
<stop offset="0.6" stop-color="#adc8dd"/>
<stop offset="1" stop-color="#92b2ce"/>
</radialGradient>
<linearGradient id="v3fishbayL-d" x2="0" y2="1">
<stop stop-color="#a4c1d9"/>
<stop offset="1" stop-color="#85a7c6"/>
</linearGradient>
<linearGradient id="v3fishbayL-k" x2="0" y2="1">
<stop stop-color="#ffe28a"/>
<stop offset="1" stop-color="#f0a92e"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#8cadca" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#e0f2fc" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3fishbayL-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3fishbayL-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#e0f2fc" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#e0f2fc" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M26 107C34 96 60 91 92 92C126 93 148 101 147 108C144 118 108 123 74 121C44 119 24 113 26 107Z" fill="url(#v3fishbayL-w)"/>
<path d="M38 107Q46 102 54 107M72 114Q80 109 88 114" fill="none" stroke="#d1e6f3" stroke-width="3"/>
<path d="M54 97Q50 84 40 80M74 95Q75 86 71 80M88 96Q96 90 98 82" fill="none" stroke="#e0f2fc" stroke-width="5"/>
<path d="M54 97Q50 84 40 80M74 95Q75 86 71 80M88 96Q96 90 98 82" fill="none" stroke="#b0cbe0" stroke-width="2.500"/>
<path d="M99 106V117M117 113V124M138 107V118" fill="none" stroke-width="11"/>
<path d="M99 104V117M117 111V124M138 105V118" fill="none" stroke="#91b1cd" stroke-width="4.500"/>
<path d="M92 98L146 84L166 93V99L114 115L92 104Z" fill="#789dbe"/>
<path d="M92 98L146 84L166 93L114 109Z" fill="url(#v3fishbayL-d)"/>
<path d="M103 95L125 106M116 92L138 102M130 88L152 97" fill="none" stroke="#7096b9" stroke-width="2.200"/>
<g transform="rotate(-24 78 46)">
<path d="M44 46C32 42 22 32 17 22C15 36 18 42 22 47C17 52 14 60 16 72C24 63 34 53 44 49Z" fill="url(#v3fishbayL-f)"/>
<path d="M66 27C72 14 88 12 98 18C96 24 94 27 92 30Z" fill="#b6cfe3"/>
<path d="M36 47C50 25 82 17 106 28C120 34 128 42 129 47C126 55 116 63 102 67C78 73 50 66 36 47Z" fill="url(#v3fishbayL-f)"/>
<path d="M102 29C94 40 94 56 101 66" fill="none" stroke="#87a9c7" stroke-width="3"/>
<path d="M52 50C70 64 90 65 98 64" fill="none" stroke="#cee3f1" stroke-width="5" opacity=".9"/>
<path d="M66 40Q71 45 66 50M78 36Q84 43 79 50" fill="none" stroke="#99b7d2" stroke-width="3"/>
<path d="M82 52C74 56 72 64 76 70C84 69 90 63 90 56Z" fill="#b6cfe3" stroke-width="3"/>
<circle cx="110" cy="41" r="7" fill="#e0f2fc" stroke-width="2.500"/>
<circle cx="111.500" cy="41" r="4" fill="#2b4a68" stroke="none"/>
<path d="M116 54Q121 58 126 51" fill="none" stroke-width="3"/>
</g>
<g transform="translate(66 34) scale(.86)">
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#17324f" stroke-width="15"/>
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#dcecf5" stroke-width="7"/>
<rect x="63" y="58" width="54" height="42" rx="10" fill="url(#v3fishbayL-k)"/>
<path d="M71 65H100" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<circle cx="90" cy="76" r="5.500" fill="#17324f" stroke="none"/>
<path d="M90 78V88" fill="none" stroke-width="5"/>
</g>
</g>`],
  // 2-whale: open, locked
  [`<defs>
<linearGradient id="v3whale-t" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#dff3fc"/>
</linearGradient>
<linearGradient id="v3whale-s" x2="0" y2="1">
<stop stop-color="#a5dcf0"/>
<stop offset="1" stop-color="#4f9fca"/>
</linearGradient>
<linearGradient id="v3whale-w" x2="0" y2="1">
<stop stop-color="#6fc0f0"/>
<stop offset="1" stop-color="#2c74bd"/>
</linearGradient>
<radialGradient id="v3whale-f" cx=".38" cy=".25" r=".85">
<stop stop-color="#6d97bd"/>
<stop offset="0.5" stop-color="#3b6288"/>
<stop offset="1" stop-color="#24425f"/>
</radialGradient>
<linearGradient id="v3whale-r" x2="0" y2="1">
<stop stop-color="#f4fbff"/>
<stop offset="1" stop-color="#8fc3e6"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#2b9fc0" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3whale-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3whale-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#fff" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M128 104L134 66L146 52L158 72L166 104C156 112 138 112 128 104Z" fill="url(#v3whale-r)"/>
<path d="M146 52L143 78L150 108L134 106L136 68Z" fill="#fff" opacity=".7" stroke="none"/>
<path d="M16 104L22 82L32 74L42 88L46 106C36 112 24 111 16 104Z" fill="url(#v3whale-r)"/>
<path d="M36 107C44 96 64 93 90 93C116 93 138 97 142 107C138 117 116 121 90 121C62 121 40 117 36 107Z" fill="url(#v3whale-w)"/>
<path d="M90 48C81 34 60 22 38 19C40 38 56 54 77 60C82 74 80 92 72 107C84 112 98 112 108 107C100 92 98 74 103 60C124 54 140 38 142 19C120 22 99 34 90 48Z" fill="url(#v3whale-f)"/>
<path d="M48 27C60 32 74 42 82 54M132 27C120 32 106 42 98 54" fill="none" stroke="#a9cbe6" stroke-width="3" opacity=".8"/>
<path d="M60 108C64 98 74 104 78 101C82 97 88 105 92 101C97 97 104 104 108 101C114 98 120 103 120 109C112 116 68 116 60 108Z" fill="#fff" stroke-width="3"/>
<path d="M46 108H52M128 108H134" fill="none" stroke="#d6efff" stroke-width="3"/>
</g>`,
   `<defs>
<linearGradient id="v3whaleL-t" x2="0" y2="1">
<stop stop-color="#e0f2fc"/>
<stop offset="1" stop-color="#d4e8f5"/>
</linearGradient>
<linearGradient id="v3whaleL-s" x2="0" y2="1">
<stop stop-color="#bfd7e8"/>
<stop offset="1" stop-color="#94b3cf"/>
</linearGradient>
<linearGradient id="v3whaleL-w" x2="0" y2="1">
<stop stop-color="#a9c5db"/>
<stop offset="1" stop-color="#7ca0c0"/>
</linearGradient>
<radialGradient id="v3whaleL-f" cx=".38" cy=".25" r=".85">
<stop stop-color="#95b5d0"/>
<stop offset="0.5" stop-color="#759abc"/>
<stop offset="1" stop-color="#628bb1"/>
</radialGradient>
<linearGradient id="v3whaleL-r" x2="0" y2="1">
<stop stop-color="#dceffa"/>
<stop offset="1" stop-color="#b0cadf"/>
</linearGradient>
<linearGradient id="v3whaleL-k" x2="0" y2="1">
<stop stop-color="#ffe28a"/>
<stop offset="1" stop-color="#f0a92e"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#8cadca" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#e0f2fc" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3whaleL-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3whaleL-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#e0f2fc" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#e0f2fc" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M128 104L134 66L146 52L158 72L166 104C156 112 138 112 128 104Z" fill="url(#v3whaleL-r)"/>
<path d="M146 52L143 78L150 108L134 106L136 68Z" fill="#e0f2fc" opacity=".7" stroke="none"/>
<path d="M16 104L22 82L32 74L42 88L46 106C36 112 24 111 16 104Z" fill="url(#v3whaleL-r)"/>
<path d="M36 107C44 96 64 93 90 93C116 93 138 97 142 107C138 117 116 121 90 121C62 121 40 117 36 107Z" fill="url(#v3whaleL-w)"/>
<path d="M90 48C81 34 60 22 38 19C40 38 56 54 77 60C82 74 80 92 72 107C84 112 98 112 108 107C100 92 98 74 103 60C124 54 140 38 142 19C120 22 99 34 90 48Z" fill="url(#v3whaleL-f)"/>
<path d="M48 27C60 32 74 42 82 54M132 27C120 32 106 42 98 54" fill="none" stroke="#b8d1e4" stroke-width="3" opacity=".8"/>
<path d="M60 108C64 98 74 104 78 101C82 97 88 105 92 101C97 97 104 104 108 101C114 98 120 103 120 109C112 116 68 116 60 108Z" fill="#e0f2fc" stroke-width="3"/>
<path d="M46 108H52M128 108H134" fill="none" stroke="#d1e6f3" stroke-width="3"/>
<g transform="translate(66 34) scale(.86)">
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#17324f" stroke-width="15"/>
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#dcecf5" stroke-width="7"/>
<rect x="63" y="58" width="54" height="42" rx="10" fill="url(#v3whaleL-k)"/>
<path d="M71 65H100" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<circle cx="90" cy="76" r="5.500" fill="#17324f" stroke="none"/>
<path d="M90 78V88" fill="none" stroke-width="5"/>
</g>
</g>`],
  // 3-penguins: open, locked
  [`<defs>
<linearGradient id="v3penguins-t" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#e6e9fd"/>
</linearGradient>
<linearGradient id="v3penguins-s" x2="0" y2="1">
<stop stop-color="#c3cbfa"/>
<stop offset="1" stop-color="#7c8fe8"/>
</linearGradient>
<linearGradient id="v3penguins-r" x2="0" y2="1">
<stop stop-color="#eef0ff"/>
<stop offset="1" stop-color="#8b9bec"/>
</linearGradient>
<radialGradient id="v3penguins-b" cx=".38" cy=".25" r=".85">
<stop stop-color="#5b76a4"/>
<stop offset="0.5" stop-color="#34496f"/>
<stop offset="1" stop-color="#1b2742"/>
</radialGradient>
<radialGradient id="v3penguins-w" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#f3f8fc"/>
<stop offset="1" stop-color="#bcd3e4"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#2b9fc0" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3penguins-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3penguins-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#fff" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M18 106L26 62L44 44L60 66L70 106C54 114 32 114 18 106Z" fill="url(#v3penguins-r)"/>
<path d="M44 44L41 74L48 111C38 111 27 110 19 106L28 64Z" fill="#fff" opacity=".6" stroke="none"/>
<path d="M122 106L128 78L144 64L156 82L164 104C152 112 134 112 122 106Z" fill="url(#v3penguins-r)"/>
<path d="M144 64L141 86L146 110C137 110 128 109 122 106L129 80Z" fill="#fff" opacity=".6" stroke="none"/>
<ellipse cx="94" cy="112" rx="38" ry="6" fill="#5b6cc4" opacity=".4" stroke="none"/>
<path d="M66 58C54 66 48 82 54 94C64 92 70 82 72 70ZM120 58C132 66 138 82 132 94C122 92 116 82 114 70Z" fill="url(#v3penguins-b)"/>
<path d="M76 106C66 105 62 111 66 114C74 117 86 116 90 111ZM110 106C120 105 124 111 120 114C112 117 100 116 96 111Z" fill="#ff9a3c"/>
<path d="M93 12C114 12 124 28 124 46V78C124 100 112 110 93 110C74 110 62 100 62 78V46C62 28 72 12 93 12Z" fill="url(#v3penguins-b)"/>
<path d="M93 36C97 26 116 26 115 42C114 50 110 53 110 60C114 70 114 78 113 84C111 98 104 104 93 104C82 104 75 98 73 84C72 78 72 70 76 60C76 53 72 50 71 42C70 26 89 26 93 36Z" fill="url(#v3penguins-w)" stroke="none"/>
<circle cx="83" cy="42" r="5" fill="#17324f" stroke="none"/>
<circle cx="103" cy="42" r="5" fill="#17324f" stroke="none"/>
<circle cx="85" cy="40" r="1.900" fill="#fff" stroke="none"/>
<circle cx="105" cy="40" r="1.900" fill="#fff" stroke="none"/>
<path d="M84 51Q93 45 102 51Q98 61 93 61Q88 61 84 51Z" fill="#ffa52e" stroke-width="3"/>
</g>`,
   `<defs>
<linearGradient id="v3penguinsL-t" x2="0" y2="1">
<stop stop-color="#e0f2fc"/>
<stop offset="1" stop-color="#d2e6f4"/>
</linearGradient>
<linearGradient id="v3penguinsL-s" x2="0" y2="1">
<stop stop-color="#bfd7e8"/>
<stop offset="1" stop-color="#98b7d1"/>
</linearGradient>
<linearGradient id="v3penguinsL-r" x2="0" y2="1">
<stop stop-color="#d7eaf6"/>
<stop offset="1" stop-color="#a0bdd6"/>
</linearGradient>
<radialGradient id="v3penguinsL-b" cx=".38" cy=".25" r=".85">
<stop stop-color="#84a6c5"/>
<stop offset="0.5" stop-color="#6990b5"/>
<stop offset="1" stop-color="#5680aa"/>
</radialGradient>
<radialGradient id="v3penguinsL-w" cx=".38" cy=".25" r=".85">
<stop stop-color="#e0f2fc"/>
<stop offset="0.6" stop-color="#dbedf9"/>
<stop offset="1" stop-color="#bfd7e8"/>
</radialGradient>
<linearGradient id="v3penguinsL-k" x2="0" y2="1">
<stop stop-color="#ffe28a"/>
<stop offset="1" stop-color="#f0a92e"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#8cadca" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#e0f2fc" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3penguinsL-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3penguinsL-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#e0f2fc" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#e0f2fc" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M18 106L26 62L44 44L60 66L70 106C54 114 32 114 18 106Z" fill="url(#v3penguinsL-r)"/>
<path d="M44 44L41 74L48 111C38 111 27 110 19 106L28 64Z" fill="#e0f2fc" opacity=".6" stroke="none"/>
<path d="M122 106L128 78L144 64L156 82L164 104C152 112 134 112 122 106Z" fill="url(#v3penguinsL-r)"/>
<path d="M144 64L141 86L146 110C137 110 128 109 122 106L129 80Z" fill="#e0f2fc" opacity=".6" stroke="none"/>
<ellipse cx="94" cy="112" rx="38" ry="6" fill="#82a5c4" opacity=".4" stroke="none"/>
<path d="M66 58C54 66 48 82 54 94C64 92 70 82 72 70ZM120 58C132 66 138 82 132 94C122 92 116 82 114 70Z" fill="url(#v3penguinsL-b)"/>
<path d="M76 106C66 105 62 111 66 114C74 117 86 116 90 111ZM110 106C120 105 124 111 120 114C112 117 100 116 96 111Z" fill="#aac5dc"/>
<path d="M93 12C114 12 124 28 124 46V78C124 100 112 110 93 110C74 110 62 100 62 78V46C62 28 72 12 93 12Z" fill="url(#v3penguinsL-b)"/>
<path d="M93 36C97 26 116 26 115 42C114 50 110 53 110 60C114 70 114 78 113 84C111 98 104 104 93 104C82 104 75 98 73 84C72 78 72 70 76 60C76 53 72 50 71 42C70 26 89 26 93 36Z" fill="url(#v3penguinsL-w)" stroke="none"/>
<circle cx="83" cy="42" r="5" fill="#2b4a68" stroke="none"/>
<circle cx="103" cy="42" r="5" fill="#2b4a68" stroke="none"/>
<circle cx="85" cy="40" r="1.900" fill="#e0f2fc" stroke="none"/>
<circle cx="105" cy="40" r="1.900" fill="#e0f2fc" stroke="none"/>
<path d="M84 51Q93 45 102 51Q98 61 93 61Q88 61 84 51Z" fill="#adc8de" stroke-width="3"/>
<g transform="translate(66 34) scale(.86)">
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#17324f" stroke-width="15"/>
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#dcecf5" stroke-width="7"/>
<rect x="63" y="58" width="54" height="42" rx="10" fill="url(#v3penguinsL-k)"/>
<path d="M71 65H100" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<circle cx="90" cy="76" r="5.500" fill="#17324f" stroke="none"/>
<path d="M90 78V88" fill="none" stroke-width="5"/>
</g>
</g>`],
  // 4-cave: open, locked
  [`<defs>
<linearGradient id="v3cave-t" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#dff3fc"/>
</linearGradient>
<linearGradient id="v3cave-s" x2="0" y2="1">
<stop stop-color="#a5dcf0"/>
<stop offset="1" stop-color="#4f9fca"/>
</linearGradient>
<radialGradient id="v3cave-r" cx=".38" cy=".25" r=".85">
<stop stop-color="#d9c6f5"/>
<stop offset="0.6" stop-color="#a487d6"/>
<stop offset="1" stop-color="#6349a0"/>
</radialGradient>
<linearGradient id="v3cave-d" x2="0" y2="1">
<stop stop-color="#141d45"/>
<stop offset="1" stop-color="#2b3f7c"/>
</linearGradient>
<radialGradient id="v3cave-o" cx=".38" cy=".25" r=".85">
<stop stop-color="#9af0e6"/>
<stop offset="0.6" stop-color="#35c9c0"/>
<stop offset="1" stop-color="#16878c"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#2b9fc0" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3cave-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3cave-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#fff" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M16 107C16 84 22 72 34 64C32 40 48 26 64 26C76 8 108 8 118 24C138 24 150 42 146 60C160 70 164 88 164 106C150 118 118 121 90 121C58 121 30 117 16 107Z" fill="url(#v3cave-r)"/>
<path d="M40 58Q44 50 52 48M112 34Q122 32 128 40M140 78Q148 82 150 92M28 92Q30 84 36 80" fill="none" stroke="#5d4597" stroke-width="3"/>
<path d="M66 36Q78 22 96 24" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/>
<path d="M48 114C42 74 60 46 90 46C120 46 138 74 132 114C118 120 62 120 48 114Z" fill="url(#v3cave-d)"/>
<path d="M68 106C56 104 48 112 42 118M112 106C124 104 132 112 138 118M80 108C78 118 70 122 64 124M100 108C102 118 110 122 116 124" fill="none" stroke-width="16"/>
<path d="M68 106C56 104 48 112 42 118M112 106C124 104 132 112 138 118M80 108C78 118 70 122 64 124M100 108C102 118 110 122 116 124" fill="none" stroke="#2fb9b1" stroke-width="8.500"/>
<path d="M90 58C110 58 122 72 122 88C122 104 110 113 90 113C70 113 58 104 58 88C58 72 70 58 90 58Z" fill="url(#v3cave-o)"/>
<circle cx="78" cy="86" r="6.500" fill="#17324f" stroke="none"/>
<circle cx="102" cy="86" r="6.500" fill="#17324f" stroke="none"/>
<circle cx="80.500" cy="83.500" r="2.400" fill="#fff" stroke="none"/>
<circle cx="104.500" cy="83.500" r="2.400" fill="#fff" stroke="none"/>
<path d="M83 98Q90 104 97 98" fill="none" stroke-width="3.500"/>
</g>`,
   `<defs>
<linearGradient id="v3caveL-t" x2="0" y2="1">
<stop stop-color="#e0f2fc"/>
<stop offset="1" stop-color="#d4e8f5"/>
</linearGradient>
<linearGradient id="v3caveL-s" x2="0" y2="1">
<stop stop-color="#bfd7e8"/>
<stop offset="1" stop-color="#94b3cf"/>
</linearGradient>
<radialGradient id="v3caveL-r" cx=".38" cy=".25" r=".85">
<stop stop-color="#c1d8e9"/>
<stop offset="0.6" stop-color="#9cbad3"/>
<stop offset="1" stop-color="#749abc"/>
</radialGradient>
<linearGradient id="v3caveL-d" x2="0" y2="1">
<stop stop-color="#517da7"/>
<stop offset="1" stop-color="#648cb2"/>
</linearGradient>
<radialGradient id="v3caveL-o" cx=".38" cy=".25" r=".85">
<stop stop-color="#c4dbeb"/>
<stop offset="0.6" stop-color="#9ebcd5"/>
<stop offset="1" stop-color="#7b9fc0"/>
</radialGradient>
<linearGradient id="v3caveL-k" x2="0" y2="1">
<stop stop-color="#ffe28a"/>
<stop offset="1" stop-color="#f0a92e"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#8cadca" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#e0f2fc" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3caveL-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3caveL-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#e0f2fc" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#e0f2fc" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M16 107C16 84 22 72 34 64C32 40 48 26 64 26C76 8 108 8 118 24C138 24 150 42 146 60C160 70 164 88 164 106C150 118 118 121 90 121C58 121 30 117 16 107Z" fill="url(#v3caveL-r)"/>
<path d="M40 58Q44 50 52 48M112 34Q122 32 128 40M140 78Q148 82 150 92M28 92Q30 84 36 80" fill="none" stroke="#7197ba" stroke-width="3"/>
<path d="M66 36Q78 22 96 24" fill="none" stroke="#e0f2fc" stroke-width="4" opacity=".6"/>
<path d="M48 114C42 74 60 46 90 46C120 46 138 74 132 114C118 120 62 120 48 114Z" fill="url(#v3caveL-d)"/>
<path d="M68 106C56 104 48 112 42 118M112 106C124 104 132 112 138 118M80 108C78 118 70 122 64 124M100 108C102 118 110 122 116 124" fill="none" stroke-width="16"/>
<path d="M68 106C56 104 48 112 42 118M112 106C124 104 132 112 138 118M80 108C78 118 70 122 64 124M100 108C102 118 110 122 116 124" fill="none" stroke="#95b5d0" stroke-width="8.500"/>
<path d="M90 58C110 58 122 72 122 88C122 104 110 113 90 113C70 113 58 104 58 88C58 72 70 58 90 58Z" fill="url(#v3caveL-o)"/>
<circle cx="78" cy="86" r="6.500" fill="#2b4a68" stroke="none"/>
<circle cx="102" cy="86" r="6.500" fill="#2b4a68" stroke="none"/>
<circle cx="80.500" cy="83.500" r="2.400" fill="#e0f2fc" stroke="none"/>
<circle cx="104.500" cy="83.500" r="2.400" fill="#e0f2fc" stroke="none"/>
<path d="M83 98Q90 104 97 98" fill="none" stroke-width="3.500"/>
<g transform="translate(66 34) scale(.86)">
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#17324f" stroke-width="15"/>
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#dcecf5" stroke-width="7"/>
<rect x="63" y="58" width="54" height="42" rx="10" fill="url(#v3caveL-k)"/>
<path d="M71 65H100" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<circle cx="90" cy="76" r="5.500" fill="#17324f" stroke="none"/>
<path d="M90 78V88" fill="none" stroke-width="5"/>
</g>
</g>`],
  // 5-academy: open, locked
  [`<defs>
<linearGradient id="v3academy-t" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#dff3fc"/>
</linearGradient>
<linearGradient id="v3academy-s" x2="0" y2="1">
<stop stop-color="#a5dcf0"/>
<stop offset="1" stop-color="#4f9fca"/>
</linearGradient>
<radialGradient id="v3academy-g" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#d9f0fc"/>
<stop offset="1" stop-color="#7fbfe2"/>
</radialGradient>
<radialGradient id="v3academy-c" cx=".38" cy=".25" r=".85">
<stop stop-color="#4d78ab"/>
<stop offset="0.5" stop-color="#274b73"/>
<stop offset="1" stop-color="#17304f"/>
</radialGradient>
<linearGradient id="v3academy-w" x2="0" y2="1">
<stop stop-color="#ffe58a"/>
<stop offset="1" stop-color="#ffb93c"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#2b9fc0" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3academy-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3academy-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#fff" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M28 108C24 72 50 48 88 48C126 48 152 72 150 108C136 117 110 120 88 120C64 120 40 117 28 108Z" fill="url(#v3academy-g)"/>
<path d="M31 88Q46 95 62 95M36 74Q58 82 88 82M120 80Q134 78 142 72M44 94V108M50 79V94M72 82V94M124 80V94M136 92V106" fill="none" stroke="#5fa6cf" stroke-width="3"/>
<path d="M62 120V104C62 78 118 78 118 104V120C100 122 80 122 62 120Z" fill="url(#v3academy-g)"/>
<path d="M73 121V106C73 90 107 90 107 106V121C96 122 84 122 73 121Z" fill="url(#v3academy-w)"/>
<path d="M56 40V58C64 70 112 70 120 58V40Z" fill="url(#v3academy-c)"/>
<path d="M88 8L156 34L88 60L20 34Z" fill="url(#v3academy-c)"/>
<path d="M36 34L88 15L118 26" fill="none" stroke="#9cc3ea" stroke-width="3"/>
<path d="M88 33Q124 34 140 42V62" fill="none" stroke-width="8"/>
<path d="M88 33Q124 34 140 42V62" fill="none" stroke="#ffd45a" stroke-width="3.500"/>
<circle cx="88" cy="33" r="5" fill="#ffd45a" stroke-width="3"/>
<path d="M134 62H146L149 82H131Z" fill="#ffc53d" stroke-width="3"/>
</g>`,
   `<defs>
<linearGradient id="v3academyL-t" x2="0" y2="1">
<stop stop-color="#e0f2fc"/>
<stop offset="1" stop-color="#d4e8f5"/>
</linearGradient>
<linearGradient id="v3academyL-s" x2="0" y2="1">
<stop stop-color="#bfd7e8"/>
<stop offset="1" stop-color="#94b3cf"/>
</linearGradient>
<radialGradient id="v3academyL-g" cx=".38" cy=".25" r=".85">
<stop stop-color="#e0f2fc"/>
<stop offset="0.6" stop-color="#d2e7f4"/>
<stop offset="1" stop-color="#abc6dc"/>
</radialGradient>
<radialGradient id="v3academyL-c" cx=".38" cy=".25" r=".85">
<stop stop-color="#82a5c4"/>
<stop offset="0.5" stop-color="#678fb4"/>
<stop offset="1" stop-color="#5983ac"/>
</radialGradient>
<linearGradient id="v3academyL-w" x2="0" y2="1">
<stop stop-color="#cde2f1"/>
<stop offset="1" stop-color="#b6cfe3"/>
</linearGradient>
<linearGradient id="v3academyL-k" x2="0" y2="1">
<stop stop-color="#ffe28a"/>
<stop offset="1" stop-color="#f0a92e"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#8cadca" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#e0f2fc" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3academyL-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3academyL-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#e0f2fc" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#e0f2fc" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M28 108C24 72 50 48 88 48C126 48 152 72 150 108C136 117 110 120 88 120C64 120 40 117 28 108Z" fill="url(#v3academyL-g)"/>
<path d="M31 88Q46 95 62 95M36 74Q58 82 88 82M120 80Q134 78 142 72M44 94V108M50 79V94M72 82V94M124 80V94M136 92V106" fill="none" stroke="#9ab8d2" stroke-width="3"/>
<path d="M62 120V104C62 78 118 78 118 104V120C100 122 80 122 62 120Z" fill="url(#v3academyL-g)"/>
<path d="M73 121V106C73 90 107 90 107 106V121C96 122 84 122 73 121Z" fill="url(#v3academyL-w)"/>
<path d="M56 40V58C64 70 112 70 120 58V40Z" fill="url(#v3academyL-c)"/>
<path d="M88 8L156 34L88 60L20 34Z" fill="url(#v3academyL-c)"/>
<path d="M36 34L88 15L118 26" fill="none" stroke="#b3cde1" stroke-width="3"/>
<path d="M88 33Q124 34 140 42V62" fill="none" stroke-width="8"/>
<path d="M88 33Q124 34 140 42V62" fill="none" stroke="#c3daeb" stroke-width="3.500"/>
<circle cx="88" cy="33" r="5" fill="#c3daeb" stroke-width="3"/>
<path d="M134 62H146L149 82H131Z" fill="#bbd3e6" stroke-width="3"/>
<g transform="translate(66 34) scale(.86)">
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#17324f" stroke-width="15"/>
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#dcecf5" stroke-width="7"/>
<rect x="63" y="58" width="54" height="42" rx="10" fill="url(#v3academyL-k)"/>
<path d="M71 65H100" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<circle cx="90" cy="76" r="5.500" fill="#17324f" stroke="none"/>
<path d="M90 78V88" fill="none" stroke-width="5"/>
</g>
</g>`],
  // 6-kingdom: open, locked
  [`<defs>
<linearGradient id="v3kingdom-t" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#f6eafd"/>
</linearGradient>
<linearGradient id="v3kingdom-s" x2="0" y2="1">
<stop stop-color="#dcc4fa"/>
<stop offset="1" stop-color="#9a74dc"/>
</linearGradient>
<linearGradient id="v3kingdom-a" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#d5c3f2"/>
</linearGradient>
<linearGradient id="v3kingdom-b" x2="0" y2="1">
<stop stop-color="#c79dff"/>
<stop offset="1" stop-color="#7a4fc4"/>
</linearGradient>
<radialGradient id="v3kingdom-c" cx=".38" cy=".25" r=".85">
<stop stop-color="#fff0a0"/>
<stop offset="0.6" stop-color="#ffd45a"/>
<stop offset="1" stop-color="#ee9f2c"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#2b9fc0" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3kingdom-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3kingdom-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#fff" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M38 112V62H142V112C120 120 60 120 38 112Z" fill="url(#v3kingdom-a)"/>
<path d="M22 108V52H54V112C42 113 30 111 22 108ZM126 112V52H158V108C150 111 138 113 126 112Z" fill="url(#v3kingdom-a)"/>
<path d="M14 54L38 14L62 54ZM118 54L142 14L166 54Z" fill="url(#v3kingdom-b)"/>
<path d="M26 47L36 30M130 47L140 30" fill="none" stroke="#e9d6ff" stroke-width="3.500"/>
<path d="M38 66V78M142 66V78" fill="none" stroke-width="9"/>
<path d="M38 66V78M142 66V78" fill="none" stroke="#ffd45a" stroke-width="3"/>
<path d="M74 117V102C74 84 106 84 106 102V117C96 118 84 118 74 117Z" fill="#6a45ad"/>
<path d="M90 90V117" fill="none" stroke-width="2.500"/>
<path d="M56 72L52 34L72 50L90 24L108 50L128 34L124 72C112 78 68 78 56 72Z" fill="url(#v3kingdom-c)"/>
<path d="M60 65C72 70 108 70 120 65" fill="none" stroke="#c97a1c" stroke-width="3"/>
<circle cx="90" cy="23" r="6" fill="#ff5a7a" stroke-width="3"/>
<circle cx="52" cy="33" r="4.500" fill="#6fd0ff" stroke-width="3"/>
<circle cx="128" cy="33" r="4.500" fill="#6fd0ff" stroke-width="3"/>
</g>`,
   `<defs>
<linearGradient id="v3kingdomL-t" x2="0" y2="1">
<stop stop-color="#e0f2fc"/>
<stop offset="1" stop-color="#d6e9f6"/>
</linearGradient>
<linearGradient id="v3kingdomL-s" x2="0" y2="1">
<stop stop-color="#c1d9ea"/>
<stop offset="1" stop-color="#93b3ce"/>
</linearGradient>
<linearGradient id="v3kingdomL-a" x2="0" y2="1">
<stop stop-color="#e0f2fc"/>
<stop offset="1" stop-color="#bfd7e8"/>
</linearGradient>
<linearGradient id="v3kingdomL-b" x2="0" y2="1">
<stop stop-color="#aec9de"/>
<stop offset="1" stop-color="#7da1c1"/>
</linearGradient>
<radialGradient id="v3kingdomL-c" cx=".38" cy=".25" r=".85">
<stop stop-color="#d3e7f4"/>
<stop offset="0.6" stop-color="#c3daeb"/>
<stop offset="1" stop-color="#a7c3da"/>
</radialGradient>
<linearGradient id="v3kingdomL-k" x2="0" y2="1">
<stop stop-color="#ffe28a"/>
<stop offset="1" stop-color="#f0a92e"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#8cadca" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#e0f2fc" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3kingdomL-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3kingdomL-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#e0f2fc" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#e0f2fc" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M38 112V62H142V112C120 120 60 120 38 112Z" fill="url(#v3kingdomL-a)"/>
<path d="M22 108V52H54V112C42 113 30 111 22 108ZM126 112V52H158V108C150 111 138 113 126 112Z" fill="url(#v3kingdomL-a)"/>
<path d="M14 54L38 14L62 54ZM118 54L142 14L166 54Z" fill="url(#v3kingdomL-b)"/>
<path d="M26 47L36 30M130 47L140 30" fill="none" stroke="#cbe1f0" stroke-width="3.500"/>
<path d="M38 66V78M142 66V78" fill="none" stroke-width="9"/>
<path d="M38 66V78M142 66V78" fill="none" stroke="#c3daeb" stroke-width="3"/>
<path d="M74 117V102C74 84 106 84 106 102V117C96 118 84 118 74 117Z" fill="#759abc"/>
<path d="M90 90V117" fill="none" stroke-width="2.500"/>
<path d="M56 72L52 34L72 50L90 24L108 50L128 34L124 72C112 78 68 78 56 72Z" fill="url(#v3kingdomL-c)"/>
<path d="M60 65C72 70 108 70 120 65" fill="none" stroke="#91b1cd" stroke-width="3"/>
<circle cx="90" cy="23" r="6" fill="#96b5d0" stroke-width="3"/>
<circle cx="52" cy="33" r="4.500" fill="#b0cbe0" stroke-width="3"/>
<circle cx="128" cy="33" r="4.500" fill="#b0cbe0" stroke-width="3"/>
<g transform="translate(66 34) scale(.86)">
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#17324f" stroke-width="15"/>
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#dcecf5" stroke-width="7"/>
<rect x="63" y="58" width="54" height="42" rx="10" fill="url(#v3kingdomL-k)"/>
<path d="M71 65H100" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<circle cx="90" cy="76" r="5.500" fill="#17324f" stroke="none"/>
<path d="M90 78V88" fill="none" stroke-width="5"/>
</g>
</g>`],
  // 7-champion: open, locked
  [`<defs>
<linearGradient id="v3champion-t" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#e0fbf0"/>
</linearGradient>
<linearGradient id="v3champion-s" x2="0" y2="1">
<stop stop-color="#a5ecd4"/>
<stop offset="1" stop-color="#35b898"/>
</linearGradient>
<linearGradient id="v3champion-m" x2="0" y2="1">
<stop stop-color="#c8fbe8"/>
<stop offset="1" stop-color="#2dbf9a"/>
</linearGradient>
<radialGradient id="v3champion-y" cx=".38" cy=".25" r=".85">
<stop stop-color="#fff6b8"/>
<stop offset="0.6" stop-color="#ffd45a"/>
<stop offset="1" stop-color="#f09a2a"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#2b9fc0" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3champion-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3champion-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#fff" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M18 107L44 74L60 84L90 52L118 82L136 70L162 106C146 117 116 121 90 121C62 121 34 117 18 107Z" fill="url(#v3champion-m)"/>
<path d="M90 52L74 118C52 118 32 114 20 107L44 76L60 86Z" fill="#fff" opacity=".45" stroke="none"/>
<path d="M44 76L50 94M136 72L130 94" fill="none" stroke="#17846c" stroke-width="3"/>
<path d="M66 72L52 108L66 102L74 114L88 78ZM114 72L128 108L114 102L106 114L92 78Z" fill="#ff5f73"/>
<path d="M90 4L103 32L134 36L111 57L117 88L90 73L63 88L69 57L46 36L77 32Z" fill="url(#v3champion-y)"/>
<path d="M90 14L90 50L78 34ZM90 50L56 39L76 55ZM90 50L70 78L90 67Z" fill="#fff" opacity=".5" stroke="none"/>
<path d="M80 50V54M100 50V54M82 61Q90 67 98 61" fill="none" stroke-width="4"/>
</g>`,
   `<defs>
<linearGradient id="v3championL-t" x2="0" y2="1">
<stop stop-color="#e0f2fc"/>
<stop offset="1" stop-color="#d7ebf7"/>
</linearGradient>
<linearGradient id="v3championL-s" x2="0" y2="1">
<stop stop-color="#c3daeb"/>
<stop offset="1" stop-color="#94b4cf"/>
</linearGradient>
<linearGradient id="v3championL-m" x2="0" y2="1">
<stop stop-color="#d1e6f3"/>
<stop offset="1" stop-color="#96b5d0"/>
</linearGradient>
<radialGradient id="v3championL-y" cx=".38" cy=".25" r=".85">
<stop stop-color="#d7ebf7"/>
<stop offset="0.6" stop-color="#c3daeb"/>
<stop offset="1" stop-color="#a5c2d9"/>
</radialGradient>
<linearGradient id="v3championL-k" x2="0" y2="1">
<stop stop-color="#ffe28a"/>
<stop offset="1" stop-color="#f0a92e"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="90" cy="127" rx="85" ry="21" fill="#8cadca" opacity=".3" stroke="none"/>
<path d="M12 128Q30 145 62 146M120 146Q152 143 168 128" fill="none" stroke="#e0f2fc" stroke-width="3" opacity=".8"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="url(#v3championL-s)"/>
<path d="M12 108L34 121L76 126L130 124L169 110L156 94L122 87L72 86L30 92Z" fill="url(#v3championL-t)" stroke="none"/>
<path d="M34 121L30 133M76 126L74 140M130 124L128 138" fill="none" stroke="#e0f2fc" stroke-width="2" opacity=".55"/>
<path d="M12 108L34 121L76 126L130 124L169 110" fill="none" stroke="#e0f2fc" stroke-width="2.500"/>
<path d="M12 108L30 92L72 86L122 87L156 94L169 110L163 126L128 138L74 140L30 133L15 122Z" fill="none"/>
<path d="M18 107L44 74L60 84L90 52L118 82L136 70L162 106C146 117 116 121 90 121C62 121 34 117 18 107Z" fill="url(#v3championL-m)"/>
<path d="M90 52L74 118C52 118 32 114 20 107L44 76L60 86Z" fill="#e0f2fc" opacity=".45" stroke="none"/>
<path d="M44 76L50 94M136 72L130 94" fill="none" stroke="#789dbe" stroke-width="3"/>
<path d="M66 72L52 108L66 102L74 114L88 78ZM114 72L128 108L114 102L106 114L92 78Z" fill="#97b6d1"/>
<path d="M90 4L103 32L134 36L111 57L117 88L90 73L63 88L69 57L46 36L77 32Z" fill="url(#v3championL-y)"/>
<path d="M90 14L90 50L78 34ZM90 50L56 39L76 55ZM90 50L70 78L90 67Z" fill="#e0f2fc" opacity=".5" stroke="none"/>
<path d="M80 50V54M100 50V54M82 61Q90 67 98 61" fill="none" stroke-width="4"/>
<g transform="translate(66 34) scale(.86)">
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#17324f" stroke-width="15"/>
<path d="M76 62V50C76 31 104 31 104 50V62" fill="none" stroke="#dcecf5" stroke-width="7"/>
<rect x="63" y="58" width="54" height="42" rx="10" fill="url(#v3championL-k)"/>
<path d="M71 65H100" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<circle cx="90" cy="76" r="5.500" fill="#17324f" stroke="none"/>
<path d="M90 78V88" fill="none" stroke-width="5"/>
</g>
</g>`]
];

function islandSvg(world, locked) {
  return `<svg viewBox="0 0 180 160" aria-hidden="true">${freshIds(ISLAND_ART[world.id][locked ? 1 : 0])}</svg>`;
}

// The sea behind the islands, one drawing per shape of the panel.
// Sources: art/v3/map/.
const MAP_ART = {
  phone: { box: "0 0 328 580", svg: `<defs>
<linearGradient id="v3mapphone-a" x2="0" y2="1">
<stop offset="0" stop-color="#1d5f9c"/>
<stop offset="0.6" stop-color="#6fc0d2"/>
<stop offset="1" stop-color="#ffe3b0"/>
</linearGradient>
<linearGradient id="v3mapphone-b" x2="0" y2="1">
<stop offset="0" stop-color="#a6e6df"/>
<stop offset="0.16" stop-color="#5fcbd4"/>
<stop offset="0.5" stop-color="#2b9fc0"/>
<stop offset="1" stop-color="#15568c"/>
</linearGradient>
<linearGradient id="v3mapphone-m" x2="0" y2="1">
<stop offset="0" stop-color="#fbfeff"/>
<stop offset="1" stop-color="#a9cfe4"/>
</linearGradient>
<linearGradient id="v3mapphone-l">
<stop stop-color="#6ff0c4" stop-opacity="0"/>
<stop offset=".4" stop-color="#6ff0c4"/>
<stop offset=".8" stop-color="#b58cf5"/>
<stop offset="1" stop-color="#b58cf5" stop-opacity="0"/>
</linearGradient>
</defs>
<path d="M0 0H328V58H0Z" fill="url(#v3mapphone-a)"/>
<path d="M16.400000000000002 17.92C98.39999999999999 1.12 164 33.6 328 7.840000000000001V21.28C180.4 48.16 104.96000000000001 16.8 16.400000000000002 33.6Z" fill="url(#v3mapphone-l)" opacity=".45"/>
<path d="M0 57V34L22 16L42 32L64 20L104 57Z" fill="url(#v3mapphone-m)"/>
<path d="M22 16L27 36L16 57H0V34ZM64 20L68 42L56 57H104Z" fill="#83b4d1" opacity=".55"/>
<path d="M196 57L232 32L250 40L284 14L328 44V57Z" fill="url(#v3mapphone-m)"/>
<path d="M284 14L282 38L296 57H328V44ZM232 32L234 57H262L250 40Z" fill="#83b4d1" opacity=".55"/>
<path d="M0 56H328V580H0Z" fill="url(#v3mapphone-b)"/>
<path d="M0 56H328V59H0Z" fill="#fff" opacity=".7"/>
<path d="M0 300C90 270 210 330 328 292V580H0Z" fill="#15568c" opacity=".16"/>
<path d="M0 440C110 412 220 470 328 430V580H0Z" fill="#0d3a6b" opacity=".2"/>
<g class="map-waves" fill="none" stroke="#e2f8fb" stroke-width="2" stroke-linecap="round" opacity=".45">
<path d="M146 84q8-4 16 0t16 0"/>
<path d="M20 132q9-4.5 18 0t18 0"/>
<path d="M282 146q9-4.5 18 0t18 0"/>
<path d="M150 196q10-5 20 0t20 0"/>
<path d="M14 262q10-5 20 0t20 0"/>
<path d="M276 276q10-5 20 0t20 0"/>
<path d="M142 346q10-5 20 0t20 0"/>
<path d="M288 398q11-5.5 22 0t22 0"/>
<path d="M8 420q11-5.5 22 0t22 0"/>
<path d="M148 478q11-5.5 22 0t22 0"/>
<path d="M268 566q11-5.5 22 0t22 0"/>
<path d="M30 570q11-5.5 22 0t22 0"/>
</g>
<g transform="translate(10 214) scale(0.26)">
<ellipse cy="14" rx="66" ry="14" fill="#0b4f7a" opacity=".25"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/>
</g>
<g transform="translate(316 166) scale(0.24)">
<ellipse cy="14" rx="66" ry="14" fill="#0b4f7a" opacity=".25"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/>
</g>
<g transform="translate(164 300) scale(0.26)">
<ellipse cy="14" rx="66" ry="14" fill="#0b4f7a" opacity=".25"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/>
</g>
<g transform="translate(164 436) scale(0.3)">
<ellipse cy="14" rx="66" ry="14" fill="#0b4f7a" opacity=".25"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/>
</g>
<g transform="translate(166 548) scale(0.32)">
<ellipse cy="14" rx="66" ry="14" fill="#0b4f7a" opacity=".25"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/>
</g>` },
  wide:  { box: "0 0 960 610", svg: `<defs>
<linearGradient id="v3mapwide-a" x2="0" y2="1">
<stop offset="0" stop-color="#1d5f9c"/>
<stop offset="0.6" stop-color="#6fc0d2"/>
<stop offset="1" stop-color="#ffe3b0"/>
</linearGradient>
<linearGradient id="v3mapwide-b" x2="0" y2="1">
<stop offset="0" stop-color="#a6e6df"/>
<stop offset="0.16" stop-color="#5fcbd4"/>
<stop offset="0.5" stop-color="#2b9fc0"/>
<stop offset="1" stop-color="#15568c"/>
</linearGradient>
<linearGradient id="v3mapwide-m" x2="0" y2="1">
<stop offset="0" stop-color="#fbfeff"/>
<stop offset="1" stop-color="#a9cfe4"/>
</linearGradient>
<linearGradient id="v3mapwide-l">
<stop stop-color="#6ff0c4" stop-opacity="0"/>
<stop offset=".4" stop-color="#6ff0c4"/>
<stop offset=".8" stop-color="#b58cf5"/>
<stop offset="1" stop-color="#b58cf5" stop-opacity="0"/>
</linearGradient>
</defs>
<path d="M0 0H960V114H0Z" fill="url(#v3mapwide-a)"/>
<path d="M48 35.84C288 2.24 480 67.2 960 15.680000000000001V42.56C528 96.32 307.2 33.6 48 67.2Z" fill="url(#v3mapwide-l)" opacity=".45"/>
<path d="M0 113V74L60 30L112 66L170 38L268 113Z" fill="url(#v3mapwide-m)"/>
<path d="M60 30L72 72L44 113H0V74ZM170 38L180 80L150 113H268Z" fill="#83b4d1" opacity=".55"/>
<path d="M356 113L430 74L470 88L520 62L604 113Z" fill="url(#v3mapwide-m)" opacity=".8"/>
<path d="M676 113L756 56L796 78L866 26L960 82V113Z" fill="url(#v3mapwide-m)"/>
<path d="M866 26L860 76L892 113H960V82ZM756 56L760 113H830L796 78Z" fill="#83b4d1" opacity=".55"/>
<path d="M0 112H960V610H0Z" fill="url(#v3mapwide-b)"/>
<path d="M0 112H960V115H0Z" fill="#fff" opacity=".7"/>
<path d="M0 320C260 280 620 360 960 310V610H0Z" fill="#15568c" opacity=".16"/>
<path d="M0 460C300 420 640 510 960 450V610H0Z" fill="#0d3a6b" opacity=".2"/>
<g class="map-waves" fill="none" stroke="#e2f8fb" stroke-width="3" stroke-linecap="round" opacity=".45">
<path d="M214 150q12-6 24 0t24 0"/>
<path d="M452 140q12-6 24 0t24 0"/>
<path d="M704 146q12-6 24 0t24 0"/>
<path d="M30 270q15-7.5 30 0t30 0"/>
<path d="M330 300q15-7.5 30 0t30 0"/>
<path d="M600 286q15-7.5 30 0t30 0"/>
<path d="M880 300q15-7.5 30 0t30 0"/>
<path d="M218 420q17-8.5 34 0t34 0"/>
<path d="M466 360q16-8 32 0t32 0"/>
<path d="M720 430q17-8.5 34 0t34 0"/>
<path d="M60 578q18-9 36 0t36 0"/>
<path d="M420 580q18-9 36 0t36 0"/>
<path d="M860 580q18-9 36 0t36 0"/>
</g>
<g transform="translate(20 336) scale(0.62)">
<ellipse cy="14" rx="66" ry="14" fill="#0b4f7a" opacity=".25"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/>
</g>
<g transform="translate(430 372) scale(0.5)">
<ellipse cy="14" rx="66" ry="14" fill="#0b4f7a" opacity=".25"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/>
</g>
<g transform="translate(944 330) scale(0.6)">
<ellipse cy="14" rx="66" ry="14" fill="#0b4f7a" opacity=".25"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/>
</g>
<g transform="translate(238 540) scale(0.7)">
<ellipse cy="14" rx="66" ry="14" fill="#0b4f7a" opacity=".25"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/>
</g>
<g transform="translate(716 560) scale(0.75)">
<ellipse cy="14" rx="66" ry="14" fill="#0b4f7a" opacity=".25"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/>
<path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/>
</g>` },
};

// Lay the map out again when the panel changes size: a turned tablet, a resized
// window, or the map coming back on screen after being hidden.
const _mapPanel = document.querySelector(".map-panel");
if (_mapPanel && window.ResizeObserver) {
  new ResizeObserver(() => {
    if (!$("worldMap").children.length) return;
    drawMapBackground();
    moveTravelSeal();
    drawIslandPath();
  }).observe(_mapPanel);
}

function renderQuest() {
  const w       = worlds[selectedWorld];
  const done    = completedMissions();
  const mission = nextMission();
  const details = md(mission) || md(4);
  const finished = done >= 5;
  $("questTitle").textContent = t(`world${selectedWorld}`) || w.name;
  const rec = recommendedLevels[selectedWorld];
  const low = state.level < rec;
  $("questText").textContent  = finished ? t("questIslandDone") : details.story;
  $("dialogBox").textContent  = low ? t("underleveledHint").replace("{character}", charName(w.character)) : dialogFor(w, finished ? 5 : mission);
  // Five paws for the five missions: done, the one to play now, still ahead.
  const paws = $("missionPaws");
  paws.innerHTML = Array.from({ length: 5 }, (_, i) =>
    `<span class="${i < done ? "done" : i === mission && !finished ? "now" : ""}">🐾</span>`).join("");
  paws.setAttribute("aria-label", finished ? t("islandComplete") : `${t("missionOf")} ${mission+1} / 5`);
  const second = w.bonusAnimal !== undefined && !state.animals.includes(w.bonusAnimal);
  const reward = $("nextRewardText");
  reward.textContent = `🎁 ${details.icons}${second ? ` · ${t("secondFriend")}` : ""}`;
  reward.setAttribute("aria-label", `${t("rewardLabel")}: ${details.reward}.${second ? ` ${t("secondFriend")}` : ""}`);
  // The level is said only to a child who has not grown to it.
  $("questNote").textContent = low ? `⭐ ${t("recommendedLevel")}: ${rec}` : "";
  $("questNote").hidden = !low;
  updateStartButton();
  const next = nextIslandOffer();
  if (next !== null) $("dialogBox").textContent = `${t("newIsland")}: ${t(`world${next}`)}!`;
  updateSealQuickBubble(done, mission, rec);
  syncVoice();
}

// Where the island map is not beside the card (upright phone or tablet) the
// card has a button down to the map, and the map one back up.
function scrollPage(el) {
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const behavior = calm ? "auto" : "smooth";
  if (el) el.scrollIntoView({ behavior, block: "start" });
  else window.scrollTo({ top: 0, behavior });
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
