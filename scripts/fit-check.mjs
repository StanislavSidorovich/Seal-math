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

// The panel with its 🔊 button, whether the phrases are recorded yet or not.
const VOICED = `for (const l of ["en", "ru"]) for (const p of VOICE_PHRASES) VOICE_READY[l][p.id] = "x"; SealAudio.voice.play = () => false; state.muted = false`;

const mission = `switchView("adventure"); selectedWorld = 2; renderMap(); renderQuest(); startMission(false)`;
const game = fn => `switchView("adventure"); $("miniGame").hidden = false; $("challenge").hidden = true;
  document.querySelector(".hero").hidden = true; stopMiniGame(); syncPlayMode(); ${fn}()`;

// The smart hint as it comes after two mistakes in a row, with the longest texts.
const TIP = `_consecutiveMistakes = 1; maybeShowSmartHint(Object.keys(smartHintsFor("add10") && (currentLang === "ru" ? SMART_HINTS_RU : SMART_HINTS))
  .sort((a, b) => (h => h.title + h.example)(smartHintsFor(b)).length - (h => h.title + h.example)(smartHintsFor(a)).length)[0])`;

// A mistake with a picture (js/explain.js): the longest problem of a topic that
// has one, then `misses` wrong answers and, for the solution, `next` taps on.
const PICTURE = (topic, misses, next = 0) => `(() => {
  let best = null;
  for (let i = 0; i < 1500; i++) {
    const p = generateProblem("${topic}");
    if (Explain.plan(p) && (!best || p.text.length > best.text.length)) best = p;
  }
  state.comeBack = [];
  const real = generateProblem; generateProblem = () => best; makeProblem(); generateProblem = real;
  const wrong = [...document.querySelectorAll(".answer")].filter(b => +b.dataset.value !== best.answer);
  for (let i = 0; i < ${misses}; i++) answer(+wrong[i].dataset.value, wrong[i]);
  for (let i = 0; i < ${next}; i++) if ($("continueBtn").textContent !== (currentLang === "ru" ? "Понятно" : "Got it")) $("continueBtn").click();
})()`;
const PIC_HINT = "#backToMapBtn, #problemText, .answer:not(:disabled), #retryNudge, #explain";
const PIC_SHOW = "#backToMapBtn, #problemText, #explain, .explain-line, #continueBtn, #explainAgain";

// The town with everything in it, then only some of it: nothing may lie on
// anything else (inspect() compares the painted shapes, not the boxes).
const town = (b, a, d) => `state.buildings = ${JSON.stringify(b)}; state.animals = ${JSON.stringify(a)}; state.decorations = ${JSON.stringify(d)}; switchView("town")`;
const ALL = n => Array.from({ length: n }, (_, i) => i);
const TOWN = ".town-building, .town-school, .town-fishing, .town-decor, .town-friend";
const townTaps = ".town-school, .town-fishing, .town-building, .town-friend";

// `apart` = things none of which may lie on another.
// `upright` = also needed on a phone held upright.
// `wide` = also needed on laptops, where the whole screen fits without scrolling.
// `clear` = a card that may touch nothing of `need` (its own buttons aside).
// `need` = what the child taps (or must read) on that screen.
// `wide` = more of the same on a laptop (css/laptop.css), where the whole view
// must also fit: no page scroll, no inner scroll, nothing out of its card.
const SCREENS = {
  map:       { run: `switchView("adventure")`, need: "#startChallengeBtn, #miniGameBtn", wide: ".island" },
  quest:     { run: `switchView("adventure"); ${LONGEST_QUEST}`, need: "#startChallengeBtn, #miniGameBtn", wide: "#questText, #dialogBox, #missionPaws, #nextRewardText, #levelNumber" },
  voice:     { run: `switchView("adventure"); ${VOICED}; ${LONGEST_QUEST}`, need: "#startChallengeBtn, #miniGameBtn, #listenBtn", wide: "#questText, #dialogBox, #missionPaws, #nextRewardText, #levelNumber" },
  album:     { run: `state.animals = animals.map(a => a.id); state.animalFeeds = Object.fromEntries(animals.map(a => [a.id, 125])); switchView("album")`, need: ".topbar", wide: ".feed-btn, #albumGrid p" },
  daily:     { run: `state.specialCosmetics = [...dailySpecialNames]; state.streak = { count: 2, last: new Date(Date.now() - 864e5).toISOString().slice(0, 10), days: [], freezeTokens: 1, longestStreak: 2 }; switchView("daily")`,
               need: ".topbar", upright: "#dailyBtn, .daily-week span", wide: "#dailyBtn, .floe-label, .daily-badge" },
  pick:      { run: `switchView("adventure"); startMiniGame()`, need: "#closeMiniBtn, .mini-tile" },
  parentsfav:{ run: `MINI_GAMES.forEach((g, i) => { state.miniOpens[g.id] = 40 - i; state.miniPlays[g.id] = 30 - i; }); parentGateVerified = true; switchView("parent")`,
               need: ".topbar", wide: "#parent button, #saveBox, .stat-card, .fav-games li" },
  parents:   { run: `Object.keys(state.topics).forEach((k, i) => state.topics[k] = { correct: 9, wrong: 3 + i, time: 0, fast: 0 }); parentGateVerified = true; switchView("parent")`,
               need: ".topbar", wide: "#parent button, #saveBox, .stat-card, .topic-bar-row" },
  mission:   { run: mission, need: "#backToMapBtn, #problemText, .answer, #hintBtn" },
  longest:   { run: `${mission}; ${LONGEST}`, need: "#backToMapBtn, #problemText, .answer, #hintBtn" },
  hint:      { run: `${mission}; ${LONGEST}; $("hintBtn").click()`, need: "#backToMapBtn, #problemText, .answer, #hintText" },
  retry:     { run: `${mission}; ${LONGEST}; currentProblem.answer = 118; document.querySelectorAll(".answer")[1].dataset.value = 109; answer(109, document.querySelectorAll(".answer")[1])`, need: "#backToMapBtn, #retryNudge, .answer" },
  reveal:    { run: `${mission}; ${LONGEST}; currentProblem.answer = 118; currentProblem.attempts = 1; answer(109)`, need: "#backToMapBtn, #correctReveal, #continueBtn" },
  pichint:   { run: `${mission}; ${PICTURE("carryBorrow", 1)}`, need: PIC_HINT },
  picword:   { run: `${mission}; ${PICTURE("word", 1)}`, need: PIC_HINT },
  picfirst:  { run: `${mission}; ${PICTURE("twoStep", 2)}`, need: PIC_SHOW },
  piclast:   { run: `${mission}; ${PICTURE("word", 2, 9)}`, need: PIC_SHOW },
  picstorm:  { run: `state.missions.w2 = 4; ${mission}; ${PICTURE("logic", 2, 9)}`, need: PIC_SHOW },
  leave:     { run: `${mission}; exitMission()`, need: "#exitMissionConfirmBtn, #exitMissionCancelBtn" },
  win:       { run: `switchView("adventure"); showReward(worlds[2] && animals[worlds[2].animal], buildings[3], false,
                 { earned: { fish: 12, coins: 8, stars: 3 }, news: ["Новое достижение", "Новый уровень"], newIsland: 3 })`,
               need: "#rewardClose, #goIslandBtn" },
  // The longest win window: a second friend, a building, news and a new island.
  winpal:    { run: `switchView("adventure"); showReward(null, buildings[3], true,
                 { second: animals[4], earned: { fish: 37, coins: 43, stars: 7 }, news: ["Новое достижение: Герой животных 🏆", "Новое достижение: Город построен 🏆", "Уровень 18! 🎉"], newIsland: 6 })`,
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
  town:      { run: town([0, 1, 2], [0, 1, 5], [0, 2]), need: townTaps, apart: TOWN, wide: "#luckyCatchEntryBtn, #schoolEntryBtn, .town-tab, #townGrid .town-row" },
  townempty: { run: town([], [], []), need: townTaps, apart: TOWN, wide: "#luckyCatchEntryBtn, #schoolEntryBtn, #townGrid .town-row" },
  townfull:  { run: `${town(ALL(8), ALL(10), ALL(5))}; ALL_FED; showTownTab("decor")`.replace("ALL_FED", "state.animalFeeds = Object.fromEntries(state.animals.map(i => [i, 12])); renderTown()"),
               need: townTaps, apart: TOWN, wide: "#luckyCatchEntryBtn, #schoolEntryBtn, .town-buy" },
  towncard:  { run: `${town([0, 1, 2], [], [])}; pickBuilding(5)`, need: ".town-card-close", wide: ".town-school" },
  rewards:   { run: `switchView("rewards")`, need: ".topbar" },
  tour:      { run: `startTour()`, need: ".tour-tip", upright: "#tourNext, #tourSkip" },
  title:     { run: `$("titleScreen").hidden = false`, need: "#titlePlayBtn" },
  closet:    { run: `switchView("seal")`, need: "#customSeal", wide: ".tile-pick, [data-closet-act], .equipped-summary-chip" },
  catchfish: { run: game("startCatchFish"), need: "#closeMiniBtn, #skipMiniBtn, .speed-btn" },
  penguin:   { run: game("startFindPenguin"), need: "#closeMiniBtn, #skipMiniBtn, .speed-btn, .penguin-hud" },
  pick:      { run: `switchView("adventure"); startMiniGame()`, need: "#closeMiniBtn, .mini-tile" },
  slidespeed:{ run: game("startIceSlide"), need: "#closeMiniBtn, #skipMiniBtn, .level-btn" },
  sharkspeed:{ run: game("startSharkTag"), need: "#closeMiniBtn, #skipMiniBtn, .level-btn" },
  iceslide:  { run: `${game("startIceSlide")}; playRound("slide", 1)`, need: "#closeMiniBtn, #skipMiniBtn, .mr-way, .mr-fish, .mr-hearts" },
  sharktag:  { run: `${game("startSharkTag")}; playRound("shark", 2)`, need: "#closeMiniBtn, #skipMiniBtn, .mr-way, .mr-fish, .mr-hearts" },
  again:     { run: `${game("startIceSlide")}; playRound("slide", 2); while (!_miniCleanup.rules().done) _miniCleanup.rules().step(.05)`, need: "#closeMiniBtn, #skipMiniBtn, .mr-again" },
  snowball:  { run: game("startSnowballCatch"), need: "#closeMiniBtn, #skipMiniBtn, .speed-btn, .snowball-catcher" },
  pairs:     { run: game("startMatchPairs"), need: "#closeMiniBtn, #skipMiniBtn, .pairs-card" },
  lucky:     { run: `switchView("town"); startLuckyCatch()`, need: "#luckyCatchClose, #luckyCatchProblem, #luckyCatchStage" },
  gameover:  { run: `${game("startCatchFish")}; finishMiniGame(5, "catchfish")`, need: ".mini-result-btns button" },
  roundwon:  { run: `${game("startSharkTag")}; finishMiniGame(5, "shark", 12)`, need: ".mini-result-btns button, .mini-result-fish" },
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
function inspect([need, clear, apart, wide, upright]) {
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  if (upright && vh > vw && vw <= 600) need += ", " + upright;
  const laptop = wide && vw > vh && vw >= 1024 && vh >= 540;
  const bad = [], seen = [];
  const card = clear && document.querySelector(clear), c = card?.getBoundingClientRect();
  if (clear && !c?.height) bad.push(`${clear} not shown`);
  const say = document.querySelector(".explain-say");
  if (say?.offsetHeight && say.scrollHeight > say.clientHeight + 1) bad.push("words under the picture cut off");
  if (apart) {
    const things = [...document.querySelectorAll(apart)].map(el => {
      // Shadow and light are allowed to touch; the bench stands under the garland.
      const parts = [...el.querySelectorAll("svg path, svg circle, svg ellipse, .town-tag, .town-sign, .town-friend-badge")]
        .filter(p => !p.closest("defs, .town-shade, .town-beam, .town-foam") && p.getAttribute("fill") !== "#0b4a70").map(p => p.getBoundingClientRect());
      return { name: el.dataset.building ? `building ${el.dataset.building}` : el.dataset.feed ? `friend ${el.dataset.feed}` : el.dataset.decor ? `decor ${el.dataset.decor}` : el.classList[1],
        l: Math.min(...parts.map(r => r.left)), r: Math.max(...parts.map(r => r.right)), t: Math.min(...parts.map(r => r.top)), b: Math.max(...parts.map(r => r.bottom)) };
    });
    things.forEach((a, i) => things.slice(i + 1).forEach(b => {
      const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (x > 1 && y > 1 && !(a.name === "decor 2" && b.name === "decor 4")) bad.push(`${a.name} on ${b.name} ${Math.round(x)}x${Math.round(y)}`);
    }));
  }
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
  // The bottom row (upright phones): all five in reach on a section's screen,
  // never over a window, never in a mission or a mini-game, nowhere else.
  const row = document.getElementById("bottomNav");
  if (row) {
    const shown = getComputedStyle(row).display !== "none" && !document.getElementById("app").hidden;
    const phone = vh > vw && vw <= 560, playing = document.body.matches(".in-mission, .in-mini");
    const open = ["titleScreen", "profileScreen", "profileEditModal", "parentGateModal", "exitMissionModal", "briefingModal",
      "onboardingModal", "luckyCatchModal", "schoolModal", "aboutModal", "rewardModal", "welcomeBackOverlay"]
      .concat("tourOverlay").some(id => { const el = document.getElementById(id); return el && el.getClientRects().length > 0; });
    if (shown && !phone) bad.push("bottom row on a screen that has tabs");
    if (phone && !playing && !open && !document.getElementById("app").hidden && !shown) bad.push("bottom row missing");
    if (shown && playing) bad.push("bottom row during play");
    if (shown && !playing) {
      const current = row.querySelectorAll("[aria-current]");
      if (current.length > 1 || (current.length === 1 && current[0].dataset.view !== document.querySelector(".view.active").id)) bad.push("wrong section marked");
      for (const b of row.querySelectorAll("button")) {
        const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (open) { if (b.contains(hit)) bad.push(`${b.dataset.view} button above a window`); continue; }
        if (r.width < 48 || r.height < 48) bad.push(`${b.dataset.view} button ${Math.round(r.width)}x${Math.round(r.height)}`);
        if (!b.contains(hit)) bad.push(`${b.dataset.view} button covered`);
        for (const t of b.querySelectorAll("span")) if (t.scrollWidth > b.clientWidth + 1 || t.getBoundingClientRect().bottom > r.bottom + 1) bad.push(`${b.dataset.view} label cut`);
      }
      // The town fits above the row.
      const town = document.querySelector("#town.active .town-scene");
      if (town && !open && town.getBoundingClientRect().bottom > row.getBoundingClientRect().top + 1) bad.push(`town under the bottom row: town ${Math.round(town.getBoundingClientRect().top)}..${Math.round(town.getBoundingClientRect().bottom)}, row ${Math.round(row.getBoundingClientRect().top)}, scroll ${scrollY}, header ${document.querySelector(".topbar").offsetHeight}`);
    }
  }
  const other = document.querySelector("#miniStage.mini-pick") && document.getElementById("skipMiniBtn");
  if (other && other.getClientRects().length) bad.push("Other game shown on the choice");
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
    else if (vw > vh && el.matches("button") && !el.matches(".pairs-card, .profile-lang-btn, .school-tab, .speed-btn, #schoolClose, #luckyCatchClose") && r.height + (el.matches(".town-friend") ? 10 : 0) < 43.5)   // a friend has a 5px margin to tap (css/town.css)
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
      // On a phone held sideways the town scrolls, but the scene fits whole.
      if ($("town").classList.contains("active") && innerWidth > innerHeight && innerHeight < 540) $("townScene").scrollIntoView({ block: "center" });
    });
    await sleep(700);
    const res = await page.evaluate(inspect, [shot.need, shot.clear, shot.apart, shot.wide, shot.upright]);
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
