/* «Было»: копия звуковых эффектов из game.js (2.6), только для страницы preview.html.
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

  window.OldAudio = { play, setVolume: v => { volume = v; } };
})();
