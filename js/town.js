// The town: the scene, its buildings, decorations and friends, surprise events.

function nextBuilding() { return buildings.find(b => !state.buildings.includes(b.id)); }
function buildingName(b) { return currentLang === "ru" ? (buildingNamesRu[b.id] || b.name) : b.name; }

// What a building is for: the card a child gets by tapping it.
const buildingAbout = {
  en: ["Fresh fish straight from the sea. Everyone comes here for dinner.",
       "Shines at night, so that boats can find their way home.",
       "Fish and corals live behind the glass. Come and say hello!",
       "A warm house in the shape of a seal. Seals rest here after a swim.",
       "Penguins live side by side here, so nobody gets cold.",
       "Boats come in here to rest and to be loaded.",
       "Old shells, bones and other things found in the ice are kept here.",
       "The biggest house in town, built of pure ice."],
  ru: ["Свежая рыба прямо из моря. Сюда все приходят за ужином.",
       "Светит ночью, чтобы лодки нашли дорогу домой.",
       "За стеклом живут рыбки и кораллы. Загляни в гости!",
       "Тёплый дом в форме тюленя. Здесь тюлени отдыхают после купания.",
       "Пингвины живут тут бок о бок, чтобы никто не мёрз.",
       "Сюда приходят лодки: отдохнуть и взять груз.",
       "Здесь хранят старые ракушки, кости и другие находки изо льда.",
       "Самый большой дом города, весь из чистого льда."],
};

// ─── Where everything stands ──────────────────────────────────────────────────
// [centre, ground line, width] in the units of TOWN_STAGES: first the wide
// stage (800×485), then the phone one (400×580). Every thing has a place of its
// own in both, so nothing covers anything whatever the child has built, bought
// or rescued. Numbers go by id. After moving one, run
// `node scripts/fit-check.mjs --only=town,townfull`: it reports overlaps.
const TOWN_SPOTS = {
  building: [
    [[ 84, 338, 138], [ 68, 486, 110]],  // 0 Fish Market, on the shore
    [[735, 222, 116], [337, 164, 104]],  // 1 Lighthouse, over the harbour
    [[572, 206, 130], [333, 280, 112]],  // 2 Aquarium
    [[240, 326, 128], [197, 472, 108]],  // 3 Seal House
    [[ 84, 206, 136], [ 66, 164, 112]],  // 4 Penguin Village
    [[717, 368, 156], [331, 493, 122]],  // 5 Harbor, in the water
    [[238, 200, 128], [ 67, 280, 112]],  // 6 Arctic Museum
    [[405, 186, 164], [201, 158, 140]],  // 7 Ice Castle
  ],
  school:  [[412, 336, 138], [200, 284, 116]],
  fishing: [[ 76, 450, 108], [ 46, 556,  84]],
  decor: [
    [[168, 392,  50], [ 40, 332,  50]],  // 0 Snowman
    [[326, 326,  46], [360, 332,  50]],  // 1 Ice Lantern
    [[562, 326,  62], [ 40, 381,  54]],  // 2 Park Bench, under the garland
    [[613, 382,  50], [360, 380,  50]],  // 3 Ice Sculpture
    [[562, 326, 104], [200, 381,  54]],  // 4 Garland Flags
  ],
  friend: [
    [[222, 392,  56], [104, 332,  50]],
    [[279, 392,  56], [168, 332,  50]],
    [[336, 392,  56], [232, 332,  50]],
    [[393, 392,  58], [296, 332,  52]],
    [[450, 392,  58], [ 94, 381,  50]],
    [[330, 460,  68], [200, 548,  56]],  // 5 Bluebell the whale swims
    [[450, 460,  68], [268, 550,  56]],  // 6 Nova the narwhal swims
    [[507, 392,  56], [143, 381,  50]],
    [[562, 390,  56], [258, 381,  50]],
    [[216, 458,  58], [132, 548,  50]],  // 9 Octo swims
  ],
};
const TOWN_SWIMMERS = [5, 6, 9];

// Percent of the stage, so the place and the size change together at any width.
function townPlace([wide, phone]) {
  const vars = ([x, ground, w], [W, H], n) => {
    const p = v => +v.toFixed(2);
    return `--x${n}:${p(x / W * 100)}%;--y${n}:${p((H - ground - w * 6 / 120) / H * 100)}%;--w${n}:${p(w / W * 100)}%;`;
  };
  return vars(wide, TOWN_STAGES.wide, "w") + vars(phone, TOWN_STAGES.phone, "p");
}

function starsToGo(b) { return Math.max(0, b.cost - state.stars); }

// The sign on the outline of the next building. It hangs inside the outline, so
// it can cover nothing; the name is in the list and on the card.
function townSignHtml(b) {
  const need = starsToGo(b);
  return `<span class="town-sign">${need ? (currentLang === "ru" ? `ещё ${need} ⭐` : `${need} ⭐ to go`) : t("townReady")}</span>`;
}

function townFishSvg(variant = 0) {
  const [body, belly] = [["#ff9a3c", "#ffd9a0"], ["#ffd45a", "#fff3c4"], ["#ff7f8a", "#ffd0d4"]][variant];
  return `<svg viewBox="0 0 52 30" aria-hidden="true"><g stroke="#17324f" stroke-width="2.6" stroke-linejoin="round"><path d="M14 15L2 4Q7 15 2 26Z" fill="${body}"/><path d="M11 15C18 1 40 1 49 15C40 29 18 29 11 15Z" fill="${body}"/><path d="M17 20C25 27 36 26 44 19C35 21 26 22 17 20Z" fill="${belly}" stroke="none"/><circle cx="40" cy="12" r="2.6" fill="#17324f" stroke="none"/></g></svg>`;
}

// ─── Town ─────────────────────────────────────────────────────────────────────
let _townPicked = null;   // the building whose card is open
let _townNewDecor = null; // just bought: it pops up once

function renderTown() {
  // Redrawn whenever the tab opens; behind another tab it would only cost time.
  if (!$("town").classList.contains("active")) return;
  const ru = currentLang === "ru", next = nextBuilding();
  const flakes = Array.from({ length:7 }, (_, i) =>
    `<i class="town-flake" style="left:${6 + i * 14}%;animation-duration:${11 + i * 5 % 7}s;animation-delay:${-i * 2.3}s"></i>`).join("");
  // Fish keep to the water: they swim in lanes under the friends, one leaps.
  const fish = [[96.4, 34, -4, 33, 0], [97, 47, -30, 71, 1], [94, 41, -17, 88, 2]].map(([y, sec, del, rest, v], i) =>
    `<span class="town-swim${i === 1 ? " is-back" : ""}" style="--y:${100 - y}%;--rest:${rest}%;animation-duration:${sec}s;animation-delay:${del}s"><i>${townFishSvg(v)}</i></span>`).join("")
    + `<span class="town-leap" style="${townPlace([[600, 452, 36], [330, 556, 32]])}"><i>${townFishSvg(0)}</i></span>`;

  $("townScene").innerHTML = `<div class="town-stage">
    ${freshIds(townBack("wide"))}${freshIds(townBack("phone"))}${fish}` +
    buildings.map(b => {
      const built = state.buildings.includes(b.id), isNext = b === next;
      return `<button class="town-thing town-building${built ? "" : " is-plan"}${isNext ? " is-next" : ""}${_townPicked === b.id ? " is-picked" : ""}" style="${townPlace(TOWN_SPOTS.building[b.id])}" data-building="${b.id}" aria-label="${buildingName(b)}. ${buildingStatus(b)}">${buildingSvg(b.id)}${built ? "" : isNext ? townSignHtml(b) : `<span class="town-sign">${b.cost} ⭐</span>`}</button>`;
    }).join("") +
    `<button class="town-thing town-school" style="${townPlace(TOWN_SPOTS.school)}" data-school="1" aria-label="${ru ? "Морская школа: таблица и правила" : "Sea School: times table and rules"}"><span class="town-tag">${t("townSchoolTag")}</span>${schoolBuildingSvg()}</button>
    <button class="town-thing town-fishing" style="${townPlace(TOWN_SPOTS.fishing)}" data-fishing="1" aria-label="${t("goFishing")}">${freshIds(townArt(FISHING_ART))}<span class="town-tag">${t("townFishingTag")}</span></button>` +
    decorations.map(d => state.decorations.includes(d.id)
      ? `<div class="town-thing town-decor${_townNewDecor === d.id ? " is-new" : ""}" style="${townPlace(TOWN_SPOTS.decor[d.id])}" data-decor="${d.id}" aria-hidden="true">${decorationSvg(d.id)}</div>` : "").join("") +
    state.animals.filter(id => TOWN_SPOTS.friend[id]).map((id, i) => {
      const a       = animals.find(x => x.id === id);
      const feeds   = (state.animalFeeds && state.animalFeeds[id]) || 0;
      const canFeed = state.fish >= FEED_COST;
      const swims   = TOWN_SWIMMERS.includes(id);
      const label   = ru ? `Покормить: ${charName(a.name)} — ${FEED_COST} рыбки` : `Feed ${a.name} — ${FEED_COST} fish`;
      return `<button class="town-thing town-friend${swims ? " is-swimming" : ""}${canFeed ? "" : " feed-disabled"}" style="${townPlace(TOWN_SPOTS.friend[id])}" data-feed="${id}" ${canFeed ? "" : "disabled"} aria-label="${label}"><i style="animation-delay:${-i * .7}s">${animalSvg(id)}</i>${swims ? `<svg class="town-foam" viewBox="0 0 120 34" aria-hidden="true"><path d="M2 12Q14 2 28 10T56 10T84 10T118 11Q112 30 60 30Q8 30 2 12Z" fill="#178bab"/><path d="M2 12Q14 2 28 10T56 10T84 10T118 11" fill="none" stroke="#e4fbff" stroke-width="5" stroke-linecap="round"/></svg>` : ""}<span class="town-friend-badge">${feeds > 0 ? `❤️${feeds}` : "🐟"}</span></button>`;
    }).join("") + `<div class="town-snow" aria-hidden="true">${flakes}</div></div>`;
  _townNewDecor = null;

  $("townGrid").innerHTML = buildings.map(b => {
    const built = state.buildings.includes(b.id);
    return `<button class="town-row${built ? " is-done" : ""}${b === next ? " is-next" : ""}${_townPicked === b.id ? " is-picked" : ""}" data-building="${b.id}">${buildingSvg(b.id)}
      <span class="town-row-text"><b>${buildingName(b)}</b><span>${buildingStatus(b)}</span></span></button>`;
  }).join("");
  // Decorations are bought with coins, the same price + button as the shop.
  $("decorGrid").innerHTML = decorations.map(d => {
    const owned = state.decorations.includes(d.id);
    return `<article class="town-row${owned ? " is-done" : ""}">${decorationSvg(d.id)}
      <span class="town-row-text"><b>${decorName(d.id)}</b><span>${owned ? t("decorOwned") : coinsLabel(d.cost)}</span></span>
      <button class="town-buy" data-decor-buy="${d.id}" ${owned || state.coins < d.cost ? "disabled" : ""} aria-label="${owned ? t("owned") : `${t("buy")} ${decorName(d.id)} — ${d.cost}`}">${owned ? "✓" : t("buy")}</button></article>`;
  }).join("");
  $("townTabBuildings").textContent = `${t("townTabBuildings")} ${state.buildings.length}/${buildings.length}`;
  $("townTabDecor").textContent = `${t("townTabDecor")} ${state.decorations.length}/${decorations.length}`;

  const lcBtn = $("luckyCatchEntryBtn");
  if (lcBtn) {
    lcBtn.disabled = !canAffordLuckyCatch();
    lcBtn.textContent = `${t("townFishingTag")} (${LUCKY_CATCH_COST} 🐟)`;
  }
  renderTownCard();
  bindTown();
}

// One line: built, how many stars are left, or the price of a later one. They
// are built strictly in this order (completeMission).
function buildingStatus(b) {
  if (state.buildings.includes(b.id)) return t("townBuilt");
  if (b !== nextBuilding()) return `${t("townCosts")} ${b.cost} ⭐`;
  const need = starsToGo(b);
  if (!need) return t("townNext");
  return currentLang === "ru" ? `Нужно ещё ${need} ${ruPluralStars(need)}` : `Needs ${need} more ${need === 1 ? "star" : "stars"}`;
}

function renderTownCard() {
  const card = $("townCard"), b = buildings[_townPicked];
  card.hidden = !b;
  if (!b) return;
  const built = state.buildings.includes(b.id), next = nextBuilding();
  const text = built ? buildingAbout[currentLang === "ru" ? "ru" : "en"][b.id]
    : b !== next ? `${buildingStatus(b)}. ${t("townFirst")} ${currentLang === "ru" ? `«${buildingName(next)}»` : buildingName(next)}.`
    : starsToGo(b) ? `${buildingStatus(b)}. ${t("townEarn")}` : t("buildingLocked");
  // Near the bottom of the phone stage the card would hide what it is about.
  card.classList.toggle("is-high", TOWN_SPOTS.building[b.id][1][1] > 400);
  card.innerHTML = `${buildingSvg(b.id)}<div><b>${buildingName(b)}</b><p>${text}</p></div><button class="town-card-close" data-card-close aria-label="${t("closeBtn")}">✕</button>`;
  card.classList.toggle("is-plan", !built);
}

function pickBuilding(id) {
  _townPicked = id;
  document.querySelectorAll("#town [data-building]").forEach(el => el.classList.toggle("is-picked", Number(el.dataset.building) === id));
  renderTownCard();
}

function showTownTab(name) {
  $("townGrid").hidden = name !== "buildings";
  $("decorGrid").hidden = name !== "decor";
  for (const [id, n] of [["townTabBuildings", "buildings"], ["townTabDecor", "decor"]]) {
    $(id).classList.toggle("active", n === name);
    $(id).setAttribute("aria-selected", n === name);
  }
}

function bindTown() {
  const view = $("town");
  if (!view || view.dataset.bound) return;
  view.dataset.bound = "1";
  view.addEventListener("click", e => {
    const hit = sel => e.target.closest(sel);
    let el;
    if ((el = hit("[data-feed]")))      { if (!el.disabled) feedAnimal(Number(el.dataset.feed)); return; }
    if ((el = hit("[data-decor-buy]"))) { if (!el.disabled) buyDecoration(Number(el.dataset.decorBuy)); return; }
    if (hit("[data-school]"))  { playSound("tap"); openSchool(); return; }
    if (hit("[data-fishing]")) { openLuckyCatchEntry(); return; }
    if ((el = hit(".town-tab"))) { showTownTab(el.id === "townTabDecor" ? "decor" : "buildings"); return; }
    if ((el = hit("[data-building]"))) {
      const id = Number(el.dataset.building), row = el.classList.contains("town-row");
      const again = _townPicked === id && !row;
      pickBuilding(again ? null : id);
      if (again) return;
      if (state.buildings.includes(id)) speak("town");
      if (row) {
        const box = $("townScene").getBoundingClientRect();
        if (box.top < 0 || box.bottom > window.innerHeight) $("townScene").scrollIntoView({ block:"start" });
      }
      return;
    }
    if (hit("[data-card-close]") || hit("#townScene")) pickBuilding(null);
  });
}

function buyDecoration(id) {
  const d = decorations[id];
  if (!d || state.decorations.includes(id) || state.coins < d.cost) return;
  state.coins -= d.cost;
  state.decorations.push(id);
  _townNewDecor = id;
  playSound("coin");
  react("excited");
  toast(`${decorName(id)} ${t("decorPlaced")}`);
  checkAchievements();
  save();
  renderTown();
  renderHeader();
}

// ─── Surprise events ──────────────────────────────────────────────────────────
// Not while the child is playing or nobody is looking: then only wait again.
function surpriseCanCome() {
  return !(trip.active || _onPlayersScreen || document.hidden || !$("miniGame").hidden || !$("luckyCatchModal").hidden);
}

function randomSurprise() {
  setTimeout(() => {
    if (!surpriseCanCome()) return randomSurprise();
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

// ─── Town art ─────────────────────────────────────────────────────────────────
// Sources: art/v3/town/ (same markup, one file per picture). Every picture is
// 120×110 and stands on y = 104. Paints are named here once; a picture gets
// only those it uses, with ids of its own (freshIds).
const TOWN_PAINTS = {
  snow:["#ffffff","#d3e9f7"], ice:["#c4ecfa","#5fa9d3"], wall:["#fff6e2","#f1cf9a"], wood:["#d99a5b","#8a5530"],
  red:["#ff8d82","#dc434b"], coral:["#ffa274","#e25d38"], yellow:["#fff0a3","#ffb93c"], orange:["#ffb65c","#ee7a1a"],
  blue:["#7db9f0","#2f69b8"], navy:["#4d6c9c","#1f3558"], violet:["#ab97f5","#5b44b8"], teal:["#6be0cb","#1a9890"],
  glass:["#d8f8ff","#7fd6ec"], water:["#4cc4d6","#14779c"], stone:["#ffffff","#b6c8de"], crystal:["#e6fbff","#77c9ea"],
};
function townArt(body, extra = "") {
  const used = [...new Set([...body.matchAll(/url\(#v3t-(\w+)\)/g)].map(m => m[1]))];
  const defs = used.map(n => `<linearGradient id="v3t-${n}" x2="0" y2="1"><stop stop-color="${TOWN_PAINTS[n][0]}"/><stop offset="1" stop-color="${TOWN_PAINTS[n][1]}"/></linearGradient>`).join("");
  return `<svg viewBox="0 0 120 110" aria-hidden="true"${extra}><defs>${defs}</defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}
const townShadow = (rx = 52) => `<ellipse class="town-shade" cx="60" cy="104" rx="${rx}" ry="5" fill="#2c5f8c" opacity=".28" stroke="none"/>`;
const townFishArt = (x, y, s, paint, flip = 1) => `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})" stroke-width="${(2.4 / s).toFixed(1)}"><path d="M-11 0L-23-9Q-19 0-23 9Z" fill="${paint}"/><path d="M-14 0C-8-13 12-13 20 0C12 13-8 13-14 0Z" fill="${paint}"/><circle cx="10" cy="-3" r="2.6" fill="#17324f" stroke="none"/></g>`;

const BUILDING_ART = [
  // 0 Fish Market: striped awning, fish on ice, a big fish on the roof
  `${townShadow(54)}<path d="M20 100V106M46 100V106M74 100V106M100 100V106" stroke-width="6"/>
  <path d="M6 92H114V101H6Z" fill="url(#v3t-wood)"/>
  <path d="M16 44H104V92H16Z" fill="url(#v3t-wood)"/><path d="M23 50H97V74H23Z" fill="#ffe39a"/>
  <path d="M12 74H108V92H12Z" fill="url(#v3t-teal)"/><path d="M12 74Q18 66 27 70Q36 63 46 69Q58 62 70 69Q82 63 92 70Q102 66 108 74Z" fill="url(#v3t-snow)"/>
  ${townFishArt(33, 69, .62, "#ff9a3c")}${townFishArt(61, 68, .62, "#ff7b7b")}${townFishArt(88, 69, .62, "#ff9a3c")}
  <path d="M16 36H104L114 54C114 62 99.500 62 99.500 54C99.500 62 86 62 86 54C86 62 73 62 73 54C73 62 60 62 60 54C60 62 47 62 47 54C47 62 34 62 34 54C34 62 20.500 62 20.500 54C20.500 62 6 62 6 54Z" fill="#fff"/>
  <path d="M16 36H28.500L20.500 54C20.500 61 6 61 6 54ZM41 36H53.500L47 54C47 61 34 61 34 54ZM66 36H79L86 54C86 61 73 61 73 54ZM91.500 36H104L114 54C114 61 99.500 61 99.500 54Z" fill="url(#v3t-red)" stroke-width="2"/>
  <path d="M60 36V28" stroke-width="5"/>${townFishArt(62, 17, 1.15, "url(#v3t-orange)")}`,
  // 1 Lighthouse: red and white tower with its light
  `<g class="town-beam" stroke="none" fill="#ffe27a" opacity=".6"><path d="M50 19L4 6V38L50 27Z"/><path d="M70 19L116 6V38L70 27Z"/></g>${townShadow(46)}
  <path d="M16 104L24 90L42 82H82L98 90L106 104Z" fill="url(#v3t-ice)"/><path d="M24 90L42 82H82L98 90L84 95L66 91L44 96Z" fill="#fff" stroke="none"/><path d="M16 104L24 90L42 82H82L98 90L106 104Z" fill="none"/>
  <path d="M42 90L48 34H72L78 90Z" fill="url(#v3t-snow)"/>
  <path d="M46.900 44H73.100L74.500 57H45.500ZM44.100 70H75.900L77.300 83H42.700Z" fill="url(#v3t-red)"/>
  <path d="M54 91V80C54 72 66 72 66 80V91Z" fill="url(#v3t-navy)"/>
  <path d="M41 31H79V38H41Z" fill="url(#v3t-navy)"/><path d="M49 15H71V31H49Z" fill="url(#v3t-yellow)"/><path d="M60 15V31" stroke-width="2"/>
  <path d="M44 16L60 3L76 16Z" fill="url(#v3t-red)"/>`,
  // 2 Aquarium: a glass dome full of sea
  `${townShadow()}<path d="M12 80C12 38 34 18 60 18C86 18 108 38 108 80Z" fill="url(#v3t-glass)"/>
  <path d="M15 52Q26 45 37 52T60 52T83 52T105 52Q108 62 108 80H12Q12 62 15 52Z" fill="url(#v3t-water)" stroke="none"/>
  <path d="M15 52Q26 45 37 52T60 52T83 52T105 52" fill="none" stroke="#fff" stroke-width="2.500"/>
  <path d="M24 80Q18 72 25 66Q31 60 26 55M33 80Q29 74 34 69" fill="none" stroke="#5fe0a0" stroke-width="4"/>
  <path d="M94 80V68M94 74L101 67M94 75L87 69" fill="none" stroke="#ff8fa3" stroke-width="4.500"/>
  ${townFishArt(57, 68, .8, "#ff9a3c")}${townFishArt(80, 57, .5, "#ffd45a", -1)}
  <g fill="#fff" stroke="none"><circle cx="78" cy="42" r="2.400"/><circle cx="84" cy="34" r="1.800"/><circle cx="80" cy="73" r="1.800"/></g>
  <path d="M27 42Q36 28 50 25" fill="none" stroke="#fff" stroke-width="4"/>
  <path d="M12 80C12 38 34 18 60 18C86 18 108 38 108 80Z" fill="none"/>
  <path d="M7 80H113V102H7Z" fill="url(#v3t-blue)"/><path d="M7 87H113" stroke="#bfe2ff" stroke-width="2"/>
  <path d="M50 102V93C50 84 70 84 70 93V102Z" fill="url(#v3t-yellow)"/>
  <path d="M60 18V10" /><path d="M60 11C54 10 48 7 46 1C53 1 58 3 60 7C62 3 67 1 74 1C72 7 66 10 60 11Z" fill="url(#v3t-blue)"/>`,
  // 3 Seal House: an igloo that is a seal
  `${townShadow(56)}<path d="M20 84C6 82-1 94 4 102C12 107 24 104 28 98ZM100 84C114 82 121 94 116 102C108 107 96 104 92 98Z" fill="url(#v3t-snow)"/>
  <path d="M12 102C6 48 32 16 60 16C88 16 114 48 108 102Z" fill="url(#v3t-snow)"/>
  <path d="M15 76H30M90 76H105M18 62H27M93 62H102M30 76V90M90 76V90M26 90H36M84 90H94" fill="none" stroke="#8dbfdf" stroke-width="2.600"/>
  <path d="M40 102V88C40 66 80 66 80 88V102Z" fill="url(#v3t-ice)"/><path d="M48 102V90C48 75 72 75 72 90V102Z" fill="url(#v3t-yellow)"/>
  <g stroke="none"><ellipse cx="41" cy="42" rx="6.500" ry="7.500" fill="#17324f"/><circle cx="43.500" cy="39" r="2.400" fill="#fff"/><ellipse cx="79" cy="42" rx="6.500" ry="7.500" fill="#17324f"/><circle cx="81.500" cy="39" r="2.400" fill="#fff"/>
  <ellipse cx="30" cy="54" rx="6" ry="3.500" fill="#ffaebb"/><ellipse cx="90" cy="54" rx="6" ry="3.500" fill="#ffaebb"/></g>
  <path d="M60 51V55M48 57Q54 64 60 56Q66 64 72 57" fill="none" stroke-width="2.600"/><path d="M53 47Q60 42 67 47Q65 53 60 53Q55 53 53 47Z" fill="#17324f" stroke-width="2"/>
  <path d="M42 54L28 50M42 58L30 60M78 54L92 50M78 58L90 60" fill="none" stroke-width="1.800"/>`,
  // 4 Penguin Village: three huts apart, one up on a snow hill, a penguin with a chick
  `${townShadow(56)}<path d="M10 103C30 98 30 57 50 56H72C90 57 92 98 112 103Z" fill="url(#v3t-stone)" stroke="none"/><path d="M27 85C33 70 36 57 50 56H72C84 57 88 72 93 84" fill="none" stroke="#8fb2d0" stroke-width="2"/>
  <path d="M70 26V12H77V32Z" fill="url(#v3t-stone)" stroke-width="2.600"/><path d="M46 35H76V58H46Z" fill="url(#v3t-wall)"/>
  <path d="M41 37L61 8L81 37Z" fill="url(#v3t-red)"/><path d="M61 8L71 21.5Q67.6 20.4 66 24.7Q61 18.8 56 24.7Q54.4 20.4 51 21.5Z" fill="#fff" stroke="none"/><path d="M41 37L61 8L81 37Z" fill="none"/>
  <path d="M7 75H35V102H7Z" fill="url(#v3t-wall)"/>
  <path d="M2 77L21 48L40 77Z" fill="url(#v3t-teal)"/><path d="M21 48L30.5 61.5Q27.3 60.4 25.8 64.7Q21 58.8 16.2 64.7Q14.7 60.4 11.5 61.5Z" fill="#fff" stroke="none"/><path d="M2 77L21 48L40 77Z" fill="none"/>
  <path d="M89 79H113V102H89Z" fill="url(#v3t-wall)"/>
  <path d="M84 81L101 55L118 81Z" fill="url(#v3t-yellow)"/><path d="M101 55L109.5 67Q106.6 66 105.2 69.9Q101 64.6 96.8 69.9Q95.4 66 92.5 67Z" fill="#fff" stroke="none"/><path d="M84 81L101 55L118 81Z" fill="none"/>
  <path d="M55 58V48A6 6 0 0 1 67 48V58ZM14 102V90A7 7 0 0 1 28 90V102ZM95 102V91A6 6 0 0 1 107 91V102Z" fill="url(#v3t-yellow)" stroke-width="2.600"/>
  <g transform="translate(12 30.500) scale(.7)"><path d="M52 104H56M64 104H68" stroke="#ff9a3c" stroke-width="5"/>
  <path d="M60 58C71 58 75 67 75 78V90C75 99 69 103 60 103C51 103 45 99 45 90V78C45 67 49 58 60 58Z" fill="url(#v3t-navy)"/>
  <path d="M60 70C66 63 72 69 69 77C73 86 70 99 60 99C50 99 47 86 51 77C48 69 54 63 60 70Z" fill="#fff" stroke="none"/>
  <circle cx="55" cy="73" r="2.400" fill="#17324f" stroke="none"/><circle cx="65" cy="73" r="2.400" fill="#17324f" stroke="none"/><path d="M55.500 77H64.500L60 83Z" fill="url(#v3t-orange)" stroke-width="2"/></g>
  <path d="M70 103H72M76 103H78" stroke="#ff9a3c" stroke-width="3"/><path d="M74 82C80 82 82 87 82 92C82 99 79 102 74 102C69 102 66 99 66 92C66 87 68 82 74 82Z" fill="url(#v3t-stone)" stroke-width="2.400"/>
  <circle cx="71.500" cy="89" r="1.400" fill="#17324f" stroke="none"/><circle cx="76.500" cy="89" r="1.400" fill="#17324f" stroke="none"/><path d="M72 91.500H76L74 94.500Z" fill="url(#v3t-orange)" stroke-width="1.200"/>`,
  // 5 Harbor: a hut on a pier and a sailing boat
  `<path d="M4 95Q14 86 28 91T58 91T88 91T116 95Q112 108 60 108Q8 108 4 95Z" fill="url(#v3t-water)" stroke="none"/>
  <path d="M10 76V98M30 76V98M50 76V98" stroke-width="7"/><path d="M10 78V96M30 78V96M50 78V96" stroke="#a8693c" stroke-width="3"/>
  <path d="M2 70H58V79H2Z" fill="url(#v3t-wood)"/>
  <path d="M8 38H46V70H8Z" fill="url(#v3t-wall)"/><path d="M1 40L27 14L53 40Z" fill="url(#v3t-blue)"/><path d="M27 14L39 26Q34 25 32 30Q27 25 22 30Q19 25 15 26Z" fill="#fff" stroke="none"/><path d="M1 40L27 14L53 40Z" fill="none"/>
  <path d="M27 47V63M21 51H33M17 57Q19 65 27 65Q35 65 37 57" fill="none" stroke-width="3.600"/><circle cx="27" cy="45" r="3" fill="#fff" stroke-width="2.600"/>
  <path d="M84 84V6" stroke-width="5"/><path d="M89 12Q112 40 114 70H89Z" fill="url(#v3t-snow)"/><path d="M95 41H108Q111 49 112 57H95Z" fill="#ff7b7b" stroke="none"/><path d="M89 12Q112 40 114 70H89Z" fill="none"/>
  <path d="M79 24V70H60Q62 44 79 24Z" fill="url(#v3t-yellow)"/><path d="M84 7L98 2V12L84 13Z" fill="url(#v3t-red)" stroke-width="2.400"/>
  <path d="M54 78H118Q115 96 104 99H68Q57 96 54 78Z" fill="url(#v3t-red)"/><path d="M57 85H116" stroke="#fff" stroke-width="3.500"/><path d="M54 78H118Q115 96 104 99H68Q57 96 54 78Z" fill="none"/>
  <path d="M3 100Q14 95 25 100T48 100T71 100T94 100T117 99" fill="none" stroke="#e4fbff" stroke-width="3"/>`,
  // 6 Arctic Museum: columns, blue roof, a mammoth at the door
  `${townShadow(56)}<path d="M14 46H106V92H14Z" fill="url(#v3t-blue)"/><path d="M49 92V68C49 56 71 56 71 68V92Z" fill="url(#v3t-yellow)"/><path d="M60 60V92" stroke-width="2"/>
  <g fill="url(#v3t-stone)"><path d="M16 48H28V92H16ZM35 48H46V92H35ZM74 48H85V92H74ZM92 48H104V92H92Z"/></g>
  <path d="M20.500 54V86M39 54V86M78 54V86M96.500 54V86" stroke="#a9bdd6" stroke-width="2.400"/>
  <path d="M8 38H112V49H8Z" fill="url(#v3t-stone)"/><path d="M5 38L60 8L115 38Z" fill="url(#v3t-blue)"/>
  <path d="M5 38L60 8L115 38L102 36L60 15L18 36Z" fill="#fff" stroke-width="2"/>
  <path d="M60 17V33M53 21L67 29M67 21L53 29" stroke="#fff" stroke-width="2.800"/>
  <path d="M10 92H110V97H10Z" fill="url(#v3t-stone)"/><path d="M4 97H116V104H4Z" fill="url(#v3t-stone)"/>
  <path d="M82 68Q90 70 88 80" fill="none" stroke-width="4"/>
  <path d="M43 98V82C38 82 34 79 33 73C31 62 37 54 45 54C50 54 53 56 55 59C66 55 82 60 83 74V98H72V88H57V98Z" fill="url(#v3t-wood)"/>
  <path d="M36 74C31 80 33 90 27 91" fill="none" stroke-width="8"/><path d="M36 74C31 80 33 90 27 91" fill="none" stroke="#a8693c" stroke-width="3.500"/>
  <path d="M42 78C40 88 32 95 20 88C29 89 34 84 35 76Z" fill="#fff" stroke-width="2.200"/>
  <path d="M50 60C57 61 58 71 52 75C47 72 47 65 50 60Z" fill="url(#v3t-wood)" stroke-width="2.200"/><circle cx="41.500" cy="67" r="2.400" fill="#17324f" stroke="none"/>`,
  // 7 Ice Castle: crystal towers, the biggest of all
  `${townShadow(57)}<path d="M8 104L4 90L11 80L20 92L22 104ZM98 104L100 92L109 78L116 90L112 104Z" fill="url(#v3t-crystal)"/>
  <path d="M33 104V54H39V60H46V54H53V60H60H67V54H74V60H81V54H87V104Z" fill="url(#v3t-crystal)"/>
  <path d="M45 62V38H75V62Z" fill="url(#v3t-crystal)"/>
  <path d="M14 104V50H36V104ZM84 104V50H106V104Z" fill="url(#v3t-crystal)"/>
  <path d="M8 51L25 16L42 51ZM78 51L95 16L112 51ZM38 40L60 1L82 40Z" fill="url(#v3t-blue)"/>
  <path d="M25 16L25 49L12 49ZM95 16V49H82ZM60 1V38H42Z" fill="#c8f1ff" stroke="none" opacity=".85"/>
  <path d="M8 51L25 16L42 51ZM78 51L95 16L112 51ZM38 40L60 1L82 40Z" fill="none"/>
  <path d="M25 62V71M95 62V71M60 45V54" stroke-width="9"/><path d="M25 62V71M95 62V71M60 45V54" stroke="#ffd45a" stroke-width="4.500"/>
  <path d="M46 104V86C46 66 74 66 74 86V104Z" fill="url(#v3t-violet)"/><path d="M53 104V88C53 76 67 76 67 88V104Z" fill="url(#v3t-yellow)" stroke-width="2.400"/>
  <path d="M19 82L30 76M19 92L30 86M90 84L101 78M90 94L101 88M38 70L44 66M77 72L83 68" fill="none" stroke="#fff" stroke-width="2.600"/>`,
];

// The Sea School is never locked. Warm roof, bell, a board with sums.
const SCHOOL_ART = `${townShadow(54)}<path d="M15 54H105V102H15Z" fill="url(#v3t-wall)"/>
  <path d="M5 57L22 32H98L115 57Z" fill="url(#v3t-coral)"/><path d="M22 32H98L103 39Q96 37 92 43Q86 36 80 43Q74 37 68 41H48Q42 37 37 43Q31 36 26 43Q22 37 17 39Z" fill="#fff" stroke="none"/><path d="M5 57L22 32H98L115 57Z" fill="none"/>
  <path d="M46 48V20H74V48Z" fill="url(#v3t-wall)"/><path d="M40 22L60 5L80 22Z" fill="url(#v3t-coral)"/>
  <path d="M53 41C55 38 54 28 60 27C66 28 65 38 67 41Z" fill="url(#v3t-yellow)" stroke-width="2.400"/><circle cx="60" cy="43.500" r="2" fill="#17324f" stroke="none"/>
  <path d="M34 62H86V76H34Z" fill="url(#v3t-navy)"/><path d="M41 69H49M45 65V73M56 69H64M72 66L79 72M79 66L72 72" stroke="#fff" stroke-width="2.800"/>
  <path d="M20 80H40V94H20ZM80 80H100V94H80Z" fill="url(#v3t-yellow)"/><path d="M30 80V94M90 80V94" stroke-width="2.200"/>
  <path d="M48 102V88C48 78 72 78 72 88V102Z" fill="url(#v3t-teal)"/><path d="M60 81V102" stroke-width="2.200"/><path d="M44 102H76V106H44Z" fill="url(#v3t-stone)" stroke-width="2.400"/>`;

const DECOR_ART = [
  // 0 Snowman
  `${townShadow(36)}<path d="M34 60L12 46M18 50L12 56M86 60L108 44M102 48L109 53" fill="none" stroke="#17324f" stroke-width="5"/>
  <circle cx="60" cy="80" r="25" fill="url(#v3t-snow)"/><circle cx="60" cy="42" r="19" fill="url(#v3t-snow)"/>
  <path d="M42 54Q60 66 78 54L80 62Q60 74 40 62Z" fill="url(#v3t-red)"/><path d="M70 64L78 84L68 86L62 67Z" fill="url(#v3t-red)"/>
  <path d="M36 27H84V32H36Z" fill="url(#v3t-navy)"/><path d="M44 27V8H76V27Z" fill="url(#v3t-navy)"/><path d="M44 21H76" stroke="#ff7b7b" stroke-width="5"/>
  <circle cx="53" cy="40" r="3" fill="#17324f" stroke="none"/><circle cx="67" cy="40" r="3" fill="#17324f" stroke="none"/><path d="M59 43L82 48L59 51Z" fill="url(#v3t-orange)" stroke-width="2.200"/>
  <circle cx="54" cy="82" r="2.800" fill="#17324f" stroke="none"/><circle cx="54" cy="93" r="2.800" fill="#17324f" stroke="none"/>`,
  // 1 Ice Lantern
  `<circle class="town-beam" cx="60" cy="40" r="38" fill="#ffe27a" opacity=".45" stroke="none"/>${townShadow(28)}
  <path d="M38 104L44 94H76L82 104Z" fill="url(#v3t-stone)"/><path d="M54 94V66H66V94Z" fill="url(#v3t-wood)"/>
  <path d="M36 28H84L78 64H42Z" fill="url(#v3t-crystal)"/><path d="M60 34C70 44 70 58 60 58C50 58 50 44 60 34Z" fill="url(#v3t-yellow)" stroke="#ef8a24" stroke-width="2.600"/>
  <path d="M42 34L46 54" stroke="#fff" stroke-width="3.500"/><path d="M36 64H84V70H36Z" fill="url(#v3t-blue)"/><path d="M28 29L60 6L92 29Z" fill="url(#v3t-blue)"/><path d="M60 6L77 18Q71 17 68 23Q60 16 52 23Q48 17 43 18Z" fill="#fff" stroke="none"/><path d="M28 29L60 6L92 29Z" fill="none"/>`,
  // 2 Park Bench
  `${townShadow(52)}<path d="M20 40V104M100 40V104" stroke-width="9"/><path d="M20 42V102M100 42V102" stroke="#7a8ea6" stroke-width="4"/>
  <path d="M10 38H110V50H10ZM10 55H110V67H10Z" fill="url(#v3t-wood)"/><path d="M4 76H116V88H4Z" fill="url(#v3t-wood)"/>
  <path d="M10 40Q8 30 22 31Q34 25 46 31Q60 25 74 31Q88 25 98 31Q112 30 110 40Q98 45 88 40Q72 46 60 40Q46 46 34 40Q20 45 10 40Z" fill="url(#v3t-snow)"/>`,
  // 3 Ice Sculpture: a seal carved in ice, a ball on its nose
  `${townShadow(42)}<path d="M20 104L26 90H94L100 104Z" fill="url(#v3t-stone)"/>
  <path d="M94 90C104 82 106 70 114 66C116 76 112 88 102 92Z" fill="url(#v3t-crystal)"/>
  <path d="M30 90C26 74 34 62 40 54C32 48 32 34 42 28C52 22 64 28 66 38C68 56 90 60 98 90Z" fill="url(#v3t-crystal)"/>
  <path d="M46 66C42 74 34 80 30 90H50C54 82 54 74 46 66Z" fill="#fff" opacity=".7" stroke-width="2.400"/>
  <path d="M58 54Q74 64 84 84M44 34Q40 38 41 43" fill="none" stroke="#fff" stroke-width="4"/>
  <circle cx="47" cy="40" r="2.800" fill="#17324f" stroke="none"/><ellipse cx="36" cy="39" rx="3.600" ry="3" fill="#17324f" stroke="none"/><path d="M38 47Q43 50 47 47" fill="none" stroke-width="2.200"/><path d="M50 46L60 44M50 49L60 50" stroke-width="1.600"/>
  <circle cx="26" cy="22" r="13" fill="url(#v3t-crystal)"/><path d="M19 18Q22 13 28 13" fill="none" stroke="#fff" stroke-width="3"/>`,
  // 4 Garland Flags
  `<ellipse class="town-shade" cx="10" cy="104" rx="10" ry="3" fill="#2c5f8c" opacity=".28" stroke="none"/><ellipse class="town-shade" cx="110" cy="104" rx="10" ry="3" fill="#2c5f8c" opacity=".28" stroke="none"/>
  <path d="M10 104V16M110 104V16" stroke-width="9"/><path d="M10 102V18M110 102V18" stroke="#d99a5b" stroke-width="4"/>
  <circle cx="10" cy="11" r="6" fill="url(#v3t-yellow)"/><circle cx="110" cy="11" r="6" fill="url(#v3t-yellow)"/>
  <g stroke-width="2.600"><path d="M17 24L37 31L22 47Z" fill="url(#v3t-red)"/><path d="M38 31L58 34L46 53Z" fill="url(#v3t-yellow)"/><path d="M62 34L82 31L74 53Z" fill="url(#v3t-teal)"/><path d="M83 31L103 24L98 47Z" fill="url(#v3t-violet)"/></g>
  <path d="M10 20Q60 48 110 20" fill="none" stroke-width="3.500"/>`,
];

// The fishing spot: a little pier, a rod, a bucket with a catch.
const FISHING_ART = `<path d="M14 66V100M42 70V100M70 74V100" stroke-width="9"/><path d="M14 68V98M42 72V98M70 76V98" stroke="#a8693c" stroke-width="4"/>
  <path d="M0 60H82V72H0Z" fill="url(#v3t-wood)"/><path d="M20 60V72M41 60V72M62 60V72" stroke-width="2"/>
  <g transform="rotate(90 22 30)">${townFishArt(24, 30, .8, "url(#v3t-orange)")}</g><path d="M10 38H34L31 60H13Z" fill="url(#v3t-blue)"/><path d="M8 38H36" stroke-width="5"/>
  <path d="M52 60L96 10" stroke-width="7"/><path d="M52 60L96 10" stroke="#ffd45a" stroke-width="3"/><circle cx="60" cy="51" r="4" fill="#ff7b7b" stroke-width="2.400"/>
  <path d="M96 10Q106 40 103 78" fill="none" stroke-width="1.800"/>
  <g class="town-float"><path d="M95 86A8 8 0 0 1 111 86Z" fill="url(#v3t-red)" stroke-width="2.600"/><path d="M95 86A8 8 0 0 0 111 86Z" fill="#fff" stroke-width="2.600"/></g>
  <path d="M88 92Q96 88 104 92T118 91M2 98Q14 94 26 98T50 98T78 97" fill="none" stroke="#e4fbff" stroke-width="3"/>`;

function buildingSvg(i)      { return freshIds(townArt(BUILDING_ART[i] || BUILDING_ART[0])); }
function schoolBuildingSvg() { return freshIds(townArt(SCHOOL_ART)); }
function decorationSvg(i)    { return freshIds(townArt(DECOR_ART[i] || DECOR_ART[0])); }

// The place itself. Two drawings: "wide" 800×485 and "phone" 400×580, the same
// units as TOWN_SPOTS. Each is painted past its edges, because the box round it
// may be wider or taller. From far to near: sky, mountains, snow, sea.
const TOWN_STAGES = { wide:[800, 485], phone:[400, 580] };
const TOWN_LAND = {
  wide: { snow:150, sea:372, coast:"C-300 344-180 352-60 352C30 352 90 356 140 376C180 394 260 402 350 402C450 402 540 402 590 390C625 380 640 356 680 346C740 334 860 336 960 338C1060 340 1140 336 1200 334" },
  phone:{ snow:112, sea:470, coast:"C-300 474-150 478-40 480C40 482 90 494 150 494C220 494 250 492 275 484C310 474 360 472 420 472C600 474 900 470 1200 468" },
};
function townBack(shape) {
  const [w, h] = TOWN_STAGES[shape], { snow, sea, coast } = TOWN_LAND[shape];
  const id = `v3tb${shape[0]}`, start = shape === "wide" ? "M-400 344" : "M-400 472";
  const land = (dy, from) => `<path d="${start}${coast}V${from}H-400Z" transform="translate(0 ${dy})"`;
  const peaks = [-330, -150, 30, 210, 390, 570, 750, 930].map((x, i) => { const t = [62, 88, 70, 96, 58, 84, 66, 90][i];
    return `<path d="M${x - 130} ${snow + 14}L${x - 34} ${snow - t + 30}L${x} ${snow - t}L${x + 40} ${snow - t + 34}L${x + 130} ${snow + 14}Z" fill="url(#${id}-m)"/><path d="M${x} ${snow - t}L${x + 40} ${snow - t + 34}L${x + 130} ${snow + 14}H${x + 18}L${x + 6} ${snow - t + 44}Z" fill="#5d7dc0" opacity=".5"/>`; }).join("");
  const stars = [[24, .1], [70, .34], [128, .12], [176, .4], [262, .1], [330, .3], [372, .08], [438, .2], [512, .1], [548, .38], [606, .14], [676, .3], [726, .08], [782, .26]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${Math.round(y * snow)}" r="${1.4 + i % 3 * .5}"/><circle cx="${x + 20}" cy="${-20 - i * 23 % 170}" r="${1.4 + i % 3 * .5}"/>`).join("");
  const floe = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#17324f" stroke-width="${3 / s}"><path d="M-34 0L-20-12L10-16L34-4L24 12H-24Z" fill="url(#${id}-i)"/><path d="M-34 0L-20-12L10-16L34-4L8 2L-14 3Z" fill="#fff" stroke="none"/></g>`;
  // Footprints from the school door to the pier: the town square is in use.
  const [[ax, ay], [bx, by]] = shape === "wide" ? [[392, 352], [176, 372]] : [[196, 296], [96, 476]];
  const prints = Array.from({ length:12 }, (_, i) => { const k = i / 11, side = i % 2 ? 4 : -4;
    return `<ellipse cx="${Math.round(ax + (bx - ax) * k + Math.sin(k * 6) * (shape === "wide" ? 0 : 16) + (shape === "wide" ? 0 : side))}" cy="${Math.round(ay + (by - ay) * k + (shape === "wide" ? Math.sin(k * 3) * 24 + side : 0))}" rx="4.5" ry="3"/>`; }).join("");
  const wave = (x, y) => `M${x} ${y}q11-6 22 0t22 0`;
  const waves = shape === "wide" ? [[-190, 400], [-90, 440], [-300, 460], [160, 420], [270, 472], [560, 424], [650, 470], [770, 428], [860, 392], [980, 450], [1080, 410]] : [[-60, 520], [84, 512], [180, 566], [300, 512], [340, 560], [430, 530]];
  const layer = (name, body) => `<svg class="town-layer town-${name}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
  const grad = (n, colours, box = `x2="0" y2="1"`) => `<linearGradient id="${id}-${n}" ${box}>${colours.map(([at, c, o]) => `<stop offset="${at}" stop-color="${c}"${o === undefined ? "" : ` stop-opacity="${o}"`}/>`).join("")}</linearGradient>`;
  const from = (y1, y2) => `gradientUnits="userSpaceOnUse" x2="0" y1="${y1}" y2="${y2}"`;
  return `<div class="town-back town-back-${shape}">` +
    layer("sky", `<defs>${grad("s", [[0, "#101f52"], [.55, "#34429a"], [.85, "#8a76cf"], [1, "#f0b3cf"]], from(-snow * .6, snow))}</defs>
      <path d="M-400-700H1200V${snow + 20}H-400Z" fill="url(#${id}-s)"/><g fill="#fff">${stars}</g>`) +
    layer("aurora", `<defs>${grad("a", [[0, "#5ff0c4", 0], [.35, "#5ff0c4"], [.7, "#b58cf5"], [1, "#b58cf5", 0]], "")}</defs>
      <g fill="url(#${id}-a)"><path d="M-60 40C80-20 190 60 340 14C480-26 620 34 860-6V30C640 66 500 10 350 54C200 96 90 20-60 76Z" opacity=".5"/><path d="M-200-60C0-110 220-30 420-80C600-120 800-60 1000-90V-56C800-24 610-84 430-42C230 2 0-70-200-24Z" opacity=".35"/></g>`) +
    layer("land", `<defs>${grad("m", [[0, "#e6e9ff"], [1, "#8f9fdc"]])}${grad("g", [[0, "#d3e2f8"], [.25, "#eef6fd"], [1, "#ffffff"]], from(snow, sea + 20))}${grad("w", [[0, "#43c3d4"], [1, "#0f6e96"]], from(sea - 30, h))}${grad("i", [[0, "#a5dcf0"], [1, "#4f9fca"]])}</defs>
      ${peaks}
      <path d="M-400 ${snow}Q-200 ${snow - 12} 0 ${snow}T400 ${snow - 2}T800 ${snow}T1200 ${snow}V${sea + 60}H-400Z" fill="url(#${id}-g)"/>
      <path d="M-400 ${sea - 40}H1200V${h + 500}H-400Z" fill="url(#${id}-w)"/>
      ${land(13, snow + 90)} fill="#dffaff" opacity=".85"/>
      ${land(7, snow + 90)} fill="url(#${id}-i)" stroke="#17324f" stroke-width="3"/>
      ${land(0, snow + 60)} fill="url(#${id}-g)"/>
      <path d="${shape === "wide" ? "M20 214Q160 226 300 214T560 216T790 226M180 346Q300 356 420 348T620 340" : "M16 172Q120 182 220 172T390 174M14 290Q120 298 220 292T388 290M20 388Q120 396 210 390T384 388"}" fill="none" stroke="#b9d3ea" stroke-width="3" stroke-linecap="round"/>
      <g fill="#b9d3ea" stroke="none">${prints}</g>
      ${shape === "wide" ? floe(-120, 418, .8) + floe(900, 424, 1) + floe(-260, 400, .6) : ""}`) +
    layer("ripples", `<path d="${waves.map(p => wave(...p)).join("")}" fill="none" stroke="#c9f5f7" stroke-width="3" stroke-linecap="round" opacity=".75"/>`) + `</div>`;
}
