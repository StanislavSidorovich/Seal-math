// The shop and the closet (My Seal), with the item pictures.

function renderShop() {
  $("shopGrid").innerHTML = shop.filter(s => !s.earnedOnly).map(s => {
    const owned    = state.shop.includes(s.id);
    const equipped = isEquipped(s);
    const statusText = owned ? (equipped ? t("equippedOnSausage") : t("ownedEquipInMySeal")) : t("visibleReward");
    return `<article class="item-card">${costumeSvg(s.id)}<h3>${shopName(s)}</h3>
      <p>${statusText}</p>
      <div class="buy-row"><b>${coinsLabel(s.cost)}</b>
        <button data-shop="${s.id}" ${owned||state.coins<s.cost?"disabled":""} aria-label="${owned?t("owned"):(t("buy")+" "+shopName(s)+" — "+s.cost)}">${owned?t("owned"):t("buy")}</button>
      </div></article>`;
  }).join("");
  const shopGrid = $("shopGrid");
  if (shopGrid && !shopGrid.dataset.bound) {
    shopGrid.dataset.bound = "1";
    shopGrid.addEventListener("click", e => {
      const btn = e.target.closest("[data-shop]");
      if (btn && !btn.disabled) buyItem(Number(btn.dataset.shop));
    });
  }
}

function buyItem(id) {
  const item = shop[id];
  if (state.coins >= item.cost && !state.shop.includes(item.id)) {
    state.coins -= item.cost;
    state.shop.push(item.id);
    equipWithZoneCheck(item);
    playSound("coin");
    react("excited");
    toast(t("unlockedAndEquipped").replace("{name}", shopName(item)));
    checkAchievements();
    save();
    renderAll();
  }
}

// On a laptop the closet is a grid of tiles with one panel under it: the tile
// picked here is the one the panel talks about. Phones never see either.
let _closetPick = null;

function closetTileState(item) {
  if (isEquipped(item)) return `✓ ${t("wornNow")}`;
  if (state.shop.includes(item.id)) return t("inCloset");
  return item.earnedOnly ? `🏆 ${t("closetPrize")}` : coinsLabel(item.cost);
}

function renderClosetDetail() {
  const item = shop.find(s => s.id === _closetPick) || shop[0];
  const owned = state.shop.includes(item.id);
  const worn = isEquipped(item);
  const short = item.cost - state.coins;
  const text = owned ? `${t("wornOn")}: ${itemZones(item).map(z => t("zone_" + z)).join(" + ")}.`
    : item.earnedOnly ? t("earnedOnlyLocked")
    : `${t("costsCoins").replace("{cost}", coinsLabel(item.cost))} ${short > 0
        ? t("coinsShort").replace("{n}", coinsLabel(short)) : t("coinsEnough")}`;
  const act = owned ? (worn ? "off" : "on") : item.earnedOnly ? "map" : "buy";
  const label = { off: t("unequip"), on: t("equip"), map: t("toTheMap"), buy: t("toRewards") }[act];
  $("closetDetail").innerHTML = `${costumeSvg(item.id)}<div><h3>${shopName(item)}</h3><p>${text}</p></div>
    <button class="${act === "off" ? "secondary" : "primary"}" data-closet-act="${act}">${label}</button>`;
  document.querySelectorAll("[data-pick]").forEach(b =>
    b.setAttribute("aria-pressed", String(Number(b.dataset.pick) === item.id)));
}

function closetAction(act) {
  if (act === "map") { switchView("adventure"); return; }
  if (act === "buy") {
    const id = _closetPick;
    switchView("rewards");
    document.querySelector(`[data-shop="${id}"]`)?.closest(".item-card").scrollIntoView({ block: "center" });
    return;
  }
  toggleEquip(shop.find(s => s.id === _closetPick));
  document.querySelector("[data-closet-act]")?.focus();   // redrawn, so give the keyboard its place back
}

// S9: an item already worn comes off (back to bare Sausage for that zone).
function toggleEquip(item) {
  if (!item) return;
  if (isEquipped(item)) {
    unequipItem(item);
  } else {
    // P14: only the items sharing a zone come off, and the toast names
    // them — silently losing a hat you liked is what made this confusing.
    const replaced = equipWithZoneCheck(item);
    if (replaced.length) {
      const names = replaced.map(shopName).join(", ");
      toast(currentLang === "ru"
        ? `«${shopName(item)}» и «${names}» занимают одно место — теперь на Сосиске «${shopName(item)}».`
        : `${shopName(item)} and ${names} share the same spot — wearing ${shopName(item)} now.`);
    }
  }
  react("excited");
  save();
  renderCloset();
  applySealLook();
}

function renderCloset() {
  // P14: one chip per body zone, not per item type — several zones can be
  // filled at once. A two-zone item (the Guardian Cape) shows under both of
  // the zones it takes up, which is the honest answer to "why can't I also
  // wear a crown".
  const equippedItems = EQUIP_ZONES.map(zone => {
    const id = state.equipped[zone];
    return { zone, item: (id === null || id === undefined) ? null : shop.find(s => s.id === id) };
  });
  const zoneLabel = zone => t("zone_" + zone);

  // P14: the badge column that used to hang beside the preview said exactly
  // what the summary chips below say, and with five zones instead of three
  // slots it turned into a wall of text over the seal. Chips only now.

  // S6: Summary chips row — every zone, so an empty one reads as an invitation.
  const summaryHtml = `<div class="equipped-summary">${equippedItems.map(({zone,item}) =>
    item
      ? `<span class="equipped-summary-chip">${zoneLabel(zone)}: <b>${shopName(item)}</b></span>`
      : `<span class="equipped-summary-chip empty">${zoneLabel(zone)}: ${t("zoneEmpty")}</span>`
  ).join("")}</div>`;

  // Clear the pre-P14 badge column if an older render left one behind.
  const previewEl = document.querySelector(".seal-preview");
  if (previewEl) {
    const existing = previewEl.querySelector(".equipment-overlay");
    if (existing) existing.remove();
  }

  $("equippedList").innerHTML = summaryHtml;
  $("closetGrid").innerHTML   = shop.map(item => {
    const owned  = state.shop.includes(item.id);
    const active = isEquipped(item);
    const lockedText = item.earnedOnly ? t("earnedOnlyLocked") : t("buyInRewards").replace("{cost}", coinsLabel(item.cost, "coinAcc"));
    const wornOn = itemZones(item).map(zoneLabel).join(" + ");
    return `<article class="item-card ${owned?"":"locked"} ${active?"worn":""}">${costumeSvg(item.id)}<h3>${shopName(item)}</h3>
      <button class="tile-pick" data-pick="${item.id}" aria-label="${shopName(item)}, ${closetTileState(item)}"></button>
      <span class="tile-state" aria-hidden="true">${closetTileState(item)}</span>
      <p>${owned?`${t("wornOn")}: ${wornOn}`:lockedText}</p>
      <button class="equip-btn ${active?"active":""}" data-equip="${item.id}" ${owned?"":"disabled"} aria-label="${active?t("unequip"):t("equip")+" "+shopName(item)}">${active?t("unequip"):t("equip")}</button></article>`;
  }).join("");
  if (_closetPick === null) _closetPick = (shop.find(isEquipped) || shop[0]).id;
  renderClosetDetail();
  const closetGrid = $("closetGrid");
  if (closetGrid && !closetGrid.dataset.bound) {
    closetGrid.dataset.bound = "1";
    closetGrid.addEventListener("click", e => {
      const pick = e.target.closest("[data-pick]");
      if (pick) { _closetPick = Number(pick.dataset.pick); renderClosetDetail(); return; }
      const btn = e.target.closest("[data-equip]");
      if (btn && !btn.disabled) toggleEquip(shop[Number(btn.dataset.equip)]);
    });
    $("closetDetail").addEventListener("click", e => {
      const btn = e.target.closest("[data-closet-act]");
      if (btn) closetAction(btn.dataset.closetAct);
    });
  }
}

// Where each thing lies on the seal's 260×220 canvas (x, y, width, height): the
// picture in a card is the very drawing Sausage wears, cut out of its place. A cape
// goes without its neck strap (--strap), the Guardian crown comes down beside it.
const ICON_BOX = {
  pirate: "24 -45 118 118", astronaut: "4 -28 154 154", king: "31 -41 104 104",
  superhero: "100 57 134 134", sunny: "24 -45 118 118", scarf: "32 66 105 105",
  goggles: "30 3 97 97", pet: "182 162 64 64", guardiancape: "97 30 138 138",
  wizard: "24 -47 118 118", bowtie: "38 61 88 88", owlpet: "186 159 62 62"
};

function costumeSvg(i) {
  const cls = shop[i]?.className;
  return `<svg viewBox="${ICON_BOX[cls]}" style="--strap:hidden" aria-hidden="true">${COSTUME_SYMBOLS[cls].parts.map(p =>
    `<use href="#${p}" width="260" height="220"${p === "costume-guardiancrown" ? ` transform="translate(100 47) scale(.8)"` : ""}/>`).join("")}</svg>`;
}
