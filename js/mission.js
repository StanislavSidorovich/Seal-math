// A mission from start to win: questions, answers, hints, leaving, what is paid.

// ─── Mission ─────────────────────────────────────────────────────────────────
// The pause between a right answer and the next question (or the win). Leaving
// the mission cancels it, so a late timer can never finish a mission the child
// walked away from — or the one they started afterwards.
let _stepTimer = null;
function cancelMissionStep() {
  if (_stepTimer) { clearTimeout(_stepTimer); _stepTimer = null; }
}
function missionStep(fn, ms) {
  cancelMissionStep();
  _stepTimer = setTimeout(() => {
    _stepTimer = null;
    if (!trip.active) return;
    // Still deciding in the "leave?" dialog, or looking at another tab: wait.
    const asking = $("exitMissionModal");
    const view = document.querySelector(".view.active");
    if ((asking && !asking.hidden) || (view && view.id && view.id !== "adventure")) return missionStep(fn, 400);
    fn();
  }, ms);
}

// A prototype mission can run on an island that is still locked; the map must
// not stay there afterwards. Never true in the ordinary game.
function backToOpenIsland() {
  if (selectedWorld > state.unlockedWorld) selectedWorld = state.unlockedWorld;
}

// Back to the map screen without counting anything.
function leaveMissionScreen() {
  cancelMissionStep();
  trip.active = false;
  window.FishBay?.hide();
  backToOpenIsland();
  $("challenge").hidden = true;
  const heroEl = document.querySelector(".hero");
  if (heroEl) heroEl.hidden = false;
  const old = $("backToMapBtn");
  if (old) old.remove();
  syncPlayMode();
}

// On phones the header and tabs make way for the mission or the mini-game.
function syncPlayMode() {
  if (!document.body || !document.body.classList) return;
  const view = document.querySelector(".view.active");
  const onAdventure = !view || !view.id || view.id === "adventure";
  document.body.classList.toggle("in-mission", onAdventure && !$("challenge").hidden);
  document.body.classList.toggle("in-mini", onAdventure && !$("miniGame").hidden);
}

// The island to sail to once this one is finished, or null. Only until the
// child makes a start there — after that the old island offers a replay again.
function nextIslandOffer() {
  const next = selectedWorld + 1;
  return completedMissions(selectedWorld) >= 5 && next < worlds.length &&
    next === state.unlockedWorld && completedMissions(next) === 0 ? next : null;
}

function exitMission() {
  const modal = $("exitMissionModal");
  if (modal) modal.hidden = false;
  else confirmExitMission(); // fallback if the modal markup is ever missing
}

function confirmExitMission() {
  const modal = $("exitMissionModal");
  if (modal) modal.hidden = true;
  leaveMissionScreen();
  state.activeTrip = heldBack(trip);
  save(true);
  if (trip.proto) renderMap();
  renderQuest();
  flushMissionNews();
}

function closeExitMissionModal() {
  const modal = $("exitMissionModal");
  if (modal) modal.hidden = true;
}

// An ordinary mission put aside for the Fish Bay prototype. It comes back marked
// `fromBay`, which nothing in the ordinary game ever sets.
function heldBack(done) {
  const held = done.held;
  if (!held) return null;
  // Once this island's story mission is counted, its half-done copy would count
  // the next one unplayed. A daily one never counts, so it is always kept.
  const counted = done.finished && !done.practice && !done.daily;
  if (counted && !held.daily && held.world === done.world) return null;
  return { ...held, fromBay: true };
}

function startMission(daily, resumeTrip = null) {
  const kept = !resumeTrip && state.activeTrip?.fromBay ? state.activeTrip : null;
  // Same island, same kind: go on where the child stopped.
  if (kept && kept.world === selectedWorld && !!kept.daily === !!daily) resumeTrip = kept;
  if (miniGameTimer) { clearTimeout(miniGameTimer); miniGameTimer = null; }
  cancelMissionStep();
  switchView("adventure");
  const stack = $("toastStack");
  if (stack) stack.innerHTML = "";
  if (resumeTrip) {
    // Resuming after the app process was killed mid-mission (see launchGame())
    // — reuse the exact in-progress trip instead of starting over at Q1.
    trip = { ...resumeTrip, active:true };
    selectedWorld = trip.world;
  } else {
    const mission = daily ? 0 : nextMission();
    trip = { active:true, world:selectedWorld, mission, solved:0, needed:5+(mission>2?2:0), correct:0, daily, mistakes:0, stormIntensity:100, combo:0 };
    if (kept) trip.held = kept;   // another mission first: keep it for later
    window.FishBay?.prepareTrip(trip);
    _missionNews = [];
  }
  delete trip.fromBay;
  // What this mission has really paid out; the win window shows exactly this.
  trip.earned = { fish:0, coins:0, stars:0, ...(trip.earned || {}) };
  // Killed between the last right answer and the win screen: finish it now.
  if (resumeTrip && (trip.mission === 4 ? trip.stormIntensity <= 0 : trip.solved >= trip.needed)) {
    completeMission();
    return;
  }
  state.activeTrip = { ...trip };
  save();
  syncMissionSeal();
  $("challenge").hidden = false;
  $("miniGame").hidden  = true;
  // P16: hide the map+seal-card instead of scrolling past them — on phones
  // their combined height left no scrollable room below the fold for
  // scrollIntoView to fully clear them, so a sliver of the map stayed
  // visible above the question card. Hiding is the reliable fix.
  const heroEl = document.querySelector(".hero");
  if (heroEl) heroEl.hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
  const stormEl  = $("stormOverlay");
  const cloudsEl = $("stormClouds");
  if (stormEl)  { stormEl.classList.remove("calm-flash"); stormEl.hidden  = trip.mission !== 4; }
  if (cloudsEl) cloudsEl.hidden = trip.mission !== 4;
  if (trip.mission === 4) syncStormVisuals();
  // Back-to-map button — recreate fresh each time, overlay on the scene
  const old = $("backToMapBtn");
  if (old) old.remove();
  const backBtn = document.createElement("button");
  backBtn.id = "backToMapBtn";
  backBtn.className = "back-to-map-btn";
  backBtn.innerHTML = `← ${t("backToMap")}`;
  backBtn.addEventListener("click", exitMission);
  const sceneEl = document.querySelector(".challenge-scene");
  if (sceneEl) sceneEl.prepend(backBtn);
  else $("challenge").prepend(backBtn);
  // P6: apply island palette to challenge scene
  const w = worlds[trip.world];
  const scene = document.querySelector(".challenge-scene");
  if (scene) {
    scene.style.background = `linear-gradient(${w.palette[0]} 0 45%, ${w.palette[1]} 45% 100%)`;
    setupIslandScene(scene, w.id);
    // P15: faint per-island emblem watermark — cheap reuse of the existing
    // map-icon art, just enough to make the challenge screen feel like it
    // belongs to this specific island instead of only the background color.
    let wm = scene.querySelector(".challenge-watermark");
    if (!wm) {
      wm = document.createElement("div");
      wm.className = "challenge-watermark";
      scene.appendChild(wm);
    }
    wm.innerHTML = islandWatermarkSvg(w.id);
    // P5 (lite): ground-level themed accent (footprints, bubbles, etc.) —
    // inserted right after .iceberg in DOM order (not appended at the end)
    // and given no z-index, so it naturally paints above the plain
    // background but below the seal/fish-stream/storm layers that follow it.
    let ga = scene.querySelector(".challenge-ground-accent");
    if (!ga) {
      ga = document.createElement("div");
      ga.className = "challenge-ground-accent";
      const icebergEl = scene.querySelector(".iceberg");
      if (icebergEl) icebergEl.insertAdjacentElement("afterend", ga);
      else scene.prepend(ga);
    }
    ga.innerHTML = islandGroundAccentSvg(w.id);
  }
  react("swim");
  syncPlayMode();
  makeProblem();
}

function makeProblem() {
  if (window.FishBay?.show()) return;
  const world   = worlds[trip.world];
  const topic   = chooseTopic(world.topics);
  const details = md(trip.mission) || md(0);
  const wName   = t(`world${world.id}`) || world.name;
  currentProblem = generateProblem(topic);
  currentProblem.started = Date.now();
  // P18: the eyebrow used to read "<island> - <mission>", and the strip
  // immediately below it repeats "Mission N: <mission>". On a 360px phone
  // that duplicate wrapped to a second line and cost a whole answer button
  // of height, so the eyebrow now carries only what the strip does not: the
  // island.
  $("topicLabel").innerHTML    = currentLang === "learn"
    ? `${wName}<span class="learn-ru">${topicLabelRu(topic)}</span>`
    : wName;
  $("missionTitle").textContent  = trip.daily ? t("dailyRescue") : `${t("missionOf")} ${trip.mission+1}: ${details.title}`;
  if (trip.mission === 4) {
    syncStormVisuals();
  } else {
    $("questionsLeft").textContent = questionsLeftLabel(Math.max(0, trip.needed-trip.solved));
    $("missionTrailMarker").style.left = `${missionTrailPos(trip.solved, trip.needed)}%`;
  }
  syncMissionSeal();
  $("missionTrailGoal").innerHTML = missionGoalIcon(world, trip.mission);
  // Arithmetic prompts stay headline-sized; word problems are full sentences
  // and step down to a normal reading size so the answers stay above the fold.
  const problemEl = $("problemText");
  problemEl.textContent = currentProblem.text;
  problemEl.classList.toggle("is-long",  currentProblem.text.length > 40);
  problemEl.classList.toggle("is-xlong", currentProblem.text.length > 80);
  $("hintText").hidden           = true;
  $("hintText").textContent      = currentProblem.hint;
  // P2: clear any previous correct-reveal and continue button
  $("correctReveal").hidden = true;
  const oldContinue = $("continueBtn");
  if (oldContinue) oldContinue.remove();
  // P7: clear any previous second-chance nudge
  $("retryNudge").hidden = true;

  const choices = shuffle([currentProblem.answer, ...wrongAnswers(currentProblem)]);
  const labels  = currentProblem.optionLabels; // e.g. fracCompare: show the fraction, not its numeric code
  $("answers").innerHTML = choices.map((v,i) =>
    `<button class="answer" data-value="${v}" aria-label="${t("answerAria")}: ${labels ? labels[v] : v}" tabindex="${i===0?0:-1}">${labels ? labels[v] : v}</button>`
  ).join("");
  document.querySelectorAll(".answer").forEach(btn =>
    btn.addEventListener("click", () => answer(Number(btn.dataset.value), btn))
  );
  // Keyboard users start on the first answer. Never on a touch screen: there
  // the focus frame looked like the game had already picked it for the child.
  if (hasKeyboardPointer()) $("answers").querySelector(".answer")?.focus();
  $("missionMeter").style.width = `${Math.round((trip.solved/trip.needed)*100)}%`;
}

// ─── P2: Answer handling — show correct answer on wrong ──────────────────────
// P7: the first wrong tap on a given problem is a free, unscored retry — it
// disables just that option and lets the player reconsider, instead of
// immediately disabling everything and revealing the answer. Stats, the
// smart hint, and the full reveal only kick in once the player misses a
// *second* time on the same problem (or gets it right on the retry).
// `btn` is optional: the Fish Bay prototype answers without one. `done` makes a
// second call during the pause after a finished problem a no-op.
function answer(value, btn) {
  if (!currentProblem || currentProblem.done) return;
  const correct = value === currentProblem.answer;

  if (!correct && !currentProblem.attempts) {
    currentProblem.attempts = 1;
    if (btn) {
      btn.disabled = true;
      btn.classList.add("wrong");
    }
    showRetryNudge();
    react("thinking");
    playSound("wrong");
    speak("wrong");
    return;
  }
  currentProblem.done = true;
  hideRetryNudge();

  const topic   = currentProblem.topic;
  const elapsed = Math.max(1, Math.floor((Date.now() - currentProblem.started) / 1000));

  document.querySelectorAll(".answer").forEach(b => {
    b.disabled = true;
    // highlight the correct button in green regardless of what was tapped
    if (Number(b.dataset.value) === currentProblem.answer) b.classList.add("correct");
  });
  if (!correct && btn) btn.classList.add("wrong");

  state.solved++;
  state.topics[topic].time += elapsed;
  if (elapsed <= 5) state.topics[topic].fast++;

  if (correct) {
    resetConsecutiveMistakes();
    closeSmartHint();
    sealPose("happy");
    state.correct++;
    state.topics[topic].correct++;
    trip.correct++;
    trip.solved++;
    trip.combo = (trip.combo || 0) + 1;
    const reward  = gainRewards();
    const comboMsg = comboCelebration(trip.combo);
    animateFish();
    react("happy");
    playSound("correct");
    speak("correct");
    if (comboMsg) { toast(comboMsg); playSound("achievement"); }
    else           toast(encouragement(reward));
    announceResult(true, currentProblem.answer, currentProblem.topic);
    if (trip.mission === 4) {
      adjustStorm(-18);
      missionStep(() => trip.stormIntensity <= 0 ? clearStorm() : makeProblem(), 1000);
    } else {
      $("questionsLeft").textContent = questionsLeftLabel(Math.max(0, trip.needed-trip.solved));
      $("missionMeter").style.width  = `${Math.round((trip.solved/trip.needed)*100)}%`;
      $("missionTrailMarker").style.left = `${missionTrailPos(trip.solved, trip.needed)}%`;
      syncMissionSeal();
      missionStep(() => trip.solved >= trip.needed ? completeMission() : makeProblem(), trip.proto ? 600 : 1000);
    }
  } else {
    state.wrong++;
    state.topics[topic].wrong++;
    trip.mistakes++;
    trip.combo = 0;
    if (trip.mission === 4) adjustStorm(9);
    react("sad");
    playSound("wrong");
    speak("wrong");
    announceResult(false, currentProblem.answer, currentProblem.topic);
    if (!trip.proto) {   // the prototype shows the solution on its own objects
      showCorrectReveal(currentProblem);
      maybeShowSmartHint(topic);   // S5: smart hint after 2+ mistakes
      showContinueButton();
    }
  }

  if (trip.daily) updateDaily(correct);
  checkAchievements();
  // Keep the persisted snapshot current so a killed/reopened app resumes this
  // mission's progress instead of restarting it at question 1 (see
  // launchGame()'s state.activeTrip check and completeMission()'s clear of it).
  state.activeTrip = trip.active ? { ...trip } : null;
  save();
  // P1 fix: only re-render header + mission progress, not all 8 sections on every tap
  renderHeader();
}

// P7: soft nudge shown after the first wrong tap — encourages a retry
// without revealing the answer or penalizing stats yet.
function showRetryNudge() {
  const el = $("retryNudge");
  if (!el) return;
  el.textContent = `🤔 ${t("tryAgainNudge")}`;
  el.hidden = false;
}
function hideRetryNudge() {
  const el = $("retryNudge");
  if (el) el.hidden = true;
}

// P2: show the correct answer with explanation + continue button
function showCorrectReveal(problem) {
  const el = $("correctReveal");
  if (!el) return;
  let answerText = `${t("answerIs")} ${problem.answer}`;
  if (problem.topic === "equations") answerText = `x = ${problem.answer}`;

  let vocabHtml = "";
  if (currentLang === "learn") {
    const MATH_VOCAB = {
      add10:      ["Add · Сложить", "Sum · Сумма"],
      add20:      ["Add · Сложить", "Plus · Плюс"],
      sub20:      ["Subtract · Вычесть", "Minus · Минус", "Difference · Разность"],
      add100:     ["Add · Сложить", "Carry · Перенос"],
      sub100:     ["Subtract · Вычесть", "Borrow · Заём"],
      multiply:   ["Multiply · Умножить", "Times · Умножить на", "Product · Произведение"],
      divide:     ["Divide · Разделить", "Quotient · Частное", "Equal groups · Равные группы"],
      missing:    ["Missing number · Пропущенное число"],
      patterns:   ["Pattern · Закономерность", "Sequence · Последовательность"],
      logic:      ["Compare · Сравнить", "Most · Больше всего", "Least · Меньше всего"],
      equations:  ["Equation · Уравнение", "Variable x · Переменная x", "Solve · Решить"],
      fractions:  ["Fraction · Дробь", "Numerator · Числитель", "Denominator · Знаменатель"],
      word:       ["Word problem · Задача", "Total · Итого", "Remaining · Осталось"],
      twoStep:    ["Two steps · Два действия", "First · Сначала", "Then · Затем", "Total · Итого"],
      advEquations:["Equation · Уравнение", "Unknown x · Неизвестное x", "Multiply · Умножить", "Divide · Разделить"],
      reverseMul: ["Missing factor · Пропущенный множитель", "Divide · Разделить", "Product · Произведение"],
      fracCompare:["Fraction · Дробь", "Larger · Больше", "Smaller · Меньше", "Equal · Равные"],
    };
    const words = MATH_VOCAB[problem.topic] || [];
    if (words.length) {
      vocabHtml = `<div class="learn-vocab">${words.map(w=>`<span class="learn-vocab-chip">${w}</span>`).join("")}</div>`;
    }
  }

  el.innerHTML = `
    <span class="reveal-answer">✓ ${answerText}</span>
    <span class="reveal-hint">${problem.hint}</span>
    ${vocabHtml}`;
  el.hidden = false;
}

function showContinueButton() {
  // Add a "Next Question →" button after the reveal panel
  const el = $("correctReveal");
  if (!el) return;
  // Remove any existing continue btn first
  const existing = $("continueBtn");
  if (existing) existing.remove();
  const btn = document.createElement("button");
  btn.id = "continueBtn";
  btn.className = "continue-btn";
  btn.textContent = t("nextQuestion");
  btn.setAttribute("aria-label", t("continueAria"));
  btn.addEventListener("click", () => {
    btn.remove();
    el.hidden = true;
    makeProblem();
  });
  el.appendChild(btn);
  if (hasKeyboardPointer()) btn.focus();
  // A long explanation must not leave the only way on below the edge.
  btn.scrollIntoView?.({ block:"nearest" });
}

function hasKeyboardPointer() {
  return !!window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;
}

// P10: live region announcement
function announceResult(correct, answer, topic) {
  const region = $("a11yLive");
  if (!region) return;
  region.textContent = correct
    ? t("announceCorrect")
    : t("announceWrong").replace("{answer}", `${topic==="equations"?"x = ":""}${answer}`);
}

function gainRewards() {
  const mult = Date.now() < (state.doubleRewardsUntil||0) ? 2 : 1;
  // P11: small randomization (0.8x-1.3x) so identical actions don't pay out
  // identically every time — keeps rewards feeling alive instead of mechanical.
  const vary = base => Math.max(1, Math.round(base * (0.8 + Math.random()*0.5))) * mult;
  const fishGain  = vary(4);
  const coinsGain = vary(2);
  const starsGain = vary(1);
  const xpGain    = vary(18);
  state.fish  += fishGain;
  state.coins += coinsGain;
  state.stars += starsGain;
  state.xp    += xpGain;
  addEarned(fishGain, coinsGain, starsGain);
  while (state.xp >= 100) {
    state.xp -= 100;
    state.level++;
    playSound("level");
    announce(t("levelUp").replace("{n}", state.level));
  }
  return { fish:fishGain, coins:coinsGain, stars:starsGain, xp:xpGain };
}

function addEarned(fish, coins, stars) {
  if (!trip.active) return;
  const e = trip.earned || (trip.earned = { fish:0, coins:0, stars:0 });
  e.fish += fish; e.coins += coins; e.stars += stars;
}

// S15: storm fully calmed — let the flash play, say something fitting,
// then fall through to the exact same completeMission() every other
// mission uses (rewards/unlocks/buildings all stay identical).
function clearStorm() {
  const el = $("stormOverlay");
  const cloudsEl = $("stormClouds");
  if (el) { el.classList.add("calm-flash"); }
  if (cloudsEl) { cloudsEl.style.opacity = "0"; }
  playSound("perfect");
  toast(currentLang === "ru" ? "Буря стихла! ☀️" : "The storm has calmed! ☀️");
  missionStep(() => {
    if (el)      { el.hidden = true; el.classList.remove("calm-flash"); }
    if (cloudsEl) cloudsEl.hidden = true;
    completeMission();
  }, 1100);
}

function completeMission() {
  cancelMissionStep();
  // Achievements and level-ups from here on go into the win window.
  _holdNews = true;
  const earned = { fish:0, coins:0, stars:0, ...(trip.earned || {}) };
  trip.earned = earned;
  const notes = [];
  $("challenge").hidden = true;
  const heroEl = document.querySelector(".hero");
  if (heroEl) heroEl.hidden = false;
  // Previously left unset after completion, so trip.active stayed stuck true
  // (the hardware back button's "mission in progress?" check relies on this
  // being accurate) and a completed mission's snapshot lingered in
  // state.activeTrip, which would wrongly resume it on the next app launch.
  trip.active = false;
  window.FishBay?.hide();
  state.activeTrip = heldBack({ ...trip, finished: true });
  backToOpenIsland();
  syncPlayMode();
  if (trip.mistakes === 0 && !trip.practice) state.perfectTrips++;

  const world    = worlds[trip.world];
  const oldDone  = completedMissions(trip.world);
  if (!trip.daily && !trip.practice && oldDone < 5) state.missions[missionKey(trip.world)] = oldDone + 1;
  // Practice (prototype on a locked or already finished mission): only the
  // fish, coins and stars of the answers — no friend, building or new island.
  const newDone  = trip.practice ? 0 : completedMissions(trip.world);

  let animal   = null;
  let building = null;
  let rare     = false;
  let newIsland = null;
  const isCampaignFinale = trip.world === 7 && newDone >= 5 && !state.guardianCrowned;

  if (!state.animals.includes(world.animal) && newDone >= 2) {
    animal = animals[world.animal];
    state.animals.push(world.animal);
  }
  if (newDone >= 3) {
    building = buildings.find(b => !state.buildings.includes(b.id) && state.stars >= b.cost);
    if (building) {
      state.buildings.push(building.id);
      // P14: stars are now actually spent on the building, not just checked
      // as a threshold — previously they never decreased, so every building
      // became "affordable" the moment total stars passed 24 and stayed
      // that way forever. Total cost across all 8 buildings is 108, which
      // comfortably matches ~100-110 correct answers across the campaign,
      // so no rebalancing was needed — just removing the bug.
      state.stars -= building.cost;
    } else {
      // P8: tell player how many stars they still need
      const next = buildings.find(b => !state.buildings.includes(b.id));
      if (next) {
        const need = Math.max(0, next.cost - state.stars);
        // QA S-03: read "Need 1 more stars" before.
        notes.push(currentLang === "ru"
          ? `Ещё ${need} ⭐ до постройки: ${buildingName(next)}!`
          : `Need ${need} more ${need === 1 ? "star" : "stars"} to build ${buildingName(next)}!`);
      }
    }
  }
  if (newDone >= 4 && Math.random() < .35) {
    rare = true;
    state.rareTreasures++;
    state.coins += 25;
    earned.coins += 25;
  }
  if (newDone >= 5 && trip.world === state.unlockedWorld && state.unlockedWorld < worlds.length-1) {
    state.unlockedWorld++;
    newIsland = state.unlockedWorld;
  }
  if (isCampaignFinale) {
    state.guardianCrowned = true;
    const cape = shop.find(s => s.className === "guardiancape");
    if (cape && !state.shop.includes(cape.id)) {
      state.shop.push(cape.id);
      equipWithZoneCheck(cape);
    }
  }
  if (trip.daily && state.daily.solved >= 5 && !state.daily.claimed) {
    state.daily.claimed = true;
    const streakBonus = Math.min(20, state.streak.count * 3);
    state.coins += 20 + streakBonus;
    state.fish  += 15 + streakBonus;
    earned.coins += 20 + streakBonus;
    earned.fish  += 15 + streakBonus;
    if (!state.specialCosmetics.includes(state.dailySpecial)) state.specialCosmetics.push(state.dailySpecial);
    updateStreak();
  }
  if (trip.practice) notes.push(t("bayPractice"));
  else if (!trip.daily && newDone < 5 && newDone % 2 === 0) notes.push(t("miniUnlocked"));

  react("victory");
  sealPose("victory");   // S5: victory animation
  speak("reward");
  playSound(building ? "build" : "perfect");
  confetti();

  checkAchievements();
  _holdNews = false;
  showReward(animal, building, rare, { earned, newIsland, notes, news:_missionNews.splice(0), finale:isCampaignFinale });
  if (trip.proto) window.FishBay?.afterWin();
  save(true);
  renderMap();
  renderAll();
}

function encouragement(reward) {
  const rewardLine = reward
    ? rewardBits(reward).join(", ")
    : (currentLang === "ru" ? "+4 рыбки, +2 монеты, +1 звезда" : "+4 fish, +2 coins, +1 star");
  const lines = currentLang === "ru"
    ? ["Сосиска плывёт вперёд!","Отличный спасательный ход!", rewardLine, "Остров становится светлее!","Отличная мысль!"]
    : ["Sausage splashes ahead!","Great rescue move!", rewardLine, "The island gets brighter!","Nice thinking!"];
  return lines[Math.floor(Math.random()*lines.length)];
}

// P11: in-session combo feedback — separate from the daily/global streak.
// Resets on any wrong answer (see answer()); celebrates at 3/5/8/12, then
// every 5 after that, so a long run keeps getting new feedback instead of
// going silent.
function comboCelebration(n) {
  const tiers = { 3:"🔥", 5:"⭐", 8:"🌟", 12:"💎" };
  let icon = tiers[n];
  if (!icon && n > 12 && n % 5 === 0) icon = "💎";
  if (!icon) return null;
  return currentLang === "ru" ? `${icon} ${n} подряд!` : `${icon} ${n} in a row!`;
}

function showHint() {
  state.hintsUsed++;
  $("hintText").hidden = false;
  react("excited");
  checkAchievements();
  save();
}

// During a mission nothing may sit on the answer buttons: passing messages show
// as one line inside the scene, achievements wait for the end of the mission.
let _missionNews = [];
let _holdNews = false;
let _noteTimer = null;

function announce(message) {
  if (trip.active || _holdNews) _missionNews.push(message); else toast(message);
}
function flushMissionNews() {
  _missionNews.splice(0).forEach(toast);
}
function showMissionNote(message) {
  const scene = document.querySelector(".challenge-scene");
  if (!scene) return;
  let note = scene.querySelector(".mission-note");
  if (!note) {
    note = document.createElement("div");
    note.className = "mission-note";
    note.setAttribute("role", "status");
    scene.appendChild(note);
  }
  note.textContent = message;
  note.hidden = false;
  clearTimeout(_noteTimer);
  _noteTimer = setTimeout(() => { note.hidden = true; }, 1800);
}
