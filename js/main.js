// Starts the game: title screen, then the players or the last player's game.
// Loaded last, because init() at the bottom runs at once and needs everything
// above. Only js/fishbay.js comes after it.


function init() {
  // Before any seal is drawn — picks the art and the rig applySealLook() uses.
  setSealArt(window.USE_SEAL_V2 ? "v2" : "v1");
  importMovedProgress();   // saves sent from the old address, js/move.js
  // Seed the language from the remembered app-level choice so the profile
  // screen greets the user in their language before any profile is picked.
  currentLang = getAppLang();
  initProfiles();
  // Title screen first (every launch — see showTitleScreen); everything that
  // used to run here now runs when the child presses Play.
  showTitleScreen(bootIntoProfileOrGame);
}

// The original body of init(), split out so the title screen can defer it.
function bootIntoProfileOrGame() {
  // If no active profile → show profile screen
  if (!activeProfileId || !getActiveProfile()) {
    showProfileScreen();
    return;
  }
  // Load the active profile's state
  const prof = getActiveProfile();
  state = loadProfileState(prof);
  currentLang = prof.lang || "en";
  selectedWorld = Math.min(state.unlockedWorld, worlds.length - 1);
  launchGame();
}

// ═══════════════════════════════════════════════════════════════
// TITLE SCREEN
// ═══════════════════════════════════════════════════════════════
// Shown on EVERY launch, not just the first: pressing Play is the launch
// ritual the screen exists for, and skipping it after run 1 would take that
// away. It is also the app's first guaranteed user gesture, which is what
// mobile AudioContext needs to unlock — so the tap doubles as audio priming
// and the first sound of the session isn't swallowed.
function showTitleScreen(onPlay) {
  const ts = $("titleScreen");
  // No title screen in the DOM (older cached index.html) → don't strand the
  // player on a blank page, just boot straight through.
  if (!ts) { onPlay(); return; }
  ts.hidden = false;
  applyLangToDOM();
  const btn = $("titlePlayBtn");
  if (btn) {
    btn.addEventListener("click", () => {
      playSound("tap");
      ts.hidden = true;
      onPlay();
    }, { once: true });   // one-shot: the screen is gone after the first tap
    btn.focus();
  }
}

let _backgroundStarted = false; // surprise + blink loops, one each per run

function launchGame() {
  _onPlayersScreen = false;
  // Whatever the previous player left on screen is not this player's.
  leaveMissionScreen();
  _missionNews = [];
  stopMiniGame();
  $("miniGame").hidden = true;
  const app = $("app");
  if (app) app.hidden = false;
  const ps = $("profileScreen");
  if (ps) ps.style.display = "none";
  // Disable snow animation on low-end devices or if user prefers reduced motion
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lowEnd = navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 2;
  if (prefersReduced || lowEnd) {
    const snowEl = document.querySelector(".snow");
    if (snowEl) snowEl.remove();
  }
  renderMap();
  renderAll();
  attachEvents();
  startTimer();
  attachTimeTracking();
  checkAchievements();
  if (!_backgroundStarted) randomSurprise();
  if (window.FishBay?.onLaunch()) {
    // ?proto=bay — the Fish Bay prototype (js/fishbay.js) opened its mission.
  } else if (state.activeTrip) {
    // App process was killed (or the tab closed) mid-mission — resume it
    // instead of dropping the player back at the map (P16, see startMission()
    // / answer() / completeMission() for where this snapshot is maintained).
    startMission(state.activeTrip.daily, state.activeTrip);
  } else if (!state.onboarded) {
    showOnboarding();
  } else if (state.solved > 0) {
    showWelcomeBack();
  }
  applyLangToDOM();
  const langBtn = $("langBtn");
  if (langBtn) langBtn.textContent = langLabel(currentLang);
  updateProfileTopbar();
  // S5: start idle animations
  sealPose("idle");
  if (!_backgroundStarted) startBlinkTimer();
  _backgroundStarted = true;
  syncPlayMode();
}

init();
