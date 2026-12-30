// Fish Bay prototype — carrying and borrowing done by hand. 10 fish = 1 crate.
//
// OFF by default. `?proto=bay` turns it on (remembered on the device) and opens
// mission 1 right after the player is chosen; `?proto=off` turns it off.
//
// Three parts:
//   1. logic  — numbers, packing, opening. No DOM; tests/fishbay.test.js runs it.
//   2. trips  — how a prototype mission relates to the normal progress.
//   3. scene  — drawing, dragging, the number plate.
//
// The game (js/main.js, js/mission.js) talks to it only through window.FishBay: onLaunch(), prepareTrip(),
// show(), afterWin(). Scoring, rewards, saving and leaving stay in the game's files.

(function () {
  "use strict";

  const WORLD = 1;
  const NEEDED = 4;
  const CRATE = 10;
  const SWITCH_KEY = "sausage-proto";

  // ═══ 1. Logic ══════════════════════════════════════════════════════════════

  const pick = (min, max, rnd) => min + Math.floor(rnd() * (max - min + 1));

  // step 0 never crosses a ten; steps 1–3 always do, with bigger numbers later.
  function makeTask(mission, step, rnd = Math.random) {
    const crossing = step > 0;
    if (mission === 0) {
      const most = step === 0 ? 5 : step === 1 ? 5 : 8;   // crates before packing
      const ta = pick(1, Math.min(5, most - 1), rnd);
      const tb = pick(1, Math.min(5, most - ta), rnd);
      let oa, ob;
      if (crossing) { oa = pick(3, 9, rnd); ob = pick(11 - oa, 9, rnd); }
      else          { oa = pick(2, 5, rnd); ob = pick(1, 8 - oa, rnd); }
      return { op: "+", a: ta * 10 + oa, b: tb * 10 + ob, answer: (ta + tb) * 10 + oa + ob, crossing };
    }
    const tb = pick(1, step < 2 ? 2 : 3, rnd);
    const left = pick(1, step < 2 ? 2 : 3, rnd);          // crates that stay
    const ta = tb + left + (crossing ? 1 : 0);
    let oa, ob;
    if (crossing) { ob = pick(3, 9, rnd); oa = pick(1, ob - 1, rnd); }
    else          { oa = pick(4, 8, rnd); ob = pick(1, oa - 1, rnd); }
    const a = ta * 10 + oa, b = tb * 10 + ob;
    return { op: "-", a, b, answer: a - b, crossing };
  }

  // The same sum never comes twice in one mission; 47 + 36 and 36 + 47 are one.
  const sumKey = k => k.op === "+" ? `+${Math.min(k.a, k.b)},${Math.max(k.a, k.b)}` : `-${k.a},${k.b}`;
  function newTask(mission, step, shown, rnd) {
    let task = makeTask(mission, step, rnd);
    for (let i = 0; i < 60 && shown.includes(sumKey(task)); i++) task = makeTask(mission, step, rnd);
    return task;
  }

  function startWork(task) {
    const ta = Math.floor(task.a / 10), oa = task.a % 10;
    const tb = Math.floor(task.b / 10), ob = task.b % 10;
    return task.op === "+"
      ? { op: "+", stage: "sweep", crates: ta + tb, piles: [oa, ob], box: 0 }
      : { op: "-", stage: "give", crates: ta, loose: oa, needCrates: tb, needFish: ob, opened: false };
  }

  // Fish of one boat go into the open crate. Only ten fit; the rest jump out.
  function sweep(w, pile) {
    if (w.op !== "+" || w.stage !== "sweep" || !w.piles[pile]) return null;
    const moved = Math.min(w.piles[pile], CRATE - w.box);
    w.piles[pile] -= moved;
    w.box += moved;
    if (w.box === CRATE) w.stage = "lid";
    else if (!w.piles[0] && !w.piles[1]) w.stage = "answer";
    return { moved, bounced: w.piles[pile] };
  }
  function closeLid(w) {
    if (w.stage !== "lid") return false;
    w.stage = "stow";
    return true;
  }
  function stowCrate(w) {
    if (w.stage !== "stow") return false;
    w.box = 0;
    w.crates++;
    w.stage = "answer";
    return true;
  }

  const mustOpen = w => w.op === "-" && w.stage === "give" && w.loose < w.needFish;
  function openCrate(w) {
    if (!mustOpen(w) || w.crates <= w.needCrates) return false;
    w.crates--;
    w.loose += CRATE;
    w.opened = true;
    return true;
  }
  function settleOrder(w) { if (!w.needFish && !w.needCrates) w.stage = "answer"; }
  function giveFish(w) {
    if (w.op !== "-" || w.stage !== "give" || !w.loose || !w.needFish) return null;
    const moved = Math.min(w.loose, w.needFish);
    w.loose -= moved;
    w.needFish -= moved;
    const bounced = w.loose;
    settleOrder(w);
    return { moved, bounced };
  }
  function giveCrates(w) {
    if (w.op !== "-" || w.stage !== "give" || !w.needCrates) return null;
    const moved = w.needCrates;
    w.crates -= moved;
    w.needCrates = 0;
    settleOrder(w);
    return { moved };
  }

  // What the child has in front of them right now, in fish.
  const onDeck = w => w.crates * CRATE + (w.op === "+" ? w.box + w.piles[0] + w.piles[1] : w.loose);

  function checkDigits(task, tens, ones) {
    const tensWrong = tens !== Math.floor(task.answer / 10);
    const onesWrong = ones !== task.answer % 10;
    return { ok: !tensWrong && !onesWrong, tensWrong, onesWrong };
  }

  const topicFor = task => task.crossing ? "carryBorrow" : task.op === "+" ? "add100" : "sub100";

  // ═══ 2. Trips ══════════════════════════════════════════════════════════════

  const asked = (/[?&]proto=([a-z]+)/i.exec((window.location && window.location.search) || "") || [])[1];
  let on = false;
  try {
    if (asked === "bay") localStorage.setItem(SWITCH_KEY, "bay");
    if (asked === "off") localStorage.removeItem(SWITCH_KEY);
    on = localStorage.getItem(SWITCH_KEY) === "bay";
  } catch { on = asked === "bay"; }

  // A mission counts only where the child has really got to: the island is
  // open and this is its next mission. Anything else is practice.
  const counts = mission => state.unlockedWorld >= WORLD && completedMissions(WORLD) === mission;

  function start(mission) {
    const before = state.activeTrip;
    // An ordinary mission left half-way is kept and offered again afterwards.
    const held = before ? (before.proto ? before.held : before) : null;
    _missionNews = [];
    startMission(false, {
      world: WORLD, mission, solved: 0, needed: NEEDED, correct: 0, daily: false,
      mistakes: 0, stormIntensity: 100, combo: 0,
      proto: true, practice: !counts(mission), held: held || null
    });
  }

  // Called by launchGame(). True = the prototype has taken over the start.
  function onLaunch() {
    const cur = state.activeTrip;
    if (cur && cur.proto && !on) {
      // Switched off half-way: an ordinary mission goes on as an ordinary one,
      // a practice one simply never happened.
      const { proto, practice, held, ...plain } = cur;
      state.activeTrip = held || (practice ? null : { ...plain, needed: 5 });
      return false;
    }
    if (!on) return false;
    if (cur && cur.proto) { startMission(false, cur); return true; }
    if (asked === "bay") { start(0); return true; }
    return false;
  }

  // Called by startMission() for a mission started from the map.
  function prepareTrip(trip) {
    if (!on || trip.daily || trip.world !== WORLD || trip.mission > 1) return;
    trip.proto = true;
    trip.needed = NEEDED;
  }

  // Called by makeProblem(). True = the prototype shows this problem itself.
  function show() {
    if (!trip.proto) { hide(); return false; }
    if (!Array.isArray(trip.shown)) trip.shown = [];
    const task = newTask(trip.mission, trip.solved, trip.shown);
    trip.shown.push(sumKey(task));
    if (state.activeTrip?.proto) { state.activeTrip.shown = trip.shown; save(); }   // also after a restart
    currentProblem = {
      topic: topicFor(task), answer: task.answer, started: Date.now(),
      text: `${task.a} ${task.op === "+" ? "+" : "−"} ${task.b} = ?`, hint: ""
    };
    api.draw(task);
    return true;
  }

  // Called by completeMission() once the reward window is up.
  function afterWin() {
    const next = $("rewardNext");
    const last = trip.mission === 1;
    next.hidden = false;
    next.innerHTML = `<p>${t(last ? "bayEnd" : "bayNoriWaits")}</p><button class="primary" id="bayGoBtn">${t(last ? "bayAgain" : "bayHelpNori")}</button>`;
    const go = next.querySelector("#bayGoBtn");
    if (go) go.addEventListener("click", () => { $("rewardModal").hidden = true; start(last ? 0 : 1); });
    const label = () => { $("rewardClose").textContent = t("bayToMap"); };
    $("rewardClose").className = "secondary";
    label();
    setTimeout(label, 0);   // launchGame() relabels static buttons after a resume
  }

  // ═══ 3. Scene ══════════════════════════════════════════════════════════════

  const INK = "#1d3a4a";
  const FISH_COLORS = [["#ff9f4a", "#e8852e"], ["#5cc0ee", "#2f93c4"]];

  const fishArt = c => `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-7 0 -15 -6 -13 0 -15 6Z" fill="${FISH_COLORS[c][0]}"/>
      <ellipse cx="2" cy="0" rx="11.5" ry="7.2" fill="${FISH_COLORS[c][0]}"/>
      <path d="M-3 -3q4-2.5 8-1" fill="none" stroke="${FISH_COLORS[c][1]}"/></g>
      <circle cx="8.6" cy="-2" r="1.7" fill="${INK}"/>`;

  const crateArt = `<g stroke="#5d3717" stroke-width="2" stroke-linejoin="round">
      <rect x="-22" y="-16" width="44" height="33" rx="3" fill="#b8743a"/>
      <path d="M-22 -5h44M-22 6h44" stroke-width="1.4"/>
      <rect x="-24" y="-19" width="48" height="8" rx="2.5" fill="#d08d4e"/></g>
      <rect x="-12" y="-7" width="24" height="17" rx="4" fill="#fff6e0" stroke="#5d3717" stroke-width="1.4"/>
      <text y="6.5" text-anchor="middle" font-size="14" font-weight="900" fill="#5d3717">10</text>`;

  const openCrateArt = `<g stroke="#5d3717" stroke-width="2" stroke-linejoin="round">
      <rect x="-26" y="-30" width="48" height="8" rx="2.5" fill="#d08d4e" transform="rotate(-24 -26 -26)"/>
      <path d="M-22 -14 -16 -21H16L22 -14Z" fill="#5d3717"/><rect x="-22" y="-14" width="44" height="31" rx="3" fill="#b8743a"/><path d="M-22 -4h44M-22 6h44" stroke-width="1.4"/></g>`;

  const boatArt = (n, c) => `<g class="bay-bob">
      <path d="M0 -26V-78" stroke="#6e4423" stroke-width="4" stroke-linecap="round"/>
      <path d="M-29 -77Q0 -84 29 -77L27 -38Q0 -45 -27 -38Z" fill="#fff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <text y="-51" text-anchor="middle" font-size="26" font-weight="900" fill="${c ? "#1a5c88" : "#a5430f"}">${n}</text>
      <path d="M-52 -26Q-46 2 -22 3H22Q46 2 52 -26Z" fill="#fef4e3" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-52 -26H52L49 -16H-49Z" fill="${FISH_COLORS[c][0]}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g>`;

  const handArt = `<g class="bay-hand-in"><path d="M-5 0Q-5 -5 0 -5T5 0V13Q6 10 10 11 13 12 13 15 17 13 20 17 25 17 25 23V31Q25 43 13 43H7Q0 43 -4 36L-12 24Q-14 19 -9 18 -7 18 -5 21Z"
      fill="#fff" stroke="#17446a" stroke-width="2.6" stroke-linejoin="round"/></g>`;

  let root = null;      // the prototype's own screen inside #challenge
  let V = null;         // everything about the problem on screen
  let timers = [];
  let seen = {};        // actions already shown by the hand this mission
  let byKeys = false;   // last input came from the keyboard

  const later = (fn, ms) => { const v = V; timers.push(setTimeout(() => { if (v === V) fn(); }, ms)); };
  const keys = () => byKeys || hasKeyboardPointer();   // same rule as the ordinary missions
  const calm = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const q = sel => root.querySelector(sel);
  function add(parent, html) { parent.insertAdjacentHTML("beforeend", html); return parent.lastElementChild; }

  function stopTimers() {
    timers.forEach(clearTimeout); timers = [];
    if (V) clearTimeout(V.hintTimer);
  }
  // Also called by js/mission.js when a mission is left or won.
  function hide() {
    stopTimers();
    V = null;
    $("challenge").classList.remove("bay-on");
  }

  function build() {
    root = document.createElement("div");
    root.id = "bay";
    root.className = "bay";
    root.innerHTML = `
      <div class="bay-top">
        <div class="bay-back"></div>
        <div class="bay-sign"><div class="bay-eq" role="img"></div><div class="bay-dots" aria-hidden="true"></div></div>
      </div>
      <div class="bay-scene"><svg class="bay-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"></svg></div>
      <div class="bay-panel">
        <div class="bay-talk"><svg class="bay-hero" viewBox="20 10 220 200" aria-hidden="true"><use href="#sausage-body"/><g class="bay-hero-look"></g></svg><p class="bay-say"></p></div>
        <div class="bay-plate">
          <p class="bay-line"></p>
          <div class="bay-entry">
            <button type="button" class="bay-slot" data-slot="0"><svg viewBox="-26 -21 52 40" aria-hidden="true">${crateArt}</svg><b></b></button>
            <button type="button" class="bay-slot" data-slot="1"><svg viewBox="-18 -10 34 20" aria-hidden="true">${fishArt(0)}</svg><b></b></button>
            <button type="button" class="bay-ok"></button>
          </div>
          <div class="bay-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button type="button" class="bay-key" data-n="${n}">${n}</button>`).join("")}</div>
          <button type="button" class="bay-next"></button>
        </div>
        <p class="bay-live" aria-live="polite"></p>
      </div>`;
    $("challenge").appendChild(root);

    // Digits react on touch-down: with two thumbs the second finger never gets a
    // click. The click that follows is skipped; a keyboard one has no touch.
    root.querySelectorAll(".bay-key").forEach(b => {
      let released = 0;   // counted from the release: a finger may rest on the key
      b.addEventListener("pointerdown", e => { if (!e.button) typeDigit(Number(b.dataset.n)); });
      ["pointerup", "pointercancel"].forEach(type => b.addEventListener(type, () => { released = Date.now(); }));
      b.addEventListener("click", () => { if (Date.now() - released > 700) typeDigit(Number(b.dataset.n)); });
    });
    root.querySelectorAll(".bay-slot").forEach(b => b.addEventListener("click", () => { if (V && V.phase === "answer") { V.cur = Number(b.dataset.slot); drawEntry(); } }));
    q(".bay-ok").addEventListener("click", submit);
    q(".bay-next").addEventListener("click", () => { if (V && V.phase === "shown" && Date.now() > V.guard) makeProblem(); });
    const svg = q(".bay-svg");
    svg.addEventListener("pointerdown", onDown);
    svg.addEventListener("pointermove", onMove);
    svg.addEventListener("pointerup", e => onUp(e, false));
    svg.addEventListener("pointercancel", e => onUp(e, true));
    svg.addEventListener("keydown", e => {
      const zone = e.target.getAttribute && e.target.getAttribute("data-zone");
      if (zone && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); byKeys = true; if (!e.repeat) act(zone); }
    });
    root.addEventListener("pointerdown", e => { byKeys = false; skipWin(e); }, true);
    document.addEventListener("keydown", onKey);
    const refit = () => {
      if (!V) return;
      const b = q(".bay-scene").getBoundingClientRect();
      if (!b.height || (Math.abs(b.width - L.vw) < 1 && Math.abs(b.height - L.vh) < 1)) return;
      layout(); drawBack(); arrange(true); drawZones(); hint();
    };
    if (window.ResizeObserver) new ResizeObserver(refit).observe(q(".bay-scene"));
    else window.addEventListener("resize", refit);
  }

  // ── Layout ────────────────────────────────────────────────────────────────
  // Everything is placed in units where the scene is at least 360 x 340.
  let L = null;
  function layout() {
    const box = q(".bay-scene").getBoundingClientRect();
    const w = box.width || 360, h = box.height || 340;
    const s = Math.min(w / 360, h / 340);
    const W = w / s, H = h / s;
    const cw = Math.min(W - 12, 430);
    const adding = V.work.op === "+";
    const sea = adding ? Math.max(100, Math.min(H - 244, H * .46)) : Math.max(142, Math.min(H - 200, H * .52));
    L = { vw: w, vh: h, s, W, H, cw, x0: (W - cw) / 2, sea, deck: H - sea, right: (W + cw) / 2 };
    q(".bay-svg").setAttribute("viewBox", `0 0 ${W.toFixed(1)} ${H.toFixed(1)}`);
    if (adding) {
      const rows = sea + Math.max(108, (H - sea) * .45);
      L.pileW = (cw - 122) / 2;
      L.pileY = (rows + H) / 2;
      L.box = { x: L.right - 58, y: L.pileY, w: 112, h: 92 };
      L.crateY = sea + Math.max(28, (rows - sea - 74) / 2 + 18);
    } else {
      const loose = V.task.a % 10 + (V.task.crossing ? CRATE : 0);
      const rows = Math.max(Math.ceil(Math.floor(V.task.a / 10) / 3) * 40, Math.ceil(loose / 5) * 30);
      L.deckY = sea + Math.max(30, (H - sea - rows) / 2 + 18);
    }
  }

  // Where the i-th thing of a group lies.
  function slot(place, i) {
    const { x0, right, sea } = L;
    switch (place) {
      case "stack0": return { x: x0 + 28 + (i % 3) * 51, y: L.crateY + Math.floor(i / 3) * 40 };
      case "stack1": return { x: right - 28 - (2 - i % 3) * 51, y: L.crateY + Math.floor(i / 3) * 40 };
      case "pile0":
      case "pile1": {
        const p = place === "pile1" ? 1 : 0;
        return { x: x0 + p * L.pileW + 20 + (i % 3) * 34, y: L.pileY - 28 + Math.floor(i / 3) * 28, r: [-8, 6, -4, 9, -6, 4, 7, -9, 3][i] };
      }
      case "box":   return { x: L.box.x - 42 + (i % 5) * 21, y: L.box.y - 17 + Math.floor(i / 5) * 40, r: -90 };
      case "over":  return { x: L.box.x - 34 + (i % 4) * 23, y: L.box.y - 66 - Math.floor(i / 4) * 15, r: -30 };
      case "big":   return { x: L.box.x, y: L.box.y, s: 2.3 };
      case "stack": return { x: x0 + 28 + (i % 3) * 51, y: L.deckY + Math.floor(i / 3) * 40 };
      case "loose": return { x: right - 18 - (4 - i % 5) * 34, y: L.deckY - 4 + Math.floor(i / 5) * 30, r: [-5, 4, -3, 6, -4][i % 5] };
      case "spill": return { x: x0 + 82, y: L.deckY + 50, s: 1.5 };
      case "asked": return { x: x0 + 138 + (i % 4) * 28, y: sea - 86 + Math.floor(i / 4) * 10, r: -20 };
      case "order": return { x: x0 + 40 + (i % 2) * 47, y: sea - 61 + Math.floor(i / 2) * 37, s: .88 };
      case "tray":  return { x: x0 + 134 + (i % 5) * 28, y: sea - 58 + Math.floor(i / 5) * 25, s: .92 };
    }
    return { x: 0, y: 0 };
  }

  function drawBack() {
    const { W, H, sea, x0, right } = L;
    const hor = sea * (V.work.op === "+" ? .42 : .24);
    const lk = Math.min(.42, hor / 125);
    const wave = (y, c, o) => {
      let d = `M-20 ${y}`;
      for (let x = -20; x < W + 20; x += 44) d += `q11 -6 22 0t22 0`;
      return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="${o}"/>`;
    };
    let planks = "";
    for (let y = sea + 34; y < H; y += 34) planks += `M0 ${y}H${W}`;
    let joints = "";
    for (let y = sea, k = 0; y < H; y += 34, k++) for (let x = (k % 2 ? 60 : 150); x < W; x += 180) joints += `M${x} ${y}v34`;
    let html = `
      <rect width="${W}" height="${hor + 2}" fill="#eafdff"/><rect y="${hor * .62}" width="${W}" height="${hor * .4}" fill="#d8fff1"/>
      <g fill="#fff" stroke="#cdeef5" stroke-width="1.6"><g class="bay-cloud"><ellipse cx="${W * .3}" cy="${hor * .42}" rx="24" ry="9"/><circle cx="${W * .3 - 8}" cy="${hor * .32}" r="9"/><circle cx="${W * .3 + 7}" cy="${hor * .3}" r="10"/></g>
      <g class="bay-cloud b"><ellipse cx="${W * .72}" cy="${hor * .3}" rx="18" ry="7"/><circle cx="${W * .72}" cy="${hor * .2}" r="8"/></g></g>
      <g fill="#eef8fb" stroke="#cfe6ee" stroke-width="1.6" stroke-linejoin="round"><path d="M${W * .46} ${hor + 1}l9 -22 9 8 8 -5 10 19Z"/><path d="M${W * .9} ${hor + 1}l8 -15 12 15Z"/></g>
      <g transform="translate(${Math.max(2, x0 - 10)} ${hor + 3 - 106 * lk}) scale(${lk})" stroke="${INK}" stroke-width="4" stroke-linejoin="round">
        <path d="M0 106 10 74 34 66 58 74 72 106Z" fill="#9fb3bb" stroke="#748a92"/><rect x="20" y="20" width="30" height="62" rx="3" fill="#fff"/>
        <path d="M20 36h30v13H20zM20 62h30v12H20z" fill="#ff6f61" stroke="none"/><rect x="17" y="8" width="36" height="14" fill="${INK}"/><path d="M17 8 35 -12 53 8Z" fill="#ff6f61"/><circle class="bay-beacon" cx="35" cy="15" r="5" fill="#ffd45a" stroke="none"/></g>
      <rect y="${hor}" width="${W}" height="${sea - hor + 4}" fill="#46d6e8"/><rect y="${hor + (sea - hor) * .55}" width="${W}" height="${(sea - hor) * .5}" fill="#24bdd2"/>
      ${wave(hor + (sea - hor) * .3, "#fff", .5)}${wave(hor + (sea - hor) * .74, "#fff", .35)}`;
    const deck = `
      <rect y="${sea}" width="${W}" height="${H - sea}" fill="#f3d9ae"/><path d="${planks}${joints}" stroke="#d8b27c" stroke-width="1.6" fill="none"/>
      <rect y="${sea - 4}" width="${W}" height="10" fill="#c98c52" stroke="#8a5a30" stroke-width="2"/>`;
    V.els.sky.innerHTML = html;
    V.els.deck.innerHTML = deck;

    if (V.work.op === "+") {
      const k = Math.min(1.5, sea / 104);
      V.els.boats.innerHTML = [0, 1].map(i =>
        `<g transform="translate(${i ? right - L.cw * .24 : x0 + L.cw * .3} ${sea - 2}) scale(${k})"><g class="bay-boat">${boatArt(i ? V.task.b : V.task.a, i)}</g></g>`).join("");
      const b = L.box;
      let frame = "";
      for (let i = 0; i < CRATE; i++) { const p = slot("box", i); frame += `<rect x="${p.x - 9.5}" y="${p.y - 18.5}" width="19" height="37" rx="7"/>`; }
      V.els.under.innerHTML = `<g class="bay-box"><rect x="${b.x - b.w / 2}" y="${b.y - b.h / 2}" width="${b.w}" height="${b.h}" rx="7" fill="#b8743a" stroke="#5d3717" stroke-width="3"/>
        <g fill="#7d4a20" stroke="#5d3717" stroke-width="1.2">${frame}</g></g>`;
    } else {
      const lx = x0 + 4, rx = right - 2, top = sea - 88;
      let marks = "";
      for (let i = 0; i < V.order.crates; i++) { const p = slot("order", i); marks += `<rect x="${p.x - 20}" y="${p.y - 16}" width="40" height="30" rx="4"/>`; }
      for (let i = 0; i < V.order.fish; i++) { const p = slot("tray", i); marks += `<path d="M${p.x - 6} ${p.y}l-7 -5v10ZM${p.x - 7} ${p.y}a9 6 0 1 0 18 0a9 6 0 1 0 -18 0Z"/>`; }
      V.els.raft.innerHTML = `<g transform="translate(${right - 98} ${top - 66}) scale(.84)"><g class="bay-nori">${ANIMAL_SVGS[0]}</g></g>
        <g class="bay-hull"><path d="M${lx} ${top}H${rx}Q${rx - 4} ${sea + 2} ${rx - 40} ${sea + 2}H${lx + 40}Q${lx + 4} ${sea + 2} ${lx} ${top}Z" fill="#fef4e3" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M${lx} ${top}H${rx}L${rx - 1} ${top + 8}H${lx + 1}Z" fill="#ff8a73" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/></g>
        <g class="bay-marks" fill="#fff" stroke="#4c6072" stroke-width="1.8" stroke-dasharray="4 3">${marks}</g>
        <text x="${right - 38}" y="${sea - 32}" text-anchor="middle" font-size="30" font-weight="900" fill="#8c2f55">${V.task.b}</text>`;
    }
  }

  // ── Things on the deck ────────────────────────────────────────────────────
  function addFish(place, color) {
    const el = add(V.els.fish, `<g class="bay-item"><g class="bay-in">${fishArt(color)}</g></g>`);
    const f = { el, place, kind: "fish" };
    V.fish.push(f);
    return f;
  }
  function addCrate(place) {
    const el = add(V.els.crates, `<g class="bay-item"><g class="bay-in">${crateArt}</g></g>`);
    const c = { el, place, kind: "crate" };
    V.crates.push(c);
    return c;
  }
  const inPlace = (list, ...places) => list.filter(o => places.includes(o.place));

  function put(o, p, instant) {
    o.el.classList.toggle("bay-now", !!instant);
    o.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.r || 0}deg) scale(${p.s || 1})`;
    o.pos = p;
  }
  function arrange(instant) {
    const count = {};
    [...V.crates, ...V.fish].forEach(o => {
      const i = count[o.place] = (count[o.place] ?? -1) + 1;
      if (!(V.drag && V.drag.items.includes(o))) put(o, slot(o.place, i), instant);
    });
  }
  function hop(o, height = 26) {
    const el = o.el && o.el.firstElementChild;
    if (!el || !el.animate || calm()) return;
    el.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-height}px)` }, { transform: "translateY(0)" }], { duration: 320, easing: "ease-out" });
  }
  function shake(list) {
    if (calm()) return;
    list.forEach(o => o.el.firstElementChild.animate && o.el.firstElementChild.animate(
      [0, -4, 4, -3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 280 }));
  }

  // ── One problem ───────────────────────────────────────────────────────────
  function draw(task) {
    if (!root) build();
    stopTimers();
    $("challenge").classList.add("bay-on");
    root.setAttribute("aria-label", t("bayName"));
    const back = $("backToMapBtn");
    if (back) q(".bay-back").replaceChildren(back);
    if (trip.solved === 0 && !(V && V.task.op === task.op)) seen = {};

    const work = startWork(task);
    V = { task, work, fish: [], crates: [], drag: null, entry: ["", ""], cur: 0, phase: "work",
          order: { crates: work.needCrates || 0, fish: work.needFish || 0 }, guard: Date.now() + 250, els: {} };
    const svg = q(".bay-svg");
    svg.innerHTML = `<g data-l="sky"/><g data-l="boats"/><g data-l="raft"/><g data-l="deck"/><g data-l="under"/><g data-l="crates"/><g data-l="fish"/><g data-l="lid"/><g data-l="zones"/><g data-l="hand" aria-hidden="true"/>`;
    svg.querySelectorAll("[data-l]").forEach(g => { V.els[g.dataset.l] = g; });
    q(".bay-hero-look").innerHTML = ($("missionSealOverlays") || {}).innerHTML || "";
    // The sign and the panel first: their height decides what the scene gets.
    root.classList.remove("bay-won", "bay-lost", "bay-tilt");
    drawSign();
    drawPanel();
    layout();
    drawBack();

    if (task.op === "+") {
      for (let i = 0; i < Math.floor(task.a / 10); i++) addCrate("stack0");
      for (let i = 0; i < Math.floor(task.b / 10); i++) addCrate("stack1");
      for (let i = 0; i < task.a % 10; i++) addFish("pile0", 0);
      for (let i = 0; i < task.b % 10; i++) addFish("pile1", 1);
    } else {
      for (let i = 0; i < work.crates; i++) addCrate("stack");
      for (let i = 0; i < work.loose; i++) addFish("loose", 0);
    }
    arrange(true);
    drawZones();
    if (keys()) focusNext();
    hint();
  }

  function drawSign(answerShown) {
    const { a, b, op } = V.task;
    const w = V.work;
    const chip = txt => `<i class="bay-chip">${txt}</i>`;
    const packed = op === "+" && w.stage === "answer" && V.task.crossing;
    const opened = op === "-" && w.opened;
    const num = (n, cls, up1, up2) => `<span class="bay-num ${cls}"><span>${up1 || ""}${Math.floor(n / 10)}</span><span>${up2 || ""}${n % 10}</span></span>`;
    q(".bay-eq").innerHTML = `${num(a, "a", packed ? chip("+1") : opened ? chip("−1") : "", opened ? chip("+10") : "")}
      <span>${op === "+" ? "+" : "−"}</span>${num(b, op === "+" ? "b" : "n")}<span>=</span><b class="${answerShown ? "is-in" : ""}">${answerShown ? V.task.answer : "?"}</b>`;
    q(".bay-eq").setAttribute("aria-label", `${a} ${op === "+" ? "+" : "−"} ${b} = ${answerShown ? V.task.answer : "?"}`);
    q(".bay-dots").innerHTML = Array.from({ length: trip.needed }, (_, i) =>
      `<i class="${i < trip.solved ? "is-done" : i === trip.solved ? "is-now" : ""}"></i>`).join("");
  }

  const asksLine = n => t("bayAsks").replace("{n}", currentLang === "ru" ? ruN(n, "fishAcc") : `${n} fish`);
  function sayNow() {
    const w = V.work;
    if (w.op === "+") return t({ sweep: "baySweep", lid: "bayLid", stow: "bayStow" }[w.stage]);
    if (mustOpen(w)) return V.told ? t("bayOpen") : asksLine(V.task.b);
    if (w.needFish) return w.opened ? t("bayEnough") : asksLine(V.task.b);
    return t("bayCratesToo");
  }

  function drawPanel() {
    const answering = V.phase !== "work";
    root.classList.toggle("bay-answering", answering);
    root.classList.toggle("bay-shown", V.phase === "shown");
    if (!answering) q(".bay-say").textContent = sayNow();
    if (answering && V.phase === "answer" && !V.line) V.line = t(V.work.op === "+" ? "bayAll" : "bayLeft");
    q(".bay-line").textContent = answering ? V.line : "";
    const live = answering ? V.line : sayNow();
    if (q(".bay-live").textContent !== live) q(".bay-live").textContent = live;
    q(".bay-ok").textContent = t("bayReady");
    q(".bay-next").textContent = t("bayNext");
    drawEntry();
  }

  function drawEntry() {
    const open = V.phase === "answer";
    root.querySelectorAll(".bay-slot").forEach((b, i) => {
      b.querySelector("b").textContent = V.entry[i];
      b.classList.toggle("is-cur", open && V.cur === i);
      b.classList.toggle("is-bad", !!(V.bad && V.bad[i]));
      b.disabled = !open;
      b.setAttribute("aria-label", `${t(i ? "bayOnes" : "bayTens")}: ${V.entry[i] === "" ? "?" : V.entry[i]}`);
    });
    root.querySelectorAll(".bay-key").forEach(b => { b.disabled = !open; });
    q(".bay-ok").disabled = !open || V.entry.includes("");
  }

  // ── Zones: what can be done right now ─────────────────────────────────────
  function rectOf(list, pad = 10) {
    const xs = list.map(o => o.pos.x), ys = list.map(o => o.pos.y);
    const kx = list[0].kind === "crate" ? 24 * (list[0].pos.s || 1) : 17, ky = list[0].kind === "crate" ? 20 * (list[0].pos.s || 1) : 12;
    let x = Math.min(...xs) - kx - pad / 2, y = Math.min(...ys) - ky - pad / 2;
    let w = Math.max(...xs) + kx + pad / 2 - x, h = Math.max(...ys) + ky + pad / 2 - y;
    const least = 50 / Math.min(1, L.s);
    if (w < least) { x -= (least - w) / 2; w = least; }
    if (h < least) { y -= (least - h) / 2; h = least; }
    return { x, y, w, h };
  }
  function zones() {
    if (!V || V.phase !== "work") return [];
    const w = V.work, out = [];
    const boxRect = L.box && { x: L.box.x - 58, y: L.box.y - 74, w: 116, h: 122 };
    if (w.op === "+") {
      if (w.stage === "sweep") [0, 1].forEach(p => {
        const list = inPlace(V.fish, `pile${p}`);
        if (w.piles[p] && list.length) out.push({ id: `pile${p}`, ...rectOf(list), label: t("bayPileAria").replace("{n}", w.piles[p]) });
      });
      if (w.stage === "lid")  out.push({ id: "lid", ...boxRect, label: t("bayLidAria") });
      if (w.stage === "stow") out.push({ id: "stow", ...boxRect, label: t("bayStowAria") });
      return out;
    }
    const crates = inPlace(V.crates, "stack"), loose = inPlace(V.fish, "loose");
    if ((mustOpen(w) || w.needCrates) && crates.length) out.push({ id: "crates", ...rectOf(crates), label: t(mustOpen(w) ? "bayOpenAria" : "bayGiveCratesAria") });
    if (w.needFish && loose.length) out.push({ id: "loose", ...rectOf(loose), label: t("bayGiveFishAria") });
    return out;
  }
  function drawZones() {
    const had = V.els.zones.contains(document.activeElement);
    V.els.zones.innerHTML = zones().map(z =>
      `<rect class="bay-zone" data-zone="${z.id}" tabindex="0" role="button" aria-label="${z.label}" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="12"/>`).join("");
    const w = V.work;
    V.els.lid.innerHTML = w.stage === "lid" ? `<g transform="translate(${L.box.x} ${L.box.y - 62})"><g class="bay-lid"><rect x="-62" y="-10" width="124" height="19" rx="5" fill="#d08d4e" stroke="#5d3717" stroke-width="3"/><path d="M-50 0h100" stroke="#5d3717" stroke-width="1.4"/><circle r="5" cy="-13" fill="#ffd45a" stroke="#5d3717" stroke-width="2.4"/></g></g>` : "";
    // The crate to open wobbles until it is opened.
    V.crates.forEach(c => c.el.classList.remove("bay-tease"));
    if (w.op === "-" && mustOpen(w) && V.told) { const s = inPlace(V.crates, "stack"); if (s.length) s[s.length - 1].el.classList.add("bay-tease"); }
    if (had && keys()) focusNext();
  }
  function focusNext() {
    const el = V.phase === "work" ? V.els.zones.firstElementChild : V.phase === "shown" ? q(".bay-next") : q(".bay-key");
    if (el && el.focus) el.focus();
  }

  // ── The hand that shows the move ──────────────────────────────────────────
  function hint() {
    V.els.hand.innerHTML = "";
    clearTimeout(V.hintTimer);
    if (V.phase !== "work") return;
    const list = zones();
    if (!list.length) return;
    const w = V.work;
    // First let the child see that the loose fish run out, then point at a crate.
    const open = mustOpen(w) && (V.told || !list.some(o => o.id === "loose"));
    const z = list.find(o => o.id === (open ? "crates" : "loose")) || list[0];
    const key = open ? "open" : z.id.replace(/\d/, "");
    const mid = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    let to = null;
    if (key === "pile") to = { x: L.box.x, y: L.box.y + 6 };
    if (key === "stow") to = { x: slot("stack1", inPlace(V.crates, "stack1").length).x, y: L.crateY + 20 };
    if (key === "loose") to = { x: L.x0 + 180, y: L.sea - 44 };
    if (key === "crates") to = { x: L.x0 + 66, y: L.sea - 40 };
    if (key === "open") { const s = inPlace(V.crates, "stack"); mid.x = s[s.length - 1].pos.x; mid.y = s[s.length - 1].pos.y; }
    if (key === "lid") mid.y = L.box.y - 56;
    const v = V;
    V.hintTimer = setTimeout(() => {
      if (v !== V || V.drag || V.phase !== "work") return;
      const from = key === "pile" ? { x: z.x + 16, y: mid.y } : mid;
      const end = to || from;
      const el = add(V.els.hand, `<g class="bay-hand ${to ? "is-drag" : "is-tap"}" style="--x1:${from.x}px;--y1:${from.y}px;--x2:${end.x}px;--y2:${end.y}px">${handArt}</g>`);
      if (calm()) el.style.transform = `translate(${mid.x}px, ${mid.y}px)`;
    }, seen[key] ? 5000 : 700);
    V.hintKey = key;
  }

  // ── Doing things ──────────────────────────────────────────────────────────
  // Every action works the same from a drag, a tap or the keyboard.
  function act(zone, picked) {
    if (!V || V.phase !== "work") return;
    const w = V.work;
    let done = false;
    if (zone.startsWith("pile")) {
      for (const p of picked || [Number(zone[4])]) {
        const r = sweep(w, p);
        if (!r) continue;
        done = true;
        move(inPlace(V.fish, `pile${p}`), r.moved, "box", "over", `pile${p}`);
      }
      if (done) playSound("tap");
    } else if (zone === "lid") {
      done = closeLid(w);
      if (done) {
        inPlace(V.fish, "box").forEach(f => { f.el.remove(); V.fish.splice(V.fish.indexOf(f), 1); });
        const c = addCrate("big");
        c.fresh = true;
        put(c, slot("big", 0), true);
        c.el.classList.add("bay-fresh");
        hop(c, 8);
        q(".bay-box").setAttribute("opacity", "0");
        playSound("coin");
      }
    } else if (zone === "stow") {
      done = stowCrate(w);
      if (done) { const c = V.crates.find(o => o.fresh); c.place = "stack1"; playSound("build"); }
    } else if (zone === "open") {
      done = openCrate(w);
      if (done) {
        const c = inPlace(V.crates, "stack").pop();
        V.crates.splice(V.crates.indexOf(c), 1);
        put(c, slot("spill", 0));
        c.el.firstElementChild.innerHTML = openCrateArt;
        c.el.classList.add("bay-gone");
        const at = slot("spill", 0);
        for (let i = 0; i < CRATE; i++) put(addFish("loose", 0), { x: at.x + (i % 5) * 6 - 12, y: at.y - 8, r: i * 36 }, true);
        void V.els.fish.getBoundingClientRect();   // start the spill from the crate
        inPlace(V.fish, "loose").slice(-CRATE).forEach((f, i) => hop(f, 18 + i * 3));
        later(() => c.el.remove(), 900);
        playSound("coin");
      }
    } else if (zone === "loose") {
      const r = giveFish(w);
      done = !!r;
      if (done) { move(inPlace(V.fish, "loose"), r.moved, "tray", "asked", "loose"); playSound("tap"); }
    } else if (zone === "crates") {
      if (mustOpen(w)) return act("open");
      const r = giveCrates(w);
      done = !!r;
      if (done) { inPlace(V.crates, "stack").slice(-r.moved).forEach(c => { c.place = "order"; hop(c); }); playSound("tap"); }
    }
    if (done) { V.moves = (V.moves || 0) + 1; seen[V.hintKey] = true; if (mustOpen(w)) V.told = true; }
    settle();
  }

  // Of a handful, `n` stay; the rest visibly land on top and jump back out.
  function move(list, n, into, over, home) {
    list.forEach((f, i) => { f.place = i < n ? into : over; hop(f, 14); });
    const extra = list.slice(n);
    if (extra.length) later(() => {
      extra.forEach((f, i) => { if (f.place === over) { f.place = home; hop(f, 30 + (i % 3) * 8); } });
      if (V.phase !== "won") arrange();
      drawZones();
    }, 300);
  }

  function settle() {
    if (V.work.stage === "answer" && V.phase === "work") {
      V.phase = "answer";
      V.els.hand.innerHTML = "";
      // Nori's things travel with her boat from now on.
      [...inPlace(V.crates, "order"), ...inPlace(V.fish, "tray")].forEach(o => { o.aboard = true; });
      later(() => [...V.crates, ...V.fish].filter(o => o.aboard).forEach(o => V.els.raft.appendChild(o.el)), 380);
    }
    arrange();
    drawSign();
    drawPanel();
    drawZones();
    if (keys() && V.phase === "answer") focusNext();
    hint();
  }

  // ── Pointer ───────────────────────────────────────────────────────────────
  function at(e) {
    const r = q(".bay-svg").getBoundingClientRect();
    return { x: (e.clientX - r.left) * L.W / r.width, y: (e.clientY - r.top) * L.H / r.height };
  }
  const inside = (p, r, pad = 6) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;

  function onDown(e) {
    if (!V || V.drag || (e.button && e.button !== 0)) return;
    if (V.phase === "shown") { finishCount(); return; }
    if (V.phase !== "work" || Date.now() < V.guard) return;
    const p = at(e);
    const list = zones();
    const z = list.find(o => inside(p, o));
    const sweeping = V.work.stage === "sweep";
    if (!z && !sweeping) {
      const near = [...V.fish, ...V.crates].filter(o => Math.abs(o.pos.x - p.x) < 24 && Math.abs(o.pos.y - p.y) < 20);
      shake(near);
      return;
    }
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    V.drag = { id: e.pointerId, zone: z ? z.id : null, from: p, last: p, moved: false, items: [], piles: [] };
    if (z) take(z.id, p);
    V.els.hand.innerHTML = "";
    clearTimeout(V.hintTimer);
  }
  function take(zone) {
    const d = V.drag;
    let list = [];
    if (zone.startsWith("pile")) {
      const p = Number(zone[4]);
      if (d.piles.includes(p)) return;
      d.piles.push(p);
      list = inPlace(V.fish, zone);
    }
    if (zone === "loose") list = inPlace(V.fish, "loose");
    if (zone === "stow")  list = V.crates.filter(c => c.fresh);
    if (zone === "crates") list = inPlace(V.crates, "stack").slice(-(V.work.needCrates || 1));
    if (!d.zone) d.zone = zone;
    d.items.push(...list);
    list.forEach(o => { o.el.classList.remove("bay-tease"); o.el.parentNode.appendChild(o.el); });
  }
  function follow(p) {
    const d = V.drag;
    d.items.forEach((o, i) => {
      if (o.kind === "crate") return put(o, { x: p.x + (i - (d.items.length - 1) / 2) * 34, y: p.y - 14, s: o.fresh ? 1.5 : 1 });
      const ring = Math.floor(i / 6) + (i ? 1 : 0), ang = i * 2.4;
      put(o, { x: p.x + Math.cos(ang) * ring * 13, y: p.y - 10 + Math.sin(ang) * ring * 10, r: Math.sin(i * 7) * 25 });
      o.el.classList.add("bay-swarm");
    });
  }
  function onMove(e) {
    const d = V && V.drag;
    if (!d || d.id !== e.pointerId) return;
    const p = at(e);
    if (!d.moved && Math.hypot(p.x - d.from.x, p.y - d.from.y) < 9) return;
    d.moved = true;
    if (V.work.stage === "sweep") {
      // A quick swipe reports few points: look at the whole way, not its ends.
      const steps = Math.ceil(Math.hypot(p.x - d.last.x, p.y - d.last.y) / 12) || 1;
      for (let i = 1; i <= steps; i++) {
        const on = { x: d.last.x + (p.x - d.last.x) * i / steps, y: d.last.y + (p.y - d.last.y) * i / steps };
        zones().forEach(z => { if (z.id.startsWith("pile") && inside(on, z, 0)) take(z.id); });
      }
    }
    d.last = p;
    follow(p);
  }
  function onUp(e, cancelled) {
    const d = V && V.drag;
    if (!d || d.id !== e.pointerId) return;
    const p = cancelled ? d.last : at(e);
    if (!cancelled) onMove(e);
    V.drag = null;
    d.items.forEach(o => o.el.classList.remove("bay-swarm"));
    let zone = null;
    if (!cancelled && d.zone) {
      if (!d.moved) zone = d.zone;
      else if (d.zone.startsWith("pile")) zone = p.x > L.box.x - 72 && p.y > L.box.y - 84 ? d.zone : null;
      else if (d.zone === "lid") zone = "lid";
      else if (d.zone === "stow") zone = p.y < L.box.y - 46 || p.x < L.box.x - 90 ? "stow" : null;
      else if (d.zone === "loose") zone = p.y < L.sea + 12 ? "loose" : null;
      else if (d.zone === "crates") {
        if (p.y < L.sea + 12) {
          if (V.work.needCrates) { giveDragged(); return; }
          shake(d.items);
        } else if (mustOpen(V.work)) zone = "open";
      }
    }
    if (zone) act(zone, d.piles.length ? d.piles : null);
    else { arrange(); drawZones(); hint(); }
  }
  // Crates carried to Nori by hand are given even if one must still be opened.
  function giveDragged() {
    const r = giveCrates(V.work);
    if (!r) return settle();
    inPlace(V.crates, "stack").slice(-r.moved).forEach(c => { c.place = "order"; });
    V.moves = (V.moves || 0) + 1;
    if (mustOpen(V.work)) V.told = true;
    playSound("tap");
    settle();
  }

  // ── The number plate ──────────────────────────────────────────────────────
  function typeDigit(n) {
    if (!V || V.phase !== "answer") return;
    V.entry[V.cur] = n;
    if (V.bad) V.bad[V.cur] = false;
    const empty = V.entry.indexOf("");
    V.cur = empty >= 0 ? empty : 1;
    playSound("tap");
    drawEntry();
  }
  function onKey(e) {
    if (!V || !root || !trip.active || $("challenge").hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector(".profile-modal-overlay:not([hidden])")) return;
    byKeys = true;
    if (V.phase !== "answer") return;
    if (/^\d$/.test(e.key)) {
      typeDigit(Number(e.key));
      if (!V.entry.includes("")) q(".bay-ok").focus();   // so Enter sends the answer
    }
    else if (e.key === "Backspace") {
      e.preventDefault();
      if (V.entry[V.cur] === "" && V.cur) V.cur = 0;
      V.entry[V.cur] = "";
      drawEntry();
    } else if (e.key === "Enter" && !e.repeat && !V.entry.includes("") && !(e.target.closest && e.target.closest("button"))) submit();
  }

  function submit() {
    if (!V || V.phase !== "answer" || V.entry.includes("")) return;
    const r = checkDigits(V.task, V.entry[0], V.entry[1]);
    const second = !!currentProblem.attempts;
    if (r.ok) {
      V.phase = "won";
      V.bad = null;
      V.guard = Date.now() + 300;
      V.line = t("bayRight");
      answer(V.task.answer);
      root.classList.add("bay-won");
      drawPanel();
      drawSign(true);
      return;
    }
    if (second) V.phase = "shown";
    answer(V.entry[0] * 10 + V.entry[1]);
    V.bad = [r.tensWrong, r.onesWrong];
    if (second) return showSolution();
    // The wrong digit goes away, so a double tap cannot spend the second try.
    V.entry = V.entry.map((d, i) => V.bad[i] ? "" : d);
    V.cur = V.bad[0] ? 0 : 1;
    V.line = t(r.tensWrong && r.onesWrong ? "bayCheckBoth" : r.tensWrong ? "bayCheckCrates" : "bayCheckFish");
    root.classList.remove("bay-tilt");
    void root.offsetWidth;
    root.classList.add("bay-tilt");
    mark(r);
    drawPanel();
    if (keys()) focusNext();
  }

  // What is left to count: crates on the deck and loose fish.
  const mine = () => ({
    crates: V.crates.filter(c => c.place.startsWith("stack")),
    fish: V.fish.filter(f => ["pile0", "pile1", "box", "loose", "over", "asked"].includes(f.place))
  });
  function mark(r) {
    const m = mine();
    m.crates.forEach(c => c.el.classList.toggle("bay-look", !!r.tensWrong));
    m.fish.forEach(f => f.el.classList.toggle("bay-look", !!r.onesWrong));
  }

  // Second miss: the things are counted aloud on the deck — 10, 20, 30, 31, 32…
  function showSolution() {
    const m = mine();
    mark({});
    V.guard = Date.now() + 400;
    V.count = [];
    let n = 0;
    m.crates.forEach(c => { n += CRATE; V.count.push([c, n]); });
    m.fish.forEach(f => { n += 1; V.count.push([f, n]); });
    const forms = (k, key) => {
      const f = t(key).split("|");
      return `${k} ${currentLang === "ru" ? ruForm(k, f) : f[k === 1 ? 0 : 1]}`;
    };
    V.line = t("bayShown").replace("{crates}", forms(m.crates.length, "bayCrateForms")).replace("{fish}", forms(m.fish.length, "bayFishForms")).replace("{n}", V.task.answer);
    V.entry = [Math.floor(V.task.answer / 10), V.task.answer % 10];
    V.bad = null;
    root.classList.add("bay-lost");
    drawPanel();
    drawSign(true);
    if (calm()) finishCount();
    else V.count.forEach((c, i) => later(() => countOne(c), 150 + i * 170));
    if (keys()) focusNext();
  }
  function countOne(c) {
    if (c.done) return;
    c.done = true;
    const [o, n] = c;
    const p = o.pos, crate = o.kind === "crate";
    add(V.els.lid, `<g class="bay-count" transform="translate(${p.x} ${p.y - (crate ? 19 : 9)})"><rect x="-13" y="-9" width="26" height="17" rx="8" fill="#17446a"/><text y="4.5" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">${n}</text></g>`);
    hop(o, 7);
  }
  function finishCount() { if (V && V.count) V.count.forEach(countOne); }

  // A tap cuts the little pause after a right answer short.
  function skipWin(e) {
    if (!V || V.phase !== "won" || Date.now() < V.guard || !trip.active) return;
    if (e.target.closest && e.target.closest("#backToMapBtn")) return;
    e.preventDefault();
    V.phase = "left";
    cancelMissionStep();
    if (trip.solved >= trip.needed) completeMission(); else makeProblem();
  }

  const api = window.FishBay = {
    onLaunch, prepareTrip, show, hide, afterWin, asksLine, start, draw,
    get on() { return on; },
    logic: { makeTask, newTask, sumKey, startWork, sweep, closeLid, stowCrate, mustOpen, openCrate, giveFish, giveCrates, onDeck, checkDigits, topicFor }
  };
})();
