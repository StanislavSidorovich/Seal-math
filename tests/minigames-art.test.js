// The mini-games' drawings: the script carries exactly what art/v3/minigames/
// holds, and every drawing the code asks for exists.
const fs = require("fs"), path = require("path");
const { createGame } = require("./harness");
const { check } = require("./lib");

const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r/g, "");
const g = createGame();
const art = g.run("MINI_ART");

const files = fs.readdirSync(path.join(ROOT, "art/v3/minigames")).filter(f => f.endsWith(".svg"));
check("minigames art: a drawing for every file", files.length === Object.keys(art).length, `${files.length} files, ${Object.keys(art).length} drawings`);
for (const f of files) {
  const want = read(`art/v3/minigames/${f}`).trim().replace(/\n/g, "").replace(' xmlns="http://www.w3.org/2000/svg"', ' aria-hidden="true"');
  check(`minigames art: ${f} is up to date (node scripts/minigames-art.mjs)`, art[f.slice(0, -4)] === want);
  check(`minigames art: ${f} gradient ids start with v3`, [...want.matchAll(/ id="([^"]+)"/g)].every(m => m[1].startsWith("v3m-")));
}

const code = ["minigames", "mini-round", "ice-slide", "shark-tag"].map(n => read(`js/${n}.js`)).join("") + read("js/minigames-art.js").replace(/\/\/ art:start[\s\S]*?\/\/ art:end/, "");
// Two drawings that share gradients are asked for in one call.
const pairs = [...code.matchAll(/miniArts\(("[^)]+")\)/g)].flatMap(m => m[1].match(/[\w-]+/g)).concat("shark-face-oops", "shark-face-laugh");
const asked = [...code.matchAll(/miniArt\("([\w-]+)"\)|miniLayer\("[^"]*", "([\w-]+)"/g)].map(m => m[1] || m[2]).concat(pairs);
check("minigames art: everything asked for is drawn", asked.length > 10 && asked.every(n => art[n]), asked.filter(n => !art[n]).join(", "));
for (const kind of ["catchfish", "penguin", "snowball", "pairs", "lucky"])
  check(`minigames art: ${kind} has a background`, g.run(`MINI_BACKDROPS.${kind}()`).includes('class="ms'));

// Motion: transform and opacity only, and none of it for those who ask for less.
const css = read("css/minigames.css");
const moved = [...css.matchAll(/@keyframes \w+ \{((?:[^{}]|\{[^{}]*\})*)\}/g)].flatMap(m => [...m[1].matchAll(/([\w-]+)\s*:/g)].map(p => p[1]))
  .filter(p => p !== "animation-timing-function");
check("minigames css: only transform and opacity move", moved.length > 20 && moved.every(p => p === "transform" || p === "opacity"), moved.find(p => p !== "transform" && p !== "opacity"));
check("minigames css: backgrounds stop on reduced motion", /prefers-reduced-motion: reduce\) \{\s*\.ms,/.test(css));

// He wears what is on him in the closet.
g.run('state.equipped = { ...state.equipped, head: shop.find(s => s.className === "king").id }; sealArtVersion = "v2"');
check("minigames: Sausage keeps his clothes on", g.run("miniSealHtml()").includes("#costume-king"));
check("minigames: and in the two new games too", g.run("miniTubeHtml() + '@' + miniSwimHtml()").split("@").every(h => h.includes("#costume-king")));
{
  const [back, front] = g.run('miniArts("tube-back", "tube-front")'), id = back.match(/<linearGradient id="([^"]+)"|<radialGradient id="([^"]+)"/).slice(1).find(Boolean);
  check("minigames art: both halves of the ring share one fresh gradient", front.includes(`url(#${id})`) && !g.run('miniArts("tube-back", "tube-front")')[0].includes(`"${id}"`), id);
}
// A cape and a pet stay on in both games; the pet is drawn over the ring and once more nowhere else.
for (const [what, sym] of [["hero", "costume-superhero"], ["owl", "pet-owl"]]) {
  const worn = g.run(`state.equipped = Object.fromEntries(EQUIP_ZONES.map(z => [z, null])); equipWithZoneCheck(shop.find(s => COSTUME_SYMBOLS[s.className]?.parts.includes("${sym}"))); [miniTubeHtml(), miniSwimHtml()]`);
  check(`minigames: the ${what} thing is seen on the ring and in the water`, worn.every(h => h.includes(`#${sym}`)));
}
