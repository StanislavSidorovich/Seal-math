// Google Play store screenshots, reproducible.
//
//   node scripts/store-shots.mjs            -> screenshots/store-<yyyy-mm>/
//   node scripts/store-shots.mjs out/dir    -> custom output folder
//
// Output: {en,ru} x {phone 1080x1920, tablet7 1920x1200, tablet10 2560x1600}
// x 8 screens. The folder is gitignored (screenshots/), this script is not.
//
// How (see CLAUDE.md -> "Store screenshots" for why each trick is needed):
// - A tiny built-in static server, so nothing else has to be running.
// - The app runs in an iframe at the device's CSS size with `zoom` on the
//   iframe: the media queries see a real phone width, the PNG comes out at
//   store resolution, and text stays vector-sharp. `transform: scale` would
//   clip the iframe; `zoom` on the app's own root would not move the queries.
// - The save is seeded with addInitScript (runs in the iframe before
//   the game scripts), so init() finds a mid-game profile instead of an empty one.
// - Screens are reached by calling the game's own functions, never by
//   clicking: the title and profile cards animate, and Playwright's
//   stability check never lets a real click land on them.
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const month = new Date().toISOString().slice(0, 7);
const OUT = path.resolve(ROOT, process.argv[2] || `screenshots/store-${month}`);

const DEVICES = {
  phone:    { w: 360,  h: 640, zoom: 3   }, // 1080 x 1920
  tablet7:  { w: 1280, h: 800, zoom: 1.5 }, // 1920 x 1200
  tablet10: { w: 1280, h: 800, zoom: 2   }, // 2560 x 1600
};
const LANGS = ["en", "ru"];

// A believable late-game save: seven islands done, the eighth under way, every
// friend a child can bring home, the whole town built and decorated, the seal
// dressed in all five
// zones at once. Every topic has been played, so the parent screen has no 0%
// and no empty row.
const today = new Date().toISOString().slice(0, 10);   // the game's todayKey()

function seededState() {
  const topics = {};
  const played = {
    add10: [30, 1], add20: [42, 3], sub20: [38, 5], add100: [36, 4], sub100: [33, 6],
    carryBorrow: [24, 6], multiply: [41, 3], divide: [28, 4], reverseMul: [17, 3],
    mixed: [22, 3], add3: [16, 1], twoStep: [14, 4], missing: [19, 2], patterns: [15, 1],
    brackets: [13, 2], logic: [11, 2], equations: [18, 3], advEquations: [10, 4],
    orderOfOps: [12, 3], word: [21, 3], fractions: [9, 3], fracCompare: [8, 4], adaptive: [10, 2],
  };
  let correct = 0, wrong = 0;
  for (const [t, [c, w]] of Object.entries(played)) {
    topics[t] = { correct: c, wrong: w, time: (c + w) * 6, fast: Math.round(c * 0.6) };
    correct += c; wrong += w;
  }
  return {
    fish: 186, coins: 94, stars: 112, xp: 40, level: 18, unlockedWorld: 7,
    solved: correct + wrong, correct, wrong, timePlayed: 19800,
    topics,
    buildings: [0, 1, 2, 3, 4, 5, 6, 7],          // ids, not names
    animals: [1, 0, 5, 2, 9, 3, 6, 8],            // the islands' friends; no way yet to get 4 and 7
    animalFeeds: { 0: 6, 1: 4, 2: 2, 3: 3, 5: 5, 6: 1 },
    shop: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11],
    decorations: [0, 1, 2, 3, 4],
    // King crown, goggles, bow tie, superhero cape, snow owl.
    equipped: { head: 2, face: 6, neck: 10, back: 3, pet: 11 },
    missions: { w0: 5, w1: 5, w2: 5, w3: 5, w4: 5, w5: 5, w6: 5, w7: 2 },
    achievements: [],                             // the game awards what the save has earned
    specialCosmetics: ["Glitter Shell", "Snowflake Sticker", "Moonlit Pebble"],
    perfectTrips: 9, hintsUsed: 3,
    streak: { count: 5, last: today, days: [today], freezeTokens: 1, longestStreak: 9 },
    daily: { date: today, solved: 5, claimed: true },
    onboarded: true, tourDone: true, muted: true,
  };
}

function seedScript(lang) {
  const profile = {
    id: "shots", name: lang === "ru" ? "Маша" : "Mia", emoji: "🦭",
    createdAt: Date.now() - 12 * 864e5, lastPlayed: Date.now(), lang,
    state: seededState(),
  };
  return `
    let seed = 7;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    try {
      localStorage.setItem("sausage-profiles-v1", ${JSON.stringify(JSON.stringify([profile]))});
      localStorage.setItem("sausage-active-profile", "shots");
      localStorage.setItem("sausage-app-lang", ${JSON.stringify(lang)});
    } catch (e) {}
  `;
}

// Each shot: what to run once the game has booted; `then` runs after `wait` ms,
// for a screen that needs a second step.
const SHOTS = [
  // Whale Coast, third answer of five: the seal is on the way to Bluebell.
  { name: "1-mission", run: `
      selectedWorld = 2; state.missions.w2 = 1;
      startMission(false); trip.solved = 3; makeProblem()`, settle: 2500 },
  // Fish Bay, 47 + 36 missed twice: the picture takes over. One tap on "Next"
  // gives the step where ten fish are found. It turns by itself after about
  // three seconds, so settle stays well under that.
  { name: "2-explain", run: `
      selectedWorld = 1; state.missions.w1 = 1;
      generateProblem = () => ({ topic: "carryBorrow", text: "47 + 36 = ?", answer: 83, hint: "" });
      startMission(false); answer(73); answer(84)`,
    wait: 700,
    then: `document.getElementById("continueBtn").click()`,
    settle: 1500 },
  { name: "3-town",    run: `switchView("town")`, settle: 1500 },
  // A phone scrolls past the header so the subject fills the screen; where the
  // whole screen already fits, nothing moves.
  { name: "4-seal",    run: `switchView("seal"); if (innerWidth < 768) { document.getElementById("seal").scrollIntoView({ block: "start" }); scrollBy(0, -40); }` },
  { name: "5-map",     run: `selectedWorld = 2; switchView("adventure"); renderMap(); renderQuest();
                            document.getElementById("worldMap").scrollIntoView({ block: "start" })`, settle: 1500 },
  { name: "6-album",   run: `switchView("album"); if (innerWidth < 768) document.getElementById("albumGrid").scrollIntoView({ block: "start" })` },
  { name: "7-school",  run: `openSchool()` },
  { name: "8-parent",  run: `parentGateVerified = true; switchView("parent")` },
];

function serve() {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
    ".json": "application/json", ".png": "image/png", ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    if (url === "/__frame") {
      const q = new URL(req.url, "http://x").searchParams;
      res.writeHead(200, { "content-type": "text/html" });
      res.end(`<!doctype html><style>html,body{margin:0;overflow:hidden;background:#000}
        iframe{border:0;width:${q.get("w")}px;height:${q.get("h")}px;zoom:${q.get("z")};display:block}</style>
        <iframe src="/index.html"></iframe>`);
      return;
    }
    const file = path.join(ROOT, url === "/" ? "index.html" : url);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end(); return;
    }
    res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream",
      "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(0, "127.0.0.1", () => r(server)));
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
// CHROME_PATH wins; otherwise a headless shell Playwright already downloaded,
// whatever its number, so nothing has to be fetched.
function installedShell() {
  const dir = path.join(process.env.LOCALAPPDATA || "", "ms-playwright");
  if (!fs.existsSync(dir)) return undefined;
  return fs.readdirSync(dir).filter(n => n.startsWith("chromium_headless_shell-")).sort().reverse()
    .map(n => path.join(dir, n, "chrome-headless-shell-win64", "chrome-headless-shell.exe"))
    .find(p => fs.existsSync(p));
}
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || installedShell() });
let count = 0;

for (const lang of LANGS) {
  // The three devices are independent, so they are shot side by side.
  await Promise.all(Object.entries(DEVICES).map(async ([dev, d]) => {
    const dir = path.join(OUT, lang, dev);
    fs.mkdirSync(dir, { recursive: true });
    for (const shot of SHOTS) {
      const context = await browser.newContext({
        viewport: { width: Math.round(d.w * d.zoom), height: Math.round(d.h * d.zoom) },
        deviceScaleFactor: 1,
        serviceWorkers: "block",
      });
      await context.addInitScript(seedScript(lang));
      const page = await context.newPage();
      await page.goto(`${base}/__frame?w=${d.w}&h=${d.h}&z=${d.zoom}`);
      const frame = await (await page.waitForSelector("iframe")).contentFrame();
      await frame.waitForFunction(() => typeof bootIntoProfileOrGame === "function"
        && document.readyState === "complete");
      await sleep(600);
      await frame.evaluate(`(() => {
        const ts = document.getElementById("titleScreen");
        if (ts) { ts.hidden = true; ts.style.display = "none"; }
        initProfiles(); bootIntoProfileOrGame();
      })()`);
      await sleep(500);
      // Dismiss first: endTour() itself calls switchView("adventure"),
      // so running it after the shot's own switch undoes it.
      await frame.evaluate(`(() => {
        for (const id of ["welcomeBackOverlay", "onboardingModal"]) {
          const el = document.getElementById(id); if (el) el.hidden = true;
        }
        try { endTour(); } catch (e) {}
        window.scrollTo(0, 0);
        ${shot.run};
        const brief = document.getElementById("briefingModal");
        if (brief && !brief.hidden) try { closeBriefing(); } catch (e) {}
      })()`);
      if (shot.then) {
        await sleep(shot.wait);
        await frame.evaluate(shot.then);
      }
      await sleep(shot.settle || 900);
      await frame.evaluate(() => {
        document.querySelectorAll("#toastStack > *").forEach(t => t.remove());
        // Desktop-only keyboard focus would ring the first answer as if chosen.
        document.activeElement?.blur();
      });
      await page.screenshot({ path: path.join(dir, `${shot.name}.png`) });
      count++;
      await context.close();
    }
    console.log(`${lang}/${dev}: ${SHOTS.length} shots`);
  }));
}

await browser.close();
server.close();
console.log(`${count} screenshots -> ${path.relative(ROOT, OUT)}`);
