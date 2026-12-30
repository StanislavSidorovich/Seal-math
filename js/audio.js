/* Sausage the Seal — sounds and calm background for 3.0.
 * Plain script, no modules, no build step. One global: window.SealAudio.
 * Offline only: short WAV files from audio/sfx/ plus sounds synthesised here.
 *
 *   SealAudio.play("correct")            sound effect by name (all old playSound types work)
 *   SealAudio.setVolume(0..1)            everything
 *   SealAudio.setMuted(true|false)       everything
 *   SealAudio.sfx.setEnabled(bool)       effects only
 *   SealAudio.music.start() / stop()     calm music, own switch and volume
 *   SealAudio.ambience.start() / stop()  quiet sea waves, own switch and volume
 *   SealAudio.unlock()                   call from a tap (also happens by itself)
 *
 * Nothing here throws: without Web Audio, without files, before the first tap or
 * with an unknown name the calls simply do nothing and return false.
 */
(function (root) {
  "use strict";

  var doc = root.document || null;

  // audio/sfx/ is found relative to this script, so index.html and
  // audio/preview.html can both load it.
  var basePath = "audio/sfx/";
  if (doc && doc.currentScript && doc.currentScript.src) {
    basePath = doc.currentScript.src.replace(/js\/audio\.js.*$/, "audio/sfx/");
  }

  // files  — variants picked at random (never the same twice in a row)
  // synth  — used when there are no files, or a file could not be loaded
  // gap    — ms; a repeat sooner than this is dropped
  // voices — how many copies may ring at once; the oldest is faded out
  var SOUNDS = {
    correct:     { files: ["correct-1.wav", "correct-2.wav", "correct-3.wav"], gain: [0.40, 0.55, 0.40], synth: "correct", gap: 220, voices: 1 },
    wrong:       { synth: "wrong",   boost: 1.3, gap: 300, voices: 1 },
    coin:        { files: ["coin.wav"], gain: [0.40], synth: "coin", gap: 90, voices: 3 },
    achievement: { synth: "reward",  boost: 1.4, gap: 700,  voices: 1 },
    level:       { synth: "level",   boost: 1.5, gap: 900,  voices: 1 },
    build:       { synth: "build",   boost: 1.2, gap: 500,  voices: 1 },
    perfect:     { synth: "victory", boost: 1.4, gap: 1500, voices: 1 },
    tap:         { files: ["tap.wav"], gain: [0.22], synth: "tap", gap: 60, voices: 2 },
    lid:         { synth: "lid",     gap: 150,  voices: 2 },
    fish:        { files: ["fish-1.wav", "fish-2.wav"], gain: [0.45, 0.45], synth: "fish", gap: 90, voices: 3 }
  };
  var ALIASES = { reward: "achievement", victory: "perfect", levelup: "level" };

  var ctx = null, nodes = null, listening = false;
  var volume = 1, muted = false;
  var channels = {
    sfx:      { enabled: true, volume: 1 },
    music:    { enabled: true, volume: 0.7 },
    ambience: { enabled: true, volume: 0.6 }
  };
  var buffers = {};      // file -> AudioBuffer
  var broken = {};       // file -> true, fall back to synth
  var elements = {};     // file -> [HTMLAudioElement], used on file://
  var lastPlayed = {};   // name -> ms
  var lastVariant = {};  // name -> index
  var active = {};       // name -> [voice]
  var loading = null;

  function now() { return Date.now(); }
  function clamp01(v) { v = Number(v); return isFinite(v) ? Math.min(1, Math.max(0, v)) : 1; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function hidden() { return !!(doc && doc.visibilityState === "hidden"); }
  // Opened by double click: fetch() is not allowed there, <audio> is.
  function isFileProtocol() { return !!(root.location && root.location.protocol === "file:"); }

  // ─── Context ────────────────────────────────────────────────────────────────
  function createContext() {
    if (ctx) return true;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      // no compressor here: it squashed coin, tap and fish to a quarter
      var master = ctx.createGain();
      master.connect(ctx.destination);
      nodes = { master: master };
      ["sfx", "music", "ambience"].forEach(function (name) {
        nodes[name] = ctx.createGain();
        nodes[name].connect(master);
      });
      applyGains();
    } catch (e) {
      ctx = null; nodes = null;
      return false;
    }
    return true;
  }

  function applyGains() {
    if (nodes) {
      nodes.master.gain.value = muted ? 0 : volume;
      Object.keys(channels).forEach(function (name) {
        nodes[name].gain.value = channels[name].enabled ? channels[name].volume : 0;
      });
    }
  }

  function resume() {
    if (!ctx || ctx.state === "running" || hidden()) return null;
    try {
      var p = ctx.resume();
      if (p && p.catch) p.catch(function () {});
      return p || null;
    } catch (e) { return null; }
  }

  // Call from inside a user gesture. Safe to call any number of times.
  function unlock() {
    if (!createContext()) { load(); return false; }
    var p = resume();
    if (p && p.then) p.then(startWanted, function () {});
    load();
    startWanted();
    return true;
  }

  function listen() {
    if (listening || !doc || !doc.addEventListener) return;
    listening = true;
    // pointerdown is not a user activation for touch on Android, so also the
    // events that fire when the finger lifts.
    ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(function (type) {
      doc.addEventListener(type, unlock, true);
    });
    doc.addEventListener("visibilitychange", function () {
      if (!ctx) return;
      if (hidden()) {
        try { var p = ctx.suspend(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
      } else {
        resume();
      }
    });
  }

  // ─── Files ──────────────────────────────────────────────────────────────────
  function allFiles() {
    var out = [];
    Object.keys(SOUNDS).forEach(function (name) {
      (SOUNDS[name].files || []).forEach(function (f) { out.push(f); });
    });
    return out;
  }

  // Resolves with { loaded: [...], failed: [...] }; never rejects.
  function load() {
    if (loading) return loading;
    if (isFileProtocol()) {
      allFiles().forEach(makeElements);
      return Promise.resolve({ loaded: [], failed: [] });
    }
    if (!ctx || !root.fetch) return Promise.resolve({ loaded: [], failed: [] });
    loading = Promise.all(allFiles().map(function (file) {
      return root.fetch(basePath + file)
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.arrayBuffer();
        })
        .then(function (data) {
          // callback form: older WebKit has no promise here
          return new Promise(function (ok, fail) { ctx.decodeAudioData(data, ok, fail); });
        })
        .then(function (buf) { buffers[file] = buf; return { file: file, ok: true }; })
        .catch(function () { broken[file] = true; return { file: file, ok: false }; });
    })).then(function (results) {
      return {
        loaded: results.filter(function (r) { return r.ok; }).map(function (r) { return r.file; }),
        failed: results.filter(function (r) { return !r.ok; }).map(function (r) { return r.file; })
      };
    });
    return loading;
  }

  function makeElements(file) {
    if (elements[file] || !root.Audio) return;
    elements[file] = [0, 1, 2].map(function () {
      var a = new root.Audio(basePath + file);
      a.preload = "auto";
      a.onerror = function () { broken[file] = true; };
      return a;
    });
  }

  // ─── Synth building blocks ──────────────────────────────────────────────────
  // One note with a soft attack and an exponential tail.
  function osc(out, t, o) {
    var src = ctx.createOscillator();
    var g = ctx.createGain();
    var attack = o.attack || 0.012;
    var end = t + attack + (o.hold || 0) + o.release;
    src.type = o.type || "sine";
    src.frequency.setValueAtTime(o.freq, t);
    if (o.to) src.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || o.release));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain, t + attack);
    if (o.hold) g.gain.setValueAtTime(o.gain, t + attack + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    src.connect(g);
    g.connect(out);
    src.start(t);
    src.stop(end + 0.05);
  }

  // Bell: fundamental plus two quieter, shorter overtones.
  function bell(out, t, freq, gain, len) {
    osc(out, t, { freq: freq, gain: gain, release: len });
    osc(out, t, { freq: freq * 2.0, gain: gain * 0.28, release: len * 0.55 });
    osc(out, t, { freq: freq * 3.01, gain: gain * 0.10, release: len * 0.3 });
  }

  var noiseBuffer = null;
  function noise(out, t, o) {
    if (!noiseBuffer) {
      var size = Math.floor(ctx.sampleRate * 2);
      noiseBuffer = ctx.createBuffer(1, size, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    }
    var src = ctx.createBufferSource();
    var filter = ctx.createBiquadFilter();
    var g = ctx.createGain();
    var attack = o.attack || 0.004;
    var end = t + attack + o.release;
    src.buffer = noiseBuffer;
    src.loop = true;
    filter.type = o.filter || "lowpass";
    filter.frequency.setValueAtTime(o.freq, t);
    if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, end);
    filter.Q.value = o.q || 0.8;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(t, Math.random());
    src.stop(end + 0.05);
  }

  // Wooden knock: low body, one inharmonic partial, a tiny click of noise.
  function knock(out, t, freq, gain) {
    osc(out, t, { freq: freq, to: freq * 0.8, gain: gain, attack: 0.003, release: 0.11 });
    osc(out, t, { freq: freq * 2.76, gain: gain * 0.35, attack: 0.002, release: 0.05 });
    noise(out, t, { filter: "bandpass", freq: freq * 6, q: 1.2, gain: gain * 0.5, release: 0.025 });
  }

  var SYNTHS = {
    correct: function (out, t) {
      var root_ = pick([523.25, 587.33, 659.25]);
      bell(out, t, root_, 0.16, 0.35);
      bell(out, t + 0.09, root_ * 1.26, 0.14, 0.35);
      bell(out, t + 0.18, root_ * 1.5, 0.13, 0.5);
    },
    // two soft rounded notes going down a little — "not yet", not a buzzer
    wrong: function (out, t) {
      osc(out, t, { freq: 329.63, gain: 0.13, attack: 0.04, release: 0.28 });
      osc(out, t + 0.17, { freq: 293.66, gain: 0.12, attack: 0.04, release: 0.42 });
      osc(out, t + 0.17, { type: "triangle", freq: 146.83, gain: 0.05, attack: 0.06, release: 0.4 });
    },
    coin: function (out, t) {
      bell(out, t, 1046.5, 0.10, 0.12);
      bell(out, t + 0.07, 1567.98, 0.11, 0.3);
    },
    reward: function (out, t) {
      [659.25, 783.99, 1046.5, 1318.51].forEach(function (f, i) { bell(out, t + i * 0.09, f, 0.12, 0.6); });
      noise(out, t + 0.3, { filter: "highpass", freq: 6000, gain: 0.025, attack: 0.15, release: 0.5 });
    },
    level: function (out, t) {
      [392, 523.25, 659.25, 783.99].forEach(function (f, i) {
        bell(out, t + i * 0.11, f, 0.12, 0.4);
        osc(out, t + i * 0.11, { type: "triangle", freq: f / 2, gain: 0.05, release: 0.25 });
      });
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f) {
        osc(out, t + 0.48, { type: "triangle", freq: f, gain: 0.05, attack: 0.04, hold: 0.2, release: 0.6 });
      });
    },
    build: function (out, t) {
      knock(out, t, 190, 0.22);
      knock(out, t + 0.16, 215, 0.20);
      knock(out, t + 0.32, 250, 0.22);
      [523.25, 783.99, 1046.5].forEach(function (f, i) { bell(out, t + 0.5 + i * 0.07, f, 0.09, 0.5); });
    },
    victory: function (out, t) {
      // ta-ta-taaa, then a held major chord with sparkle on top
      [[523.25, 0], [523.25, 0.14], [783.99, 0.28]].forEach(function (n) {
        osc(out, t + n[1], { type: "triangle", freq: n[0], gain: 0.13, release: 0.22 });
        bell(out, t + n[1], n[0], 0.08, 0.2);
      });
      [261.63, 523.25, 659.25, 783.99, 1046.5].forEach(function (f) {
        osc(out, t + 0.5, { type: "triangle", freq: f, gain: 0.055, attack: 0.05, hold: 0.45, release: 0.9 });
      });
      [1318.51, 1567.98, 2093].forEach(function (f, i) { bell(out, t + 0.62 + i * 0.13, f, 0.06, 0.5); });
    },
    tap: function (out, t) {
      osc(out, t, { freq: 720, to: 480, gain: 0.08, attack: 0.004, release: 0.06 });
    },
    lid: function (out, t) {
      knock(out, t, 150, 0.30);
      knock(out, t + 0.055, 205, 0.12);
    },
    fish: function (out, t) {
      osc(out, t, { freq: 380, to: 900, glide: 0.09, gain: 0.16, attack: 0.006, release: 0.12 });
      noise(out, t + 0.04, { filter: "bandpass", freq: 2600, to: 900, gain: 0.07, attack: 0.02, release: 0.2 });
    }
  };

  // ─── Effects ────────────────────────────────────────────────────────────────
  function stopVoice(v) {
    try {
      if (v.element) { v.element.pause(); return; }
      var t = ctx.currentTime;
      v.gain.gain.setValueAtTime(v.level, t);
      v.gain.gain.linearRampToValueAtTime(0, t + 0.04);
    } catch (e) {}
  }

  function addVoice(name, voice, max) {
    var list = active[name] || (active[name] = []);
    list.push(voice);
    while (list.length > max) stopVoice(list.shift());
  }

  function variantOf(name, count) {
    var i = Math.floor(Math.random() * count);
    if (count > 1 && i === lastVariant[name]) i = (i + 1) % count;
    lastVariant[name] = i;
    return i;
  }

  function playElement(name, def, file, level) {
    var pool = elements[file];
    if (!pool || broken[file]) return false;
    var a = pool.shift();
    pool.push(a);
    a.volume = clamp01(level * volume * channels.sfx.volume);
    try { a.currentTime = 0; } catch (e) {}
    var p = a.play();
    if (p && p.catch) p.catch(function () {});
    addVoice(name, { element: a }, def.voices);
    return true;
  }

  function sound(name, def) {
    var i = def.files ? variantOf(name, def.files.length) : 0;
    var file = def.files && def.files[i];
    var level = def.gain ? def.gain[i] : 1;
    if (file && isFileProtocol()) {
      makeElements(file);
      if (playElement(name, def, file, level)) return true;
    }
    if (!ctx) return false;
    var t = ctx.currentTime + 0.005;
    var g = ctx.createGain();
    g.connect(nodes.sfx);
    if (file && buffers[file]) {
      var src = ctx.createBufferSource();
      src.buffer = buffers[file];
      g.gain.value = level;
      src.connect(g);
      src.start(t);
    } else {
      level = def.boost || 1;
      g.gain.value = level;
      SYNTHS[def.synth](g, t);
    }
    addVoice(name, { gain: g, level: level }, def.voices);
    return true;
  }

  function canonical(name) {
    if (typeof name !== "string") return null;
    if (Object.prototype.hasOwnProperty.call(ALIASES, name)) name = ALIASES[name];
    return Object.prototype.hasOwnProperty.call(SOUNDS, name) ? name : null;
  }

  function play(name) {
    try {
      var key = canonical(name);
      if (!key || muted || !channels.sfx.enabled || hidden()) return false;
      // Inside a gesture we may create the context right now.
      var activation = root.navigator && root.navigator.userActivation;
      if (!ctx && activation && activation.isActive) unlock();
      if (!ctx && !isFileProtocol()) return false;
      var def = SOUNDS[key];
      var at = now();
      if (lastPlayed[key] !== undefined && at - lastPlayed[key] < def.gap) return false;
      lastPlayed[key] = at;
      if (ctx && ctx.state !== "running" && !isFileProtocol()) {
        // Never schedule on a sleeping context: it would all sound at once later.
        var p = resume();
        if (!p || !p.then) return false;
        p.then(function () {
          if (now() - at < 400 && !muted && channels.sfx.enabled) sound(key, def);
        }, function () {});
        return true;
      }
      return sound(key, def);
    } catch (e) {
      return false;
    }
  }

  // ─── Music and waves ────────────────────────────────────────────────────────
  // No beat and no repeating loop on purpose (the old one sounded like a clock):
  // long overlapping chords, a few bell notes at irregular times.
  var CHORDS = [
    [130.81, 196.00, 329.63, 493.88],  // Cmaj7
    [110.00, 164.81, 261.63, 392.00],  // Am7
    [87.31, 174.61, 261.63, 329.63],   // Fmaj7
    [98.00, 196.00, 293.66, 440.00],   // Gsus
    [146.83, 220.00, 349.23, 523.25]   // Dm7
  ];
  var MELODY = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];

  function makeLoop(name, begin) {
    var wanted = false, bus = null, timers = [];

    function halt() {
      timers.forEach(function (id) { root.clearTimeout(id); });
      timers = [];
      if (bus) {
        var old = bus;
        bus = null;
        try {
          old.gain.setValueAtTime(1, ctx.currentTime);
          old.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
          root.setTimeout(function () { old.disconnect(); }, 1500);
        } catch (e) {}
      }
    }

    function every(slot, delay, step) {
      timers[slot] = root.setTimeout(function () {
        var next = 1000;
        if (bus && ctx.state === "running" && !hidden() && !muted) {
          try { next = step(bus, ctx.currentTime + 0.05); } catch (e) {}
        }
        every(slot, next, step);
      }, delay);
    }

    function run() {
      if (!wanted || bus || !ctx || !channels[name].enabled) return;
      try {
        bus = ctx.createGain();
        bus.connect(nodes[name]);
        begin(every);
      } catch (e) { halt(); }
    }

    return {
      run: run,
      api: {
        start: function () { wanted = true; run(); return !!bus; },
        stop: function () { wanted = false; halt(); },
        setEnabled: function (on) {
          channels[name].enabled = !!on;
          applyGains();
          if (on) run(); else halt();
        },
        isEnabled: function () { return channels[name].enabled; },
        isPlaying: function () { return !!bus; },
        setVolume: function (v) { channels[name].volume = clamp01(v); applyGains(); }
      }
    };
  }

  var music = makeLoop("music", function (every) {
    var last = -1, note = 2, left = 0;
    every(0, 100, function (out, t) {
      var i = Math.floor(Math.random() * CHORDS.length);
      if (i === last) i = (i + 1) % CHORDS.length;
      last = i;
      var len = rnd(8, 11);
      CHORDS[i].forEach(function (f, n) {
        osc(out, t + n * 0.25, { freq: f, gain: 0.035, attack: 3, hold: len - 5, release: 4 });
        osc(out, t + n * 0.25, { type: "triangle", freq: f * 1.003, gain: 0.010, attack: 3.5, hold: len - 5.5, release: 4 });
      });
      return len * 1000;
    });
    every(1, 3000, function (out, t) {
      if (left <= 0) left = Math.floor(rnd(2, 5));
      // walk to a neighbouring note, so it sounds like a phrase
      note = Math.max(0, Math.min(MELODY.length - 1, note + pick([-2, -1, 1, 2])));
      bell(out, t, MELODY[note], 0.040, rnd(1.4, 2.4));
      left -= 1;
      return left > 0 ? rnd(700, 1600) : rnd(6000, 12000);
    });
  });

  var ambience = makeLoop("ambience", function (every) {
    every(0, 200, function (out, t) {
      var len = rnd(4, 7);
      noise(out, t, { freq: rnd(350, 600), to: rnd(220, 320), gain: rnd(0.05, 0.08), attack: len * 0.45, release: len * 0.55 });
      return len * rnd(750, 1100);
    });
  });

  function startWanted() {
    music.run();
    ambience.run();
  }

  var api = {
    play: play,
    unlock: unlock,
    load: load,
    names: Object.keys(SOUNDS),
    aliases: ALIASES,
    has: function (name) { return canonical(name) !== null; },
    setVolume: function (v) {
      volume = clamp01(v);
      applyGains();
    },
    getVolume: function () { return volume; },
    setMuted: function (on) {
      muted = !!on;
      applyGains();
      if (muted) {
        Object.keys(elements).forEach(function (f) {
          elements[f].forEach(function (a) { a.pause(); });
        });
      }
    },
    isMuted: function () { return muted; },
    sfx: {
      setEnabled: function (on) { channels.sfx.enabled = !!on; applyGains(); },
      isEnabled: function () { return channels.sfx.enabled; },
      setVolume: function (v) { channels.sfx.volume = clamp01(v); applyGains(); }
    },
    music: music.api,
    ambience: ambience.api,
    // read-only, for tests and the preview page
    manifest: SOUNDS
  };

  listen();
  root.SealAudio = api;
})(typeof window !== "undefined" ? window : this);
