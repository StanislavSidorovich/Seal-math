// The friends album and feeding.

const FEED_COST = 2;
// P14: milestone flavor text shown when a feed count hits a nice round
// number — purely celebratory, nothing is ever required and nothing ever
// decays. Feeding (or never feeding) a friend has zero downside either way.
const FEED_MILESTONES = {
  5:  { en:"loves the snacks!",                 ru:"обожает рыбные перекусы!" },
  10: { en:"is your best friend now!",          ru:"теперь твой лучший друг!" },
  25: { en:"can't imagine the Arctic without you!", ru:"не представляет Арктику без тебя!" },
};

function renderAlbum() {
  $("albumGrid").innerHTML = animals.map(a => {
    const rescued = state.animals.includes(a.id);
    const feeds   = (state.animalFeeds && state.animalFeeds[a.id]) || 0;
    const feedRow = rescued ? `<div class="feed-row">
        <button class="feed-btn" data-feed="${a.id}" ${state.fish<FEED_COST?"disabled":""} aria-label="${currentLang==="ru"?`Покормить: ${charName(a.name)} — ${FEED_COST} рыбки`:`Feed ${a.name} — ${FEED_COST} fish`}"><span class="feed-fish" aria-hidden="true">🐟</span> ${currentLang==="ru"?"Покормить":"Feed"} (${FEED_COST})</button>
        ${feeds>0 ? `<span class="feed-count">${currentLang==="ru"?ruGender(a.name,"Покормлен","Покормлена"):"Fed"} ${feeds}×</span>` : ""}
      </div>` : "";
    const speciesLabel = currentLang === "ru" ? (animalSpeciesRu[a.id] || a.species) : a.species;
    const factLabel    = currentLang === "ru" ? (animalFactRu[a.id] || a.fact) : a.fact;
    const home = worlds.find(w => w.bonusAnimal === a.id);   // a second friend: say where
    return `<article class="item-card ${rescued?"":"locked"}">${animalSvg(a.id)}<h3>${rescued?charName(a.name):t("hiddenFriend")}</h3>
      <p>${rescued?`${speciesLabel}: ${factLabel}`:t(home ? `findOnWorld${home.id}` : "completeStory")}</p>
      ${feedRow}</article>`;
  }).join("");
  const albumGrid = $("albumGrid");
  if (albumGrid && !albumGrid.dataset.bound) {
    albumGrid.dataset.bound = "1";
    albumGrid.addEventListener("click", e => {
      const btn = e.target.closest("[data-feed]");
      if (!btn || btn.disabled) return;
      feedAnimal(Number(btn.dataset.feed));
    });
  }
}

function feedAnimal(id) {
  if (state.fish < FEED_COST) return;
  const a = animals.find(x => x.id === id);
  if (!a) return;
  state.fish -= FEED_COST;
  state.animalFeeds = state.animalFeeds || {};
  state.animalFeeds[id] = (state.animalFeeds[id] || 0) + 1;
  const count     = state.animalFeeds[id];
  const milestone = FEED_MILESTONES[count];
  playSound("fish");
  react("excited");
  toast(milestone
    ? `${charName(a.name)} ${currentLang === "ru" ? milestone.ru : milestone.en}`
    : (currentLang === "ru" ? `${charName(a.name)} ${ruGender(a.name, "рад", "рада")} рыбке! 🐟` : `${a.name} enjoyed the fish! 🐟`));
  checkAchievements();
  save();
  renderAlbum();
  renderTown();
  renderHeader();
}
