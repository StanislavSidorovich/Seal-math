// The shell: tabs, buttons, the Back button, About, redrawing the whole page.


// ── About / Privacy / Credits modal ──────────────────────────────────────────
function showAboutModal() {
  const modal = $("aboutModal");
  if (!modal) return;
  const vEl = $("aboutVersion");
  if (vEl) vEl.textContent = GAME_VERSION;
  switchAboutTab("about");
  const volSlider = $("volumeSlider");
  if (volSlider) {
    volSlider.value = Math.round((state.volume ?? 1.0) * 100);
    if (!volSlider.dataset.bound) {
      volSlider.dataset.bound = "1";
      volSlider.addEventListener("input", () => {
        state.volume = Number(volSlider.value) / 100;
        syncSound();
        save();
      });
    }
  }
  const musicToggle = $("musicToggle");
  if (musicToggle) {
    musicToggle.checked = state.music !== false;
    if (!musicToggle.dataset.bound) {
      musicToggle.dataset.bound = "1";
      musicToggle.addEventListener("change", () => {
        state.music = musicToggle.checked;
        syncSound();
        save();
      });
    }
  }
  // No recorded phrases yet: no switch for them.
  const voiceToggle = $("voiceToggle");
  if (voiceToggle) {
    $("voiceRow").hidden = !Object.values(VOICE_READY).some(files => Object.keys(files).length);
    voiceToggle.checked = state.voice !== false;
    if (!voiceToggle.dataset.bound) {
      voiceToggle.dataset.bound = "1";
      voiceToggle.addEventListener("change", () => {
        state.voice = voiceToggle.checked;
        syncSound();
        save();
      });
    }
  }
  modal.hidden = false;
}

function switchAboutTab(tab) {
  ["about","privacy","credits"].forEach(t => {
    const panel = $("aboutTab" + t.charAt(0).toUpperCase() + t.slice(1));
    if (panel) panel.hidden = (t !== tab);
    const btn = document.querySelector(`.about-tab-btn[data-tab="${t}"]`);
    if (btn) btn.classList.toggle("active", t === tab);
  });
}

// ─── Events ──────────────────────────────────────────────────────────────────
// Once per page load: launchGame() runs again after every player switch, and a
// second set of listeners made each tap act twice (the mute button undid itself).
let _eventsAttached = false;
function attachEvents() {
  if (_eventsAttached) return;
  _eventsAttached = true;
  $("startChallengeBtn").addEventListener("click", () => {
    const next = nextIslandOffer();
    if (next === null) startMission(false); else chooseIsland(next);
  });
  $("listenBtn").addEventListener("click", readTask);
  $("toMapBtn").addEventListener("click", () => scrollPage(document.querySelector(".map-panel")));
  $("mapBackBtn").addEventListener("click", () => scrollPage());
  $("dailyBtn").addEventListener("click",          () => startMission(true));
  $("miniGameBtn").addEventListener("click",       startMiniGame);
  $("closeMiniBtn").addEventListener("click",      closeMiniGame);
  $("skipMiniBtn").addEventListener("click",       startMiniGame);
  $("hintBtn").addEventListener("click",           showHint);
  $("rewardClose").addEventListener("click",       () => $("rewardModal").hidden = true);
  $("exportBtn").addEventListener("click",         exportProgress);
  $("importBtn").addEventListener("click",         importProgress);
  $("resetStatsBtn").addEventListener("click",     resetStatistics);
  $("newAdventureBtn").addEventListener("click",   newAdventure);
  $("resetAllBtn").addEventListener("click",       resetEverything);
  $("muteBtn").addEventListener("click",           () => { state.muted = !state.muted; save(); renderHeader(); });
  $("menuBtn").addEventListener("click",           () => $("tabs").classList.toggle("open"));
  // P14: Lucky Catch bonus game
  const luckyCatchEntryBtn = $("luckyCatchEntryBtn");
  const luckyCatchClose    = $("luckyCatchClose");
  if (luckyCatchEntryBtn) luckyCatchEntryBtn.addEventListener("click", openLuckyCatchEntry);
  if (luckyCatchClose)    luckyCatchClose.addEventListener("click", closeLuckyCatch);
  // Sea School reference (times table + rules)
  const schoolEntryBtn = $("schoolEntryBtn");
  const schoolClose    = $("schoolClose");
  if (schoolEntryBtn) schoolEntryBtn.addEventListener("click", openSchool);
  if (schoolClose)    schoolClose.addEventListener("click", closeSchool);
  const schoolTabs = $("schoolTabs");
  if (schoolTabs) schoolTabs.addEventListener("click", e => {
    const b = e.target.closest(".school-tab");
    if (b) switchSchoolTab(b.dataset.schoolTab);
  });
  document.querySelectorAll(".school-mode-btn").forEach(b =>
    b.addEventListener("click", () => switchSchoolTrainMode(b.dataset.trainMode)));
  // Delegated: renderSchoolHow() rewrites these buttons on every op change.
  const schoolHowOpsEl = $("schoolHowOps");
  if (schoolHowOpsEl) schoolHowOpsEl.addEventListener("click", e => {
    const b = e.target.closest(".school-how-op");
    if (b) switchSchoolHowOp(b.dataset.howOp);
  });
  const schoolQuizAnswersEl = $("schoolQuizAnswers");
  if (schoolQuizAnswersEl) schoolQuizAnswersEl.addEventListener("click", e => {
    const b = e.target.closest(".answer");
    if (b) handleSchoolQuizAnswer(b);
  });
  const schoolFillGridEl = $("schoolFillGrid");
  if (schoolFillGridEl) schoolFillGridEl.addEventListener("click", e => {
    const cell = e.target.closest(".school-cell.blank:not(.filled)");
    if (cell) handleSchoolFillCellTap(cell);
  });
  const schoolFillChoicesEl = $("schoolFillChoices");
  if (schoolFillChoicesEl) schoolFillChoicesEl.addEventListener("click", e => {
    const b = e.target.closest(".answer");
    if (b) handleSchoolFillAnswer(b);
  });
  const schoolFillNewBtn = $("schoolFillNew");
  if (schoolFillNewBtn) schoolFillNewBtn.addEventListener("click", renderSchoolFill);
  const schoolOverlay = $("schoolModal");
  if (schoolOverlay) schoolOverlay.addEventListener("click", e => {
    if (e.target === schoolOverlay) closeSchool();
  });
  // First-run coach-mark tour
  const tourNextBtn = $("tourNext");
  const tourSkipBtn = $("tourSkip");
  if (tourNextBtn) tourNextBtn.addEventListener("click", nextTour);
  if (tourSkipBtn) tourSkipBtn.addEventListener("click", endTour);
  window.addEventListener("resize", () => {
    const ov = $("tourOverlay");
    if (ov && !ov.hidden) showTourStep();
  });
  document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  // The bottom row is tapped from anywhere down a long page: the section opens at its top.
  document.querySelectorAll(".bnav-btn").forEach(btn => btn.addEventListener("click", () => {
    $("tabs").classList.remove("open");
    switchView(btn.dataset.view);
    window.scrollTo(0, 0);
  }));
  // S5: Island briefing buttons
  const briefingNext = $("briefingNext");
  const briefingSkip = $("briefingSkip");
  if (briefingNext) briefingNext.addEventListener("click", briefingNext_handle);
  if (briefingSkip) briefingSkip.addEventListener("click", closeBriefing);

  // S5: Smart hint close
  const smartClose = $("smartHintClose");
  if (smartClose) smartClose.addEventListener("click", closeSmartHint);
  const profileTopbarBtn = $("profileTopbarBtn");
  if (profileTopbarBtn) {
    profileTopbarBtn.addEventListener("click", () => {
      save(true);
      showProfileScreen();
    });
  }
  // S3: language 3-way cycle: en → ru → learn → en
  const langBtn = $("langBtn");
  if (langBtn) {
    langBtn.textContent = langLabel(currentLang);
    langBtn.addEventListener("click", () => {
      const next = currentLang === "en" ? "ru" : currentLang === "ru" ? "learn" : "en";
      setLang(next);
    });
  }
  // P11: parental gate (math-problem check before entering Parent dashboard)
  const gateSubmit = $("parentGateSubmit");
  const gateCancel = $("parentGateCancel");
  const gateInput  = $("parentGateInput");
  if (gateSubmit) gateSubmit.addEventListener("click", submitParentGate);
  if (gateCancel) gateCancel.addEventListener("click", closeParentGate);
  if (gateInput)  gateInput.addEventListener("keydown", e => { if (e.key === "Enter") submitParentGate(); });
  // Exit-mission confirmation (custom modal, replaces native confirm())
  const exitConfirmBtn = $("exitMissionConfirmBtn");
  const exitCancelBtn  = $("exitMissionCancelBtn");
  if (exitConfirmBtn) exitConfirmBtn.addEventListener("click", confirmExitMission);
  if (exitCancelBtn)  exitCancelBtn.addEventListener("click", closeExitMissionModal);
  // P10: keyboard navigation for answer buttons (delegated)
  $("answers").addEventListener("keydown", e => {
    const btns = [...$("answers").querySelectorAll(".answer:not([disabled])")];
    const idx  = btns.indexOf(document.activeElement);
    if (e.key === "ArrowRight" || e.key === "ArrowDown")  { e.preventDefault(); btns[(idx+1) % btns.length]?.focus(); }
    if (e.key === "ArrowLeft"  || e.key === "ArrowUp")    { e.preventDefault(); btns[(idx-1+btns.length) % btns.length]?.focus(); }
  });

  setupHardwareBackButton();
  setupBrowserBackButton();
}

// ─── Android hardware back button (Capacitor) ─────────────────────────────
// No-op outside the native Android wrapper. Registering this listener hands
// Capacitor's default back-button behavior (exit the app from any screen)
// over to us entirely, so every branch below has to explicitly decide what
// "back" means instead of the OS just closing the app out from under a mid
// -mission child. Each closer here is the exact function the matching
// on-screen close/cancel button already calls, so back-button and tap
// behavior can't drift apart.
let _lastBackPressAt = 0;

// The window on top of everything, as [id, how to close it], or undefined.
function openWindow() {
  return [
    ["exitMissionModal",   closeExitMissionModal],
    ["parentGateModal",    closeParentGate],
    ["profileEditModal",   closeProfileEdit],
    ["briefingModal",      closeBriefing],
    ["onboardingModal",    closeOnboarding],
    ["tourOverlay",        endTour],
    ["luckyCatchModal",    closeLuckyCatch],
    ["schoolModal",        closeSchool],
    ["smartHintPanel",     closeSmartHint],
    ["aboutModal",         () => { $("aboutModal").hidden = true; }],
    ["rewardModal",        () => { $("rewardModal").hidden = true; }],
    ["welcomeBackOverlay", () => { $("welcomeBackOverlay").hidden = true; }],
  ].find(([id]) => { const el = $(id); return el && !el.hidden; });
}

// One shared answer to "what should Back do right now?", used by BOTH the
// Android hardware button and the browser's history back. Returns "consumed"
// when it handled the press, or "home" when there is genuinely nothing left
// to back out of.
function handleBackRequest() {
  const top = openWindow();
  if (top) { top[1](); syncVoice(); return "consumed"; }

  // Mobile nav drawer (hamburger menu) open.
  const tabsEl = $("tabs");
  if (tabsEl && tabsEl.classList.contains("open")) { tabsEl.classList.remove("open"); return "consumed"; }

  // Bonus mini-game panel open: a game goes back to the choice, the choice to the map.
  const miniGameEl = $("miniGame");
  if (miniGameEl && !miniGameEl.hidden) { miniBack(); return "consumed"; }

  // Mission in progress — same confirm dialog as the on-screen back-to-map button.
  if (trip && trip.active) { exitMission(); return "consumed"; }

  // Any tab other than the main Adventure map — return to it first.
  const activeView = document.querySelector(".view.active");
  const appEl = $("app");
  if (appEl && !appEl.hidden && activeView && activeView.id !== "adventure") {
    switchView("adventure");
    return "consumed";
  }

  // Title screen and the player picker have nothing above them, but they are
  // still inside the app — falling straight out of a stray tap there is the
  // thing this whole handler exists to prevent, so they get the same
  // press-again treatment as the map.
  return "home";
}

// Shared "are you sure" step for the two surfaces. True = really leave.
function backRequestsExit() {
  const now = Date.now();
  if (now - _lastBackPressAt < 2000) return true;
  _lastBackPressAt = now;
  toast(currentLang === "ru" ? "Нажмите «Назад» ещё раз для выхода" : "Press back again to exit");
  return false;
}

function setupHardwareBackButton() {
  const CapApp = window.Capacitor?.Plugins?.App;
  if (!window.Capacitor?.isNativePlatform?.() || !CapApp) return;
  CapApp.addListener("backButton", () => {
    if (handleBackRequest() === "consumed") return;
    if (backRequestsExit()) CapApp.exitApp();
  });
}

// Browser/PWA counterpart. Without this the game had NO history handling at
// all off-native: Android's Back was plain browser navigation, so one tap
// anywhere — mid-mission, inside the School, on the Town tab — left the game
// outright. A single sentinel history entry is kept in front of the app; a
// Back press pops it, we run the same chain the hardware button uses, and
// re-arm the sentinel so the player stays put. Only a second press on the
// home screen within 2s is allowed through to actually leave the page.
let _backSentinelArmed = false;
function armBackSentinel() {
  if (_backSentinelArmed) return;
  try { history.pushState({ sealGuard: true }, ""); _backSentinelArmed = true; } catch {}
}
function setupBrowserBackButton() {
  if (window.Capacitor?.isNativePlatform?.()) return;   // native path owns it
  armBackSentinel();
  window.addEventListener("popstate", () => {
    _backSentinelArmed = false;
    if (handleBackRequest() === "consumed") { armBackSentinel(); return; }
    if (backRequestsExit()) {
      // Sentinel already popped — one more step actually leaves the page.
      history.back();
      return;
    }
    armBackSentinel();
  });
}

const SECTION_RENDERERS = {
  adventure: () => { renderQuest(); applySealLook(); },
  seal:      () => { renderCloset(); applySealLook(); },
  town:      () => { renderTown(); },
  album:     () => { renderAlbum(); },
  rewards:   () => { renderShop(); renderAchievements(); },
  daily:     () => { renderDaily(); },
  parent:    () => { renderDashboard(); }
};

function switchView(id) {
  // Leaving the map ends a running mini-game, or it plays on unseen.
  if (id !== "adventure" && !$("miniGame").hidden) closeMiniGame();
  // P11: simple parental gate — a quick math problem only an adult/older
  // child could reliably solve, shown once per app session (or until the
  // active profile changes). Keeps curious kids from wandering into the
  // Parent dashboard/reset tools without needing a stored PIN to manage.
  if (id === "parent" && !parentGateVerified) { showParentGate(); return; }
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.view === id));
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === id));
  document.querySelectorAll(".bnav-btn").forEach(b => {
    if (b.dataset.view === id) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  if (id === "town") speak("town");
  renderHeader();
  const renderer = SECTION_RENDERERS[id];
  if (renderer) renderer();
  syncPlayMode();
}

// ─── Render ──────────────────────────────────────────────────────────────────
function renderAll() {
  renderHeader();
  renderQuest();
  renderTown();
  renderAlbum();
  renderShop();
  renderCloset();
  renderAchievements();
  renderDaily();
  renderDashboard();
  applySealLook();
}

function renderHeader() {
  $("fishCount").textContent  = state.fish;
  $("coinCount").textContent  = state.coins;
  $("starCount").textContent  = state.stars;
  // Russian needs the word to agree with the number: 1 рыбка, 22 монеты.
  if (currentLang === "ru") [["fishCount", state.fish, "fish"], ["coinCount", state.coins, "coin"], ["starCount", state.stars, "star"]]
    .forEach(([id, n, noun]) => { const word = $(id).nextElementSibling; if (word) word.textContent = ruForm(n, RU_NOUNS[noun]); });
  $("levelNumber").textContent= state.level;
  $("xpMeter").style.width   = `${state.xp % 100}%`;
  $("muteBtn").title          = state.muted ? t("soundOff") : t("soundOn");
  $("muteBtn").style.opacity  = state.muted ? ".55" : "1";
  syncSound();
  const badge = $("guardianBadge");
  if (badge) badge.hidden = !state.guardianCrowned;
}
