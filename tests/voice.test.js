// The voice: every mission of the main screen has a phrase in both languages,
// the lists of files agree, the script takes WaveNet voices only, and the game
// reads each mission once by itself.
"use strict";
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { pathToFileURL } = require("url");
const { createGame, makeElement, ROOT } = require("./harness");
const { check } = require("./lib");

const ok = (cond, what, detail) => check("voice: " + what, cond, detail);
const phrases = createGame().run("VOICE_PHRASES"), ready = createGame().run("VOICE_READY");
const byId = Object.fromEntries(phrases.map(p => [p.id, p]));

// A game whose elements keep what is written into them.
function game() {
  const g = createGame(), els = {}, played = [];
  g.documentStub.getElementById = id => els[id] = els[id] || makeElement();
  g.documentStub.querySelector = s => s === ".view.active" ? { id: "adventure" } : s === ".hero" ? { hidden: false } : makeElement();
  const voice = { files: null, supported: () => true, broken: () => false, stopped: 0,
    play(files, done) { played.push([...files].join()); voice.done = done; return true; }, stop() { voice.stopped++; } };
  g.sandbox.window.SealAudio = { voice, setMuted() {}, setVolume() {}, play() {}, stop() {} };
  // Windows are hidden at the start, as in index.html.
  for (const [, id] of fs.readFileSync(path.join(ROOT, "index.html"), "utf8").matchAll(/<div[^>]*\bid="(\w+)"[^>]* hidden/g)) g.documentStub.getElementById(id).hidden = true;
  els.smartHintPanel = Object.assign(makeElement(), { hidden: true });
  els.app.hidden = false;
  g.run("_onPlayersScreen = false");
  const timers = new Map(); let n = 0;
  g.sandbox.setTimeout = fn => { timers.set(++n, fn); return n; };
  g.sandbox.clearTimeout = id => timers.delete(id);
  const settle = () => { const now = [...timers.values()]; timers.clear(); now.forEach(fn => fn()); };
  const record = () => g.run("for (const l of ['en','ru']) for (const p of VOICE_PHRASES) VOICE_READY[l][p.id] = 'x'");
  return { ...g, els, played, voice, settle, record };
}

// ── The list ──
ok(phrases.length >= 38 && Object.keys(byId).length === phrases.length, "every id is there once");
ok(phrases.every(p => /^[a-z]+(-[a-z0-9]+)*$/.test(p.id)), "ids can be file names");
for (const p of phrases) {
  for (const lang of ["en", "ru"]) ok(!!p[lang]?.text && !!p[lang]?.say, `${p.id} has ${lang}`);
  ok(!/\d|\p{Extended_Pictographic}/u.test(p.en.say + p.ru.say), `${p.id} is said in words only`);
  ok(/^[А-Яа-яЁё\u0301\s!.,:-]+$/.test(p.ru.say) && /^[A-Za-z'\s!.,:-]+$/.test(p.en.say), `${p.id} has the letters of its language`, p.ru.say + " | " + p.en.say);
  ok(!/(^|[^аеёиоуыэюяАЕЁИОУЫЭЮЯ])\u0301/.test(p.ru.say), `${p.id}: a stress mark stands after a vowel`);
}

// ── What the main screen shows is what is written in the list ──
{
  const g = game(), seen = new Set();
  for (const lang of ["en", "ru"]) for (let world = 0; world < 8; world++) for (let done = 0; done <= 5; done++) for (const unlocked of [world, 7]) for (const level of [1, 99]) {
    g.setLang(lang);
    g.run(`state = defaultState(); state.level = ${level}; state.unlockedWorld = Math.max(${world}, ${unlocked}); selectedWorld = ${world}; state.missions = { w${world}: ${done} };
      if (${done} === 5 && ${unlocked} === ${world}) state.unlockedWorld = Math.min(7, ${world + 1}); renderQuest()`);
    const id = g.run("voicePhraseId()");
    seen.add(id);
    const shown = g.els.questText.textContent + (id.startsWith("next-") ? " " + g.els.dialogBox.textContent : "");
    ok(byId[id]?.group === "task" && byId[id][lang].text === shown, `${lang}, island ${world}, ${done} done: the phrase is the one shown`, `${id}: ${shown}`);
  }
  const task = phrases.filter(p => p.group === "task").map(p => p.id);
  ok(task.every(id => seen.has(id)), "no task phrase is left over", task.filter(id => !seen.has(id)).join());

  for (const lang of ["en", "ru"]) {
    g.setLang(lang);
    const same = (id, shown) => ok(byId[id][lang].text === shown, `${id} is the game's own text, ${lang}`, shown);
    for (let i = 0; i < 6; i++) same(`friend-${i}`, g.run(`dialogFor(worlds[0], ${i})`).split(": ")[1]);
    same("friend-1-she", g.run("dialogFor(worlds[1], 1)").split(": ")[1]);
    same("friend-can", g.run('t("underleveledHint")').split(": ")[1]);
    for (let i = 0; i < 8; i++) same(`island-${i}`, g.run(`t("world${i}")`));
    for (let i = 0; i < 5; i++) same(`nudge-${i}`, g.run(`t("sealNudgeM${i}")`));
    for (const [id, key] of [["nudge-done", "sealNudgeIslandDone"], ["nudge-tricky", "sealNudgeTricky"], ["button-start", "startMission"],
      ["button-replay", "replayMission"], ["button-mini", "playBonus"], ["button-map", "mapButton"]]) same(id, g.run(`t("${key}")`));
  }
}

// ── The files on disk, the game's list and the offline list agree ──
{
  const dir = path.join(ROOT, "audio", "voice");
  const disk = !fs.existsSync(dir) ? [] : fs.readdirSync(dir).flatMap(l => fs.readdirSync(path.join(dir, l)).map(f => `audio/voice/${l}/${f}`)).sort();
  const known = Object.keys(ready).flatMap(l => Object.keys(ready[l]).map(id => `audio/voice/${l}/${id}.mp3`)).sort();
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").match(/VOICE_TO_CACHE\s*=\s*\[([\s\S]*?)\]/)[1];
  const cached = [...sw.matchAll(/"\.\/([^"]*)"/g)].map(m => m[1]).sort();
  ok(disk.join() === known.join(), "the game knows exactly the files there are");
  ok(cached.join() === known.join(), "sw.js keeps the same files");
  ok(Object.keys(ready).every(l => Object.keys(ready[l]).every(id => byId[id])), "every file belongs to a phrase");
}

// ── Reading on the main screen ──
{
  const g = game();
  g.setLang("ru");
  g.run("for (const l of ['en','ru']) VOICE_READY[l] = {}");
  g.run("state = defaultState(); selectedWorld = 0; renderQuest()");
  g.settle();
  ok(g.els.listenBtn.hidden === true && g.played.length === 0, "no file: no button, nothing is asked for");

  g.record();
  g.run("renderQuest()");
  ok(g.els.listenBtn.hidden === false && g.played.length === 0, "the button is there, the voice waits a moment");
  g.settle();
  ok(g.played.join() === "audio/voice/ru/task-0.mp3", "a new mission is read by itself", g.played.join());
  g.voice.done(); g.run("renderQuest()"); g.settle();
  ok(g.played.length === 1, "only once");
  g.run("readTask()");
  ok(g.played.length === 2, "the button repeats it");
  g.run("renderQuest()");
  ok(g.voice.stopped === 0, "drawing the same mission again does not cut it off");
  g.run("state.missions.w0 = 1; renderQuest()");
  ok(g.voice.stopped === 1, "another mission stops it");
  g.els.briefingModal.hidden = false; g.settle();
  ok(g.played.length === 2, "nothing is read under an open window");
  g.els.briefingModal.hidden = true; g.run("syncVoice()"); g.settle();
  ok(g.played[2] === "audio/voice/ru/task-1.mp3", "it is read when the window closes");
  g.els.aboutModal.hidden = false; g.run("syncVoice()");
  ok(g.voice.stopped === 2, "a window that opens stops it");
  g.els.aboutModal.hidden = true;

  g.setLang("learn"); g.run("renderQuest()"); g.settle();
  ok(g.played[3] === "audio/voice/en/task-1.mp3,audio/voice/ru/task-1.mp3", "two languages: English as on the screen, then Russian");
  g.run("state.voice = false; syncVoice()");
  ok(g.voice.stopped === 3 && g.els.listenBtn.hidden, "the player's switch stops it and takes the button away");
  g.run("state.voice = true; state.muted = true; state.missions.w0 = 2; renderQuest()"); g.settle();
  ok(g.played.length === 4 && g.els.listenBtn.hidden, "mute: silent, no button");
  g.run("state.muted = false; renderQuest()"); g.settle();
  ok(g.played.length === 5, "sound back on: the mission that was not heard is read");
  ok(["{}", "{ voice:false }"].map(s => createGame().run(`loadProfileState({ state:${s} }).voice`)).join() === "true,false", "the switch is saved, on by default");
}

// ── The script ──
module.exports = (async () => {
  const file = path.join(ROOT, "scripts", "voice.mjs");
  const { checkVoice, request, VOICES } = await import(pathToFileURL(file).href);
  const refused = (lang, name) => { try { checkVoice(lang, name); return false; } catch { return true; } };
  ok(checkVoice("ru", "ru-RU-Wavenet-A") && checkVoice("en", "en-GB-Wavenet-B"), "WaveNet voices are taken");
  ok(checkVoice("ru", VOICES.ru) === "ru-RU-Wavenet-B" && checkVoice("en", VOICES.en) === "en-US-Wavenet-C", "the owner's voices are the default");
  for (const name of ["ru-RU-Chirp3-HD-Kore", "ru-RU-Standard-A", "Kore", "gemini-2.5-flash-tts", "ru-RU-Neural2-A", "ru-RU-Chirp-Wavenet-A", "ru-RU-wavenet-A", ""])
    ok(refused("ru", name), `"${name}" is refused`);
  ok(refused("ru", "en-US-Wavenet-A"), "a voice of another language is refused");
  ok(request("ru-RU-Wavenet-A", "Да", 0.9).voice.languageCode === "ru-RU" && request("ru-RU-Wavenet-A", "Да", 0.9).audioConfig.audioEncoding === "MP3", "asks for an MP3 in the voice's language");

  const run = (...args) => spawnSync(process.execPath, [file, ...args], { encoding: "utf8" });
  const bad = run("--dry-run", "--ru=ru-RU-Chirp3-HD-Kore");
  ok(bad.status === 1 && /Only WaveNet/.test(bad.stderr), "the command refuses another kind of voice", bad.stderr);
  const dry = run("--samples", "--dry-run", "--key=no/such/file");
  ok(dry.status === 0 && /to make: \d+ characters/.test(dry.stdout), "a dry run needs no key", dry.stderr);
  const sampled = dry.stdout.match(/^\S+ x[\d.]+/gm) || [];
  ok(/^16 files/.test(dry.stdout) && new Set(sampled).size <= 4 && sampled.every(s => s.startsWith(VOICES.ru) || s.startsWith(VOICES.en)), "samples: four phrases, two languages, two speeds", dry.stdout);
  const inside = run("--samples", "--force", "--key=" + path.join(ROOT, "package.json"));
  ok(inside.status === 1 && /outside/.test(inside.stderr), "a key inside the repo is refused", inside.stderr);
})();
