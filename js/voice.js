// The voice on the main screen, for a child who does not read yet: the mission
// is read aloud once by itself, the 🔊 button beside the phrase repeats it.
// The phrases and the list of files there are: js/voice-phrases.js.

const VOICE_WAIT_MS = 600;       // a new screen settles, a window may still open
const _voiceSaid = new Set();    // read by itself already, since the game was opened
let _voiceTimer = null;
let _voiceNow = null;            // what is being read: a key of voiceKey()

function voiceOn() { return state.voice !== false && !state.muted; }

// The phrase the quest panel shows, see renderQuest().
function voicePhraseId() {
  const next = nextIslandOffer();
  if (next !== null) return `next-${next}`;
  return completedMissions() >= 5 ? "island-done" : `task-${nextMission()}`;
}

// The files that read a phrase, in order. In the two-language mode the screen is
// English, so that comes first, and then the same in Russian: a child who cannot
// read must understand the mission, not guess it.
function voiceFiles(id) {
  const broken = window.SealAudio?.voice?.broken;
  return (currentLang === "learn" ? ["en", "ru"] : [currentLang])
    .filter(lang => VOICE_READY[lang]?.[id])
    .map(lang => `audio/voice/${lang}/${id}.mp3`)
    .filter(file => !broken?.(file));
}

// Once for each player, island, mission and language.
function voiceKey(id) { return [activeProfileId, currentLang, selectedWorld, id].join("|"); }

function onMainScreen() {
  const view = document.querySelector(".view.active");
  return !_onPlayersScreen && !$("app")?.hidden && view?.id === "adventure" &&
    !document.querySelector(".hero")?.hidden && !openWindow();
}

function renderVoice() {
  const button = $("listenBtn");
  if (!button) return;
  button.hidden = !(voiceOn() && window.SealAudio?.voice?.supported() && voiceFiles(voicePhraseId()).length);
  button.classList.toggle("on", _voiceNow !== null);
}

function hushVoice() {
  _voiceNow = null;
  window.SealAudio?.voice?.stop();
}

function readTask() {
  const id = voicePhraseId(), key = voiceKey(id), files = voiceFiles(id);
  if (!files.length || !voiceOn()) return;
  _voiceSaid.add(key);
  const started = window.SealAudio?.voice?.play(files, () => {
    if (_voiceNow === key) _voiceNow = null;
    renderVoice();                       // a file that would not load: no button
  });
  _voiceNow = started ? key : null;
  renderVoice();
}

// Call after anything that may change what is on the screen. What no longer
// belongs there stops at once; a new phrase is read when the screen has settled.
function syncVoice() {
  if (_voiceNow !== null && (!voiceOn() || !onMainScreen() || _voiceNow !== voiceKey(voicePhraseId()))) hushVoice();
  renderVoice();
  clearTimeout(_voiceTimer);
  _voiceTimer = setTimeout(() => {
    if (!onMainScreen()) { if (_voiceNow !== null) { hushVoice(); renderVoice(); } return; }
    if (!_voiceSaid.has(voiceKey(voicePhraseId()))) readTask();
  }, VOICE_WAIT_MS);
}

// Windows open and close by a tap, each in its own way.
document.addEventListener("click", () => syncVoice());
