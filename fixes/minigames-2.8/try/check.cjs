// The trial page in a real browser. Under the shared lock: bash fixes/minigames-2.8/try/check.sh [shots|speed]
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../../.."), OUT = path.join(__dirname, "shots"), PAGE = "/fixes/minigames-2.8/try/index.html";
const { chromium } = require(path.resolve(ROOT, "../../math/node_modules/playwright"));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
let bad = 0; const check = (n, ok, d = "") => { if (!ok) { bad++; console.log("НЕТ:", n, d); } };
const SIZES = [[360, 640], [390, 844], [800, 360], [1280, 720]];
const SCENES = {   // game, how far to run before the picture, who steers
  slide: [["ride", r => r.s > 8.6], ["jump", r => r.air > 0 && r.air < .5], ["splash", r => r.splashLeft > 0 && r.splashLeft < .6], ["fast", r => r.s > 39.5], ["sea-jump", r => r.seaTime > .6], ["sea", r => r.seaTime > 1.7]],
  shark: [["start", r => r.time > 1], ["swim", r => r.s > 15.3], ["kelp", r => r.s > 16.8], ["tickle", r => r.tickleLeft > 0 && r.tickleLeft < .9], ["gate", r => r.gateTime > .5], ["stuck", r => r.gateTime > 2]],
};
(async () => {
  const mode = process.argv[2] || "shots";
  const server = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s); });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const shells = path.join(process.env.LOCALAPPDATA || "", "ms-playwright");
  const shell = fs.readdirSync(shells).filter(d => d.startsWith("chromium_headless_shell")).map(d => path.join(shells, d, "chrome-headless-shell-win64", "chrome-headless-shell.exe")).find(fs.existsSync);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || shell });
  const open = async ([width, height], opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 900 ? 2 : 1, hasTouch: width < 900, isMobile: width < 900, serviceWorkers: "block", ...opts });
    const page = await ctx.newPage();
    page.on("pageerror", e => check("ошибка на странице", false, e.message));
    page.on("console", m => m.type() === "error" && check("ошибка в консоли", false, m.text()));
    await page.goto(`http://127.0.0.1:${server.address().port}${PAGE}`);
    await page.waitForSelector("[data-play]");
    return page;
  };
  if (mode === "shots") {
    fs.mkdirSync(OUT, { recursive: true });
    await Promise.all(SIZES.map(async size => {
      const page = await open(size), tag = size.join("x");
      await page.screenshot({ path: path.join(OUT, `menu-${tag}.png`) });
      for (const game of ["slide", "shark"]) for (const [name, until] of SCENES[game]) {
        await page.evaluate(([game, until, name]) => {
          play(game); const r = stop.rules, reach = eval(until);
          for (let n = 0; n < 9000 && !reach(r); n++) {
            const c = r.items.find(i => i.type === "crack" && i.s > r.s);
            if (r.jump && name !== "splash" && c && c.s - r.s < .15 && !r.air) r.jump();
            if (game === "shark" && name === "swim") r.steer((r.s > 12 ? .32 : .5) - r.y);
            if (game === "shark" && /kelp|tickle/.test(name)) r.steer(.7 - r.y);
            r.step(1 / 60); if (!reach(r)) r.events.length = 0;
          }
          const real = r.step; let k = 0; r.step = d => { if (k++ < 3) real(.001); };   // hold the moment
        }, [game, `(${until})`, name]);
        await page.waitForTimeout(450);
        const fit = await page.evaluate(() => { const s = $("stage").getBoundingClientRect(), d = document.documentElement; return { ok: s.bottom <= innerHeight && s.right <= innerWidth && d.scrollHeight <= innerHeight && d.scrollWidth <= innerWidth, h: s.height }; });
        check(`${tag} ${game}: всё на экране`, fit.ok);
        await page.screenshot({ path: path.join(OUT, `${game}-${name}-${tag}.png`) });
      }
      await page.evaluate(() => menu());
      await page.context().close();
    }));
    // Real touches and keys, a turned phone, leaving in the middle, no saves written.
    const p = await open([360, 640]), cdp = await p.context().newCDPSession(p);
    const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts });
    const R = f => p.evaluate(`(${f})(stop.rules)`);
    await p.tap('[data-play="slide"]'); await p.waitForTimeout(300);
    await touch("touchStart", [{ x: 180, y: 400, id: 0 }]); await touch("touchMove", [{ x: 200, y: 400, id: 0 }]); await touch("touchMove", [{ x: 240, y: 400, id: 0 }]); await p.waitForTimeout(400);
    check("палец ведёт вправо", await R(r => r.u > .25), await R(r => r.u));
    await touch("touchStart", [{ x: 240, y: 400, id: 0 }, { x: 60, y: 300, id: 1 }]); await p.waitForTimeout(40);
    check("второй палец: прыжок", await R(r => r.air > 0)); await touch("touchEnd", []);
    await p.waitForTimeout(1100); await p.screenshot({ path: path.join(OUT, "slide-real-360x640.png") }); await p.touchscreen.tap(180, 400); await p.waitForTimeout(40);
    check("касание: прыжок", await R(r => r.air > 0));
    await p.setViewportSize({ width: 640, height: 360 }); await p.waitForTimeout(200);
    check("поворот телефона: раунд продолжается", await R(r => r.time > 1.5) && await p.evaluate(() => $("stage").clientWidth > 500 && $("stage").querySelector(".mr-layer > svg").getAttribute("viewBox").startsWith(`0 0 ${$("stage").clientWidth} `)));
    await p.click("#back"); await p.waitForTimeout(200);
    const left = await p.evaluate(() => ({ kids: $("stage").children.length, stop: stop === null, menu: !$("menu").hidden, result, saves: localStorage.length }));
    check("выход посреди раунда: чисто", !left.kids && left.stop && left.menu && left.result === null, JSON.stringify(left));
    check("сохранений не появилось", left.saves === 0);
    const k = await open([1280, 720]);
    await k.focus('[data-play="shark"]'); await k.keyboard.press("Enter"); await k.waitForTimeout(150);
    await k.keyboard.down("ArrowDown"); await k.waitForTimeout(400); await k.keyboard.up("ArrowDown");
    check("стрелка вниз ведёт", await k.evaluate(() => stop.rules.y > .65));
    await k.click("#back"); await k.focus('[data-play="slide"]'); await k.keyboard.press("Enter"); await k.waitForTimeout(150); await k.keyboard.press("Space"); await k.waitForTimeout(40);
    check("пробел: прыжок", await k.evaluate(() => stop.rules.air > 0));
    // To the very end: the result appears once, and «again» starts anew.
    for (const g of ["slide", "shark"]) {
      const o = await k.evaluate(g => { menu(); play(g); const r = stop.rules; while (r.phase === "ride" || r.phase === "swim") r.step(1 / 60); return r.time; }, g);
      await k.waitForSelector("#menu h1", { timeout: 6000 }); check(`${g}: итог после финиша`, await k.evaluate(() => result && result.sec >= 45 && result.sec <= 60), await k.evaluate(() => JSON.stringify(result)));
      await k.screenshot({ path: path.join(OUT, `result-${g}-1280x720.png`) });
      await k.click("[data-play]"); check(`${g}: «Ещё раз»`, await k.evaluate(() => stop?.rules.time < 1));
    }
    await k.evaluate(() => menu());
    const calm = await open([360, 640], { reducedMotion: "reduce" });
    await calm.tap('[data-play="slide"]'); await calm.waitForTimeout(500);
    check("меньше движения: включается", await calm.evaluate(() => $("stage").classList.contains("mr-calm") && !document.getAnimations().length), await calm.evaluate(() => document.getAnimations().length));
  } else {
    // A whole round of each at real speed with the processor six times slower.
    for (const game of ["slide", "shark"]) {
      const p = await open([390, 844], { deviceScaleFactor: 2.5 }), cdp = await p.context().newCDPSession(p);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: +(process.env.RATE || 6) });
      await p.evaluate(game => {
        play(game); const r = stop.rules, step = r.step, draw = []; window.gaps = []; window.work = draw; let prev = 0;
        r.step = dt => { const c = r.items.find(i => i.type === "crack" && i.s > r.s); if (c && c.s - r.s < .15 && !r.air) r.jump(); const f = r.items.find(i => i.type === "fish" && i.s > r.s + .3); if (f) r.steer(r.u === undefined ? f.y - r.y : (f.u - r.u) * .2); step(dt); };
        requestAnimationFrame(function t(n) { const a = performance.now(); if (prev) gaps.push(n - prev); prev = n; if (stop) requestAnimationFrame(t); });
      }, game);
      await p.waitForFunction(() => stop === null, null, { timeout: 110000, polling: 500 });
      const o = await p.evaluate(() => { const g = gaps.slice(5).sort((a, b) => a - b), at = q => +g[Math.floor(g.length * q)].toFixed(1); return { кадров: g.length, среднее_кс: Math.round(1000 * g.length / g.reduce((a, b) => a + b)), медиана_мс: at(.5), p95_мс: at(.95), p99_мс: at(.99), худший_мс: +g.at(-1).toFixed(1), дольше50мс: g.filter(x => x > 50).length, раунд_с: result.sec, рыбок: result.fish }; });
      console.log(game, JSON.stringify(o));
      await p.context().close();
    }
  }
  await browser.close(); server.close();
  console.log(bad ? `не прошло: ${bad}` : "браузер: всё прошло"); process.exit(bad ? 1 : 0);
})();
