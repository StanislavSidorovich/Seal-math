// Puts the mini-games' drawings from art/v3/minigames/ into js/minigames-art.js,
// one line per file, between the two "art" marks. Edit the .svg, then run:
//
//   node scripts/minigames-art.mjs
//
// tests/minigames-art.test.js fails when the script and the sources differ.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "art/v3/minigames");
const FILE = path.join(ROOT, "js/minigames-art.js");

const rows = fs.readdirSync(DIR).filter(f => f.endsWith(".svg")).sort().map(f =>
  `  "${f.slice(0, -4)}": \`${fs.readFileSync(path.join(DIR, f), "utf8").replace(/\r/g, "").trim().replace(/\n/g, "")
    .replace(' xmlns="http://www.w3.org/2000/svg"', ' aria-hidden="true"')}\`,`);

const code = fs.readFileSync(FILE, "utf8");
const eol = code.includes("\r\n") ? "\r\n" : "\n";
const marks = /(\/\/ art:start[^\r\n]*)[\s\S]*?([ \t]*\/\/ art:end)/;
if (!marks.test(code)) throw new Error("js/minigames-art.js has lost its art marks");
const next = code.replace(marks, (_, a, b) => [a, ...rows, b].join("\n").replace(/\n/g, eol));
if (next !== code) fs.writeFileSync(FILE, next);
console.log(`${rows.length} drawings in js/minigames-art.js`);
