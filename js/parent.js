// The Parent tab: its lock, the dashboard, the reset buttons.
// Export and import of a save are in saves.js.

function showParentGate() {
  const a = 6 + Math.floor(Math.random()*4);  // 6-9
  const b = 7 + Math.floor(Math.random()*5);  // 7-11
  parentGateAnswer = a * b;
  const q = $("parentGateQuestion");
  if (q) q.textContent = currentLang === "ru"
    ? `Чтобы продолжить, решите: ${a} × ${b} = ?`
    : `To continue, solve: ${a} × ${b} = ?`;
  const input = $("parentGateInput");
  if (input) input.value = "";
  const err = $("parentGateError");
  if (err) err.hidden = true;
  const modal = $("parentGateModal");
  if (modal) modal.hidden = false;
  setTimeout(() => $("parentGateInput")?.focus(), 60);
}

function closeParentGate() {
  const modal = $("parentGateModal");
  if (modal) modal.hidden = true;
}

function submitParentGate() {
  const input = $("parentGateInput");
  const val = Number(input ? input.value : NaN);
  if (val === parentGateAnswer) {
    parentGateVerified = true;
    closeParentGate();
    switchView("parent");
  } else {
    const err = $("parentGateError");
    if (err) err.hidden = false;
    react("sad");
  }
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
// ─── Dashboard ────────────────────────────────────────────────────────────────
function renderDashboard() {
  const prof        = getActiveProfile();
  const accuracy    = state.solved ? Math.round((state.correct/state.solved)*100) : 0;
  // Strong/weak are only meaningful for topics the child has actually met.
  // Every topic is pre-seeded at {correct:0, wrong:0}, and weakness() scores an
  // untouched topic (1/3) as worse than a perfectly answered one (1/13) — so
  // ranking the raw list and taking the bottom three reported topics that had
  // never come up, and kept reporting three "weak" topics at 100% accuracy.
  // Attempted topics only, and a topic has to genuinely be below par to be
  // named. WEAK_MIN_ATTEMPTS stops one unlucky miss on a fresh topic from
  // labelling it a weakness.
  const WEAK_MIN_ATTEMPTS = 4;
  const WEAK_MAX_ACCURACY = 0.7;
  const STRONG_MIN_ACCURACY = 0.8;
  const attempted = Object.entries(state.topics)
    .map(([key, v]) => ({ key, total: v.correct + v.wrong, acc: (v.correct + v.wrong) ? v.correct/(v.correct+v.wrong) : 0 }))
    .filter(x => x.total > 0);
  const strongList = attempted
    .filter(x => x.acc >= STRONG_MIN_ACCURACY)
    .sort((a,b) => b.acc - a.acc || b.total - a.total)
    .slice(0,3);
  const weakList = attempted
    .filter(x => x.total >= WEAK_MIN_ATTEMPTS && x.acc < WEAK_MAX_ACCURACY)
    .sort((a,b) => a.acc - b.acc || b.total - a.total)
    .slice(0,3);
  const strong = strongList.map(x => topicLabel(x.key)).join(", ")
    || (attempted.length ? t("keepPracticing") : t("playToDiscover"));
  const weak = weakList.map(x => topicLabel(x.key)).join(", ")
    || (attempted.length ? t("noWeakTopics") : t("playToDiscover"));
  const minutes     = Math.round((state.timePlayed+(_pageActive ? (Date.now()-state.startedAt)/1000 : 0))/60);
  // state.missions also holds the brief_* flags of the island briefings.
  const missionTotal= worlds.reduce((n, w) => n + completedMissions(w.id), 0);
  const langDisplay = currentLang === "learn" ? "📖 EN·RU" : currentLang === "ru" ? "🇷🇺 Русский" : "🇬🇧 English";

  // S6: Accuracy ring
  const circ     = Math.PI * 2 * 34;
  const filled   = circ * (accuracy / 100);
  const ringColor= accuracy >= 80 ? "#4fd6a8" : accuracy >= 55 ? "#ffd45a" : "#ff7b7b";
  const accuracyRingHtml = `
    <div class="parent-chart-area">
      <p class="parent-chart-title">${t("accuracy")}</p>
      <div class="accuracy-ring-wrap">
        <div class="accuracy-ring">
          <svg viewBox="0 0 88 88">
            <circle cx="44" cy="44" r="34" fill="none" stroke="#e0f0f8" stroke-width="9"/>
            <circle cx="44" cy="44" r="34" fill="none" stroke="${ringColor}" stroke-width="9"
              stroke-dasharray="${filled.toFixed(1)} ${(circ-filled).toFixed(1)}"
              stroke-linecap="round"/>
          </svg>
          <div class="accuracy-ring-text">
            <span class="accuracy-ring-pct">${accuracy}%</span>
            <span class="accuracy-ring-lbl">${t("accShort")}</span>
          </div>
        </div>
        <div class="accuracy-stats-list">
          <div class="accuracy-stat-item">${t("solvedProblems")} <span>${state.solved}</span></div>
          <div class="accuracy-stat-item">${t("correctLabel")} <span>${state.correct}</span></div>
          <div class="accuracy-stat-item">${t("wrongLabel")} <span>${state.wrong}</span></div>
          <div class="accuracy-stat-item">${t("timePlayed")} <span>${minutes} ${t("minutesShort")}</span></div>
        </div>
      </div>
    </div>`;

  // S6: Topic performance bars
  const playedTopics = Object.entries(state.topics)
    .map(([key, v]) => ({ key, total: v.correct + v.wrong, acc: v.correct + v.wrong > 0 ? Math.round(v.correct/(v.correct+v.wrong)*100) : null }))
    .filter(x => x.total > 0)
    .sort((a,b) => b.total - a.total)
    .slice(0, 8)                                  // the eight most practised,
    .sort((a,b) => b.acc - a.acc || b.total - a.total);   // best first
  const topicBarsHtml = playedTopics.length > 0 ? `
    <div class="parent-chart-area">
      <p class="parent-chart-title">${t("topicPerformance")}</p>
      <div class="topic-bar-chart">
        ${playedTopics.map(({ key, acc }) => {
          const cls = acc === null ? "mid" : acc >= 80 ? "strong" : acc >= 55 ? "mid" : "weak";
          const pct = acc ?? 0;
          return `<div class="topic-bar-row">
            <span class="topic-bar-label">${topicLabel(key)}</span>
            <div class="topic-bar-track"><div class="topic-bar-fill ${cls}" style="width:${pct}%"></div></div>
            <span class="topic-bar-pct">${acc !== null ? acc+"%" : "—"}</span>
          </div>`;
        }).join("")}
      </div>
    </div>` : `<div class="parent-chart-area dash-empty">
      <p class="parent-chart-title">${t("topicPerformance")}</p><p>${t("playToDiscover")}</p></div>`;

  // S6: Island progress timeline
  const worldBars   = worlds.map(w => {
    const done = completedMissions(w.id);
    const pct  = done / 5 * 100;
    const wName= t(`world${w.id}`) || w.name;
    const size = done ? `height:${Math.max(4,pct*0.54)}px` : "height:0;min-height:0";
    return `<div class="timeline-bar" style="${size}" data-label="${wName}: ${done}/5"></div>`;
  }).join("");
  const worldLabels = worlds.map(w => `<span class="timeline-label">${w.id+1}</span>`).join("");
  const timelineHtml = `
    <div class="parent-chart-area">
      <p class="parent-chart-title">${t("islandProgressTitle")}</p>
      <div class="progress-timeline">${worldBars}</div>
      <div class="timeline-labels">${worldLabels}</div>
    </div>`;

  // Stat overview cards
  const buyable = shop.filter(s => !s.earnedOnly);   // the prize cape is not for sale
  const statCards = [
    [t("playerLabel") || "Player",         prof ? `${escapeHtml(prof.emoji)} ${escapeHtml(prof.name)}` : "—"],
    [t("languageLabel") || "Language",     langDisplay],
    [t("currentLevel"),                    state.level],
    [t("missionProgress"),                 `${missionTotal}/40`],
    [t("townProgress"),                    `${state.buildings.length}/8`],
    [t("friendRescue"),                    `${state.animals.length}/${animals.length}`],
    [t("collection"),                      `${buyable.filter(s=>state.shop.includes(s.id)).length}/${buyable.length}`],
    [t("strongTopics"),                    strong],
    [t("weakTopics"),                      weak],
  ].map(s => `<article class="stat-card"><h3>${s[0]}</h3><p>${s[1]}</p></article>`).join("");
  // Which mini-games the child likes: most opened first. Counted on this device only.
  const favourites = MINI_GAMES
    .map(g => ({ name: t(g.name), opened: state.miniOpens[g.id] || 0, played: state.miniPlays[g.id] || 0 }))
    .filter(g => g.opened || g.played)
    .sort((a, b) => b.opened - a.opened || b.played - a.played)
    .map(g => `<li><b>${g.name}</b> ${g.opened} / ${g.played}</li>`).join("");
  const favouritesCard = `<article class="stat-card fav-games"><h3>${t("favGames")}${favourites ? ` <small>${t("favGamesNote")}</small>` : ""}</h3>
    ${favourites ? `<ol>${favourites}</ol>` : `<p>${t("favGamesNone")}</p>`}</article>`;

  $("dashboard").innerHTML = `
    <div class="dash-main">
    ${accuracyRingHtml}
    ${topicBarsHtml}
    ${timelineHtml}
    </div>
    <div class="dash-side">
    <p class="parent-section-title">${t("overview")}</p>
    <div class="stat-grid">${statCards}${favouritesCard}</div>
    </div>
  `;
}

function resetStatistics() {
  if (!confirm(t("confirmResetStats"))) return;
  Object.keys(state.topics).forEach(t => state.topics[t] = { correct:0, wrong:0, time:0, fast:0 });
  state.solved = 0; state.correct = 0; state.wrong = 0;
  state.miniOpens = {}; state.miniPlays = {};
  state.timePlayed = 0; state.startedAt = Date.now();
  save(); renderAll();
  toast(t("statsReset"));
}

// A mission or mini-game left open would pay into the save just emptied.
function closeRunningGame() {
  leaveMissionScreen();
  _missionNews = [];
  closeMiniGame();
}

function newAdventure() {
  if (!confirm(t("confirmNewAdventure"))) return;
  closeRunningGame();
  const keep = { shop:state.shop, equipped:state.equipped, achievements:state.achievements, specialCosmetics:state.specialCosmetics, muted:state.muted, music:state.music, voice:state.voice, volume:state.volume };
  // The same three lists have a part this version does not know (setAside in
  // saves.js): it belongs to the wardrobe and stays with it.
  const keptKeys = Object.keys(keep), was = state.setAside || {}, aside = {};
  ["shop","equipped","achievements"].forEach(k => { if (was[k]) aside[k] = was[k]; });
  const fields = Object.entries(was.fields || {}).filter(([k]) => keptKeys.includes(k));
  if (fields.length) aside.fields = Object.fromEntries(fields);
  if (Object.keys(aside).length) keep.setAside = aside;
  keep.saveVersion = Math.max(state.saveVersion || 0, SAVE_VERSION);
  state = { ...defaultState(), ...keep, startedAt:Date.now(), dailySpecial:dailySpecialName(), onboarded:true };
  selectedWorld = 0;
  save(); renderMap(); renderAll();
  toast(t("adventureStarted"));
}

function resetEverything() {
  if (!confirm(t("confirmResetAll"))) return;
  closeRunningGame();
  state = defaultState();
  state.dailySpecial = dailySpecialName();
  selectedWorld = 0;
  save(true);
  renderMap(); renderAll();
  toast(t("everythingReset"));
}
