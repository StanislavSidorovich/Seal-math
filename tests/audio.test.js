// Tests for js/audio.js without a DOM.  Run:  node tests/audio.test.js
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const code = fs.readFileSync(path.join(root, "js", "audio.js"), "utf8");

let passed = 0, failed = 0;
function ok(cond, what) {
  if (cond) passed++;
  else { failed++; console.error("FAIL: " + what); }
}

// ── A Web Audio stand-in that is as strict as a browser where it matters ──
function fakeContext(log, state) {
  const param = () => ({
    value: 1,
    setValueAtTime(v, t) { if (!isFinite(v) || !isFinite(t) || t < 0) throw new Error("bad value " + v + " @" + t); },
    linearRampToValueAtTime(v, t) { this.setValueAtTime(v, t); },
    exponentialRampToValueAtTime(v, t) { if (v <= 0) throw new RangeError("exponential ramp to " + v); this.setValueAtTime(v, t); }
  });
  const node = (extra) => Object.assign({ connect() {}, disconnect() {} }, extra);
  const source = (extra) => node(Object.assign({ start() { log.started++; }, stop() {} }, extra));
  return class {
    constructor() { this.state = state || "running"; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; log.contexts++; }
    resume() { this.state = "running"; return Promise.resolve(); }
    suspend() { this.state = "suspended"; return Promise.resolve(); }
    createGain() { return node({ gain: param() }); }
    createOscillator() { return source({ frequency: param() }); }
    createBiquadFilter() { return node({ frequency: param(), Q: param() }); }
    createBufferSource() { return source({ buffer: null }); }
    createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
    decodeAudioData(data, done) { done({ decoded: true }); }
  };
}

function load(opts = {}) {
  const log = { contexts: 0, started: 0, fetched: [], timers: [], played: 0 };
  let clock = 1000;
  const listeners = {};
  const document = {
    visibilityState: "visible",
    currentScript: null,
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); }
  };
  const window = {
    document,
    location: { protocol: opts.protocol || "https:" },
    navigator: {},
    setTimeout(fn, ms) { log.timers.push({ fn, ms }); return log.timers.length; },
    clearTimeout(id) { if (log.timers[id - 1]) log.timers[id - 1].fn = null; },
    fetch(url) {
      log.fetched.push(url);
      if (opts.fetchFails) return Promise.reject(new Error("offline"));
      return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) });
    },
    Audio: class { constructor(src) { this.src = src; } play() { log.played++; return Promise.resolve(); } pause() {} }
  };
  if (!opts.noAudio) window.AudioContext = fakeContext(log, opts.state);
  const sandbox = { window, Date: { now: () => clock }, Math, Promise, Object, Number, isFinite, Error, RangeError, ArrayBuffer, Float32Array };
  vm.runInNewContext(code, sandbox);
  return {
    audio: window.SealAudio, log, listeners, document,
    tick(ms = 5000) { clock += ms; },
    gesture() { (listeners.pointerup || []).forEach((fn) => fn()); },
    runTimers() { log.timers.splice(0).forEach((t) => t.fn && t.fn()); }
  };
}

const OLD_TYPES = ["correct", "wrong", "coin", "achievement", "build", "level", "perfect", "tap"];
const NEW_TYPES = ["reward", "victory", "lid", "fish"];

(async function () {
  // The old playSound types are still the ones game.js uses.
  const game = fs.readFileSync(path.join(root, "game.js"), "utf8");
  const used = [...game.matchAll(/playSound\(([^)]*)\)/g)]
    .flatMap((m) => [...m[1].matchAll(/"(\w+)"/g)].map((x) => x[1]));
  ok(used.length > 10, "found playSound calls in game.js");

  // ── every type exists and really makes a sound ──
  {
    const t = load();
    ok(t.audio && typeof t.audio.play === "function", "SealAudio global");
    ok(t.log.contexts === 0, "no context before the first tap");
    ok(t.audio.play("tap") === false, "play before the first tap does nothing");
    t.gesture();
    await t.audio.load();
    for (const name of [...new Set([...OLD_TYPES, ...NEW_TYPES, ...used])]) {
      t.tick();
      const before = t.log.started;
      ok(t.audio.has(name), "has " + name);
      ok(t.audio.play(name) === true, "plays " + name);
      ok(t.log.started > before, "starts a source for " + name);
    }
    ok(t.log.contexts === 1, "one context");
  }

  // ── synth versions work when the files cannot be loaded ──
  {
    const t = load({ fetchFails: true });
    t.gesture();
    const result = await t.audio.load();
    ok(result.failed.length > 0 && result.loaded.length === 0, "load() reports failures, does not reject");
    for (const name of t.audio.names) {
      t.tick();
      for (let i = 0; i < 5; i++) { t.tick(); ok(t.audio.play(name) === true, "synth fallback " + name); }
    }
  }

  // ── never throws ──
  {
    const t = load();
    t.gesture();
    for (const bad of ["nope", "", undefined, null, 42, {}, "__proto__", "constructor", "toString"]) {
      ok(t.audio.play(bad) === false, "unknown name " + String(bad));
      ok(t.audio.has(bad) === false, "has() false for " + String(bad));
    }
    const silent = load({ noAudio: true });
    silent.gesture();
    ok(silent.audio.play("correct") === false, "no Web Audio: false, no error");
    silent.audio.setVolume(0.5);
    silent.audio.setMuted(true);
    ok(silent.audio.music.start() === false, "no Web Audio: music does nothing");
    silent.audio.music.stop();
    ok(true, "calls without Web Audio survive");
  }

  // ── repeats, mute, volume ──
  {
    const t = load();
    t.gesture();
    ok(t.audio.play("coin") === true, "first coin");
    ok(t.audio.play("coin") === false, "instant repeat dropped");
    t.tick(100);
    ok(t.audio.play("coin") === true, "coin again after the gap");
    t.audio.setMuted(true);
    t.tick();
    ok(t.audio.play("coin") === false && t.audio.isMuted(), "muted");
    t.audio.setMuted(false);
    t.audio.sfx.setEnabled(false);
    t.tick();
    ok(t.audio.play("coin") === false, "effects off");
    ok(t.audio.music.isEnabled(), "music switch is separate from effects");
    t.audio.setVolume(7); ok(t.audio.getVolume() === 1, "volume clamped high");
    t.audio.setVolume(-1); ok(t.audio.getVolume() === 0, "volume clamped low");
    t.audio.setVolume("x"); ok(t.audio.getVolume() === 1, "volume ignores junk");
    t.document.visibilityState = "hidden";
    t.audio.sfx.setEnabled(true);
    t.tick();
    ok(t.audio.play("coin") === false, "nothing from a hidden page");
  }

  // ── a suspended context (Android WebView, Safari) ──
  {
    const t = load({ state: "suspended" });
    t.gesture();
    ok(t.audio.play("level") === true, "suspended context is resumed");
  }

  // ── music and waves ──
  {
    const t = load();
    t.audio.music.start();                       // asked before the first tap
    ok(!t.audio.music.isPlaying(), "music waits for a tap");
    t.gesture();
    ok(t.audio.music.isPlaying(), "music starts with the tap");
    const before = t.log.started;
    for (let i = 0; i < 40; i++) t.runTimers();  // schedules notes, would throw on bad values
    ok(t.log.started > before + 40, "music keeps playing");
    ok(!t.audio.ambience.isPlaying(), "waves are separate");
    t.audio.ambience.start();
    ok(t.audio.ambience.isPlaying(), "waves start");
    for (let i = 0; i < 10; i++) t.runTimers();
    t.audio.music.setEnabled(false);
    ok(!t.audio.music.isPlaying() && t.audio.ambience.isPlaying(), "music off, waves stay");
    t.audio.music.setEnabled(true);
    ok(t.audio.music.isPlaying(), "music back on");
    t.audio.music.stop();
    t.audio.ambience.stop();
    t.runTimers(); t.runTimers();
    ok(t.log.timers.length === 0, "stop() leaves no timers");
  }

  // ── opened by double click: <audio> instead of fetch ──
  {
    const t = load({ protocol: "file:" });
    t.gesture();
    ok(t.audio.play("correct") === true && t.log.played === 1, "file:// plays through <audio>");
    ok(t.log.fetched.length === 0, "file:// never fetches");
  }

  // ── files and licences ──
  {
    const t = load();
    const dir = path.join(root, "audio", "sfx");
    const licences = fs.readFileSync(path.join(root, "audio", "LICENSES.md"), "utf8");
    const wanted = Object.values(t.audio.manifest).flatMap((d) => d.files || []);
    const onDisk = fs.readdirSync(dir).filter((f) => !f.endsWith(".txt"));
    for (const f of wanted) ok(fs.existsSync(path.join(dir, f)), "file exists " + f);
    for (const f of onDisk) {
      ok(licences.includes("| " + f + " |"), "licence row for " + f);
      ok(wanted.includes(f), "file is used " + f);
      const head = fs.readFileSync(path.join(dir, f)).subarray(0, 12).toString("latin1");
      ok(head.startsWith("RIFF") && head.endsWith("WAVE"), "is a WAV " + f);
    }
    const total = onDisk.reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
    ok(total <= 500 * 1024, "sounds are under 500 KB, got " + total);
  }

  console.log(`audio: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
