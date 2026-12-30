/* «Было»: копия звукового кода из game.js (2.6), только для страницы preview.html.
 * В игру не подключать. */
(function () {
  "use strict";
  let audioCtx = null;
  let volume = 1;

  function ready() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function tone(freq, len, wave = "sine", vol = .18) {
    const v = Math.max(.0001, vol * volume);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(.0001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(v, audioCtx.currentTime + .02);
    gain.gain.exponentialRampToValueAtTime(.0001, audioCtx.currentTime + len);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + len + .03);
  }

  function play(type) {
    ready();
    if (!volume) return;
    const variants = {
      correct: [[660, 880], [740, 960, 1100], [520, 700, 880, 1050]],
      wrong: [[180, 120]],
      coin: [[760, 1040]],
      achievement: [[520, 780, 1040]],
      build: [[320, 520, 720, 900]],
      level: [[440, 660, 880, 1180]],
      perfect: [[440, 550, 660, 880, 1100, 1320]],
      tap: [[880, 660]]
    };
    const pool = variants[type] || [[440]];
    const notes = pool[Math.floor(Math.random() * pool.length)];
    const wave = type === "wrong" ? "sawtooth" : type === "build" ? "square" : "sine";
    const isTap = type === "tap";
    const vol = isTap ? .09 : .18;
    const gap = isTap ? 55 : 90;
    notes.forEach((freq, i) => setTimeout(() => tone(freq, (isTap ? .05 : .08) + i * .01, wave, vol), i * gap));
  }

  // ── Фон островов ──
  function createNoiseBuffer(seconds) {
    const size = Math.floor(audioCtx.sampleRate * seconds);
    const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function wave() {
    const now = audioCtx.currentTime;
    const dur = 2 + Math.random() * 1.2;
    const src = audioCtx.createBufferSource();
    src.buffer = createNoiseBuffer(dur);
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 450 + Math.random() * 300;
    const gain = audioCtx.createGain();
    const v = Math.max(.0001, .052 * volume);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(v, now + dur * 0.4);
    gain.gain.exponentialRampToValueAtTime(.0001, now + dur);
    src.connect(filter).connect(gain).connect(audioCtx.destination);
    src.start(now);
    src.stop(now + dur + .1);
  }

  // [тип волны, частоты по пути, времена, громкость, длина]
  const CRITTERS = {
    gull: ["sine", [2100, 3000, 1900], [0, .09, .2], .075, .22],
    whale: ["sine", [180, 110], [0, 1.1], .08, 1.3],
    penguin: ["sawtooth", [320, 220, 300], [0, .12, .24], .07, .28],
    bubble: ["sine", [700, 1400], [0, .15], .065, .18],
    chime: ["triangle", [1318], [0], .07, .5],
    horn: ["square", [196, 247], [0, .3], .065, .55],
    fanfare: ["square", [523, 784], [0, .3], .07, .4]
  };
  const AMBIENCE = ["gull", "gull", "whale", "penguin", "bubble", "chime", "horn", "fanfare"];
  const MOTIFS = [
    { notes: [1046, 1318, 1568], wave: "triangle", gap: 190, len: .34 },
    { notes: [659, 880, 659, 988], wave: "sine", gap: 130, len: .16 },
    { notes: [523, 784, 659], wave: "sine", gap: 420, len: .70 },
    { notes: [330, 330, 440, 330], wave: "square", gap: 115, len: .10 },
    { notes: [440, 622, 523], wave: "sine", gap: 260, len: .38 },
    { notes: [1318, 1568, 1975], wave: "triangle", gap: 150, len: .26 },
    { notes: [392, 523, 659], wave: "square", gap: 230, len: .34 },
    { notes: [523, 659, 784, 1046], wave: "square", gap: 165, len: .28 }
  ];

  function critter(kind) {
    const [type, freqs, times, vol, len] = CRITTERS[kind];
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqs[0], now);
    for (let i = 1; i < freqs.length; i++) osc.frequency.exponentialRampToValueAtTime(freqs[i], now + times[i]);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0001, vol * volume), now + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, now + len);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + len + .05);
  }

  let timers = [];
  function stopBackground() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function startBackground(world) {
    ready();
    stopBackground();
    const loop = (slot, first, next, fn) => {
      const step = () => { if (volume) fn(); timers[slot] = setTimeout(step, next()); };
      timers[slot] = setTimeout(step, first);
    };
    loop(0, 600, () => 2400 + Math.random() * 1800, wave);
    loop(1, 4000 + Math.random() * 4000, () => 11000 + Math.random() * 9000, () => critter(AMBIENCE[world]));
    loop(2, 1400, () => 26000 + Math.random() * 16000, () => {
      const m = MOTIFS[world];
      m.notes.forEach((f, i) => setTimeout(() => tone(f, m.len, m.wave, .05), i * m.gap));
    });
  }

  window.OldAudio = { play, startBackground, stopBackground, setVolume: v => { volume = v; } };
})();
