// Tests for js/sound-engine.js and js/audio.js without a DOM. Part of npm test.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { check } = require("./lib");

const root = path.join(__dirname, "..");
const code = fs.readFileSync(path.join(root, "js", "sound-engine.js"), "utf8");
const gameSide = fs.readFileSync(path.join(root, "js", "audio.js"), "utf8");

const ok = (cond, what) => check("audio: " + what, cond);

// ── A Web Audio stand-in that is as strict as a browser where it matters ──
function fakeContext(log, state) {
  const param = () => ({
    value: 1,
    setValueAtTime(v, t) { if (!isFinite(v) || !isFinite(t) || t < 0) throw new Error("bad value " + v + " @" + t); },
    linearRampToValueAtTime(v, t) { this.setValueAtTime(v, t); },
    exponentialRampToValueAtTime(v, t) { if (v <= 0) throw new RangeError("exponential ramp to " + v); this.setValueAtTime(v, t); }
  });
  const node = (extra) => Object.assign({ connect() {}, disconnect() {} }, extra);
  const source = (extra) => node(Object.assign({ start(when, at) { this.at = at; log.started++; log.sources.push(this); }, stop(t) { this.stopped = t || true; } }, extra));
  return class {
    get currentTime() { return log.clock.ctx; }
    constructor() { this.state = state || "running"; this.sampleRate = 8000; this.destination = {}; log.contexts++; }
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
  const log = { contexts: 0, started: 0, fetched: [], timers: [], played: 0, sources: [], clock: { ctx: 0 } };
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
    audio: window.SealAudio, log, listeners, document, clock: log.clock,
    tick(ms = 5000) { clock += ms; },
    gesture() { (listeners.pointerup || []).forEach((fn) => fn()); },
    runTimers() { log.timers.splice(0).forEach((t) => t.fn && t.fn()); }
  };
}

const OLD_TYPES = ["correct", "wrong", "coin", "achievement", "build", "level", "perfect", "tap"];
const NEW_TYPES = ["reward", "victory", "lid", "fish"];

module.exports = (async function () {
  // Every type the game asks playSound() for.
  const game = fs.readdirSync(path.join(root, "js")).filter(f => f !== "sound-engine.js")
    .map(f => fs.readFileSync(path.join(root, "js", f), "utf8")).join("\n");
  const used = [...game.matchAll(/playSound\(([^)]*)\)/g)]
    .flatMap((m) => [...m[1].matchAll(/"(\w+)"/g)].map((x) => x[1]));
  ok(used.length > 10, "found playSound calls in the game");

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

  // ── music: one looped file ──
  {
    const t = load();
    t.audio.music.start();                       // asked before the first tap
    ok(!t.audio.music.isPlaying(), "music waits for a tap");
    t.gesture();
    ok(!t.audio.music.isPlaying() && !t.log.fetched.some((u) => !/\.wav$/.test(u)), "no music without a file");
    t.audio.music.setFile("audio/music.ogg");
    await new Promise((r) => setImmediate(r));
    ok(t.audio.music.isPlaying(), "music plays the file");
    t.audio.music.setEnabled(false);
    ok(!t.audio.music.isPlaying(), "music off");
    t.audio.music.setEnabled(true);
    await new Promise((r) => setImmediate(r));
    ok(t.audio.music.isPlaying(), "music back on");
    t.audio.music.stop();
    ok(!t.audio.music.isPlaying(), "music stopped");
    ok(t.log.timers.length === 0, "music needs no timers");
  }

  // ── music: tunes change, nothing plays twice, a missing file is silence ──
  {
    const settle = () => new Promise((r) => setImmediate(r));
    const t = load();
    const sources = () => t.log.sources.filter((s) => s.buffer && s.loop);
    const ringing = () => sources().filter((s) => !s.stopped);
    const mp3 = () => t.log.fetched.filter((u) => u.endsWith(".mp3")).join();
    const calm = { level: 0.3, loopStart: 0.5, loopLength: 100 };
    t.audio.music.setFile("a.mp3", calm);
    t.audio.music.start();
    ok(mp3() === "", "no music is loaded before the first tap");
    t.gesture(); t.gesture();
    t.audio.music.start(); t.audio.music.setFile("a.mp3", calm);
    await settle();
    t.gesture(); t.audio.music.start(); t.audio.music.setFile("a.mp3", calm);
    ok(sources().length === 1 && mp3() === "a.mp3", "one tune, loaded once, however often it is asked for");
    ok(sources()[0].loopStart === 0.5 && sources()[0].loopEnd === 100.5 && sources()[0].at === 0.5, "loops the marked part");

    t.clock.ctx = 30;
    t.audio.music.setFile("b.mp3", { level: 0.15, loopStart: 0.5, loopLength: 80 });
    ok(ringing().length === 1 && t.audio.music.playing() === "a.mp3", "the old tune rings while the next one loads");
    await settle();
    ok(sources().length === 2 && ringing().length === 1 && t.audio.music.playing() === "b.mp3", "then crossfades to it");
    ok(sources()[0].stopped > 30 + 1.4 && sources()[0].stopped < 30 + 2.1, "the old one stops after the fade, not at once");

    t.clock.ctx = 40;
    t.audio.music.setFile("a.mp3", calm);
    await settle();
    ok(mp3() === "a.mp3,b.mp3", "a file is downloaded once");
    ok(sources()[2].at === 30.5, "a tune goes on where it stopped, got " + sources()[2].at);

    // asked back before the other one arrived
    t.audio.music.setFile("b.mp3", calm);
    t.audio.music.setFile("a.mp3", calm);
    await settle(); await settle();
    ok(ringing().length === 1 && t.audio.music.playing() === "a.mp3", "a quick there and back leaves one tune");

    t.audio.music.setEnabled(false);
    ok(ringing().length === 0, "switched off: nothing rings");
    t.audio.music.setEnabled(true);
    await settle();
    ok(ringing().length === 1, "switched on: one tune");

    const gone = load({ fetchFails: true });
    gone.audio.music.setFile("a.mp3", calm);
    gone.audio.music.start();
    gone.gesture();
    await settle(); await settle();
    gone.gesture(); gone.gesture();
    await settle();
    ok(!gone.audio.music.isPlaying() && gone.log.fetched.filter((u) => u === "a.mp3").length === 1, "a missing file: silence, not asked for on every tap");
    ok(gone.audio.play("correct") === true, "effects still work without the music");
    gone.tick(61000); gone.gesture();
    ok(gone.log.fetched.filter((u) => u === "a.mp3").length === 2, "asked again later");

    const local = load({ protocol: "file:" });
    local.audio.music.setFile("a.mp3", calm); local.audio.music.start(); local.gesture();
    ok(local.log.fetched.length === 0 && !local.audio.music.isPlaying(), "file://: silent, no fetch");
  }

  // ── voice: one reading at a time, after the first tap, a missing file is silence ──
  {
    const settle = async () => { for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); };
    const clips = (t) => t.log.sources.filter((s) => s.buffer && !s.loop);
    const t = load();
    let ended = 0;
    ok(t.audio.voice.play(["a.mp3", "b.mp3"], () => ended++) === true && t.log.fetched.length === 0, "the voice waits for a tap");
    t.gesture(); await settle();
    ok(clips(t).length === 2 && t.audio.voice.isReading(), "then reads its files in a row");
    clips(t)[1].onended();
    ok(ended === 1 && !t.audio.voice.isReading(), "says when it has finished");
    t.audio.voice.play(["a.mp3"], () => ended++); await settle();
    t.audio.voice.play(["b.mp3"]); await settle();
    ok(clips(t)[2].stopped && ended === 2 && !clips(t)[3].stopped, "a new phrase stops the one before");
    ok(t.log.fetched.filter((u) => u === "a.mp3").length === 1, "a phrase is downloaded once");
    t.audio.setMuted(true);
    ok(clips(t)[3].stopped && t.audio.voice.play(["a.mp3"]) === false, "mute stops it and keeps it silent");
    t.audio.setMuted(false);
    t.audio.voice.play(["a.mp3"]); t.audio.voice.stop(); await settle();
    ok(clips(t).length === 4, "stopped while it loads: nothing sounds");
    t.audio.voice.play(["a.mp3"]); await settle();
    t.document.visibilityState = "hidden"; t.listeners.visibilitychange.forEach((fn) => fn());
    ok(!t.audio.voice.isReading(), "a hidden page is silent");

    const gone = load({ fetchFails: true });
    gone.gesture();
    let done = 0;
    gone.audio.voice.play(["a.mp3"], () => done++); await settle();
    ok(done === 1 && gone.audio.voice.broken("a.mp3") && !gone.audio.voice.isReading(), "a missing phrase: silence, and the game is told");
    ok(load({ protocol: "file:" }).audio.voice.play(["a.mp3"]) === false && load({ noAudio: true }).audio.voice.play(["a.mp3"]) === false, "no voice where it cannot play");
  }

  // ── which screen plays what, and the player's switch ──
  {
    const classes = new Set(), lucky = { hidden: true }, calls = {};
    const music = { setEnabled: (v) => { calls.on = v; }, setFile: (f, o) => { calls.file = f; calls.level = o.level; calls.loop = o; }, start: () => {} };
    const sandbox = {
      state: { music: true, muted: false },
      $: () => lucky,
      setTimeout: () => {},
      document: { addEventListener() {}, body: { classList: { contains: (c) => classes.has(c) } } },
      window: { SealAudio: { music, setMuted() {}, setVolume() {} } }
    };
    vm.runInNewContext(gameSide, sandbox);
    const at = (name) => { classes.clear(); if (name) classes.add(name); vm.runInContext("syncMusic()", sandbox); return { ...calls }; };
    const calm = at(), mission = at("in-mission"), mini = at("in-mini");
    lucky.hidden = false; const catching = at(); lucky.hidden = true;
    ok(calm.file.endsWith("peaceful.mp3") && mission.file.endsWith("underwater.mp3"), "calm screens and missions have their own tunes");
    ok(mission.level === calm.level / 2 && calm.level <= 0.35, "the mission is half as loud, and calm is low");
    ok(mini.file === calm.file && mini.level === mission.level && catching.level === mini.level, "mini-games: the calm tune, quietly");
    ok(calm.on === true, "music is on by default");
    sandbox.state = { muted: false };
    ok(at().on === true, "a state without the field plays");
    sandbox.state = { music: false };
    ok(at().on === false, "the switch turns it off");
    sandbox.state = { music: true, muted: true };
    ok(at().on === false, "mute turns it off too");
    vm.runInContext("syncSound()", sandbox);
    sandbox.state = { music: true };
    vm.runInContext("syncSound()", sandbox);
    ok(calls.on === true, "another player's settings apply with the sound settings");

    // the loop lengths in js/audio.js against the files (constant bit rate MP3)
    const tunes = [...gameSide.matchAll(/file:"(audio\/music\/[\w-]+\.mp3)",\s*loop:([\d.]+)/g)];
    ok(tunes.length === 2, "two tunes");
    for (const [, file, loop] of tunes) {
      const data = fs.readFileSync(path.join(root, file));
      const kbps = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
      const first = data.indexOf(0xff);
      const seconds = (data.length - first) * 8 / (kbps[data[first + 2] >> 4] * 1000);
      ok(Math.abs(seconds - (Number(loop) + 1)) < 0.2, file + " is its loop plus one second, got " + seconds);
      ok(data.length <= 1.2e6, file + " is at most 1.2 MB, got " + data.length);
      ok(fs.readFileSync(path.join(root, "audio", "LICENSES.md"), "utf8").includes("| " + path.basename(file) + " |"), "licence row for " + file);
    }
  }

  // ── the game's side: one event, one sound; the player's mute and volume ──
  {
    const asked = [], timers = [];
    let click = null, stopped = 0, muted = null, volume = null;
    const sandbox = {
      state: { muted: false, volume: 0.4 },
      setTimeout: (fn) => timers.push(fn),
      document: { addEventListener: (type, fn) => { click = fn; } },
      window: { SealAudio: { play: (n) => asked.push(n), stop: () => stopped++, setMuted: (v) => { muted = v; }, setVolume: (v) => { volume = v; } } }
    };
    vm.runInNewContext(gameSide, sandbox);
    const run = (code) => { vm.runInContext(code, sandbox); timers.splice(0).forEach((f) => f()); return asked.splice(0).join(); };
    ok(run('playSound("coin"); playSound("achievement")') === "achievement", "buying with an achievement is one sound");
    ok(run('playSound("level"); playSound("correct"); playSound("achievement")') === "level", "a level-up answer is one sound");
    ok(run('playSound("wrong"); playSound("achievement")') === "wrong", "a mistake never sounds like a reward");
    ok(run('playSound("perfect"); playSound("level"); playSound("achievement")') === "perfect", "a win is one sound");
    ok(muted === false && volume === 0.4, "the player's mute and volume are passed on");
    sandbox.state = { muted: true };
    run('playSound("tap")');
    ok(muted === true && volume === 1, "another player's mute applies");
    click({ target: { closest: () => ({}) } });
    ok(run("") === "tap", "a main button clicks");
    click({ target: { closest: () => null } });
    ok(run("") === "", "other taps are silent");
    ok(run('playSound("coin"); stopSounds()') === "" && stopped === 1, "leaving drops the pending sound");
  }

  // ── stop() and a hidden page cut off what is ringing ──
  {
    const t = load();
    t.gesture();
    ok(t.audio.play("perfect") === true, "fanfare starts");
    t.audio.stop();
    t.document.visibilityState = "hidden";
    (t.listeners.visibilitychange || []).forEach((fn) => fn());
    ok(t.audio.play("tap") === false, "silent while hidden");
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

})();
