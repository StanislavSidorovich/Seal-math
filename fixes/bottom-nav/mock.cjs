// Макет нижнего ряда разделов: стили и разметка подставляются поверх настоящей
// игры, файлы игры не меняются.  node fixes/bottom-nav/mock.cjs
const path = require("path"), fs = require("fs"), http = require("http");
const { chromium } = require(path.resolve(__dirname, "../../../../math/node_modules/playwright"));
const ROOT = path.resolve(__dirname, "../.."), OUT = path.join(__dirname, "shots");

const O = 'stroke="#17324f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const ICONS = {
  adventure: `<path d="M3 8l8-3 10 3 8-3v19l-8 3-10-3-8 3z" fill="#bfeeff" ${O}/><path d="M11 5v19M21 8v19" fill="none" ${O}/>
    <path d="M22 4c-3 0-5 2-5 5 0 4 5 8 5 8s5-4 5-8c0-3-2-5-5-5z" fill="#ff7f66" ${O}/><circle cx="22" cy="9" r="1.8" fill="#fff"/>`,
  seal: `<ellipse cx="16" cy="17" rx="13" ry="12" fill="#eef8fc" ${O}/><circle cx="11" cy="14" r="2.4" fill="#17324f"/><circle cx="21" cy="14" r="2.4" fill="#17324f"/>
    <ellipse cx="16" cy="20" rx="3" ry="2.2" fill="#e8929e" ${O}/><path d="M5 19l5 1M5 23l5-1M27 19l-5 1M27 23l-5-1" fill="none" stroke="#17324f" stroke-width="1.4" stroke-linecap="round"/>`,
  town: `<path d="M2 27c0-9 5-14 11-14s11 5 11 14z" fill="#eef8fc" ${O}/><path d="M9 27v-4c0-5 8-5 8 0v4z" fill="#4a7ea6" ${O}/><path d="M4 21h18" fill="none" stroke="#9cc9dd" stroke-width="1.5"/>
    <path d="M19 15l6-7 6 7z" fill="#ff7f66" ${O}/><path d="M21 15h8v12h-6" fill="#ffd35a" ${O}/>`,
  album: `<path d="M5 6c0-2 1-3 3-3h18v23H8c-2 0-3 1-3 3z" fill="#5cc9a7" ${O}/><path d="M5 29c0-2 1-3 3-3h18v3z" fill="#fff" ${O}/>
    <circle cx="16" cy="17" r="3.6" fill="#fff"/><circle cx="11" cy="12" r="1.9" fill="#fff"/><circle cx="16" cy="9.5" r="1.9" fill="#fff"/><circle cx="21" cy="12" r="1.9" fill="#fff"/>`,
  rewards: `<path d="M9 4h14v9c0 5-3 8-7 8s-7-3-7-8z" fill="#ffd35a" ${O}/><path d="M9 7H4c0 5 2 7 6 7M23 7h5c0 5-2 7-6 7" fill="none" ${O}/>
    <path d="M16 21v4M10 29h12l-2-4h-8z" fill="#ffb847" ${O}/><path d="M16 7.5l1.4 2.9 3.1.4-2.300 2.2.6 3.100-2.800-1.500-2.800 1.500.6-3.100-2.300-2.2 3.100-.4z" fill="#fff"/>`,
};
const NAMES = { adventure: "Карта", seal: "Тюлень", town: "Город", album: "Альбом", rewards: "Награды" };
const svg = (p, cls = "") => `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true">${p}</svg>`;
const NAV = Object.keys(NAMES).map(id => `<button type="button" data-go="${id}">${svg(ICONS[id])}<span>${NAMES[id]}</span></button>`).join("");
const GAME = `<path d="M9 9h14c5 0 8 13 5 15s-6-4-8-4h-8c-2 0-5 6-8 4S4 9 9 9z" fill="#fff" ${O}/><path d="M10 13v5M7.5 15.500h5" fill="none" ${O}/><circle cx="21" cy="14" r="1.6" fill="#17324f"/><circle cx="24" cy="17" r="1.6" fill="#17324f"/>`;

const PHONE = "(max-width: 560px) and (orientation: portrait)";
const COMMON = `.bnav { display: none; }
@media ${PHONE} {
  .bnav { position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 2px;
    padding: 4px 4px calc(4px + var(--sab)); background: #fff; border-top: 2px solid #d8f0fa; }
  .bnav button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-height: 52px; padding: 2px 0;
    border: 0; border-radius: 14px; background: transparent; color: #17446a; font: inherit; font-size: 12px; font-weight: 900; line-height: 1.15; }
  .bnav svg { width: 30px; height: 30px; }
  .bnav button.on { background: #ffd35a; box-shadow: inset 0 -3px 0 rgba(0,0,0,.12); }
  body.in-mission .bnav, body.in-mini .bnav { display: none; }
  /* в ☰ остаются только «Ежедневное» и «Родителям» */
  .tabs .tab:is([data-view="adventure"], [data-view="seal"], [data-view="town"], [data-view="album"], [data-view="rewards"]) { display: none; }
  .view:not(#adventure) { padding-bottom: calc(66px + var(--sab)); }
  body:has(.view.active:not(#adventure)) .toast-stack { bottom: calc(72px + var(--sab)); }
  .quest-actions { bottom: calc(62px + var(--sab)); padding-bottom: 8px; }
}
/* низкий телефон: шапка в одну строку, город целиком над рядом */
@media ${PHONE} and (max-height: 720px) {
  .brand p { display: none; }
  .brand-mark { display: none; }
  .brand h1 { font-size: .92rem; white-space: nowrap; }
  .town-scene { max-width: calc((100dvh - 206px - var(--sab)) * 400 / 562); margin-inline: auto; }
}`;
const VARIANT = {
  A: `@media ${PHONE} {
  .hero { padding-bottom: calc(150px + var(--sab)); }
  body:has(#adventure.active) .toast-stack { bottom: calc(146px + var(--sab)); }
}`,
  B: `@media ${PHONE} {
  .quest-actions { bottom: calc(58px + var(--sab)); padding: 6px 6px 2px; gap: 6px; border-radius: 18px 18px 0 0; }
  .quest-actions .primary { flex: 1 1 0; min-height: 48px; }
  .quest-actions .secondary { flex: 0 0 68px; min-height: 48px; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 12px; }
  .quest-actions .secondary svg { width: 28px; height: 24px; }
  body:has(#adventure.active > .hero:not([hidden])) .bnav { border-top: 0; padding-top: 2px; }
  .hero { padding-bottom: calc(126px + var(--sab)); }
  body:has(#adventure.active) .toast-stack { bottom: calc(126px + var(--sab)); }
}`,
};

const profile = {
  id: "fit", name: "Маша", emoji: "🦭", createdAt: Date.now() - 864e6, lastPlayed: Date.now(), lang: "ru",
  state: { fish: 86, coins: 158, stars: 14, xp: 40, level: 9, unlockedWorld: 3, solved: 40, correct: 36, wrong: 4,
    buildings: [0, 1, 2], animals: [0, 1], shop: [2, 5, 6, 7], equipped: { head: 2, face: 6, neck: 5, back: null, pet: 7 },
    missions: { w0: 5, w1: 5, w2: 2, brief_0: 1, brief_1: 1, brief_2: 1, brief_3: 1 }, onboarded: true, tourDone: true, muted: true },
};

function serve() {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split("?")[0]), f = path.join(ROOT, u === "/" ? "index.html" : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => s.listen(0, "127.0.0.1", () => ok(s)));
}

// Что сделать на странице перед снимком; bottom — прокрутить в самый низ.
const SHOTS = {
  map:    { run: `switchView("adventure")` },
  mapend: { run: `switchView("adventure")`, bottom: true },
  seal:   { run: `switchView("seal")` },
  town:   { run: `switchView("town")` },
  toast:  { run: `switchView("adventure"); $("toastStack").innerHTML = ""; toast("Новое достижение: Герой животных 🏆")`, keepToast: true, only: "360x640" },
  sab:    { run: `switchView("adventure")`, sab: 34, only: "390x844" },
  menu:   { run: `switchView("adventure"); $("tabs").classList.add("open")`, only: "360x640" },
  albumend: { run: `switchView("album")`, bottom: true, only: "360x640" },
  rewardsend: { run: `switchView("rewards")`, bottom: true, only: "360x640" },
  window: { run: `switchView("adventure"); openSchool()`, only: "360x640" },
  mission: { run: `switchView("adventure"); startMission(false)`, only: "360x640" },
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve(), base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const report = [];
  for (const size of ["360x640", "390x844"]) for (const v of ["before", "A", "B"]) for (const [name, s] of Object.entries(SHOTS)) {
    if (s.only && s.only !== size) continue;
    const [width, height] = size.split("x").map(Number);
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: "block", reducedMotion: "reduce" });
    await ctx.addInitScript(p => {
      let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      localStorage.setItem("sausage-profiles-v1", JSON.stringify([p]));
      localStorage.setItem("sausage-active-profile", p.id);
      localStorage.setItem("sausage-app-lang", p.lang);
    }, profile);
    const page = await ctx.newPage();
    page.on("pageerror", e => report.push(`${v} ${name} ${size}: ${e.message}`));
    await page.goto(base);
    await page.waitForFunction(() => typeof bootIntoProfileOrGame === "function" && document.readyState === "complete");
    await page.waitForTimeout(400);
    await page.evaluate(`$("titleScreen").hidden = true; initProfiles(); bootIntoProfileOrGame();`);
    await page.waitForTimeout(300);
    await page.evaluate(`for (const id of ["welcomeBackOverlay","onboardingModal","briefingModal"]) $(id).hidden = true; try { endTour(); } catch (e) {}`);
    if (v !== "before") {
      await page.addStyleTag({ content: `:root { --sab: ${s.sab || 0}px; }\n${COMMON}\n${VARIANT[v]}` });
      await page.evaluate(([nav, game, b]) => {
        const el = document.createElement("nav"); el.className = "bnav"; el.innerHTML = nav; $("app").appendChild(el);
        const mark = () => el.querySelectorAll("button").forEach(x => x.classList.toggle("on", x.dataset.go === document.querySelector(".view.active").id));
        const real = switchView; window.switchView = id => { real(id); mark(); };
        el.onclick = e => { const x = e.target.closest("button"); if (x) { switchView(x.dataset.go); scrollTo(0, 0); } };
        if (b) $("miniGameBtn").innerHTML = game + "<span>Игра</span>";
        mark();
      }, [NAV, svg(GAME), v === "B"]);
    }
    await page.evaluate(s.run);
    await page.waitForTimeout(800);
    await page.evaluate(([bottom, keep]) => {
      if (!keep) document.querySelectorAll("#toastStack > *").forEach(t => t.remove());
      scrollTo(0, bottom ? document.documentElement.scrollHeight : 0); document.activeElement?.blur();
    }, [!!s.bottom, !!s.keepToast]);
    await page.waitForTimeout(600);
    const info = await page.evaluate(() => {
      const box = s => { const e = document.querySelector(s), r = e?.getBoundingClientRect(); return r && r.height && getComputedStyle(e).display !== "none" ? r : null; };
      const out = {}, bad = [];
      const nav = box(".bnav"), bar = box("#adventure.active .quest-actions"), toastR = box("#toastStack > *"), top = [bar, nav].filter(Boolean).map(r => r.top);
      if (top.length) out.bottomPanels = Math.round(innerHeight - Math.min(...top));
      if (document.documentElement.scrollWidth > innerWidth) bad.push("horizontal scroll");
      for (const b of document.querySelectorAll(".bnav button, .quest-actions button")) {
        const r = b.getBoundingClientRect(); if (!r.height) continue;
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (!$("schoolModal").hidden) { if (b.contains(hit)) bad.push("button above the window"); continue; }
        if (r.height < 48 || r.width < 48) bad.push(`${b.textContent.trim()} ${r.width}x${r.height}`);
        if (!b.contains(hit)) bad.push(`${b.textContent.trim()} covered`);
        for (const t of b.querySelectorAll("span")) if (t.scrollWidth > b.clientWidth) bad.push(`label ${t.textContent} cut`);
      }
      if (toastR && top.length && toastR.bottom > Math.min(...top)) bad.push("toast over panels");
      if (nav && (document.body.classList.contains("in-mission") || document.body.classList.contains("in-mini"))) bad.push("nav in mission");
      const scene = box("#town.active .town-scene");
      if (scene) { out.town = [Math.round(scene.top), Math.round(scene.bottom), Math.round(scene.width)]; if (nav && scene.bottom > nav.top + 1) bad.push("town under nav"); }
      const friend = box("#town.active .town-friend"); if (friend) out.friend = [Math.round(friend.width), Math.round(friend.height)];
      const h = box(".brand h1"), menu = box("#menuBtn"), range = document.createRange(); range.selectNodeContents(document.querySelector(".brand h1"));
      if (nav && h && menu && range.getBoundingClientRect().right > menu.left) bad.push("title under menu button");
      const back = box("#mapBackBtn");
      if (back) out.mapBack = [Math.round(back.top), Math.round(back.bottom)];
      return { ...out, bad };
    });
    report.push(`${v} ${name} ${size}: ${JSON.stringify(info)}`);
    await page.screenshot({ path: path.join(OUT, `${name}-${v}-${size}.png`) });
    await ctx.close();
  }

  // Общий лист: было → вариант А → вариант Б.
  const img = f => `data:image/png;base64,${fs.readFileSync(path.join(OUT, f)).toString("base64")}`;
  const ROWS = [["map", "Карта (первый экран)"], ["mapend", "Карта, прокручена до конца"], ["seal", "Мой Тюлень"], ["town", "Город"]];
  const head = `<div class="h">БЫЛО<small>разделы спрятаны за ☰</small></div><div class="h">ВАРИАНТ А<small>два этажа: кнопки как были, ряд под ними</small></div><div class="h">ВАРИАНТ Б ★<small>одна панель, «Игра» — квадратная кнопка</small></div>`;
  const page = await browser.newPage({ viewport: { width: 1290, height: 900 } });
  await page.setContent(`<style>body{margin:0;padding:24px;background:#17324f;color:#fff;font-family:"Trebuchet MS",Arial,sans-serif}
    .g{display:grid;grid-template-columns:repeat(3,390px);gap:18px 36px} .h{font-size:34px;font-weight:900;text-align:center} .h small{display:block;font-size:17px;font-weight:400}
    h2{grid-column:1/-1;font-size:30px;margin:26px 0 0;border-top:3px solid #ffd35a;padding-top:14px} img{width:100%;display:block;border-radius:14px}</style><div class="g">
    ${["360x640", "390x844"].map(size => ROWS.map(([n, title]) => `<h2>${title} · телефон ${size.replace("x", "×")}</h2>${head}${["before", "A", "B"].map(v => `<img src="${img(`${n}-${v}-${size}.png`)}">`).join("")}`).join("")).join("")}</div>`);
  await page.screenshot({ path: path.join(__dirname, "sheet.png"), fullPage: true });
  await browser.close(); server.close();
  console.log(report.join("\n"));
})();
