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
  // Usually one; a mission can bring both friends of an island at once.
  const friends = [animal, extra.second].filter(Boolean);
  const first  = friends[0];
  $("rewardTitle").textContent = finale ? t("guardianTitle")
    : first ? `${charName(first.name)} ${t(ruGender(first.name, "rescued", "rescuedShe"))}` : (rare ? t("rareTreasure") : t("missionComplete"));

  let html = "";
  if (finale) {
    const cape = shop.find(s => s.className === "guardiancape");
    html += `<div class="rescue-card">${cape ? costumeSvg(cape.id) : ""}<p class="rescue-fact">${t("guardianBody")}</p></div>`;
  }
  for (const pal of friends) {
    const isRu = currentLang === "ru";
    const name    = charName(pal.name);
    const species = isRu ? (animalSpeciesRu[pal.id] || pal.species) : pal.species;
    const fact    = isRu ? (animalFactRu[pal.id] || pal.fact) : pal.fact;
    html += `<div class="rescue-card">${animalSvgLarge(pal.id, species)}
      <strong>${isRu ? `${name} — ${species}` : `${name} the ${species}`}</strong>
      ${rescueQuote(pal)}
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
// A daily mission belongs to the day it was started on: midnight in the middle
// of it, on screen or waiting to be resumed, neither empties the count nor takes
// the prize and the streak day away.
function rollDaily(underway = (trip.active && trip.daily) || !!state.activeTrip?.daily) {
  if (underway || state.daily.date === todayKey()) return;
  state.daily        = { date:todayKey(), solved:0, claimed:false };
  state.dailySpecial = dailySpecialName();
}

function renderDaily() {
  rollDaily();
  if (!state.dailySpecial) state.dailySpecial = dailySpecialName();

  // P9: pick a narrative based on day of week
  const dayIdx = new Date().getDay() % dailyNarratives.length;
  const narrativeText = currentLang === "ru" ? dailyNarrativesRu[dayIdx] : dailyNarratives[dayIdx].text;
  const remaining = Math.max(0, 5 - state.daily.solved);

  const ru = currentLang === "ru";
  $("dailyText").innerHTML = state.daily.claimed
    ? escapeHtml(t("dailyClaimed"))
    : `${escapeHtml(narrativeText)} <span class="daily-left">(${ru ? `осталось\u00a0${remaining}` : `${remaining}\u00a0more\u00a0to\u00a0go`})</span>`;
  const streakBonus = Math.min(20, state.streak.count*3);
  const specialName = dailySpecialDisplay(state.dailySpecial);
  const specialIcon = DAILY_SPECIAL_ICONS[state.dailySpecial]||"✨";
  // Before the claim: the whole prize, the same numbers as on today's floe.
  // After it the streak has already grown, so the bonus is tomorrow's.
  const coins = 20 + streakBonus, fish = 15 + streakBonus;
  const prize = `${specialIcon} ${specialName}`;
  const words = state.daily.claimed
    ? (ru ? `Приз дня получен: ${prize}. Бонус за серию завтра: +${ruN(streakBonus, "fish")} и +${ruN(streakBonus, "coin")}.`
          : `Today's treasure is yours: ${prize}. Tomorrow's streak bonus: +${streakBonus} fish and coins.`)
    : (ru ? `Приз дня: ${prize}, +${ruN(coins, "coin")} и +${ruN(fish, "fish")}${streakBonus ? ` (из них по ${streakBonus} за серию)` : ""}.`
          : `Today's treasure: ${prize}, +${coins} coins and +${fish} fish${streakBonus ? ` (${streakBonus} of each for your streak)` : ""}.`);
  // The same prize in pictures, for an upright phone.
  const pictures = state.daily.claimed
    ? `<b>✓ ${specialIcon}</b><span>${ru ? "завтра" : "tomorrow"} +${streakBonus} 🪙 +${streakBonus} 🐟</span>`
    : `<b>${specialIcon}</b><span>+${coins} 🪙</span><span>+${fish} 🐟</span>`;
  $("dailyBonus").innerHTML = `<span class="bonus-words">${escapeHtml(words)}</span><span class="bonus-icons" aria-hidden="true">${pictures}</span>`;
  $("dailyBtn").disabled      = state.daily.claimed;

  $("dailyPips").innerHTML = Array.from({ length: 5 }, (_, i) =>
    `<span class="${state.daily.claimed || i < state.daily.solved ? "on" : ""}">🐟</span>`).join("");
  renderStreakPath();

  // P9: show collected daily specials if any
  const collectedEl = $("dailyCollected");
  if (collectedEl) {
    if (state.specialCosmetics.length > 0) {
      collectedEl.innerHTML = `<p class="daily-collected-label">${t("yourCollection")} (${state.specialCosmetics.length}):</p>
        <div class="daily-collected-grid">${state.specialCosmetics.map(n => {
          const name = escapeHtml(dailySpecialDisplay(n));
          return `<span class="daily-badge" role="button" tabindex="0" title="${name}" aria-label="${name}" data-name="${name}">${DAILY_SPECIAL_ICONS[n]||"✨"} <span>${name}</span></span>`;
        }).join("")}</div>`;
      // A phone shows the treasures without their names: a tap says it.
      const say = e => {
        const badge = e.target.closest?.(".daily-badge");
        if (badge && (e.type === "click" || e.key === "Enter" || e.key === " ")) { e.preventDefault(); toast(badge.dataset.name); }
      };
      collectedEl.onclick = collectedEl.onkeydown = say;
      collectedEl.hidden = false;
    } else {
      collectedEl.hidden = true;
    }
  }

  // P11: the seven days of the *current* cycle, the same ones the path shows,
  // plus a summary with the real streak count, next milestone and freezes.
  const week = streakWeek();
  const dayWord = t("dayWord");
  const doneWord = ru ? " — выполнено" : " - completed";
  $("streakGrid").innerHTML = week.map((d, i) =>
    `<div class="day ${d.done ? "done" : ""}" aria-label="${dayWord} ${i+1}${d.done ? doneWord : ""}">${dayWord}<br>${i+1}</div>`
  ).join("");
  $("dailyWeek").innerHTML = week.map((d, i) =>
    `<span class="${d.when} ${d.done ? "done" : ""}" role="img" aria-label="${dayWord} ${i+1}${d.when === "today" ? `, ${t("lastToday")}` : ""}${d.done ? doneWord : ""}">${d.done ? "✓" : i+1}</span>`
  ).join("");

  const milestones     = [7, 14, 30, 60, 100];
  const nextMilestone  = milestones.find(m => m > state.streak.count);
  const freezeTokens   = state.streak.freezeTokens || 0;
  const days = ru ? ruN(state.streak.count, "day") : `${state.streak.count} day${state.streak.count===1?"":"s"}`;
  $("dailyStreakLine").textContent = ru
    ? `🔥 Серия: ${days} · ❄️ Заморозки: ${freezeTokens}`
    : `🔥 Streak: ${days} · ❄️ Freezes: ${freezeTokens}`;
  const streakSummaryEl = $("streakSummary");
  if (streakSummaryEl) {
    streakSummaryEl.innerHTML = ru
      ? `<p>🔥 Серия: ${days}${nextMilestone?` · значок на ${nextMilestone}-й день`:""}</p>
         <p>❄️ Заморозок серии: ${freezeTokens}</p>`
      : `<p>🔥 Streak: ${days}${nextMilestone?` · next badge at day ${nextMilestone}`:""}</p>
         <p>❄️ ${freezeTokens} streak freeze${freezeTokens===1?"":"s"} banked — auto-protects one missed day</p>`;
  }
}

// The week the child is in, as the payout sees it (completeMission pays with
// the count BEFORE today is added, updateStreak decides if the streak lives).
function streakWeek() {
  const s = state.streak, today = todayKey();
  const ago = d => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
  const doneToday = s.last === today;
  const alive = s.count > 0 && (doneToday || s.last === ago(1) || (s.last === ago(2) && s.freezeTokens > 0));
  const now = doneToday ? s.count : alive ? s.count + 1 : 1;
  const first = Math.floor((now - 1) / 7) * 7 + 1;
  return Array.from({ length: 7 }, (_, i) => {
    const day = first + i, date = new Date();
    date.setDate(date.getDate() + day - now);
    const bonus = Math.min(20, (day === now && !doneToday ? s.count : day - 1) * 3);
    const badge = { 3: 35, 7: 36, 14: 50, 30: 51 }[day];
    return {
      day, coins: 20 + bonus, fish: 15 + bonus,
      when: day < now ? "past" : day > now ? "next" : "today",
      done: day < now || (day === now && doneToday),
      treasure: day === now ? state.dailySpecial : dailySpecialNames[date.getDate() % dailySpecialNames.length],
      badge: badge !== undefined && !state.achievements.includes(badge) ? badge : null,
      freeze: [14, 30, 60, 100].includes(day),
    };
  });
}

// Where the seven floes lie in the picture, in percent of it.
const FLOES = [[9, 65], [22.5, 36], [35.5, 67], [50.5, 36], [64, 67], [77, 36], [89.5, 65]];

function renderStreakPath() {
  const week = streakWeek(), ru = currentLang === "ru";
  const now = week.find(d => d.when === "today");
  const streak = now.done ? now.day : now.day - 1;
  const freeze = state.streak.freezeTokens || 0;
  const goal = week.find(d => !d.done && d.badge !== null);
  const wait = goal && goal.day - streak;
  const head = streak ? `🔥 ${t("streakNow")}: ${ru ? ruN(streak, "day") : `${streak} day${streak === 1 ? "" : "s"}`}` : `🔥 ${t("streakStart")}`;
  const goalText = goal ? t("streakGoal").replace("{n}", ru ? ruN(wait, "day") : `${wait} day${wait === 1 ? "" : "s"}`).replace("{badge}", achievementName(goal.badge)) : "";
  const chips = FLOES.slice(1).map(([x, y], i) => [1, 2, 3].map(k => {
    const [px, py] = FLOES[i], f = .25 * k;
    return `<i class="chip ${week[i + 1].when === "next" ? "" : "past"}" style="left:${px + (x - px) * f}%;top:${py + (y - py) * f}%"></i>`;
  }).join("")).join("");
  const floes = week.map((d, i) => {
    const prize = `+${d.coins} 🪙 +${d.fish} 🐟`;
    const extra = [d.badge !== null ? `🏆 ${achievementName(d.badge)}` : "", d.freeze ? `❄️ ${t("streakFreezeOne")}` : ""].filter(Boolean).join(" ");
    const name = d.when === "today" ? t("lastToday") : `${t("dayWord")} ${d.day}`;
    const words = d.done ? t("streakDone") : `${escapeHtml(dailySpecialDisplay(d.treasure))}, ${ru ? `${ruN(d.coins, "coin")}, ${ruN(d.fish, "fish")}` : `${d.coins} coins, ${d.fish} fish`}${extra ? ", " + extra : ""}`;
    return `<li class="floe ${d.when} ${d.done ? "done" : ""} ${extra && !d.done ? "special" : ""}" style="left:${FLOES[i][0]}%;top:${FLOES[i][1]}%"
        aria-label="${name}: ${words}" title="${words}" ${d.when === "today" ? 'aria-current="date"' : ""}>
      <svg class="floe-ice" viewBox="-60 -20 120 44" aria-hidden="true"><path d="M-54 0L-38-12L4-16L42-11L56 2L48 14L8 20L-40 15Z" fill="#8cc9e4"/><path d="M-54 0L-38-12L4-16L42-11L56 2L10 9L-30 8Z" fill="#f4fbff"/></svg>
      <span class="floe-top" aria-hidden="true">${d.when === "today" ? `<svg class="floe-seal" viewBox="0 0 260 220"><use href="#sausage-body"/>${$("travelSealOverlays")?.innerHTML || ""}</svg>` : ""}${
        d.done ? `<b class="floe-check">✓</b>` : `<span class="floe-treasure">${DAILY_SPECIAL_ICONS[d.treasure] || "✨"}</span>`}</span>
      <span class="floe-label" aria-hidden="true"><b>${name}</b>${d.done ? "" : `<span>${prize}</span>`}${extra && !d.done ? `<em>${extra}</em>` : ""}</span>
    </li>`;
  }).join("");
  $("streakPath").innerHTML = `<div class="path-head"><p><b>${head}</b></p><p>${goalText}</p></div>
    <div class="path-sea"><svg class="path-bg" viewBox="${MAP_ART.wide.box}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${freshIds(MAP_ART.wide.svg)}</svg>${chips}<ol>${floes}</ol></div>
    <p class="path-foot">${t("streakEveryDay")} ❄️ ${freeze ? t("streakFreezeHave").replace("{n}", freeze) : t("streakFreezeNone")}</p>`;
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
  rollDaily();
  if (correct && !state.daily.claimed) state.daily.solved++;
}

// P11: streak now has one auto-applied "freeze" that bridges a single missed
// day instead of resetting to 1, and the ladder extends past 7 days with
// milestone toasts + a bonus freeze token at each one (capped at 3 banked).
// `day` is the day the finished daily mission belongs to, which is yesterday
// when it was played across midnight.
function updateStreak(day = todayKey()) {
  if (state.streak.last === day || day < state.streak.last) return;
  const ago        = n => new Date(Date.parse(day) - n*86400000).toISOString().slice(0,10);
  const yesterday  = ago(1);
  const dayBefore  = ago(2);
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
  state.streak.last  = day;
  state.streak.days.push(day);
  state.streak.longestStreak = Math.max(state.streak.longestStreak||0, state.streak.count);

  const milestones = [14, 30, 60, 100];
  if (milestones.includes(state.streak.count)) {
    state.streak.freezeTokens = Math.min(3, state.streak.freezeTokens + 1);
    announce(currentLang === "ru"
      ? `${state.streak.count} дней подряд! +1 заморозка серии ❄️`
      : `${state.streak.count}-day streak! +1 streak freeze ❄️`);
  }
}
