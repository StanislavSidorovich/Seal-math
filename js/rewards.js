// The win window, achievements, the daily challenge and the streak.

function confetti() {
  for (let i=0; i<44; i++) {
    const p = document.createElement("div");
    p.className = "confetti-particle";
    p.style.left      = `${Math.random()*100}%`;
    p.style.top       = "-30px";
    p.style.background= ["#ffd45a","#4fd6a8","#ff7b7b","#27c7de","#856de8"][i%5];
    p.style.transform = `rotate(${Math.random()*180}deg)`;
    document.body.appendChild(p);
    p.animate(
      [{ transform:p.style.transform, top:"-30px" }, { transform:"rotate(400deg)", top:"100vh" }],
      { duration:1400+Math.random()*800, easing:"cubic-bezier(.2,.7,.3,1)" }
    );
    setTimeout(() => p.remove(), 2400);
  }
}

// ─── Reward window ───────────────────────────────────────────
// The one window after a mission: the rescued friend, what was really paid
// out, the new building, achievements and the way to a new island.
function showReward(animal, building, rare, extra = {}) {
  const earned = extra.earned || trip.earned || { fish:0, coins:0, stars:0 };
  const finale = !!extra.finale;
  const friend = animal ? charName(animal.name) : "";
  $("rewardTitle").textContent = finale ? t("guardianTitle")
    : animal ? `${friend} ${t(ruGender(animal.name, "rescued", "rescuedShe"))}` : (rare ? t("rareTreasure") : t("missionComplete"));

  let html = "";
  if (finale) {
    const cape = shop.find(s => s.className === "guardiancape");
    html += `<div class="rescue-card">${cape ? costumeSvg(cape.id) : ""}<p class="rescue-fact">${t("guardianBody")}</p></div>`;
  }
  if (animal) {
    const isRu = currentLang === "ru";
    const species = isRu ? (animalSpeciesRu[animal.id] || animal.species) : animal.species;
    const fact    = isRu ? (animalFactRu[animal.id] || animal.fact) : animal.fact;
    html += `<div class="rescue-card">${animalSvgLarge(animal.id, species)}
      <strong>${isRu ? `${friend} — ${species}` : `${friend} the ${species}`}</strong>
      ${rescueQuote(animal)}
      <p class="rescue-fact">${fact}</p>
      <p class="rescue-town">${t("joinedTown")}</p></div>`;
  }
  html += `<p class="reward-bits">${rewardBits(earned).join(" · ")}</p>`;
  if (building) {
    html += `<div class="reward-building">${buildingSvg(building.id)}<p>${t("builtLabel")}: ${buildingName(building)} (−${building.cost} ⭐)</p></div>`;
  }
  const lines = [...(extra.notes || []), ...(extra.news || [])];
  if (lines.length) html += `<ul class="reward-news">${lines.map(l => `<li>${l}</li>`).join("")}</ul>`;
  $("rewardText").innerHTML = html;

  const next = $("rewardNext");
  const hasNext = extra.newIsland !== null && extra.newIsland !== undefined;
  next.hidden = !hasNext;
  next.innerHTML = hasNext
    ? `<p>${t("newIsland")}: <b>${t(`world${extra.newIsland}`)}</b>!</p><button class="primary" id="goIslandBtn">${t("sailThere")} ⛵</button>`
    : "";
  if (hasNext) {
    const go = next.querySelector("#goIslandBtn");
    if (go) go.addEventListener("click", () => {
      $("rewardModal").hidden = true;
      switchView("adventure");
      chooseIsland(extra.newIsland);
      window.scrollTo(0, 0);
    });
  }
  $("rewardClose").className = hasNext ? "secondary" : "primary";
  $("rewardClose").textContent = t("keepExploring");
  $("rewardText").scrollTop = 0;
  $("rewardModal").hidden = false;
}

function rewardBits(e) {
  return currentLang === "ru"
    ? [`+${ruN(e.fish, "fish")} 🐟`, `+${ruN(e.coins, "coin")} 🪙`, `+${ruN(e.stars, "star")} ⭐`]
    : [`+${e.fish} fish 🐟`, `+${e.coins} coin${e.coins === 1 ? "" : "s"} 🪙`, `+${e.stars} star${e.stars === 1 ? "" : "s"} ⭐`];
}

function renderAchievements() {
  const unlocked = new Set(state.achievements);
  $("achievementProgress").textContent = currentLang === "ru"
    ? `${unlocked.size} из ${achievementNames.length} открыто`
    : `${unlocked.size} of ${achievementNames.length} unlocked`;
  $("achievementGrid").innerHTML = achievementNames.map((name,i) =>
    `<article class="item-card achievement ${unlocked.has(i)?"unlocked":"locked"}">
      <span class="achievement-badge">${ACHIEVEMENT_ICONS[i] || "⭐"}</span>
      <h3>${achievementName(i)}</h3><p>${unlocked.has(i)?t("achUnlocked"):t("achLocked")}</p>
    </article>`
  ).join("");
}

// ─── P9: Daily Challenge with narrative ──────────────────────────────────────
function renderDaily() {
  if (state.daily.date !== todayKey()) {
    state.daily     = { date:todayKey(), solved:0, claimed:false };
    state.dailySpecial = dailySpecialName();
  }
  if (!state.dailySpecial) state.dailySpecial = dailySpecialName();

  // P9: pick a narrative based on day of week
  const dayIdx = new Date().getDay() % dailyNarratives.length;
  const narrativeText = currentLang === "ru" ? dailyNarrativesRu[dayIdx] : dailyNarratives[dayIdx].text;
  const remaining = Math.max(0, 5 - state.daily.solved);

  $("dailyText").textContent = state.daily.claimed
    ? t("dailyClaimed")
    : narrativeText + (currentLang === "ru" ? ` (осталось ${remaining})` : ` (${remaining} more to go)`);
  const streakBonus = Math.min(20, state.streak.count*3);
  const specialName = dailySpecialDisplay(state.dailySpecial);
  const specialIcon = DAILY_SPECIAL_ICONS[state.dailySpecial]||"✨";
  $("dailyBonus").textContent = currentLang === "ru"
    ? `Приз дня: ${specialIcon} ${specialName}. Бонус за серию: +${streakBonus} рыбок и монет.`
    : `Today's treasure: ${specialIcon} ${specialName}. Streak bonus: +${streakBonus} fish and coins.`;
  $("dailyBtn").disabled      = state.daily.claimed;

  // P9: show collected daily specials if any
  const collectedEl = $("dailyCollected");
  if (collectedEl) {
    if (state.specialCosmetics.length > 0) {
      collectedEl.innerHTML = `<p class="daily-collected-label">${t("yourCollection")} (${state.specialCosmetics.length}):</p>
        <div class="daily-collected-grid">${state.specialCosmetics.map(n=>`<span class="daily-badge">${DAILY_SPECIAL_ICONS[n]||"✨"} ${dailySpecialDisplay(n)}</span>`).join("")}</div>`;
      collectedEl.hidden = false;
    } else {
      collectedEl.hidden = true;
    }
  }

  // P11: streak grid shows progress through the *current* 7-day cycle so it
  // stays meaningful past day 7, plus a summary line with the real streak
  // count, next milestone, and any banked freeze tokens.
  const dayInCycle = state.streak.count > 0 ? ((state.streak.count - 1) % 7) + 1 : 0;
  const dayWord = currentLang === "ru" ? "День" : "Day";
  const doneWord = currentLang === "ru" ? " — выполнено" : " - completed";
  $("streakGrid").innerHTML = Array.from({length:7}, (_,i) =>
    `<div class="day ${i < dayInCycle?"done":""}" aria-label="${dayWord} ${i+1}${i<dayInCycle?doneWord:""}">${dayWord}<br>${i+1}</div>`
  ).join("");

  const milestones     = [7, 14, 30, 60, 100];
  const nextMilestone  = milestones.find(m => m > state.streak.count);
  const freezeTokens   = state.streak.freezeTokens || 0;
  const streakSummaryEl = $("streakSummary");
  if (streakSummaryEl) {
    streakSummaryEl.innerHTML = currentLang === "ru"
      ? `<p>🔥 Серия: ${state.streak.count} ${state.streak.count===1?"день":"дней"}${nextMilestone?` · значок на ${nextMilestone}-й день`:""}</p>
         <p>❄️ ${freezeTokens} заморозк${freezeTokens===1?"а":"и"} серии в запасе</p>`
      : `<p>🔥 Streak: ${state.streak.count} day${state.streak.count===1?"":"s"}${nextMilestone?` · next badge at day ${nextMilestone}`:""}</p>
         <p>❄️ ${freezeTokens} streak freeze${freezeTokens===1?"":"s"} banked — auto-protects one missed day</p>`;
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function dailySpecialName() {
  return dailySpecialNames[new Date().getDate() % dailySpecialNames.length];
}

// ─── Achievements ─────────────────────────────────────────────────────────────
function checkAchievements() {
  const tests = [
    state.fish>=1, state.correct>=1, state.correct>=10, state.correct>=25, state.correct>=50,
    state.correct>=100, state.buildings.length>=1, state.buildings.length>=2, state.buildings.length>=5,
    state.animals.length>=1, state.animals.length>=5, state.animals.length>=animals.length, state.stars>=1,
    state.coins>=25, state.coins>=75, state.hintsUsed>=1, state.wrong>=1, completedMissions(0)>=5,
    completedMissions(1)>=5, completedMissions(2)>=5, completedMissions(3)>=5, completedMissions(4)>=5,
    completedMissions(5)>=5, completedMissions(6)>=5, completedMissions(7)>=5||state.correct>=80,
    state.topics.add20.correct>=12||state.topics.add100.correct>=12,
    state.topics.sub20.correct>=12||state.topics.sub100.correct>=12, state.topics.multiply.correct>=12,
    state.topics.divide.correct>=12, state.topics.patterns.correct>=8, state.topics.equations.correct>=8,
    state.topics.word.correct>=8, state.perfectTrips>=1, Object.values(state.topics).some(t=>t.fast>=5),
    state.daily.claimed, state.streak.count>=3, state.streak.count>=7, state.shop.length>=3,
    state.shop.includes(7), state.shop.length>=1, state.stars>=50, state.fish>=100, state.level>=5,
    state.level>=10, state.perfectTrips>=3, state.wrong>0&&state.correct>=20, state.solved>=150,
    state.animals.length>=5&&state.buildings.length>=5, state.buildings.length>=buildings.length,
    state.animals.length>=animals.length&&state.unlockedWorld>=7,
    state.streak.longestStreak>=14, state.streak.longestStreak>=30,
    Object.values(state.animalFeeds||{}).some(c => c >= 10)
  ];
  tests.forEach((ok,i) => {
    if (ok && !state.achievements.includes(i)) {
      state.achievements.push(i);
      playSound("achievement");
      announce(`${t("achievementToast")}: ${achievementName(i)} 🏆`);
    }
  });
}

function updateDaily(correct) {
  if (state.daily.date !== todayKey()) state.daily = { date:todayKey(), solved:0, claimed:false };
  if (correct && !state.daily.claimed) state.daily.solved++;
}

// P11: streak now has one auto-applied "freeze" that bridges a single missed
// day instead of resetting to 1, and the ladder extends past 7 days with
// milestone toasts + a bonus freeze token at each one (capped at 3 banked).
function updateStreak() {
  const today     = todayKey();
  if (state.streak.last === today) return;
  const yesterday  = new Date(Date.now()-86400000).toISOString().slice(0,10);
  const dayBefore  = new Date(Date.now()-2*86400000).toISOString().slice(0,10);
  if (!state.streak.freezeTokens) state.streak.freezeTokens = 0;

  if (state.streak.last === yesterday) {
    state.streak.count++;
  } else if (state.streak.last === dayBefore && state.streak.freezeTokens > 0 && state.streak.count > 0) {
    state.streak.freezeTokens--;
    state.streak.count++;
    announce(currentLang === "ru"
      ? "Заморозка серии спасла твою серию! ❄️"
      : "A streak freeze saved your streak! ❄️");
  } else {
    state.streak.count = 1;
  }
  state.streak.last  = today;
  state.streak.days.push(today);
  state.streak.longestStreak = Math.max(state.streak.longestStreak||0, state.streak.count);

  const milestones = [14, 30, 60, 100];
  if (milestones.includes(state.streak.count)) {
    state.streak.freezeTokens = Math.min(3, state.streak.freezeTokens + 1);
    announce(currentLang === "ru"
      ? `${state.streak.count} дней подряд! +1 заморозка серии ❄️`
      : `${state.streak.count}-day streak! +1 streak freeze ❄️`);
  }
}
