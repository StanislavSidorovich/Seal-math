// The page, the offline list and the Android build must name the same scripts:
// a file forgotten in one of them works on this machine and breaks on a phone.

const fs = require("fs");
const path = require("path");
const { createGame, SCRIPTS, FISHBAY, ROOT } = require("./harness");
const { check } = require("./lib");

const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const listIn = (file, name) => {
  const block = read(file).match(new RegExp(`${name}\\s*=\\s*\\[([\\s\\S]*?)\\]`))[1].replace(/\/\/.*$/gm, "");
  return [...block.matchAll(/"(?:\.\/)?([^"]*)"/g)].map(m => m[1]);
};
const page  = [...SCRIPTS, FISHBAY];
const cache = listIn("sw.js", "ASSETS_TO_CACHE");
const build = listIn("scripts/build-www.mjs", "FILES");
const js    = list => list.filter(f => f.endsWith(".js") && f !== "sw.js");
const same  = (a, b) => JSON.stringify(a) === JSON.stringify(b);

check("the page loads the game scripts", SCRIPTS.length > 20, SCRIPTS.join());
check("no script is listed twice", new Set(page).size === page.length);
check("sw.js caches the page's scripts", same(js(cache), page), js(cache).join());
check("build-www.mjs copies the page's scripts", same(js(build), page), js(build).join());
check("every file in js/ is on the page", same(fs.readdirSync(path.join(ROOT, "js")).map(f => `js/${f}`).sort(), [...page].sort()));
for (const f of new Set([...page, ...cache.filter(Boolean), ...build])) check(`${f} exists`, fs.existsSync(path.join(ROOT, f)));

const order = [...read("index.html").matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
check("main.js starts the game last, only the prototype follows", same(order.slice(-2), ["js/main.js", FISHBAY]), order.slice(-2).join());
check("main.js ends with the start call", /\ninit\(\);\s*$/.test(read("js/main.js")));
check("only main.js starts the game", SCRIPTS.every(f => f === "js/main.js" || !/^init\(\)/m.test(read(f))));

// Everything the files declare is there once the page's list is loaded. Much of
// it is used only later, on a tap, so loading alone would not notice a gap.
const declared = fs.readdirSync(path.join(ROOT, "js")).filter(f => `js/${f}` !== FISHBAY)
  .flatMap(f => [...read(`js/${f}`).matchAll(/^(?:async )?(?:function|const|let|var|class)\s+([\w$]+)/gm)].map(m => m[1]));
const problem = scripts => {
  let game;
  try { game = createGame({ scripts }); } catch (e) { return e.message; }
  const gone = declared.filter(n => { try { game.run(`void ${n}`); return false; } catch { return true; } });
  // The engine hangs its one global on window, so the scan above cannot see it.
  if (!game.run("window.SealAudio")) gone.push("window.SealAudio");
  return gone.length ? `not defined: ${gone.slice(0, 5).join(", ")}` : null;
};
check("no name is declared in two files", new Set(declared).size === declared.length, declared.filter((n, i) => declared.indexOf(n) !== i).join());
check("the page's list defines everything and starts", declared.length > 350 && problem(SCRIPTS) === null, problem(SCRIPTS));
for (const f of SCRIPTS.slice(0, -1)) check(`the page without ${f} is caught`, problem(SCRIPTS.filter(x => x !== f)) !== null);
check("a start before the rest is caught", problem(["js/main.js", ...SCRIPTS.slice(0, -1)]) !== null);

// The sounds: a file forgotten in a list is silent offline or on the phone only.
const sounds = fs.readdirSync(path.join(ROOT, "audio", "sfx")).filter(f => f.endsWith(".wav")).map(f => `audio/sfx/${f}`).sort();
const soundsIn = list => list.filter(f => f.startsWith("audio/")).sort();
check("there are sound files", sounds.length > 0);
const music = fs.readdirSync(path.join(ROOT, "audio", "music")).map(f => `audio/music/${f}`);
const musicCache = listIn("sw.js", "MUSIC_TO_CACHE");
const voice = listIn("sw.js", "VOICE_TO_CACHE");   // tests/voice.test.js compares it with the folder
const audio = [...sounds, ...music].sort();
check("there are music files", music.length > 0 && music.every(f => f.endsWith(".mp3")), music.join());
check("sw.js caches every sound and tune and nothing else from audio/", same(soundsIn([...cache, ...musicCache]), audio), soundsIn([...cache, ...musicCache]).join());
check("the voice is not in the all-or-nothing list", !cache.some(f => f.startsWith("audio/voice/")) && voice.every(f => f.startsWith("audio/voice/")));
check("music is not in the all-or-nothing list", !cache.some(f => f.startsWith("audio/music/")));
check("build-www.mjs copies every sound and tune and nothing else from audio/", same(soundsIn(build), audio), soundsIn(build).join());

check("the build reads the version from where it is", /GAME_VERSION\s*=\s*"[^"]+"/.test(read(read("scripts/build-www.mjs").match(/join\(root, "([^"]+)"\), "utf8"\)\)\s*\.match\(\/GAME_VERSION/)[1])));
