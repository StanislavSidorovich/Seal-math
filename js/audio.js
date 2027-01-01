// Sound: which of the engine's effects the game asks for, and when.
// The sounds themselves are in js/sound-engine.js (window.SealAudio).
// Background music too: which tune belongs to which screen, and the player's
// switch for it.

// ─── Audio ────────────────────────────────────────────────────────────────────
// One event, one sound. Everything asked for in the same tap is collected and
// only the most important is played, so a win with a level-up and three
// achievements does not turn into a pile. Most important first.
const SOUND_RANK = ["perfect","build","level","wrong","correct","achievement","lid","fish","coin","tap"];

// The main buttons click. A button whose action has its own sound stays with
// that sound, because "tap" is last in the list above.
const TAP_BUTTONS = "#startChallengeBtn, #dailyBtn, #miniGameBtn, #skipMiniBtn, #closeMiniBtn, " +
  "#luckyCatchEntryBtn, #schoolEntryBtn, #menuBtn, #muteBtn, #hintBtn, #continueBtn, #rewardClose, " +
  "#goIslandBtn, .tab, .bnav-btn, .mini-retry-btn, .mini-play-again-btn, .mini-map-btn, .mini-tile, .level-btn, .mr-again";

// audio/music/: each file is the loop with half a second of itself repeated at
// both ends, so it loops without a gap whatever silence the decoder adds.
// `loop` is the loop's own length in seconds (tests/audio.test.js checks it).
const TUNES = {
  peaceful:   { file:"audio/music/peaceful.mp3",   loop:198.5 },
  underwater: { file:"audio/music/underwater.mp3", loop:170.13921875 }
};
// Screens of one group share a tune and a loudness, so moving between them
// changes nothing. In a mission it is half as loud as on the calm screens; the
// mini-games, with their many short effects, keep the calm tune at that level.
const MUSIC_GROUPS = {
  calm:    { tune:"peaceful",   level:0.3 },
  mission: { tune:"underwater", level:0.15 },
  mini:    { tune:"peaceful",   level:0.15 }
};

let _nextSound = null;

function musicGroup() {
  const body = document.body?.classList;
  if (body?.contains("in-mission")) return "mission";
  if (body?.contains("in-mini") || $("luckyCatchModal")?.hidden === false) return "mini";
  return "calm";
}

// Call after anything that changes the screen or the player's sound settings.
function syncMusic() {
  if (typeof syncVoice !== "undefined") syncVoice();   // js/voice.js, loaded later
  const music = window.SealAudio?.music;
  if (!music) return;
  const group = MUSIC_GROUPS[musicGroup()];
  const tune = TUNES[group.tune];
  // Off while muted too: nothing to decode for silence.
  music.setEnabled(state.music !== false && !state.muted && !(typeof _onPlayersScreen !== "undefined" && _onPlayersScreen));
  music.setFile(tune.file, { level:group.level, loopStart:0.5, loopLength:tune.loop });
  music.start();
}

// Mute and volume belong to the player, so they are read from the save each
// time. That covers switching players with no extra hooks.
function syncSound() {
  const audio = window.SealAudio;
  if (!audio) return;
  audio.setMuted(!!state.muted);
  audio.setVolume(state.volume ?? 1);
  syncMusic();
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
