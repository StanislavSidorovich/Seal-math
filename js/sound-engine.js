/* Sausage the Seal — sound effects, background music and the voice.
 * Plain script, no modules, no build step. One global: window.SealAudio.
 * Offline only: short WAV files from audio/sfx/ plus effects synthesised here.
 *
 *   SealAudio.play("correct")            sound effect by name (all old playSound types work)
 *   SealAudio.setVolume(0..1)            everything
 *   SealAudio.setMuted(true|false)       everything
 *   SealAudio.sfx.setEnabled(bool)       effects only
 *   SealAudio.stop()                     cut off whatever is ringing
 *   SealAudio.music.setFile(url, opts)   the looped tune wanted now; a change
 *                                        crossfades. opts: level 0..1, loopStart
 *                                        and loopLength in seconds (else: whole file)
 *   SealAudio.music.start() / stop()     own switch: music.setEnabled(bool)
 *   SealAudio.voice.play([urls], done)   reads files one after another; stops what
 *                                        was being read, the music steps back.
 *                                        Before the first tap it waits for it.
 *   SealAudio.voice.stop()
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
    basePath = doc.currentScript.src.replace(/js\/sound-engine\.js.*$/, "audio/sfx/");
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
    sfx:   { enabled: true, volume: 1 },
    music: { enabled: true, volume: 1 }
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
      ["sfx", "music", "hush", "voice"].forEach(function (name) { nodes[name] = ctx.createGain(); });
      nodes.sfx.connect(master);
      nodes.music.connect(nodes.hush);   // quieter while the voice reads
      nodes.hush.connect(master);
      nodes.voice.connect(master);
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
    if (p && p.then) p.then(function () { runMusic(); runVoice(); }, function () {});
    load();
    runMusic();
    runVoice();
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
        stopVoice();
        stopAll();   // or the rest of a fanfare would sound on the way back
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

  function stopAll() {
    Object.keys(active).forEach(function (name) {
      active[name].splice(0).forEach(stopVoice);
    });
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
    if (name !== "tap") duckMusic();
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

  // ─── Music ──────────────────────────────────────────────────────────────────
  // One looped tune at a time (two for the length of a crossfade): track gain
  // -> duck -> the music channel, so the master mute and volume and a suspended
  // context (hidden tab) apply to it like to everything else. A decoded tune is
  // large, so only the one playing is kept; of the others only the file's bytes.
  var FADE = 1.5;          // seconds, between two tunes
  var RATE = 32000;        // what the music files are made at
  var RETRY = 60000;       // ms before a file that failed is asked for again
  var wanted = null;       // { file, level, loopStart, loopLength }
  var musicWanted = false, current = null, loadingFile = null, duck = null;
  var bytes = {}, failedAt = {}, positions = {};

  function ramp(gain, from, to, seconds) {
    var t = ctx.currentTime;
    if (gain.cancelScheduledValues) gain.cancelScheduledValues(t);
    gain.setValueAtTime(from, t);
    gain.linearRampToValueAtTime(to, t + seconds);
  }

  // Fade a track out, and remember where it was so it goes on from there.
  function release(track, seconds) {
    try {
      var played = track.offset + Math.max(0, ctx.currentTime - track.startedAt);
      positions[track.file] = track.length ? played % track.length : 0;
      ramp(track.gain.gain, track.gain.gain.value, 0, seconds);
      track.source.stop(ctx.currentTime + seconds + 0.05);
      if (!seconds) track.source.disconnect();
    } catch (e) {}
  }

  function haltMusic() {
    if (current) release(current, 0);
    current = null;
  }

  function startTrack(want, buffer) {
    try {
      if (!duck) { duck = ctx.createGain(); duck.connect(nodes.music); }
      var source = ctx.createBufferSource();
      var gain = ctx.createGain();
      var length = want.loopLength || buffer.duration || 0;
      var offset = length ? (positions[want.file] || 0) % length : 0;
      source.buffer = buffer;
      source.loop = true;
      if (want.loopLength) {
        source.loopStart = want.loopStart;
        source.loopEnd = want.loopStart + want.loopLength;
      }
      source.connect(gain);
      gain.connect(duck);
      ramp(gain.gain, 0, want.level, FADE);
      source.start(0, (want.loopStart || 0) + offset);
      if (current) release(current, FADE);
      current = { file: want.file, level: want.level, source: source, gain: gain,
                  length: length, offset: offset, startedAt: ctx.currentTime };
    } catch (e) {}
  }

  // At the files' own rate the decoded tune is a third smaller than at the
  // speaker's rate. Callback form: older WebKit has no promise here.
  function decode(data) {
    var OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    var decoder = ctx;
    try { if (OAC) decoder = new OAC(1, 1, RATE); } catch (e) {}
    return new Promise(function (ok, fail) { decoder.decodeAudioData(data, ok, fail); });
  }

  // Brings what is playing in line with what is wanted. Safe to call any time.
  function runMusic() {
    if (!musicWanted || !wanted || !ctx || !channels.music.enabled) return;
    var file = wanted.file;
    if (current && current.file === file) {
      if (current.level !== wanted.level) {
        ramp(current.gain.gain, current.gain.gain.value, wanted.level, FADE);
        current.level = wanted.level;
      }
      return;
    }
    // file:// cannot fetch: the game stays silent there.
    if (loadingFile || !root.fetch || isFileProtocol()) return;
    if (failedAt[file] !== undefined && now() - failedAt[file] < RETRY) return;
    loadingFile = file;
    var got = bytes[file] ? Promise.resolve(bytes[file]) : root.fetch(file).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    });
    got.then(function (data) {
      bytes[file] = data;
      return decode(data.slice(0));   // decoding takes the buffer away
    }).then(function (buffer) {
      loadingFile = null;
      delete failedAt[file];
      if (musicWanted && channels.music.enabled && wanted && wanted.file === file) startTrack(wanted, buffer);
      else runMusic();                // another tune was asked for meanwhile
    }).catch(function () {
      loadingFile = null;
      delete bytes[file];
      failedAt[file] = now();
      if (wanted && wanted.file !== file) runMusic();
    });
  }

  // While an effect rings the tune steps back a little.
  function duckMusic() {
    if (!current || !duck) return;
    try {
      var t = ctx.currentTime, g = duck.gain;
      if (g.cancelScheduledValues) g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(0.55, t + 0.08);
      g.setValueAtTime(0.55, t + 0.6);
      g.linearRampToValueAtTime(1, t + 1.3);
    } catch (e) {}
  }

  var music = {
    setFile: function (url, opts) {
      opts = opts || {};
      wanted = url ? {
        file: url,
        level: opts.level === undefined ? 0.7 : clamp01(opts.level),
        loopStart: opts.loopStart || 0,
        loopLength: opts.loopLength || 0
      } : null;
      if (!wanted) haltMusic(); else runMusic();
    },
    start: function () { musicWanted = true; runMusic(); return !!current; },
    stop: function () { musicWanted = false; haltMusic(); },
    setEnabled: function (on) {
      channels.music.enabled = !!on;
      applyGains();
      if (on) runMusic(); else haltMusic();
    },
    isEnabled: function () { return channels.music.enabled; },
    isPlaying: function () { return !!current; },
    playing: function () { return current ? current.file : null; },
    setVolume: function (v) { channels.music.volume = clamp01(v); applyGains(); }
  };

  // ─── Voice ──────────────────────────────────────────────────────────────────
  // One reading at a time: { files, done, begun, sources }. It asks for its files
  // when it is played and keeps their bytes; a missing one is left out.
  var GAP = 0.4;           // seconds between two files
  var HUSH = 0.25;         // the music's share while the voice reads
  var reading = null;

  function hush(level, seconds) {
    try { ramp(nodes.hush.gain, nodes.hush.gain.value, level, seconds); } catch (e) {}
  }

  function endReading() {
    var was = reading;
    reading = null;
    if (was.sources) hush(1, 0.6);
    if (was.done) was.done();
  }

  function stopVoice() {
    if (!reading) return;
    (reading.sources || []).forEach(function (s) {
      s.onended = null;
      try { s.stop(); } catch (e) {}
      try { s.disconnect(); } catch (e) {}
    });
    endReading();
  }

  function voiceBroken(file) {
    return failedAt[file] !== undefined && now() - failedAt[file] < RETRY;
  }

  function voiceSupported() {
    return !!((root.AudioContext || root.webkitAudioContext) && root.fetch) && !isFileProtocol();
  }

  function loadVoice(file) {
    if (voiceBroken(file)) return Promise.resolve(null);
    var got = bytes[file] ? Promise.resolve(bytes[file]) : root.fetch(file).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    });
    return got.then(function (data) {
      bytes[file] = data;
      return decode(data.slice(0));
    }).catch(function () {
      delete bytes[file];
      failedAt[file] = now();
      return null;
    });
  }

  function runVoice() {
    if (!reading || reading.begun || !ctx || ctx.state !== "running") return;
    var mine = reading;
    mine.begun = true;
    Promise.all(mine.files.map(loadVoice)).then(function (clips) {
      if (reading !== mine) return;      // stopped, or another phrase by now
      clips = clips.filter(Boolean);
      if (!clips.length) return endReading();
      hush(HUSH, 0.15);
      var at = ctx.currentTime + 0.1;
      mine.sources = clips.map(function (clip) {
        var source = ctx.createBufferSource();
        source.buffer = clip;
        source.connect(nodes.voice);
        source.start(at);
        at += (clip.duration || 0) + GAP;
        return source;
      });
      mine.sources[clips.length - 1].onended = function () { if (reading === mine) endReading(); };
    }).catch(function () { if (reading === mine) stopVoice(); });
  }

  // True when it will be read: now, or after the first tap.
  function playVoice(files, done) {
    stopVoice();
    if (muted || hidden() || !voiceSupported() || !files || !files.length) return false;
    reading = { files: files, done: done, begun: false, sources: null };
    var p = resume();
    if (p && p.then) p.then(runVoice, function () {});
    runVoice();
    return true;
  }

  var api = {
    play: play,
    stop: stopAll,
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
        stopVoice();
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
    music: music,
    voice: {
      play: playVoice,
      stop: stopVoice,
      supported: voiceSupported,
      broken: voiceBroken,             // would not load a moment ago
      isReading: function () { return !!reading; }
    },
    // read-only, for tests and the preview page
    manifest: SOUNDS
  };

  listen();
  root.SealAudio = api;
})(typeof window !== "undefined" ? window : this);
