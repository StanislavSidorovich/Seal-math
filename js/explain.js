// Why the answer is what it is: a small picture after a mistake, and the short
// list of problems that come back later.
//
//   1. model   — what a problem really asks (modelOf), from its text and `about`
//   2. slips   — which typical mistake a wrong answer shows
//   3. art     — fish, crates, floes, bars; one drawing function per kind
//   4. plans   — model → { hint, steps }. No page access: tests/explain.test.js
//                adds the pictures up
//   5. queue   — state.comeBack
//   6. screen  — draws a step, moves things to the next one
//
// js/mission.js calls only Explain.hint(), solve(), hide(), missed(),
// comeBack() and newMission().

const Explain = (() => {
  // ═══ Words ═════════════════════════════════════════════════════════════════
  const ru = () => currentLang === "ru";
  const L  = (en, r) => ru() ? r : en;
  const THINGS = {           // [Russian noun in i18n.js, one, many]
    fish:["fish","fish","fish"], penguin:["penguin","penguin","penguins"], snowball:["snowball","snowball","snowballs"],
    seal:["seal","seal","seals"], box:["box","box","boxes"], coin:["coin","coin","coins"],
    treasure:["treasure","treasure","treasures"], candle:["candle","candle","candles"],
    whale:["time","time","times"], slide:["time","slide","slides"], treat:["treat","treat","treats"],
  };
  const many = (n, th) => ru() ? ruN(n, THINGS[th][0]) : `${n} ${THINGS[th][n === 1 ? 1 : 2]}`;
  // Ten fish are a crate, as in Fish Bay; ten of anything else are «десяток».
  const tensOf = (n, th) => ru()
    ? `${n} ${ruForm(n, th === "fish" ? RU_NOUNS.box : ["десяток","десятка","десятков"])}`
    : `${n} ${th === "fish" ? "crate" : "ten"}${n === 1 ? "" : "s"}`;
  const madeOf = (n, th) => {
    const T = Math.floor(n / 10), o = n % 10;
    return !T ? many(o, th) : !o ? tensOf(T, th) : `${tensOf(T, th)} ${L("and", "и")} ${many(o, th)}`;
  };

  // ═══ 1. Model ══════════════════════════════════════════════════════════════
  // Word problems in the order of wordTemplates / twoStepTemplates (problems.js):
  // the thing, then what each number means. `flip`: groups are the second number.
  const STORIES = [
    ["fish",     ["Sausage","friend"],          ["Сосиска","друг"]],
    ["penguin",  ["one floe","the other"],      ["одна льдина","другая"]],
    ["snowball", ["left hill","right hill"],    ["левый холм","правый холм"]],
    ["seal",     ["in water","jump in"],        ["в воде","прыгают"]],
    ["box",      ["on the boat","loaded"],      ["на лодке","грузят ещё"]],
    ["treasure", ["Monday","Tuesday"],          ["понедельник","вторник"]],
    ["fish",     ["had","shared"],              ["было","отдали"]],
    ["penguin",  ["on the ice","dived"],        ["на льду","нырнули"]],
    ["snowball", ["had","blown away"],          ["было","унёс ветер"]],
    ["candle",   ["were lit","went out"],       ["горели","погасли"]],
    ["whale",    ["spotted","clouds"],          ["видели","облака"]],
    ["fish",     ["baskets","in each"],         ["корзины","в каждой"],     "basket"],
    ["penguin",  ["boats","in each"],           ["лодки","в каждой"],       "boat"],
    ["slide",    ["days","slides a day"],       ["дни","раз в день"],       "sun", "flip"],
    ["seal",     ["igloos","in each"],          ["иглу","в каждом"],        "igloo"],
    ["fish",     ["in all","friends"],          ["всего","друзья"],         "friend"],
    ["penguin",  ["in all","in a row"],         ["всего","в ряду"],         "count"],
    ["treat",    ["in all","on a plate"],       ["всего","на тарелке"],     "count"],
  ];
  const STORIES2 = [
    ["fish",     ["caught","gave away","caught more"], ["поймал","отдал","ещё поймал"]],
    ["snowball", ["had","melted","made new"],          ["было","растаяли","слепили"]],
    ["penguin",  ["on the ice","dived","arrived"],     ["на льду","нырнули","приплыли"]],
    ["coin",     ["found","spent","a gift"],           ["нашёл","потратил","подарили"]],
    ["seal",     ["swimming","went to rest","came back"], ["в воде","на льду","вернулись"]],
    ["box",      ["had","dropped off","picked up"],    ["было","сгрузили","погрузили"]],
    ["fish",     ["baskets","in each","more"],         ["корзины","в каждой","ещё"],  "basket"],
    ["penguin",  ["boats","in each","more"],           ["лодки","в каждой","ещё"],    "boat"],
    ["fish",     ["Sausage","friend","times more"],    ["Сосиска","друг","раза больше"]],
  ];

  function readModel(p) {
    const about = p.about || {}, n = about.nums || [];
    if (p.topic === "word") {
      const s = STORIES[about.tpl], op = about.op;
      if (!s) return null;
      const story = { th: s[0], labels: [s[1], s[2]], icon: s[3] };
      const [a, b] = n;
      if (op === "add") return { op:"add", n:[a, b], story };
      if (op === "sub") return { op:"sub", n:[a, b], story };
      if (op === "mul") return { op:"mul", n: s[4] ? [b, a] : [a, b], story };
      return { op: s[3] === "count" ? "fit" : "share", n:[a * b, b], story };
    }
    if (p.topic === "twoStep") {
      const s = STORIES2[about.tpl];
      if (!s) return null;
      const story = { th: s[0], labels: [s[1], s[2]], icon: s[3] };
      return { op: about.tpl < 6 ? "chain" : about.tpl < 8 ? "mulAdd" : "addMul", n, story };
    }
    if (p.topic === "logic")       return { op: about.op, n };
    if (p.topic === "fracCompare") return { op:"cmp", n };
    const nums = (p.text.match(/\d+/g) || []).map(Number);
    if (p.topic === "patterns") {
      const by = nums[1] - nums[0], same = nums.every((v, i) => !i || v - nums[i - 1] === by);
      return same ? { op:"seq", n:nums, by } : { op:"seq", n:nums, times: nums[1] / nums[0] };
    }
    if (p.topic === "fractions") {
      const f = { "½":[1,2], "¼":[1,4], "¾":[3,4], "⅓":[1,3] }[p.text[0]];
      return f ? { op:"frac", n:[f[0], f[1], nums[0]] } : { op:"frac", n:[1, nums[1], nums[0]] };
    }
    const form = p.text.replace(/\d+/g, "n").replace(/\s/g, "");
    const op = {
      "n+n=?":"add", "n-n=?":"sub", "n×n=?":"mul", "n÷n=?":"share", "n+n+n=?":"add3",
      "n+☐=n":"part", "x+n=n":"plusX", "n-x=n":"minusX", "n×x=n":"mulX", "x÷n=n":"divX", "x×x=n":"square",
      "?×n=n":"timesX", "n×?=n":"timesX",
      "(n+n)×n=?":"addMul", "(n-n)×n=?":"subMul", "n×(n+n)=?":"mulBr", "n÷(n+n)=?":"divBr",
      "n×n+n=?":"mulAdd", "n×n-n=?":"mulSub", "n÷n+n=?":"divAdd", "n+n×n=?":"addTimes",
    }[form];
    return op ? { op, n: nums } : null;
  }

  // The answer worked out from the model; a problem the model does not
  // reproduce gets no picture at all rather than a wrong one.
  const SOLVE = {
    add:([a, b]) => a + b, sub:([a, b]) => a - b, mul:([a, b]) => a * b, share:([a, b]) => a / b, fit:([a, b]) => a / b,
    add3:([a, b, c]) => a + b + c, part:([a, t]) => t - a, plusX:([a, t]) => t - a, minusX:([t, left]) => t - left,
    mulX:([a, p]) => p / a, divX:([f, q]) => f * q, square:([p]) => Math.sqrt(p), timesX:([a, p]) => p / a,
    addMul:([a, b, c]) => (a + b) * c, subMul:([a, b, c]) => (a - b) * c, mulBr:([r, a, b]) => r * (a + b),
    divBr:([r, a, b]) => r / (a + b), mulAdd:([a, b, c]) => a * b + c, mulSub:([a, b, c]) => a * b - c,
    divAdd:([a, b, c]) => a / b + c, addTimes:([a, b, c]) => a + b * c, chain:([a, b, c]) => a - b + c,
    max: n => Math.max(...n), median: n => [...n].sort((x, y) => x - y)[1],
    frac:([k, d, w]) => w / d * k, cmp:([an, ad, bn, bd]) => Math.sign(bn * ad - an * bd) === 0 ? 0 : an * bd > bn * ad ? 1 : 2,
  };
  function modelOf(p) {
    if (!p || typeof p.text !== "string") return null;
    const m = readModel(p);
    if (!m || !m.op || !m.n.length || !m.n.every(Number.isFinite)) return null;
    m.answer = m.op === "seq" ? (m.times ? m.n[m.n.length - 1] * m.times : m.n[m.n.length - 1] + m.by) : SOLVE[m.op](m.n);
    if (m.answer !== p.answer) return null;
    if (m.op === "chain" && m.n[0] < m.n[1]) return null;   // gives away more than there is: words only
    m.x = /x/.test(p.text) && !m.story;
    return m;
  }

  // Problems of one kind are worked out the same way: used for coming back.
  function kindOfModel(m) {
    const [a, b] = m.n;
    const step = m.op === "add" ? (a % 10 + b % 10 > 9 ? "+" : "") : m.op === "sub" ? (a % 10 < b % 10 ? "-" : "") : m.op === "seq" ? (m.times ? "x" : "") : "";
    return m.op + step;
  }

  // ═══ 2. Slips ══════════════════════════════════════════════════════════════
  // One friendly line about a typical mistake, or "". Never says the answer.
  function slipOf(m, v) {
    const [a, b, c] = m.n, ans = m.answer, off = v - ans, op = m.op;
    const near   = () => L("So close! Count once more.", "Совсем рядом! Пересчитай ещё раз.");
    const toAdd  = () => L("Here we put together, not take away.", "Здесь складываем, а не вычитаем.");
    const toSub  = () => L("Here we take away, not add.", "Здесь вычитаем, а не складываем.");
    const toMul  = () => L("Equal groups: here we multiply.", "Группы равные: здесь умножаем.");
    const toDiv  = () => L("Here we share equally.", "Здесь делим поровну.");
    const oneMore = () => L("Check how many groups there are.", "Проверь, сколько групп взято.");
    const more    = () => L("There is one more step to do.", "Остался ещё один шаг.");
    const swapped = ans > 9 && ans < 100 && v > 9 && v < 100 && v % 10 === Math.floor(ans / 10) && ans % 10 === Math.floor(v / 10) && v !== ans;
    switch (op) {
      case "add":
        if (v === Math.abs(a - b)) return toAdd();
        if (off === -10) return a % 10 + b % 10 > 9 ? L("Don't forget the new ten!", "Не забудь новый десяток!") : L("One ten got lost.", "Потерялся один десяток.");
        if (off === 10) return L("There is one ten too many.", "Один десяток лишний.");
        break;
      case "sub":
        if (v === a + b) return toSub();
        if (off === 10) return a > 20 && a % 10 < b % 10 ? L("One ten was opened: one ten fewer.", "Десяток открыли: их стало меньше.") : L("There is one ten too many.", "Один десяток лишний.");
        if (off === -10) return L("One ten got lost.", "Потерялся один десяток.");
        if (a % 10 < b % 10 && v === (Math.floor(a / 10) - Math.floor(b / 10)) * 10 + b % 10 - a % 10) return L("In the ones too: first minus second.", "И в единицах: из первого второе.");
        break;
      case "add3":
        if (v === a + b || v === b + c || v === a + c) return L("One number was left out.", "Одно число осталось в стороне.");
        if (off === -10) return L("One ten got lost.", "Потерялся один десяток.");
        break;
      case "mul":
        if (v === a + b) return toMul();
        if (Math.abs(off) === a || Math.abs(off) === b) return oneMore();
        break;
      case "share": case "fit":
        if (v === a - b) return toDiv();
        break;
      case "timesX": case "mulX":
        if (v === b) return L("That is the total. We need one of the parts.", "Это всё вместе. А нужна одна часть.");
        if (v === b - a) return L("Dividing will help here.", "Здесь поможет деление.");
        break;
      case "divX": if (v === b - a || v === a + b || v === b) return L("x is all the parts together.", "x — это все части вместе."); break;
      case "part": case "plusX":
        if (v === a + b) return L("The total is known already. Look for a part.", "Всё вместе уже известно. Ищем часть.");
        if (v === b) return L("That is the total. We need only a part.", "Это всё вместе. А нужна только часть.");
        break;
      case "minusX": if (v === a + b) return toSub(); break;
      case "chain": if (v === a - b || v === a + c) return more(); break;
      case "mulAdd":
        if (v === a * b) return more();
        if (v === a * (b + c)) return L("Multiply first, then add.", "Сначала умножаем, потом прибавляем.");
        break;
      case "mulSub": if (v === a * b) return more(); if (v === a * (b - c)) return L("Multiply first, then take away.", "Сначала умножаем, потом вычитаем."); break;
      case "divAdd": if (v === a / b) return more(); break;
      case "addTimes": if (v === (a + b) * c) return L("Multiplying goes first.", "Сначала умножение."); if (v === b * c) return more(); break;
      case "addMul": case "subMul":
        if (v === (op === "addMul" ? a + b : a - b)) return more();
        if (v === (op === "addMul" ? a + b * c : a - b * c)) return L("The brackets go first.", "Сначала то, что в скобках.");
        break;
      case "mulBr": if (v === a * b + c) return L("The brackets go first.", "Сначала то, что в скобках."); break;
      case "seq": if (v === m.n[m.n.length - 1]) return L("One more hop is needed.", "Нужен ещё один прыжок."); break;
      case "max": case "median": if (m.n.includes(v)) return L("Compare all three numbers.", "Сравни все три числа."); break;
      case "frac":
        if (v === c) return L("That is the whole. We need a part.", "Это всё целиком. А нужна часть.");
        if (a > 1 && v === c / b) return L("That is one part. More are needed.", "Это одна часть. А нужно больше.");
        break;
      case "cmp": {
        const [an, ad, bn, bd] = m.n;
        if (!ans) return L("Think how much of each bar to colour.", "Подумай, сколько закрасить на каждой полоске.");
        if (an === bn && v) return L("More pieces means smaller pieces.", "Больше кусочков — они мельче.");
        return "";
      }
    }
    if (swapped) return L("Check the order of the digits.", "Проверь порядок цифр.");
    if (Math.abs(off) === 1) return near();
    return "";
  }

  // ═══ 3. Art ════════════════════════════════════════════════════════════════
  // Everything is drawn around its own centre in units of the 320×160 picture.
  const INK = "#17324f", W = 320, H = 160;
  const COLORS = [["#ff9f4a","#ffc58c","#d9742a"], ["#5cc0ee","#a5e0fb","#2f93c4"], ["#7fd3a5","#b9efd0","#3f9f70"]];
  const pen = (w = 1.6) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const THING_ART = {
    fish: c => `<g ${pen()}><path d="M-5 0L-12 -5.500Q-10 0 -12 5.500Z" fill="${COLORS[c][2]}"/><ellipse cx="1.500" rx="9.500" ry="6.200" fill="${COLORS[c][0]}"/></g>
      <path d="M-4 -2.800Q2 -6 7 -2.600Q2 -3.600 -4 -2.800Z" fill="${COLORS[c][1]}"/><circle cx="6.600" cy="-1.400" r="1.500" fill="${INK}"/>`,
    penguin: () => `<path d="M-4 8.500h3M1 8.500h3" stroke="#e8852e" stroke-width="2.600" stroke-linecap="round"/><ellipse rx="7" ry="8.600" fill="#3d5a80" ${pen()}/>
      <ellipse cy="1.800" rx="4.400" ry="5.800" fill="#fff"/><circle cx="-2" cy="-3.400" r="1.100" fill="#fff"/><circle cx="2" cy="-3.400" r="1.100" fill="#fff"/><path d="M-1.600 -1.800h3.200L0 .8Z" fill="#ff9f4a"/>`,
    snowball: () => `<circle r="7.600" fill="#fff" ${pen()}/><path d="M-5 4.500A7 7 0 0 0 6.600 1.500A9 9 0 0 1 -5 4.500Z" fill="#a9cfe4"/>`,
    seal: () => `<path d="M-11 5Q-9 -1 -3 -2Q0 -9 6 -7.500Q11 -5 9.500 1Q9 6 2 6.500H-6L-11 8.500Z" fill="#dcebf3" ${pen()}/><circle cx="4" cy="-3" r="1.200" fill="${INK}"/><circle cx="8.300" cy="-1.800" r="1.400" fill="${INK}"/>`,
    slide: () => THING_ART.seal(),
    box: () => `<rect x="-8" y="-7" width="16" height="14" rx="2" fill="#d08d4e" ${pen()}/><path d="M-8 -1.500H8M0 -7V-1.500" ${pen(1.2)}/>`,
    coin: () => `<circle r="7.600" fill="#ffd45a" ${pen()}/><circle r="4.600" fill="none" stroke="#c98a1c" stroke-width="1.500"/>`,
    treasure: () => `<path d="M-8 -3L-4 -7.500H4L8 -3L0 8Z" fill="#8fe3e0" ${pen()}/><path d="M-8 -3H8M-3 -3L0 8L3 -3" fill="none" ${pen(1)}/>`,
    candle: () => `<rect x="-3.500" y="-2" width="7" height="10.500" rx="1.500" fill="#fff6e0" ${pen()}/><path d="M0 -10Q5 -5 0 -3Q-5 -5 0 -10Z" fill="#ff9f4a" ${pen(1.2)}/>`,
    whale: () => `<path d="M-11 -3L-7 -6L-5 -1Q-1 -6 5 -5Q11 -3 10 2Q8 7 0 7Q-7 6 -8 0Z" fill="#5ca6e8" ${pen()}/><circle cx="6" cy="0" r="1.200" fill="${INK}"/><path d="M4 -6Q3 -10 0 -9.500M4 -6Q5 -10 8 -9.500" fill="none" stroke="#2f93c4" stroke-width="1.500"/>`,
    treat: () => `<path d="M-6 0H6L4.500 8H-4.500Z" fill="#ffb7c8" ${pen()}/><path d="M-8 0Q-7 -8 0 -8.500Q7 -8 8 0Z" fill="#fff" ${pen()}/><circle cy="-8.500" r="2" fill="#ff7b7b" ${pen(1)}/>`,
    basket: () => `<path d="M-8 -1Q0 -15 8 -1" fill="none" ${pen(1.8)}/><path d="M-10 -1H10L7 8.500H-7Z" fill="#d08d4e" ${pen()}/><path d="M-8.500 3.500H8.500" ${pen(1.1)}/>`,
    boat: () => `<path d="M-1 -10V1M-1 -10L8 -1H-1Z" fill="#fff" ${pen()}/><path d="M-11 1H11Q9 8.500 5 8.500H-5Q-9 8.500 -11 1Z" fill="#ff8a73" ${pen()}/>`,
    sun: () => `<circle r="6" fill="#ffd45a" ${pen()}/><path d="M0 -10v1M0 10v-1M-10 0h1M10 0h-1M-7 -7l1 1M7 7l-1 -1M7 -7l-1 1M-7 7l1 -1" ${pen(1.8)}/>`,
    igloo: () => `<path d="M-10 7.500A10 14 0 0 1 10 7.500Z" fill="#e9f7fd" ${pen()}/><path d="M-3 7.500V4A3 3 0 0 1 3 4V7.500Z" fill="#3d7ea6" ${pen(1.2)}/><path d="M-8 1H-1M2 -2H7" ${pen(1)}/>`,
    friend: () => `<g transform="translate(-12 -11) scale(.2)">${freshIds(ANIMAL_SVGS[1])}</g>`,
  };
  const label = (txt, size, fill, y = 0) => `<text y="${(y + size * .35).toFixed(1)}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${fill}" stroke="#fff" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${txt}</text>`;
  const floePath = (w, h) => `M${-w/2 + 5} ${-h/2}H${w/2 - 7}L${w/2} ${-h/2 + 7}V${h/2 - 6}L${w/2 - 6} ${h/2}H${-w/2 + 8}L${-w/2} ${h/2 - 8}V${-h/2 + 6}Z`;

  const ART = {
    thing: p => THING_ART[p.th](p.c || 0),
    ten: p => p.th === "fish"
      ? `<g ${pen(2)}><rect x="-20" y="-12" width="40" height="27" rx="3" fill="#b8743a"/><path d="M-20 -3h40M-20 6h40" stroke-width="1.200"/><rect x="-22" y="-15" width="44" height="8" rx="2.500" fill="#d08d4e"/></g>
         <rect x="-12" y="-5" width="24" height="16" rx="4" fill="#fff6e0" ${pen(1.3)}/><text y="8.500" text-anchor="middle" font-size="15" font-weight="900" fill="${INK}">10</text>`
      : `<path d="${floePath(44, 28)}" transform="translate(0 3)" fill="#7fb9d6" ${pen(1.8)}/><path d="${floePath(44, 28)}" fill="#f4fcff" ${pen(1.8)}/>
         <g transform="translate(-11 0) scale(.85)">${THING_ART[p.th](p.c || 0)}</g><text x="9" y="5.500" text-anchor="middle" font-size="15" font-weight="900" fill="${INK}">10</text>`,
    txt: p => label(p.txt, p.size || 18, p.fill || INK),
    floe: p => `<path d="${floePath(p.w, p.h)}" transform="translate(0 4)" fill="#7fb9d6" ${pen(2)}/><path d="${floePath(p.w, p.h)}" fill="${p.fill || "#f4fcff"}" ${pen(2)}/>
      ${p.txt === undefined ? "" : p.th ? `<g transform="translate(${p.w * (p.txt > 9 ? .27 : .24)} 0) scale(${p.txt > 9 ? .62 : .8})">${THING_ART[p.th](0)}</g><text x="${-p.w * (p.txt > 9 ? .19 : .16)}" y="6" text-anchor="middle" font-size="17" font-weight="900" fill="${INK}">${p.txt}</text>`
        : `<text y="${p.size ? p.size * .35 : 6.5}" text-anchor="middle" font-size="${p.size || 18}" font-weight="900" fill="${p.ink || INK}">${p.txt}</text>`}`,
    tray: p => { // a frame of ten: two rows of five places
      let cells = "";
      for (let i = 0; i < 10; i++) cells += `<rect x="${(i % 5 - 2.5) * p.cell + 1.5}" y="${(Math.floor(i / 5) - 1) * p.cell + 1.5}" width="${p.cell - 3}" height="${p.cell - 3}" rx="5"${p.glow && i >= p.glow[0] && i < p.glow[1] ? ` fill="#ffe9a0" stroke="#d9742a" stroke-dasharray="4 3"` : ""}/>`;
      return `<rect x="${-2.5 * p.cell - 4}" y="${-p.cell - 4}" width="${5 * p.cell + 8}" height="${2 * p.cell + 8}" rx="9" fill="#a9d6ea" ${pen(2)}/><g fill="#eefaff" stroke="#6fa9c6" stroke-width="1.200">${cells}</g>`;
    },
    cell: p => `<rect x="-12" y="-12" width="24" height="24" rx="4" fill="${p.alt ? "#ffc58c" : "#8fd4f5"}" ${pen(2)}/><path d="M-7 -7H6" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`,
    mark: p => ART.ring(p),
    ring: p => `<rect x="${-p.w/2}" y="${-p.h/2}" width="${p.w}" height="${p.h}" rx="6" fill="${p.fill || "none"}" fill-opacity=".5" stroke="${p.ink || "#c4213a"}" stroke-width="2" stroke-dasharray="4 3"/>`,
    bar: p => {    // left end at 0; `cells` marks single units, tens heavier
      let marks = "";
      if (p.cells) for (let i = 1; i < p.cells; i++) { if (p.w / p.cells < 7 && (i + (p.from || 0)) % 10) continue; const x = p.w * i / p.cells; marks += `<path d="M${x.toFixed(1)} 1V${p.h - 1}" stroke="${INK}" stroke-width="${(i + (p.from || 0)) % 10 ? .7 : 1.8}" opacity="${(i + (p.from || 0)) % 10 ? .4 : .8}"/>`; }
      return `<rect width="${p.w}" height="${p.h}" rx="5" fill="${p.fill}" ${pen(2)}/><path d="M5 ${p.h * .22}H${Math.max(6, p.w - 5)}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>${marks}`;
    },
    cover: p => `<path d="M0 ${p.h}V8Q${p.w * .15} -5 ${p.w * .3} 3Q${p.w * .5} -7 ${p.w * .7} 3Q${p.w * .88} -5 ${p.w} 8V${p.h}Z" fill="#fff" ${pen(2)}/>${p.w > 16 ? `<text x="${p.w / 2}" y="${p.h * .5 + 9}" text-anchor="middle" font-size="22" font-weight="900" fill="#1a5c88">?</text>` : ""}`,
    arc: p => `<path d="M0 0Q${p.w / 2} ${-p.h * 2} ${p.w} 0" fill="none" stroke="${p.ink}" stroke-width="2.600" stroke-linecap="round"/>${Math.abs(p.w) < 18 ? "" : `<path d="M${p.w} 0l${p.w < 0 ? 7 : -7} -2.500M${p.w} 0l${p.w < 0 ? 1.5 : -1.5} -7.500" stroke="${p.ink}" stroke-width="2.600" stroke-linecap="round"/>`}`,
    line: p => { let m = ""; for (let i = 0; i <= p.n; i++) { const x = p.w * i / p.n; m += `<path d="M${x} -6V6" ${pen(2)}/>`; } return `<path d="M0 0H${p.w}" ${pen(3)}/>${m}`; },
    dash: p => `<path d="M0 0V${p.h}" stroke="#c4213a" stroke-width="2.500" stroke-dasharray="5 4"/>`,
    scale: () => `<path d="M-14 38L0 2L14 38Z" fill="#8a5a30" ${pen(2)}/><rect x="-152" y="-4" width="304" height="8" rx="4" fill="#d08d4e" ${pen(2)}/><circle r="5" fill="#ffd45a" ${pen(1.6)}/>`,
    bag: p => `<path d="M-11 -14Q-20 4 -15 16H15Q20 4 11 -14Q5 -10 0 -14Q-5 -10 -11 -14Z" fill="#c9a26b" ${pen(2)}/><path d="M-10 -12Q0 -7 10 -12" fill="none" ${pen(2)}/>${label(p.txt, 17, INK, 3)}`,
    card: p => `<rect x="${-p.w/2}" y="-46" width="${p.w}" height="92" rx="12" fill="#fff" ${pen(2)}/>${label(p.txt, 27, INK, -21)}${p.th ? `<g transform="translate(0 9) scale(1.150)">${THING_ART[p.th](0)}</g>` : ""}
      <text y="37" text-anchor="middle" font-size="13" font-weight="800" fill="${INK}"${p.lab.length * 7.3 > p.w - 8 ? ` textLength="${p.w - 10}" lengthAdjust="spacingAndGlyphs"` : ""}>${p.lab}</text>`,
    who: p => p.i < 0 ? `<g transform="translate(-19 -16) scale(.146)"><use href="#sausage-body"/></g>` : `<g transform="translate(-16 -15) scale(.27)">${freshIds(ANIMAL_SVGS[p.i])}</g>`,
    sum: p => {    // the sum with the part that goes first in a frame
      const size = 32, w = s => [...s].reduce((n, ch) => n + (/\d/.test(ch) ? 18.5 : ch === " " ? 8 : /[()]/.test(ch) ? 12 : 19), 0);
      const all = p.parts.reduce((n, s) => n + w(s.trim()) + 14, -14);
      let x = -all / 2, out = "";
      p.parts.forEach((s, i) => {
        s = s.trim();
        const ww = w(s);
        if (i === p.hot) out += `<rect x="${x - 7}" y="-26" width="${ww + 14}" height="50" rx="12" fill="#ffe9a0" stroke="#d9742a" stroke-width="3"/><circle cx="${x + ww / 2}" cy="-32" r="13" fill="#a5430f" stroke="#fff" stroke-width="2.500"/><text x="${x + ww / 2}" y="-25.500" text-anchor="middle" font-size="18" font-weight="900" fill="#fff">1</text>`;
        out += `<text x="${x + ww / 2}" y="11" text-anchor="middle" font-size="${size}" font-weight="900" fill="${INK}" textLength="${Math.max(1, ww - 3)}" lengthAdjust="spacingAndGlyphs">${s}</text>`;
        x += ww + 14;
      });
      return out;
    },
  };
  const BACK = ["mark","floe","tray","bar","line","scale","card"], FRONT = ["txt","arc","dash","ring","cover"];

  // ═══ 4. Plans ══════════════════════════════════════════════════════════════
  // A step is { items, say, eq }. An item keeps its id from step to step, so the
  // screen knows what moved. v — how many it stands for; ans — it is part of the
  // answer: over the last step those add up to the right answer. `unit` marks a
  // text that is only the name of a ten.
  const it = (id, k, x, y, p = {}, more = {}) => ({ id, k, x, y, s: 1, o: 1, p, ...more });
  const text = (id, txt, x, y, size, fill, more) => it(id, "txt", x, y, { txt: String(txt), size, fill }, more);
  const step = (items, say, eq = "") => ({ items, say, eq });
  const GOOD = "#0e6b4c", LESS = "#b3203a", SIDE = ["#a5430f", "#1a5c88", "#2c7a50"];
  const M = "−";

  // n things in a box w×h around (cx, cy): the biggest size that fits.
  // Past five they stand in fives, easy to count at a glance.
  function fit(n, w, h, top = 1.3, low = .42) {
    for (let s = top; s >= low; s -= .05) {
      const room = Math.floor(w / (25 * s)), cols = n > 5 && w >= 80 ? (room < 5 ? 0 : n > 10 && room >= 10 ? 10 : 5) : Math.min(n, room);
      if (cols && Math.ceil(n / cols) * 18 * s <= h) return { s, cols };
    }
    return null;
  }
  function grid(i, n, { s, cols }, cx, cy) {
    return { x: cx + (i % cols - (Math.min(cols, n) - 1) / 2) * 25 * s, y: cy + (Math.floor(i / cols) - (Math.ceil(n / cols) - 1) / 2) * 18 * s, s };
  }

  // ── Up to twenty: frames of ten ────────────────────────────────────────────
  function addFrames(a, b, th) {
    const first = a >= b ? 0 : 1, big = Math.max(a, b), small = Math.min(a, b), sum = a + b;
    const eq = `${a} + ${b} = ${sum}`;
    const start = `${many(big, th)} ${L("and", "и ещё")} ${small}${L(" more.", ".")}`;
    const fish = (g, i, pos, more) => it(`${g}${i}`, "thing", pos.x, pos.y, { th, c: g === "a" ? first : 1 - first }, { v: 1, s: pos.s, ...more });
    const all = place => [...Array(big).keys()].map(i => fish("a", i, place(i))).concat([...Array(small).keys()].map(i => fish("b", i, place(big + i))));
    if (sum <= 10) {
      const cell = i => ({ x: 160 + (i % 5 - 2) * 44, y: 24 + Math.floor(i / 5) * 44 + 4, s: 1.5 });
      const wait = i => ({ x: 160 + (i - (small - 1) / 2) * 38, y: 134, s: 1.5 });
      const tray = it("t", "tray", 160, 50, { cell: 44 });
      const begin = [tray, ...all(i => i < big ? cell(i) : wait(i - big)), text("nb", `+${small}`, 24, 134, 20, SIDE[1 - first])];
      const nums = [...Array(small).keys()].map(i => { const c = cell(big + i); return text(`n${i}`, big + i + 1, c.x + 13, c.y - 13, 15, GOOD); });
      const inTray = all(cell).map(f => ({ ...f, ans: true }));
      return { hint: step(begin, ""), steps: [
        step(begin, start),
        step([tray, ...inTray.map(f => ({ ...f, ans: false })), ...nums], `${L("Count on", "Считаем дальше")}: ${nums.map(n => n.p.txt).join(", ")}.`),
        step([tray, ...inTray, text("sum", sum, 160, 132, 34, GOOD)], `${L("Together", "Вместе")}: ${many(sum, th)}.`, eq),
      ] };
    }
    const need = 10 - big, rest = small - need;
    const cell = i => ({ x: (i < 10 ? 82 : 238) + (i % 5 - 2) * 28, y: 66 + (Math.floor(i % 10 / 5) - .5) * 28, s: 1.05 });
    const trays = glow => [it("t0", "tray", 82, 66, { cell: 28, ...(glow ? { glow: [big, 10] } : {}) }), it("t1", "tray", 238, 66, { cell: 28 })];
    const tags = (l, r, c) => [text("l", l, 82, 122, 26, c || SIDE[first]), text("r", r, 238, 122, 26, c || SIDE[1 - first])];
    const begin = glow => [...trays(glow), ...all(i => cell(i < big ? i : 10 + i - big)), ...tags(big, small)];
    const done = all(i => cell(i)).map(f => ({ ...f, ans: true }));
    return { hint: { ...step(begin(need > 0), ""), eq: need ? `${big} + ? = 10` : "" }, steps: [
      step(begin(false), start),
      ...(need ? [step([...trays(false), ...all(cell), ...tags(10, rest)], L(`Fill the frame up to ten: move ${need}.`, `Дополним до десяти: переносим ${need}.`), `${big} + ${need} = 10`)] : []),
      step([...trays(false), ...done, ...tags(10, rest, GOOD), text("plus", "+", 160, 122, 24, GOOD)], L(`10 and ${rest} more make ${sum}.`, `10 и ещё ${rest} — это ${sum}.`), eq),
    ] };
  }

  function subFrames(a, b, th) {
    const left = a - b, two = a > 10;
    const cell = i => two
      ? { x: (i < 10 ? 82 : 238) + (i % 5 - 2) * 28, y: 48 + (Math.floor(i % 10 / 5) - .5) * 28, s: 1.05 }
      : { x: 160 + (i % 5 - 2) * 40, y: 48 + (Math.floor(i / 5) - .5) * 40, s: 1.4 };
    const trays = two ? [it("t0", "tray", 82, 48, { cell: 28 }), it("t1", "tray", 238, 48, { cell: 28 })] : [it("t0", "tray", 160, 48, { cell: 40 })];
    const away = k => ({ x: 160 + (k - (b - 1) / 2) * Math.min(26, 290 / b), y: 142, s: Math.min(1, 290 / b / 25) });
    const show = (gone, ans) => [...Array(a).keys()].map(i => {
      const k = a - 1 - i, out = k < gone, pos = out ? away(k) : cell(i);
      return it(`f${i}`, "thing", pos.x, pos.y, { th }, { s: pos.s, o: out ? .5 : 1, v: out ? 0 : 1, ans: !!ans && !out });
    });
    const minus = n => text("m", `${M}${n}`, 160, 116, 22, LESS);
    const rings = [...Array(b).keys()].map(k => { const c = cell(a - 1 - k); return it(`r${k}`, "ring", c.x, c.y, { w: 25 * c.s, h: 24 * c.s }); });
    const over = a - 10, say0 = L(`There were ${many(a, th)}. Take away ${b}.`, `Было: ${many(a, th)}. Убираем ${b}.`);
    const begin = [...trays, ...show(0), ...rings, minus(b)];
    const end = step([...trays, ...show(b, true), text("left", left, 160, 112, 30, GOOD)],
      left ? L(`${many(left, th)} left.`, `Осталось: ${many(left, th)}.`) : L("Nothing is left.", "Ничего не осталось."), `${a} ${M} ${b} = ${left}`);
    return { hint: step(begin, ""), steps: [step(begin, say0),
      ...(two && b > over ? [step([...trays, ...show(over), minus(over)], L(`First take ${over}: that leaves 10.`, `Сначала убираем ${over} — остаётся 10.`), `${a} ${M} ${over} = 10`),
        step([...trays, ...show(b), minus(b - over)], L(`Then ${b - over} more.`, `Потом ещё ${b - over}.`), `10 ${M} ${b - over} = ${left}`)]
      : [step([...trays, ...show(b), minus(b)], L(`${b} swim away.`, `Убрали ${b}.`))]), end] };
  }

  // ── Bigger numbers: crates of ten and single fish ──────────────────────────
  const row = (i, n, per, cx, y, dx, dy) => ({ x: cx + (i % per - (Math.min(per, n) - 1) / 2) * dx, y: y + Math.floor(i / per) * dy });

  function addCrates(nums, th) {
    const sum = nums.reduce((x, y) => x + y, 0), k = nums.length, colW = W / k;
    const tens = [], ones = [];
    nums.forEach((n, g) => {
      for (let i = 0; i < Math.floor(n / 10); i++) tens.push({ id: `t${g}_${i}`, g, i });
      for (let i = 0; i < n % 10; i++) ones.push({ id: `o${g}_${i}`, g, i });
    });
    const own = (list, g) => list.filter(e => e.g === g).length;
    const apart = g => {
      const cx = colW * (g + .5), per = k === 2 ? 4 : 2, dx = k === 2 ? 37 : 40, os = k === 2 ? 1.05 : .95, od = k === 2 ? 28 : 25, op = k === 2 ? 5 : 4;
      const T = own(tens, g), rowsT = Math.ceil(T / per), up = rowsT > 1 ? 0 : 8;
      return [text(`n${g}`, nums[g], cx, 13, 24, SIDE[g]),
        ...tens.filter(e => e.g === g).map(e => { const q = row(e.i, T, per, cx, 44 + up, dx, 30); return it(e.id, "ten", q.x, q.y, { th }, { s: .8, v: 10 }); }),
        ...ones.filter(e => e.g === g).map(e => { const q = row(e.i, own(ones, g), op, cx, !tens.length ? 62 : k === 2 ? 112 : 90, od, 24); return it(e.id, "thing", q.x, q.y, { th, c: g }, { s: os, v: 1 }); })];
    };
    // Groups `from` put together: crates above, single ones below in rows of ten.
    const joined = (groups, packed, opt = {}) => {
      const { w = W, cx = W / 2, ans = false, glow = false } = opt;
      const T = tens.filter(e => groups.includes(e.g)), O = ones.filter(e => groups.includes(e.g));
      const packs = packed ? Math.floor(O.length / 10) : 0, all = T.length + packs, per = Math.floor(w / 42);
      const dy = all > per ? 30 : 0, at = i => row(i, all, per, cx, dy ? 24 : 34, 41, dy), items = [];
      T.forEach((e, i) => { const q = at(i); items.push(it(e.id, "ten", q.x, q.y, { th }, { s: .86, v: 10, ans })); });
      for (let p = 0; p < packs; p++) { const q = at(T.length + p); items.push(it(`p${groups.length}_${p}`, "ten", q.x, q.y, { th }, { s: .86, v: 10, ans, from: { x: cx, y: 100, s: 1.4 } })); }
      const d = Math.min(29, (w - 12) / 10), s = d / 26;
      O.forEach((e, i) => {
        if (i < packs * 10) { const q = at(T.length + Math.floor(i / 10)); items.push(it(e.id, "thing", q.x, q.y, { th, c: e.g }, { s: .3, o: 0, v: 0 })); return; }
        const j = i - packs * 10, n = O.length - packs * 10, q = row(j, n, 10, cx, packed ? 98 : n > 20 ? 88 : 96, d, 24);
        items.push(it(e.id, "thing", q.x, q.y, { th, c: e.g }, { s, v: 1, ans }));
      });
      if (glow && O.length > 9) items.push(it("glow", "mark", cx, O.length > 20 ? 88 : 96, { w: d * 10 + 6, h: 24, ink: "#d9742a", fill: "#ffe9a0" }));
      return { items, T: all, o: O.length - packs * 10, O: O.length };
    };
    const eq = `${nums.join(" + ")} = ${sum}`;
    if (k === 3) {
      const [a, b, c] = nums, ab = joined([0, 1], true, { w: 214, cx: 108 }), all = joined([0, 1, 2], true, { ans: true });
      const third = apart(2);
      return { hint: step([...apart(0), ...apart(1), ...apart(2)], ""), steps: [
        step([...apart(0), ...apart(1), ...apart(2)], L("Three groups, one by one.", "Складываем по очереди.")),
        step([...ab.items, text("ab", a + b, 108, 146, 26, INK), ...third], L("First the first two.", "Сначала первые две."), `${a} + ${b} = ${a + b}`),
        step([...all.items, text("sum", sum, 160, 144, 30, GOOD)], L(`Then add ${c}. That makes ${sum}.`, `Потом ещё ${c}. Стало ${sum}.`), `${a + b} + ${c} = ${sum}`)] };
    }
    const O = ones.length, carry = O > 9, last = joined([0, 1], true, { ans: true });
    const [oa, ob] = nums.map(n => n % 10);
    const steps = [step([...apart(0), ...apart(1)], th === "fish" ? L("A crate holds 10 fish.", "В каждом ящике 10 рыбок.") : L("One floe is a ten.", "Одна льдина — это десяток."))];
    if (carry) {
      steps.push(step(joined([0, 1], false, { glow: true }).items, L(`Together ${O}. There is a ten!`, `Вместе ${O}. Есть десяток!`), `${oa} + ${ob} = ${O}`));
      steps.push(step(joined([0, 1], true).items, th === "fish" ? L("Exactly 10! They go into a crate.", "Ровно 10! Убираем их в ящик.") : L("Exactly 10! One more ten.", "Ровно 10! Ещё один десяток."), O > 10 ? `${O} = 10 + ${O - 10}` : ""));
    } else steps.push(step(joined([0, 1], false).items, th === "fish" ? L("Crates to crates, fish to fish.", "Ящики к ящикам, рыбки к рыбкам.") : L("Tens to tens, ones to ones.", "Десятки к десяткам, единицы к единицам."), oa && ob ? `${oa} + ${ob} = ${O}` : ""));
    steps.push(step([...last.items, text("sum", sum, 160, 140, 34, GOOD)], `${madeOf(sum, th)} — ${L("that is", "это")} ${sum}.`, eq));
    return { hint: steps[0], steps };
  }

  function subCrates(a, b, th) {
    const Ta = Math.floor(a / 10), oa = a % 10, Tb = Math.floor(b / 10), ob = b % 10, open = oa < ob, left = a - b;
    const keepT = Ta - Tb - (open ? 1 : 0), have = oa + (open ? 10 : 0);
    const T = i => row(i, Ta, 5, 100, Ta > 10 ? 38 : 42, 39, Ta > 10 ? 24 : 30), O = (i, n) => row(i, n, 7, 100, n > 7 ? 104 : 112, 27, 20);
    const slotT = i => row(i, Tb, 3, 262, 42, 36, 27), slotO = i => row(i, ob, 5, 262, 112, 21, 20);
    const slots = [...Array(Tb).keys()].map(i => { const q = slotT(i); return it(`sT${i}`, "mark", q.x, q.y, { w: 32, h: 23, fill: "#fff" }); })
      .concat([...Array(ob).keys()].map(i => { const q = slotO(i); return it(`sO${i}`, "mark", q.x, q.y, { w: 19, h: 14, fill: "#fff" }); }));
    const head = [text("a", a, 100, 13, 24, SIDE[0]), text("b", `${M}${b}`, 262, 13, 24, LESS)];
    // stage: 0 as it was, 1 a crate opened, 2 given away, 3 what is left
    const items = stage => {
      const out = [], broken = open && stage > 0, gone = stage > 1, end = stage === 3;
      for (let i = 0; i < Ta; i++) {
        if (broken && i === Ta - 1) continue;                    // the opened crate
        const g = gone && i >= keepT, q = g ? slotT(i - keepT) : T(i);
        out.push(it(`t${i}`, "ten", q.x, q.y, { th }, { s: g ? .7 : .84, o: end && g ? .35 : 1, v: g ? 0 : 10, ans: end && !g }));
      }
      const n = broken ? have : oa, from = open ? { ...T(Ta - 1), s: .5 } : undefined;
      for (let i = 0; i < n; i++) {
        const stay = have - ob, g = gone && i >= stay, q = g ? slotO(i - stay) : gone ? O(i, stay) : O(i, n);
        out.push(it(`o${i}`, "thing", q.x, q.y, { th }, { s: g ? .8 : 1.02, o: end && g ? .35 : 1, v: g ? 0 : 1, ans: end && !g, ...(i >= oa ? { from } : {}) }));
      }
      return out;
    };
    const begin = [...head, ...slots, ...items(0)];
    const steps = [step(begin, L(`We have ${a}. Give away ${b}.`, `Есть ${a}. Нужно отдать ${b}.`))];
    if (open) steps.push(step([...head, ...slots, ...items(1)], th === "fish" ? L("Not enough fish. Open a crate!", "Рыбок не хватает. Открываем ящик!") : L("Not enough ones. Open a ten!", "Единиц не хватает. Открываем десяток!"), `${oa} + 10 = ${have}`));
    steps.push(step([...head, ...slots, ...items(2)], open ? L("Now there are enough. Give them away.", "Теперь хватает. Отдаём.") : L("Give away ones from ones, tens from tens.", "Единицы от единиц, десятки от десятков."), ob ? `${have} ${M} ${ob} = ${have - ob}` : ""));
    steps.push(step([text("sum", left, 100, 13, 30, GOOD), text("b", `${M}${b}`, 262, 13, 24, LESS, { o: .4 }), ...items(3)], `${L("Left", "Осталось")}: ${madeOf(left, th)}.`, `${a} ${M} ${b} = ${left}`));
    return { hint: steps[0], steps };
  }

  const addPlan = (a, b, th = "fish") => a <= 10 && b <= 10 ? addFrames(a, b, th) : addCrates([a, b], th);
  const subPlan = (a, b, th = "fish") => a <= 20 ? subFrames(a, b, th) : subCrates(a, b, th);

  // ── Equal groups ───────────────────────────────────────────────────────────
  // g groups of n: small ones as rows of fish, big ones as floes, five in a row.
  const floeAt = (i, g) => g <= 5 ? { x: 160 + (i - (g - 1) / 2) * 63, y: 72 } : { x: 32 + (i % 5) * 55, y: (g > 10 ? 28 : 48) + Math.floor(i / 5) * 50 };
  const floeOf = (i, g, n, th, more) => { const q = floeAt(i, g); return it(`g${i}`, "floe", q.x, q.y, { w: 51, h: 31, txt: n, th }, { s: g <= 5 ? 1.15 : 1, ...more }); };
  const below = (i, g, n, id, good) => { const q = floeAt(i, g); return text(`${id}${i}`, n, q.x, q.y + (g <= 5 ? 38 : 27), g <= 5 ? 22 : 15, good ? GOOD : INK); };
  function groupsPlan(g, n, th = "fish") {
    const p = g * n, eq = `${g} × ${n} = ${p}`;
    const inOne = L(`${many(n, th)} in one row.`, `В одном ряду ${many(n, th)}.`);
    if (p <= 40 && g <= 5 && n <= 10) {
      const dy = Math.min(38, 150 / g), sx = Math.min(1.5, dy / 21, 262 / n / 25), dx = 25 * sx;
      const rows = (upto, ans) => [...Array(upto * n).keys()].map(i => it(`f${i}`, "thing", 20 + (i % n) * dx + 262 / 2 - n * dx / 2, 80 + (Math.floor(i / n) - (g - 1) / 2) * dy, { th, c: Math.floor(i / n) % 2 }, { s: sx, v: 1, ans }));
      const sums = [...Array(g).keys()].map(r => text(`s${r}`, (r + 1) * n, 299, 80 + (r - (g - 1) / 2) * dy, r === g - 1 ? 24 : 18, r === g - 1 ? GOOD : INK));
      return { hint: step([...rows(g), text("q", "?", 299, 80, 28, SIDE[1])], ""), steps: [
        step(rows(1), inOne),
        ...(g > 1 ? [step(rows(g), L(`${g} rows like this.`, `Таких рядов: ${g}.`))] : []),
        step([...rows(g, true), ...sums], g > 1 ? L(`Count by ${n}s: ${sums.map(s => s.p.txt).join(", ")}.`, `Считаем по ${n}: ${sums.map(s => s.p.txt).join(", ")}.`) : many(p, th) + ".", eq)] };
    }
    const f = fit(n, 210, 100, 1.7), rows = Math.ceil(g / 5);
    const one = [it("big", "floe", 160, 80, { w: 250, h: 126 }), ...(f ? [...Array(n).keys()].map(i => { const q = grid(i, n, f, 160, 80); return it(`f${i}`, "thing", q.x, q.y, { th }, { s: q.s, v: 1 }); }) : pile(n, 160, 80, 230, 110, th, "f"))];
    const floes = ans => [...Array(g).keys()].map(i => floeOf(i, g, n, th, { v: n, ans }));
    const row5 = [...Array(rows).keys()].map(r => Math.min(5, g - r * 5) * n);
    const sums = row5.map((v, r) => text(`s${r}`, v, 301, floeAt(r * 5, g).y, 20, SIDE[1]));
    const total = text("sum", p, 160, rows === 3 ? 148 : 140, 34, GOOD), q = text("q", "?", g > 5 ? 301 : 160, g > 5 ? 80 : 136, 30, SIDE[1]);
    return { hint: step([...floes(), q], ""), steps: [
      step(one, L(`${many(n, th)} on one floe.`, `На одной льдине ${many(n, th)}.`)),
      step(floes(), L(`${g} floes like this.`, `Таких льдин: ${g}.`)),
      ...(g > 5 ? [step([...floes(), ...sums], L(`5 floes make ${5 * n}. Add the rest.`, `5 льдин — это ${5 * n}. И остальные.`), `${row5.join(" + ")} = ${p}`),
        step([...floes(true), ...sums, total], L(`Together ${p}.`, `Вместе ${p}.`), eq)]
      : [step([...floes(true), ...[...Array(g).keys()].map(i => below(i, g, (i + 1) * n, "c", i === g - 1))], L(`Count by ${n}s.`, `Считаем по ${n}: ${[...Array(g).keys()].map(i => (i + 1) * n).join(", ")}.`), eq)]),
    ] };
  }

  // How many groups of n make p?
  function fitPlan(p, n, th = "fish", eq = `${p} ÷ ${n} = ${p / n}`) {
    const g = p / n, list = [...Array(g).keys()], half = 5;
    const goal = text("goal", p, g > 5 ? 301 : 160, g > 5 ? 80 : 136, p > 99 ? 20 : 26, SIDE[0]);
    const floes = (upto, ans) => list.slice(0, upto).map(i => floeOf(i, g, n, th, { v: 1, ans }));
    const upTo = k => list.slice(0, k).map(i => below(i, g, (i + 1) * n, "c", i === g - 1));
    const empty = [0, 1].map(i => { const q = floeAt(0, g); return it(`e${i}`, "mark", q.x + (i + 1) * (g <= 5 ? 63 : 55), q.y, { w: 47, h: 29, ink: "#1a5c88", fill: "#fff" }); });
    const begin = [floeOf(0, g, n, th), ...(g > 2 || g === 1 ? empty.slice(0, g > 2 ? 2 : 1) : empty.slice(0, 1)), goal];
    return { hint: step(begin, ""), steps: [
      step(begin, L(`Groups of ${n}. How many make ${p}?`, `Берём по ${n}. Когда будет ${p}?`)),
      ...(g > 5 ? [step([...floes(half), ...upTo(half), goal], L(`Count by ${n}s.`, `Считаем по ${n}.`), `${half} × ${n} = ${half * n}`)] : []),
      step([...floes(g), ...upTo(g), goal], L(`We got to ${p}!`, `Дошли до ${p}!`), `${g} × ${n} = ${p}`),
      step([...floes(g, true), ...list.map(i => below(i, g, i + 1, "m", true)), goal], L(`Now count the floes: ${g}.`, `Теперь считаем льдины: ${g}.`), eq)] };
  }

  // p shared equally between g friends (or equal bags of an equation).
  function sharePlan(p, g, th = "fish", opt = {}) {
    const q = p / g, eq = opt.eq || `${p} ÷ ${g} = ${q}`, per = Math.min(5, g), rows = Math.ceil(g / 5);
    const cw = 312 / per, w = Math.min(cw - 6, 128), h = rows === 1 ? 74 : 32, who = opt.bags ? null : [1, 0, 2, 3, 5, 6, 8, 9, 7, 4];
    const at = i => ({ x: 160 + (i % 5 - (Math.min(5, g - Math.floor(i / 5) * 5) - 1) / 2) * cw, y: (rows === 1 ? 114 : 76) + Math.floor(i / 5) * 62 });
    const f = p <= 40 ? fit(q, w - 8, h - 8, 1.3, .6) : null;
    const pileAt = { x: 160, y: 15 };
    const stock = n => [it("stock", "floe", 160, 15, { w: 74, h: 26, txt: n, th })];
    const plates = [...Array(g).keys()].flatMap(i => { const c = at(i); return [
      it(`w${i}`, "floe", c.x, c.y, { w, h }), ...(who ? [it(`h${i}`, "who", c.x, c.y - h / 2 - 11, { i: who[i] }, { s: rows === 1 ? 1.1 : .78 })] : [])]; });
    const hand = (upto, ans) => [...Array(g).keys()].flatMap(i => [...Array(upto).keys()].map(j => {
      const c = at(i), s = grid(j, q, f, c.x, c.y);
      return it(`f${i}_${j}`, "thing", s.x, s.y, { th }, { s: s.s, v: 1, ans: !!ans && i === 0, from: { ...pileAt, s: .6 } });
    }));
    const begin = [...stock(p), ...plates];
    const each = opt.bags ? L("on each", "на каждую") : L("each", "каждому"), say0 = opt.bags ? L(`${g} equal floes, ${p} in all.`, `${g} ${ruForm(g, ["одинаковая льдина","одинаковые льдины","одинаковых льдин"])}, всего ${p}.`)
      : L(`Share ${p} equally between ${g}.`, `Делим ${p} поровну на ${g}.`);
    const res = opt.bags ? L(`${q} on each floe.`, `На каждой по ${q}.`) : L(`${q} for each.`, `Каждому по ${q}.`);
    if (f) return { hint: step([...begin, ...(q > 1 ? hand(1) : [])], ""), steps: [
      step(begin, say0),
      ...(q > 1 ? [step([...stock(p - g), ...plates, ...hand(1)], L("One each, and round again.", "По одной — и снова по кругу."), `${p} ${M} ${g} = ${p - g}`)] : []),
      step([...stock(0), ...plates, ...hand(q, true)], L(`All shared. ${res}`, `Раздали всё. ${res}`), eq)] };
    const c1 = q > 10 ? 10 : q > 5 ? 5 : Math.max(1, q - 1), c2 = q - c1;
    const tag = (n, id, ans, dx = 0, fill = INK) => [...Array(g).keys()].map(i => { const c = at(i); return text(`${id}${i}`, n, c.x + dx, c.y, rows === 1 ? 24 : 18, fill, { v: typeof n === "number" ? n : 0, ans: !!ans && i === 0, from: { ...pileAt, s: .6 } }); });
    return { hint: step([...begin, ...tag("?", "a")], ""), steps: [
      step([...begin, ...tag("?", "a")], say0),
      step([...stock(p - g * c1), ...plates, ...tag(c1, "a")], L(`First ${c1} ${each}.`, `Сначала ${each} по ${c1}.`), `${c1} × ${g} = ${c1 * g}`),
      ...(c2 ? [step([...stock(0), ...plates, ...tag(c1, "a", 0, -w * .24), ...tag(`+${c2}`, "b", 0, w * .2)], L(`${p - g * c1} left: ${c2} more ${each}.`, `Осталось ${p - g * c1}: ${each} ещё по ${c2}.`), `${c2} × ${g} = ${c2 * g}`)] : []),
      step([...stock(0), ...plates, ...tag(q, "a", true, 0, GOOD)], res, eq)] };
  }

  // Any number of things in a box: single ones, or crates and single ones.
  function pile(n, cx, cy, w, h, th, id, more = {}) {
    const f = n <= 12 && fit(n, w, h, 1.4);
    if (f) return [...Array(n).keys()].map(i => { const q = grid(i, n, f, cx, cy); return it(`${id}${i}`, "thing", q.x, q.y, { th }, { s: q.s, v: 1, ...more }); });
    const T = Math.floor(n / 10), o = n % 10, per = Math.max(1, Math.floor(w / 36)), rT = Math.ceil(T / per), perO = Math.max(1, Math.min(5, Math.floor(w / 21))), rO = Math.ceil(o / perO);
    const all = rT * 25 + rO * 17, k = Math.min(1, h / all), top = cy - all * k / 2;
    return [...Array(T).keys()].map(i => { const q = row(i, T, per, cx, top + 12 * k, 36 * k, 25 * k); return it(`${id}t${i}`, "ten", q.x, q.y, { th }, { s: .76 * k, v: 10, ...more }); })
      .concat([...Array(o).keys()].map(i => { const q = row(i, o, perO, cx, top + (rT * 25 + 9) * k, 21 * k, 17 * k); return it(`${id}o${i}`, "thing", q.x, q.y, { th }, { s: .8 * k, v: 1, ...more }); }));
  }

  // ── A bar with a covered part ──────────────────────────────────────────────
  function barPlan(known, total, eq) {
    const x0 = 12, w = 296, u = total - known, px = n => x0 + w * n / total, cells = total;
    const ten = Math.ceil((known + 1) / 10) * 10, via = known % 10 && ten < total;
    const whole = [text("T", total, 160, 12, 22, SIDE[0]), it("whole", "bar", x0, 25, { w, h: 26, fill: "#ffc58c", cells })];
    const kx = Math.max(24, Math.min(px(known) - w * known / total / 2, 296));
    const part = [it("known", "bar", x0, 62, { w: w * known / total, h: 28, fill: "#8fd4f5", cells: cells && known }), text("K", known, kx, 105, 20, SIDE[1])];
    const cover = it("cover", "cover", px(known), 60, { w: w * u / total, h: 30 });
    const hid = it("u", "bar", px(known), 62, { w: w * u / total, h: 28, fill: "#a8e6c3", cells: cells && u, from: known }, { v: u, ans: true });
    const ends = via ? [known, ten, total] : [known, total];
    let last = Math.max(kx + 14, 0);
    const hops = ends.slice(1).flatMap((e, i) => {
      const from = ends[i], aw = px(e) - px(from), mid = Math.min(304, Math.max(px(from) + aw / 2, last + 18));
      last = mid + 14;
      return [it(`a${i}`, "arc", px(from), 104, { w: aw, h: 11, ink: "#2c7a50" }, { flip: true }), text(`h${i}`, `+${e - from}`, mid, 134, 19, "#2c7a50")];
    });
    const q = text("q", "?", Math.min(300, Math.max(kx + 28, px(known) + w * u / total / 2)), 132, 26, SIDE[1]);
    const begin = [...whole, ...part, cover, ...(w * u / total > 16 ? [] : [q])];
    return { hint: step(begin, ""), steps: [
      step(begin, L(`${total} in all. ${known} we see, the rest is hidden.`, `Всего ${total}, видно ${known}. Что спрятано?`)),
      step([...whole, ...part, cover, ...hops], via ? L(`From ${known} to ${ten}, then to ${total}.`, `От ${known} до ${ten}, потом до ${total}.`) : L(`Go on from ${known} to ${total}.`, `Идём от ${known} до ${total}.`), via ? `${ten - known} + ${total - ten} = ${u}` : ""),
      step([...whole, ...part, hid, text("U", u, Math.min(296, Math.max(kx + 30, px(known) + w * u / total / 2)), 128, 30, GOOD)], L(`The hidden part is ${u}.`, `Спрятано ${u}.`), eq || `${total} ${M} ${known} = ${u}`)] };
  }

  // ── x + a = s on a balance scale ───────────────────────────────────────────
  function balancePlan(a, s) {
    const x = s - a, per = 5, dx = 25, dy = 19, base = 101;
    const at = (i, x0) => ({ x: x0 + (i % per) * dx, y: base - Math.floor(i / per) * dy, s: 1 });
    const side = (id, n, x0, off, ans) => [...Array(n).keys()].map(i => {
      const out = off && i >= n - a, q = at(i, x0);
      return it(`${id}${i}`, "thing", q.x, out ? -14 : q.y, { th: "fish", c: i >= n - a ? 1 : 0 }, { s: q.s, o: out ? 0 : 1, v: out ? 0 : 1, ans: !!ans && !out });
    });
    const scale = it("sc", "scale", 160, 118);
    const bag = txt => it("bag", "bag", 24, 95, { txt }, { s: 1.15 });
    const begin = [scale, bag("x"), ...side("l", a, 58, false), ...side("r", s, 190, false), text("la", `+${a}`, 100, 146, 20, SIDE[1]), text("ls", s, 236, 146, 22, INK)];
    return { hint: step(begin, ""), steps: [
      step(begin, L("The scale is level.", "На весах поровну.")),
      step([scale, bag("x"), ...side("l", a, 58, true), ...side("r", s, 190, true), text("la", `${M}${a}`, 100, 146, 20, LESS), text("ls", `${M}${a}`, 236, 146, 20, LESS)], L(`Take ${a} off each side.`, `Снимаем по ${a} с каждой стороны.`), `${s} ${M} ${a} = ${x}`),
      step([scale, bag(x), ...side("l", a, 58, true), ...side("r", s, 190, true, true), text("ls", x, 236, 146, 28, GOOD)], L(`So the bag holds ${x}.`, `Значит, в мешке ${x}.`), `x = ${x}`)] };
  }

  // ── x × x = p: rows of x are laid until there are as many rows as in a row ──
  function squarePlan(p) {
    const x = Math.sqrt(p), c = 128 / x, size = Math.min(20, c * .95), at = i => 66 + (i - (x - 1) / 2) * c;
    const rows = (n, end) => [...Array(n).keys()].flatMap(r => [
      ...[...Array(x).keys()].map(k => it(`q${r}_${k}`, "cell", 160 + at(k) - 66, at(r), { alt: r % 2 }, { s: c / 25, v: 1, ans: !!end && k === 0, from: { x: 160 + at(k) - 66, y: at(Math.max(0, r - 1)), s: c / 25 } })),
      text(`n${r}`, r + 1, 82, at(r), end && r === x - 1 ? Math.min(26, c * 1.15) : size, end && r === x - 1 ? GOOD : SIDE[1]),
      text(`c${r}`, (r + 1) * x, 244, at(r), end && r === x - 1 ? Math.min(26, c * 1.15) : size, SIDE[0])]);
    const wide = (end, y = 146) => text("s", x, 160, y, end ? 26 : 22, end ? GOOD : INK), gap = it("gap", "mark", 160, at(x - 1), { w: 128, h: c - 2, fill: "#fff" });
    const begin = [it("sq", "floe", 160, 64, { w: 124, h: 120, txt: p, size: 40 }), text("s", "?", 160, 146, 26, SIDE[1]), text("s2", "?", 82, 66, 26, SIDE[1])];
    return { hint: step(begin, ""), steps: [
      step(begin, L(`${p} in all. As many rows as there are in each row.`, `Всего ${p}. Рядов столько же, сколько в каждом ряду.`)),
      step([...rows(1), wide(false, at(0) + c / 2 + 16)], L(`Let us check ${x}. Put ${x} in a row.`, `Проверим ${x}. Кладём ряд: в нём ${x}.`), `1 × ${x} = ${x}`),
      step([...rows(x - 1), gap, wide()], L(`${x - 1} rows, but ${x} in each row. One more row!`, `Рядов ${x - 1}, а в ряду ${x}. Нужен ещё ряд!`), `${x - 1} × ${x} = ${(x - 1) * x}`),
      step([...rows(x, true), wide(true)], L(`${x} rows, ${x} in each row: ${p}. So x = ${x}.`, `Рядов ${x} и в ряду ${x}: всего ${p}. Значит, x = ${x}.`), `${x} × ${x} = ${p}`)] };
  }

  // ── Number patterns: hops over floes ───────────────────────────────────────
  function seqPlan(m) {
    const all = [...m.n, m.answer], k = all.length, dx = 306 / k, x = i => 7 + dx * (i + .5), y = 96;
    const sign = m.times ? `×${m.times}` : m.by > 0 ? `+${m.by}` : `${M}${-m.by}`, ink = m.by < 0 ? LESS : "#2c7a50";
    const floes = open => all.map((n, i) => it(`f${i}`, "floe", x(i), y, { w: Math.min(56, dx - 6), h: 36, txt: i < k - 1 || open ? n : "?", fill: i === k - 1 ? "#ffe9a0" : undefined }, i === k - 1 && open ? { v: n, ans: true } : {}));
    const arcs = n => [...Array(n).keys()].flatMap(i => [it(`a${i}`, "arc", x(i) + 5, y - 24, { w: dx - 10, h: 17, ink }), text(`h${i}`, sign, x(i) + dx / 2, y - 54, 20, ink)]);
    const jumper = i => it("j", "thing", x(i) + 9, y - 27, { th: "fish" }, { s: 1.2 });
    const prev = m.n[m.n.length - 1], op = m.times ? `${prev} × ${m.times}` : m.by > 0 ? `${prev} + ${m.by}` : `${prev} ${M} ${-m.by}`;
    return { hint: step([...floes(), ...arcs(1), jumper(1)], ""), steps: [
      step([...floes(), ...arcs(1), jumper(1)], L(`From ${all[0]} to ${all[1]}: ${sign}.`, `От ${all[0]} до ${all[1]}: ${sign}.`)),
      step([...floes(), ...arcs(k - 2), jumper(k - 2)], L(`Every hop is ${sign}.`, `Каждый прыжок ${sign}.`)),
      step([...floes(true), ...arcs(k - 1), jumper(k - 1)], L(`One more hop: ${m.answer}.`, `Ещё один прыжок: ${m.answer}.`), `${op} = ${m.answer}`)] };
  }

  // ── Three amounts side by side ─────────────────────────────────────────────
  function threeBars(m) {
    const median = m.op === "median", who = median ? [-1, 1, 0] : [1, 0, 2], top = Math.max(...m.n), unit = 236 / top;
    const order = [0, 1, 2].sort((a, b) => m.n[a] - m.n[b]), hot = median ? order[1] : order[2];
    const rows = (sorted, show) => m.n.flatMap((n, i) => {
      const y = 28 + (sorted ? order.indexOf(i) : i) * 52, on = show && n === m.n[hot];      // two may share the first place
      return [it(`w${i}`, "who", 24, y, { i: who[i] }, { o: show && !on ? .5 : 1 }),
        it(`b${i}`, "bar", 46, y - 14, { w: Math.max(6, unit * n), h: 28, fill: on ? "#a8e6c3" : COLORS[0][1], cells: n }, { v: n, ans: show && i === hot, o: show && !on ? .5 : 1 }),
        text(`n${i}`, n, 300, y, on ? 28 : 20, on ? GOOD : INK, { o: show && !on ? .5 : 1 })];
    });
    const begin = rows(false, false);
    return { hint: step(begin, ""), steps: median ? [
      step(begin, L("A longer bar means more fish.", "Длиннее — значит, больше.")),
      step(rows(true, false), L("In order: short to long.", "По порядку: от короткой к длинной.")),
      step(rows(true, true), L(`In the middle: ${m.answer}.`, `Посередине: ${m.answer}.`))] : [
      step(begin, L("A longer bar means more fish.", "Длиннее — значит, больше.")),
      step([...rows(false, false), it("d", "dash", 46 + unit * top, 4, { h: 152 })], L("Which one reaches the farthest?", "Какая дотянулась дальше всех?")),
      step(rows(false, true), L(`The longest bar is ${m.answer}.`, `Самая длинная полоска — ${m.answer}.`))] };
  }

  // ── Fractions: one bar in equal parts ──────────────────────────────────────
  function fracPlan([k, d, w]) {
    const q = w / d, bw = 300, pw = bw / d, x0 = 10, y = 36, h = 82, cx = i => x0 + pw * (i + .5);
    const parts = lit => [...Array(d).keys()].map(i => it(`p${i}`, "bar", x0 + pw * i, y, { w: pw, h, fill: i < lit ? "#ffe9a0" : "#eefaff" }));
    const fill = (lit, ans) => [...Array(d).keys()].flatMap(i => pile(q, cx(i), y + h / 2, pw - 8, h - 10, "fish", `f${i}_`, { ans: !!ans && i < lit, from: { x: 160, y: 10, s: .5 } }));
    const total = text("w", w, 160, 14, 24, SIDE[0]), marks = [...Array(d).keys()].map(i => text(`m${i}`, "?", cx(i), y + h / 2, 26, SIDE[1]));
    const under = (n, fillC) => [...Array(d).keys()].map(i => text(`u${i}`, q, cx(i), 137, 22, i < n ? GOOD : "#4c6072", { o: i < n ? 1 : .55 }));
    const cut = [total, ...parts(k), ...marks];
    return { hint: step(cut, ""), steps: [
      step([total, it("all", "bar", x0, y, { w: bw, h, fill: "#eefaff" }), ...pile(w, 160, y + h / 2, bw - 20, h - 12, "fish", "w")], L(`The whole is ${w}.`, `Всё целиком — ${w}.`)),
      step(cut, L(`Cut it into ${d} equal parts.`, `Делим на ${d} ${d > 4 ? "равных частей" : "равные части"}.`)),
      step([total, ...parts(k), ...fill(k, k === 1), ...under(k)], L(`${q} in each part.`, `В каждой части по ${q}.`), `${w} ÷ ${d} = ${q}`),
      ...(k > 1 ? [step([total, ...parts(k), ...fill(k, true), text("sum", q * k, x0 + pw * k / 2, 138, 30, GOOD)], L(`Take ${k} parts: ${q * k}.`, `Берём ${k} части: ${q * k}.`), `${q} × ${k} = ${q * k}`)] : [])] };
  }

  function cmpPlan(m) {
    const [an, ad, bn, bd] = m.n, bw = 236, x0 = 74, rowsY = [18, 94], F = [[an, ad], [bn, bd]];
    const name = f => ({ "1/2":"½","1/3":"⅓","2/3":"⅔","1/4":"¼","3/4":"¾","1/5":"⅕","3/5":"⅗" }[f.join("/")] || f.join("/"));
    const bars = (lit, faded) => F.flatMap((f, r) => [
      text(`t${r}`, name(f), 36, rowsY[r] + 22, name(f).length > 1 ? 24 : 38, r === m.answer - 1 && faded ? GOOD : INK),
      ...[...Array(f[1]).keys()].map(i => it(`c${r}_${i}`, "bar", x0 + bw / f[1] * i, rowsY[r], { w: bw / f[1], h: 44, fill: lit && i < f[0] ? COLORS[r][0] : "#eefaff" }, { v: lit && i < f[0] ? 1 / f[1] : 0, row: r }))]);
    const far = Math.max(an / ad, bn / bd), sign = m.answer === 1 ? ">" : m.answer === 2 ? "<" : "=";
    const eq = `${name(F[0])} ${sign} ${name(F[1])}`;
    return { hint: step(bars(false), ""), steps: [
      step(bars(false), L("Two equal bars in equal pieces.", "Две одинаковые полоски.")),
      step(bars(true), L("The top number says how many to colour.", "Верхнее число — сколько закрасить.")),
      step([...bars(true, true), it("d", "dash", x0 + bw * far, 8, { h: 142 })], m.answer ? L(`${name(F[m.answer - 1])} reaches farther: it is larger.`, `${name(F[m.answer - 1])} длиннее — значит, больше.`) : L("Same length: they are equal.", "Длина одинаковая: поровну."), eq)] };
  }

  // ── Two steps ──────────────────────────────────────────────────────────────
  // Hops along a line, by way of the nearest ten.
  function linePlan(start, hops, th, before = []) {
    const points = [start];
    hops.forEach(h => points.push(points[points.length - 1] + h));
    const lo = Math.floor(Math.min(...points) / 10) * 10, hi = Math.max(lo + 10, Math.ceil(Math.max(...points) / 10) * 10);
    const n = (hi - lo) / 10, x = v => 22 + 276 * (v - lo) / (hi - lo), y = 96;
    const base = [it("line", "line", 22, y, { w: 276, n })], ticks = [...Array(n + 1).keys()].filter(i => n < 9 || i % 2 === 0).map(i => text(`k${i}`, lo + i * 10, x(lo + i * 10), y + 20, 15, "#4c6072", { unit: true }));
    const me = v => [it("me", "thing", x(v), y - 13, { th }, { s: 1.15 })];
    const frames = hops.map((h, i) => {
      const from = points[i], to = points[i + 1], ten = h > 0 ? Math.floor(from / 10) * 10 + 10 : Math.ceil(from / 10) * 10 - 10;
      const cut = from % 10 && (h > 0 ? ten < to : ten > to) ? [from, ten, to] : [from, to], ink = h > 0 ? "#2c7a50" : LESS;
      let lastX = null;
      const arcs = cut.slice(1).flatMap((e, j) => {
        const s = cut[j], w = x(e) - x(s);
        let mid = x(s) + w / 2;
        if (lastX !== null && Math.abs(mid - lastX) < 36) mid = lastX + Math.sign(w) * 36;
        lastX = mid;
        return [it(`a${i}_${j}`, "arc", x(s), y - 26, { w, h: Math.min(26, 10 + Math.abs(w) / 6), ink }, { v: e - s, hop: true }),
          text(`h${i}_${j}`, `${e > s ? "+" : M}${Math.abs(e - s)}`, Math.min(302, Math.max(18, mid)), 28, 20, ink)];
      });
      const final = i === hops.length - 1;
      return step([...base, ...ticks, ...arcs, ...me(to), it("dot0", "txt", x(from), y + 44, { txt: String(from), size: 20, fill: INK }), it("dot1", "txt", Math.abs(x(to) - x(from)) < 34 ? x(from) + Math.sign(h) * 34 : x(to), y + 44, { txt: String(to), size: 26, fill: GOOD }, final ? { v: to, ans: true } : {})],
        cut.length > 2 ? L(`${h > 0 ? "Add" : "Take away"} ${Math.abs(h)}, by way of ${ten}.`, `${h > 0 ? "Прибавляем" : "Отнимаем"} ${Math.abs(h)}: сначала до ${ten}.`)
          : L(`${h > 0 ? "Add" : "Take away"} ${Math.abs(h)}.`, `${h > 0 ? "Прибавляем" : "Отнимаем"} ${Math.abs(h)}.`),
        `${from} ${h > 0 ? "+" : M} ${Math.abs(h)} = ${to}`);
    });
    return { hint: before[0] || frames[0], steps: [...before, ...frames] };
  }

  // The numbers of a story with what they mean.
  function cards(m, signs) {
    const { th, labels, icon } = m.story, lab = labels[ru() ? 1 : 0], n = m.n, k = n.length;
    const isGroup = i => icon && icon !== "count" && (icon === "friend" ? i === 1 : i === 0);
    const w = k === 2 ? 98 : 76, gap = k === 2 ? 27 : 31, inBrackets = m.op === "addMul", full = k * w + (k - 1) * gap + (k === 2 ? gap + 34 : 0);
    const items = [];
    n.forEach((v, i) => {
      const x = (W - full) / 2 + w / 2 + i * (w + gap) + (inBrackets ? (i === 2 ? 10 : 6) : 0);
      const thing = inBrackets && i === 2 ? "" : isGroup(i) ? icon : th;
      items.push(it(`k${i}`, "card", x, 80, { w: inBrackets ? 66 : w, txt: v, th: thing, lab: lab[i] }));
      if (i < k - 1) items.push(text(`g${i}`, signs[i], x + w / 2 + gap / 2 + (inBrackets ? (i ? 15 : 6) : 0), 80, 28, signs[i] === M ? LESS : INK));
    });
    if (inBrackets) items.push(text("b0", "(", 13, 78, 50, INK), text("b1", ")", 209, 78, 50, INK));
    if (k === 2) items.push(text("e", "=", (W + full) / 2 - 17 - 27, 80, 26, INK), text("q", "?", (W + full) / 2 - 15, 80, 34, SIDE[1]));
    return step(items, L("What do the numbers mean?", "Что значат числа?"));
  }
  const told = (m, signs, plan) => {
    const c = cards(m, signs);
    return { hint: c, steps: [c, ...(plan.steps.length > 3 ? plan.steps.slice(-3) : plan.steps)] };
  };
  const lastOf = plan => plan.steps[plan.steps.length - 1];
  const plain = s => ({ ...s, items: s.items.map(i => ({ ...i, ans: false })) });
  const rename = (s, pre) => ({ ...s, items: s.items.map(i => ({ ...i, id: pre + i.id })) });
  // A sum of two steps: which goes first, that part, then the rest.
  const ordered = (parts, hot, say, first, rest) => {
    const s = step([it("sum", "sum", 160, 84, { parts, hot })], say);
    return { hint: s, steps: [s, rename(plain(first), "A"), ...rest.map(r => rename(r, "B"))] };
  };

  function planOf(m) {
    const [a, b, c] = m.n, th = m.story ? m.story.th : "fish", st = m.story;
    const brackets = L("The brackets go first.", "Сначала то, что в скобках."), times = L("Multiplying goes first.", "Сначала умножение."), div = L("Dividing goes first.", "Сначала деление.");
    switch (m.op) {
      case "add":    return st ? told(m, ["+"], addPlan(a, b, th)) : addPlan(a, b);
      case "sub":    return st ? told(m, [M], subPlan(a, b, th)) : subPlan(a, b);
      case "mul":    return st ? told(m, ["×"], groupsPlan(a, b, th)) : groupsPlan(a, b);
      case "share":  return st ? told(m, ["÷"], sharePlan(a, b, th)) : sharePlan(a, b);
      case "fit":    return told(m, ["÷"], fitPlan(a, b, th));
      case "add3":   return addCrates([a, b, c], "fish");
      case "part":   return barPlan(a, b);
      case "plusX":  return b <= 22 && a <= 12 ? balancePlan(a, b) : barPlan(a, b, `x = ${b} ${M} ${a} = ${b - a}`);
      case "minusX": return barPlan(b, a, `x = ${a} ${M} ${b} = ${a - b}`);
      case "mulX":   return sharePlan(b, a, "fish", { bags: true, eq: `x = ${b} ÷ ${a} = ${b / a}` });
      case "timesX": return fitPlan(b, a);
      case "divX": {
        const g = groupsPlan(a, b), s0 = { ...g.steps[0], say: L(`x is cut into ${a} parts of ${b}.`, `x разделили на ${a}, вышло по ${b}.`) };
        return { hint: g.hint, steps: [s0, ...g.steps.slice(1, -1), { ...lastOf(g), eq: `x = ${b} × ${a} = ${a * b}` }] };
      }
      case "square": return squarePlan(a);
      case "seq":    return seqPlan(m);
      case "max": case "median": return threeBars(m);
      case "frac":   return fracPlan(m.n);
      case "cmp":    return cmpPlan(m);
      case "chain":  return linePlan(a, [-b, c], th, [cards(m, [M, "+"])]);
      case "mulAdd": {
        const g = lastOf(groupsPlan(a, b, th)), tail = linePlan(a * b, [c], th).steps;
        if (!st) return ordered([`${a} × ${b}`, ` + ${c}`], 0, times, { ...g, eq: `${a} × ${b} = ${a * b}` }, tail);
        const k = cards(m, ["×", "+"]);
        return { hint: k, steps: [k, rename(plain(g), "A"), ...tail.map(s => rename(s, "B"))] };
      }
      case "mulSub":   return ordered([`${a} × ${b}`, ` ${M} ${c}`], 0, times, lastOf(groupsPlan(a, b)), linePlan(a * b, [-c], th).steps);
      case "divAdd":   return ordered([`${a} ÷ ${b}`, ` + ${c}`], 0, div, lastOf(sharePlan(a, b)), linePlan(a / b, [c], th).steps);
      case "addTimes": return ordered([`${a} + `, `${b} × ${c}`], 1, times, lastOf(groupsPlan(b, c)), linePlan(b * c, [a], th).steps);
      case "addMul": {
        const s = lastOf(addPlan(a, b, th)), g = { ...lastOf(groupsPlan(c, a + b, th)), eq: `${a + b} × ${c} = ${m.answer}` };
        if (!st) return ordered([`(${a} + ${b})`, ` × ${c}`], 0, brackets, s, [g]);
        const k = cards(m, ["+", "×"]);
        return { hint: k, steps: [k, rename(plain(s), "A"), rename(g, "B")] };
      }
      case "subMul":   return ordered([`(${a} ${M} ${b})`, ` × ${c}`], 0, brackets, lastOf(subPlan(a, b)), [{ ...lastOf(groupsPlan(c, a - b)), eq: `${a - b} × ${c} = ${m.answer}` }]);
      case "mulBr":    return ordered([`${a} × `, `(${b} + ${c})`], 1, brackets, lastOf(addPlan(b, c)), [{ ...lastOf(groupsPlan(a, b + c)), eq: `${a} × ${b + c} = ${m.answer}` }]);
      case "divBr":    return ordered([`${a} ÷ `, `(${b} + ${c})`], 1, brackets, lastOf(addPlan(b, c)), [lastOf(sharePlan(a, b + c))]);
    }
    return null;
  }
  const plan = p => { const m = modelOf(p); return m && planOf(m); };

  // ═══ 5. Coming back to what was hard ═══════════════════════════════════════
  // state.comeBack: at most three, oldest first: { topic, kind, text, answer,
  // when, wait }. when: "now" — owed in this mission; "rest" — had its turn here
  // and stands still; "next" — left from an earlier mission, comes once and goes.
  // wait — how many other questions come before it.
  const KEEP = 3, TABLES = ["multiply", "divide", "reverseMul"];
  const queue = () => {
    const topics = defaultState().topics;
    return (Array.isArray(state.comeBack) ? state.comeBack : [])
      .filter(e => isPlainObject(e) && Object.hasOwn(topics, e.topic) && typeof e.kind === "string" && typeof e.text === "string" && Number.isFinite(e.answer))
      .slice(-KEEP).map(e => ({ topic: e.topic, kind: e.kind, text: e.text, answer: e.answer,
        when: ["now", "rest"].includes(e.when) ? e.when : "next", wait: [0, 1, 2, 3].includes(e.wait) ? e.wait : 1 }));
  };
  function missed(p) {
    const m = modelOf(p);
    if (!m) return;
    const kind = kindOfModel(m), table = TABLES.includes(p.topic);
    state.comeBack = [...queue().filter(e => !(e.topic === p.topic && e.kind === kind && (!table || e.text === p.text))),
      { topic: p.topic, kind, text: p.text, answer: p.answer, when: "now", wait: 1 + Math.floor(Math.random() * 2) }].slice(-KEEP);
  }
  // Another mission begins: everything still on the list is owed in it.
  function newMission() {
    state.comeBack = queue().map(e => ({ ...e, when: "next", wait: 1 }));
  }
  function again(e) {
    if (TABLES.includes(e.topic)) {     // a table fact comes back as it was
      const n = (e.text.match(/\d+/g) || []).map(Number);
      const hint = e.topic === "multiply" ? L("Multiplication is equal groups.", "Умножение — это равные группы.")
        : `${L("Think", "Подумай")}: ${e.topic === "divide" ? `${n[1]} × ? = ${n[0]}` : `${n[1]} ÷ ${n[0]} = ?`}`;
      const p = { topic: e.topic, text: e.text, answer: e.answer, hint };
      return modelOf(p) ? p : null;
    }
    for (let i = 0; i < 200; i++) {     // anything else: the same kind, other numbers
      const p = generateProblem(e.topic), m = modelOf(p);
      if (m && kindOfModel(m) === e.kind && p.text !== e.text) return p;
    }
    return null;
  }
  // Asked once per question: the problem that is due now, or null.
  function comeBack() {
    const list = queue(), due = list.find(e => e.when !== "rest" && !e.wait);
    list.forEach(e => { if (e !== due) e.wait = due ? Math.max(1, e.wait) : Math.max(0, e.wait - 1); });
    if (due?.when === "now") due.when = "rest";
    state.comeBack = list.filter(e => e !== due || e.when === "rest");
    return due ? again(due) : null;
  }

  // ═══ 6. Screen ═════════════════════════════════════════════════════════════
  const NS = "http://www.w3.org/2000/svg";
  let S = null;          // what is on the screen: { steps, i, els, onDone, guard }
  const put = (el, q) => {
    el.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) scale(${q.s}${q.flip ? `,${-q.s}` : ""})`;
    el.style.opacity = String(q.o);
  };

  function draw(items) {
    const seen = new Set(), fresh = [];
    items.forEach(i => {
      const key = i.k + JSON.stringify(i.p);
      let e = S.els.get(i.id);
      if (!e) {
        const el = document.createElementNS(NS, "g");
        S.layers[BACK.includes(i.k) ? 0 : FRONT.includes(i.k) ? 2 : 1].appendChild(el);
        e = { el, key: "", shown: false };
        S.els.set(i.id, e);
      }
      if (e.key !== key) { e.el.innerHTML = ART[i.k](i.p); e.key = key; }
      if (!e.shown) { el0(e.el, i); fresh.push(i); }
      e.shown = true;
      seen.add(i.id);
    });
    if (fresh.length) S.svg.getBoundingClientRect();     // the start is on the page before the move begins
    items.forEach(i => { const e = S.els.get(i.id); e.el.style.transition = ""; put(e.el, i); });
    S.els.forEach((e, id) => { if (!seen.has(id)) { e.el.style.opacity = "0"; e.shown = false; } });
  }
  function el0(el, i) {
    el.style.transition = "none";
    put(el, { ...i, ...(i.from || { s: i.s * .7 }), o: 0 });
  }

  function open(mode) {
    hide();
    const box = document.createElement("div");
    box.id = "explain";
    box.className = "explain";
    box.innerHTML = `<div class="explain-eq"></div><svg class="explain-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg>
      <div class="explain-say" aria-live="polite"><p class="explain-slip" hidden></p><p class="explain-line"></p></div>`;
    document.querySelector(".challenge-scene").appendChild(box);
    const svg = box.querySelector(".explain-svg");
    S = { box, svg, layers: [0, 1, 2].map(() => svg.appendChild(document.createElementNS(NS, "g"))), els: new Map(), i: 0, steps: [], guard: 0 };
    $("challenge").classList.add(mode);
  }
  function hide() {
    if (!S) return;
    S.box.remove();
    S.go?.remove();
    S = null;
    $("challenge").classList.remove("explain-hint", "explain-show");
  }

  // After the first miss. Returns the line for the nudge, or "" without a picture.
  function hint(problem, value) {
    const p = plan(problem);
    if (!p) return "";
    open("explain-hint");
    draw(p.hint.items);
    S.box.querySelector(".explain-eq").textContent = p.hint.eq || "";
    return slipOf(modelOf(problem), value) || L("Look at the picture and try again.", "Посмотри на картинку и попробуй ещё раз.");
  }

  // After the second miss: true when the picture took over.
  function solve(problem, value, onDone) {
    const p = plan(problem);
    if (!p) return false;
    open("explain-show");
    Object.assign(S, { steps: p.steps, onDone });
    S.slip = Math.abs(value - problem.answer) === 1 && problem.topic !== "fracCompare" ? "" : slipOf(modelOf(problem), value);   // "count again" is for the second try
    S.box.addEventListener("click", () => { if (S && S.i < S.steps.length - 1) go(); });
    const bar = S.go = document.createElement("div");
    bar.className = "explain-go";
    bar.innerHTML = `<div class="explain-dots" aria-hidden="true">${p.steps.map(() => "<i></i>").join("")}</div>
      <button type="button" class="explain-again" id="explainAgain" aria-label="${L("Show it again", "Показать ещё раз")}">↻</button>
      <button type="button" class="continue-btn" id="continueBtn"></button>`;
    $("answers").insertAdjacentElement("beforebegin", bar);
    bar.querySelector("#continueBtn").addEventListener("click", go);
    bar.querySelector("#explainAgain").addEventListener("click", () => { if (S) show(0); });
    show(0);
    const next = bar.querySelector("#continueBtn");
    if (hasKeyboardPointer()) next.focus();
    return true;
  }

  function show(i) {
    const s = S.steps[i], end = i === S.steps.length - 1;
    S.i = i;
    draw(s.items);
    S.box.querySelector(".explain-eq").textContent = s.eq;
    S.box.querySelector(".explain-line").textContent = s.say;
    const slip = S.box.querySelector(".explain-slip"), show1 = i === 0 && S.slip && S.slip !== s.say;
    slip.textContent = show1 ? S.slip : "";
    slip.hidden = !show1;
    S.go.querySelectorAll(".explain-dots i").forEach((d, k) => { d.className = k <= i ? "is-on" : ""; });
    S.go.querySelector("#continueBtn").textContent = end ? L("Got it", "Понятно") : L("Next", "Дальше");
    S.go.querySelector("#explainAgain").disabled = i === 0;
    // Steps turn by themselves, slowly enough to read; the last one stays.
    if (end) { cancelMissionStep(); S.guard = Date.now() + 500; }
    else missionStep(() => { if (S) show(i + 1); }, 2200 + s.say.length * 45);
  }
  function go() {
    if (!S) return;
    if (S.i < S.steps.length - 1) return show(S.i + 1);
    if (Date.now() < S.guard) return;    // a tap meant for the step before
    const done = S.onDone;
    hide();
    done();
  }

  return { hint, solve, hide, missed, newMission, comeBack, modelOf, planOf, plan, slipOf, kindOfModel, queue };
})();
