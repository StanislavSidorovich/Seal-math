// The row of sections along the bottom of an upright phone.
const fs = require("fs"), path = require("path");
const { createGame } = require("./harness");
const { check } = require("./lib");

const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const html = read("index.html");
const row = /<nav class="bottom-nav"[\s\S]*?<\/nav>/.exec(html)[0];
const views = [...row.matchAll(/data-view="(\w+)"/g)].map(m => m[1]);
check("bottom row: five sections", views.join() === "adventure,seal,town,album,rewards", views.join());
check("bottom row: Daily and Parents stay in the menu", !/data-view="(daily|parent)"/.test(row));

const g = createGame();
for (const key of [...row.matchAll(/data-i18n(?:-aria)?="(\w+)"/g)].map(m => m[1]).concat("gameShort"))
  for (const lang of ["en", "ru"]) check(`bottom row: "${key}" in ${lang}`, !!g.run(`STRINGS.${lang}.${key}`));
check("bottom row: the first button is not a second Map", g.run("STRINGS.ru.navHome") === "Главная" && g.run("STRINGS.en.navHome") === "Home");

const css = read("styles-mobile.css");
check("bottom row: upright phones only", /@media \(max-width: 560px\) and \(orientation: portrait\) \{/.test(css) &&
  /\.bottom-nav, \.mini-icon, \.mini-short \{ display: none; \}/.test(read("styles.css")));

// The tour points at the row where it is shown, at the menu's tabs elsewhere.
for (const [display, cls, menu] of [["grid", ".bnav-btn", false], ["none", ".tab", true]]) {
  const t = createGame();
  t.sandbox.getComputedStyle = t.sandbox.window.getComputedStyle = () => ({ display });
  let asked = "";
  t.documentStub.querySelector = sel => { asked = sel; return null; };
  const open = t.run("const s = tourStepsDef(); s[1].target(); s[1].openTabs");
  check(`tour: row ${display === "grid" ? "shown" : "hidden"}`, asked === `${cls}[data-view="seal"]` && open === menu, `${asked}, menu ${open}`);
}
