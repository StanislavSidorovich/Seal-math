// The town: buildings, decorations, friends walking about, surprise events.

// S11: goal icon for the mission trail — mission 1 (Rescue a Friend) shows
// the actual friend waiting on this island; other mission types get a
// generic icon matching their theme. Same trail/marker works for all of them.
function nextBuilding() { return buildings.find(b => !state.buildings.includes(b.id)); }
function buildingName(b) { return currentLang === "ru" ? (buildingNamesRu[b.id] || b.name) : b.name; }

// S7: ghost silhouette of the next building Sausage hasn't unlocked yet.
// Shows kids exactly where the town is about to grow and how many stars are
// left, so the scene always promises something instead of just listing it
// in a separate grid below.
function townGhostHtml(positions) {
  const next = nextBuilding();
  if (!next) return "";
  const [left, bottom, depth] = positions[next.id];
  const finale = next.id === 7 ? " is-finale" : "";
  const far    = depth === "far" ? " is-far" : "";
  const need = Math.max(0, next.cost - state.stars);
  const badge = currentLang === "ru"
    ? `⭐ ${need} до постройки: ${buildingName(next)}`
    : `⭐ ${need} to build ${buildingName(next)}`;
  // The badge is a UI caption, not scenery, so it is a SIBLING of the ghost
  // rather than a child. Two reasons: `.town-ghost-wrap` sets a z-index and
  // therefore a stacking context, so a nested badge can never rise above the
  // friends row (z-index 5, deliberately over every building) — it ended up
  // half-hidden behind a walrus. And as a direct child of the scene the badge
  // can be pinned to the scene's own edge.
  //
  // Buildings sit anywhere from left:7% (Lighthouse) to left:94% (Arctic
  // Museum). Centred on an edge building the badge cannot fit at phone
  // widths, so near an edge it pins to that edge instead of the building.
  const side = left >= 70 ? " badge-end" : left <= 30 ? " badge-start" : "";
  // Edge variants get their `left`/`right` from CSS — emitting an inline
  // `left:${left}%` here would win over the class and undo the pinning.
  const badgePos = side
    ? `bottom:calc(${bottom}% - 20px)`
    : `left:${left}%;bottom:calc(${bottom}% - 20px)`;
  return `<div class="town-ghost-wrap${finale}${far}" style="left:${left}%;bottom:${bottom}%" aria-hidden="true">
    <div class="town-building-ghost">${buildingSvg(next.id)}</div>
  </div>
  <div class="town-ghost-badge${side}" style="${badgePos}" aria-hidden="true">${badge}</div>`;
}

// S7: a recognizable little fish for the swimming background decoration —
// was a plain yellow CSS oval+triangle, easy to mistake for a water splash.
// Three real Arctic species as colour variants so it's not one fish on loop.
function townFishSvg(variant = 0) {
  const palettes = [
    { body:"#5fc6e8", belly:"#8fdaf0", fin:"#3aa8cc" }, // 0 Arctic cod
    { body:"#c9d6e0", belly:"#eef3f6", fin:"#9fb0bd" }, // 1 Capelin — paler, silvery
    { body:"#5ca8c2", belly:"#ffb8c4", fin:"#3f8aa0" }, // 2 Arctic char — pink belly
  ];
  const p = palettes[variant] || palettes[0];
  const spots = variant === 2
    ? `<circle cx="24" cy="10" r="1" fill="#ffe1e8"/><circle cx="31" cy="15" r="1" fill="#ffe1e8"/>`
    : "";
  return `<svg viewBox="0 0 48 26" aria-hidden="true">
    <path d="M10 13 0 3 4 13 0 23Z" fill="${p.fin}"/>
    <ellipse cx="28" cy="13" rx="15" ry="9" fill="${p.body}"/>
    <ellipse cx="28" cy="17" rx="11" ry="4" fill="${p.belly}" opacity=".7"/>
    <path d="M20 5Q27-1 32 5Q27 7 20 5Z" fill="${p.fin}"/>
    ${spots}
    <circle cx="36" cy="10" r="2.4" fill="#143247"/>
    <circle cx="36.8" cy="9.2" r=".9" fill="#fff"/>
  </svg>`;
}

// ─── Town ─────────────────────────────────────────────────────────────────────
// S7: positions are clustered onto one shared ground band instead of scattered
// across the whole scene, with Ice Castle (id 7, the priciest/finale building)
// centered, set slightly further back, and rendered larger via .is-finale.
function renderTown() {
  // Layout is a staged composition, not a scatter. Two depth rows on the snow
  // band — a FAR row set higher up and drawn ~20% smaller, and a NEAR row at
  // full size in front of it — with the friends walking along the very front.
  //
  // Everything here is bottom-anchored and `left` is the object's CENTRE (the
  // CSS pairs each width with a matching negative margin-left). The old table
  // anchored by top-left with no centring, so the real footprint of every
  // building started at its `left` and ran a further ~20% right: neighbours
  // ran into each other, the castle sat on top of Seal House and Penguin
  // Village, the school label landed on the castle, and the friends row cut
  // straight through all of it.
  //
  // Slots are interleaved so the two rows fill each other's gaps — the
  // "checkerboard" effect — and no two objects in the SAME row overlap in x.
  const FAR = "far", NEAR = "near";
  const positions = [
    [ 8, 16, NEAR],  // 0 Fish Market
    [ 7, 27, FAR],   // 1 Lighthouse
    [37, 27, FAR],   // 2 Aquarium
    [28, 16, NEAR],  // 3 Seal House
    [22, 27, FAR],   // 4 Penguin Village
    [72, 16, NEAR],  // 5 Harbor
    [94, 27, FAR],   // 6 Arctic Museum
    // Right of centre by enough that the School's roof label clears its
    // left tower — the two used to sit on top of each other at 50%.
    [72, 33, FAR],   // 7 Ice Castle
  ];
  // The School is the one building the player actually opens (times table,
  // rules, drills, "How to count"), so it takes the strongest spot in the
  // composition: dead centre, in the NEAR row, standing in front of the
  // castle. The castle keeps the centre of the FAR row and is raised a little
  // so its towers and crown still clear the schoolhouse roof behind it.
  const SCHOOL_POS = [50, 14];
  const depthClass = d => d === FAR ? " is-far" : "";

  // S6: Living Town — aurora, stars, snowflakes
  const starCount = 18;
  const stars = Array.from({length:starCount}, (_,i) => {
    const dur  = 1.5 + Math.random()*3;
    const del  = Math.random()*4;
    return `<div class="town-star" style="left:${Math.random()*100}%;top:${Math.random()*40}%;width:${2+Math.random()*3}px;height:${2+Math.random()*3}px;animation-duration:${dur}s;animation-delay:${del}s"></div>`;
  }).join("");

  const flakeEmojis = ["❄","❅","❆","✦"];
  const flakes = Array.from({length:8}, (_,i) => {
    const dur = 4+Math.random()*5;
    const del = Math.random()*6;
    return `<div class="town-flake" style="left:${Math.random()*90}%;animation-duration:${dur}s;animation-delay:${del}s">${flakeEmojis[i%4]}</div>`;
  }).join("");

  const auroraHtml = `<div class="town-aurora"><div class="town-aurora-band"></div><div class="town-aurora-band"></div><div class="town-aurora-band"></div>${stars}${flakes}</div>`;
  const groundHtml = `<div class="town-ground-back"></div><div class="town-ground-snow"></div>`;

  const livelyExtras = `
    ${auroraHtml}
    ${groundHtml}
    <span class="town-fish" style="left:-50px;top:50%;animation-delay:0s;animation-duration:17s">${townFishSvg(0)}</span>
    <span class="town-fish" style="left:-130px;top:62%;animation-delay:4s;animation-duration:21s">${townFishSvg(1)}</span>
    <span class="town-fish" style="left:-90px;top:44%;animation-delay:9s;animation-duration:19s">${townFishSvg(2)}</span>
    <span class="town-splash" style="left:76%;bottom:24%"></span>
    <span class="town-critter" style="left:42%;bottom:22%">${animalSvg(1)}</span>
    <span class="town-critter" style="left:68%;bottom:21%;animation-delay:1s">${animalSvg(8)}</span>
  `;
  $("townScene").innerHTML = livelyExtras +
    buildings.map((b,i) => {
      if (!state.buildings.includes(b.id)) return "";
      const [left,bottom,depth] = positions[i];
      const finale = b.id === 7 ? " is-finale" : "";
      return `<button class="town-building${finale}${depthClass(depth)}" style="left:${left}%;bottom:${bottom}%" data-building="${b.id}" aria-label="${buildingName(b)}">${buildingSvg(b.id)}</button>`;
    }).join("") +
    `<button class="town-building town-school" style="left:${SCHOOL_POS[0]}%;bottom:${SCHOOL_POS[1]}%" data-school="1" aria-label="${currentLang==="ru"?"Морская школа — таблица и правила":"Sea School — times table and rules"}"><span class="town-school-label">${currentLang==="ru"?"🎓 Школа":"🎓 School"}</span>${schoolBuildingSvg()}</button>` +
    townGhostHtml(positions) +
    decorations.map(d => {
      if (!state.decorations.includes(d.id)) return "";
      return `<div class="town-decor" style="left:${d.left}%;${d.anchor}:${d.pos}%" data-decor="${d.id}" aria-hidden="true">${decorationSvg(d.id)}</div>`;
    }).join("") +
    state.animals.slice(0,9).map((id,i) => {
      const a       = animals.find(x => x.id === id);
      const feeds   = (state.animalFeeds && state.animalFeeds[id]) || 0;
      const canFeed = state.fish >= FEED_COST;
      const badge   = feeds > 0 ? `❤️${feeds}` : "🐟";
      const label   = currentLang === "ru"
        ? `Покормить: ${a ? charName(a.name) : "друг"} — ${FEED_COST} рыбки`
        : `Feed ${a ? a.name : "friend"} — ${FEED_COST} fish`;
      // Friends walk the front of the scene in two staggered depths. The old
      // 8%-per-friend step was narrower than a friend is wide, so nine of them
      // piled into a single overlapping clump across the middle of the town.
      // 11% apart, so same-row neighbours (22% apart) never touch and the two
      // rows sit 8.5% of the scene height from each other.
      const left   = 6 + i * 11;
      const bottom = i % 2 === 0 ? 3 : 11.5;
      return `<button class="town-friend${canFeed?"":" feed-disabled"}" style="left:${left}%;bottom:${bottom}%;animation-delay:${i*.25}s" data-feed="${id}" ${canFeed?"":"disabled"} aria-label="${label}">${animalSvg(id)}<span class="town-friend-badge">${badge}</span></button>`;
    }).join("");
  const scene = $("townScene");
  if (scene && !scene.dataset.bound) {
    scene.dataset.bound = "1";
    scene.addEventListener("click", e => {
      const feedBtn = e.target.closest("[data-feed]");
      if (feedBtn) {
        if (!feedBtn.disabled) feedAnimal(Number(feedBtn.dataset.feed));
        return;
      }
      const schoolBtn = e.target.closest("[data-school]");
      if (schoolBtn) { playSound("tap"); openSchool(); return; }
      const btn = e.target.closest("[data-building]");
      if (!btn) return;
      const building = buildings[Number(btn.dataset.building)];
      const bName = currentLang === "ru" ? (buildingNamesRu[building.id] || building.name) : building.name;
      toast(currentLang === "ru" ? `Сегодня в «${bName}» гость!` : `${bName} has a visitor today!`);
      speak("town");
    });
  }
  const ru = currentLang === "ru";
  $("townGrid").innerHTML = buildings.map(b => {
    const built = state.buildings.includes(b.id);
    const starsNeeded = Math.max(0, b.cost - state.stars);
    const bName = ru ? (buildingNamesRu[b.id] || b.name) : b.name;
    const desc = built
      ? t("buildingOpen")
      : starsNeeded > 0
        // QA S-03: singular/plural on both sides ("1 звёзд"/"1 stars" before).
        ? (ru ? `Нужно ещё ${starsNeeded} ${ruPluralStars(starsNeeded)} и прогресс в миссиях.`
              : `Need ${starsNeeded} more ${starsNeeded === 1 ? "star" : "stars"} and mission progress.`)
        : t("buildingLocked");
    return `<article class="item-card ${built?"":"locked"}">${buildingSvg(b.id)}<h3>${bName}</h3>
      <p>${desc}</p></article>`;
  }).join("");
  // P9: Town Decorations grid — coins-based, same buy-row pattern as the shop
  $("decorGrid").innerHTML = decorations.map(d => {
    const owned = state.decorations.includes(d.id);
    return `<article class="item-card">${decorationSvg(d.id)}<h3>${decorName(d.id)}</h3>
      <p>${owned ? t("decorOwned") : t("decorAvailable")}</p>
      <div class="buy-row"><b>${d.cost} ${t("coins")}</b>
        <button data-decor-buy="${d.id}" ${owned||state.coins<d.cost?"disabled":""} aria-label="${owned?t("owned"):(t("buy")+" "+decorName(d.id)+" — "+d.cost)}">${owned?t("owned"):t("buy")}</button>
      </div></article>`;
  }).join("");
  const decorGrid = $("decorGrid");
  if (decorGrid && !decorGrid.dataset.bound) {
    decorGrid.dataset.bound = "1";
    decorGrid.addEventListener("click", e => {
      const btn = e.target.closest("[data-decor-buy]");
      if (btn && !btn.disabled) buyDecoration(Number(btn.dataset.decorBuy));
    });
  }
  const lcBtn = $("luckyCatchEntryBtn");
  if (lcBtn) {
    lcBtn.disabled = !canAffordLuckyCatch();
    lcBtn.textContent = currentLang === "ru"
      ? `🎣 Рыбалка (${LUCKY_CATCH_COST} 🐟)`
      : `🎣 Go Fishing (${LUCKY_CATCH_COST} 🐟)`;
  }
}

// ─── SVG helpers ──────────────────────────────────────────────────────────────
// Sea School building — a dedicated, NEVER-gated Town landmark (unlike the
// star-unlocked cosmetic buildings). Warm roof + book + bell so it reads as
// "school/learning" to adults at a glance. Same 120×110 viewBox convention.
function schoolBuildingSvg() {
  return `<svg viewBox="0 0 120 110" aria-hidden="true">
    <ellipse cx="60" cy="103" rx="48" ry="6" fill="rgba(0,80,120,.10)"/>
    <rect x="22" y="56" width="76" height="44" rx="6" fill="#fff3da" stroke="#f2d9a8" stroke-width="1.5"/>
    <path d="M16 58 L60 32 L104 58 Z" fill="#ff9d6e"/>
    <rect x="16" y="54" width="88" height="8" rx="3" fill="#f5854f"/>
    <path d="M60 40 Q54 37 47 39 L47 49 Q54 47 60 50 Q66 47 73 49 L73 39 Q66 37 60 40 Z" fill="#fff"/>
    <path d="M60 40 L60 50" stroke="#f5854f" stroke-width="1.3"/>
    <rect x="53" y="20" width="14" height="14" rx="2" fill="#ffd45a"/>
    <path d="M51 22 L60 12 L69 22 Z" fill="#f5b800"/>
    <circle cx="60" cy="27" r="3.2" fill="#8a5a00"/>
    <rect x="59" y="6" width="2" height="8" fill="#8a6030"/>
    <path d="M61 6 L69 9 L61 12 Z" fill="#ff7b7b"/>
    <rect x="30" y="66" width="14" height="14" rx="2" fill="#8fdaf0"/>
    <path d="M37 66 L37 80 M30 73 L44 73" stroke="#fff" stroke-width="1.2"/>
    <rect x="76" y="66" width="14" height="14" rx="2" fill="#8fdaf0"/>
    <path d="M83 66 L83 80 M76 73 L90 73" stroke="#fff" stroke-width="1.2"/>
    <rect x="52" y="74" width="16" height="26" rx="3" fill="#7bc8e8"/>
    <circle cx="64" cy="88" r="1.4" fill="#fff"/>
  </svg>`;
}

function buildingSvg(i) {
  const svgs = [
    // 0: Fish Market — stall with awning, fish hanging
    `<rect x="10" y="50" width="100" height="48" rx="6" fill="#f4f8e8"/>
     <path d="M6 50 Q60 38 114 50" fill="#4fd6a8" stroke="#38b890" stroke-width="1.5"/>
     <rect x="6" y="47" width="108" height="8" rx="3" fill="#38b890"/>
     <rect x="30" y="62" width="12" height="10" rx="3" fill="#8fdaf0"/>
     <rect x="54" y="62" width="12" height="10" rx="3" fill="#8fdaf0"/>
     <rect x="78" y="62" width="12" height="10" rx="3" fill="#8fdaf0"/>
     <path d="M25 48 Q27 40 30 42 Q33 40 35 48" fill="#ffb847"/>
     <path d="M50 48 Q52 39 55 41 Q58 39 60 48" fill="#ff9060"/>
     <path d="M75 48 Q77 40 80 42 Q83 40 85 48" fill="#ffb847"/>`,
    // 1: Lighthouse — tall tower, light beam
    `<rect x="44" y="28" width="32" height="72" rx="6" fill="#f0f8ff"/>
     <path d="M40 28 Q60 14 80 28Z" fill="#ff7b7b"/>
     <rect x="36" y="24" width="48" height="8" rx="4" fill="#ff7b7b"/>
     <ellipse cx="60" cy="32" rx="14" ry="10" fill="#ffd45a" opacity="0.9"/>
     <circle cx="60" cy="32" r="7" fill="#fff7a0"/>
     <rect x="52" y="72" width="16" height="24" rx="3" fill="#8fdaf0"/>
     <path d="M36 96 Q60 102 84 96" fill="none" stroke="#c8d8e8" stroke-width="2"/>
     <path d="M60 32 Q90 20 104 12" fill="none" stroke="#ffd45a" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>`,
    // 2: Aquarium — glass dome, fish inside
    `<rect x="14" y="52" width="92" height="48" rx="8" fill="#c8f0ff" opacity="0.9"/>
     <rect x="14" y="52" width="92" height="48" rx="8" fill="none" stroke="#8fdaf0" stroke-width="2"/>
     <path d="M14 70 Q60 62 106 70 Q106 100 60 100 Q14 100 14 70Z" fill="#a0e4f8" opacity="0.4"/>
     <path d="M30 74 Q40 68 50 74" fill="#27c7de" stroke="none"/>
     <path d="M50 74 Q60 70 70 74" fill="#ffd45a" stroke="none"/>
     <path d="M70 74 Q80 68 90 74" fill="#ff9060" stroke="none"/>
     <ellipse cx="40" cy="80" rx="8" ry="5" fill="#27c7de" opacity="0.7"/>
     <ellipse cx="70" cy="84" rx="10" ry="6" fill="#4fd6a8" opacity="0.7"/>
     <path d="M8 52 Q60 32 112 52" fill="#8fdaf0" stroke="#4fbfe8" stroke-width="1.5"/>`,
    // 3: Seal House — round cosy igloo shape
    `<path d="M14 96 Q14 50 60 36 Q106 50 106 96Z" fill="#e8f4f8"/>
     <path d="M24 96 Q24 56 60 44 Q96 56 96 96Z" fill="#f4f8fc"/>
     <path d="M44 96 Q44 68 60 62 Q76 68 76 96Z" fill="#8fdaf0"/>
     <path d="M10 72 Q14 56 18 64 Q14 72 18 80 Q14 88 10 72Z" fill="#d0e8f4"/>
     <path d="M110 72 Q106 56 102 64 Q106 72 102 80 Q106 88 110 72Z" fill="#d0e8f4"/>
     <ellipse cx="60" cy="38" rx="18" ry="8" fill="#b8ddf0"/>
     <circle cx="60" cy="52" r="8" fill="#ffd45a" opacity="0.8"/>`,
    // 4: Penguin Village — cluster of small buildings
    `<rect x="10" y="60" width="30" height="38" rx="5" fill="#e8eeff"/>
     <path d="M6 62 l19-18 19 18z" fill="#856de8"/>
     <rect x="45" y="52" width="30" height="46" rx="5" fill="#f0eeff"/>
     <path d="M41 54 l19-20 19 20z" fill="#7858d8"/>
     <rect x="80" y="66" width="30" height="32" rx="5" fill="#e8eeff"/>
     <path d="M76 68 l19-16 19 16z" fill="#6848c8"/>
     <rect x="22" y="74" width="10" height="12" rx="2" fill="#b8c8ff"/>
     <rect x="55" y="68" width="10" height="14" rx="2" fill="#b8c8ff"/>
     <rect x="90" y="78" width="10" height="10" rx="2" fill="#b8c8ff"/>`,
    // 5: Harbor — dock with boat
    `<rect x="8" y="62" width="104" height="36" rx="4" fill="#a0d8f0"/>
     <path d="M8 75 Q60 68 112 75 L112 98 Q60 98 8 98Z" fill="#60b8e0"/>
     <rect x="28" y="38" width="44" height="32" rx="4" fill="#f8f0dc"/>
     <path d="M24 40 l28-24 28 24z" fill="#ffb847"/>
     <rect x="46" y="28" width="6" height="34" rx="3" fill="#c8a060"/>
     <rect x="36" y="72" width="48" height="8" rx="3" fill="#8a6030"/>
     <path d="M10 78 Q30 74 50 76" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.5"/>`,
    // 6: Arctic Museum — grand columns
    `<rect x="16" y="48" width="88" height="50" rx="4" fill="#f0f4f8"/>
     <rect x="10" y="90" width="100" height="8" rx="3" fill="#d8e4f0"/>
     <path d="M10 48 l50-32 50 32z" fill="#90d8ff"/>
     <rect x="10" y="44" width="100" height="8" rx="2" fill="#70c8ef"/>
     <rect x="24" y="48" width="10" height="42" rx="3" fill="#e0ecf8"/>
     <rect x="42" y="48" width="10" height="42" rx="3" fill="#e0ecf8"/>
     <rect x="68" y="48" width="10" height="42" rx="3" fill="#e0ecf8"/>
     <rect x="86" y="48" width="10" height="42" rx="3" fill="#e0ecf8"/>
     <rect x="48" y="64" width="24" height="34" rx="2" fill="#8fdaf0"/>`,
    // 7: Ice Castle — towers, flags
    `<rect x="24" y="44" width="52" height="56" rx="4" fill="#dff0f8"/>
     <rect x="10" y="54" width="20" height="46" rx="4" fill="#e8f4fc"/>
     <rect x="90" y="54" width="20" height="46" rx="4" fill="#e8f4fc"/>
     <path d="M10 56 L10 44 L14 48 L18 44 L22 48 L26 44 L30 56Z" fill="#b4ecff"/>
     <path d="M90 56 L90 44 L94 48 L98 44 L102 48 L106 44 L110 56Z" fill="#b4ecff"/>
     <path d="M24 46 L24 34 L28 38 L32 34 L36 38 L40 34 L44 38 L48 34 L52 38 L56 34 L60 38 L64 34 L68 38 L72 34 L76 46Z" fill="#c8eeff"/>
     <rect x="44" y="68" width="22" height="32" rx="3" fill="#8fdaf0"/>
     <circle cx="55" cy="58" r="10" fill="#dff8ff" stroke="#8fdaf0" stroke-width="1.5"/>
     <circle cx="55" cy="58" r="5" fill="#b4ecff"/>
     <path d="M44 38 L44 28 L52 34Z" fill="#ff7b7b"/>
     <path d="M72 42 L72 32 L80 38Z" fill="#ffd45a"/>`
  ];
  return `<svg viewBox="0 0 120 110" aria-hidden="true">${svgs[i]||svgs[0]}<ellipse cx="60" cy="102" rx="52" ry="6" fill="rgba(0,80,120,.10)"/></svg>`;
}

// P9: Town Decorations — small cosmetic props, second coin sink alongside
// the costume shop. Same viewBox/shadow convention as buildingSvg above.
function decorationSvg(i) {
  const svgs = [
    // 0: Snowman — three stacked balls, twig arms, top hat
    `<ellipse cx="60" cy="86" rx="22" ry="18" fill="#fff" stroke="#cfe0ea" stroke-width="2"/>
     <ellipse cx="60" cy="56" rx="16" ry="14" fill="#fff" stroke="#cfe0ea" stroke-width="2"/>
     <ellipse cx="60" cy="32" rx="11" ry="10" fill="#fff" stroke="#cfe0ea" stroke-width="2"/>
     <circle cx="56" cy="29" r="1.6" fill="#1a1a2e"/><circle cx="64" cy="29" r="1.6" fill="#1a1a2e"/>
     <path d="M58 34 L62 34 L60 37Z" fill="#ffb840"/>
     <rect x="50" y="18" width="20" height="6" rx="1" fill="#274263"/><rect x="48" y="12" width="24" height="8" rx="1" fill="#274263"/>
     <line x1="44" y1="56" x2="28" y2="48" stroke="#7a5a3a" stroke-width="2" stroke-linecap="round"/>
     <line x1="76" y1="56" x2="92" y2="48" stroke="#7a5a3a" stroke-width="2" stroke-linecap="round"/>
     <circle cx="60" cy="56" r="2" fill="#274263"/><circle cx="60" cy="48" r="2" fill="#274263"/><circle cx="60" cy="64" r="2" fill="#274263"/>`,
    // 1: Ice Lantern — glowing lantern on a short post
    `<rect x="54" y="70" width="12" height="28" rx="2" fill="#a8c8d8"/>
     <path d="M44 40 Q44 28 60 26 Q76 28 76 40 L76 64 L44 64Z" fill="#bdeaff" opacity="0.85"/>
     <rect x="44" y="58" width="32" height="8" rx="2" fill="#8fdaf0"/>
     <ellipse cx="60" cy="46" rx="10" ry="12" fill="#fff7a0" opacity="0.9"/>
     <path d="M56 26 L60 18 L64 26Z" fill="#8fdaf0"/>`,
    // 2: Park Bench
    `<rect x="20" y="64" width="80" height="8" rx="2" fill="#b07a4a"/>
     <rect x="20" y="76" width="80" height="8" rx="2" fill="#9a6a3e"/>
     <rect x="26" y="40" width="8" height="26" rx="2" fill="#b07a4a"/>
     <rect x="46" y="40" width="8" height="26" rx="2" fill="#b07a4a"/>
     <rect x="66" y="40" width="8" height="26" rx="2" fill="#b07a4a"/>
     <rect x="86" y="40" width="8" height="26" rx="2" fill="#b07a4a"/>
     <rect x="22" y="84" width="8" height="16" rx="2" fill="#7a5230"/>
     <rect x="90" y="84" width="8" height="16" rx="2" fill="#7a5230"/>`,
    // 3: Ice Sculpture — little seal carved in ice
    `<path d="M40 96 Q34 60 60 50 Q86 60 80 96Z" fill="#cdf0fb" opacity="0.9" stroke="#8fdaf0" stroke-width="2"/>
     <circle cx="52" cy="60" r="4" fill="#fff" opacity="0.7"/>
     <circle cx="68" cy="66" r="3" fill="#fff" opacity="0.6"/>
     <ellipse cx="60" cy="44" rx="14" ry="12" fill="#dff8ff" stroke="#8fdaf0" stroke-width="2"/>
     <circle cx="55" cy="42" r="2" fill="#274263"/><circle cx="65" cy="42" r="2" fill="#274263"/>`,
    // 4: Garland Flags — bunting strung between two poles
    `<line x1="14" y1="40" x2="106" y2="40" stroke="#8fdaf0" stroke-width="2"/>
     <rect x="10" y="40" width="4" height="50" fill="#8fdaf0"/>
     <rect x="106" y="40" width="4" height="50" fill="#8fdaf0"/>
     <path d="M24 40 l10 16 10-16Z" fill="#ff7b7b"/>
     <path d="M50 40 l10 16 10-16Z" fill="#ffd45a"/>
     <path d="M76 40 l10 16 10-16Z" fill="#4fd6a8"/>`
  ];
  return `<svg viewBox="0 0 120 110" aria-hidden="true">${svgs[i]||svgs[0]}</svg>`;
}

function buyDecoration(id) {
  const d = decorations[id];
  if (!d || state.decorations.includes(id) || state.coins < d.cost) return;
  state.coins -= d.cost;
  state.decorations.push(id);
  playSound("coin");
  react("excited");
  toast(`${decorName(id)} ${t("decorPlaced")}`);
  checkAchievements();
  save();
  renderTown();
  renderHeader();
}

// ─── Surprise events ──────────────────────────────────────────────────────────
function randomSurprise() {
  setTimeout(() => {
    const roll = Math.random();
    if      (roll < .18) { state.doubleRewardsUntil = Date.now()+120000; toast(t("surpriseDoubleRewards")); react("surprised"); }
    else if (roll < .34) { state.coins+=18; state.rareTreasures++; toast(t("surpriseChest")); confetti(); }
    else if (roll < .50) { state.fish+=8; toast(t("surpriseFish")); }
    else if (roll < .62) { state.mysteryVisits++; toast(t("surpriseVisitor")); speak("town"); }
    else if (roll < .72) { state.stars+=2; toast(t("surpriseWhale")); }
    if (roll < .72) { save(); renderAll(); }
    randomSurprise();
  }, 100000+Math.random()*140000); // was 24-50s; ~5x less frequent (100-240s / ~1.5-4min)
}
