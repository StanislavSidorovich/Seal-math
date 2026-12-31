// Ice Slide in a real browser: what is drawn against what is counted.
//   node scripts/slide-hit-check.cjs [folder of the game] [folder for pictures]
// CHROME_PATH picks the browser. Exits 1 when a heart goes wrong.
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require("playwright");

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const OUT = path.resolve(process.argv[3] || path.join(ROOT, "screenshots", "slide-hit"));
const SIZES = [[412, 800], [1280, 720], [800, 360]];
// rock: its place across the stage in %, the seal stands at 50. move: the key
// pressed once the rock is that far down the seal's picture (0 top, 1 bottom).
const CASES = {
  body:   { rock: 50, hearts: 1 },
  beside: { rock: 69, hearts: 2 },
  passed: { rock: 72, hearts: 2, move: { key: "ArrowRight", at: 0.95 } },
};
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };

(async () => {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const file = path.join(ROOT, url === "/" ? "index.html" : url);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  let wrong = 0;
  for (const [w, h] of SIZES) for (const [name, c] of Object.entries(CASES)) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
    const page = await context.newPage();
    const errors = [];
    await context.addInitScript(() => {
      const p = { id: "check", name: "Mia", emoji: "🦭", createdAt: Date.now(), lastPlayed: Date.now(), lang: "en", state: {} };
      localStorage.setItem("sausage-profiles-v1", JSON.stringify([p]));
      localStorage.setItem("sausage-active-profile", p.id);
      localStorage.setItem("sausage-app-lang", "en");
    });
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}`);
    await page.waitForFunction(() => typeof bootIntoProfileOrGame === "function" && document.readyState === "complete");
    await page.evaluate(() => { $("titleScreen").hidden = true; initProfiles(); bootIntoProfileOrGame(); });
    await page.waitForTimeout(300);
    await page.evaluate(([x]) => {
      for (const id of ["welcomeBackOverlay", "onboardingModal", "briefingModal"]) $(id).hidden = true;
      try { endTour(); } catch (e) {}
      switchView("adventure"); $("miniGame").hidden = false; $("challenge").hidden = true;
      document.querySelector(".hero").hidden = true; stopMiniGame(); syncPlayMode();
      // One rock, at the chosen place and of the middle size, falling slowly.
      const next = [(x - 10) / 80, 0.5];
      Math.random = () => next.length ? next.shift() : 0.5;
      startIceSlide();
      new MutationObserver((_, o) => {
        const rock = document.querySelector(".slide-rock");
        if (rock && rock.getAnimations().length) {
          rock.getAnimations()[0].playbackRate = 0.4;
          // Kept for the picture only when it was stopped on the seal.
          rock.remove = () => {
            rock.classList.add("done");
            if (!rock.getAnimations().some(a => a.playState === "paused")) rock.style.display = "none";
          };
          o.disconnect();
        }
      }).observe($("miniStage"), { childList: true });
    }, [c.rock]);
    const shot = suffix => page.screenshot({ path: path.join(OUT, `${name}-${w}x${h}-${suffix}.png`) });
    const rockPast = at => page.waitForFunction(at => {
      const rock = document.querySelector(".slide-rock"), seal = document.querySelector(".slide-seal svg").getBoundingClientRect();
      return !rock || rock.classList.contains("done") || rock.getBoundingClientRect().top >= seal.top + seal.height * at;
    }, at, { polling: "raf" });
    await page.waitForSelector(".slide-rock");
    if (c.move) {
      await rockPast(c.move.at);
      await page.keyboard.press(c.move.key);
      await shot("moment");
    } else if (name === "beside") {
      await rockPast(0.35);
      await shot("moment");
    }
    await page.waitForFunction(() => !document.querySelector(".slide-rock:not(.rock-hit):not(.done)"), null, { polling: "raf" });
    await shot("result");
    const hearts = await page.evaluate(() => [...document.querySelector(".slide-lives").textContent.matchAll(/❤/g)].length);
    const ok = hearts === c.hearts && !errors.length;
    if (!ok) wrong++;
    console.log(`${ok ? "ok  " : "BAD "} ${w}x${h} ${name}: ${hearts} hearts, expected ${c.hearts}${errors.length ? " " + errors[0] : ""}`);
    await context.close();
  }
  await browser.close();
  server.close();
  process.exit(wrong ? 1 : 0);
})();
