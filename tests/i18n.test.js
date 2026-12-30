// Translation-coverage suite — the structural guard that makes "shipped an
// untranslated string" a test failure instead of a screenshot from a tester.
//
// Covers three failure modes that actually happened during development:
//   1. a STRINGS.en key with no STRINGS.ru counterpart
//   2. a RU data array (shop/daily/achievements/…) that drifted out of sync
//      with its EN source
//   3. code that hardcodes English literals in a place that should use t()
//      (spot-checked via the reward modal + language-aware topicLabel)

const { createGame, makeElement } = require("./harness");
const { check } = require("./lib");

const { sandbox, run, setLang, documentStub } = createGame();

const CYR = s => /[А-Яа-яЁё]/.test(s);
const LAT = s => /[A-Za-z]/.test(s);

// ── No key is written twice in one language ──────────────────────────────────
// An object literal silently keeps the last one, so the first text never shows.
{
  const source = require("fs").readFileSync(require("path").join(__dirname, "..", "js", "strings.js"), "utf8");
  // Comments go, string contents go: what is left has only the keys and braces.
  const bare = source.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g,
    m => m[0] === "/" ? "" : '""');
  const ruAt = bare.search(/\bru\s*:\s*\{/);
  for (const [lang, part] of [["en", bare.slice(bare.search(/\ben\s*:\s*\{/), ruAt)], ["ru", bare.slice(ruAt)]]) {
    const keys = [...part.matchAll(/(\w+)\s*:/g)].map(m => m[1]).slice(1);   // the first is "en" / "ru" itself
    const twice = [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i))];
    check(`STRINGS.${lang}: no duplicate keys`, twice.length === 0, twice.join(", "));
    check(`STRINGS.${lang}: the duplicate check sees every key`, new Set(keys).size === createGame().run(`Object.keys(STRINGS.${lang}).length`));
  }
}

// ── 1. STRINGS key coverage: every en key exists in ru ──────────────────────
{
  const enKeys = run("Object.keys(STRINGS.en)");
  const ruHas = run("(function(){const o={};for(const k of Object.keys(STRINGS.ru))o[k]=true;return o;})()");
  const missing = enKeys.filter(k => !ruHas[k]);
  check("STRINGS coverage: every en key exists in ru", missing.length === 0, `missing in ru: ${missing.join(", ")}`);
}

// ── 1b. Every key the code asks for by name exists in both languages ────────
{
  const fs = require("fs"), dir = require("path").join(__dirname, "..", "js");
  const asked = [...new Set(fs.readdirSync(dir).flatMap(f => [...fs.readFileSync(require("path").join(dir, f), "utf8").matchAll(/\bt\("(\w+)"\)/g)].map(m => m[1])))];
  for (const lang of ["en", "ru"]) {
    const has = new Set(run(`Object.keys(STRINGS.${lang})`)), none = asked.filter(k => !has.has(k));
    check(`STRINGS.${lang} has every key used by t("…")`, asked.length > 100 && none.length === 0, none.join(", "));
  }
}

// ── 2. RU data-array coverage ───────────────────────────────────────────────
{
  const pairs = [
    ["shopNamesRu", "shop.length"],
    ["dailyNarrativesRu", "dailyNarratives.length"],
    ["achievementNamesRu", "achievementNames.length"],
    ["animalSpeciesRu", "animals.length"],
    ["animalFactRu", "animals.length"],
  ];
  for (const [ruArr, enLenExpr] of pairs) {
    const ruLen = run(`${ruArr}.length`);
    const enLen = run(enLenExpr);
    check(`${ruArr} covers its EN source`, ruLen === enLen, `${ruLen} vs ${enLen}`);
    check(`${ruArr} all Cyrillic`, run(`${ruArr}.every(s=>/[А-Яа-яЁё]/.test(s))`) === true);
  }
  const specialsCovered = run("dailySpecialNames.every(n => DAILY_SPECIAL_NAMES_RU[n] && /[А-Яа-яЁё]/.test(DAILY_SPECIAL_NAMES_RU[n]) && DAILY_SPECIAL_ICONS[n])");
  check("every daily special has RU name + icon", specialsCovered === true);
}

// ── 3. topicLabel is language-aware ─────────────────────────────────────────
{
  const topics = ["add10", "add20", "sub20", "add100", "sub100", "carryBorrow", "multiply", "divide",
    "missing", "patterns", "logic", "equations", "word", "add3", "brackets", "orderOfOps", "fractions",
    "twoStep", "advEquations", "reverseMul", "fracCompare"];
  for (const tp of topics) {
    setLang("ru");
    check(`topicLabel RU "${tp}" is Cyrillic`, CYR(run(`topicLabel(${JSON.stringify(tp)})`)));
    setLang("en");
    const en = run(`topicLabel(${JSON.stringify(tp)})`);
    check(`topicLabel EN "${tp}" is Latin only`, LAT(en) && !CYR(en), en);
  }
}

// ── 4. RU generator output carries no leftover English words ────────────────
{
  setLang("ru");
  // "x" is a legit algebra variable; check for whole English *words* only.
  const EN_WORDS = /\b(Count|Make|Add|Subtract|Multiply|Divide|Line|Find|Work|Brackets|Half|quarter|third|means|then|first|groups|equal|number|adds|forward|back|Think|Together|Total|Each|Sausage|penguins|fish|snowballs|crates|coins)\b/i;
  const topics = ["add10", "add20", "sub20", "multiply", "divide", "twoStep", "fracCompare", "advEquations", "reverseMul", "word", "patterns", "logic", "fractions"];
  for (const tp of topics) {
    run("state.level = 8;");
    let leaked = null;
    for (let i = 0; i < 60 && !leaked; i++) {
      const p = run(`generateProblem(${JSON.stringify(tp)})`);
      if (EN_WORDS.test(p.text) || EN_WORDS.test(p.hint)) leaked = `${p.text} | ${p.hint}`;
    }
    check(`RU ${tp}: no leftover English words`, !leaked, leaked || "");
  }
}

// ── 5. Reward modal is fully localized (spot check of a t()-driven surface) ─
{
  run("trip = trip || {}; trip.needed = 5; trip.daily = false;");
  run("playRescueAnimation = (animal, onDone) => onDone();");
  const building = run("buildings[1]"); // Маяк / Lighthouse
  const animal = run("animals[0]");     // Тюленёнок / Baby seal

  const captured = {};
  documentStub.getElementById = id => {
    const el = makeElement();
    if (id === "rewardTitle") Object.defineProperty(el, "textContent", { set(v) { captured.title = v; }, get() { return captured.title || ""; } });
    if (id === "rewardText")  Object.defineProperty(el, "innerHTML", { set(v) { captured.body = v; }, get() { return captured.body || ""; } });
    return el;
  };
  run("trip.earned = { fish:21, coins:12, stars:5 };");
  const grab = (lang, kind) => {
    setLang(lang);
    captured.title = ""; captured.body = "";
    if (kind === "building") sandbox.showReward(null, building, false);
    else if (kind === "animal") sandbox.showReward(animal, null, false);
    else sandbox.showReward(null, null, true);
    return { title: captured.title, body: captured.body };
  };

  let r = grab("ru", "building");
  check("reward RU building: title 'Миссия выполнена!'", r.title === "Миссия выполнена!", r.title);
  check("reward RU building: рыбок/монет/звёзд", /\+21 рыбка/.test(r.body) && /\+12 монет/.test(r.body) && /\+5 звёзд/.test(r.body), r.body);
  check("reward RU building: no English fish/coins/stars", !/\bfish\b|\bcoins\b|\bstars\b/.test(r.body), r.body);
  check("reward RU building: 'построено: Маяк'", /построено: Маяк/.test(r.body), r.body);

  r = grab("en", "building");
  check("reward EN building: title 'Mission Complete!'", r.title === "Mission Complete!", r.title);
  check("reward EN building: 'built Lighthouse'", /built: Lighthouse/.test(r.body), r.body);
}

// ── 6. SMART_HINTS_RU covers every SMART_HINTS topic, fully Cyrillic ────────
{
  const topics = run("Object.keys(SMART_HINTS)");
  const ruHas = run("(function(){const o={};for(const k of Object.keys(SMART_HINTS_RU))o[k]=true;return o;})()");
  const missing = topics.filter(k => !ruHas[k]);
  check("SMART_HINTS_RU covers every SMART_HINTS topic", missing.length === 0, `missing: ${missing.join(", ")}`);
  for (const tp of topics) {
    const hint = run(`SMART_HINTS_RU[${JSON.stringify(tp)}]`);
    if (!hint) continue;
    check(`SMART_HINTS_RU "${tp}" title is Cyrillic`, CYR(hint.title), hint.title);
    check(`SMART_HINTS_RU "${tp}" text is Cyrillic`, CYR(hint.text), hint.text);
  }
  setLang("ru");
  check("smartHintsFor('multiply') is RU", run(`smartHintsFor("multiply").title`) === run(`SMART_HINTS_RU.multiply.title`));
  setLang("en");
  check("smartHintsFor('multiply') is EN", run(`smartHintsFor("multiply").title`) === run(`SMART_HINTS.multiply.title`));
}
