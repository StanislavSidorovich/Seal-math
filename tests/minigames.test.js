// The end of a mini-game: nothing the round still has waiting (a frame, a timer)
// may put things on the result card, and a round won is paid once, exactly what
// the card says.

const { createGame, makeElement } = require("./harness");
const { check } = require("./lib");

const GAMES = [["startCatchFish", "catchfish"], ["startFindPenguin", "penguin"],
  ["startIceSlide", "slide"], ["startSnowballCatch", "snowball"], ["startMatchPairs", "pairs"]];

// A stage that remembers what was put on it, with timers and frames run by hand.
function stageGame() {
  const game = createGame();
  const byId = {}, added = [], waiting = [], anims = [];
  const element = () => {
    const classes = new Set(), on = {};
    const el = Object.assign(makeElement(), {
      on, style: { setProperty() {} },
      classList: { add: c => classes.add(c), remove: c => classes.delete(c), toggle() {}, contains: c => classes.has(c) },
      addEventListener: (type, fn) => { on[type] = fn; },
      animate() { const a = {}; anims.push(a); return a; },
    });
    return el;
  };
  game.documentStub.createElement = element;
  game.documentStub.getElementById = id => byId[id] || (byId[id] = element());
  const stage = game.documentStub.getElementById("miniStage");
  stage.appendChild = el => { added.push(el); return el; };
  stage.before = () => {};
  stage.querySelectorAll = () => added.filter(el => el.className === "iceberg-btn" && !el.disabled);
  let now = 0;
  game.sandbox.requestAnimationFrame = cb => waiting.push({ at: now, cb });
  game.sandbox.setTimeout = (cb, ms = 0) => waiting.push({ at: now + ms, cb });
  game.sandbox.clearTimeout = id => { waiting[id - 1] = null; };
  // The one due soonest, as a clock would.
  const tick = () => {
    const due = waiting.filter(Boolean).sort((a, b) => a.at - b.at)[0];
    if (!due) return false;
    waiting[waiting.indexOf(due)] = null; now = due.at; due.cb(); return true;
  };
  return { ...game, stage, added, waiting, anims, tick };
}

for (const [starter, type] of GAMES) {
  const g = stageGame();
  g.run(`${starter}()`);
  const coins = g.run("state.coins"), played = g.run("state.miniGamesPlayed");
  g.run(`finishMiniGame(5, ${JSON.stringify(type)})`);
  g.added.length = 0;
  while (g.tick() && g.waiting.length < 200);

  check(`${type}: nothing lands on the result card`, g.added.length === 0, g.added.length);
  check(`${type}: the reward is paid once`, g.run("state.coins") === coins + 5 && g.run("state.miniGamesPlayed") === played + 1,
    `${g.run("state.coins") - coins} coins, ${g.run("state.miniGamesPlayed") - played} games`);
}

// Each game played through to a win, as a child would.
const PLAY = {
  catchfish: g => g.added.filter(el => el.className === "mini-target").forEach(f => f.on.click()),
  penguin: g => g.added.filter(el => el.className === "iceberg-btn").slice(-5).forEach(b => b.disabled || b.on.click()),
  slide: g => g.anims.splice(0).forEach(a => a.onfinish?.()),
  // One ball lands at a time, so others are still in the air behind it.
  snowball: g => {
    if (g.waiting.some(w => w && w.cb.name === "spawnBall")) return;
    let a; while ((a = g.anims.shift()) && !a.onfinish); a?.onfinish();
  },
  pairs: g => {
    const cards = g.added.filter(el => /^pairs-card /.test(el.className));
    for (const a of cards) {
      if (a.classList.contains("matched")) continue;
      a.on.click();
      cards.find(b => b !== a && b.dataset.pair === a.dataset.pair).on.click();
    }
  },
};

for (const [starter, type] of GAMES) {
  const g = stageGame();
  // Dodge every rock, catch every snowball: the random place of each is fixed.
  if (type === "slide") g.run("Math.random = () => 0.99");
  if (type === "snowball") g.run("Math.random = () => 0.5");
  const before = g.run("({ coins: state.coins, stars: state.stars, fish: state.fish, played: state.miniGamesPlayed })");
  g.run(`${starter}()`);
  const done = () => String(g.stage.innerHTML).includes("mini-result");
  for (let i = 0; i < 500 && !done(); i++) { PLAY[type](g); if (!done()) g.tick(); }
  while (g.tick() && g.waiting.length < 400);

  const card = String(g.stage.innerHTML).match(/mini-result-sub">([^<]*)</)?.[1] || "";
  const coins = Number(card.match(/\+(\d+)/)?.[1]), stars = card.includes("+2 stars") ? 2 : 0;
  const got = { coins: g.run("state.coins") - before.coins, stars: g.run("state.stars") - before.stars };
  // Penguin's answers are a matter of luck here; the others are always won.
  check(`${type}: played to the end`, done() && (type === "penguin" || stars === 2), card);
  check(`${type}: paid what the card says`, got.coins === coins && got.stars === stars, `${got.coins} coins, ${got.stars} stars; card: ${card}`);
  check(`${type}: counted as one game`, g.run("state.miniGamesPlayed") - before.played === 1);
  // The round waits for the balls still in the air (a fish is a ball caught).
  if (type === "snowball") check("snowball: all 14 balls land before the end", g.run("state.fish") - before.fish === 14, g.run("state.fish") - before.fish);
}

// Ice Slide: a heart is lost only when the drawn rock touches the drawn seal.
{
  // The seal is 92px wide on a 400px stage, its box 300..378 from the top.
  function slide() {
    const g = stageGame();
    const createElement = g.documentStub.createElement;
    let x = 50, y = -40;                  // the rock: centre in %, top in px
    g.documentStub.createElement = () => {
      const el = createElement();
      const art = createElement();
      art.getBoundingClientRect = () => ({ left: parseFloat(el.style.left) * 4 - 46, top: 300, width: 92, height: 92 * 220 / 260 });
      el.querySelector = sel => sel === "svg" ? art : createElement();
      el.getBoundingClientRect = () => ({ left: x * 4 - 30, top: y, width: 60, height: 52 });
      el.animate = () => { const a = { pause() {} }; g.anims.push(a); return a; };
      return el;
    };
    g.run("startIceSlide()");
    while (!g.anims.length) g.tick();     // the first rock is in the air
    const lives = () => g.added.find(el => el.className === "slide-lives").textContent;
    const score = () => g.added.find(el => el.className === "slide-score").textContent;
    const seal = g.added.find(el => el.className === "slide-seal");
    // Let the frame look at the rock where it is now.
    const frame = (rx, ry) => { x = rx; y = ry; g.tick(); };
    return { g, lives, score, seal, frame, land: () => g.anims[0].onfinish() };
  }
  const full = "❤️❤️", one = "❤️🤍";

  // Beside the seal all the way down: 80px from its middle, past every part of it.
  let s = slide();
  for (let top = 200; top <= 420; top += 10) s.frame(75, top);
  s.land(); s.land();
  check("slide: a rock that passes beside does not hit", s.lives() === full, s.lives());
  check("slide: and is counted as dodged once", s.score().endsWith(": 1"), s.score());

  // Onto the seal: nothing while it is above, a hit on touching, before it lands.
  s = slide();
  s.frame(50, 200);
  check("slide: a rock still above the seal does not hit", s.lives() === full, s.lives());
  s.frame(50, 300);
  check("slide: a rock in the body hits at once", s.lives() === one, s.lives());
  s.land();
  check("slide: a rock that hit is not also dodged", s.lives() === one && s.score().endsWith(": 0"), s.score());

  // The empty corner of the seal's picture is not the seal.
  s = slide();
  s.frame(63, 280);                       // over the top right corner of the box
  check("slide: the empty corner of the picture does not hit", s.lives() === full, s.lives());

  // Moving under a rock that has already gone by.
  s = slide();
  s.frame(75, 390);
  s.seal.style.left = "72%";
  s.frame(75, 400);
  s.land();
  check("slide: moving under a passed rock does not hit", s.lives() === full, s.lives());

  // A game that was left: the rock still in the air takes nothing.
  s = slide();
  s.g.run("stopMiniGame()");
  s.frame(50, 300);
  check("slide: a stopped game takes no heart", s.lives() === full, s.lives());
}

// Ice Slide: leaning turns what is hit by as much as what is drawn.
{
  const g = createGame();
  const seal = { left: 100, top: 100, width: 260, height: 220 };
  // A small rock just right of the head: he leans right onto it, left away from it.
  const rock = "({ left: 243, top: 145, width: 20, height: 20 })", box = JSON.stringify(seal);
  const hits = tilt => g.run(`slideRockHits(${rock}, ${box}, ${tilt})`);
  check("slide: upright, the rock beside the head misses", hits(0) === false);
  check("slide: leaning onto it is a hit", hits(0.3) === true);
  check("slide: leaning away is not", hits(-0.3) === false);
}

// Match Pairs: eight problems, eight different answers, whoever is playing.
{
  // Every game here shares Math with the tests, and some of those left it fixed.
  const fixed = Math.random, dice = require("crypto").randomInt;
  Math.random = () => dice(2 ** 32) / 2 ** 32;
  const g = createGame();
  // What a card asks, worked out from its text alone.
  const solve = text => {
    const js = s => s.replace(/×/g, "*").replace(/÷/g, "/").replace(/½ (от|of) /, "1/2*").replace(/¼ (от|of) /, "1/4*")
      .replace(/¾ (от|of) /, "3/4*").replace(/⅓ (от|of) /, "1/3*");
    const same = (a, b) => Math.abs(a - b) < 1e-9;
    if (!text.includes("=")) return [Math.round(eval(js(text)) * 1e6) / 1e6];
    const [l, r] = js(text).replace(/[x?☐]/g, "N").split("=");
    const test = new Function("N", `return [${l}, ${r}]`), found = [];
    for (let n = 0; n <= 400; n++) { const [a, b] = test(n); if (same(a, b)) found.push(n); }
    return found;
  };
  let boards = 0, short = 0, twins = 0, wrong = [], long = [], kinds = new Set();
  for (const lang of ["en", "ru"]) for (let world = 0; world < 8; world++) for (const level of [1, 6, 20]) for (let i = 0; i < 25; i++) {
    g.run(`currentLang = "${lang}"; state.unlockedWorld = ${world}; state.level = ${level}`);
    const pairs = g.run("makePairs()");
    boards++;
    if (pairs.length !== 8) short++;
    if (new Set(pairs.map(p => p.answer)).size !== 8 || new Set(pairs.map(p => p.text)).size !== 8) twins++;
    for (const p of pairs) {
      const right = solve(p.text);
      if (right.length !== 1 || right[0] !== p.answer) wrong.push(`${p.text} -> ${p.answer}`);
      if (p.text.length > 13) long.push(p.text);
      kinds.add(p.text.replace(/\d+/g, "n"));
    }
  }
  check(`pairs: always 8 pairs (${boards} boards)`, short === 0, short);
  check("pairs: no two pairs share an answer or a problem", twins === 0, twins);
  check("pairs: each problem has one answer, the one on its card", wrong.length === 0, wrong.slice(0, 5).join("; "));
  check("pairs: every problem is short enough for a card", long.length === 0, long.slice(0, 3).join("; "));
  check("pairs: the topics are mixed", kinds.size > 8, kinds.size);

  // The youngest get sums and differences to 20 and a little over, nothing else.
  g.run("state.unlockedWorld = 0; state.level = 1");
  const first = Array.from({ length: 20 }, () => g.run("makePairs()")).flat();
  check("pairs: the first year sees only + and -", first.every(p => /^\d+ [+-] \d+$/.test(p.text)), first.find(p => !/^\d+ [+-] \d+$/.test(p.text))?.text);

  // Generators that repeat themselves still fill the board.
  g.run("globalThis.generateProblem = () => ({ text: '2 + 2 = ?', answer: 4 })");
  const poor = g.run("makePairs()");
  check("pairs: a full board from one problem", poor.length === 8 && new Set(poor.map(p => p.answer)).size === 8);
  Math.random = fixed;
}

// Match Pairs has no clock: left alone, it never ends.
{
  const g = stageGame();
  g.run("startMatchPairs()");
  while (g.tick() && g.waiting.length < 200);
  check("pairs: no hidden timer", g.run("state.miniGamesPlayed") === 0 && !String(g.stage.innerHTML).includes("mini-result"));
}
