// Sea School: times table, How to count, rules, practice.

// ── SEA SCHOOL — always-available reference (times table + rules) ──────────
// A pure reference: never gated by stars, so a child can always look up a
// fact. Times table is a 10×10 Pythagoras grid (products to 100); Rules are
// pulled from the existing ISLAND_BRIEFINGS teaching content (reused, not
// duplicated), limited to islands the player has actually reached.
function openSchool() {
  const modal = $("schoolModal");
  if (!modal) return;
  modal.hidden = false;
  switchSchoolTab("table");
  renderSchoolTable();
  renderSchoolRules();
}

function closeSchool() {
  const modal = $("schoolModal");
  if (modal) modal.hidden = true;
}

function switchSchoolTab(id) {
  document.querySelectorAll(".school-tab").forEach(b =>
    b.classList.toggle("active", b.dataset.schoolTab === id));
  const tp = $("schoolTablePanel"), rp = $("schoolRulesPanel"), np = $("schoolTrainPanel"), hp = $("schoolHowPanel");
  if (tp) tp.hidden = id !== "table";
  if (hp) hp.hidden = id !== "how";
  if (rp) rp.hidden = id !== "rules";
  if (np) np.hidden = id !== "train";
  if (id === "how") renderSchoolHow();
  // Lazy-init on first visit only — switchSchoolTrainMode's own guards stop it
  // from resetting an in-progress quiz/fill puzzle on repeat visits.
  if (id === "train") switchSchoolTrainMode(schoolTrainMode);
}

function renderSchoolTable() {
  const grid = $("schoolGrid");
  if (!grid) return;
  const isRu = currentLang === "ru";
  let html = `<button class="school-cell corner" tabindex="-1" aria-hidden="true">×</button>`;
  // data-head-* lets the click handler light the two factors along with the
  // trail, so the child can read "7 × 8" off the edges without hunting.
  for (let c = 1; c <= 10; c++) html += `<div class="school-cell head head-col" data-head-c="${c}">${c}</div>`;
  for (let r = 1; r <= 10; r++) {
    html += `<div class="school-cell head head-row" data-head-r="${r}">${r}</div>`;
    for (let c = 1; c <= 10; c++) {
      html += `<button class="school-cell" data-r="${r}" data-c="${c}" aria-label="${r} × ${c} = ${r*c}">${r*c}</button>`;
    }
  }
  grid.innerHTML = html;
  const eq = $("schoolEq");
  if (eq) eq.textContent = t("schoolTapCell");

  if (!grid.dataset.bound) {
    grid.dataset.bound = "1";
    grid.addEventListener("click", e => {
      const cell = e.target.closest(".school-cell[data-r]");
      if (!cell) return;
      const R = Number(cell.dataset.r), C = Number(cell.dataset.c);
      // Trail, not a full cross. Lighting the entire row AND column edge to
      // edge put ~19 highlighted cells on screen and ran past the answer in
      // both directions, so the actual result was the hardest cell to spot.
      // Now only the two runs that lead INTO the cell are tinted — from the
      // row header rightwards and from the column header downwards — which
      // reads as "walk along 7, walk down 8, here it is".
      grid.querySelectorAll(".school-cell").forEach(x => {
        x.classList.remove("hl", "sel", "hl-head");
        if (x.dataset.headR) { if (Number(x.dataset.headR) === R) x.classList.add("hl-head"); return; }
        if (x.dataset.headC) { if (Number(x.dataset.headC) === C) x.classList.add("hl-head"); return; }
        const xr = Number(x.dataset.r), xc = Number(x.dataset.c);
        if (!xr || !xc || (xr === R && xc === C)) return;
        if ((xr === R && xc < C) || (xc === C && xr < R)) x.classList.add("hl");
      });
      cell.classList.add("sel");
      // The grid scrolls on phones, and columns past ~6 sit off-screen — the
      // tapped answer has to be brought into view or the highlight is moot.
      cell.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      const groups = isRu ? `(${R} по ${C})` : `(${R} groups of ${C})`;
      const eqEl = $("schoolEq");
      if (eqEl) eqEl.innerHTML = `${R} × ${C} = ${R*C}<small>${groups}</small>`;
      playSound("tap");
    });
  }
}

// ── SEA SCHOOL — "How to count" ─────────────────────────────────────────────
// A child who has forgotten HOW an operation works needs a picture, not
// another drill. Each entry below is one operation explained three ways, in
// this order: the plain-language idea, the same thing acted out on countable
// objects, then a worked example broken into the steps a child can copy.
//
// Objects are emoji on purpose: they render at any size on every device the
// game ships to, they cost nothing to add, and a fish/berry/penguin is
// concrete in a way a coloured square is not. `item` is chosen per operation
// so the six pages don't all look like the same page.
//
// The two column-arithmetic pages (× and ÷ in columns) render a real worked
// layout instead of an object row — that's the whole point of them — using
// the same step list underneath.
const SCHOOL_HOW = {
  en: [
    {
      id: "add", icon: "➕", label: "Adding", item: "🐟",
      title: "Adding — put them together",
      idea: "Adding means pushing two groups together and counting everything you now have.",
      demo: { kind: "combine", a: 4, b: 3, sign: "+", result: 7 },
      example: "4 + 3 = 7",
      steps: [
        "Start with the bigger group: 4 fish.",
        "Count the second group ON from there: 5, 6, 7.",
        "You stopped at 7 — so 4 + 3 = 7.",
      ],
      tip: "Swapping the two numbers never changes the answer: 3 + 4 = 7 too.",
    },
    {
      id: "sub", icon: "➖", label: "Taking away", item: "🫐",
      title: "Subtracting — take some away",
      idea: "Subtracting means taking part of a group away and counting what is left.",
      demo: { kind: "remove", a: 7, b: 3, sign: "−", result: 4 },
      example: "7 − 3 = 4",
      steps: [
        "Start with all 7 berries.",
        "Cross out 3 of them — those are gone.",
        "Count what is still there: 4. So 7 − 3 = 4.",
      ],
      tip: "Check it by adding back: 4 + 3 = 7. If it matches, you got it right.",
    },
    {
      id: "mul", icon: "✖️", label: "Times", item: "🐧",
      title: "Multiplying — equal groups",
      idea: "Multiplying is adding the SAME number several times. 3 × 4 means three groups of four.",
      demo: { kind: "groups", groups: 3, per: 4, sign: "×", result: 12 },
      example: "3 × 4 = 12",
      steps: [
        "Make 3 groups with 4 penguins in each.",
        "That is the same as 4 + 4 + 4.",
        "Count them all: 12. So 3 × 4 = 12.",
      ],
      tip: "Groups can swap too: 4 × 3 is also 12. That halves how much of the table you must learn.",
    },
    {
      id: "div", icon: "➗", label: "Sharing", item: "🐚",
      title: "Dividing — share out fairly",
      idea: "Dividing means sharing a pile into equal parts. 12 ÷ 3 asks: if 12 shells go onto 3 plates fairly, how many land on each plate?",
      demo: { kind: "share", total: 12, parts: 3, sign: "÷", result: 4 },
      example: "12 ÷ 3 = 4",
      steps: [
        "Deal the 12 shells out one at a time, plate after plate.",
        "Every plate ends up with the same amount.",
        "Each plate has 4. So 12 ÷ 3 = 4.",
      ],
      tip: "Dividing undoes multiplying: 4 × 3 = 12, so 12 ÷ 3 = 4.",
    },
    {
      id: "colmul", icon: "🧮", label: "× in columns",
      title: "Multiplying in columns",
      idea: "For bigger numbers, stack them and multiply one digit at a time, right to left — carrying anything over 9 into the next column.",
      column: {
        kind: "mul",
        rows: [
          { label: "carry", cells: ["", "1", ""] },
          { label: "", cells: ["", "2", "3"] },
          { label: "×", cells: ["", "", "4"] },
          { label: "rule" },
          { label: "", cells: ["", "9", "2"] },
        ],
      },
      example: "23 × 4 = 92",
      steps: [
        "Line the numbers up so the ones sit under the ones.",
        "Ones first: 3 × 4 = 12. Write the 2, carry the 1 above the tens.",
        "Tens next: 2 × 4 = 8, plus the carried 1 makes 9. Write the 9.",
        "Read it off: 92.",
      ],
      tip: "The carry is just the tens digit of a two-digit answer waiting its turn.",
    },
    {
      id: "coldiv", icon: "📏", label: "÷ in columns",
      title: "Dividing in columns",
      idea: "Work left to right through the digits. Each step asks the same small question: how many times does the divisor fit?",
      column: {
        kind: "div",
        dividend: "96", divisor: "4", quotient: "24",
        work: [["8", "take away 4 × 2 = 8"], ["16", "bring down the 6"], ["16", "4 × 4 = 16"], ["0", "nothing left over"]],
      },
      example: "96 ÷ 4 = 24",
      steps: [
        "Take the first digit: how many 4s fit in 9? Two, because 4 × 2 = 8. Write 2 on top.",
        "9 − 8 = 1 left over. Bring the 6 down next to it to make 16.",
        "How many 4s fit in 16? Four exactly, because 4 × 4 = 16. Write 4 on top.",
        "16 − 16 = 0, nothing left. The answer on top is 24.",
      ],
      tip: "Check any division by multiplying back: 24 × 4 = 96. ✓",
    },
  ],
  ru: [
    {
      id: "add", icon: "➕", label: "Сложение", item: "🐟",
      title: "Сложение — соединяем вместе",
      idea: "Сложить — значит сдвинуть две группы вместе и посчитать всё, что получилось.",
      demo: { kind: "combine", a: 4, b: 3, sign: "+", result: 7 },
      example: "4 + 3 = 7",
      steps: [
        "Начни с большей группы: 4 рыбки.",
        "Досчитывай вторую группу дальше: 5, 6, 7.",
        "Остановился на 7 — значит 4 + 3 = 7.",
      ],
      tip: "Если поменять числа местами, ответ не изменится: 3 + 4 тоже 7.",
    },
    {
      id: "sub", icon: "➖", label: "Вычитание", item: "🫐",
      title: "Вычитание — убираем часть",
      idea: "Вычесть — значит убрать часть группы и посчитать, сколько осталось.",
      demo: { kind: "remove", a: 7, b: 3, sign: "−", result: 4 },
      example: "7 − 3 = 4",
      steps: [
        "Возьми все 7 ягод.",
        "Зачеркни 3 — их больше нет.",
        "Посчитай оставшиеся: 4. Значит 7 − 3 = 4.",
      ],
      tip: "Проверь сложением обратно: 4 + 3 = 7. Сошлось — значит верно.",
    },
    {
      id: "mul", icon: "✖️", label: "Умножение", item: "🐧",
      title: "Умножение — одинаковые группы",
      idea: "Умножить — значит сложить ОДНО И ТО ЖЕ число несколько раз. 3 × 4 — это три группы по четыре.",
      demo: { kind: "groups", groups: 3, per: 4, sign: "×", result: 12 },
      example: "3 × 4 = 12",
      steps: [
        "Собери 3 группы, в каждой по 4 пингвина.",
        "Это то же самое, что 4 + 4 + 4.",
        "Посчитай всех: 12. Значит 3 × 4 = 12.",
      ],
      tip: "Группы тоже можно поменять местами: 4 × 3 — тоже 12. Учить таблицу вдвое меньше.",
    },
    {
      id: "div", icon: "➗", label: "Деление", item: "🐚",
      title: "Деление — делим поровну",
      idea: "Разделить — значит разложить кучку на равные части. 12 ÷ 3 спрашивает: если 12 ракушек разложить поровну на 3 тарелки, сколько ляжет на каждую?",
      demo: { kind: "share", total: 12, parts: 3, sign: "÷", result: 4 },
      example: "12 ÷ 3 = 4",
      steps: [
        "Раскладывай 12 ракушек по одной, тарелка за тарелкой.",
        "На каждой тарелке окажется поровну.",
        "На каждой по 4. Значит 12 ÷ 3 = 4.",
      ],
      tip: "Деление отменяет умножение: 4 × 3 = 12, значит 12 ÷ 3 = 4.",
    },
    {
      id: "colmul", icon: "🧮", label: "× столбиком",
      title: "Умножение столбиком",
      idea: "Для больших чисел записывай их друг под другом и умножай по одной цифре справа налево, перенося всё, что больше 9, в следующий разряд.",
      column: {
        kind: "mul",
        rows: [
          { label: "carry", cells: ["", "1", ""] },
          { label: "", cells: ["", "2", "3"] },
          { label: "×", cells: ["", "", "4"] },
          { label: "rule" },
          { label: "", cells: ["", "9", "2"] },
        ],
      },
      example: "23 × 4 = 92",
      steps: [
        "Запиши числа так, чтобы единицы стояли под единицами.",
        "Сначала единицы: 3 × 4 = 12. Пиши 2, а 1 держи в уме над десятками.",
        "Теперь десятки: 2 × 4 = 8, плюс 1 в уме — получается 9. Пиши 9.",
        "Читай ответ: 92.",
      ],
      tip: "«Держать в уме» — это просто десятки двузначного ответа, которые ждут своей очереди.",
    },
    {
      id: "coldiv", icon: "📏", label: "÷ столбиком",
      title: "Деление столбиком (уголком)",
      idea: "Иди по цифрам слева направо. На каждом шаге один и тот же простой вопрос: сколько раз помещается делитель?",
      column: {
        kind: "div",
        dividend: "96", divisor: "4", quotient: "24",
        work: [["8", "вычитаем 4 × 2 = 8"], ["16", "сносим 6"], ["16", "4 × 4 = 16"], ["0", "остатка нет"]],
      },
      example: "96 ÷ 4 = 24",
      steps: [
        "Берём первую цифру: сколько четвёрок помещается в 9? Две, ведь 4 × 2 = 8. Пишем 2 в ответ.",
        "9 − 8 = 1 в остатке. Сносим 6 — получается 16.",
        "Сколько четвёрок в 16? Ровно четыре, ведь 4 × 4 = 16. Пишем 4 в ответ.",
        "16 − 16 = 0, остатка нет. В ответе 24.",
      ],
      tip: "Любое деление проверяй умножением обратно: 24 × 4 = 96. ✓",
    },
  ],
};

let schoolHowOp = "add";

function schoolHowPages() { return SCHOOL_HOW[currentLang === "ru" ? "ru" : "en"]; }

// The object rows. Each operation gets a different arrangement because the
// arrangement IS the explanation — a combine row reads left-to-right, groups
// are boxed so "three fours" is visible without counting, and sharing is drawn
// as actual plates.
function schoolHowDemoHtml(page) {
  const d = page.demo;
  if (!d) return "";
  const dot  = n => Array.from({ length: n }, () => `<span class="how-obj">${page.item}</span>`).join("");
  // The glyph is faded by an inner <i> rather than by .is-gone itself, so the
  // strike-through drawn on .is-gone::after keeps its own colour instead of
  // being greyed out along with the object it is crossing off.
  const gone = n => Array.from({ length: n }, () => `<span class="how-obj is-gone"><i>${page.item}</i></span>`).join("");
  const isRu = currentLang === "ru";

  if (d.kind === "combine") {
    return `<div class="how-demo">
      <span class="how-set">${dot(d.a)}</span>
      <span class="how-op">${d.sign}</span>
      <span class="how-set">${dot(d.b)}</span>
      <span class="how-op">=</span>
      <span class="how-total">${d.result}</span>
    </div>`;
  }
  if (d.kind === "remove") {
    return `<div class="how-demo">
      <span class="how-set">${dot(d.a - d.b)}${gone(d.b)}</span>
      <span class="how-op">=</span>
      <span class="how-total">${d.result}</span>
    </div>`;
  }
  if (d.kind === "groups") {
    const box = `<span class="how-group">${dot(d.per)}</span>`;
    return `<div class="how-demo">
      ${Array.from({ length: d.groups }, () => box).join(`<span class="how-op">+</span>`)}
      <span class="how-op">=</span>
      <span class="how-total">${d.result}</span>
    </div>`;
  }
  if (d.kind === "share") {
    const per   = d.total / d.parts;
    const plate = `<span class="how-plate"><span class="how-plate-lbl">${isRu ? "тарелка" : "plate"}</span>${dot(per)}</span>`;
    return `<div class="how-demo how-demo-plates">
      ${Array.from({ length: d.parts }, () => plate).join("")}
      <span class="how-op">=</span>
      <span class="how-total">${d.result}</span>
    </div>`;
  }
  return "";
}

// Worked column layouts. Rendered as a grid of digit cells rather than
// pre-formatted text so the digits stay aligned at any font size — ASCII art
// falls apart the moment the user's browser picks a different monospace font.
function schoolHowColumnHtml(page) {
  const c = page.column;
  if (!c) return "";
  const isRu = currentLang === "ru";

  if (c.kind === "mul") {
    return `<div class="how-column" aria-label="${page.example}">
      ${c.rows.map(r => r.label === "rule"
        ? `<div class="how-col-rule"></div>`
        : `<div class="how-col-row${r.label === "carry" ? " is-carry" : ""}">
             <span class="how-col-sign">${r.label === "carry" || r.label === "" ? "" : r.label}</span>
             ${r.cells.map(v => `<span class="how-col-cell">${v}</span>`).join("")}
           </div>`).join("")}
    </div>`;
  }

  // Long division, drawn the way it is taught: dividend on the left, divisor
  // boxed off to the right with the quotient under it, and the subtraction
  // ladder running down the left.
  return `<div class="how-column how-column-div" aria-label="${page.example}">
    <div class="how-div-head">
      <span class="how-div-dividend">${c.dividend}</span>
      <span class="how-div-bar"></span>
      <span class="how-div-divisor">${c.divisor}</span>
    </div>
    <div class="how-div-body">
      <div class="how-div-ladder">
        ${c.work.map(([num, note]) => `<div class="how-div-step"><b>${num}</b><span>${note}</span></div>`).join("")}
      </div>
      <div class="how-div-quotient">
        <span class="how-div-q-lbl">${isRu ? "ответ" : "answer"}</span>
        <b>${c.quotient}</b>
      </div>
    </div>
  </div>`;
}

function renderSchoolHow() {
  const opsEl = $("schoolHowOps"), bodyEl = $("schoolHowBody");
  if (!opsEl || !bodyEl) return;
  const pages = schoolHowPages();
  if (!pages.some(p => p.id === schoolHowOp)) schoolHowOp = pages[0].id;

  opsEl.innerHTML = pages.map(p =>
    `<button class="school-how-op${p.id === schoolHowOp ? " active" : ""}" data-how-op="${p.id}" role="tab" aria-selected="${p.id === schoolHowOp}">
       <span class="how-op-icon" aria-hidden="true">${p.icon}</span>${p.label}
     </button>`).join("");

  const page = pages.find(p => p.id === schoolHowOp);
  const isRu = currentLang === "ru";
  bodyEl.innerHTML = `
    <article class="school-how-card">
      <h3>${page.title}</h3>
      <p class="how-idea">${page.idea}</p>
      ${schoolHowDemoHtml(page)}
      ${schoolHowColumnHtml(page)}
      <p class="how-example">${page.example}</p>
      <ol class="how-steps">${page.steps.map(s => `<li>${s}</li>`).join("")}</ol>
      <p class="how-tip"><b>${isRu ? "Подсказка" : "Tip"}:</b> ${page.tip}</p>
    </article>`;
}

function switchSchoolHowOp(id) {
  schoolHowOp = id;
  renderSchoolHow();
  playSound("tap");
}

function renderSchoolRules() {
  const wrap = $("schoolRules");
  if (!wrap) return;
  const isRu = currentLang === "ru";
  const source = isRu ? ISLAND_BRIEFINGS_RU : ISLAND_BRIEFINGS;
  // Only show rules for islands the player has actually reached, so newer
  // topics aren't spoiled before they're introduced.
  const maxIsland = Math.min(state.unlockedWorld, 7);
  let html = "";
  for (let i = 0; i <= maxIsland; i++) {
    const cards = source[i] || [];
    cards.forEach(card => {
      const ex = card.example ? `<div class="school-rule-example">${card.example}</div>` : "";
      html += `<article class="school-rule-card">
        <h3><span class="school-rule-visual" aria-hidden="true">${card.visual}</span>${card.title}</h3>
        <p>${card.body}</p>${ex}</article>`;
    });
  }
  wrap.innerHTML = html;
}

// ── SEA SCHOOL PRACTICE — quiz (MCQ) + fill-the-grid drills ─────────────────
// Deliberately draws questions from the plain 1-10 table, NOT the adventure
// `multiply` generator (which scales past 10 via difficultyBoost/level) — this
// is a dedicated times-table trainer, independent of mission difficulty.
// Reuses the vetted wrongAnswers() distractor logic + shuffle() + the
// existing `.answer`/`.answer.correct`/`.answer.wrong` button language from
// the main mission screen, so it looks and behaves like the rest of the game.
let schoolQuiz = null;
let schoolFillState = null;
let schoolTrainMode = "quiz";
const SCHOOL_QUIZ_LEN = 8;
const rand10 = () => Math.floor(Math.random() * 10) + 1;

function switchSchoolTrainMode(mode) {
  schoolTrainMode = mode;
  document.querySelectorAll(".school-mode-btn").forEach(b =>
    b.classList.toggle("active", b.dataset.trainMode === mode));
  const quizWrap = $("schoolQuizWrap"), fillWrap = $("schoolFillWrap");
  if (quizWrap) quizWrap.hidden = mode !== "quiz";
  if (fillWrap) fillWrap.hidden = mode !== "fill";
  if (mode === "quiz" && !schoolQuiz) startSchoolQuiz();
  if (mode === "fill" && !schoolFillState) renderSchoolFill();
}

function startSchoolQuiz() {
  schoolQuiz = { idx: 0, correct: 0, total: SCHOOL_QUIZ_LEN, current: null };
  showSchoolQuizQuestion();
}

function showSchoolQuizQuestion() {
  const progressEl = $("schoolQuizProgress"), qEl = $("schoolQuizQ"), ansEl = $("schoolQuizAnswers");
  if (!schoolQuiz || !progressEl || !qEl || !ansEl) return;
  const ru = currentLang === "ru";
  if (schoolQuiz.idx >= schoolQuiz.total) {
    progressEl.textContent = ru
      ? `Готово! ${schoolQuiz.correct} из ${schoolQuiz.total} правильно 🎉`
      : `Done! ${schoolQuiz.correct} of ${schoolQuiz.total} correct 🎉`;
    qEl.textContent = "";
    ansEl.innerHTML = `<button class="secondary school-quiz-again" id="schoolQuizAgain">${ru ? "Играть снова" : "Play again"}</button>`;
    const again = $("schoolQuizAgain");
    if (again) again.addEventListener("click", startSchoolQuiz);
    return;
  }
  const r = rand10(), c = rand10();
  schoolQuiz.current = { topic:"multiply", text:`${r} × ${c} = ?`, answer:r*c };
  progressEl.textContent = ru
    ? `Вопрос ${schoolQuiz.idx+1} из ${schoolQuiz.total}`
    : `Question ${schoolQuiz.idx+1} of ${schoolQuiz.total}`;
  qEl.textContent = schoolQuiz.current.text;
  const options = shuffle([schoolQuiz.current.answer, ...wrongAnswers(schoolQuiz.current)]);
  ansEl.innerHTML = options.map(v => `<button class="answer" data-value="${v}">${v}</button>`).join("");
}

function handleSchoolQuizAnswer(btn) {
  if (!schoolQuiz || !schoolQuiz.current || btn.disabled) return;
  const value   = Number(btn.dataset.value);
  const correct = value === schoolQuiz.current.answer;
  document.querySelectorAll("#schoolQuizAnswers .answer").forEach(b => b.disabled = true);
  btn.classList.add(correct ? "correct" : "wrong");
  if (correct) { schoolQuiz.correct++; playSound("correct"); }
  else {
    playSound("wrong");
    const rightBtn = [...document.querySelectorAll("#schoolQuizAnswers .answer")]
      .find(b => Number(b.dataset.value) === schoolQuiz.current.answer);
    if (rightBtn) rightBtn.classList.add("correct");
  }
  schoolQuiz.idx++;
  setTimeout(showSchoolQuizQuestion, 900);
}

// Fill-the-grid: same sticky 10×10 grid, ~18 cells blanked (skipping the
// trivial ×1 row/col). Tapping a blank shows 4 choices; a correct tap
// reveals the number permanently, a wrong tap just shakes — low-stakes,
// unlimited retries, matching this feature's "always-open reference" spirit.
function renderSchoolFill() {
  const grid = $("schoolFillGrid");
  if (!grid) return;
  const blanks = new Set();
  while (blanks.size < 18) {
    const r = Math.floor(Math.random()*9) + 2; // 2..10 — skip ×1 (too trivial)
    const c = Math.floor(Math.random()*9) + 2;
    blanks.add(`${r}-${c}`);
  }
  schoolFillState = { blanks, filled: new Set(), selected: null };

  let html = `<button class="school-cell corner" tabindex="-1" aria-hidden="true">×</button>`;
  for (let c = 1; c <= 10; c++) html += `<div class="school-cell head head-col">${c}</div>`;
  for (let r = 1; r <= 10; r++) {
    html += `<div class="school-cell head head-row">${r}</div>`;
    for (let c = 1; c <= 10; c++) {
      const isBlank = blanks.has(`${r}-${c}`);
      html += isBlank
        ? `<button class="school-cell blank" data-r="${r}" data-c="${c}" aria-label="${r} × ${c} = ?">?</button>`
        : `<div class="school-cell">${r*c}</div>`;
    }
  }
  grid.innerHTML = html;
  updateSchoolFillProgress();
  renderSchoolFillChoices(null);
}

function updateSchoolFillProgress() {
  const el = $("schoolFillProgress");
  if (!el || !schoolFillState) return;
  const ru = currentLang === "ru";
  el.textContent = ru
    ? `Заполнено: ${schoolFillState.filled.size} из ${schoolFillState.blanks.size}`
    : `Filled: ${schoolFillState.filled.size} of ${schoolFillState.blanks.size}`;
}

function handleSchoolFillCellTap(cell) {
  if (!schoolFillState) return;
  document.querySelectorAll("#schoolFillGrid .school-cell.sel").forEach(x => x.classList.remove("sel"));
  cell.classList.add("sel");
  schoolFillState.selected = { r:Number(cell.dataset.r), c:Number(cell.dataset.c), cell };
  renderSchoolFillChoices(schoolFillState.selected);
  // The grid is tall on a phone, so the choices below can sit off-screen —
  // bring them (and the prompt) into view so the child sees where to answer.
  const choices = $("schoolFillChoices");
  if (choices) requestAnimationFrame(() => choices.scrollIntoView({ behavior:"smooth", block:"center" }));
}

function renderSchoolFillChoices(target) {
  const wrap = $("schoolFillChoices");
  const prompt = $("schoolFillPrompt");
  if (!wrap) return;
  if (!target) {
    wrap.hidden = true; wrap.innerHTML = "";
    if (prompt) { prompt.hidden = true; prompt.textContent = ""; }
    return;
  }
  if (prompt) {
    prompt.hidden = false;
    prompt.innerHTML = `<span class="school-fill-eq">${target.r} × ${target.c} = ?</span> — ${t("schoolFillPick")}`;
  }
  const problem = { topic:"multiply", text:`${target.r} × ${target.c} = ?`, answer:target.r*target.c };
  const options = shuffle([problem.answer, ...wrongAnswers(problem)]);
  wrap.hidden = false;
  wrap.innerHTML = options.map(v => `<button class="answer" data-value="${v}">${v}</button>`).join("");
}

function handleSchoolFillAnswer(btn) {
  if (!schoolFillState || !schoolFillState.selected) return;
  const { r, c, cell } = schoolFillState.selected;
  const value      = Number(btn.dataset.value);
  const correctVal = r * c;
  if (value !== correctVal) {
    playSound("wrong");
    btn.classList.add("wrong");
    setTimeout(() => btn.classList.remove("wrong"), 400);
    return;
  }
  playSound("correct");
  document.querySelectorAll("#schoolFillChoices .answer").forEach(b => b.disabled = true);
  btn.classList.add("correct");
  cell.textContent = correctVal;
  cell.classList.add("filled");
  cell.classList.remove("sel");
  schoolFillState.filled.add(`${r}-${c}`);
  updateSchoolFillProgress();
  const done = schoolFillState.filled.size >= schoolFillState.blanks.size;
  schoolFillState.selected = null;
  setTimeout(() => {
    renderSchoolFillChoices(null);
    if (done) toast(currentLang === "ru" ? "Таблица заполнена! 🎉" : "Grid complete! 🎉");
  }, 550);
}
