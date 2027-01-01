// The current language, t(), applying a language to the page, and Russian
// grammar: case forms of names and counted nouns.

// ─── Word problem templates (P4) ─────────────────────────────────────────────
// Each entry: { make(a,b,char) → { text, answer, hint } }
// S9: RU name forms for the 9 mascots that can appear as `ch` in word
// problems. Nominative form is used as a sentence subject; genitive is
// used after "у" (possessive "X has..."), matching the declension style
// already established for these characters elsewhere in the game (e.g.
// "у Сосиски", "у Пипа", "у Нори" in the logic topic). Names that read
// as foreign loanwords in Russian (Nori, Bluebell, Pebble, Nova) stay
// indeclinable, same as already done for Nori/Pebble; native-sounding
// names (Сосиска, Пип, Миска, Тамбл) take regular Russian declension. The
// hero is a boy seal (Тюлень), so verbs about Сосиска are masculine.
const NAME_RU = {
  Sausage:          { nom:"Сосиска",       gen:"Сосиски" },
  Pip:              { nom:"Пип",           gen:"Пипа" },
  Nori:             { nom:"Нори",          gen:"Нори" },
  Bluebell:         { nom:"Блюбелл",       gen:"Блюбелл" },
  Pebble:           { nom:"Пебл",          gen:"Пебл" },
  "Professor Octo": { nom:"Профессор Окто",gen:"Профессора Окто" },
  Miska:            { nom:"Миска",         gen:"Миски" },
  Nova:             { nom:"Нова",          gen:"Нова" },
  Tumble:           { nom:"Тамбл",         gen:"Тамбла" },
  Wally:            { nom:"Уолли",         gen:"Уолли" },
  Frost:            { nom:"Фрост",         gen:"Фроста" },
  Octo:             { nom:"Окто",          gen:"Окто" },
};
// The friends who are girls: verbs and adjectives about them, and their own "I",
// are feminine. Everyone else is masculine.
const SHE_RU = ["Nori"];
function ruGender(name, he, she) { return SHE_RU.includes(name) ? she : he; }

// The name to show for a friend or character in the current language.
function charName(name) {
  return currentLang === "ru" && NAME_RU[name] ? NAME_RU[name].nom : name;
}

// Russian noun forms: after 1, after 2–4, after 5+.
const RU_NOUNS = {
  fish:["рыбка","рыбки","рыбок"], fishAcc:["рыбку","рыбки","рыбок"],
  coin:["монета","монеты","монет"], coinAcc:["монету","монеты","монет"], star:["звезда","звезды","звёзд"],
  penguin:["пингвин","пингвина","пингвинов"], snowball:["снежок","снежка","снежков"],
  seal:["тюлень","тюленя","тюленей"], box:["ящик","ящика","ящиков"],
  treasure:["сокровище","сокровища","сокровищ"], candle:["свеча","свечи","свечей"],
  time:["раз","раза","раз"], basket:["корзина","корзины","корзин"],
  boat:["лодка","лодки","лодок"], day:["день","дня","дней"],
  treat:["снежное угощение","снежных угощения","снежных угощений"],
  goldAcc:["золотую монету","золотые монеты","золотых монет"],
  stone:["камень","камня","камней"], piece:["штуку","штуки","штук"],
};
function ruForm(n, forms) {
  const mod10 = n % 10, mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
}
function ruN(n, noun) { return `${n} ${ruForm(n, RU_NOUNS[noun])}`; }
// A price, with its noun: "32 монеты" on a card, "за 21 монету" in a sentence.
function coinsLabel(n, noun = "coin") {
  return currentLang === "ru" ? ruN(n, noun) : `${n} ${t("coins")}`;
}
function ruCh(ch, grammaticalCase) {
  const forms = NAME_RU[ch];
  return forms ? forms[grammaticalCase] : ch;
}

// Russian plural forms for "вопрос" (1 вопрос, 2 вопроса, 5 вопросов, 11 вопросов...)
function ruPluralQuestions(n) {
  const mod10 = n % 10, mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "вопрос";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return "вопроса";
  return "вопросов";
}

// Russian plural forms for "звезда" (1 звезда, 2 звезды, 5 звёзд).
function ruPluralStars(n) {
  const mod10 = n % 10, mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "звезда";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return "звезды";
  return "звёзд";
}

// The full "N questions remaining" HUD line. Single source of truth — the
// three call sites used to repeat the same isRu ternary, and every one of
// them printed the English plural unconditionally ("1 questions remaining",
// QA M-04) because only the Russian side had plural handling.
function questionsLeftLabel(n) {
  if (currentLang === "ru") {
    // Russian puts the verb first and agrees it with the number:
    // "остался 1 вопрос" / "осталось 2 вопроса" / "осталось 5 вопросов".
    const verb = (n % 10 === 1 && n % 100 !== 11) ? "остался" : "осталось";
    return `${verb} ${n} ${ruPluralQuestions(n)}`;
  }
  return `${n} ${n === 1 ? t("questionSingular") : t("questionPlural")} ${t("remainingWord")}`;
}

// App-level language default (used on the profile screen, before any profile
// is active, and to seed the language of the next new profile).
// Falls back to the device's own language on a first run rather than always
// starting in English — a Russian-speaking child opening the game for the
// first time should not have to find the language toggle before they can
// read anything. Only ever a DEFAULT: once anything is stored (which setLang
// does on the first explicit switch) the stored choice always wins.
function deviceLang() {
  try {
    const tags = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language || ""];
    for (const tag of tags) {
      const base = String(tag).toLowerCase().split("-")[0];
      if (base === "ru") return "ru";
      if (base === "en") return "en";
    }
  } catch {}
  return "en";
}

function getAppLang() {
  try { return localStorage.getItem(APP_LANG_KEY) || deviceLang(); } catch { return deviceLang(); }
}
function setAppLang(lang) {
  try { localStorage.setItem(APP_LANG_KEY, lang); } catch {}
}


// ═══════════════════════════════════════════════════════════════════════════
// S2: Internationalisation (EN / RU)
// ═══════════════════════════════════════════════════════════════════════════
// ── S2: Internationalisation — currentLang is set per-profile in init()
let currentLang = "en"; // will be overwritten by profile lang on launchGame()

function langLabel(lang) {
  if (lang === "ru")    return "RU";
  if (lang === "learn") return "📖";
  return "EN";
}

function t(key) {
  if (currentLang === "learn") {
    const en = STRINGS.en[key] || key;
    const ru = STRINGS.ru[key] || "";
    if (ru && ru !== en) return en; // DOM will show bilingual via applyLearningMode
    return en;
  }
  return (STRINGS[currentLang] || STRINGS.en)[key] || STRINGS.en[key] || key;
}

// Learning mode bilingual wrapper — wraps text in a span with RU subtitle
function tLearn(key) {
  const en = STRINGS.en[key]  || key;
  const ru = STRINGS.ru[key]  || "";
  if (currentLang !== "learn") return t(key);
  if (!ru || ru === en) return en;
  return `${en}<span class="learn-ru">${ru}</span>`;
}

function setLang(lang) {
  currentLang = lang;
  // Also store on active profile
  const prof = getActiveProfile();
  if (prof) { prof.lang = lang; saveProfiles(profiles); }
  const btn = $("langBtn");
  if (btn) btn.textContent = langLabel(lang);
  applyLangToDOM();
  renderAll();
  if (_miniPicking) startMiniGame();   // the choosing screens are drawn by hand
  else if (_levelsFor) startRoundGame(_levelsFor);
}

function applyLangToDOM() {
  document.documentElement.lang = currentLang === "ru" ? "ru" : "en"; // css and screen readers
  document.body.classList.toggle("learning-mode", currentLang === "learn");

  // Update static tab labels
  document.querySelectorAll(".tab[data-view]").forEach(tab => {
    const map = {
      adventure: t("adventure"), seal: t("mysSeal"), town: t("town"),
      album: t("album"), rewards: t("rewards"), daily: t("daily"), parent: t("parent")
    };
    if (map[tab.dataset.view]) tab.textContent = map[tab.dataset.view];
  });
  // Update buttons that are static
  const btnMap = {
    miniGameLabel:     t("playBonus"),
    closeMiniBtn:      `← ${t("returnToMap")}`,
    skipMiniBtn:       `${t("miniSkip")} 🎮`,
    dailyBtn:          t("playDaily"),
    exportBtn:         t("exportCopy"),
    importBtn:         t("importProgress"),
    resetStatsBtn:     t("resetStats"),
    newAdventureBtn:   t("newAdventure"),
    resetAllBtn:       t("resetAll"),
    rewardClose:       t("keepExploring"),
    hintBtn:           t("showHint"),
  };
  Object.entries(btnMap).forEach(([id, label]) => {
    const el = $(id);
    if (el && !el.disabled) el.textContent = label;
  });

  // Learning mode: resource labels
  if (currentLang === "learn") {
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.dataset.i18n;
      const en = STRINGS.en[key] || key;
      const ru = STRINGS.ru[key] || "";
      el.innerHTML = ru ? `${en}<span class="learn-ru">${ru}</span>` : en;
    });
  } else {
    document.querySelectorAll("[data-i18n]").forEach(el => {
      el.textContent = t(el.dataset.i18n);
    });
  }

  // Screen-reader names and tooltips of static markup.
  document.querySelectorAll("[data-i18n-aria]").forEach(el => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
  document.querySelectorAll("[data-i18n-title]").forEach(el => {
    el.title = t(el.dataset.i18nTitle);
  });

  // Placeholders (input/textarea) — plain translation, no bilingual wrapping.
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
}
