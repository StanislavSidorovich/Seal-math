// The maths: which topic comes next, every problem generator, wrong answers.
// No page access, so the tests run it as is.

const wordTemplates = [
  // Addition
  { op:"add", make:(a,b,ch,isRu) => isRu
      ? { text:`Сосиска поймал ${ruN(a,"fishAcc")}, а ${ruCh(ch,"nom")} — ${ruN(b,"fishAcc")}. Сколько рыбок всего?`, answer:a+b, hint:"Слово «вместе» значит сложить." }
      : { text:`Sausage caught ${a} fish and ${ch} caught ${b}. How many fish together?`, answer:a+b, hint:"Together means add." } },
  { op:"add", make:(a,b,ch,isRu) => isRu
      ? { text:`На одной льдине ${ruN(a,"penguin")}, а на другой — ${ruN(b,"penguin")}. Сколько пингвинов всего?`, answer:a+b, hint:"Сосчитай обе группы вместе." }
      : { text:`There are ${a} penguins on one iceberg and ${b} on another. How many penguins in total?`, answer:a+b, hint:"Count both groups together." } },
  { op:"add", make:(a,b,ch,isRu) => isRu
      ? { text:`У ${ruCh(ch,"gen")} ${ruN(a,"snowball")} на левом холме и ${ruN(b,"snowball")} на правом. Сколько снежков всего?`, answer:a+b, hint:"Сложи обе группы." }
      : { text:`${ch} found ${a} snowballs on the left hill and ${b} on the right hill. How many altogether?`, answer:a+b, hint:"Add the two groups." } },
  { op:"add", make:(a,b,ch,isRu) => isRu
      ? { text:`В воде ${ruN(a,"seal")}, а на льду — ${ruN(b,"seal")}. Тюлени со льда тоже прыгают в воду. Сколько тюленей теперь в воде?`, answer:a+b, hint:"Прибавь тех, кто прыгнул в воду." }
      : { text:`${a} seals are swimming and ${b} more jump in. How many seals are in the water now?`, answer:a+b, hint:"Add the ones that jumped in." } },
  { op:"add", make:(a,b,ch,isRu) => isRu
      ? { text:`На лодке ${ruN(a,"box")}, а на пристани — ещё ${ruN(b,"box")}. Их тоже грузят на лодку. Сколько ящиков теперь на лодке?`, answer:a+b, hint:"Прибавь новые ящики к старым." }
      : { text:`The boat carries ${a} crates and picks up ${b} more at the dock. How many crates on board?`, answer:a+b, hint:"Add the new crates to the old ones." } },
  { op:"add", make:(a,b,ch,isRu) => isRu
      ? { text:`В понедельник нашли ${ruN(a,"treasure")}, а во вторник — ${ruN(b,"treasure")}. Сколько сокровищ нашли всего?`, answer:a+b, hint:"Сложи количество за оба дня." }
      : { text:`${a} treasures were found on Monday and ${b} on Tuesday. How many treasures found in total?`, answer:a+b, hint:"Add both days' totals." } },
  // Subtraction
  { op:"sub", make:(a,b,ch,isRu) => isRu
      ? { text:`У ${ruCh(ch,"gen")} ${ruN(a,"fish")}. Из них друзьям досталось ${b}. Сколько рыбок осталось у ${ruCh(ch,"gen")}?`, answer:a-b, hint:"Поделиться значит отнять." }
      : { text:`${ch} had ${a} fish but shared ${b} with friends. How many fish does ${ch} have left?`, answer:a-b, hint:"Sharing means taking away." } },
  { op:"sub", make:(a,b,ch,isRu) => isRu
      ? { text:`На льду ${ruN(a,"penguin")}. Из них в океан нырнуло ${b}. Сколько пингвинов осталось на льду?`, answer:a-b, hint:"Отними тех, кто нырнул." }
      : { text:`There were ${a} penguins on the ice. ${b} dived into the ocean. How many are left on the ice?`, answer:a-b, hint:"Subtract the ones that dived away." } },
  { op:"sub", make:(a,b,ch,isRu) => isRu
      ? { text:`У Сосиски ${ruN(a,"snowball")}. Ветер унёс ${b} из них. Сколько снежков осталось?`, answer:a-b, hint:"Отними то, что унёс ветер." }
      : { text:`Sausage had ${a} snowballs. A gust of wind blew away ${b}. How many snowballs are left?`, answer:a-b, hint:"Take away what the wind stole." } },
  { op:"sub", make:(a,b,ch,isRu) => isRu
      ? { text:`На маяке ${ruN(a,"candle")}. Во время бури из них погасло ${b}. Сколько свечей всё ещё горит?`, answer:a-b, hint:"Отними погасшие свечи." }
      : { text:`The lighthouse had ${a} candles. ${b} burned out during the storm. How many are still lit?`, answer:a-b, hint:"Subtract the candles that went out." } },
  { op:"sub", make:(a,b,ch,isRu) => isRu
      ? { text:`«Вижу кита!» — крикнули ${ruN(a,"time")}. Но ${ruN(b,"time")} это было просто облако. Сколько раз видели настоящего кита?`, answer:a-b, hint:"Отними те разы, когда это было облако." }
      : { text:`A whale was spotted ${a} times this week, but ${b} sightings were just clouds. Real sightings?`, answer:a-b, hint:"Take away the clouds." } },
  // Multiplication
  { op:"mul", make:(a,b,ch,isRu) => isRu
      ? { text:`У ${ruCh(ch,"gen")} ${ruN(a,"basket")}, и в каждой по ${ruN(b,"fish")}. Сколько рыбок всего?`, answer:a*b, hint:"Равные группы — умножай!" }
      : { text:`${ch} has ${a} baskets with ${b} fish in each basket. How many fish altogether?`, answer:a*b, hint:"Equal groups — multiply!" } },
  { op:"mul", make:(a,b,ch,isRu) => isRu
      ? { text:`${ruN(a,"boat")}, и в каждой по ${ruN(b,"penguin")}. Сколько пингвинов на всех лодках?`, answer:a*b, hint:"В каждой лодке одинаковое количество." }
      : { text:`${a} boats each carry ${b} penguins. How many penguins are on the boats in total?`, answer:a*b, hint:"Each boat has the same number." } },
  { op:"mul", make:(a,b,ch,isRu) => isRu
      ? { text:`Сосиска съезжает с горки ${ruN(a,"time")} в день, и так ${ruN(b,"day")} подряд. Сколько всего раз он съехал?`, answer:a*b, hint:"Каждый день одинаковое количество." }
      : { text:`Sausage slides down the hill ${a} times a day for ${b} days. How many slides total?`, answer:a*b, hint:"Same amount each day." } },
  { op:"mul", make:(a,b,ch,isRu) => isRu
      ? { text:`Есть ${a} иглу, и в каждом живёт по ${ruN(b,"seal")}. Сколько тюленей всего?`, answer:a*b, hint:"Умножь, чтобы сосчитать равные группы." }
      : { text:`There are ${a} igloos with ${b} seals living in each one. How many seals in total?`, answer:a*b, hint:"Multiply to count equal groups." } },
  // Division
  { op:"div", make:(a,b,ch,isRu) => isRu
      ? { text:`У ${ruCh(ch,"gen")} ${ruN(a*b,"fish")}. Их нужно поровну разделить между ${b} друзьями. Сколько рыбок получит каждый друг?`, answer:a, hint:"Разделить значит поделить поровну." }
      : { text:`${ch} has ${a*b} fish to share equally among ${b} friends. How many fish does each friend get?`, answer:a, hint:"Divide means sharing equally." } },
  { op:"div", make:(a,b,ch,isRu) => isRu
      ? { text:`Всего пингвинов: ${a*b}. Они встают в ряды по ${b}. Сколько получилось рядов?`, answer:a, hint:`Подумай, сколько групп по ${b} получится.` }
      : { text:`${a*b} penguins march into rows of ${b}. How many rows are there?`, answer:a, hint:`Think how many groups of ${b} fit.` } },
  { op:"div", make:(a,b,ch,isRu) => isRu
      ? { text:`Сосиска испёк ${ruN(a*b,"treat")} и разложил по ${ruN(b,"piece")} на каждую тарелку. Сколько получилось тарелок?`, answer:a, hint:"Раздели угощения на количество на тарелке." }
      : { text:`Sausage baked ${a*b} snowball treats and put ${b} on each plate. How many plates?`, answer:a, hint:"Divide the treats by the plate size." } }
];

function generateWordProblem(level) {
  const isRu = currentLang === "ru";
  const char = worlds[selectedWorld] ? worlds[selectedWorld].character : "Pip";
  // Filter ops by level
  let eligible = wordTemplates;
  if (level < 6)  eligible = wordTemplates.filter(t => t.op === "add" || t.op === "sub");
  if (level >= 6) eligible = wordTemplates.filter(t => t.op !== "div" || level >= 8);

  const tpl = eligible[Math.floor(Math.random() * eligible.length)];
  let a, b;

  if (tpl.op === "add" || tpl.op === "sub") {
    if (level < 4) { a = 2+Math.floor(Math.random()*8); b = 1+Math.floor(Math.random()*Math.min(a-1,7)); }
    else           { a = 10+Math.floor(Math.random()*20); b = 5+Math.floor(Math.random()*15); }
    if (tpl.op === "sub" && b > a) [a,b] = [b,a];
    if (tpl.op === "sub" && a === b) a++;
  } else if (tpl.op === "mul") {
    a = 2+Math.floor(Math.random()*8); b = 2+Math.floor(Math.random()*8);
  } else { // div
    b = 2+Math.floor(Math.random()*8); a = 2+Math.floor(Math.random()*8);
  }

  const prob = tpl.make(a, b, char, isRu);
  return { topic:"word", text:prob.text, answer:prob.answer, hint:prob.hint,
    about:{ tpl:wordTemplates.indexOf(tpl), op:tpl.op, nums:[a, b] } };
}

function chooseTopic(topics) {
  if (topics.includes("adaptive")) {
    const eligible = Object.keys(state.topics)
      .filter(t => {
        // not kinds of problem of their own: both only pick among the others
        if (t === "adaptive" || t === "mixed") return false;
        if (state.level >= 10 && (t === "add10" || t === "add20")) return false;
        if (state.level >= 8  && t === "add3") return false;
        // only include advanced topics if player has reached appropriate level
        if (t === "advEquations"  && state.level < 8)  return false;
        if (t === "twoStep"       && state.level < 4)  return false;
        if (t === "fracCompare"   && state.level < 6)  return false;
        if (t === "reverseMul"    && state.level < 5)  return false;
        return true;
      });
    const ranked = eligible.sort((a,b) => weakness(b) - weakness(a)).slice(0,3);
    const weights = [5,3,2];
    const pool = [];
    ranked.forEach((t,i) => { for (let w=0; w < weights[i]; w++) pool.push(t); });
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const weighted = [];
  topics.forEach(t => {
    const reps = 1 + Math.min(5, Math.ceil(weakness(t) * 5));
    for (let i=0; i<reps; i++) weighted.push(t);
  });
  return weighted[Math.floor(Math.random() * weighted.length)];
}

function weakness(topic) {
  const t = state.topics[topic] || { correct:0, wrong:0 };
  return (t.wrong+1) / (t.correct+t.wrong+3);
}

function difficultyBoost(topic) {
  const t = state.topics[topic] || { correct:0, wrong:0 };
  const accuracy = (t.correct+1) / (t.correct+t.wrong+2);
  if (accuracy > .82 && t.correct > 8) return 2;
  if (accuracy < .55 && t.wrong  > 2)  return -1;
  return 0;
}

// ─── P1: Fixed problem generator ─────────────────────────────────────────────
function generateProblem(topic) {
  const boost = difficultyBoost(topic);
  let a, b, x, answer, text, hint;
  let about;   // what the numbers mean, where the text alone does not tell (js/explain.js)
  const rand = max => Math.floor(Math.random() * Math.max(1, max)) + 1;
  const isRu = currentLang === "ru";

  switch (topic) {
    case "add10":       a=rand(5); b=rand(5); answer=a+b; text=`${a} + ${b} = ?`; hint= isRu ? "Считай вперёд от большего числа." : "Count forward from the bigger number."; break;
    case "add20":       a=rand(10+boost*3); b=rand(10); answer=a+b; text=`${a} + ${b} = ?`; hint= isRu ? "Сначала собери десяток, если можешь." : "Make a ten first if you can."; break;
    case "sub20":       a=rand(12+boost*5)+5; b=rand(Math.min(12,a)); answer=a-b; text=`${a} - ${b} = ?`; hint= isRu ? "Считай назад или подумай, что в сумме даёт первое число." : "Count back or think what adds up to the first number."; break;
    case "add100":      a=rand(50+boost*15); b=rand(40+boost*10); answer=a+b; text=`${a} + ${b} = ?`; hint= isRu ? "Сложи десятки, потом единицы." : "Add tens, then add ones."; break;
    case "sub100":      a=rand(70+boost*10)+20; b=rand(Math.min(65,a-1)); answer=a-b; text=`${a} - ${b} = ?`; hint= isRu ? "Сначала вычти десятки, потом единицы." : "Subtract tens first, then ones."; break;
    case "carryBorrow": {
      if (Math.random()>.5) {
        do { a=28+rand(49); b=16+rand(38); } while ((a%10)+(b%10) < 10); // must carry
        answer=a+b; text=`${a} + ${b} = ?`;
      } else {
        do { a=28+rand(49); b=16+rand(38); if (b>a)[a,b]=[b,a]; } while ((a%10) >= (b%10)); // must borrow
        answer=a-b; text=`${a} - ${b} = ?`;
      }
      hint= isRu ? "Выстрой единицы и десятки в столбик, как кубики." : "Line up the ones and tens like blocks."; break;
    }
    case "multiply":    a=rand(8+boost); b=rand(10); answer=a*b; text=`${a} × ${b} = ?`; hint= isRu ? "Умножение — это равные группы." : "Multiplication is equal groups."; break;
    case "divide":      b=rand(9)+1; answer=rand(10); a=b*answer; text=`${a} ÷ ${b} = ?`; hint= isRu ? `Подумай: ${b} × ? = ${a}` : `Think: ${b} × ? = ${a}`; break;
    case "mixed":       return generateProblem(["add20","sub20","multiply","divide"][rand(4)-1]);
    case "missing":     a=rand(20); answer=rand(15); text=`${a} + ☐ = ${a+answer}`; hint= isRu ? "Найди пропущенное число вычитанием." : "Find what is missing by subtracting."; break;
    case "patterns": {
      const isRu = currentLang === "ru";
      // P12: previously this showed only the bare sequence ("15, 20, 25, 30, ?")
      // with no instruction — adults infer "find the next number", but a
      // young child may not. Every form now opens with a short prompt.
      const prefix = isRu ? "Что будет следующим? " : "What comes next? ";
      const patForms = [
        // arithmetic +step
        () => { const a=rand(6),b=rand(5)+1; return { text:`${prefix}${a}, ${a+b}, ${a+b*2}, ${a+b*3}, ?`, answer:a+b*4, hint: isRu?`Закономерность растёт на ${b} каждый шаг.`:`The pattern grows by ${b} each step.` }; },
        // arithmetic ×2 geometric
        () => { const a=rand(3)+1; return { text:`${prefix}${a}, ${a*2}, ${a*4}, ${a*8}, ?`, answer:a*16, hint: isRu?"Каждое число удваивается.":"Each number doubles." }; },
        // ×3
        () => { const a=rand(2)+1; return { text:`${prefix}${a}, ${a*3}, ${a*9}, ?`, answer:a*27, hint: isRu?"Каждое число умножается на 3.":"Each number is multiplied by 3." }; },
        // subtract pattern — start high enough that the 5th term (the answer)
        // never goes negative: a∈[31,40], b∈[3,6] ⇒ a−b*4 ≥ 31−24 = 7.
        // (was a∈[21,30], which could produce a negative "next number".)
        () => { const a=rand(10)+30, b=rand(4)+2; return { text:`${prefix}${a}, ${a-b}, ${a-b*2}, ${a-b*3}, ?`, answer:a-b*4, hint: isRu?`Закономерность уменьшается на ${b} каждый шаг.`:`The pattern decreases by ${b} each step.` }; },
        // skip counting by 5s/10s
        () => { const start=rand(8)*5, step=[5,10,25][rand(3)-1]; return { text:`${prefix}${start}, ${start+step}, ${start+step*2}, ${start+step*3}, ?`, answer:start+step*4, hint: isRu?`Считай по ${step}.`:`Count by ${step}s.` }; },
      ];
      const pf = patForms[Math.floor(Math.random()*patForms.length)]();
      text=pf.text; answer=pf.answer; hint=pf.hint; break;
    }

    case "logic": {
      const isRu = currentLang === "ru";
      const logicForms = [
        // three-quantity comparison — P12: previously asked "who has the
        // most?" with answers encoded as 1=Pip/2=Nori/3=Pebble. That broke
        // whenever two values tied (indexOf silently picked the first one,
        // marking an equally-correct answer wrong) and confused players
        // because the encoded answer (1/2/3) looked like it should be a
        // fish count. Now it just asks for the actual biggest number —
        // always well-defined, even with a tie, and the answer choices are
        // real quantities like every other question in the game.
        () => {
          const chars = isRu ? ["Пип","Нори","Пебл"] : ["Pip","Nori","Pebble"];
          const vals  = [rand(10)+1, rand(10)+1, rand(10)+1];
          const max   = Math.max(...vals);
          return isRu
            ? { text:`У Пипа ${ruN(vals[0],"fish")}. У Нори ${ruN(vals[1],"fish")}. У Пебл ${ruN(vals[2],"fish")}. Сколько рыбок у того, у кого их больше всех?`,
                answer:max, about:{ op:"max", nums:vals }, hint:"Сравни все три числа и найди самое большое." }
            : { text:`${chars[0]} has ${vals[0]} fish. ${chars[1]} has ${vals[1]} fish. ${chars[2]} has ${vals[2]} fish. What is the largest number of fish anyone has?`,
                answer:max, about:{ op:"max", nums:vals }, hint:"Compare all three numbers and find the biggest." };
        },
        // simple puffin logic (original, keep variety)
        () => {
          const a=rand(8), b=rand(8);
          return isRu
            ? { text:`Один тупик принёс ${ruN(a,"fishAcc")}, другой — ${ruN(b,"fishAcc")}. Потом они нашли ещё 2. Сколько всего рыбок?`, answer:a+b+2, about:{ op:"add3", nums:[a,b,2] }, hint:"Сложи все три группы рыб." }
            : { text:`Two puffins bring ${a} fish and ${b} fish, then find 2 more. Total?`, answer:a+b+2, about:{ op:"add3", nums:[a,b,2] }, hint:"Add all three groups of fish." };
        },
        // ordering / median
        () => {
          const a=rand(20)+5, b=rand(20)+5, c=rand(20)+5;
          const sorted=[a,b,c].sort((x,y)=>x-y);
          return isRu
            ? { text:`У Сосиски ${ruN(a,"fish")}, у Пипа ${ruN(b,"fish")}, у Нори ${ruN(c,"fish")}. Какое из этих чисел посередине?`, answer:sorted[1], about:{ op:"median", nums:[a,b,c] }, hint:"Расставь числа по порядку и найди то, что в середине." }
            : { text:`Sausage has ${a} fish, Pip has ${b}, Nori has ${c}. What is the middle (median) amount?`, answer:sorted[1], about:{ op:"median", nums:[a,b,c] }, hint:"Put the numbers in order and find the middle one." };
        },
      ];
      const lf = logicForms[Math.floor(Math.random()*logicForms.length)]();
      text=lf.text; answer=lf.answer; hint=lf.hint; about=lf.about; break;
    }

    // P1 FIXED equations — each form stores its own answer, no string inspection
    case "equations": {
      x = rand(12); a = rand(9)+1;
      const eqForms = [
        { text:`x + ${a} = ${x+a}`,  answer:x,   hint: isRu ? "Отними, чтобы найти x." : "Subtract to find x." },
        { text:`${x+a} - x = ${a}`,  answer:x,   hint: isRu ? "Какое число делает равенство верным?" : "What number makes this true?" },
        { text:`${a} × x = ${a*x}`,  answer:x,   hint: isRu ? "Раздели, чтобы найти x." : "Divide to find x." },
        { text:`x ÷ ${a} = ${x}`,    answer:x*a, hint: isRu ? "Умножь, чтобы найти x." : "Multiply to find x." }
      ];
      const eq = eqForms[Math.floor(Math.random()*eqForms.length)];
      text   = eq.text;
      answer = eq.answer;
      hint   = eq.hint;
      break;
    }

    // P4: word problems use rich template system
    case "word": return generateWordProblem(state.level);

    // S3: Three-number addition
    case "add3": {
      a=rand(15+boost*5); b=rand(12+boost*3); const c=rand(10+boost*2);
      answer=a+b+c; text=`${a} + ${b} + ${c} = ?`;
      hint= isRu ? "Сложи первые два числа, потом прибавь третье." : "Add the first two numbers, then add the third."; break;
    }

    // S3: Brackets — (a + b) × c  or  a × (b - c)  etc.
    case "brackets": {
      const bracketForms = [
        () => { const p=rand(8)+1,q=rand(8)+1,r=rand(9)+1; return { text:`(${p} + ${q}) × ${r} = ?`, answer:(p+q)*r, hint: isRu ? "Сначала посчитай в скобках, потом умножь." : "Work out the brackets first, then multiply." }; },
        () => { const p=rand(8)+2,q=rand(Math.min(p-1,7))+1,r=rand(9)+1; return { text:`(${p} - ${q}) × ${r} = ?`, answer:(p-q)*r, hint: isRu ? "Сначала посчитай в скобках, потом умножь." : "Work out the brackets first, then multiply." }; },
        () => { const r=rand(6)+2,p=rand(8)+1,q=rand(8)+1; return { text:`${r} × (${p} + ${q}) = ?`, answer:r*(p+q), hint: isRu ? "Сначала сложи в скобках." : "Add inside the brackets first." }; },
        () => { const d=rand(5)+2,p=rand(4)+1,q=rand(4)+1,r=d*(p+q); return { text:`${r} ÷ (${p} + ${q}) = ?`, answer:r/(p+q), hint: isRu ? "Сложи в скобках, потом раздели." : "Add inside the brackets, then divide." }; }
      ];
      let prob = null;
      let tries = 0;
      while (!prob && tries < 20) { const form = bracketForms[Math.floor(Math.random()*bracketForms.length)]; prob = form(); tries++; }
      if (!prob) { a=rand(6)+1; b=rand(5)+1; const r=rand(9)+1; prob={text:`(${a}+${b})×${r}=?`,answer:(a+b)*r,hint: isRu ? "Сначала скобки!" : "Brackets first!"}; }
      text=prob.text; answer=prob.answer; hint=prob.hint; break;
    }

    // S3: Order of operations — no brackets, multiply/divide before add/subtract
    case "orderOfOps": {
      const ooForms = [
        () => { const p=rand(9)+1,q=rand(9)+1,r=rand(10); return { text:`${p} × ${q} + ${r} = ?`, answer:p*q+r, hint: isRu ? "Сначала умножь, потом прибавь." : "Multiply first, then add." }; },
        () => { const p=rand(9)+1,q=rand(9)+1,r=rand(Math.min(p*q-1,20)); return { text:`${p} × ${q} - ${r} = ?`, answer:p*q-r, hint: isRu ? "Сначала умножь, потом вычти." : "Multiply first, then subtract." }; },
        () => { const r=rand(6)+2; const q=rand(10); const add=rand(10); return { text:`${r*q} ÷ ${r} + ${add} = ?`, answer:q+add, hint: isRu ? "Сначала раздели, потом прибавь." : "Divide first, then add." }; },
        () => { const p=rand(8)+1,q=rand(8)+1,r=rand(9)+1; return { text:`${p} + ${q} × ${r} = ?`, answer:p+q*r, hint: isRu ? "Сначала умножь, потом прибавь остальное." : "Multiply first, then add the rest." }; }
      ];
      let oof = null;
      let oofTries = 0;
      while (!oof && oofTries < 10) { oof = ooForms[Math.floor(Math.random()*ooForms.length)](); oofTries++; }
      if (!oof) oof = { text:`3 × 4 + 2 = ?`, answer:14, hint: isRu ? "Сначала умножь, потом прибавь." : "Multiply first, then add." };
      text=oof.text; answer=oof.answer; hint=oof.hint; break;
    }

    // S3: Simple fractions (½, ¼, ¾ of a number; adding unit fractions)
    case "fractions": {
      const fracForms = [
        () => { const n=[2,4,8,10][Math.floor(Math.random()*4)]; const whole=n*(rand(6)+1); return { text: isRu ? `½ от ${whole} = ?` : `½ of ${whole} = ?`, answer:whole/2, hint: isRu ? "Половина — это разделить на 2." : "Half means divide by 2." }; },
        () => { const whole=4*(rand(6)+1); return { text: isRu ? `¼ от ${whole} = ?` : `¼ of ${whole} = ?`, answer:whole/4, hint: isRu ? "Четверть — это разделить на 4." : "A quarter means divide by 4." }; },
        () => { const whole=4*(rand(5)+1); return { text: isRu ? `¾ от ${whole} = ?` : `¾ of ${whole} = ?`, answer:whole*3/4, hint: isRu ? "Сначала найди ¼, потом умножь на 3." : "Find ¼ first, then multiply by 3." }; },
        () => { const d=rand(4)+2; const whole=d*(rand(5)+1);
          const partRu = ["","","половина","треть","четверть","пятая часть","шестая часть"][d] || `1/${d}`;
          const partEn = ["","","half","third","quarter","fifth","sixth"][d] || `1/${d}`;
          return { text: isRu ? `${whole} ÷ ${d} = ? (одна ${partRu} от ${whole})` : `${whole} ÷ ${d} = ? (one ${partEn} of ${whole})`, answer:whole/d, hint: isRu ? `Раздели ${whole} на ${d} ${ruForm(d, ["равную группу","равные группы","равных групп"])}.` : `Divide ${whole} into ${d} equal groups.` }; },
        () => { const whole=3*(rand(6)+1); return { text: isRu ? `⅓ от ${whole} = ?` : `⅓ of ${whole} = ?`, answer:whole/3, hint: isRu ? "Раздели на 3, чтобы найти одну треть." : "Divide by 3 to find one third." }; }
      ];
      const ff = fracForms[Math.floor(Math.random()*fracForms.length)]();
      text=ff.text; answer=ff.answer; hint=ff.hint; break;
    }

    // ── S4: Two-step word problems ────────────────────────────────────────────
    case "twoStep": return generateTwoStep();

    // ── S4: Advanced equations ────────────────────────────────────────────────
    case "advEquations": return generateAdvEquation();

    // ── S4: Reverse multiplication ────────────────────────────────────────────
    case "reverseMul": return generateReverseMul();

    // ── S4: Fraction comparison ───────────────────────────────────────────────
    case "fracCompare": return generateFracCompare();

    default: return generateProblem("add20");
  }
  return { topic, text, answer, hint, ...(about && { about }) };
}

// ═══════════════════════════════════════════════════════════════
// SPRINT 4 — NEW MATH GENERATORS
// ═══════════════════════════════════════════════════════════════

// ── Two-step word problems ────────────────────────────────────
const twoStepTemplates = [
  (a,b,c,ch,isRu) => isRu
    ? { text:`Сосиска поймал ${ruN(a,"fishAcc")}. Друзьям он отдал ${b} из них. Потом поймал ещё ${c}. Сколько рыбок у него теперь?`, answer:a-b+c, hint:`Сначала отними отданных рыбок, потом прибавь новых.` }
    : { text:`Sausage caught ${a} fish. He gave ${b} to ${ch}. Then he caught ${c} more. How many fish does he have now?`,   answer:a-b+c, hint:`First subtract the fish given away, then add the new ones.` },
  (a,b,c,ch,isRu) => isRu
    ? { text:`У ${ruCh(ch,"gen")} ${ruN(a,"snowball")}. Растаяло на солнце: ${b}. Потом слепили ещё: ${c}. Сколько снежков теперь?`, answer:a-b+c, hint:`Отними растаявшие, потом прибавь новые.` }
    : { text:`${ch} had ${a} snowballs. ${b} melted in the sun. Then ${ch} made ${c} new ones. How many snowballs now?`,        answer:a-b+c, hint:`Subtract the melted ones, then add the new ones.` },
  (a,b,c,ch,isRu) => isRu
    ? { text:`На льду ${ruN(a,"penguin")}. Из них в воду нырнуло ${b}. Потом приплыло ещё ${c}. Сколько пингвинов сейчас?`, answer:a-b+c, hint:`Отними тех, кто уплыл, потом прибавь новых.` }
    : { text:`There were ${a} penguins on the ice. ${b} dived away. Then ${c} more arrived. How many penguins are there?`,    answer:a-b+c, hint:`Take away those that left, then add the arrivals.` },
  (a,b,c,ch,isRu) => isRu
    ? { text:`Сосиска нашёл ${ruN(a,"goldAcc")}. На рынке он потратил ${b}. Потом получил в подарок ещё ${c}. Сколько монет у него теперь?`, answer:a-b+c, hint:`Отними потраченное, потом прибавь подарок.` }
    : { text:`Sausage found ${a} treasure coins. He spent ${b} at the market. ${ch} gave him ${c} more. How many coins?`,    answer:a-b+c, hint:`Subtract what was spent, then add the gift.` },
  (a,b,c,ch,isRu) => isRu
    ? { text:`В воде ${ruN(a,"seal")}. Отдохнуть на лёд выбралось ${b}. Потом вернулось ${c}. Сколько тюленей плавает сейчас?`, answer:a-b+c, hint:`Отними тех, кто отдыхал, прибавь тех, кто вернулся.` }
    : { text:`${a} seals were swimming. ${b} went to rest on the ice. Then ${c} came back. How many are swimming now?`,       answer:a-b+c, hint:`Take away those that rested, add the ones that returned.` },
  (a,b,c,ch,isRu) => isRu
    ? { text:`На лодке ${ruN(a,"box")}. У пристани сгрузили ${b}, а погрузили ещё ${c}. Сколько ящиков на лодке теперь?`, answer:a-b+c, hint:`Отними сгруженные ящики, прибавь новые.` }
    : { text:`The boat had ${a} crates. It dropped off ${b} at the dock and picked up ${c} new ones. How many crates now?`,  answer:a-b+c, hint:`Subtract the crates dropped off, add the new ones.` },
  // multiply then add
  (a,b,c,ch,isRu) => isRu
    ? { text:`У ${ruCh(ch,"gen")} ${ruN(a,"basket")}, в каждой по ${ruN(b,"fish")}. На берегу нашлось ещё ${ruN(c,"fish")}. Сколько рыбок всего?`, answer:a*b+c, hint:`Сначала умножь, потом прибавь рыбок с берега.` }
    : { text:`${ch} has ${a} baskets with ${b} fish each. There are ${c} more fish on the shore. How many fish in total?`,   answer:a*b+c, hint:`Multiply to find fish in baskets, then add the extra ones.` },
  (a,b,c,ch,isRu) => isRu
    ? { text:`${ruN(a,"boat")}, и в каждой по ${ruN(b,"penguin")}. Потом на борт запрыгнуло ещё ${c}. Сколько пингвинов всего?`, answer:a*b+c, hint:`Сначала умножь, потом прибавь тех, кто запрыгнул.` }
    : { text:`There are ${a} boats with ${b} penguins each. ${c} more penguins jump aboard. How many penguins total?`,       answer:a*b+c, hint:`Multiply first, then add the extra penguins.` },
  // add then multiply
  (a,b,c,ch,isRu) => isRu
    ? { text:`Сосиска поймал ${ruN(a,"fishAcc")}, а ${ruCh(ch,"nom")} — ${ruN(b,"fishAcc")}. Они хотят, чтобы всех рыбок стало в ${c} раза больше. Сколько получится?`, answer:(a+b)*c, hint:`Сначала сложи, потом умножь на ${c}.` }
    : { text:`Sausage and ${ch} together have ${a} + ${b} fish. They want ${c} times as many. What is the total?`,        answer:(a+b)*c, hint:`Add first, then multiply by ${c}.` },
];

function generateTwoStep() {
  const char = worlds[selectedWorld]?.character || "Pip";
  const level = state.level;
  const rand  = max => Math.floor(Math.random() * Math.max(1,max)) + 1;

  // Scale numbers to level
  let a, b, c;
  if (level < 5) {
    a = rand(10)+5; b = rand(Math.min(a-1,6))+1; c = rand(8)+1;
  } else if (level < 10) {
    a = rand(20)+10; b = rand(10)+2; c = rand(12)+2;
  } else {
    a = rand(40)+15; b = rand(15)+3; c = rand(20)+3;
  }
  // Nobody can give away more than there is: the first step always leaves something.
  b = Math.min(b, a - 1);

  // For multiply templates, keep factors reasonable
  const mulA = rand(5)+2, mulB = rand(8)+2, mulC = rand(10)+1;

  const pool = level < 6
    ? twoStepTemplates.slice(0,6)   // add/sub only for lower levels
    : twoStepTemplates;

  const tpl = pool[Math.floor(Math.random()*pool.length)];

  // detect multiply template by index
  const idx = twoStepTemplates.indexOf(tpl);
  const isRu = currentLang === "ru";
  let prob, nums = [a, b, c];
  if (idx === 6 || idx === 7) {
    nums = [mulA, mulB, mulC];
    prob = tpl(mulA, mulB, mulC, char, isRu);
  } else if (idx === 8) {
    const addA=rand(15)+3, addB=rand(12)+2, mult=rand(3)+2;
    nums = [addA, addB, mult];
    prob = tpl(addA, addB, mult, char, isRu);
  } else {
    prob = tpl(a, b, c, char, isRu);
  }

  return { topic:"twoStep", text:prob.text, answer:prob.answer, hint:prob.hint, about:{ tpl:idx, nums } };
}

// ── Advanced equations ────────────────────────────────────────
function generateAdvEquation() {
  const rand = max => Math.floor(Math.random() * Math.max(1,max)) + 1;
  const level = state.level;
  const isRu = currentLang === "ru";

  const forms = [
    // x + large = large  (e.g. x + 17 = 42)
    () => { const x=rand(30)+5, a=rand(20)+10; return { text:`x + ${a} = ${x+a}`, answer:x, hint: isRu ? "Отними, чтобы найти x." : "Subtract to find x." }; },
    // large - x = medium (e.g. 56 - x = 19)
    () => { const x=rand(25)+5, total=rand(30)+x+5; return { text:`${total} - x = ${total-x}`, answer:x, hint: isRu ? "Отними ответ от большого числа, чтобы найти x." : "Subtract the answer from the big number to find x." }; },
    // 3 × x = result
    () => { const f=rand(4)+2, x=rand(10)+2; return { text:`${f} × x = ${f*x}`, answer:x, hint: isRu ? `Раздели ${f*x} на ${f}, чтобы найти x.` : `Divide ${f*x} by ${f} to find x.` }; },
    // x ÷ f = result
    () => { const f=rand(5)+2, x=rand(8)+2; return { text:`x ÷ ${f} = ${x}`, answer:x*f, hint: isRu ? `Умножь ${x} на ${f}, чтобы найти x.` : `Multiply ${x} by ${f} to find x.` }; },
    // 2x = result  (written as 2 × x)
    () => { const x=rand(15)+3; return { text:`2 × x = ${2*x}`, answer:x, hint: isRu ? `Раздели ${2*x} на 2, чтобы найти x.` : `Divide ${2*x} by 2 to find x.` }; },
    // x² style: x × x = ? (only level 10+)
    () => { const x=rand(6)+2; return { text:`x × x = ${x*x}`, answer:x, hint: isRu ? `Какое число, умноженное само на себя, даёт ${x*x}?` : `What number multiplied by itself gives ${x*x}?` }; },
  ];

  // Gate harder forms by level
  const eligible = level >= 10 ? forms : forms.slice(0, 5);
  const f = eligible[Math.floor(Math.random()*eligible.length)]();
  return { topic:"advEquations", text:f.text, answer:f.answer, hint:f.hint };
}

// ── Reverse multiplication ────────────────────────────────────
function generateReverseMul() {
  const rand = max => Math.floor(Math.random() * Math.max(1,max)) + 1;
  const b = rand(9)+2;
  const answer = rand(9)+2;
  const product = b * answer;
  const isRu = currentLang === "ru";
  const think = isRu ? "Подумай" : "Think";

  const forms = [
    { text:`? × ${b} = ${product}`,  answer, hint:`${think}: ${product} ÷ ${b} = ?` },
    { text:`${b} × ? = ${product}`,  answer, hint:`${think}: ${product} ÷ ${b} = ?` },
    { text:`? × ${answer} = ${product}`, answer:b, hint:`${think}: ${product} ÷ ${answer} = ?` },
  ];
  const f = forms[Math.floor(Math.random()*forms.length)];
  return { topic:"reverseMul", text:f.text, answer:f.answer, hint:f.hint };
}

// ── Fraction comparison ───────────────────────────────────────
// Answer: 1 = first fraction is larger, 2 = second is larger, 0 = equal
function generateFracCompare() {
  const rand = max => Math.floor(Math.random() * Math.max(1,max)) + 1;

  const pairs = [
    { a:[1,2], b:[1,4], answer:1, hint:"½ is bigger than ¼ — imagine cutting a pizza.", hintRu:"½ больше, чем ¼ — представь, что режешь пиццу." },
    { a:[1,4], b:[1,2], answer:2, hint:"½ is bigger than ¼.", hintRu:"½ больше, чем ¼." },
    { a:[3,4], b:[1,2], answer:1, hint:"¾ is bigger than ½.", hintRu:"¾ больше, чем ½." },
    { a:[1,3], b:[1,4], answer:1, hint:"The smaller the bottom number, the bigger the slice.", hintRu:"Чем меньше число снизу, тем больше кусок." },
    { a:[2,4], b:[1,2], answer:0, hint:"2/4 and 1/2 are the same — they are equivalent fractions.", hintRu:"2/4 и 1/2 — это одно и то же, равные дроби." },
    { a:[1,5], b:[1,3], answer:2, hint:"1/3 is bigger — thirds are larger slices than fifths.", hintRu:"1/3 больше — трети крупнее, чем пятые." },
    { a:[3,5], b:[1,2], answer:1, hint:"3/5 = 0.6 and 1/2 = 0.5, so 3/5 is bigger.", hintRu:"3/5 = 0,6, а 1/2 = 0,5, значит 3/5 больше." },
    { a:[2,3], b:[3,4], answer:2, hint:"¾ = 0.75, ⅔ ≈ 0.67, so ¾ is bigger.", hintRu:"¾ = 0,75, а ⅔ ≈ 0,67, значит ¾ больше." },
  ];

  const p = pairs[Math.floor(Math.random()*pairs.length)];
  const [an,ad] = p.a;
  const [bn,bd] = p.b;
  const VULGAR = {
    "1/2":"½","1/3":"⅓","2/3":"⅔","1/4":"¼","3/4":"¾",
    "1/5":"⅕","2/5":"⅖","3/5":"⅗","4/5":"⅘"
  };
  const fracStr = (n,d) => VULGAR[`${n}/${d}`] || `${n}/${d}`;
  const aStr = fracStr(an,ad), bStr = fracStr(bn,bd);
  const isRu = currentLang === "ru";

  return {
    topic:"fracCompare",
    text: isRu
      ? `Какая дробь больше: ${aStr} или ${bStr}? Если они равны, нажми «Поровну».`
      : `Which is larger: ${aStr} or ${bStr}? If they are equal, tap “Equal”.`,
    answer:p.answer,
    about:{ nums:[an, ad, bn, bd] },
    hint: isRu ? p.hintRu : p.hint,
    optionLabels: isRu ? {0:"Поровну",1:aStr,2:bStr} : {0:"Equal",1:aStr,2:bStr}
  };
}

// ─── P1: Scaled wrong answers ─────────────────────────────────────────────────
function wrongAnswers(problem) {
  const correct = problem.answer;
  const values  = new Set();
  // scale spread to magnitude: small answers → tight range, large → wider
  const spread = correct < 10 ? 2 : correct < 30 ? 4 : correct < 100 ? 10 : 20;

  // topic-specific common mistakes
  const commonMistakes = [];
  if (problem.topic === "multiply") {
    const parts = problem.text.match(/(\d+)/g);
    if (parts && parts.length >= 2) {
      commonMistakes.push(Number(parts[0]) + Number(parts[1])); // confused add
      commonMistakes.push(correct - Number(parts[1]));          // off-by-one group
    }
  }
  if (problem.topic === "divide") {
    commonMistakes.push(correct - 1);
    commonMistakes.push(correct + 1);
  }
  if (problem.topic === "reverseMul") {
    commonMistakes.push(correct + 1);
    commonMistakes.push(correct - 1);
    const parts = problem.text.match(/(\d+)/g);
    if (parts) commonMistakes.push(Number(parts[parts.length-1])); // confuse product with factor
  }
  if (problem.topic === "fracCompare") {
    // answer is 0,1,2 — so distractors are the other two values
    [0,1,2].filter(v => v !== correct).forEach(v => commonMistakes.push(v));
  }
  if (problem.topic === "twoStep") {
    // common error: only do one of the two steps
    const parts = problem.text.match(/\d+/g)?.map(Number) || [];
    if (parts.length >= 2) commonMistakes.push(Math.abs(parts[0] - parts[1]));
    if (parts.length >= 3) commonMistakes.push(parts[0] + parts[2]);
  }
  if (problem.topic === "advEquations") {
    commonMistakes.push(correct + 2);
    commonMistakes.push(Math.max(1, correct - 2));
  }

  for (const m of commonMistakes) {
    if (m !== correct && m >= 0 && values.size < 2) values.add(m);
  }

  // fracCompare only has three valid codes (0,1,2) — the two non-correct
  // codes above are the complete distractor set, so skip the numeric
  // fallback below (it would otherwise pad in a meaningless 4th number).
  let attempts = 0;
  while (problem.topic !== "fracCompare" && values.size < 3 && attempts < 30) {
    attempts++;
    // when correct < spread, bias the offset range upward so clamping
    // negative offsets to 0 can't eat the full distractor count (P1-2)
    const bias = correct < spread ? spread - correct : 0;
    const offset = Math.floor(Math.random() * (spread*2+1)) - spread + bias || (Math.random()<.5?-1:1);
    const v = Math.max(0, correct + offset);
    if (v !== correct) values.add(v);
  }
  return [...values].slice(0,3);
}
