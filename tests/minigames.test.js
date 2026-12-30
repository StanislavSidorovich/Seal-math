// The end of a mini-game: nothing the round still has waiting (a frame, a timer)
// may put things on the result card, and the reward is paid once.

const { createGame, makeElement } = require("./harness");
const { check } = require("./lib");

for (const [starter, type] of [["startCatchFish", "catchfish"], ["startFindPenguin", "penguin"],
  ["startIceSlide", "slide"], ["startSnowballCatch", "snowball"], ["startMatchPairs", "pairs"]]) {
  const { sandbox, run, documentStub } = createGame();
  const byId = {}, added = [], waiting = [];
  documentStub.createElement = () => Object.assign(makeElement(), { style: { setProperty() {} } });
  documentStub.getElementById = id => byId[id] || (byId[id] = makeElement());
  const stage = documentStub.getElementById("miniStage");
  stage.appendChild = el => { added.push(el); return el; };
  stage.before = () => {};
  sandbox.requestAnimationFrame = cb => waiting.push(cb);
  sandbox.setTimeout = cb => waiting.push(cb);
  sandbox.clearTimeout = id => { waiting[id - 1] = null; };

  run(`${starter}()`);
  const coins = run("state.coins"), played = run("state.miniGamesPlayed");
  run(`finishMiniGame(5, ${JSON.stringify(type)})`);
  added.length = 0;
  for (let i = 0; i < waiting.length && i < 100; i++) waiting[i]?.();

  check(`${type}: nothing lands on the result card`, added.length === 0, added.length);
  check(`${type}: the reward is paid once`, run("state.coins") === coins + 5 && run("state.miniGamesPlayed") === played + 1,
    `${run("state.coins") - coins} coins, ${run("state.miniGamesPlayed") - played} games`);
}
