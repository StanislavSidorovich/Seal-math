// Снимки эскизов: настоящая страница игры, поверх неё рисунки из src/. Код игры не меняется.
//   node fixes/minigames-2.8/src/shoot.cjs [имя эскиза ...]
const fs = require("fs"), path = require("path"), http = require("http");
const SRC = __dirname, OUT = path.join(SRC, "..", "shots"), ROOT = path.resolve(SRC, "../../..");
const { chromium } = require(path.resolve(ROOT, "../../math/node_modules/playwright"));
const SIZES = { phone: [360, 640], laptop: [1280, 720] };
const JOBS = [
  ["slide-old", "phone"], ["slide-old", "laptop"],
  ["slide-ride", "phone"], ["slide-ride", "laptop"], ["slide-jump", "phone"], ["slide-splash", "phone"], ["slide-sea", "phone"],
  ["shark-swim", "phone"], ["shark-swim", "laptop"], ["shark-tickle", "phone"], ["shark-stuck", "phone"],
  ["pick", "phone"], ["pick", "laptop"],
];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };
(async () => {
  const only = process.argv.slice(2);
  const server = http.createServer((q, r) => {
    const url = decodeURIComponent(q.url.split("?")[0]), file = path.join(ROOT, url === "/" ? "index.html" : url);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }); fs.createReadStream(file).pipe(r);
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  fs.mkdirSync(OUT, { recursive: true });
  const art = Object.fromEntries(fs.readdirSync(path.join(SRC, "art")).map(f => [f.replace(".svg", ""), fs.readFileSync(path.join(SRC, "art", f), "utf8")]));
  const shells = path.join(process.env.LOCALAPPDATA || "", "ms-playwright");
  const shell = fs.readdirSync(shells).filter(d => d.startsWith("chromium_headless_shell")).map(d => path.join(shells, d, "chrome-headless-shell-win64", "chrome-headless-shell.exe")).find(fs.existsSync);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || shell });
  const shoot = async ([name, size]) => {
    const [width, height] = SIZES[size];
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: size === "phone" ? 2 : 1, serviceWorkers: "block", locale: "ru-RU" });
    await ctx.addInitScript(() => {
      const p = { id: "s", name: "Мия", emoji: "🦭", createdAt: Date.now(), lastPlayed: Date.now(), lang: "ru", state: {} };
      localStorage.setItem("sausage-profiles-v1", JSON.stringify([p]));
      localStorage.setItem("sausage-active-profile", "s"); localStorage.setItem("sausage-app-lang", "ru");
    });
    const page = await ctx.newPage();
    page.on("pageerror", e => console.log("ошибка на странице:", name, e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}`);
    await page.waitForFunction(() => typeof bootIntoProfileOrGame === "function" && document.readyState === "complete");
    await page.evaluate(() => { $("titleScreen").hidden = true; initProfiles(); bootIntoProfileOrGame(); });
    await page.waitForTimeout(400);
    await page.addStyleTag({ content: fs.readFileSync(path.join(SRC, "sketch.css"), "utf8") });
    await page.addScriptTag({ content: `window.SK_ART=${JSON.stringify(art)};\n${fs.readFileSync(path.join(SRC, "sketch.js"), "utf8")}` });
    await page.evaluate(n => skShow(n), name);
    await page.waitForTimeout(name === "slide-old" ? 1500 : 500);
    await page.screenshot({ path: path.join(OUT, `${name}-${size}.png`) });
    await ctx.close();
  };
  const jobs = JOBS.filter(([n, s]) => !only.length || only.some(o => `${n}-${s}`.startsWith(o)));
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await shoot(jobs.shift()); }));
  if (!only.length || only.includes("sheet")) {
    const page = await browser.newPage({ viewport: { width: 1800, height: 1000 } });
    await page.goto("file:///" + path.join(SRC, "sheet.html").replace(/\\/g, "/"));
    await page.screenshot({ path: path.join(SRC, "..", "sheet.png"), fullPage: true });
  }
  await browser.close(); server.close();
})();
