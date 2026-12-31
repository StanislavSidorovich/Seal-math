// Makes the recorded phrases (js/voice-phrases.js) with Google Cloud
// Text-to-Speech and lists them for the game, the offline copy and the build.
//
//   node scripts/voice.mjs --samples             a few phrases in several voices, to
//                                                choose by ear: games/_work/voice-samples/
//   node scripts/voice.mjs --ru=ru-RU-Wavenet-A --en=en-US-Wavenet-F
//                                                the game's files; one language is fine too
//   --dry-run        say what would be made, no network, no key, nothing written
//   --group=task     which phrases (default); --group=all or a list for more
//   --rate=0.9       how fast it speaks
//   --no-stress      without the accent marks, if a voice stumbles over them
//   --force          make again what is already there
//   --key=path       the file with the key (default games/_work/google-tts-key.txt)
//
// Only WaveNet voices: the rules of Gemini TTS and Chirp 3 HD forbid children's
// apps. The key goes in a header, is never printed and must lie outside the repo.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PHRASES = path.join(ROOT, "js/voice-phrases.js");
const WORKER = path.join(ROOT, "sw.js");
// games/_work, from the game's own folder and from a copy inside _work alike.
const UP = path.dirname(ROOT);
const WORK = path.basename(UP) === "_work" ? UP : path.join(UP, "_work");
const API = "https://texttospeech.googleapis.com/v1/text:synthesize";
const LANGS = { ru: "ru-RU", en: "en-" };
const SAMPLE_VOICES = {
  ru: ["A", "B", "C", "D", "E"].map(v => `ru-RU-Wavenet-${v}`),
  en: ["A", "C", "D", "F"].map(v => `en-US-Wavenet-${v}`),
};
const SAMPLE_IDS = ["task-0", "task-3", "next-1", "friend-1"];

export function checkVoice(lang, name) {
  if (!/^[a-z]{2}-[A-Z]{2}-Wavenet-[A-Z]$/.test(name)) throw new Error(`Only WaveNet voices are allowed, not "${name}"`);
  if (!name.startsWith(LANGS[lang])) throw new Error(`"${name}" does not speak ${lang}`);
  return name;
}

export function readPhrases() {
  const box = vm.createContext({});
  vm.runInContext(fs.readFileSync(PHRASES, "utf8"), box);
  return JSON.parse(vm.runInContext("JSON.stringify({ list: VOICE_PHRASES, ready: VOICE_READY })", box));
}

export function request(voice, text, rate) {
  return {
    input: { text },
    voice: { languageCode: voice.slice(0, 5), name: voice },
    audioConfig: { audioEncoding: "MP3", speakingRate: rate },
  };
}

function options(argv) {
  const known = ["samples", "dry-run", "no-stress", "force", "ru", "en", "group", "rate", "key"];
  const o = {};
  for (const a of argv) {
    const [, name, , value] = a.match(/^--([a-z-]+)(=(.+))?$/) || [];
    if (!known.includes(name)) throw new Error(`Unknown option: ${a.split("=")[0]}`);
    o[name] = value ?? true;
  }
  for (const name of ["ru", "en", "group", "rate", "key"]) if (o[name] === true) throw new Error(`--${name} needs a value`);
  o.rate = Number(o.rate ?? 0.9);
  if (!(o.rate >= 0.25 && o.rate <= 2)) throw new Error("--rate is a number from 0.25 to 2");
  return o;
}

function readKey(file) {
  file = path.resolve(file || path.join(WORK, "google-tts-key.txt"));
  const inside = path.relative(ROOT, file);
  if (!inside.startsWith("..") && !path.isAbsolute(inside)) throw new Error("The key must lie outside the game's folder, or it may get into git");
  if (!fs.existsSync(file)) throw new Error(`No key: put it, and nothing else, into ${file}`);
  const key = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").trim();
  if (!/^[\w.-]{20,}$/.test(key)) throw new Error(`${file} does not hold a key on one line`);
  return key;
}

async function speak(key, job, rate) {
  const res = await fetch(API, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(request(job.voice, job.say, rate)),
  });
  const answer = await res.json().catch(() => ({}));
  if (!res.ok) {
    const why = String(answer.error?.message || "no explanation").replaceAll(key, "<key>").replace(/AIza[\w-]+/g, "<key>");
    throw Object.assign(new Error(`Google answered ${res.status}: ${why}`), { status: res.status });
  }
  const mp3 = Buffer.from(answer.audioContent || "", "base64");
  if (mp3.length < 200 || !(mp3.subarray(0, 3).toString("latin1") === "ID3" || mp3[0] === 0xff)) throw new Error(`${job.id}: the answer is not an MP3`);
  fs.mkdirSync(path.dirname(job.file), { recursive: true });
  fs.writeFileSync(job.file + ".part", mp3);
  fs.renameSync(job.file + ".part", job.file);
}

// Puts `body` between the "voice" marks of a file, keeping its line ends.
function rewrite(file, body) {
  const old = fs.readFileSync(file, "utf8"), eol = old.includes("\r\n") ? "\r\n" : "\n";
  const marks = /(\/\/ voice:start\r?\n)[\s\S]*?(\/\/ voice:end)/;
  if (!marks.test(old)) throw new Error(`${path.basename(file)} has lost its voice marks`);
  const next = old.replace(marks, (_, a, b) => a + body.replace(/\n/g, eol) + eol + b);
  if (next !== old) fs.writeFileSync(file, next);
}

function writeLists(list, ready) {
  const files = [];
  const rows = Object.keys(ready).sort().map(lang => {
    const ids = list.map(p => p.id).filter(id => ready[lang][id] && fs.existsSync(gameFile(lang, id)));
    files.push(...ids.map(id => `./audio/voice/${lang}/${id}.mp3`));
    return `  ${lang}: {${ids.map(id => `\n    "${id}": "${ready[lang][id]}"`).join(",")}${ids.length ? "\n  " : ""}}`;
  });
  rewrite(PHRASES, `const VOICE_READY = {\n${rows.join(",\n")}\n};`);
  rewrite(WORKER, `const VOICE_TO_CACHE = [${files.map(f => `\n  "${f}"`).join(",")}${files.length ? "\n" : ""}];`);
}

const gameFile = (lang, id) => path.join(ROOT, "audio/voice", lang, `${id}.mp3`);
const html = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

// One page with every sample beside its voice, to listen to in a row.
function listenPage(jobs, dir) {
  const row = j => `<p>${html(j.say)}<br><audio controls preload="none" src="${path.basename(j.file)}"></audio></p>`;
  const voices = [...new Set(jobs.map(j => j.voice))];
  fs.writeFileSync(path.join(dir, "listen.html"), `<!doctype html><meta charset="utf-8"><title>Голоса</title>
<style>body{font:18px sans-serif;max-width:700px;margin:20px auto;padding:0 12px}</style>
${voices.map(v => `<h2>${v}</h2>\n${jobs.filter(j => j.voice === v && fs.existsSync(j.file)).map(row).join("\n")}`).join("\n")}\n`);
}

async function main() {
  const o = options(process.argv.slice(2));
  const { list, ready } = readPhrases();
  const words = s => o["no-stress"] ? s.replaceAll("\u0301", "") : s;
  const samples = path.join(WORK, "voice-samples");
  const mark = (voice, say) => crypto.createHash("sha256").update([voice, o.rate, say].join("|")).digest("hex").slice(0, 8);
  for (const lang of ["ru", "en"]) if (o[lang]) checkVoice(lang, o[lang]);

  const jobs = [];
  const add = (lang, p, voice, file) => {
    const say = words(p[lang].say);
    jobs.push({ lang, id: p.id, voice: checkVoice(lang, voice), say, mark: mark(voice, say), file: file(mark(voice, say)) });
  };
  if (o.samples) {
    for (const lang of ["ru", "en"]) for (const voice of o[lang] ? [o[lang]] : SAMPLE_VOICES[lang]) for (const id of SAMPLE_IDS)
      add(lang, list.find(p => p.id === id), voice, m => path.join(samples, `${voice}-${id}-${m}.mp3`));
  } else {
    if (!o.ru && !o.en) throw new Error("Name the voice: --ru=ru-RU-Wavenet-… and / or --en=en-US-Wavenet-… (or --samples to choose one)");
    const groups = String(o.group || "task").split(",");
    for (const g of groups) if (g !== "all" && !list.some(p => p.group === g)) throw new Error(`No such group: ${g}`);
    for (const lang of ["ru", "en"]) if (o[lang]) for (const p of list)
      if (groups.includes("all") || groups.includes(p.group)) add(lang, p, o[lang], () => gameFile(lang, p.id));
  }

  const there = j => !o.force && fs.existsSync(j.file) && (o.samples || ready[j.lang][j.id] === j.mark);
  const todo = jobs.filter(j => !there(j));
  const chars = todo.reduce((n, j) => n + j.say.length, 0);
  console.log(`${jobs.length} files, ${jobs.length - todo.length} already there, ${todo.length} to make: ${chars} characters.`);
  if (o["dry-run"]) {
    for (const j of todo) console.log(`${j.voice}  ${j.id.padEnd(14)} ${j.say}`);
    return;
  }

  const key = todo.length ? readKey(o.key) : null;
  const without = new Set();             // sample voices Google does not have
  let made = 0;
  try {
    for (const j of todo) {
      if (without.has(j.voice)) continue;
      try { await speak(key, j, o.rate); } catch (e) {
        if (!o.samples || !/voice/i.test(e.message) || ![400, 404].includes(e.status)) throw e;
        without.add(j.voice);
        console.log(`${j.voice}: skipped. ${e.message}`);
        continue;
      }
      ready[j.lang][j.id] = j.mark;
      made++;
    }
  } finally {
    // What was made before an error stays and is listed.
    if (!o.samples) writeLists(list, ready);
    else if (fs.existsSync(samples)) listenPage(jobs, samples);
  }
  console.log(`Made ${made}.${o.samples ? ` Open ${path.join(samples, "listen.html")}` : " Now: npm test, listen to them, raise CACHE_VERSION with the release."}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(e => { console.error(e.message); process.exitCode = 1; });
