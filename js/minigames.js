// The bonus mini-games and Lucky Catch.


// ─── S2: Mini-games (5 games, Treasure Hunt removed) ─────────────────────────
// ─── Mini-game session plumbing ──────────────────────────────────────────────
// Every mini-game runs open-ended async loops (rock/snowball spawn chains,
// Web Animations onfinish callbacks) that live in their own closure and only
// stop when that closure's own `active` flag is cleared by its end function.
// That was fine while the ONLY way out of a game was finishing it — but the
// skip button lets a child abandon a game mid-flight, leaving the old chain
// running and spawning rocks into the new game's stage (same #miniStage DOM
// node gets reused). `miniGen` is a generation token: every starter takes a
// fresh one, and every loop checks it's still the current generation before
// touching anything. Anything from a previous generation quietly no-ops.
let miniGen = 0;
// Rotation offset for the skip button. Deliberately NOT persisted and NOT
// folded into state.miniGamesPlayed — that field is a lifetime stat feeding
// achievements, so bumping it on a skip would award progress for a game the
// child never actually played.
let miniSkipOffset = 0;
// Detaches whatever the running game hung outside its own DOM nodes.
let _miniCleanup = null;

function stopMiniGame() {
  miniGen++;                       // stop any in-flight spawn loop
  if (miniGameTimer) { clearTimeout(miniGameTimer); miniGameTimer = null; }
  if (_miniCleanup) _miniCleanup();
  _miniCleanup = null;
  // Match Pairs keeps its move counter outside the stage.
  document.querySelectorAll(".pairs-info").forEach(el => el.remove());
}

function startMiniGame() {
  $("miniGame").hidden  = false;
  $("challenge").hidden = true;
  // Same treatment missions already get (P16): hide the map + seal card
  // rather than scrolling past them. scrollIntoView left a sliver of the map
  // above the stage on phones, which both wasted vertical space the game
  // needs and made it ambiguous whether you were still "on the map".
  const heroEl = document.querySelector(".hero");
  if (heroEl) heroEl.hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
  stopMiniGame();
  syncPlayMode();
  const gameIndex = (state.miniGamesPlayed + miniSkipOffset) % 5;
  if      (gameIndex === 0) startCatchFish();
  else if (gameIndex === 1) startFindPenguin();
  else if (gameIndex === 2) startIceSlide();
  else if (gameIndex === 3) startSnowballCatch();
  else                       startMatchPairs();
}

// Single exit path for the mini-game panel. There are three ways out (the
// header button, Android back, and the result screen's Return to Map) and
// each one has to undo everything startMiniGame() did — most importantly
// un-hide `.hero`, or the child lands on a page with no island map at all.
function closeMiniGame() {
  $("miniGame").hidden = true;
  stopMiniGame();
  const heroEl = document.querySelector(".hero");
  if (heroEl) heroEl.hidden = false;
  syncPlayMode();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// "Not feeling this one" — jump straight to the next mini-game without
// finishing or scoring the current one. Deliberately awards nothing: it's an
// escape hatch, not a way to farm the completion rewards.
function skipMiniGame() {
  if (miniGameTimer) { clearTimeout(miniGameTimer); miniGameTimer = null; }
  miniSkipOffset++;
  startMiniGame();
}

// Backgrounds, drawings and Sausage himself are in js/minigames-art.js:
// addMiniScenery(), miniArt(), miniSealHtml(), miniSealReact().

// Puts Sausage on a stage, to watch and to cheer. He never takes a tap.
function addMiniSeal(stage, cls, floor) {
  const spot = document.createElement("div");
  spot.className = `mini-seal-spot ${cls}`;
  spot.innerHTML = (floor ? `<div class="mini-seal-floor">${miniArt(floor)}</div>` : "") + miniSealHtml();
  stage.appendChild(spot);
  return spot;
}

// Only for looks: every fish is worth the same.
const MINI_FISH_COLORS = [["#ffb52e", "#ef7d1a"], ["#ff8f9c", "#d94a68"], ["#ffe15a", "#e3a41c"]];

// Mini-game 1: Catch Fish — fish swim across; catch 5 before they all escape to win
function startCatchFish() {
  $("miniTitle").textContent = t("catchFish_title");
  $("miniText").textContent  = t("catchFish_text");
  const stage = $("miniStage");
  const gen = ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-catchfish";
  addMiniScenery(stage, "catchfish");
  const seal = addMiniSeal(stage, "on-seabed");

  let fishSpeed = 9000; // ms to cross screen (slow)
  const speedBar = document.createElement("div");
  speedBar.className = "mini-speed-bar";
  speedBar.innerHTML = `
    <button class="speed-btn active" data-speed="9000">🐢 ${t("speedSlow")}</button>
    <button class="speed-btn" data-speed="5500">🐟 ${t("speedNormal")}</button>
    <button class="speed-btn" data-speed="3000">⚡ ${t("speedFast")}</button>`;
  stage.appendChild(speedBar);

  const TOTAL = 9;
  let caught   = 0;
  let resolved = 0;   // caught + escaped off-screen
  let finished = false;
  let paid = 0;       // most fish caught in this game: a restart pays none of them twice
  const fishEls = [];

  function finish() {
    if (finished || gen !== miniGen) return;
    finished = true;
    finishMiniGame(caught, "catchfish");
  }

  function spawnAll(speed) {
    if (gen !== miniGen) return;
    fishEls.forEach(f => f.remove());
    fishEls.length = 0;
    caught = 0; resolved = 0; finished = false;

    const stageW = stage.offsetWidth  || 360;
    const stageH = stage.offsetHeight || 260;
    const topMin = 56; // clears the speed-bar (~8px top + its own height)
    const safeH  = Math.max(30, stageH - topMin - 50);

    for (let i = 0; i < TOTAL; i++) {
      const fish = document.createElement("button");
      fish.className = "mini-target";
      fish.innerHTML = miniArt("fish");
      const [body, deep] = MINI_FISH_COLORS[i % MINI_FISH_COLORS.length];
      fish.style.setProperty("--fish", body);
      fish.style.setProperty("--fish-deep", deep);
      fish.style.left = `${-90 - i * 80}px`;
      fish.style.top  = `${topMin + Math.random() * safeH}px`;
      // A fish that starts further left swims that much further and longer, at
      // the same pace, so every one crosses the whole stage.
      const dist = stageW + 140 + i * 80;
      fish.style.setProperty("--swim-dist", `${dist}px`);
      fish.style.setProperty("--swim-dur",  `${Math.round((speed + i * 200) * dist / (stageW + 140))}ms`);
      fish.style.animationDelay = `${i * 0.3}s`;
      fish.setAttribute("aria-label", currentLang === "ru" ? "Поймай эту рыбку" : "Catch this fish");
      // A fish that reaches the far edge without being caught "escapes"
      fish.addEventListener("animationend", () => {
        if (fish.dataset.resolved) return;
        fish.dataset.resolved = "1";
        resolved++;
        miniSealReact(seal, "oops");
        if (resolved >= TOTAL) finish();
      });
      fish.addEventListener("click", () => {
        if (fish.dataset.resolved) return;
        fish.dataset.resolved = "1";
        caught++; resolved++;
        fish.classList.add("caught");
        miniSealReact(seal, "happy");
        playSound("fish");
        if (caught > paid) {
          paid = caught;
          state.fish += 2;
          toast(currentLang === "ru" ? `+2 рыбки! (${caught}/5)` : `+2 fish! (${caught}/5)`);
          renderHeader();
        } else {
          toast(`🐟 ${caught}/5`);
        }
        if (caught >= 5 || resolved >= TOTAL) finish();
      });
      stage.appendChild(fish);
      fishEls.push(fish);
    }
  }

  speedBar.querySelectorAll(".speed-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      speedBar.querySelectorAll(".speed-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      fishSpeed = Number(btn.dataset.speed);
      spawnAll(fishSpeed); // changing speed restarts the round fresh
    });
  });

  // Wait one frame so the stage has real dimensions before placing fish
  requestAnimationFrame(() => spawnAll(fishSpeed));
}

// Mini-game 2: Treasure Hunt — tap the right shell to find coins
function startTreasureHunt() {
  $("miniTitle").textContent = t("treasureHunt_title");
  $("miniText").textContent  = t("treasureHunt_text");
  const stage = $("miniStage");
  ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-treasure";
  addMiniScenery(stage, "treasure");

  const SHELLS = 6;
  const secretIdx = Math.floor(Math.random()*SHELLS);
  let attempts = 0;
  let done = false;

  for (let i=0; i<SHELLS; i++) {
    const shell = document.createElement("button");
    shell.className = "shell-btn";
    shell.setAttribute("aria-label", currentLang === "ru" ? `Ракушка ${i+1}` : `Shell ${i+1}`);
    shell.style.left = `${10+(i%3)*32}%`;
    shell.style.top  = `${i<3 ? 25 : 58}%`;
    shell.innerHTML  = `<svg viewBox="0 0 60 60" aria-hidden="true"><ellipse cx="30" cy="38" rx="22" ry="16" fill="#f4e0bb"/><path d="M10 38 Q30 8 50 38" fill="#e8c98a"/><line x1="30" y1="22" x2="30" y2="54" stroke="#c9a96e" stroke-width="2"/><line x1="15" y1="32" x2="45" y2="32" stroke="#c9a96e" stroke-width="2"/></svg>`;
    shell.addEventListener("click", () => {
      if (done) return;
      attempts++;
      if (i === secretIdx) {
        done = true;
        shell.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="10" y="28" width="40" height="26" rx="5" fill="#ffcb58"/><path d="M8 30 Q30 12 52 30z" fill="#e8a020"/><circle cx="30" cy="36" r="5" fill="#fff4a0"/></svg>`;
        const bonus = Math.max(5, 15-attempts*2);
        state.coins += bonus;
        playSound("coin");
        toast(currentLang === "ru" ? `Сокровище! +${ruN(bonus,"coin")} 🎁` : `Treasure! +${bonus} coins 🎁`);
        renderHeader();
        if (miniGameTimer) clearTimeout(miniGameTimer);
        miniGameTimer = setTimeout(() => finishMiniGame(5, "treasure"), 1200);
      } else {
        shell.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><ellipse cx="30" cy="38" rx="22" ry="16" fill="#d4c4a0"/><text x="30" y="42" text-anchor="middle" font-size="18">❌</text></svg>`;
        shell.disabled = true;
        // Count remaining enabled shells — if only the treasure one is left, reveal it
        const remaining = stage.querySelectorAll(".shell-btn:not(:disabled)").length;
        if (remaining <= 1 && !done) {
          done = true;
          // Auto-reveal the treasure shell
          const treasureShell = stage.querySelectorAll(".shell-btn:not(:disabled)")[0];
          if (treasureShell) {
            treasureShell.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="10" y="28" width="40" height="26" rx="5" fill="#ffcb58"/><path d="M8 30 Q30 12 52 30z" fill="#e8a020"/><circle cx="30" cy="36" r="5" fill="#fff4a0"/></svg>`;
            treasureShell.disabled = true;
          }
          const bonus = 3;
          state.coins += bonus;
          playSound("coin");
          toast(currentLang === "ru" ? `Нашлось! +${ruN(bonus,"coin")} 🎁` : `Found it! +${bonus} coins 🎁`);
          renderHeader();
          if (miniGameTimer) clearTimeout(miniGameTimer);
          miniGameTimer = setTimeout(() => finishMiniGame(3, "treasure"), 1400);
        }
      }
    });
    stage.appendChild(shell);
  }
  miniGameTimer = setTimeout(() => { if (!done) finishMiniGame(0, "treasure"); }, 18000);
}

// Mini-game 3: Find the Penguin — solve a problem, tap the iceberg with the right answer
// Difficulty -> topic pools. "Обычно" (normal) matches the old fixed mix;
// easy drops multiply/divide, hard drops the addition topics and adds
// missing-number problems.
const PENGUIN_DIFFICULTY_TOPICS = {
  easy:   ["add10","sub20"],
  normal: ["add20","sub20","multiply"],
  hard:   ["multiply","divide","missing"]
};
const PENGUIN_ROUNDS = 5;
// Optional per-round countdown — off by default (see roadmap note: rushing
// hurts a skill still being formed). Long enough that reading + solving a
// hard-difficulty problem isn't itself the challenge.
const PENGUIN_TIMER_SECONDS = 15;

// initialDifficulty/initialTimerOn carry the child's choices across the
// restart either toggle triggers — same contract as startSnowballCatch's
// initialSpeed (closure variables would snap back to defaults instead).
function startFindPenguin(initialDifficulty, initialTimerOn) {
  $("miniTitle").textContent = t("findPenguin_title");
  $("miniText").textContent  = t("findPenguin_text");
  const stage = $("miniStage");
  const gen = ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-penguin";
  addMiniScenery(stage, "penguin");
  const seal = addMiniSeal(stage, "on-floe", "seal-floe");

  const difficulty = PENGUIN_DIFFICULTY_TOPICS[initialDifficulty] ? initialDifficulty : "normal";
  const timerOn = !!initialTimerOn;

  // The HUD (difficulty bar, round counter, timer, problem) is laid out in
  // normal flow (.penguin-hud), NOT absolute-positioned pixel offsets —
  // this game has more top-of-stage chrome than any other mini-game
  // (Ice Slide/Snowball never combine a full difficulty bar with corner
  // chips), and RU labels ("Полегче"/"Обычно"/"Посложнее") plus longer
  // problem text (missing-number, 3-digit results) genuinely don't all fit
  // one absolute-positioned row on a narrow phone — verified by measuring
  // real rendered widths, not guessed. Flow layout adapts to any
  // width/text length automatically instead of needing new hardcoded
  // offsets every time content gets longer.
  const hud = document.createElement("div");
  hud.className = "penguin-hud";
  stage.appendChild(hud);

  const diffBar = document.createElement("div");
  diffBar.className = "mini-speed-bar";
  diffBar.innerHTML = [
    ["easy",   "🐣", t("penguinDiffEasy")],
    ["normal", "🐧", t("penguinDiffNormal")],
    ["hard",   "🦈", t("penguinDiffHard")]
  ].map(([key,icon,label]) => `<button class="speed-btn${key === difficulty ? " active" : ""}" data-diff="${key}">${icon} ${label}</button>`).join("");
  hud.appendChild(diffBar);
  diffBar.querySelectorAll(".speed-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.dataset.diff === difficulty) return;
      startFindPenguin(btn.dataset.diff, timerOn);
    });
  });

  const hudRow2 = document.createElement("div");
  hudRow2.className = "penguin-hud-row2";
  hud.appendChild(hudRow2);

  // Doubles as the toggle (tap to switch) and, once on, the live countdown.
  const timerEl = document.createElement("button");
  timerEl.type = "button";
  timerEl.className = "penguin-timer" + (timerOn ? " active" : "");
  timerEl.setAttribute("aria-pressed", timerOn);
  timerEl.setAttribute("aria-label", t("penguinTimerToggle"));
  timerEl.textContent = "⏱";
  timerEl.addEventListener("click", () => startFindPenguin(difficulty, !timerOn));
  hudRow2.appendChild(timerEl);

  const problemEl = document.createElement("div");
  problemEl.className = "penguin-problem";
  hudRow2.appendChild(problemEl);

  const scoreEl = document.createElement("div");
  scoreEl.className = "slide-score";
  hudRow2.appendChild(scoreEl);

  let roundIdx     = 0; // rounds completed so far
  let correctTotal = 0;

  function nextRound() {
    if (gen !== miniGen) return;
    if (roundIdx >= PENGUIN_ROUNDS) {
      finishMiniGame(correctTotal, "penguin");
      return;
    }
    scoreEl.textContent = t("findPenguin_progress").replace("{n}", roundIdx+1).replace("{total}", PENGUIN_ROUNDS);
    stage.querySelectorAll(".iceberg-btn").forEach(b => b.remove());

    const topic   = chooseTopic(PENGUIN_DIFFICULTY_TOPICS[difficulty]);
    const problem = generateProblem(topic);
    problemEl.textContent = problem.text;

    // Build 4 distinct wrong numbers alongside the correct answer
    let spread  = problem.answer < 10 ? 2 : problem.answer < 30 ? 4 : problem.answer < 100 ? 10 : 20;
    const wrong = [...wrongAnswers(problem)];
    let attempts = 0;
    while (wrong.length < 4 && attempts < 80) {
      attempts++;
      if (attempts % 15 === 0) spread += 3; // widen the search if small numbers run out of room
      const offset = Math.floor(Math.random()*(spread*2+1)) - spread || (Math.random()<.5?-1:1);
      const v = Math.max(0, problem.answer + offset);
      if (v !== problem.answer && !wrong.includes(v)) wrong.push(v);
    }
    const values    = shuffle([problem.answer, ...wrong.slice(0,4)]);
    const secretIdx = values.indexOf(problem.answer);

    let done = false;
    let countdownInterval = null;
    const clearCountdown = () => { if (countdownInterval) { clearInterval(countdownInterval); countdownInterval = null; } };

    const endRound = (correct, berg) => {
      if (done || gen !== miniGen) return;
      done = true;
      clearCountdown();
      if (miniGameTimer) clearTimeout(miniGameTimer);
      if (berg) {
        berg.querySelector(".iceberg-number")?.remove();
        berg.innerHTML += `<div class="penguin-found">${animalSvg(1)}</div>`;
      }
      if (correct) {
        correctTotal++;
        state.fish += 2;
        playSound("correct");
        react("excited");
      } else {
        playSound("wrong");
      }
      miniSealReact(seal, correct ? "happy" : "oops");
      renderHeader();
      roundIdx++;
      miniGameTimer = setTimeout(() => { if (gen === miniGen) nextRound(); }, berg ? 1200 : 400);
    };

    // Five in one row need about 500px; a narrower stage gets rows of 3 and 2.
    const narrow = (stage.clientWidth || 360) < 500;
    let answerBerg = null;    // shown when the time runs out
    values.forEach((val, i) => {
      const berg = document.createElement("button");
      berg.className = "iceberg-btn";
      berg.setAttribute("aria-label", currentLang === "ru" ? `Айсберг с числом ${val}` : `Iceberg showing ${val}`);
      berg.style.left   = narrow ? `calc(${[18,50,82,34,66][i]}% - 45px)` : `${8+(i*18)}%`;
      // The rows are 60px apart: room for the penguin over a lower iceberg.
      berg.style.bottom = narrow ? `calc(${6+Math.random()*3}% + ${i < 3 ? 140 : 0}px)` : `${25+Math.random()*15}%`;
      berg.innerHTML = `${miniArt("iceberg")}<span class="iceberg-number">${val}</span>`;
      berg.addEventListener("click", () => {
        if (done || gen !== miniGen) return;
        if (i === secretIdx) {
          endRound(true, berg);
        } else {
          berg.style.opacity = ".45";
          berg.disabled = true;
          miniSealReact(seal, "oops");
          playSound("wrong");
          const remaining = stage.querySelectorAll(".iceberg-btn:not(:disabled)");
          if (remaining.length <= 1) endRound(false, remaining[0] || null);
        }
      });
      stage.appendChild(berg);
      if (i === secretIdx) answerBerg = berg;
    });

    if (miniGameTimer) clearTimeout(miniGameTimer);
    if (timerOn) {
      let secondsLeft = PENGUIN_TIMER_SECONDS;
      timerEl.classList.remove("urgent");
      timerEl.textContent = `⏱ ${secondsLeft}`;
      countdownInterval = setInterval(() => {
        if (done || gen !== miniGen) { clearCountdown(); return; }
        secondsLeft--;
        timerEl.textContent = `⏱ ${secondsLeft}`;
        timerEl.classList.toggle("urgent", secondsLeft <= 5);
        if (secondsLeft <= 0) endRound(false, answerBerg);
      }, 1000);
      _miniCleanup = clearCountdown;
      // Safety net in case the tab is backgrounded and setInterval stalls —
      // same guard pattern as the always-on 30s fallback below.
      miniGameTimer = setTimeout(() => endRound(false, answerBerg), (PENGUIN_TIMER_SECONDS + 3) * 1000);
    } else {
      timerEl.textContent = "⏱";     // no countdown shown, so none runs
    }
  }

  nextRound();
}

// ─── P14: Lucky Catch — fish-gated math bonus game (the main fish sink) ──────
// Distinct from the free 5-game mini-game rotation above: this one costs
// fish to play, so it's the deliberate "save up and spend" loop the
// economy redesign needed. One question per round; 4 fish swim by, one
// carries the correct answer. Tapping the right one starts a brief
// auto-resolving "reeling in" beat (no need to hold a finger down — more
// forgiving for younger/less precise touch input) before paying out.
// Payout is coins/stars-weighted with only a small fish trickle back, so
// each round is a net fish sink even on success.
const LUCKY_CATCH_COST = 15;
let _luckyCatchResolved = false;
// Which round is on screen. A delayed step of a round that was closed does nothing.
let _luckyRound = 0;
function luckyLater(fn, ms) {
  const round = _luckyRound;
  setTimeout(() => { if (round === _luckyRound) fn(); }, ms);
}

function canAffordLuckyCatch() { return state.fish >= LUCKY_CATCH_COST; }

function openLuckyCatchEntry() {
  if (!canAffordLuckyCatch()) {
    toast(currentLang === "ru"
      ? `Нужно ${LUCKY_CATCH_COST} 🐟 — у тебя ${state.fish}.`
      : `You need ${LUCKY_CATCH_COST} 🐟 — you have ${state.fish}.`);
    return;
  }
  state.fish -= LUCKY_CATCH_COST;
  renderHeader();
  renderTown();
  save();
  startLuckyCatch();
}

function startLuckyCatch() {
  const modal = $("luckyCatchModal");
  if (!modal) return;
  modal.hidden = false;
  syncMusic();
  _luckyCatchResolved = false;
  _luckyRound++;

  // Pull the topic from everything unlocked so far, reusing the same
  // weakness-weighted picker the adaptive world already uses, so this
  // bonus round is levelled to where the player actually is.
  const unlockedTopics = [...new Set(worlds.slice(0, state.unlockedWorld+1).flatMap(w => w.topics))]
    .filter(tp => tp !== "adaptive");
  const topic   = chooseTopic(unlockedTopics.length ? unlockedTopics : ["add10"]);
  const problem = generateProblem(topic);

  $("luckyCatchProblem").textContent = problem.text;
  const resultEl = $("luckyCatchResult");
  resultEl.hidden = true;
  resultEl.textContent = "";

  const stage = $("luckyCatchStage");
  stage.innerHTML = "";
  addMiniScenery(stage, "lucky");
  addMiniSeal(stage, "on-ledge", "ledge").innerHTML += `<div class="lucky-rod">${miniArt("rod")}</div>`;
  const stageW  = stage.offsetWidth || 320;
  const choices = shuffle([problem.answer, ...wrongAnswers(problem)]);

  const labels  = problem.optionLabels; // fraction comparing: the fraction, not its code
  choices.forEach((val, i) => {
    const label = labels ? labels[val] : val;
    const fish = document.createElement("button");
    fish.className = String(label).length > 3 ? "lucky-fish word" : "lucky-fish";
    fish.innerHTML = miniArt("fish") + `<span class="lucky-fish-num">${label}</span>`;
    fish.style.setProperty("--row", i);
    fish.style.setProperty("--swim-dist", `${stageW + 140}px`);
    fish.style.setProperty("--swim-dur", `${4200 + i * 500}ms`);
    fish.style.animationDelay = `${i * 0.35}s`;
    fish.dataset.correct = (val === problem.answer) ? "1" : "0";
    fish.setAttribute("aria-label", `${t("catchFishWith")} ${label}`);
    fish.addEventListener("animationend", () => {
      if (fish.dataset.resolved) return;
      fish.dataset.resolved = "1";
      fish.remove();
      checkLuckyCatchAllGone();
    });
    fish.addEventListener("click", () => handleLuckyCatchTap(fish));
    stage.appendChild(fish);
  });
}

function handleLuckyCatchTap(fishEl) {
  if (_luckyCatchResolved || fishEl.dataset.resolved) return;
  if (fishEl.dataset.correct === "1") {
    fishEl.dataset.resolved = "1";
    _luckyCatchResolved = true;
    fishEl.classList.add("hooked");
    playSound("fish");
    // Paid on the tap: closing while the fish is reeled in loses nothing.
    state.coins += 8;
    state.stars += 3;
    state.fish  += 3; // small trickle-back — still a net sink vs the 15-fish entry
    save(true);
    renderHeader();
    luckyLater(() => finishLuckyCatch(true), 650);
  } else {
    fishEl.dataset.resolved = "1";
    fishEl.classList.add("escaped");
    playSound("wrong");
    react("sad");
    luckyLater(() => { fishEl.remove(); checkLuckyCatchAllGone(); }, 260);
  }
}

function checkLuckyCatchAllGone() {
  if (_luckyCatchResolved) return;
  const stage = $("luckyCatchStage");
  if (stage && !stage.querySelector(".lucky-fish")) finishLuckyCatch(false);
}

function finishLuckyCatch(success) {
  _luckyCatchResolved = true;
  miniSealReact($("luckyCatchStage"), success ? "happy" : "oops");
  const resultEl = $("luckyCatchResult");
  if (success) {
    playSound("perfect");
    confetti();
    react("excited");
    resultEl.textContent = currentLang === "ru"
      ? "Отличный улов! +8 монет, +3 ⭐, +3 🐟"
      : "Great catch! +8 coins, +3 ⭐, +3 fish";
  } else {
    playSound("wrong");
    react("sad");
    resultEl.textContent = currentLang === "ru"
      ? "Рыба ушла — повезёт в следующий раз!"
      : "It got away — better luck next time!";
  }
  resultEl.hidden = false;
  checkAchievements();
  save();
  renderAll();
  luckyLater(closeLuckyCatch, 2200);
}

function closeLuckyCatch() {
  _luckyRound++;
  const modal = $("luckyCatchModal");
  if (modal) modal.hidden = true;
  syncMusic();
  const stage = $("luckyCatchStage");
  if (stage) stage.innerHTML = "";
}

function finishMiniGame(caught, type) {
  if ($("miniGame").hidden) return;
  // The round is over: nothing it still has pending may draw on the result card
  // (Catch Fish places its fish a frame after it starts).
  stopMiniGame();
  state.miniGamesPlayed++;
  state.coins += Math.min(caught, 5);
  if (caught >= 5) {
    state.stars += 2;
    react("victory");
    playSound("level");
  }
  save();

  // Show result overlay inside mini-game instead of hiding it.
  // The class has to be reset, not just the innerHTML: each starter stamps its
  // own layout onto the shared #miniStage node, and Match Pairs' is a 4-column
  // CSS grid. Leaving it in place made the result card a grid item, so "Well
  // done!" rendered pinned to the left quarter of the stage instead of centred.
  const stage = $("miniStage");
  stage.className = "mini-stage mini-result-stage";
  const isRu = currentLang === "ru";
  const resultMsg = caught >= 5 ? t("miniWellDone") : t("miniGoodEffort");
  const coinsBit  = isRu
    ? `+${ruN(Math.min(caught,5),"coin")}${caught >= 5 ? " и +2 звезды!" : ""}`
    : `+${Math.min(caught,5)} coins${caught >= 5 ? " and +2 stars earned!" : ""}`;
  stage.innerHTML = `
    <div class="mini-result">
      <div class="mini-result-icon">${miniSealHtml()}</div>
      <div class="mini-result-msg">${resultMsg}</div>
      <div class="mini-result-sub">${coinsBit}</div>
      <div class="mini-result-btns">
        <button class="secondary mini-retry-btn">🔁 ${t("miniPlayAgain")}</button>
        <button class="primary mini-play-again-btn">${t("miniNextGame")} 🎮</button>
        <button class="secondary mini-map-btn">${t("miniReturnMap")} 🗺️</button>
      </div>
    </div>`;
  if (caught >= 5) miniSealReact(stage.querySelector(".mini-result-icon"), "happy");
  stage.querySelector(".mini-retry-btn").addEventListener("click", () => {
    const starters = {
      catchfish: startCatchFish, treasure: startTreasureHunt, penguin: startFindPenguin,
      slide: startIceSlide, snowball: startSnowballCatch, pairs: startMatchPairs
    };
    (starters[type] || startMiniGame)();
  });
  stage.querySelector(".mini-play-again-btn").addEventListener("click", () => {
    startMiniGame();
  });
  stage.querySelector(".mini-map-btn").addEventListener("click", () => {
    closeMiniGame();
    renderAll();
  });
  renderHeader();
}

// ─── S2: Mini-game 4 — Ice Slide: tap LEFT/RIGHT to dodge rocks ──────────────
// The seal as drawn: ovals just inside its outline, [x, y, rx, ry] in the
// 260×220 units of #sausage-body. The empty corners of the picture and the
// whiskers are not the seal. Redraw these if the seal art changes.
const SLIDE_SEAL_BODY = [
  [ 79,  65, 38, 42],   // head
  [ 96, 130, 46, 48],   // chest
  [146, 143, 46, 33],   // back
  [216, 150, 19,  8],   // tail
  [ 87, 183, 20, 11],   // near flipper
  [ 36, 172, 17,  8],   // far flipper
];
// The rock counts a little smaller than drawn: a graze goes to the child.
const SLIDE_ROCK_SOFT = 0.8;
// What he leans about, in parts of his picture: transform-origin of
// .slide-seal .mini-seal in css/minigames.css.
const SLIDE_LEAN_PIVOT = [0.46, 0.9];

// Does the drawn rock touch the drawn seal? Both arguments are on-screen boxes:
// the rock's and the seal <svg>'s.
// `tilt` is how far he leans at that moment, in radians.
function slideRockHits(rock, seal, tilt = 0) {
  if (!rock.width || !seal.width) return false;   // not laid out
  const sx = seal.width / 260, sy = seal.height / 220;
  const a = rock.width / 2 * SLIDE_ROCK_SOFT, b = rock.height / 2 * SLIDE_ROCK_SOFT;
  let cx = rock.left + rock.width / 2, cy = rock.top + rock.height / 2;
  if (tilt) {
    // He leans about SLIDE_LEAN_PIVOT: turn the rock back by as much instead.
    const px = seal.left + seal.width * SLIDE_LEAN_PIVOT[0], py = seal.top + seal.height * SLIDE_LEAN_PIVOT[1];
    const x = cx - px, y = cy - py, c = Math.cos(tilt), s = Math.sin(tilt);
    cx = px + x * c + y * s; cy = py - x * s + y * c;
  }
  return SLIDE_SEAL_BODY.some(([x, y, rx, ry]) => {
    const dx = (cx - seal.left - x * sx) / (rx * sx + a);
    const dy = (cy - seal.top  - y * sy) / (ry * sy + b);
    return dx * dx + dy * dy < 1;
  });
}

function startIceSlide() {
  $("miniTitle").textContent = t("minigame_slide_title");
  $("miniText").textContent  = t("minigame_slide_text");
  const stage = $("miniStage");
  const gen = ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-slide";
  addMiniScenery(stage, "slide");

  let pos = 50; // seal x% position
  let score = 0;
  let missed = 0;
  let active = true;
  const ROCKS = 12;
  const LIVES = 2; // was an invisible 3 — see the hearts row below
  let rocksDone = 0;

  // Seal on slide. Was 60px, which on a phone made both the seal and the
  // rocks read as small specks in a large empty stage.
  const sealEl = document.createElement("div");
  sealEl.className = "slide-seal";
  sealEl.style.left = pos + "%";
  // The empty svg is his box, upright and still: hits are measured from it, and
  // the drawing inside may lean and hop.
  sealEl.innerHTML = `<svg class="slide-seal-box" viewBox="0 0 260 220"></svg>${miniSealHtml()}`;
  stage.appendChild(sealEl);
  const sealArt = sealEl.querySelector("svg"), sealRig = sealEl.querySelector(".mini-seal");
  const sealTilt = () => {
    const m = /^matrix\(([^,]+),([^,]+)/.exec(window.getComputedStyle?.(sealRig)?.transform || "");
    return m ? Math.atan2(+m[2], +m[1]) : 0;
  };
  let leanTimer = 0;
  const lean = side => {
    clearTimeout(leanTimer);
    sealEl.classList.remove("lean-left", "lean-right");
    sealEl.classList.add(side);
    leanTimer = setTimeout(() => sealEl.classList.remove(side), 240);
  };

  // Score display
  const scoreEl = document.createElement("div");
  scoreEl.className = "slide-score";
  scoreEl.textContent = `${t("miniDodged")}: 0`;
  stage.appendChild(scoreEl);

  // Lives. `missed` used to be a purely internal counter — the child got no
  // warning before the game ended, so a loss felt arbitrary. Hearts make the
  // stake visible on every hit, which is also what makes 2 lives readable as
  // a rule rather than as a bug.
  const livesEl = document.createElement("div");
  livesEl.className = "slide-lives";
  const renderLives = () => {
    livesEl.textContent = "❤️".repeat(Math.max(0, LIVES - missed)) + "🤍".repeat(Math.min(missed, LIVES));
  };
  renderLives();
  stage.appendChild(livesEl);

  // Left / Right buttons
  const btnWrap = document.createElement("div");
  btnWrap.className = "slide-controls";
  btnWrap.innerHTML = `<button class="slide-btn" id="slideLeft">← ${t("left")}</button><button class="slide-btn" id="slideRight">${t("right")} →</button>`;
  stage.appendChild(btnWrap);

  // Step widened 18%->22% to stay ahead of the bigger sprites: a single tap has
  // to still be enough to get out from under a rock.
  const moveLeft  = () => { if (!active) return; pos = Math.max(10, pos-22); sealEl.style.left = pos+"%"; lean("lean-left"); };
  const moveRight = () => { if (!active) return; pos = Math.min(90, pos+22); sealEl.style.left = pos+"%"; lean("lean-right"); };
  // The seal moves as the finger lands. A click with no pointer behind it
  // (Enter or Space on the button) has detail 0 and still moves it.
  [["#slideLeft", moveLeft], ["#slideRight", moveRight]].forEach(([id, move]) => {
    const btn = btnWrap.querySelector(id);
    btn.addEventListener("pointerdown", e => { if (!e.button) move(); });
    btn.addEventListener("click", e => { if (!e?.detail) move(); });
  });
  // keyboard
  const keyHandler = e => {
    if (e.key==="ArrowLeft")  moveLeft();
    if (e.key==="ArrowRight") moveRight();
  };
  document.addEventListener("keydown", keyHandler);
  _miniCleanup = () => { active = false; document.removeEventListener("keydown", keyHandler); };

  // Spawn rocks from top
  function spawnRock() {
    if (!active || gen !== miniGen) return;
    const rock = document.createElement("div");
    rock.className = "slide-rock";
    const rockX = 10 + Math.random()*80;
    const scale = 0.9 + Math.random()*0.45; // size variety: some rocks are noticeably bigger
    rock.style.width  = Math.round(62*scale) + "px";
    rock.style.height = Math.round(54*scale) + "px";
    rock.style.left = rockX+"%";
    rock.style.top  = "-40px";
    rock.innerHTML = miniArt("rock");
    stage.appendChild(rock);
    rocksDone++;

    const fall = rock.animate(
      [{ top:"-40px" }, { top: stage.offsetHeight+"px" }],
      { duration: 1600 - Math.min(score*40,800), easing:"linear" }
    );
    // A rock is judged once: a hit the moment the two pictures touch, or a dodge
    // when it reaches the bottom untouched.
    let judged = false;
    const judge = hit => {
      if (judged || !active || gen !== miniGen) return;
      judged = true;
      if (hit) {
        missed++;
        renderLives();
        // Stopped where it struck, and on top of the seal, so the child sees why.
        fall.pause();
        rock.style.zIndex = "4";
        rock.classList.add("rock-hit");
        playSound("wrong");
        miniSealReact(sealEl, "oops");
        setTimeout(() => rock.remove(), 300);
      } else {
        score++;
        scoreEl.textContent = `${t("miniDodged")}: ${score}`;
        state.fish++;
        renderHeader();
        miniSealReact(sealEl, "happy");
        rock.remove();
      }
      if (missed >= LIVES || rocksDone >= ROCKS) {
        endSlide(missed >= LIVES);
      } else {
        setTimeout(spawnRock, 500+Math.random()*600);
      }
    };
    // Read every frame from what is on screen, so the fall, the seal's glide
    // (`transition: left`) and any stage size are all accounted for.
    const watch = () => {
      if (judged || !active || gen !== miniGen) return;
      if (slideRockHits(rock.getBoundingClientRect(), sealArt.getBoundingClientRect(), sealTilt())) judge(true);
      else requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
    fall.onfinish = () => judge(false);
  }

  function endSlide(outOfLives) {
    if (!active) return;
    active = false;
    document.removeEventListener("keydown", keyHandler);
    const won = score >= 6 && !outOfLives;
    if (won) {
      toast(`${t("miniDodged")}: ${score} 🎉`);   // the reward is on the result card
    } else if (outOfLives) {
      toast(`${t("miniSlideOut")} 🪨`);
    } else {
      toast(`${t("miniSlideTry").replace("{n}", score)} 🧊`);
    }
    if (miniGameTimer) clearTimeout(miniGameTimer);
    miniGameTimer = setTimeout(() => { if (gen === miniGen) finishMiniGame(won ? 5 : 2, "slide"); }, 1000);
  }

  setTimeout(spawnRock, 600);
  miniGameTimer = setTimeout(() => { if (active) endSlide(false); }, 22000);
}

// ─── S2: Mini-game 5 — Snowball Catch: swipe bucket to catch snowballs ────────
// initialSpeed carries the child's speed choice across the restart that a
// speed change triggers — without it, picking "Fast" would immediately snap
// the selector back to the default.
function startSnowballCatch(initialSpeed, alreadyPaid) {
  $("miniTitle").textContent = t("minigame_snow_title");
  $("miniText").textContent  = t("minigame_snow_text");
  const stage = $("miniStage");
  const gen = ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-snowball";
  addMiniScenery(stage, "snowball");

  let bucketX = 50;
  let caught = 0;
  let missed = 0;
  let active = true;
  const TOTAL = 14;
  let spawned = 0;
  let paid = alreadyPaid || 0;   // fish already given in this game, across restarts
  // Fall time for the first snowball. Was a fixed 1200ms accelerating to
  // 600ms, which is genuinely hard for a 6-year-old — same problem Catch Fish
  // already solved with a speed selector, so this reuses that exact control
  // and likewise defaults to the SLOWEST setting.
  let ballSpeed = initialSpeed || 2400;

  const speedBar = document.createElement("div");
  speedBar.className = "mini-speed-bar";
  speedBar.innerHTML = [[2400,"🐢",t("speedSlow")],[1700,"❄️",t("speedNormal")],[1150,"⚡",t("speedFast")]]
    .map(([ms,icon,label]) => `<button class="speed-btn${ms === ballSpeed ? " active" : ""}" data-speed="${ms}">${icon} ${label}</button>`)
    .join("");
  stage.appendChild(speedBar);

  // Bucket
  const bucket = document.createElement("div");
  bucket.className = "snow-bucket";
  bucket.style.left = bucketX+"%";
  // Sausage holds it and stands on the side with more room, clear of the rim.
  // The catch is measured from .snow-bucket itself: the pail is drawn to its edges.
  bucket.innerHTML = `<div class="snow-holder">${miniSealHtml()}</div>
    <div class="snow-pail">${miniArt("bucket")}</div><div class="snow-holder snow-paw">${miniArt("paw")}</div>`;
  stage.appendChild(bucket);

  // Score
  const goal = Math.ceil(TOTAL*0.6);
  const scoreEl = document.createElement("div");
  scoreEl.className = "slide-score";
  scoreEl.textContent = `${t("miniCaught")}: 0/${goal}`;
  stage.appendChild(scoreEl);

  // Drag / click to move bucket
  const moveBucket = e => {
    if (!active) return;
    const rect = stage.getBoundingClientRect();
    bucketX = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width)*100));
    bucket.style.left = bucketX+"%";
    if (bucketX > 58) bucket.classList.add("held-left");
    if (bucketX < 42) bucket.classList.remove("held-left");
  };
  stage.addEventListener("pointermove", moveBucket);
  stage.addEventListener("click", moveBucket);
  // The stage node is shared by all games, so its listeners must come off.
  _miniCleanup = () => {
    active = false;
    stage.removeEventListener("pointermove", moveBucket);
    stage.removeEventListener("click", moveBucket);
  };

  function spawnBall() {
    if (!active || spawned >= TOTAL || gen !== miniGen) return;
    spawned++;
    const ball = document.createElement("div");
    ball.className = "snow-ball";
    const ballX = 8 + Math.random()*84;
    ball.style.left = ballX+"%";
    ball.style.top  = "-20px";
    ball.innerHTML = miniArt("snowball");
    stage.appendChild(ball);

    // Ramp softened too (was -50ms per catch capped at -600): on top of a
    // faster base that made the back half of a round much harder than the
    // front, which reads as the game "breaking" rather than getting harder.
    const dur = Math.max(700, ballSpeed - Math.min(caught*35, 420));
    // The catch is judged with the ball's middle on the bucket's rim (the bucket
    // is 38px tall, 16px off the floor); a missed ball falls on to the floor.
    const floorTop = stage.clientHeight-26;
    const landTop  = stage.clientHeight - 16 - 38 - 13;
    const pace = (floorTop + 20) / dur;   // px per ms, as before
    const anim = ball.animate(
      [{ top:"-20px" }, { top: landTop+"px" }],
      { duration: (landTop + 20) / pace || dur, easing:"linear", fill: "forwards" }
    );
    anim.onfinish = () => {
      if (!active || gen !== miniGen) return;
      // Caught when the drawn ball is at least touching the drawn bucket.
      const b = ball.getBoundingClientRect(), c = bucket.getBoundingClientRect();
      if (Math.abs((b.left + b.width/2) - (c.left + c.width/2)) <= (b.width + c.width) / 2) {
        caught++;
        if (caught > paid) { paid = caught; state.fish++; }
        playSound("coin");
        scoreEl.textContent = `${t("miniCaught")}: ${caught}/${goal}`;
        renderHeader();
        // Drop the ball into the bucket so the catch is unmistakable
        const bucketTop = stage.offsetHeight - 16 - 26;
        ball.animate(
          [
            { left: ballX+"%", top: landTop+"px", opacity: 1 },
            { left: bucketX+"%", top: bucketTop+"px", opacity: 0.6 }
          ],
          { duration: 160, easing: "ease-in", fill: "forwards" }
        );
        ball.classList.add("ball-caught");
        bucket.classList.add("bucket-catch");
        miniSealReact(bucket, "happy");
        setTimeout(() => bucket.classList.remove("bucket-catch"), 220);
        setTimeout(() => ball.remove(), 170);
      } else {
        missed++;
        miniSealReact(bucket, "oops");
        ball.classList.add("ball-missed");
        ball.animate([{ top: landTop+"px" }, { top: floorTop+"px" }],
          { duration: (floorTop - landTop) / pace || 0, easing: "linear", fill: "forwards" });
        setTimeout(() => ball.remove(), 200);
      }
      const remaining = TOTAL - caught - missed;   // not landed yet, in the air or to come
      if (remaining === 0 || (missed > TOTAL*0.5 && goal - caught > remaining)) {
        endSnow();
      } else {
        setTimeout(spawnBall, 300+Math.random()*500);
      }
    };
  }

  function endSnow() {
    if (!active) return;
    active = false;
    const won = caught >= goal;
    if (won) {
      toast(`${t("miniCaught")}: ${caught} 🎉`);
    } else {
      toast(`${t("miniSnowTry").replace("{n}", caught)} ❄️`);
    }
    if (miniGameTimer) clearTimeout(miniGameTimer);
    miniGameTimer = setTimeout(() => { if (gen === miniGen) finishMiniGame(won ? 5 : 1, "snowball"); }, 900);
  }

  // Changing speed restarts the round fresh, same contract as Catch Fish.
  speedBar.querySelectorAll(".speed-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      speedBar.querySelectorAll(".speed-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      stopMiniGame();
      startSnowballCatch(Number(btn.dataset.speed), paid);
    });
  });

  for (let i=0; i<3; i++) setTimeout(spawnBall, i*400+300);
  miniGameTimer = setTimeout(() => { if (active) endSnow(); }, 24000);
}

// ─── S6: Mini-game 6 — Match Pairs: a problem and its answer ─────────────────
const PAIRS_COUNT = 8;

// A problem short enough for a card, or null: "7 × 8", "13 + ☐ = 20". Word
// problems, patterns and fraction comparing do not fit and are passed over.
function pairText(problem) {
  const text = problem.text.replace(/\s*=\s*\?$/, "").trim();
  return problem.optionLabels || text.length > 13 ? null : text;
}

// Eight problems from the child's own generators, on the topics of the newest
// islands open to them (the school year picked at the start opens the first
// ones). No two share an answer, so every problem has exactly one pair.
function makePairs() {
  const open = worlds.slice(Math.max(0, state.unlockedWorld - 2), state.unlockedWorld + 1)
    .flatMap(w => w.topics).filter(tp => tp !== "adaptive");
  const topics = open.length ? [...new Set(open)] : ["add20"];
  const byAnswer = new Map();
  for (let i = 0; i < 400 && byAnswer.size < PAIRS_COUNT; i++) {
    const problem = generateProblem(chooseTopic(topics)), text = pairText(problem);
    if (text && !byAnswer.has(problem.answer)) byAnswer.set(problem.answer, text);
  }
  // The dice may run dry on a narrow topic; the board is full all the same.
  for (let n = 2; byAnswer.size < PAIRS_COUNT; n++) if (!byAnswer.has(n)) byAnswer.set(n, `${n - 1} + 1`);
  return [...byAnswer].map(([answer, text]) => ({ text, answer }));
}

// What is on a card. A long problem takes two lines, broken before "=" or its
// last sign, never inside a number.
function pairFace(kind, value) {
  const text = String(value);
  if (kind === "answer") return `<span class="pairs-face"><b class="${text.length > 2 ? "small" : ""}">${text}</b></span>`;
  const cut = text.length > 8 ? (text.includes(" = ") ? text.lastIndexOf(" = ") : text.search(/ [+\-×÷] [^+\-×÷]*$/)) : -1;
  const lines = cut > 0 ? [text.slice(0, cut), text.slice(cut + 1)] : [text];
  const longest = Math.max(...lines.map(l => l.length));
  return `<span class="pairs-face ${longest > 7 ? "tiny" : longest > 5 ? "small" : ""}">${lines.map(l => `<span>${l}</span>`).join("")}</span>`;
}

function startMatchPairs() {
  $("miniTitle").textContent = t("matchPairs_title");
  $("miniText").textContent  = t("matchPairs_text");
  const stage = $("miniStage");
  const gen = ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-pairs";
  addMiniScenery(stage, "pairs");
  // The counter lives OUTSIDE the stage (stage is the card grid), so clearing
  // stage.innerHTML doesn't remove it.
  document.querySelectorAll(".pairs-info").forEach(el => el.remove());

  const deck = shuffle(makePairs().flatMap((p, pair) => [
    { pair, kind: "problem", value: p.text }, { pair, kind: "answer", value: p.answer }]));

  let flipped   = [];   // indices of currently face-up (unmatched) cards
  let matched   = 0;
  let moves     = 0;
  let locked    = false;
  const cards   = [];

  const infoEl = document.createElement("div");
  infoEl.className = "pairs-info";
  infoEl.innerHTML = `${miniSealHtml()}<span class="pairs-found"></span><span class="pairs-moves"></span>`;
  const foundEl = infoEl.querySelector(".pairs-found"), movesEl = infoEl.querySelector(".pairs-moves");
  const renderInfo = () => {
    foundEl.textContent = `${t("matchPairs_found")}: ${matched}/${PAIRS_COUNT}`;
    movesEl.textContent = `${t("matchPairs_moves")}: ${moves}`;
  };
  renderInfo();
  stage.before(infoEl);    // insert before the stage grid

  deck.forEach(({ pair, kind, value }, idx) => {
    const card = document.createElement("button");
    card.className = `pairs-card is-${kind}`;
    card.dataset.pair = pair;
    card.dataset.kind = kind;
    const name = `${t("cardLabel")} ${idx+1}, ${t(kind === "problem" ? "cardProblem" : "cardAnswer")}`;
    card.setAttribute("aria-label", name);
    card.innerHTML = `${pairFace(kind, value)}<span class="pairs-back">${miniArt(kind === "problem" ? "card-back" : "card-back-fish")}</span>`;

    card.addEventListener("click", () => {
      if (locked || gen !== miniGen || card.classList.contains("matched") || card.classList.contains("flipped")) return;

      card.classList.add("flipped");
      card.setAttribute("aria-label", `${name}: ${value}`);
      flipped.push(idx);
      if (flipped.length < 2) return;

      moves++;
      const pairCards = flipped.map(i => cards[i]);
      flipped = [];
      if (pairCards[0].dataset.pair === pairCards[1].dataset.pair) {
        pairCards.forEach(c => c.classList.add("matched"));
        matched++;
        playSound("coin");
        miniSealReact(infoEl, "happy");
        state.fish += 2;
        renderHeader();
        if (matched >= PAIRS_COUNT) {
          confetti();
          toast(t("matchPairs_win"));
          miniGameTimer = setTimeout(() => finishMiniGame(5, "pairs"), 900);
        }
      } else {
        // Both stay open long enough to work the problem out and see why not.
        locked = true;
        miniSealReact(infoEl, "oops");
        pairCards.forEach(c => c.classList.add("wrong"));
        setTimeout(() => {
          if (gen !== miniGen) return;
          pairCards.forEach(c => c.classList.remove("wrong", "flipped"));
          pairCards.forEach(c => c.setAttribute("aria-label", c.dataset.name));
          locked = false;
        }, 1500);
      }
      renderInfo();
    });

    card.dataset.name = name;
    cards[idx] = card;
    stage.appendChild(card);
  });
  // No timer: a child thinks as long as they like, and may leave at any moment.
}
