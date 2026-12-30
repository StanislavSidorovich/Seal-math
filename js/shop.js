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
    toast(`${shopName(item)} ${t("unlockedAndEquipped")}`);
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

function costumeSvg(i) {
  const item = shop[i];
  const cls  = item ? item.className : null;

  // Shared seal-face base (head, eyes, mouth, body shadow)
  const face = `<ellipse cx="60" cy="64" rx="40" ry="28" fill="#f8fcff"/><circle cx="48" cy="57" r="5" fill="#26364a"/><circle cx="72" cy="57" r="5" fill="#26364a"/><path d="M54 68c4 4 8 4 12 0" fill="none" stroke="#7890a4" stroke-width="4" stroke-linecap="round"/>`;
  const body = `<ellipse cx="60" cy="96" rx="44" ry="7" fill="#bcecf8"/>`;

  // Item-specific overlay, drawn to match the shape of its real in-game costume/accessory/pet
  let overlay = "";
  switch (cls) {
    case "pirate": // black tricorn hat + skull badge
      overlay = `<path d="M28 38h64l-9 19H38z" fill="#18182a"/><ellipse cx="60" cy="38" rx="34" ry="6" fill="#18182a"/><circle cx="60" cy="27" r="7" fill="#f0ede0"/><circle cx="57" cy="25" r="1.6" fill="#18182a"/><circle cx="63" cy="25" r="1.6" fill="#18182a"/><path d="M56 30h8" stroke="#18182a" stroke-width="1.3" stroke-linecap="round"/>`;
      break;
    case "astronaut": // helmet ring + control buttons
      overlay = `<ellipse cx="60" cy="58" rx="46" ry="38" fill="none" stroke="#d0eeff" stroke-width="6" opacity="0.85"/><ellipse cx="60" cy="58" rx="40" ry="32" fill="rgba(160,220,255,0.18)"/><rect x="98" y="48" width="11" height="8" rx="3" fill="#ff7b7b"/><rect x="98" y="60" width="11" height="8" rx="3" fill="#4fd6a8"/><rect x="11" y="48" width="11" height="8" rx="3" fill="#ffd45a"/>`;
      break;
    case "king": // crown with gems
      overlay = `<rect x="40" y="29" width="40" height="7" rx="2" fill="#e8a820" stroke="#c88010" stroke-width="1"/><polygon points="40,29 46,17 52,29" fill="#ffd45a" stroke="#c88010" stroke-width="1"/><polygon points="54,29 60,15 66,29" fill="#ffd45a" stroke="#c88010" stroke-width="1"/><polygon points="68,29 74,17 80,29" fill="#ffd45a" stroke="#c88010" stroke-width="1"/><circle cx="60" cy="18" r="3" fill="#ff6080"/><circle cx="46" cy="19" r="2" fill="#60c8ff"/><circle cx="74" cy="19" r="2" fill="#80e860"/>`;
      break;
    case "superhero": // cape (drawn behind face) + S badge on chest
      overlay = { before: `<path d="M38 72 Q21 96 25 116 Q46 105 60 109 Q74 105 95 116 Q99 96 82 72 Q71 84 60 86 Q49 84 38 72Z" fill="#e02020"/>`,
                  after:  `<circle cx="60" cy="90" r="9" fill="#ffd45a" stroke="#c8a020" stroke-width="1.4"/><text x="60" y="94" text-anchor="middle" font-size="10" font-weight="900" fill="#c01010">S</text>` };
      break;
    case "guardiancape": // icy crown + cape — exclusive Guardian Cape reward
      overlay = { before: `<path d="M38 72 Q21 96 25 116 Q46 105 60 109 Q74 105 95 116 Q99 96 82 72 Q71 84 60 86 Q49 84 38 72Z" fill="#17869f"/>`,
                  after:  `<rect x="40" y="29" width="40" height="7" rx="2" fill="#bdf3ea" stroke="#1a9b7a" stroke-width="1"/><polygon points="40,29 46,17 52,29" fill="#e8fffb" stroke="#1a9b7a" stroke-width="1"/><polygon points="54,29 60,15 66,29" fill="#e8fffb" stroke="#1a9b7a" stroke-width="1"/><polygon points="68,29 74,17 80,29" fill="#e8fffb" stroke="#1a9b7a" stroke-width="1"/><circle cx="60" cy="18" r="3" fill="#2dd6a6"/><circle cx="46" cy="19" r="2" fill="#60c8ff"/><circle cx="74" cy="19" r="2" fill="#60c8ff"/><circle cx="60" cy="90" r="9" fill="#fff8b8" stroke="#2dd6a6" stroke-width="1.4"/><text x="60" y="94" text-anchor="middle" font-size="10" font-weight="900" fill="#17869f">★</text>` };
      break;
    case "sunny": // wide-brim sun hat
      overlay = `<ellipse cx="60" cy="37" rx="34" ry="6" fill="#ffd45a"/><path d="M46 37 Q47 25 60 23 Q73 25 74 37Z" fill="#ffd45a"/><path d="M48 35 Q49 27 60 26 Q71 27 72 35Z" fill="#ffb820"/><path d="M48 37 Q60 34 72 37" fill="none" stroke="#e84040" stroke-width="2" stroke-linecap="round"/>`;
      break;
    case "scarf": // star scarf around the neck
      overlay = `<path d="M37 85 Q60 79 83 85 Q84 93 83 96 Q60 91 37 96 Q36 93 37 85Z" fill="#7858d8"/><path d="M37 85 Q29 99 34 114" fill="none" stroke="#7858d8" stroke-width="6" stroke-linecap="round"/><text x="50" y="92" font-size="8" fill="#ffd45a">★</text><text x="59" y="89" font-size="7" fill="#ffd45a">★</text><text x="67" y="92" font-size="6" fill="#ffd45a">★</text>`;
      break;
    case "goggles": // snow goggles over the eyes
      overlay = `<path d="M40 53 Q33 49 28 52" fill="none" stroke="#444" stroke-width="2" stroke-linecap="round"/><path d="M80 53 Q87 49 92 52" fill="none" stroke="#444" stroke-width="2" stroke-linecap="round"/><rect x="39" y="49" width="19" height="14" rx="6" fill="#00b8d8" opacity="0.8"/><rect x="62" y="49" width="19" height="14" rx="6" fill="#00b8d8" opacity="0.8"/><rect x="57" y="53" width="6" height="5" rx="2" fill="#335"/>`;
      break;
    case "pet": // tiny fish swimming alongside
      overlay = `<ellipse cx="97" cy="92" rx="14" ry="9" fill="#ffb840"/><path d="M111 92 Q120 86 120 92 Q120 98 111 92Z" fill="#ffb840"/><circle cx="89" cy="89" r="2" fill="#1a1a2e"/><path d="M93 95 Q96 98 99 95" fill="none" stroke="#c07020" stroke-width="1" stroke-linecap="round"/>`;
      break;
    case "wizard": // pointed wizard hat with star
      overlay = `<ellipse cx="60" cy="31" rx="32" ry="6" fill="#3a2270"/><path d="M40 31 Q45 18 60 14 Q75 18 80 31Z" fill="#5b3aa0"/><path d="M43 29 Q48 19 60 16 Q72 19 77 29Z" fill="#6f4bc0"/><path d="M44 30 Q60 27 76 30" fill="none" stroke="#ffd45a" stroke-width="2" stroke-linecap="round"/><text x="55" y="24" font-size="7" fill="#ffd45a">★</text>`;
      break;
    case "bowtie": // bow tie at the neck
      overlay = `<path d="M60 90 L46 84 Q43 90 46 96 L60 90Z" fill="#e0405a"/><path d="M60 90 L74 84 Q77 90 74 96 L60 90Z" fill="#e0405a"/><circle cx="60" cy="90" r="5" fill="#b82c44"/>`;
      break;
    case "owlpet": // tiny snow owl friend
      overlay = `<ellipse cx="98" cy="88" rx="11" ry="13" fill="#f4f8fb" stroke="#cfe0ea" stroke-width="1.5"/><circle cx="94" cy="84" r="3.5" fill="#fff"/><circle cx="102" cy="84" r="3.5" fill="#fff"/><circle cx="94" cy="84" r="1.8" fill="#1a1a2e"/><circle cx="102" cy="84" r="1.8" fill="#1a1a2e"/><path d="M97 88 L100 88 L98.5 90Z" fill="#ffb840"/>`;
      break;
    default:
      overlay = `<ellipse cx="60" cy="30" r="10" fill="#27c7de"/>`;
  }

  const before = typeof overlay === "object" ? overlay.before : "";
  const after  = typeof overlay === "object" ? overlay.after  : overlay;
  return `<svg viewBox="0 0 120 110" aria-hidden="true">${before}${face}${after}${body}</svg>`;
}
