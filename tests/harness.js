// Loads the REAL game scripts inside a Node vm with a stubbed browser, so the
// tests exercise the exact code that ships — not a re-implementation. A wrong
// answer from a generator is invisible until a child hits it.
//
// The files and their order come from index.html. A file missing from the page,
// or listed too early, throws here just as it would in the browser, and nothing
// is swallowed: the stub is complete enough for init() to run to its end.

const vm = require("vm");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PAGE = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const FISHBAY = "js/fishbay.js";
// Every local script of the page in load order, the prototype aside.
const SCRIPTS = [...PAGE.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]).filter(f => f !== FISHBAY);
const compiled = new Map();
function script(file) {
  if (!compiled.has(file)) compiled.set(file, new vm.Script(fs.readFileSync(path.join(ROOT, file), "utf8"), { filename: file }));
  return compiled.get(file);
}

function makeElement() {
  const el = {
    style: {}, dataset: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, getAttribute() { return null; },
    removeAttribute() {}, appendChild(c) { return c; }, prepend() {}, insertAdjacentElement() {}, setAttributeNS() {}, scrollIntoView() {}, removeChild() {}, remove() {}, focus() {}, blur() {}, click() {},
    querySelector() { return makeElement(); }, querySelectorAll() { return []; },
    getBoundingClientRect() { return { width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 }; },
    cloneNode() { return makeElement(); },
    animate() { return { finished: Promise.resolve(), cancel() {}, onfinish: null }; },
    textContent: "", innerHTML: "", innerText: "",
    disabled: false, hidden: false, value: "", placeholder: "",
  };
  return el;
}

// opts.fishbay also loads js/fishbay.js, last, as index.html does;
// opts.search is the page's query string;
// opts.scripts replaces the list of files (tests of the list itself).
function createGame(opts = {}) {
  const lsStore = {};
  const localStorage = {
    getItem: k => (Object.prototype.hasOwnProperty.call(lsStore, k) ? lsStore[k] : null),
    setItem: (k, v) => { lsStore[k] = String(v); },
    removeItem: k => { delete lsStore[k]; },
    clear: () => { Object.keys(lsStore).forEach(k => delete lsStore[k]); },
    key: i => Object.keys(lsStore)[i] || null,
    get length() { return Object.keys(lsStore).length; },
  };

  const documentStub = {
    getElementById: () => makeElement(),
    querySelector: () => makeElement(),
    querySelectorAll: () => [],
    createElement: () => makeElement(), createElementNS: () => makeElement(),
    addEventListener() {}, removeEventListener() {},
    body: makeElement(), documentElement: makeElement(),
    readyState: "complete", hidden: false, visibilityState: "visible",
  };

  const windowStub = {
    addEventListener() {}, removeEventListener() {}, localStorage, scrollTo() {},
    innerWidth: 400, innerHeight: 800, devicePixelRatio: 1,
    requestAnimationFrame: cb => setTimeout(cb, 0), cancelAnimationFrame() {},
    navigator: { language: "en", vibrate() {} },
    matchMedia: () => ({ matches: false, addListener() {}, addEventListener() {} }),
    location: { href: "", search: opts.search || "" },
  };

  const sandbox = {
    window: windowStub, document: documentStub, localStorage,
    navigator: windowStub.navigator, console,
    Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Promise, Set, Map,
    setTimeout, clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: windowStub.requestAnimationFrame, cancelAnimationFrame() {},
    Audio: function () { return { play() { return Promise.resolve(); }, pause() {}, load() {}, addEventListener() {} }; },
    AudioContext: function () {
      return {
        resume() { return Promise.resolve(); },
        createGain() { return { connect() {}, gain: { value: 1 } }; },
        createOscillator() { return { connect() {}, start() {}, stop() {}, frequency: { value: 0 } }; },
        destination: {}, state: "running",
      };
    },
    matchMedia: windowStub.matchMedia,
    alert() {}, confirm() { return true; }, prompt() { return null; },
  };
  sandbox.window.window = sandbox.window;
  sandbox.global = sandbox;
  sandbox.self = sandbox;
  sandbox.documentStub = documentStub;

  vm.createContext(sandbox);

  for (const file of opts.scripts || SCRIPTS) script(file).runInContext(sandbox);
  if (opts.fishbay) script(FISHBAY).runInContext(sandbox);

  const run = expr => vm.runInContext(expr, sandbox);
  const setLang = lang => run(`currentLang = ${JSON.stringify(lang)};`);
  const setLevel = n => run(`state.level = ${Number(n)};`);

  return { sandbox, run, setLang, setLevel, makeElement, documentStub };
}

module.exports = { createGame, makeElement, SCRIPTS, FISHBAY, ROOT };
