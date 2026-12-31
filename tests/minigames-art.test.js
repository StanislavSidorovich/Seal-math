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

const code = read("js/minigames.js") + read("js/minigames-art.js").replace(/\/\/ art:start[\s\S]*?\/\/ art:end/, "");
const asked = [...code.matchAll(/miniArt\("([\w-]+)"\)|miniLayer\("[^"]*", "([\w-]+)"/g)].map(m => m[1] || m[2]);
check("minigames art: everything asked for is drawn", asked.length > 10 && asked.every(n => art[n]), asked.filter(n => !art[n]).join(", "));
for (const kind of ["catchfish", "penguin", "slide", "snowball", "pairs", "lucky"])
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
