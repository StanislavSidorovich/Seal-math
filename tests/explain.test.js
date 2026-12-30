// The pictures after a mistake (js/explain.js): over thousands of real problems
// of every topic the drawn things add up to the right answer, the hint does not
// give it away, every sum under a picture is true. Then the return queue.

const { createGame } = require("./harness");
const { check } = require("./lib");

const { run, setLang } = createGame();
const TOPICS = run("Object.keys(defaultState().topics)");

// A line such as "x = 12 − 5 = 7" or "15 + 8 = 23": every side must be equal.
const value = s => /^[\d+×÷−\s().]+$/.test(s) ? Function(`return ${s.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")}`)() : null;
function sumIsTrue(eq) {
  if (!eq || /[<>½⅓⅔¼¾⅕⅗/]/.test(eq)) return true;
  const sides = eq.split("=").map(s => s.trim()).filter(s => s !== "x").map(value);
  return sides.length > 0 && sides.every(v => v !== null && Math.abs(v - sides[0]) < 1e-9);
}
const texts = s => s.items.filter(i => i.p.txt !== undefined && i.k !== "ten" && !i.unit && i.o > 0).map(i => String(i.p.txt).replace(/^[+×−]/, ""));

const kinds = {}, slips = new Set();
for (const lang of ["ru", "en"]) {
  setLang(lang);
  for (const level of [1, 5, 7, 12]) {
    run(`state.level = ${level}`);
    for (const topic of TOPICS) {
      // Accuracy moves the size of the numbers: try the easy and the hard end.
      for (const [correct, wrong] of [[0, 0], [30, 0], [0, 9]]) {
        run(`state.topics[${JSON.stringify(topic)}] = { correct:${correct}, wrong:${wrong}, time:0, fast:0 }`);
        const bad = {}, note = (what, p, more) => { bad[what] ||= `${p.text} → ${p.answer} ${more || ""}`; };
        const cases = run(`Array.from({ length: 60 }, () => { const p = generateProblem(${JSON.stringify(topic)}); const m = Explain.modelOf(p);
          return { p, m, plan: Explain.plan(p), lines: m ? wrongAnswers(p).map(v => Explain.slipOf(m, v)) : [] }; })`);
        for (const { p, m, plan, lines } of cases) {
          if (!plan) {   // the generator sometimes gives away 12 out of 11
            if (!(topic === "twoStep" && p.about.tpl < 6 && p.about.nums[0] < p.about.nums[1])) note("has a picture", p);
            continue;
          }
          kinds[m.op] = (kinds[m.op] || 0) + 1;
          const steps = plan.steps, last = steps[steps.length - 1];
          if (steps.length < 2 || steps.length > 4) note("2 to 4 steps", p, steps.length);
          if (steps.some(s => !s.say || s.say.length > 75)) note("every step has a short line", p, steps.map(s => s.say).join(" | "));
          if (steps.some(s => /undefined|NaN/.test(JSON.stringify(s)))) note("nothing undefined", p);
          if (m.op === "cmp") {
            const len = r => last.items.filter(i => i.row === r).reduce((n, i) => n + i.v, 0), d = len(0) - len(1);
            if ((Math.abs(d) < 1e-9 ? 0 : d > 0 ? 1 : 2) !== p.answer) note("the drawing adds up to the answer", p, `${len(0)} ${len(1)}`);
          } else {
            const got = last.items.filter(i => i.ans).reduce((n, i) => n + i.v, 0);
            if (got !== p.answer) note("the drawing adds up to the answer", p, got);
            if (!texts(last).includes(String(p.answer)) && !last.eq.includes(`= ${p.answer}`) && !["max", "median"].includes(m.op)) note("the last step says the answer", p, last.eq);
          }
          for (const s of steps) {
            if (!sumIsTrue(s.eq)) note("every sum is true", p, s.eq);
            // Nothing lies outside the picture; what swims away may.
            const out = s.items.find(i => i.o > 0 && (i.x < 0 || i.x > 320 || i.y < 0 || i.y > 160 || Number.isNaN(i.x + i.y + i.s)));
            if (out) note("inside the frame", p, `${out.id} ${out.x},${out.y}`);
            if (new Set(s.items.map(i => i.id)).size !== s.items.length) note("no id twice", p);
          }
          // The hint: numbers the question itself names are no secret.
          const known = (p.text.match(/\d+/g) || []);
          const shown = texts(plan.hint).concat((plan.hint.eq || "").match(/\d+/g) || []);
          if (plan.hint.items.some(i => i.ans)) note("the hint marks no answer", p);
          if (m.op !== "cmp" && !known.includes(String(p.answer)) && shown.includes(String(p.answer))) note("the hint does not say the answer", p, shown.join());
          for (const line of lines) {
            if (typeof line !== "string") { note("slip is a line", p); continue; }
            if (line) slips.add(line);
            if (m.op !== "cmp" && !["max", "median"].includes(m.op) && (line.match(/\d+/g) || []).includes(String(p.answer))) note("the slip line does not say the answer", p, line);
            if (line.length > 75) note("slip is short", p, line);
          }
        }
        for (const what of ["has a picture", "2 to 4 steps", "every step has a short line", "nothing undefined", "the drawing adds up to the answer", "the last step says the answer",
          "every sum is true", "inside the frame", "no id twice", "the hint marks no answer", "the hint does not say the answer", "slip is a line", "the slip line does not say the answer", "slip is short"])
          check(`${lang} ${topic} L${level} ${correct}/${wrong}: ${what}`, !bad[what], bad[what]);
      }
    }
  }
}
check("every kind of picture was tried", Object.keys(kinds).length >= 27, Object.keys(kinds).join());
check("typical slips are named in both languages", [...slips].filter(s => /[а-я]/i.test(s)).length > 12 && [...slips].filter(s => /^[^а-я]+$/i.test(s)).length > 12, slips.size);

// A problem whose answer the model does not reproduce gets no picture.
check("a wrong model draws nothing", run(`Explain.plan({ topic:"add20", text:"8 + 5 = ?", answer:14 })`) === null);
check("unknown text draws nothing", run(`Explain.plan({ topic:"add20", text:"?", answer:1 })`) === null);

// ── A square grows row by row: every size the generator asks ─────────────────
for (const lang of ["ru", "en"]) for (let x = 3; x <= 8; x++) {
  setLang(lang);
  const { steps } = run(`Explain.plan({ topic:"equations", text:"x × x = ${x * x}", answer:${x} })`);
  const cells = s => s.items.filter(i => i.k === "cell").length, last = steps[steps.length - 1];
  check(`${lang} ${x} × ${x}: rows are added until it is a square`, steps.map(cells).join() === [0, x, x * (x - 1), x * x].join(), steps.map(cells).join());
  check(`${lang} ${x} × ${x}: the count beside the rows`, last.items.filter(i => /^c\d/.test(i.id)).map(i => +i.p.txt).join() === Array.from({ length: x }, (_, r) => (r + 1) * x).join());
}

// ── Typical slips ────────────────────────────────────────────────────────────
{
  setLang("en");
  const slip = (topic, text, answer, v) => run(`Explain.slipOf(Explain.modelOf({ topic:${JSON.stringify(topic)}, text:${JSON.stringify(text)}, answer:${answer} }), ${v})`);
  check("forgot the ten",           /ten/.test(slip("add100", "28 + 35 = ?", 63, 53)));
  check("borrowed ten kept",        /opened/.test(slip("sub100", "52 - 27 = ?", 25, 35)));
  check("added instead of times",   /multiply/.test(slip("multiply", "6 × 7 = ?", 42, 13)));
  check("off by one",               /close/.test(slip("add10", "3 + 4 = ?", 7, 8)));
  check("a far miss is not praised", slip("add10", "3 + 4 = ?", 7, 12) === "");
  check("digits swapped",           /digits/.test(slip("multiply", "6 × 7 = ?", 42, 24)));
  check("order of operations",      /first/.test(slip("orderOfOps", "2 + 3 × 4 = ?", 14, 20)));
}

// ── Coming back ──────────────────────────────────────────────────────────────
{
  const g = createGame();
  g.run(`currentLang = "ru"; state = defaultState();`);
  const miss = (topic, text, answer) => g.run(`Explain.missed({ topic:${JSON.stringify(topic)}, text:${JSON.stringify(text)}, answer:${answer} })`);
  const ask = n => g.run(`Array.from({ length:${n} }, () => Explain.comeBack())`);
  let gaps = new Set(), same = 0, next = 0, once = 0, kind = 0;
  const N = 200;
  for (let i = 0; i < N; i++) {
    g.run("state = defaultState(); Explain.newMission();");
    miss("carryBorrow", "28 + 35 = ?", 63);
    const here = ask(7), at = here.findIndex(Boolean);
    gaps.add(at + 1);
    if (here.filter(Boolean).length === 1) same++;
    if (here[at] && here[at].text !== "28 + 35 = ?" && g.run(`Explain.kindOfModel(Explain.modelOf(${JSON.stringify(here[at])}))`) === "add+") kind++;
    g.run("Explain.newMission();");
    if (ask(7).filter(Boolean).length === 1) next++;
    g.run("Explain.newMission();");
    if (ask(7).every(p => p === null)) once++;
  }
  check("comes back two or three questions later", [...gaps].sort().join() === "2,3", [...gaps].join());
  check("once in the same mission", same === N, same);
  check("the same kind with other numbers", kind === N, kind);
  check("once in the next mission", next === N, next);
  check("then never again", once === N, once);

  g.run("state = defaultState(); Explain.newMission();");
  miss("multiply", "6 × 7 = ?", 42);
  const fact = ask(4).find(Boolean);
  check("a table fact comes back itself", fact && fact.text === "6 × 7 = ?" && fact.answer === 42 && /группы/.test(fact.hint), JSON.stringify(fact));

  g.run("state = defaultState(); Explain.newMission();");
  for (const [a, b] of [[2, 3], [4, 5], [6, 7], [8, 9], [3, 7]]) miss("multiply", `${a} × ${b} = ?`, a * b);
  miss("multiply", "3 × 7 = ?", 21);
  check("the queue stays small, one entry per fact", g.run("state.comeBack.length") === 3);
  g.run("Explain.newMission();");
  const all = ask(9);
  check("never two in a row, every one gets its turn", all.filter(Boolean).length === 3 && all.every((p, i) => !p || !all[i + 1]), all.map(p => p ? 1 : 0).join(""));

  // Old saves, damaged ones, a restart half-way.
  const load = s => g.run(`state = loadProfileState({ state: ${JSON.stringify(s)} }); state.comeBack`);
  check("an old save starts with an empty queue", Array.isArray(load({ solved: 5, fish: 3 })) && g.run("state.comeBack.length") === 0);
  check("the save version did not move", g.run("SAVE_VERSION") === 2);
  check("a queue of the wrong type is dropped", load({ solved: 5, comeBack: "x" }).length === 0);
  load({ solved: 5, comeBack: [null, 7, { topic: "nope", kind: "add", text: "1 + 1 = ?", answer: 2 }, { topic: "constructor", kind: "add", text: "", answer: 2 }, { topic: "multiply", kind: "mul", text: "", answer: 2, wait: -5 }] });
  let crash = null;
  try { check("damaged entries give no problem", ask(6).every(p => p === null)); g.run("Explain.newMission()"); } catch (e) { crash = e.message; }
  check("damaged entries do not crash", !crash, crash);
  g.run("state = defaultState(); Explain.newMission();");
  miss("divide", "42 ÷ 6 = ?", 7);
  g.run("state = loadProfileState({ state: JSON.parse(JSON.stringify(state)) });");
  check("the queue survives a restart", ask(4).filter(Boolean).length === 1);
}

// ── In a mission ─────────────────────────────────────────────────────────────
{
  const g = createGame();
  g.run(`profiles = [{ id:"p", name:"A", state: defaultState() }]; activeProfileId = "p"; state = profiles[0].state; currentLang = "ru"; selectedWorld = 0; startMission(false);`);
  const needed = g.run("trip.needed");
  g.run("answer(-1); answer(-2);");
  check("two misses: counted once, put in the queue", g.run("trip.mistakes") === 1 && g.run("state.comeBack.length") === 1);
  check("the number of questions stays", g.run("trip.needed") === needed && g.run("trip.solved") === 0);
  g.run("makeProblem(); answer(currentProblem.answer);");
  check("a right answer after one: queue untouched", g.run("state.comeBack.length") === 1 && g.run("trip.solved") === 1);
  g.run("leaveMissionScreen();");
  check("leaving stops everything", g.run("_stepTimer === null") && g.run("trip.active") === false);
}
