// Sausage: poses, reactions, and the rig that puts hats, scarves and pets on
// either version of the seal.

// ── Sausage blink timer ───────────────────────────────────────
// The lids are part of the live seal (see liveSealMarkup). One timer blinks
// every copy that is on the page; now and then he blinks twice.
const BLINK_MS = 130;
function startBlinkTimer() {
  const shut = on => document.querySelectorAll(".seal-lids")
    .forEach(el => el.classList.toggle("shut", on));
  const once = () => { shut(true); setTimeout(() => shut(false), BLINK_MS); };
  const blink = () => {
    if (!document.hidden && !prefersLessMotion()) {
      once();
      if (Math.random() < .25) setTimeout(once, BLINK_MS * 2.5);
    }
    setTimeout(blink, 2600 + Math.random() * 3600);
  };
  setTimeout(blink, 1500 + Math.random() * 2000);
}

function prefersLessMotion() {
  return !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
}

// ── Seal reaction poses ───────────────────────────────────────
function sealPose(pose) {
  const el = document.querySelector(".seal-svg-wrap");
  if (!el) return;
  el.classList.remove("seal-idle","seal-happy","seal-victory");
  void el.offsetWidth; // reflow to restart animation
  if (pose === "happy")   { el.classList.add("seal-happy");   setTimeout(()=>{ el.classList.remove("seal-happy");   el.classList.add("seal-idle"); }, 1500); }
  if (pose === "victory") { el.classList.add("seal-victory"); setTimeout(()=>{ el.classList.remove("seal-victory"); el.classList.add("seal-idle"); }, 2800); }
  if (pose === "idle")    el.classList.add("seal-idle");
}

// ─── Seal reactions ───────────────────────────────────────────────────────────
// One timer per seal: with a loose setTimeout an earlier reaction ended a later
// one halfway, and the seal snapped back to rest.
const _reactTimers = {};
function react(type) {
  ["heroSeal","missionSeal","customSeal"].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.classList.remove("happy","sad","excited","victory","swim","surprised","thinking","wriggle");
    void el.offsetWidth;
    el.classList.add(type);
    clearTimeout(_reactTimers[id]);
    _reactTimers[id] = setTimeout(() => {
      el.classList.remove(type);
      el.classList.add(id === "missionSeal" ? "swim" : "idle");
    }, type === "victory" ? 1800 : 1100);
  });
  applySealLook();
}

// ─── SVG costume layer system ────────────────────────────────────────────────
// Which overlay symbols each shop item puts on the seal. An item can name more
// than one — the Guardian Cape is a crown plus a cape, and those ride different
// parts of the body, so they have to be placed independently.
const COSTUME_SYMBOLS = {
  pirate:       { parts:["costume-pirate"] },
  astronaut:    { parts:["costume-astronaut"] },
  king:         { parts:["costume-king"] },
  superhero:    { parts:["costume-superhero"] },
  telnyashka:   { parts:["costume-telnyashka"] },
  guardiancape: { parts:["costume-guardiancape","costume-guardiancrown"] },
  wizard:       { parts:["costume-wizard"] },
  sunny:        { parts:["accessory-sunny"] },
  scarf:        { parts:["accessory-scarf"] },
  goggles:      { parts:["accessory-goggles"] },
  bowtie:       { parts:["accessory-bowtie"] },
  pet:          { parts:["pet-fish"] },
  owlpet:       { parts:["pet-owl"] }
};

// ─── Seal rig ────────────────────────────────────────────────────────────────
// Every overlay symbol is drawn against the *v1* seal's anatomy, in the shared
// 260×220 frame. To hang the same art on a differently-posed seal we don't
// redraw it — we retarget it: each part declares which body landmark it belongs
// to, each seal version publishes where its landmarks are, and the part gets a
// similarity transform mapping one onto the other.
//
// An anchor is a circle: {x, y} is where the landmark sits, r is how big it is
// on that seal, so r sets the scale. Adding a future seal pose costs one entry
// here, not twelve redrawn symbols.
//
// v2's numbers come from its silhouette mask, measured in the 1254² art space
// and mapped through the same repack transform #sausage-body-v2 applies
// (p260 = p1254 * 0.2166 + t, t = (-18.05, -26.14)):
//   head   skull circle, crown of head y≈204 to chin y≈500 → (443,350) r 155
//   neck   collar line where the neck meets the chest       → (450,545) r 150
//   pet    clear floor to the right of the rear flippers    → (1080,955) r 90
// The `eyes` anchor exists because v2's eyes sit both closer together and
// higher on a smaller head than v1's — the one landmark that does NOT scale
// with the skull. Goggles (the only overlay worn *on* the eyes rather than on
// top of the head) hang off it; hats keep using `head`. r is half the
// eye-to-eye span, measured the same way on both seals so the ratio is a true
// scale. v2's eye centres come from rasterising #sausage-body-v2 and clustering
// the dark pixels: (52.1, 48.9) and (94.5, 53.8).
//
// `body` exists on v2 ONLY, and that is a fact about the art, not an omission.
// Measured as the largest circle that fits inside the silhouette (rasterised at
// 4x, distance transform, pick the maximum) — the same rule on both seals. On
// v2 it lands on the chest and flank, exactly where a vest goes. On v1 the same
// rule returns a circle sitting almost entirely on the FACE, because v1 is a
// sausage: its head and its body are one circle and it has no torso to dress.
// So a body-anchored garment cannot be retargeted between the seals — there is
// nowhere on v1 to put it. Parts anchored here are skipped when a seal without
// the anchor is active; see overlayFitsSeal.
const SEAL_RIG = {
  v1: {
    head: { x:  90, y:  90, r: 72 },
    eyes: { x:  87, y:  78, r: 25 },
    neck: { x:  90, y: 144, r: 40 },
    pet:  { x: 210, y: 165, r: 20 }
  },
  v2: {
    head: { x: 77.9,  y:  49.7, r: 33.6 },
    eyes: { x: 73.3,  y:  51.3, r: 21.2 },
    neck: { x: 79.4,  y:  91.9, r: 32.5 },
    body: { x: 109.5, y: 130.8, r: 51.4 },
    pet:  { x: 215.9, y: 180.7, r: 19.5 }
  }
};

// Body landmark each overlay symbol hangs off, plus its stacking order within
// the overlay group (low draws first). Capes go under their badge and crown;
// pets sit on top of everything since they're beside the seal, not on it.
//
// `k` is an optical correction on the retarget, and it only exists because v2
// shrank the head far more than the rest of the seal: the `head` anchor went
// from r 72 to r 33.6 (x0.47) while `neck` went 40 -> 32.5 (x0.81) and `pet`
// barely moved. A geometrically honest rescale therefore drops every hat to
// under half the size it was drawn at, and at the 92px the seal is shown at in
// the topbar a crown stops reading as a crown.
//
// The part is scaled about the **top of its anchor circle**, not the centre.
// That distinction is the whole trick: scaling a hat about the centre of the
// skull pushes it up and away, and at k 1.2 it visibly floats off the head.
// Seating it at the crown of the skull instead grows it outward and sideways
// while its brim stays put, which is how a bigger hat actually sits.
//
// Left off, `k` means 1 — an honest rescale — which is what everything at
// neck/eyes/pet scale wants. Only head-anchored art carries a correction, and
// the astronaut's is smaller than the hats' because its ring wraps the face
// rather than sitting on the skull, so it has less room to grow upward.
//
// The correction belongs to the retarget, not to the art, so it is NOT applied
// when the active seal is the one the part was drawn for. See overlayTransform.
//
// `authored` names the seal the art was drawn against, and defaults to "v1"
// because everything from the original shop was. New art is drawn for the seal
// that actually ships, so it says "v2" and needs neither a retarget nor a `k`.
//
// `rides:"head"` puts the part in the live seal's head group, so it turns with
// the head. Head and eyes parts always do; at the neck, what is wound around it
// (scarf, bow tie) does and what hangs down the back (capes) does not.
const OVERLAY_PARTS = {
  "costume-telnyashka":    { anchor:"body", z:  5, authored:"v2" },
  "costume-superhero":     { anchor:"neck", z: 10 },
  "costume-guardiancape":  { anchor:"neck", z: 10 },
  "accessory-scarf":       { anchor:"neck", z: 20, rides:"head" },
  "accessory-bowtie":      { anchor:"neck", z: 20, rides:"head" },
  "costume-pirate":        { anchor:"head", z: 30, k: 1.3 },
  "costume-king":          { anchor:"head", z: 30, k: 1.3 },
  "costume-wizard":        { anchor:"head", z: 30, k: 1.3 },
  "accessory-sunny":       { anchor:"head", z: 30, k: 1.3 },
  "costume-guardiancrown": { anchor:"head", z: 30, k: 1.3 },
  "costume-astronaut":     { anchor:"head", z: 40, k: 1.2 },
  "accessory-goggles":     { anchor:"eyes", z: 40 },
  "pet-fish":              { anchor:"pet",  z: 50 },
  "pet-owl":               { anchor:"pet",  z: 50 }
};

// Which seal art is live. Set once at boot from the USE_SEAL_V2 flag.
let sealArtVersion = "v1";

// Point the game's single art reference at the chosen seal. Everything draws
// through #sausage-body, including the rescue overlay and the ice-slide seal
// that the scripts build at runtime, so this one href covers all of them.
function setSealArt(version) {
  sealArtVersion = SEAL_RIG[version] ? version : "v1";
  const ref = $("sealArtRef");
  if (ref) ref.setAttribute("href", "#sausage-body-" + sealArtVersion);
  if (sealArtVersion === "v2") LIVE_SEALS.forEach(bringToLife);
}

// ─── The live seal ───────────────────────────────────────────────────────────
// The three big seals are drawn as two halves of the same art, #sausage-torso
// and #sausage-head (index.html), so the head can turn. The cut runs along a
// circle and the head turns about that circle's centre (.seal-head in
// styles.css), so the cut slides along itself and never opens. v1 has no neck
// to cut at and stays one still picture.
const LIVE_SEALS = ["heroSeal", "missionSeal", "customSeal"];

// Two stacked <svg> elements, not two groups of one: a browser moves a whole
// element as a ready picture but redraws a moving group on every frame.
const LIVE_SEAL_MARKUP = `<div class="seal-live" aria-hidden="true">
  <svg class="seal-torso" viewBox="0 0 260 220"><use href="#sausage-torso"/><g class="seal-wear-torso"></g></svg>
  <svg class="seal-head" viewBox="0 0 260 220"><use href="#sausage-head"/>
    <g class="seal-lids"><use href="#sausage-lids"/></g><g class="seal-wear-head"></g></svg>
</div>`;

// The plain <svg> of index.html becomes a <div> with the same id, classes and
// label, so reactions and page styles find it as before.
function bringToLife(id) {
  const svg = $(id);
  const wear = $(id + "Overlays");
  if (!svg?.replaceWith || !wear || svg.querySelector(".seal-live") || svg.tagName === "DIV") return;
  const box = document.createElement("div");
  for (const { name, value } of [...svg.attributes]) if (name !== "viewBox") box.setAttribute(name, value);
  if (svg.hasAttribute("aria-label")) box.setAttribute("role", "img");
  box.classList.add("seal-box");
  box.innerHTML = LIVE_SEAL_MARKUP + `<svg hidden></svg>`;
  svg.replaceWith(box);
  box.lastElementChild.appendChild(wear);
}

function ridesHead(symbol) {
  const part = OVERLAY_PARTS[symbol];
  return part.rides === "head" || part.anchor === "head" || part.anchor === "eyes";
}

// Similarity transform taking a part from the pose it was drawn for (v1) to
// where it belongs on the active seal. Identity when v1 is active.
//
// Composing the honest fit with an optical scale about the crown of the anchor
// circle collapses back into one translate/scale/translate, because both are
// similarities: the total scale is fit*k, and the only thing k changes in the
// translation is a downward nudge of (k-1)*to.r that keeps the crown fixed.
// So the top of the v1 anchor circle always lands on the top of the target's —
// that is the invariant the rig test checks, and it holds for every k.
function overlayTransform(symbol) {
  const part = OVERLAY_PARTS[symbol];
  if (!part) return null;
  const from = (SEAL_RIG[part.authored || "v1"] || SEAL_RIG.v1)[part.anchor];
  const to   = (SEAL_RIG[sealArtVersion] || SEAL_RIG.v1)[part.anchor];
  if (!from || !to) return null;
  const fit = to.r / from.r;
  // No retarget happening: the art is already in the right pose, and the
  // optical correction has nothing to correct.
  if (fit === 1 && to.x === from.x && to.y === from.y) return null;
  const k = part.k || 1;
  const scale = fit * k;
  const y = to.y + (k - 1) * to.r;
  return `translate(${+to.x.toFixed(2)},${+y.toFixed(2)}) scale(${+scale.toFixed(4)}) ` +
         `translate(${-from.x},${-from.y})`;
}

// P14: what the seal can wear at once.
//
// This used to be three type slots — costume / accessory / pet — one item
// apiece, with a zone check on top that took off anything sharing a region of
// the body. That made the common case wrong: Snow Goggles and the Star Scarf
// touch completely different parts of the seal, yet each knocked the other
// off simply because both are typed "accessory". Children read that as "I am
// only allowed one thing".
//
// The slots are now the body zones the art actually covers, so anything that
// does not physically overlap can be worn together — a hat, goggles, a scarf,
// a cape and a pet all at the same time. Only real collisions are still
// exclusive: two hats on one head, two things round the neck, two pets.
//
// An item lists every zone its art occupies. The Guardian Cape is a crown
// plus a cape, so it takes `head` and `back`; the astronaut helmet wraps the
// face as well as the skull, so goggles cannot go under it.
// "body" is deliberately absent while the Striped Shirt is unsold: the closet
// draws one chip per zone, so a zone with nothing to put in it would show a
// permanent empty "Body" slot the player can never fill. Re-add it together
// with the shop row.
const EQUIP_ZONES = ["head", "face", "neck", "back", "pet"];

const ITEM_ZONES = {
  pirate: ["head"], astronaut: ["head", "face"], king: ["head"], wizard: ["head"],
  sunny:  ["head"], guardiancape: ["head", "back"], superhero: ["back"],
  scarf:  ["neck"], bowtie: ["neck"], goggles: ["face"],
  telnyashka: ["body"],
  pet:    ["pet"],  owlpet: ["pet"]
};

function itemZones(item) {
  return (item && ITEM_ZONES[item.className]) || [];
}

// Worn right now? A multi-zone item is checked with `some` so a half-cleared
// save can still be taken off.
function isEquipped(item) {
  return itemZones(item).some(z => state.equipped[z] === item.id);
}

// Take an item off every zone it holds — not just the one being looked at, or
// the Guardian Cape would leave its crown behind when its cape came off.
function unequipItem(item) {
  EQUIP_ZONES.forEach(z => { if (state.equipped[z] === item.id) state.equipped[z] = null; });
}

// Equip an item, removing only what shares a body zone with it. Returns the
// items that had to come off (possibly none), so callers can say why.
function equipWithZoneCheck(item) {
  const zones = itemZones(item);
  const replaced = [];
  zones.forEach(zone => {
    const otherId = state.equipped[zone];
    if (otherId === null || otherId === undefined || otherId === item.id) return;
    const otherItem = shop.find(s => s.id === otherId);
    if (!otherItem) { state.equipped[zone] = null; return; }
    if (!replaced.includes(otherItem)) replaced.push(otherItem);
    unequipItem(otherItem);
  });
  zones.forEach(zone => { state.equipped[zone] = item.id; });
  return replaced;
}

// Puts items on in order. An id the shop no longer has, or one whose zone is
// already taken, is dropped rather than left dangling.
function placeOutfit(ids) {
  const out = {};
  EQUIP_ZONES.forEach(z => { out[z] = null; });
  ids.forEach(id => {
    if (id === null || id === undefined) return;
    const item = shop.find(s => s.id === id);
    const zones = itemZones(item);
    if (!zones.length) return;
    if (zones.some(z => out[z] !== null && out[z] !== item.id)) return;
    zones.forEach(z => { out[z] = item.id; });
  });
  return out;
}

// The final check of a saved outfit. The older shape, keyed by item type, is
// rewritten by MIGRATIONS before it gets here.
function normalizeEquipped(raw) {
  return placeOutfit(isPlainObject(raw) ? EQUIP_ZONES.map(z => raw[z]) : []);
}

// Collect the overlay symbols the equipped items call for, in draw order.
// Exported shape is a plain array of symbol ids so it can be asserted on
// without a DOM.
function equippedOverlayParts() {
  const parts = [];
  Object.values(state.equipped || {}).forEach(itemId => {
    if (itemId === null || itemId === undefined) return;
    const item = shop.find(s => s.id === itemId);
    if (!item) return;
    const mapping = COSTUME_SYMBOLS[item.className];
    if (!mapping) return;
    mapping.parts.forEach(sym => {
      if (OVERLAY_PARTS[sym] && !parts.includes(sym)) parts.push(sym);
    });
  });
  return parts.filter(overlayFitsSeal)
              .sort((a, b) => OVERLAY_PARTS[a].z - OVERLAY_PARTS[b].z);
}

// Can this part be placed on the seal that is live? Not every landmark exists
// on every seal — v1 has no torso — and a part whose anchor is missing has
// nowhere to go. Dropping it is the honest answer: drawing it untransformed
// would land a vest on a face. The item stays owned and equipped, it simply
// isn't visible on a seal that cannot wear it.
function overlayFitsSeal(symbol) {
  const part = OVERLAY_PARTS[symbol];
  if (!part) return false;
  const rig = SEAL_RIG[sealArtVersion] || SEAL_RIG.v1;
  return !!rig[part.anchor] && !!(SEAL_RIG[part.authored || "v1"] || {})[part.anchor];
}

function fillWear(group, parts) {
  group.textContent = "";
  parts.forEach(sym => {
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#" + sym);
    const t = overlayTransform(sym);
    if (t) use.setAttribute("transform", t);
    group.appendChild(use);
  });
}

function applySealLook() {
  const parts = equippedOverlayParts();
  [...LIVE_SEALS, "travelSeal"].forEach(prefix => {
    const group = $(prefix + "Overlays");
    if (!group) return;
    // Always the full outfit: Fish Bay copies it from the mission seal. On a
    // live seal this group is hidden and the two below are what is seen.
    fillWear(group, parts);
    const live = $(prefix)?.querySelector?.(".seal-live");
    if (!live) return;
    fillWear(live.querySelector(".seal-wear-torso"), parts.filter(p => !ridesHead(p)));
    fillWear(live.querySelector(".seal-wear-head"),  parts.filter(ridesHead));
  });
}
