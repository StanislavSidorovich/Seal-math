// Can a child reach everything without scrolling? Opens the game at phone,
// tablet and desktop sizes, walks the screens a child acts on and reports every
// control whose centre is off the screen or covered by something else.
//
//   node scripts/fit-check.mjs [out/dir] [--suffix=after] [--lang=ru]
//                              [--sizes=640x360,851x393] [--only=mission,map]
//
// Saves a picture per screen and size, plus a side-by-side sheet per screen
// (sheet-<screen>.png). CHROME_PATH picks an installed headless shell.
// Exit code 1 when something is out of reach.
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name, def) => args.find(a => a.startsWith(`--${name}=`))?.split("=")[1] ?? def;
const OUT = path.resolve(ROOT, args.find(a => !a.startsWith("--")) || "screenshots/fit");
const SUFFIX = opt("suffix", "") && `-${opt("suffix")}`;
const LANG = opt("lang", "ru");
const SIZES = opt("sizes", "360x640,412x915,800x1280,640x360,851x393,1024x600,1280x720,1280x800,1366x625,1366x650,1536x730,1920x940")
  .split(",").map(s => s.split("x").map(Number));
const ONLY = opt("only", "").split(",").filter(Boolean);

const profile = {
  id: "fit", name: LANG === "ru" ? "Маша" : "Mia", emoji: "🦭",
  createdAt: Date.now() - 864e6, lastPlayed: Date.now(), lang: LANG,
  state: {
    fish: 86, coins: 158, stars: 14, xp: 40, level: 9, unlockedWorld: 3,
    solved: 40, correct: 36, wrong: 4, buildings: [0, 1, 2], animals: [0, 1],
    shop: [2, 5, 6, 7], equipped: { head: 2, face: 6, neck: 5, back: null, pet: 7 },
    missions: { w0: 5, w1: 5, w2: 2, brief_0: 1, brief_1: 1, brief_2: 1, brief_3: 1 },
    onboarded: true, tourDone: true, muted: true,
  },
};

// The longest word problem the game can ask, whatever the dice say.
const LONGEST = `(() => {
  let best = null;
  for (let i = 0; i < 1500; i++) {
    const p = generateProblem("word");
    if (!best || p.text.length > best.text.length) best = p;
  }
  currentProblem = best; currentProblem.started = Date.now();
  const el = $("problemText");
  el.textContent = best.text;
  el.classList.toggle("is-long", best.text.length > 40);
  el.classList.toggle("is-xlong", best.text.length > 80);
  $("answers").innerHTML = [118, 109, 127, 100].map(n => '<button class="answer">' + n + "</button>").join("");
})()`;

// The island and mission whose words fill the quest panel most.
const LONGEST_QUEST = `(() => {
  const q = document.querySelector(".quest-scroll"), size = () => [...q.children].reduce((h, c) => h + c.offsetHeight, 0);
  let best = [-1]; state.unlockedWorld = 7;
  for (let i = 0; i < 8; i++) for (let m = 0; m < 5; m++) for (const level of [1, 99]) {
    selectedWorld = i; state.missions["w" + i] = m; state.level = level; renderQuest();
    if (size() > best[0]) best = [size(), i, m, level];
  }
  [, selectedWorld, state.missions["w" + best[1]], state.level] = best; renderMap(); renderQuest();
})()`;

const mission = `switchView("adventure"); selectedWorld = 2; renderMap(); renderQuest(); startMission(false)`;
const game = fn => `switchView("adventure"); $("miniGame").hidden = false; $("challenge").hidden = true;
  document.querySelector(".hero").hidden = true; stopMiniGame(); syncPlayMode(); ${fn}()`;

// The smart hint as it comes after two mistakes in a row, with the longest texts.
const TIP = `_consecutiveMistakes = 1; maybeShowSmartHint(Object.keys(smartHintsFor("add10") && (currentLang === "ru" ? SMART_HINTS_RU : SMART_HINTS))
  .sort((a, b) => (h => h.title + h.example)(smartHintsFor(b)).length - (h => h.title + h.example)(smartHintsFor(a)).length)[0])`;

// `clear` = a card that may touch nothing of `need` (its own buttons aside).
// `need` = what the child taps (or must read) on that screen.
// `wide` = more of the same on a laptop (css/laptop.css), where the whole view
// must also fit: no page scroll, no inner scroll, nothing out of its card.
const SCREENS = {
  map:       { run: `switchView("adventure")`, need: "#startChallengeBtn, #miniGameBtn", wide: ".island" },
  quest:     { run: `switchView("adventure"); ${LONGEST_QUEST}`, need: "#startChallengeBtn, #miniGameBtn", wide: "#questText, #dialogBox, .progress-stack > div:last-child, #levelNumber" },
  album:     { run: `state.animals = animals.map(a => a.id); state.animalFeeds = Object.fromEntries(animals.map(a => [a.id, 125])); switchView("album")`, need: "#profileTopbarBtn", wide: ".feed-btn, #albumGrid p" },
  daily:     { run: `state.specialCosmetics = [...dailySpecialNames]; state.streak = { count: 2, last: new Date(Date.now() - 864e5).toISOString().slice(0, 10), days: [], freezeTokens: 1, longestStreak: 2 }; switchView("daily")`,
               need: "#profileTopbarBtn", wide: "#dailyBtn, .floe-label, .daily-badge" },
  parents:   { run: `Object.keys(state.topics).forEach((k, i) => state.topics[k] = { correct: 9, wrong: 3 + i, time: 0, fast: 0 }); parentGateVerified = true; switchView("parent")`,
               need: "#profileTopbarBtn", wide: "#parent button, #saveBox, .stat-card, .topic-bar-row" },
  mission:   { run: mission, need: "#backToMapBtn, #problemText, .answer, #hintBtn" },
  longest:   { run: `${mission}; ${LONGEST}`, need: "#backToMapBtn, #problemText, .answer, #hintBtn" },
  hint:      { run: `${mission}; ${LONGEST}; $("hintBtn").click()`, need: "#backToMapBtn, #problemText, .answer, #hintText" },
  retry:     { run: `${mission}; ${LONGEST}; currentProblem.answer = 118; document.querySelectorAll(".answer")[1].dataset.value = 109; answer(109, document.querySelectorAll(".answer")[1])`, need: "#backToMapBtn, #retryNudge, .answer" },
  reveal:    { run: `${mission}; ${LONGEST}; currentProblem.answer = 118; currentProblem.attempts = 1; answer(109)`, need: "#backToMapBtn, #correctReveal, #continueBtn" },
  leave:     { run: `${mission}; exitMission()`, need: "#exitMissionConfirmBtn, #exitMissionCancelBtn" },
  win:       { run: `switchView("adventure"); showReward(worlds[2] && animals[worlds[2].animal], buildings[3], false,
                 { earned: { fish: 12, coins: 8, stars: 3 }, news: ["Новое достижение", "Новый уровень"], newIsland: 3 })`,
               need: "#rewardClose, #goIslandBtn" },
  slides:    { run: `showOnboarding()`, need: ".onboard-next, .onboard-skip, .grade-btn" },
  grade:     { run: `showOnboarding(); advanceOnboarding()`, need: ".onboard-next, .onboard-skip, .grade-btn" },
  lastslide: { run: `showOnboarding(); advanceOnboarding(); advanceOnboarding(); advanceOnboarding()`, need: ".onboard-next, .onboard-skip" },
  briefing:  { run: `switchView("adventure"); showIslandBriefing(3)`, need: "#briefingSkip, #briefingNext" },
  welcome:   { run: `showWelcomeBack()`, need: "#welcomeBackOverlay button" },
  tip:       { run: `${mission}; ${LONGEST}; ${TIP}`, need: "#backToMapBtn, #smartHintClose, #problemText, .answer, #hintBtn", clear: "#smartHintPanel" },
  tipreveal: { run: `${mission}; ${LONGEST}; ${TIP}; currentProblem.answer = 118; currentProblem.attempts = 1; answer(109)`,
               need: "#backToMapBtn, #smartHintClose, #correctReveal, #continueBtn", clear: "#smartHintPanel" },
  newplayer: { run: `showProfileScreen(); $("profileAddBtn").click()`, need: "#profileNameInput, #pmCreate, #profileModalCancel" },
  parentgate:{ run: `document.querySelector('[data-view="parent"]').click()`, need: "#parentGateInput, #parentGateSubmit, #parentGateCancel" },
  players:   { run: `showProfileScreen()`, need: ".profile-play-btn, #profileAddBtn, .profile-lang-btn" },
  school:    { run: `openSchool()`, need: "#schoolClose, .school-tab" },
  quiz:      { run: `openSchool(); document.querySelector('[data-school-tab="train"]').click()`, need: "#schoolClose, #schoolQuizQ, #schoolQuizAnswers .answer" },
  closet:    { run: `switchView("seal")`, need: "#customSeal", wide: ".tile-pick, [data-closet-act], .equipped-summary-chip" },
  catchfish: { run: game("startCatchFish"), need: "#closeMiniBtn, #skipMiniBtn, .speed-btn" },
  penguin:   { run: game("startFindPenguin"), need: "#closeMiniBtn, #skipMiniBtn, .speed-btn, .penguin-hud" },
  iceslide:  { run: game("startIceSlide"), need: "#closeMiniBtn, #slideLeft, #slideRight" },
  snowball:  { run: game("startSnowballCatch"), need: "#closeMiniBtn, #skipMiniBtn, .speed-btn, .snowball-catcher" },
  pairs:     { run: game("startMatchPairs"), need: "#closeMiniBtn, #skipMiniBtn, .pairs-card" },
  lucky:     { run: `switchView("town"); startLuckyCatch()`, need: "#luckyCatchClose, #luckyCatchProblem, #luckyCatchStage" },
  gameover:  { run: `${game("startCatchFish")}; finishMiniGame(5, "catchfish")`, need: ".mini-result-btns button" },
};

function serve() {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
    ".json": "application/json", ".png": "image/png", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const file = path.join(ROOT, url === "/" ? "index.html" : url);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(url === "/favicon.ico" ? 204 : 404); res.end(); return;
    }
    res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream",
      "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(0, "127.0.0.1", () => r(server)));
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Runs in the page.
function inspect([need, clear, wide]) {
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const laptop = wide && vw > vh && vw >= 1024 && vh >= 540;
  const bad = [], seen = [];
  const card = clear && document.querySelector(clear), c = card?.getBoundingClientRect();
  if (clear && !c?.height) bad.push(`${clear} not shown`);
  if (laptop) {
    need += ", " + wide;
    const page = document.documentElement, view = document.querySelector(".view.active");
    if (page.scrollHeight > vh + 1) bad.push(`page scrolls by ${page.scrollHeight - vh}`);
    for (const el of view.querySelectorAll("*")) {
      const over = el.scrollHeight - el.clientHeight;
      if (over > 1 && el.clientHeight && el.id !== "saveBox" && /auto|scroll/.test(getComputedStyle(el).overflowY))
        bad.push(`${el.id || el.className} scrolls by ${over}`);
    }
    for (const box of view.querySelectorAll(".item-card, .stat-card, .parent-chart-area, .closet-detail, .path-sea, .seal-preview, .section-head")) {
      const b = box.getBoundingClientRect();
      for (const el of box.querySelectorAll("h2, h3, p, button, .feed-count, .tile-state, .floe-label, .topic-bar-row, .equipped-summary")) {
        const r = el.getBoundingClientRect();
        if (r.height && (r.bottom > b.bottom + 4 || r.top < b.top - 4 || r.right > b.right + 4 || r.left < b.left - 4))
          bad.push(`${el.className || el.tagName} "${el.textContent.trim().slice(0, 20)}" out of its card`);
      }
    }
  }
  for (const el of document.querySelectorAll(need)) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const name = (el.id ? "#" + el.id : "." + el.classList[0]) + ` ${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.bottom)}`;
    seen.push(name);
    if (x < 0 || x > vw || r.top < -1 || r.bottom > vh + 1) { bad.push(`${name} off screen`); continue; }
    if (c && !card.contains(el) && r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top) bad.push(`${name} under ${clear}`);
    const top = document.elementFromPoint(x, y);
    if (!(el === top || el.contains(top))) bad.push(`${name} covered by ${top?.id || top?.getAttribute("class")}`);
    else if (vw > vh && el.matches("button") && !el.matches(".pairs-card, .profile-lang-btn, .school-tab, .speed-btn, #schoolClose, #luckyCatchClose") && r.height < 43.5)
      bad.push(`${name} under 44px`);
  }
  return { bad, seen };
}

fs.mkdirSync(OUT, { recursive: true });
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const report = {}, errors = new Set();
const names = Object.keys(SCREENS).filter(n => !ONLY.length || ONLY.includes(n));

// Two screens at a time, 24 pages: with more the browser falls behind and pages
// are measured and photographed half drawn.
const queue = [...names];
const worker = async () => { while (queue.length) await checkScreen(queue.shift()); };
async function checkScreen(name) {
  const shot = SCREENS[name], files = [];
  await Promise.all(SIZES.map(async ([w, h]) => {
    const size = `${w}x${h}`;
    const context = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block",
      reducedMotion: "reduce", hasTouch: w < 1200, isMobile: w < 1200 });
    await context.addInitScript(p => {
      let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      localStorage.setItem("sausage-profiles-v1", JSON.stringify([p]));
      localStorage.setItem("sausage-active-profile", p.id);
      localStorage.setItem("sausage-app-lang", p.lang);
    }, profile);
    const page = await context.newPage();
    page.on("pageerror", e => errors.add(`${name} ${size}: ${e.message}`));
    page.on("console", m => { if (m.type() === "error") errors.add(`${name} ${size}: ${m.text()}`); });
    await page.goto(base);
    await page.waitForFunction(() => typeof bootIntoProfileOrGame === "function" && document.readyState === "complete");
    await sleep(400);
    await page.evaluate(`(() => {
      $("titleScreen").hidden = true; initProfiles(); bootIntoProfileOrGame();
    })()`);
    await sleep(300);
    await page.evaluate(`(() => {
      for (const id of ["welcomeBackOverlay", "onboardingModal", "briefingModal"]) $(id).hidden = true;
      try { endTour(); } catch (e) {}
      ${shot.run};
    })()`);
    await sleep(900);
    await page.evaluate(() => {
      document.querySelectorAll("#toastStack > *").forEach(t => t.remove());
      window.scrollTo(0, 0); document.activeElement?.blur();
    });
    await sleep(700);
    const res = await page.evaluate(inspect, [shot.need, shot.clear, shot.wide]);
    (report[name] ||= {})[size] = res;
    const file = path.join(OUT, `${name}-${size}${SUFFIX}.png`);
    await page.screenshot({ path: file });
    files.push({ w, h, size, file });
    await context.close();
  }));
  // One sheet per screen, all sizes at the same height, to look at together.
  files.sort((a, b) => SIZES.findIndex(s => s.join("x") === a.size) - SIZES.findIndex(s => s.join("x") === b.size));
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.setContent(`<body style="margin:0;background:#222;color:#fff;font:14px sans-serif;display:flex;flex-wrap:wrap;gap:10px;padding:10px">
    ${files.map(f => `<figure style="margin:0"><figcaption>${name} ${f.size}</figcaption>
    <img height="380" src="data:image/png;base64,${fs.readFileSync(f.file).toString("base64")}"></figure>`).join("")}`);
  await page.screenshot({ path: path.join(OUT, `sheet-${name}${SUFFIX}.png`), fullPage: true });
  await page.close();
  console.log(`${name}: ` + SIZES.map(([w, h]) => {
    const r = report[name][`${w}x${h}`];
    return `${w}x${h} ${r.bad.length ? "[" + r.bad.join("; ") + "]" : r.seen.length ? "ok" : "NOTHING FOUND"}`;
  }).join(" | "));
}
await Promise.all([worker(), worker()]);

await browser.close();
server.close();
fs.writeFileSync(path.join(OUT, `report${SUFFIX}.json`), JSON.stringify(report, null, 1));
for (const e of errors) console.log("ERROR " + e);
const broken = names.flatMap(n => Object.values(report[n])).filter(r => r.bad.length).length;
console.log(`${broken} screen/size pairs with something out of reach, ${errors.size} console errors`);
process.exit(broken || errors.size ? 1 : 0);
