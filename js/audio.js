// Sound: effects, animal calls, waves, island melodies. All of it is synthesised.

// ─── Audio ────────────────────────────────────────────────────────────────────
function initAudio() {
  if (audioReady) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  audioReady = true;
  // Some Android WebViews create the context already suspended even inside
  // a user-gesture handler like this one, and every scheduled tone/oscillator
  // silently no-ops on a suspended context instead of throwing — resume()
  // is a no-op if the context is already running, so this is safe everywhere.
  if (audioCtx.state === "suspended") audioCtx.resume();
  // The OS can also suspend the context when the app is backgrounded; without
  // this, sound stays dead after the child returns from a call/notification.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  });
  const adventureView = document.getElementById("adventure");
  if (adventureView && adventureView.classList.contains("active")) startWorldMusic(selectedWorld);
}

function playIslandSound() {
  if (!audioReady || state.muted) return;
  const base = [520,460,390,610,330,700,570,780][selectedWorld];
  [base, base*1.25, base*1.5].forEach((f,i) => setTimeout(()=>tone(f,.07,"sine"),i*80));
}

// P7: varied sounds
function playSound(type) {
  if (state.muted || !audioReady) return;
  const variants = {
    correct: [
      [660,880],
      [740,960,1100],
      [520,700,880,1050]
    ],
    wrong:       [[180,120]],
    coin:        [[760,1040]],
    achievement: [[520,780,1040]],
    build:       [[320,520,720,900]],
    level:       [[440,660,880,1180]],
    // P7: perfect mission fanfare
    perfect:     [[440,550,660,880,1100,1320]],
    // Short, light double-click — School's table-cell/building taps. Was
    // missing from this map entirely, so both call sites fell through to
    // the single-note [[440]] fallback (the same flat "error beep"-ish
    // tone as every other unmapped type, on the two most frequently
    // repeated taps in the app).
    tap:         [[880,660]]
  };
  const pool  = variants[type] || [[440]];
  const notes = pool[Math.floor(Math.random()*pool.length)];
  const wave  = type === "wrong" ? "sawtooth" : type === "build" ? "square" : "sine";
  // `tap` fires on every times-table cell — keep it quiet and tight so it
  // reads as UI feedback, not as a reward chime competing with `correct`.
  const isTap = type === "tap";
  const vol   = isTap ? .09 : .18;
  const gap   = isTap ? 55  : 90;
  notes.forEach((freq,i) => setTimeout(()=>tone(freq,(isTap?.05:.08)+i*.01,wave,vol),i*gap));
}

// S14: ambient soundscape — replaces the short melodic loop (at speed it
// read as a tick-tock) with gentle recurring waves plus sparse creature
// calls that vary per world. Timers reschedule themselves with randomized
// jitter rather than a fixed interval, so nothing repeats on a metronome.
function createNoiseBuffer(seconds) {
  const size   = Math.floor(audioCtx.sampleRate * seconds);
  const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
  const data   = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function playWaveSound() {
  const now = audioCtx.currentTime;
  const dur = 2 + Math.random() * 1.2;
  const src = audioCtx.createBufferSource();
  src.buffer = createNoiseBuffer(dur);
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 450 + Math.random() * 300;
  const gain = audioCtx.createGain();
  const v = .052 * (state.volume ?? 1.0);
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(v, now + dur * 0.4);
  gain.gain.exponentialRampToValueAtTime(.0001, now + dur);
  src.connect(filter).connect(gain).connect(audioCtx.destination);
  src.start(now);
  src.stop(now + dur + .1);
}

const worldAmbience = ["gull","gull","whale","penguin","bubble","chime","horn","fanfare"];

function playCritterCall(kind) {
  const now  = audioCtx.currentTime;
  const osc  = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain).connect(audioCtx.destination);
  const fire = (vol, len) => {
    const v = vol * (state.volume ?? 1.0);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(v, now + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, now + len);
    osc.start(now);
    osc.stop(now + len + .05);
  };
  if (kind === "penguin") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + .12);
    osc.frequency.exponentialRampToValueAtTime(300, now + .24);
    fire(.07, .28);
  } else if (kind === "whale") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 1.1);
    fire(.08, 1.3);
  } else if (kind === "bubble") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(700, now);
    osc.frequency.exponentialRampToValueAtTime(1400, now + .15);
    fire(.065, .18);
  } else if (kind === "chime") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1318, now);
    fire(.07, .5);
  } else if (kind === "horn") {
    osc.type = "square";
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(247, now + .3);
    fire(.065, .55);
  } else if (kind === "fanfare") {
    osc.type = "square";
    osc.frequency.setValueAtTime(523, now);
    osc.frequency.exponentialRampToValueAtTime(784, now + .3);
    fire(.07, .4);
  } else { // gull — default
    osc.type = "sine";
    osc.frequency.setValueAtTime(2100, now);
    osc.frequency.exponentialRampToValueAtTime(3000, now + .09);
    osc.frequency.exponentialRampToValueAtTime(1900, now + .2);
    fire(.075, .22);
  }
}

// Per-island musical motif. worlds[].music has always described one
// ("bright bells", "royal horns", ...) but nothing ever read the field —
// the ambience was waves + a critter call, identical in musical character
// on every island. These are the descriptors turned into an actual short
// phrase: 3-4 notes, low volume, fired SPARSELY (see motifTimer below) so
// each island has a recognisable sound signature without turning into a
// background loop a child hears on repeat for twenty minutes.
// Index matches worlds[] exactly; `wave` picks the timbre implied by the
// descriptor (triangle = bell/sparkle, square = horn/drum, sine = soft).
const WORLD_MOTIFS = [
  { notes: [1046, 1318, 1568],       wave: "triangle", gap: 190, len: .34 }, // 0 bright bells
  { notes: [659, 880, 659, 988],     wave: "sine",     gap: 130, len: .16 }, // 1 bouncy marimba
  { notes: [523, 784, 659],          wave: "sine",     gap: 420, len: .70 }, // 2 slow ocean chimes
  { notes: [330, 330, 440, 330],     wave: "square",   gap: 115, len: .10 }, // 3 tap-dance drums
  { notes: [440, 622, 523],          wave: "sine",     gap: 260, len: .38 }, // 4 mysterious bubbles
  { notes: [1318, 1568, 1975],       wave: "triangle", gap: 150, len: .26 }, // 5 sparkly classroom
  { notes: [392, 523, 659],          wave: "square",   gap: 230, len: .34 }, // 6 royal horns
  { notes: [523, 659, 784, 1046],    wave: "square",   gap: 165, len: .28 }  // 7 victory fanfare
];

function playWorldMotif(worldId) {
  const m = WORLD_MOTIFS[worldId];
  if (!m) return;
  m.notes.forEach((freq, i) => setTimeout(() => tone(freq, m.len, m.wave, .05), i * m.gap));
}

let waveTimer    = null;
let critterTimer = null;
let motifTimer   = null;
let musicWorld   = null;

function startWorldMusic(worldId) {
  if (musicWorld === worldId && (waveTimer || critterTimer)) return; // already ambient for this island
  stopWorldMusic();
  musicWorld = worldId;
  if (!audioReady) return;
  const scheduleWave = () => {
    if (!state.muted) playWaveSound();
    waveTimer = setTimeout(scheduleWave, 2400 + Math.random() * 1800);
  };
  const scheduleCritter = () => {
    if (!state.muted) playCritterCall(worldAmbience[worldId] || "gull");
    critterTimer = setTimeout(scheduleCritter, 11000 + Math.random() * 9000); // periodic, not frequent
  };
  // Sparser than the critter call on purpose: a pitched melody draws far
  // more attention than a one-shot animal noise, so it has to stay rare
  // enough to feel like a place having a mood rather than a loop.
  const scheduleMotif = () => {
    if (!state.muted) playWorldMotif(worldId);
    motifTimer = setTimeout(scheduleMotif, 26000 + Math.random() * 16000);
  };
  waveTimer    = setTimeout(scheduleWave, 600);
  critterTimer = setTimeout(scheduleCritter, 4000 + Math.random() * 4000);
  // First motif comes early — it's the island's "signature", so it should
  // land while the child is still looking at the island they just picked.
  motifTimer   = setTimeout(scheduleMotif, 1400);
}

function stopWorldMusic() {
  if (waveTimer)    { clearTimeout(waveTimer);    waveTimer = null; }
  if (critterTimer) { clearTimeout(critterTimer); critterTimer = null; }
  if (motifTimer)   { clearTimeout(motifTimer);   motifTimer = null; }
  musicWorld = null;
}

function tone(freq, len, wave="sine", vol=.18) {
  const v = vol * (state.volume ?? 1.0);
  const osc  = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = wave;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(.0001, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(v, audioCtx.currentTime+.02);
  gain.gain.exponentialRampToValueAtTime(.0001, audioCtx.currentTime+len);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime+len+.03);
}
