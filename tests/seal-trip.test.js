// The seal's trip through a mission: where it starts, how far each answer takes
// him, where it ends, and that the movement itself has no jerk.
const { createGame } = require("./harness");
const { check } = require("./lib");

const { run } = createGame();
const json = e => JSON.parse(run(`JSON.stringify(${e})`));
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

// ── progress ──
check("trip: starts at 0", run(`missionProgress({ mission:0, solved:0, needed:5 })`) === 0);
check("trip: every mission is a whole trip", [0, 1, 2, 3].every(m =>
  run(`missionProgress({ mission:${m}, solved:7, needed:7 })`) === 1));
check("trip: a resumed mission stands where it stopped",
  near(run(`missionProgress({ mission:3, solved:3, needed:7 })`), 3 / 7));
check("trip: the storm mission follows the storm, not the count",
  near(run(`missionProgress({ mission:4, solved:0, needed:7, stormIntensity:64 })`), .36));
check("trip: a calm storm is the end", run(`missionProgress({ mission:4, solved:6, needed:7, stormIntensity:0 })`) === 1);
check("trip: extra answers never pass the friend", run(`missionProgress({ mission:0, solved:9, needed:5 })`) === 1);

// ── the route, over box sizes of every shape ──
// The same arithmetic as preserveAspectRatio="xMidYMid slice" on 800×500 art.
const slice = (w, h) => { const scale = Math.max(w / 800, h / 500);
  return { w, h, scale, dx: (w - 800 * scale) / 2, dy: (h - 500 * scale) / 2 }; };
// Upright the art covers the box, centred. On a wide screen it is at most 1.35 of
// the box wide, stands on the bottom and hangs over a fifth on the right
// (.challenge-custom-bg svg in styles-mobile.css).
const wide = (w, h) => { const art = Math.max(w, Math.min(1.6 * h, 1.35 * w)), scale = art / 800;
  return { w, h, scale, dx: (w - art) * .8, dy: h - 500 * scale }; };
const boxes = [slice(320, 203), slice(376, 235), slice(732, 458), slice(300, 260),
  wide(359, 347), wide(270, 344), wide(560, 400), wide(618, 732), wide(896, 694)];
check("trip: he is one size against the drawing", boxes.every(v =>
  near(run(`sealWidth(${JSON.stringify(v)})`) / v.scale, run("SEAL_UNITS"), 1e-6)));
const frame = json("SEAL_FRAME"), trips = json("SCENE_TRIPS");
check("trip: every island has a path", [0, 1, 2, 3, 4, 5, 6, 7].every(w => trips[w] && trips[w].foot.length === 2));
for (const view of boxes) for (const world of Object.keys(trips)) {
  const { w, h } = view, label = `trip ${world} in ${w}x${h}`;
  const sealW = run(`sealWidth(${JSON.stringify(view)})`), k = sealW / frame.w, friend = 572;
  const r = json(`sealRoute(${JSON.stringify(view)}, ${sealW}, ${friend}, SCENE_TRIPS[${world}])`);
  check(`${label}: whole on screen at the start`,
    r.from.x + frame.left * k >= 0 && r.from.x + frame.right * k <= w);
  for (const p of [r.from, r.to]) check(`${label}: not cut above or below`,
    p.y >= -.01 && p.y + frame.foot * k <= h + .01, JSON.stringify(p));
  const nose = r.to.x + frame.right * k, friendX = friend * view.scale + view.dx;
  check(`${label}: ends beside the friend, not on him`, nose <= friendX && nose >= friendX - 45 * view.scale - 4, `${nose} / ${friendX}`);
  if (trips[world].edge) check(`${label}: stays on the ground`, nose <= trips[world].edge * view.scale + view.dx + .01);
  const xs = [0, 1, 2, 3, 4, 5].map(i => run(`routePoint(${JSON.stringify(r)}, ${i / 5}).x`));
  const steps = xs.slice(1).map((x, i) => x - xs[i]);
  check(`${label}: equal steps`, steps.every(s => near(s, steps[0], 1e-6)));
  check(`${label}: a step can be seen`, steps[0] >= 10, steps[0]);
}
check("trip: a scene without a friend still has an end", run(`sealRoute(${JSON.stringify(slice(324, 202))}, 110, null).to.x`) > 50);

// ── the move ──
const at = (x0, v0, x1, t) => json(`moveCurve(${x0}, ${v0}, ${x1}, 600)(${t})`);
check("move: starts where he is, at rest", at(10, 0, 50, 0).x === 10 && at(10, 0, 50, 0).v === 0);
check("move: ends on the spot, at rest", near(at(10, 0, 50, 600).x, 50) && at(10, 0, 50, 600).v === 0);
check("move: stays there", near(at(10, 0, 50, 900).x, 50));
let prev = -1, mono = true;
for (let t = 0; t <= 600; t += 20) { const x = at(0, 0, 40, t).x; if (x < prev - 1e-9) mono = false; prev = x; }
check("move: never backs up", mono);
{ // a second answer 250 ms into the first move
  const mid = at(0, 0, 40, 250), on = at(mid.x, mid.v, 80, 0), soon = at(mid.x, mid.v, 80, 16);
  check("move: a quick answer goes on from the same place and speed", near(on.x, mid.x) && near(on.v, mid.v) && mid.v > 0);
  check("move: and does not stop first", soon.v > mid.v * .8 && soon.x > mid.x);
  check("move: and still arrives", near(at(mid.x, mid.v, 80, 600).x, 80));
}
check("move: at rest there is no lean and no lift",
  /translate\(5\.00px,7\.00px\) rotate\(0\.00deg\) scaleX\(-1\)/.test(run(`sealTransform(5, 7, 0, 110)`)));
check("move: the lean is held to 5 degrees", /rotate\(5\.00deg\)/.test(run(`sealTransform(0, 0, 9, 110)`)));

// ── the live seal's clothes ──
const rides = s => run(`ridesHead("${s}")`);
check("live seal: hats, goggles, scarf and bow tie turn with the head",
  ["costume-pirate", "costume-king", "costume-wizard", "accessory-sunny", "costume-guardiancrown",
   "costume-astronaut", "accessory-goggles", "accessory-scarf", "accessory-bowtie"].every(rides));
check("live seal: capes and pets do not",
  ["costume-superhero", "costume-guardiancape", "costume-telnyashka", "pet-fish", "pet-owl"].every(s => !rides(s)));

// ── the scenes ──
const scenes = json("ISLAND_SCENES");
for (const [w, svg] of Object.entries(scenes)) {
  check(`scene ${w}: the friend is marked by a bare group`, (svg.match(/<g id="islandFriendSpot">/g) || []).length === 1);
  const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  check(`scene ${w}: ids are its own`, new Set(ids).size === ids.length && ids.every(i => i === "islandFriendSpot" || i.startsWith(`v3s${w}-`)), ids.join());
  const used = [...svg.matchAll(/(?:url\(|href=")#([^)"]+)/g)].map(m => m[1]);
  check(`scene ${w}: every reference exists`, used.every(i => ids.includes(i)));
}
