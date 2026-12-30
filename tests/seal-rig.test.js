// Seal rig / costume-retargeting suite.
//
// The costume, accessory and pet overlays are all drawn on the v2 seal, the one
// that ships; v1 stays behind a flag and gets the same art retargeted through
// per-version anchor circles. What can silently break is structural, not visual:
//
//   - a shop item whose symbols aren't in the rig → part drawn at the wrong
//     spot, or (before the rewrite) simply hidden
//   - a piece that does not say it was drawn on v2 → moved off its place
//   - index.html and the sources in art/v3/clothes/ drifting apart
//   - two head items stacking → the zone check is what prevents that
//
// All of it is asserted against the real scripts loaded in the vm harness.

const { createGame } = require("./harness");
const { check } = require("./lib");

const { run } = createGame();

const json = expr => JSON.parse(run(`JSON.stringify(${expr})`));

const RIG           = json("SEAL_RIG");
const OVERLAY_PARTS = json("OVERLAY_PARTS");
const COSTUME_SYMS  = json("COSTUME_SYMBOLS");
const ITEM_ZONES    = json("ITEM_ZONES");
const shop          = json("shop");

// ── rig shape ───────────────────────────────────────────────────────────────
const versions = Object.keys(RIG);
check("rig: v1 is present", versions.includes("v1"));
check("rig: v2 is present", versions.includes("v2"));

// Anchors are per-version on purpose. Every seal must carry the landmarks that
// the art hangs off, or the whole shop would go missing — but a seal
// may add one the other has not got. v2 has `body`; v1 does not, because a
// sausage with no torso has nowhere to put a vest.
const anchorNames = Object.keys(RIG.v1);
const CORE_ANCHORS = ["head", "eyes", "neck", "pet"];
check("v1 has no torso to dress", !RIG.v1.body);
check("v2 has a torso to dress", !!RIG.v2.body);
versions.forEach(v => {
  check(`rig[${v}]: carries every core anchor`,
    CORE_ANCHORS.every(a => RIG[v][a]),
    `missing ${CORE_ANCHORS.filter(a => !RIG[v][a]).join()}`);
  Object.keys(RIG[v]).forEach(a => {
    const p = RIG[v][a] || {};
    check(`rig[${v}].${a}: finite x/y/r`,
      [p.x, p.y, p.r].every(n => typeof n === "number" && Number.isFinite(n)),
      JSON.stringify(p));
    check(`rig[${v}].${a}: positive radius`, p.r > 0, String(p.r));
    // Anchors are points on a seal that is drawn inside a 260x220 frame.
    // Outside that box means a typo, not a pose.
    check(`rig[${v}].${a}: inside the 260x220 frame`,
      p.x >= 0 && p.x <= 260 && p.y >= 0 && p.y <= 220,
      `(${p.x}, ${p.y})`);
  });
});

// ── every equippable item resolves to rigged parts ──────────────────────────
const equippable = shop.filter(it => COSTUME_SYMBOLS_HAS(it.className));
function COSTUME_SYMBOLS_HAS(cn) { return Object.prototype.hasOwnProperty.call(COSTUME_SYMS, cn); }

check("shop: every item has a COSTUME_SYMBOLS entry", equippable.length === shop.length,
  `${shop.length - equippable.length} without one: ` +
  shop.filter(it => !COSTUME_SYMBOLS_HAS(it.className)).map(it => it.className).join());

Object.entries(COSTUME_SYMS).forEach(([cn, mapping]) => {
  check(`${cn}: declares a non-empty parts list`,
    Array.isArray(mapping.parts) && mapping.parts.length > 0, JSON.stringify(mapping));
  (mapping.parts || []).forEach(sym => {
    check(`${cn}: part ${sym} is in OVERLAY_PARTS`,
      Object.prototype.hasOwnProperty.call(OVERLAY_PARTS, sym));
    const part = OVERLAY_PARTS[sym] || {};
    // The landmark has to exist on the seal the art was actually drawn for.
    check(`${cn}: part ${sym} anchors to a real landmark`,
      Object.keys(RIG[part.authored || "v1"] || {}).includes(part.anchor),
      `${part.anchor} on ${part.authored || "v1"}`);
    check(`${cn}: part ${sym} has a numeric z`, typeof part.z === "number");
  });
});

// No orphan symbols: anything in the rig should be reachable from some item,
// otherwise it is dead art that SVGO would be right to drop.
const reachable = new Set([].concat(...Object.values(COSTUME_SYMS).map(m => m.parts || [])));
Object.keys(OVERLAY_PARTS).forEach(sym =>
  check(`OVERLAY_PARTS: ${sym} is reachable from a shop item`, reachable.has(sym)));

// The Guardian Cape is the composite case that forced the parts array: its
// crown rides the head and its cape rides the shoulders.
const guardian = COSTUME_SYMS.guardiancape.parts.map(s => OVERLAY_PARTS[s].anchor);
check("guardiancape: spans two different anchors",
  new Set(guardian).size === 2, guardian.join());

// ── transforms ──────────────────────────────────────────────────────────────
run(`setSealArt("v2")`);
Object.entries(OVERLAY_PARTS).forEach(([sym, part]) => {
  check(`${sym}: drawn on the v2 seal, with no size correction`, part.authored === "v2" && !("k" in part), JSON.stringify(part));
  const t = run(`overlayTransform(${JSON.stringify(sym)})`);
  check(`v2: ${sym} needs no transform`, t === null, String(t));
});

// A part whose anchor the live seal hasn't got must be dropped, not drawn in
// the wrong place. Only v2 has a torso, so the vest is invisible on v1.
run(`setSealArt("v1")`);
check("v1: a body-anchored part does not fit the seal",
  run(`overlayFitsSeal("costume-telnyashka")`) === false);
check("v1: head-anchored parts still fit",
  run(`overlayFitsSeal("costume-king")`) === true);
run(`setSealArt("v2")`);
check("v2: a body-anchored part fits the seal",
  run(`overlayFitsSeal("costume-telnyashka")`) === true);
check("overlayFitsSeal: unknown symbol does not fit",
  run(`overlayFitsSeal("costume-nope")`) === false);

// On the old seal each part must land on the same landmark.
run(`setSealArt("v1")`);
Object.entries(OVERLAY_PARTS).forEach(([sym, part]) => {
  if (!RIG.v1[part.anchor]) return;
  const from = RIG.v2[part.anchor], to = RIG.v1[part.anchor];
  const [tx, ty, k, px, py] = run(`overlayTransform(${JSON.stringify(sym)})`).match(/-?[\d.]+/g).map(Number);
  const at = (x, y) => [tx + (x + px) * k, ty + (y + py) * k];
  const near = ([x, y], X, Y) => Math.abs(x - X) < 0.05 && Math.abs(y - Y) < 0.05;
  check(`v1: ${sym} is seated on the ${part.anchor} anchor`,
    near(at(from.x, from.y), to.x, to.y) && near(at(from.x, from.y - from.r), to.x, to.y - to.r));
});
run(`setSealArt("v2")`);

// ── the drawings ────────────────────────────────────────────────────────────
// node scripts/clothes-art.mjs copies art/v3/clothes/*.svg into index.html.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const page = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/\r/g, "");
const clothes = path.join(root, "art/v3/clothes");
const sources = fs.readdirSync(clothes).filter(f => f.endsWith(".svg"));
sources.forEach(f => {
  const inner = fs.readFileSync(path.join(clothes, f), "utf8").replace(/\r/g, "").replace(/^<svg [^>]*>|<\/svg>\s*$/g, "");
  check(`${f}: index.html has the same drawing`, page.includes(inner));
  check(`${f}: every group is closed`, (inner.match(/<g[ >]/g) || []).length === (inner.match(/<\/g>/g) || []).length);
});
Object.keys(OVERLAY_PARTS).forEach(sym =>
  check(`${sym}: exactly one symbol in index.html`, page.split(`<symbol id="${sym}"`).length === 2));
const ids = [...page.matchAll(/ id="(v3c-[^"]+)"/g)].map(m => m[1]);
check("clothes: every gradient id is used once", new Set(ids).size === ids.length, ids.join());
check("clothes: every gradient that is used exists",
  [...page.matchAll(/url\(#(v3c-[^)]+)\)/g)].every(m => ids.includes(m[1])));
shop.forEach(it => {
  const svg = run(`costumeSvg(${it.id})`);
  check(`${it.className}: the card shows the thing itself`,
    /viewBox="(-?\d+ ){3}\d+"/.test(svg) && COSTUME_SYMS[it.className].parts.every(p => svg.includes(`#${p}"`)), svg);
});

// An unknown symbol must not produce a bogus transform.
check("overlayTransform: unknown symbol yields null",
  run(`overlayTransform("costume-nope")`) === null);

// setSealArt must not be talked into a version that has no rig.
run(`setSealArt("v9")`);
check("setSealArt: unknown version falls back to v1", run("sealArtVersion") === "v1");

// ── draw order ──────────────────────────────────────────────────────────────
run(`setSealArt("v2")`);
run(`state.equipped = normalizeEquipped({})`);
check("equippedOverlayParts: nothing equipped → no parts",
  json("equippedOverlayParts()").length === 0);

// Equip the composite reward plus a pet and check both parts show up, sorted.
const capeItem = shop.find(it => it.className === "guardiancape");
const petItem  = shop.find(it => it.className === "pet");
run(`state.equipped = normalizeEquipped({})`);
run(`equipWithZoneCheck(shop.find(s => s.id === ${JSON.stringify(capeItem.id)}))`);
run(`equipWithZoneCheck(shop.find(s => s.id === ${JSON.stringify(petItem.id)}))`);
const drawn = json("equippedOverlayParts()");
check("equipped: guardian cape contributes both of its parts",
  drawn.includes("costume-guardiancape") && drawn.includes("costume-guardiancrown"), drawn.join());
check("equipped: the pet is drawn too", drawn.includes("pet-fish"), drawn.join());
check("equipped: parts come back in ascending z",
  drawn.every((s, i) => i === 0 || OVERLAY_PARTS[drawn[i - 1]].z <= OVERLAY_PARTS[s].z), drawn.join());
check("equipped: cape draws under its crown",
  drawn.indexOf("costume-guardiancape") < drawn.indexOf("costume-guardiancrown"), drawn.join());
check("equipped: the pet draws on top", drawn[drawn.length - 1] === "pet-fish", drawn.join());
check("equipped: no duplicate parts", new Set(drawn).size === drawn.length, drawn.join());

// ── zones still keep two hats off one head ──────────────────────────────────
// Retargeting scales every head item onto the same small v2 skull, so an
// overlap that merely looked crowded on v1 would be a solid blob on v2.
const EQUIP_ZONES = json("EQUIP_ZONES");
const zonesOf = it => ITEM_ZONES[it.className] || [];
const headItems = shop.filter(it => zonesOf(it).includes("head"));
check("zones: more than one head item exists to collide", headItems.length > 1);
run(`state.equipped = normalizeEquipped({})`);
headItems.forEach(it => run(`equipWithZoneCheck(shop.find(s => s.id === ${JSON.stringify(it.id)}))`));
const worn = json("equippedOverlayParts()")
  .filter(s => OVERLAY_PARTS[s].anchor === "head" && OVERLAY_PARTS[s].z === 30);
check("zones: equipping every head item in turn leaves exactly one hat on",
  worn.length === 1, worn.join());

// ── P14: zones are the slots, so non-overlapping items stack ────────────────
// The bug this replaced: Snow Goggles and the Star Scarf are both typed
// "accessory", so wearing one took the other off even though they sit on
// different parts of the seal.
check("zones: every shop item declares at least one zone",
  shop.every(it => zonesOf(it).length > 0),
  shop.filter(it => !zonesOf(it).length).map(it => it.className).join());
check("zones: every declared zone is a real slot",
  shop.every(it => zonesOf(it).every(z => EQUIP_ZONES.includes(z))),
  JSON.stringify(ITEM_ZONES));

const byClass = cn => shop.find(it => it.className === cn);
const stack = ["pirate", "goggles", "scarf", "superhero", "pet"].map(byClass);
run(`state.equipped = normalizeEquipped({})`);
stack.forEach(it => {
  const bumped = json(`equipWithZoneCheck(shop.find(s => s.id === ${JSON.stringify(it.id)}))`);
  check(`zones: ${it.className} goes on without bumping anything`,
    bumped.length === 0, JSON.stringify(bumped));
});
stack.forEach(it =>
  check(`zones: ${it.className} is still worn alongside the rest`,
    run(`isEquipped(shop.find(s => s.id === ${JSON.stringify(it.id)}))`) === true));
const stacked = json("equippedOverlayParts()");
check("zones: five non-overlapping items draw five parts",
  stacked.length === 5, stacked.join());

// A real collision still swaps, and the caller is told what came off.
const sunny = byClass("sunny");
const bumpedByHat = json(`equipWithZoneCheck(shop.find(s => s.id === ${JSON.stringify(sunny.id)}))`);
check("zones: a second hat reports the hat it replaced",
  bumpedByHat.length === 1 && bumpedByHat[0].className === "pirate",
  JSON.stringify(bumpedByHat));
check("zones: the replaced hat is off", run(`isEquipped(shop.find(s => s.className === "pirate"))`) === false);
check("zones: the scarf survived an unrelated swap",
  run(`isEquipped(shop.find(s => s.className === "scarf"))`) === true);

// A two-zone item must free BOTH of its zones when something bumps it.
run(`state.equipped = normalizeEquipped({})`);
run(`equipWithZoneCheck(shop.find(s => s.className === "guardiancape"))`);
run(`equipWithZoneCheck(shop.find(s => s.className === "king"))`);
check("zones: bumping the Guardian Cape's crown takes its cape off too",
  json("equippedOverlayParts()").every(s => !s.startsWith("costume-guardian")),
  json("equippedOverlayParts()").join());

// unequipItem clears every zone the item holds.
run(`state.equipped = normalizeEquipped({})`);
run(`equipWithZoneCheck(shop.find(s => s.className === "guardiancape"))`);
run(`unequipItem(shop.find(s => s.className === "guardiancape"))`);
check("zones: unequipping a two-zone item leaves nothing behind",
  json("equippedOverlayParts()").length === 0);

// ── P14 migration: pre-zone saves keep their outfit ─────────────────────────
const legacy = json(`migrateState({ equipped: { costume: ${JSON.stringify(byClass("pirate").id)}, ` +
  `accessory: ${JSON.stringify(byClass("scarf").id)}, pet: ${JSON.stringify(byClass("pet").id)} } }).equipped`);
check("migration: legacy costume lands on the head zone",
  legacy.head === byClass("pirate").id, JSON.stringify(legacy));
check("migration: legacy accessory lands on the neck zone",
  legacy.neck === byClass("scarf").id, JSON.stringify(legacy));
check("migration: legacy pet is kept", legacy.pet === byClass("pet").id, JSON.stringify(legacy));
check("migration: untouched zones are null",
  legacy.face === null && legacy.back === null, JSON.stringify(legacy));
check("migration: no legacy keys survive",
  JSON.stringify(Object.keys(legacy).sort()) === JSON.stringify(EQUIP_ZONES.slice().sort()),
  Object.keys(legacy).join());

const zoneShaped = json(`normalizeEquipped({ head: ${JSON.stringify(byClass("king").id)}, ` +
  `face: ${JSON.stringify(byClass("goggles").id)} })`);
check("migration: a zone-shaped save passes through unchanged",
  zoneShaped.head === byClass("king").id && zoneShaped.face === byClass("goggles").id,
  JSON.stringify(zoneShaped));

check("migration: junk equipped data yields empty zones",
  EQUIP_ZONES.every(z => json(`normalizeEquipped(null)`)[z] === null));
check("migration: an id the shop no longer has is dropped",
  json(`migrateState({ equipped: { costume: 999 } }).equipped`).head === null);
