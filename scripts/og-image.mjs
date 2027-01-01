// Draws og-image.png (1200x630), the link preview of math.simexio.com, from
// scripts/og/og.html and the game's own art.
//
//   node scripts/og-image.mjs
//
// PLAYWRIGHT_DIR points at another copy's node_modules/playwright when this one
// has none. Messengers cache the picture by its address: after a redraw they
// may show the old one for a while.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const svgUrl = f => "data:image/svg+xml;base64," + Buffer.from(read(f)).toString("base64");

// Sausage is the same drawing the game shows: the two v2 symbols of index.html.
const index = read("index.html");
const symbol = id => {
  const m = index.match(new RegExp(`<symbol id="${id}"[\\s\\S]*?</symbol>`));
  if (!m) throw new Error(`index.html has no <symbol id="${id}">`);
  return m[0];
};

const parts = {
  sealSymbols: symbol("sausage-body-v2-art") + symbol("sausage-body-v2"),
  aurora: svgUrl("art/v3/minigames/aurora.svg"),
  floe: svgUrl("art/v3/minigames/ice-floe.svg"),
  pip: svgUrl("art/v3/friends/pip.svg"),
  nori: svgUrl("art/v3/friends/nori.svg"),
};
const html = read("scripts/og/og.html").replace(/\{\{(\w+)\}\}/g, (all, k) => parts[k] ?? all);

// CHROME_PATH wins; otherwise the newest headless shell already downloaded.
function installedShell() {
  const dir = path.join(process.env.LOCALAPPDATA || "", "ms-playwright");
  if (!fs.existsSync(dir)) return undefined;
  return fs.readdirSync(dir).filter(n => n.startsWith("chromium_headless_shell-")).sort().reverse()
    .map(n => path.join(dir, n, "chrome-headless-shell-win64", "chrome-headless-shell.exe"))
    .find(p => fs.existsSync(p));
}

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR || "playwright");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || installedShell() });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: "load" });
const out = path.join(ROOT, "og-image.png");
await page.screenshot({ path: out });
await browser.close();
console.log(`og-image.png: ${Math.round(fs.statSync(out).size / 1024)} KB`);
