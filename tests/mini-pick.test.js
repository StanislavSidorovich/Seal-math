// Choosing a mini-game: the tiles, the counters, Back, and the save.
const { createGame, makeElement } = require("./harness");
const { check } = require("./lib");

function game() {
  const g = createGame(), byId = {}, added = [];
  const element = () => {
    const on = {};
    return Object.assign(makeElement(), { on, style: { setProperty() {} }, addEventListener: (t, fn) => { on[t] = fn; } });
  };
  g.documentStub.createElement = element;
  g.documentStub.getElementById = id => byId[id] || (byId[id] = element());
  g.sandbox.setTimeout = () => 0;
  g.sandbox.requestAnimationFrame = () => 0;
  // The stubbed windows start closed, as on the page.
  for (const id of ["exitMissionModal","parentGateModal","profileEditModal","briefingModal","onboardingModal","tourOverlay","luckyCatchModal","schoolModal","smartHintPanel","aboutModal","rewardModal","welcomeBackOverlay"])
    g.documentStub.getElementById(id).hidden = true;
  const stage = g.documentStub.getElementById("miniStage");
  stage.appendChild = el => { added.push(el); return el; };
  stage.before = () => {};
  const open = () => { added.length = 0; g.run("startMiniGame()"); return added.filter(el => el.className === "mini-tile"); };
  return { ...g, byId, stage, open };
}

{
  const g = game(), tiles = g.open();
  const ids = tiles.map(t => t.dataset.game).join();
  check("pick: six tiles in their places", ids === "catchfish,penguin,slide,snowball,pairs,shark", ids);
  check("pick: every tile has a picture and a name", tiles.every(t => /<svg/.test(t.innerHTML) && /mini-tile-name">[^<]+</.test(t.innerHTML)));
  check("pick: no \"Other game\" button on the choice", g.byId.skipMiniBtn.hidden === true);
  for (const lang of ["en", "ru"]) for (const k of g.run("MINI_GAMES.map(g => g.name).concat('pickGame_title','pickGame_text','favGames','favGamesNote','favGamesNone')"))
    check(`pick: "${k}" in ${lang}`, !!g.run(`STRINGS.${lang}.${k}`));
  const coins = g.run("state.coins");
  tiles[4].on.click();
  check("pick: a tile opens its game", g.stage.className === "mini-stage mini-pairs" && g.byId.skipMiniBtn.hidden === false, g.stage.className);
  check("pick: opening is counted, not paid", g.run("state.miniOpens.pairs") === 1 && !g.run("state.miniPlays.pairs") && g.run("state.coins") === coins);
  g.run(`finishMiniGame(5, "pairs")`);
  check("pick: a finished game is counted", g.run("state.miniPlays.pairs") === 1 && g.run("state.miniGamesPlayed") === 1);

  // Back: game (its result card too) → choice → map.
  g.run("handleBackRequest()");
  check("back: from a game to the choice", g.stage.className === "mini-stage mini-pick" && g.byId.miniGame.hidden === false);
  g.run("handleBackRequest()");
  check("back: from the choice to the map", g.byId.miniGame.hidden === true);
}

// The counters through a save: an old one, a broken one, a newer one.
{
  const g = game();
  const load = st => g.run(`loadProfileState({ state: ${JSON.stringify(st)} })`);
  const old = load({ solved: 5, coins: 12, miniGamesPlayed: 7 });
  check("save: an old save gets empty counters and keeps the rest",
    JSON.stringify(old.miniOpens) === "{}" && JSON.stringify(old.miniPlays) === "{}" && old.coins === 12 && old.miniGamesPlayed === 7);
  const bad = load({ miniOpens: [1], miniPlays: { pairs: "3", slide: -1, snowball: "x" } });
  check("save: wrong values are dropped", JSON.stringify(bad.miniOpens) === "{}" && JSON.stringify(bad.miniPlays) === '{"pairs":3}', JSON.stringify(bad.miniPlays));
  check("save: a game this version does not know keeps its count", load({ miniOpens: { kraken: 4 } }).miniOpens.kraken === 4);
}

// The parents' block: most opened first.
{
  const g = game();
  g.run("state.miniOpens = { slide: 2, pairs: 9 }; state.miniPlays = { pairs: 4 }; renderDashboard()");
  const html = g.byId.dashboard.innerHTML, list = /<ol>[\s\S]*?<\/ol>/.exec(html)?.[0] || "";
  check("parents: favourite mini-games, most opened first",
    list.indexOf("Match Pairs</b> 9 / 4") > 0 && list.indexOf("Ice Slide</b> 2 / 0") > list.indexOf("Match Pairs"), list);
  check("parents: games never opened are left out", !list.includes("Snowball"));
}
