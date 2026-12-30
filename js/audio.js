// Sound: which of the engine's effects the game asks for, and when.
// The sounds themselves are in js/sound-engine.js (window.SealAudio).

// ─── Audio ────────────────────────────────────────────────────────────────────
// One event, one sound. Everything asked for in the same tap is collected and
// only the most important is played, so a win with a level-up and three
// achievements does not turn into a pile. Most important first.
const SOUND_RANK = ["perfect","build","level","wrong","correct","achievement","fish","coin","tap"];

// The main buttons click. A button whose action has its own sound stays with
// that sound, because "tap" is last in the list above.
const TAP_BUTTONS = "#startChallengeBtn, #dailyBtn, #miniGameBtn, #skipMiniBtn, #closeMiniBtn, " +
  "#luckyCatchEntryBtn, #schoolEntryBtn, #menuBtn, #muteBtn, #hintBtn, #continueBtn, #rewardClose, " +
  "#goIslandBtn, .tab, .mini-retry-btn, .mini-play-again-btn, .mini-map-btn";

let _nextSound = null;

// Mute and volume belong to the player, so they are read from the save each
// time. That covers switching players with no extra hooks.
function syncSound() {
  const audio = window.SealAudio;
  if (!audio) return;
  audio.setMuted(!!state.muted);
  audio.setVolume(state.volume ?? 1);
}

function playSound(type) {
  if (_nextSound === null) setTimeout(flushSound, 0);
  if (_nextSound === null || SOUND_RANK.indexOf(type) < SOUND_RANK.indexOf(_nextSound)) _nextSound = type;
}

function flushSound() {
  const type = _nextSound;
  _nextSound = null;
  if (type === null) return;
  syncSound();
  window.SealAudio?.play(type);
}

function stopSounds() {
  _nextSound = null;
  window.SealAudio?.stop();
}

document.addEventListener("click", e => {
  if (e.target.closest?.(TAP_BUTTONS)) playSound("tap");
}, true);
