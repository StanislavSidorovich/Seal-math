// Ice Slide and Shark Tag inside the game, in a real browser.
//   bash fixes/minigames-2.8/final/check.sh shots|wear|touch|speed
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../../.."), OUT = path.join(__dirname, "shots");
const { chromium } = require(path.resolve(ROOT, "../../math/node_modules/playwright"));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpeg": "image/jpeg", ".wav": "audio/wav", ".mp3": "audio/mpeg" };
let bad = 0, good = 0; const check = (n, ok, d = "") => { if (ok) good++; else { bad++; console.log("НЕТ:", n, d); } };
const SIZES = [[360, 640], [390, 844], [800, 360], [1280, 720]];
// An old save, from before 2.8: no miniLevels, no miniRounds, the old slide played 6 times.
const OLD = { fish: 86, coins: 158, stars: 14, xp: 40, level: 9, unlockedWorld: 3, solved: 40, correct: 36, wrong: 4, buildings: [0, 1, 2], animals: [0, 1],
  shop: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], equipped: { head: null, face: null, neck: null, back: null, pet: null },
  missions: { w0: 5, w1: 5, w2: 2, brief_0: 1, brief_1: 1, brief_2: 1, brief_3: 1 }, onboarded: true, tourDone: true, muted: true,
  miniGamesPlayed: 11, miniOpens: { slide: 8, pairs: 5 }, miniPlays: { slide: 6, pairs: 5 } };
const SCENES = {
  slide: [["ride", 1, r => r.s > 9.3], ["jump", 1, r => r.air > 0 && r.air < .5], ["splash", 1, r => r.splashLeft > 0 && r.splashLeft < .6, 1], ["fast", 2, r => r.s > 60], ["sea-jump", 1, r => r.seaTime > .55], ["sea", 1, r => r.seaTime > 1.7], ["over", 1, r => r.overTime > .8, 1], ["again", 1, r => r.overTime > 9, 1]],
  shark: [["start", 1, r => r.time > 1], ["stream", 1, r => r.place?.type === "stream"], ["kelp", 1, r => r.items.some(i => i.type === "kelp" && Math.abs(i.s + .4 - r.s) < .1)], ["tickle", 0, r => { const k = r.items.find(i => i.type === "kelp" && i.s + i.len > r.s); r.steer((k.hangs ? .2 : .88) - r.y); return r.tickleLeft > 0 && r.tickleLeft < .9; }, 1], ["gate", 1, r => r.gateTime > .5], ["stuck", 1, r => r.gateTime > 2], ["over", 1, r => r.overTime > .8, 1]],
};
// Steers in the page: the careful child of tests/mini-rounds.test.js, or nobody.
const PILOT = `window.pilot = r => {
  if (r.jump) { const c = r.items.find(i => i.type === "crack" && i.s > r.s), n = r.items.find(i => i.type !== "crack" && i.s > r.s);
    if (c && !r.air && (c.s - r.s) / r.speed < .2) r.jump();
    if (n) r.steer((n.type !== "drift" ? n.u : n.u > 0 ? n.u - .8 : n.u + .8) - r.u); return; }
  const k = r.items.find(i => i.type === "kelp" && i.s + i.len > r.s && i.s < r.s + 1.2), n = r.items.find(i => i.type === "fish" && i.s > r.s + .2);
  let y = n ? n.y : .5; if (k) y = k.hangs ? Math.max(y, k.y + .06) : Math.min(y, 1 - k.y - .06); r.steer(y - r.y); }`;
(async () => {
  const mode = process.argv[2] || "shots";
  const server = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split("?")[0]), f = path.join(ROOT, u === "/" ? "index.html" : u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(u === "/favicon.ico" ? 204 : 404); return s.end(); } s.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s); });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const shells = path.join(process.env.LOCALAPPDATA || "", "ms-playwright");
  const shell = fs.readdirSync(shells).filter(d => d.startsWith("chromium_headless_shell")).map(d => path.join(shells, d, "chrome-headless-shell-win64", "chrome-headless-shell.exe")).find(fs.existsSync);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || shell });
  const open = async ([width, height], { lang = "ru", state = {}, ...opts } = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 900 ? 2 : 1, hasTouch: width < 900, isMobile: width < 900, serviceWorkers: "block", ...opts });
    await ctx.addInitScript(([p, pilot]) => { if (!localStorage.getItem("sausage-profiles-v1")) { localStorage.setItem("sausage-profiles-v1", JSON.stringify([p])); localStorage.setItem("sausage-active-profile", p.id); localStorage.setItem("sausage-app-lang", p.lang); } eval(pilot); },
      [{ id: "old", name: "Маша", emoji: "🦭", createdAt: Date.now() - 864e6, lastPlayed: Date.now(), lang, state: { ...OLD, ...state } }, PILOT]);
    const page = await ctx.newPage();
    page.on("pageerror", e => check("ошибка на странице", false, e.message));
    page.on("console", m => m.type() === "error" && check("ошибка в консоли", false, m.text()));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => typeof bootIntoProfileOrGame === "function" && document.readyState === "complete");
    await page.waitForTimeout(400);
    await page.evaluate(`$("titleScreen").hidden = true; initProfiles(); bootIntoProfileOrGame();`); await page.waitForTimeout(300);
    await page.evaluate(`for (const id of ["welcomeBackOverlay","onboardingModal","briefingModal"]) $(id).hidden = true; switchView("adventure"); startMiniGame();`);
    return page;
  };
  const shot = async (p, name) => { await p.evaluate(() => document.querySelectorAll("#toastStack > *").forEach(t => t.remove())); return p.screenshot({ path: path.join(OUT, name + ".png") }); };
  // Runs the round on by itself to a moment and holds it there.
  const hold = (p, game, level, until, idle) => p.evaluate(([game, level, until, idle]) => {
    Math.random = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
    playMiniGame(game); playRound(game, level); const r = _miniCleanup.rules(), reach = eval(until);
    for (let n = 0; n < 9000 && !r.done && !reach(r); n++) { if (!idle) pilot(r); r.step(1 / 60); if (!reach(r)) r.events.length = 0; }
    const real = r.step; let k = 0; r.step = d => { if (k++ < 3) real(.001); };
  }, [game, level, `(${until})`, !!idle]);
  fs.mkdirSync(OUT, { recursive: true });

  if (mode === "shots") for (const size of SIZES) {
    const p = await open(size), tag = size.join("x");
    const old = await p.evaluate(() => [state.coins, state.fish, state.stars, state.miniPlays.slide, state.miniOpens.slide, state.miniGamesPlayed, Object.keys(state.miniLevels).length, state.shop.length].join());
    check(`${tag}: старое сохранение цело`, old === "158,86,14,6,8,11,0,12", old);
    check(`${tag}: ярлык «Новая» у двух игр`, await p.evaluate(() => [...document.querySelectorAll(".mini-tile-new")].map(e => e.parentNode.dataset.game).join()) === "slide,shark");
    await p.waitForTimeout(300); await shot(p, `pick-${tag}`);
    for (const game of ["slide", "shark"]) {
      await p.click(`.mini-tile[data-game="${game}"]`); await p.waitForTimeout(300); await shot(p, `${game}-levels-${tag}`);
      for (const [name, level, until, idle] of SCENES[game]) {
        await hold(p, game, level, until, idle); await p.waitForTimeout(450);
        const fit = await p.evaluate(() => { const s = $("miniStage").getBoundingClientRect(); return s.bottom <= innerHeight + 1 && s.right <= innerWidth && s.height > 150 ? "" : JSON.stringify(s); });
        check(`${tag} ${game} ${name}: сцена на экране`, !fit, fit);
        await shot(p, `${game}-${name}-${tag}`);
      }
      await p.evaluate(() => startMiniGame()); await p.waitForTimeout(100);
    }
    await p.evaluate(() => { playMiniGame("shark"); finishMiniGame(5, "shark", 11); }); await p.waitForTimeout(700); await shot(p, `result-${tag}`);
    await p.context().close();
    if (size[0] !== 360) continue;
    for (const lang of ["en", "learn"]) { const q = await open(size); await q.evaluate(l => setLang(l), lang); await q.waitForTimeout(200); await shot(q, `pick-${lang}-${tag}`);
      for (const game of ["slide", "shark"]) { await q.evaluate(g => playMiniGame(g), game); await q.waitForTimeout(200); await shot(q, `${game}-levels-${lang}-${tag}`);
        for (const name of ["over", "again", "kelp"]) { const s = SCENES[game].find(x => x[0] === name); if (!s) continue; await hold(q, game, s[1], s[2], s[3]); await q.waitForTimeout(350); await shot(q, `${game}-${name}-${lang}-${tag}`); } }
      await q.context().close(); }
  }

  if (mode === "wear") {   // the 12 things, on the ring and in the water, one sheet
    const p = await open([390, 844]), rows = [];
    const items = await p.evaluate(() => shop.slice(0, 12).map(i => ({ id: i.id, name: i.name, zones: ITEM_ZONES[i.className] || ITEM_ZONES[i.id] || [i.type] })));
    for (const it of [...items, { id: -1, name: "полный наряд" }]) {
      await p.evaluate(it => { Object.keys(state.equipped).forEach(k => state.equipped[k] = null); if (it.id >= 0) { if (!isEquipped(shop.find(s => s.id === it.id))) toggleEquip(shop.find(s => s.id === it.id)); } else for (const id of [2, 6, 5, 7]) toggleEquip(shop.find(s => s.id === id)); }, it);
      const on = await p.evaluate(() => equippedOverlayParts().length); check(`надето: ${it.name}`, on > 0);
      for (const game of ["slide", "shark"]) { await hold(p, game, 1, game === "slide" ? r => r.s > 8 : r => r.s > 10); await p.waitForTimeout(350);
        const b = await p.evaluate(g => { document.querySelectorAll("#toastStack > *").forEach(t => t.remove()); document.querySelector(".mr-say").remove(); const r = document.querySelector(g === "slide" ? ".mr-rider" : ".mr-swimmer").getBoundingClientRect(); return { x: r.x + r.width / 2 - 95, y: r.y + r.height / 2 - 95, width: 190, height: 190 }; }, game);
        rows.push([it.name, (await p.screenshot({ clip: b })).toString("base64")]); }
    }
    const s = await browser.newPage({ viewport: { width: 1560, height: 900 } });
    await s.setContent(`<body style="margin:0;background:#fff;font:13px sans-serif;display:flex;flex-wrap:wrap;gap:6px;padding:6px">${rows.map(([n, b], i) => `<figure style="margin:0;width:186px"><figcaption>${n}</figcaption><img width="186" src="data:image/png;base64,${b}"></figure>`).join("")}`);
    await s.screenshot({ path: path.join(OUT, "..", "wear.png"), fullPage: true });
  }

  if (mode === "touch") {
    const p = await open([360, 640]), cdp = await p.context().newCDPSession(p);
    const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts });
    const R = f => p.evaluate(`(${f})(_miniCleanup.rules())`);
    await p.tap('.mini-tile[data-game="slide"]'); await p.waitForTimeout(200); await p.tap(".level-2"); await p.waitForTimeout(300);
    check("касание уровня: раунд идёт", await R(r => r.hearts === 3 && r.finish > 60));
    await touch("touchStart", [{ x: 180, y: 400, id: 0 }]); await touch("touchMove", [{ x: 200, y: 400, id: 0 }]); await touch("touchMove", [{ x: 240, y: 400, id: 0 }]); await p.waitForTimeout(400);
    check("палец ведёт вправо", await R(r => r.u > .25), await R(r => r.u));
    await touch("touchStart", [{ x: 240, y: 400, id: 0 }, { x: 60, y: 300, id: 1 }]); await p.waitForTimeout(40);
    check("второй палец: прыжок", await R(r => r.air > 0)); await touch("touchEnd", []); await p.waitForTimeout(1100);
    await p.touchscreen.tap(180, 400); await p.waitForTimeout(40); check("касание: прыжок", await R(r => r.air > 0));
    await p.setViewportSize({ width: 640, height: 360 }); await p.waitForTimeout(250);
    check("поворот телефона: раунд продолжается", await R(r => r.time > 1.5) && await p.evaluate(() => document.querySelectorAll(".mr-world").length === 1));
    await p.setViewportSize({ width: 360, height: 640 }); await p.waitForTimeout(250);
    const paid = () => p.evaluate(() => [state.coins, state.stars, state.fish, state.miniPlays.slide].join()), before = await paid();
    await p.evaluate(() => handleBackRequest()); await p.waitForTimeout(200);
    const bk = await p.evaluate(() => [$("miniStage").className, String(_miniCleanup), $("miniGame").hidden].join()); check("«Назад» посреди раунда: выбор игры, без награды", await p.evaluate(() => $("miniStage").className === "mini-stage mini-pick" && _miniCleanup === null && !document.querySelector(".mr-world")) && await paid() === before, bk + " " + before + " " + await paid());
    await p.evaluate(() => playMiniGame("slide"));
    check("выбор уровня запомнен", await p.evaluate(() => document.querySelector(".level-btn.last").classList.contains("level-2")));
    await p.reload(); await p.waitForFunction(() => typeof roundLevel === "function"); await p.waitForTimeout(400);
    check("и после перезагрузки", await p.evaluate(`$("titleScreen").hidden = true; initProfiles(); bootIntoProfileOrGame(); roundLevel("slide") === 2 && roundIsNew("slide")`));
    // Hearts run out → one button → a new course → to the finish → paid.
    await p.evaluate(`for (const id of ["welcomeBackOverlay","onboardingModal","briefingModal"]) $(id).hidden = true; switchView("adventure"); playMiniGame("slide"); playRound("slide", 1)`);
    const first = await p.evaluate(() => { const r = _miniCleanup.rules(); while (!r.done) { r.step(.05); r.events.length = 0; } return JSON.stringify(r.items.map(i => i.s)); });
    await p.waitForSelector(".mr-again"); const box = await p.locator(".mr-again").boundingBox(); check("«Ещё раз!» большая, на экране", box.width >= 200 && box.height >= 70 && box.y > 0 && box.y + box.height < 640, JSON.stringify(box));
    check("без сердечек награды нет", await paid() === before, await paid());
    await p.tap(".mr-again"); await p.waitForTimeout(150);
    check("новая попытка: три сердечка, другая трасса", await p.evaluate(f => { const r = _miniCleanup.rules(); return r.hearts === 3 && r.time < 1 && JSON.stringify(r.items.map(i => i.s)) !== f && !document.querySelector(".mr-again"); }, first));
    await p.evaluate(() => { const r = _miniCleanup.rules(); while (!r.done) { pilot(r); r.step(1 / 60); r.events.length = 0; } window.got = r.fish; });
    await p.waitForSelector(".mini-result");
    const now = (await paid()).split(",").map(Number), was = before.split(",").map(Number), got = await p.evaluate(() => window.got);
    check("финиш: 5 монет, 2 звезды, рыбки, счётчик", now.map((v, i) => v - was[i]).join() === `5,2,${got},1`, now + " " + was);
    await p.tap(".mini-play-again-btn"); await p.waitForTimeout(150);
    check("ярлык у горки снят, у салок остался", await p.evaluate(() => [...document.querySelectorAll(".mini-tile-new")].map(e => e.parentNode.dataset.game).join()) === "shark");
    await p.context().close();
    const k = await open([1280, 720]);
    await k.click('.mini-tile[data-game="shark"]'); await k.click(".level-1"); await k.waitForTimeout(200);
    await k.keyboard.down("ArrowDown"); await k.waitForTimeout(400); await k.keyboard.up("ArrowDown");
    check("стрелка вниз ведёт", await k.evaluate(() => _miniCleanup.rules().y > .6));
    await k.evaluate(() => { playMiniGame("slide"); playRound("slide", 0); }); await k.waitForTimeout(200); await k.keyboard.press("Space"); await k.waitForTimeout(40);
    check("пробел: прыжок", await k.evaluate(() => _miniCleanup.rules().air > 0));
    await k.evaluate(() => { startTour(); }); const t = await k.evaluate(() => ["tourSkip", "tourNext"].map(i => $(i).getBoundingClientRect().height)); check("кнопки тура 44px", t.every(h => h >= 44), t.join()); await k.context().close();
    // A live round nobody steers, on the real clock: her face, his words, the scene with no hearts left.
    const live = await open([390, 844]);
    for (const [game, face] of [["shark", ".mr-sprite.laugh .mr-face-laugh"], ["slide", ".mini-seal.oops"]]) {
      await live.evaluate(g => { playMiniGame(g); playRound(g, 1); }, game);
      await live.waitForSelector(face, { timeout: 60000 }); await live.waitForTimeout(120); await shot(live, `live-${game}-hurt`);
      await live.waitForFunction(() => _miniCleanup.rules().overTime > .7, null, { timeout: 60000 }); await shot(live, `live-${game}-over`);
      check(`живой раунд ${game}: реплика в сценке`, await live.evaluate(g => document.querySelector(".mr-say.on")?.textContent === t(g === "shark" ? "sharkOver" : "slideOver"), game));
      await live.waitForSelector(".mr-again");
    }
    await live.context().close();
    const c = await open([390, 844], { reducedMotion: "reduce" }); await c.evaluate(() => { playMiniGame("slide"); playRound("slide", 1); }); await c.waitForTimeout(1500); check("меньше движения: раунд идёт", await c.evaluate(() => _miniCleanup.rules().time > 1)); await c.context().close();
  }

  if (mode === "speed") for (const game of (process.argv[3] || "slide,shark").split(",")) {
    const p = await open([390, 844]), cdp = await p.context().newCDPSession(p);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: +(process.env.RATE || 6) });
    const busy = () => p.evaluate(() => { const t = performance.now(); let x = 0; for (let i = 0; i < 3e7; i++) x += i % 7; return performance.now() - t; });
    const slowed = await busy(); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 }); const plain = await busy(); await cdp.send("Emulation.setCPUThrottlingRate", { rate: +(process.env.RATE || 6) });
    console.log(`замедление на деле: ${(slowed / plain).toFixed(1)}`);
    const level = +(process.argv[4] || 1);
    await p.evaluate(([g, l]) => { Math.random = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7); playMiniGame(g); playRound(g, l);
      const r = _miniCleanup.rules(), step = r.step; let last = 0; window.log = [];
      r.step = dt => { const now = performance.now(); if (last) log.push([r.time, now - last]); last = now; pilot(r); step(dt); }; }, [game, level]);
    await p.waitForFunction(() => !!document.querySelector(".mini-result"), null, { timeout: 180000, polling: 1000 });
    const log = await p.evaluate(() => window.log), d = log.map(x => x[1]), slow = log.filter(x => x[1] > 50);
    console.log(`${game} ${level}: ${(1000 * d.length / d.reduce((a, b) => a + b)).toFixed(0)} к/с, кадров ${d.length}, дольше 50 мс: ${slow.length}, худший ${Math.max(...d).toFixed(0)} мс; когда: ${slow.map(x => x[0].toFixed(1) + "с/" + x[1].toFixed(0)).join(" ")}`);
    await p.context().close();
  }
  console.log(`${mode}: прошло ${good}, нет ${bad}`);
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})();
