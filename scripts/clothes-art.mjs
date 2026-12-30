// Puts the seal's clothes from art/v3/clothes/ into index.html, one <symbol> per
// file, between the two "clothes" marks. Edit the .svg, then run:
//
//   node scripts/clothes-art.mjs
//
// tests/seal-rig.test.js fails when the page and the sources differ.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "art/v3/clothes");
const PAGE = path.join(ROOT, "index.html");

const symbols = fs.readdirSync(DIR).filter(f => f.endsWith(".svg")).sort().map(f =>
  fs.readFileSync(path.join(DIR, f), "utf8").replace(/\r/g, "").trim()
    .replace(/^<svg [^>]*>/, `<symbol id="${f.slice(0, -4)}" viewBox="0 0 260 220" overflow="visible">`)
    .replace(/<\/svg>$/, "</symbol>"));

const page = fs.readFileSync(PAGE, "utf8");
const eol = page.includes("\r\n") ? "\r\n" : "\n";
const marks = /(<!-- clothes:start[^>]*-->)[\s\S]*?(<!-- clothes:end -->)/;
if (!marks.test(page)) throw new Error("index.html has lost its clothes marks");
const next = page.replace(marks, (_, a, b) => [a, ...symbols, b].join("\n").replace(/\n/g, eol));
if (next !== page) fs.writeFileSync(PAGE, next);
console.log(`${symbols.length} pieces of clothing in index.html`);
