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
    const cards = g.added.filter(el => el.className === "pairs-card");
    for (const a of cards) {
      if (a.classList.contains("matched")) continue;
      a.on.click();
      cards.find(b => b !== a && b.dataset.emoji === a.dataset.emoji).on.click();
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
