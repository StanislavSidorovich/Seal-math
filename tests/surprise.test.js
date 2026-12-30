// The random surprise pays coins and pops a message: never while the child is in
// a mission or a game, on the players screen, or away from the tab.

const { createGame } = require("./harness");
const { check } = require("./lib");

const { run } = createGame();
run(`var _later = [], _els = { miniGame: { hidden: true }, luckyCatchModal: { hidden: true } };
     setTimeout = fn => _later.push(fn);
     const _get = document.getElementById; document.getElementById = id => _els[id] || _get(id);
     Math.random = () => 0.2; confetti = () => {}; renderAll = () => {}; toast = () => {};`);

function surprise() {
  run("_later = []; state.coins = 0; randomSurprise(); _later.shift()();");
  return { coins: run("state.coins"), waiting: run("_later.length") };
}

const cases = [
  ["in a mission", "trip.active = true", "trip.active = false"],
  ["in a mini-game", "_els.miniGame.hidden = false", "_els.miniGame.hidden = true"],
  ["in Lucky Catch", "_els.luckyCatchModal.hidden = false", "_els.luckyCatchModal.hidden = true"],
  ["on the players screen", "_onPlayersScreen = true", "_onPlayersScreen = false"],
  ["in a hidden tab", "document.hidden = true", "document.hidden = false"],
];
check("surprise: comes when nothing is going on", surprise().coins === 18);
for (const [name, on, off] of cases) {
  run(on);
  const got = surprise();
  check(`surprise ${name}: nothing paid, asked again later`, got.coins === 0 && got.waiting === 1, JSON.stringify(got));
  run(off);
}
