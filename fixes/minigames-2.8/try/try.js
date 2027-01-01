// The trial page: picks a game, shows the result, counts frames. It stands in for
// startMiniGame() and finishMiniGame() and never touches the game's storage.
function $(id) { return document.getElementById(id); }
// What the drawings ask the game for: the outfit and the shop row behind it.
const state = { equipped: { head: 4, neck: 5 } };
const shop = [{ id: 4, className: "sunny" }, { id: 5, className: "scarf" }];
const GAMES = { slide: playIceSlide, shark: playSharkTag };
let lang = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "ru";
let stop = null, last = null, result = null;
const text = (key, values) => miniRoundText(lang, key, values);

// Frames are counted by themselves, the round's own loop is left alone.
const frames = { n: 0, since: 0, prev: 0, all: 0, slow: 0, spent: 0 };
requestAnimationFrame(function count(now) {
  requestAnimationFrame(count);
  const gap = now - frames.prev;
  frames.prev = now;
  if (gap < 1000) { frames.all++; frames.spent += gap; if (gap > 50) frames.slow++; }
  frames.n++;
  if (now - frames.since >= 500) { $("fps").textContent = text("fps", { fps: Math.round(frames.n * 1000 / (now - frames.since)) }); frames.n = 0; frames.since = now; }
});

function play(kind) {
  last = kind; result = null;
  $("menu").hidden = true; $("stage").hidden = $("back").hidden = false; $("lang").hidden = true;
  $("how").textContent = text(matchMedia("(pointer: coarse)").matches ? `${kind}How` : `${kind}Keys`);
  frames.all = frames.slow = frames.spent = 0;
  stop = GAMES[kind]($("stage"), r => {
    stop = null;
    result = { fish: r.fish, sec: Math.round(r.seconds), fps: Math.round(frames.all * 1000 / frames.spent), slow: frames.slow };
    menu();
  }, { lang });
}
function menu() {
  stop?.(); stop = null;
  $("stage").hidden = $("back").hidden = true; $("menu").hidden = $("lang").hidden = false;
  $("how").textContent = ""; $("back").textContent = text("back"); $("lang").textContent = lang === "ru" ? "EN" : "RU";
  document.documentElement.lang = lang;
  const game = k => `<button class="game" data-play="${k}">${text(`${k}Name`)}<small>${text(`${k}How`)}</small></button>`;
  $("menu").innerHTML = result
    ? `<h1>${text("result", result)}</h1><p>${text("stats", result)}</p><div class="row"><button class="game" data-play="${last}">${text("again")}</button><button class="game" data-menu>${text("choose")}</button></div>`
    : `<h1>${text("tryTitle")}</h1><div class="row">${game("slide")}${game("shark")}</div>`;
}
$("menu").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b?.dataset.play) play(b.dataset.play); else if (b) { result = null; menu(); }
});
$("back").addEventListener("click", () => { result = null; menu(); });
$("lang").addEventListener("click", () => { lang = lang === "ru" ? "en" : "ru"; menu(); });

// Sausage and his clothes are symbols inside the game's own page: take just those.
fetch("../../../index.html").then(r => r.text()).then(html => {
  const art = new DOMParser().parseFromString(html, "text/html").getElementById("sausage-head").closest("svg");
  $("sealArt").replaceWith(document.importNode(art, true));
  setSealArt("v2");
  menu();
}).catch(e => { $("menu").textContent = `Рисунки не загрузились: ${e.message}`; });
