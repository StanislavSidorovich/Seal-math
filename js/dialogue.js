// What the characters say, and the windows that say it: phrases, rescue lines,
// island briefings, smart hints.

const dialogueBank = {
  before: [
    "I packed snacks and bravery. Mostly snacks.",
    "This island feels different today. Let's peek around.",
    "If the wind gets loud, we answer with courage.",
    "A tiny clue is still a clue. Follow me!",
    "The wind smells like adventure today.",
    "A few more questions, then we're heroes.",
    "Ready? The island is watching.",
    "Sausage wiggles excitedly. Let's go!",
    "I hear a friend calling from somewhere out there.",
    "Every correct answer moves the rescue boat closer.",
    "Deep breaths. We can do this together.",
    "The storm left a puzzle — let's solve it.",
    "Warm flippers, warm heart. Let's rescue someone!",
    "Today feels like a gold-star day."
  ],
  correct: [
    "That made the snow sparkle!",
    "Sausage did a happy belly slide!",
    "The rescue sled just zoomed forward.",
    "Nice thinking. The island noticed.",
    "The ice is glowing — great answer!",
    "A fish jumped in celebration!",
    "Sausage clapped a flipper! Excellent.",
    "That was the one. Perfect!",
    "The rescue boat moved closer. Keep going!",
    "Brilliant! Even the clouds cheered.",
    "That answer warmed the whole iceberg.",
    "Sausage is doing the happy spin!",
    "One step closer to bringing a friend home.",
    "The stars just got brighter. Amazing!"
  ],
  wrong: [
    "No worries. Even explorers slip on ice.",
    "Let's try another path. I believe in us.",
    "That was close. A hint can warm things up.",
    "Sausage shakes it off and keeps smiling.",
    "Look again — the answer is hiding nearby.",
    "That's okay. We learn every time.",
    "The answer is closer than you think.",
    "Every explorer makes wrong turns. Try again!",
    "Not quite, but we're still on the adventure!",
    "The ice can be tricky. Check the hint.",
    "Sausage nods — it happens to everyone.",
    "Think about it a moment — you can work it out.",
    "Brave try! Look at the correct answer.",
    "Mistakes are how we learn. You've got this."
  ],
  town: [
    "The town sounds busier today.",
    "Someone is visiting the Fish Market.",
    "I heard a splash near the harbor.",
    "The rescued friends are making this place home.",
    "Look — Pip is playing near the lighthouse!",
    "Bluebell was spotted near the harbor this morning.",
    "New friends make a town feel alive.",
    "The market smells like fresh fish and adventure."
  ],
  reward: [
    "Treasure feels better when friends are safe.",
    "That chest was waiting for a clever explorer.",
    "A new sparkle for the town!",
    "Rewards earned by kindness are the best kind.",
    "Sausage earned this. Every answer counted.",
    "Look what bravery and thinking can do!",
    "The Arctic is a little brighter now.",
    "A reward well deserved. On to the next one!"
  ]
};
// S9: RU mirror of dialogueBank — same keys/order, picked via speak() below.
const dialogueBankRu = {
  before: [
    "Беру с собой смелость и закуски. Закусок больше!",
    "Этот остров сегодня кажется другим. Давай осмотримся.",
    "Если ветер расшумится, мы ответим смелостью.",
    "Даже маленькая подсказка — это подсказка. За мной!",
    "Сегодня ветер пахнет приключениями.",
    "Решим все задачи — и мы герои!",
    "Ну что, в путь? Остров уже ждёт!",
    "Сосиска взволнованно ёрзает. Идём!",
    "Я слышу, как где-то там зовёт друг.",
    "Каждый верный ответ приближает спасательную лодку.",
    "Глубокий вдох. Мы справимся вместе.",
    "Буря оставила загадку — давай разгадаем её.",
    "Тёплые ласты, тёплое сердце. Спасём кого-нибудь!",
    "Сегодня точно день золотых звёзд!"
  ],
  correct: [
    "От этого снег засверкал!",
    "Сосиска радостно проскользил на животе!",
    "Спасательные нарты рванули вперёд.",
    "Отличная мысль! Весь остров рад.",
    "Лёд засветился — отличный ответ!",
    "Рыбка подпрыгнула от радости!",
    "Сосиска хлопнул ластом! Превосходно.",
    "Вот это ответ. Идеально!",
    "Спасательная лодка стала ближе. Продолжай!",
    "Блестяще! Даже облака зааплодировали.",
    "Этот ответ согрел весь айсберг.",
    "Сосиска кружится от радости!",
    "Ещё один шаг к тому, чтобы вернуть друга домой.",
    "Звёзды засияли ярче. Потрясающе!"
  ],
  wrong: [
    "Не переживай. Даже путешественники скользят на льду.",
    "Попробуем другой путь. Я верю в нас.",
    "Было близко. Подсказка может помочь.",
    "Сосиска отряхивается и продолжает улыбаться.",
    "Посмотри ещё раз — ответ прячется рядом.",
    "Всё в порядке. Мы учимся каждый раз.",
    "Ответ ближе, чем ты думаешь.",
    "Каждый путешественник иногда сворачивает не туда. Попробуй снова!",
    "Не совсем, но приключение продолжается!",
    "Лёд бывает хитрым. Посмотри подсказку.",
    "Сосиска кивает — это случается со всеми.",
    "Подумай немного — ты сможешь разобраться.",
    "Смелая попытка! Посмотри на правильный ответ.",
    "На ошибках учатся. У тебя получится!"
  ],
  town: [
    "Сегодня в городе шумно и весело.",
    "Кто-то заглянул на Рыбный рынок.",
    "Слышу всплеск возле гавани.",
    "Спасённым друзьям здесь как дома.",
    "Смотри — Пип играет у маяка!",
    "Сегодня утром Блюбелл заметили у гавани.",
    "Новые друзья делают город живым.",
    "На рынке пахнет свежей рыбой и приключениями."
  ],
  reward: [
    "Сокровище приятнее, когда друзья в безопасности.",
    "Этот сундук ждал умного путешественника.",
    "Город стал ещё красивее!",
    "Награды, заработанные доброй душой, — самые лучшие.",
    "Сосиска заслужил это. Каждый ответ был важен.",
    "Смотри, на что способны смелость и ум!",
    "Арктика теперь стала чуточку светлее.",
    "Заслуженная награда. Идём за следующей!"
  ]
};

const rescueLines = [
  "Thank you, Sausage! I thought I would never get off that ice floe!",
  "You found me! I saved this treasure just for you.",
  "That was brave and clever. I am moving to Arctic Town!",
  "I was chilly, but now I feel safe. Let's celebrate!"
];
const rescueLinesRu = [
  "Спасибо, Сосиска! Я думал, что никогда не выберусь с этой льдины!",
  "Ты нашёл меня! Я сохранил это сокровище специально для тебя.",
  "Это было храбро и умно. Я переезжаю в Арктический город!",
  "Мне было холодно, но теперь я в безопасности. Давай праздновать!"
];
function rescueLine() { const arr = currentLang === "ru" ? rescueLinesRu : rescueLines; return arr[Math.floor(Math.random()*arr.length)]; }

// ═══════════════════════════════════════════════════════════════
// SPRINT 5 — PEDAGOGY + ANIMATIONS + RESCUE CELEBRATION
// ═══════════════════════════════════════════════════════════════

// ── Island Briefing data ──────────────────────────────────────
const ISLAND_BRIEFINGS = {
  0: [
    { visual:"🌊", title:"Adding numbers", body:"When we add, we count up to find a total. Put the bigger number first — it's faster!", example:"6 + 3 = ?  →  Start at 6, count up 3  →  9" },
    { visual:"🐚", title:"Subtracting numbers", body:"Subtracting means taking away. Think: what number do I need to ADD to get back to the start?", example:"8 - 5 = ?  →  5 + ? = 8  →  3" },
  ],
  1: [
    { visual:"🐟", title:"Adding to 100", body:"Add the tens first, then the ones. It keeps the numbers small and easy!", example:"34 + 25  →  30+20=50,  4+5=9  →  59" },
    { visual:"🚢", title:"Carrying", body:"When ones add up to 10 or more, carry the extra ten to the tens column.", example:"47 + 36  →  7+6=13, write 3 carry 1  →  83" },
  ],
  2: [
    { visual:"🐳", title:"Multiplication", body:"Multiplication is a shortcut for adding the same number many times.", example:"4 × 3 = 4 + 4 + 4 = 12\n(3 groups of 4)" },
    { visual:"🐠", title:"Division", body:"Division means splitting into equal groups. It's the opposite of multiplication!", example:"12 ÷ 4 = ?  →  4 × ? = 12  →  3" },
  ],
  3: [
    { visual:"🐧", title:"Three numbers", body:"Adding three numbers? Add the first two, then add the third. One step at a time!", example:"5 + 7 + 3  →  12 + 3  →  15" },
    { visual:"❓", title:"Missing numbers", body:"Find what's hiding! Subtract to discover the missing piece.", example:"8 + ☐ = 13  →  13 - 8 = 5  →  ☐ = 5" },
  ],
  4: [
    { visual:"🔮", title:"Number patterns", body:"Patterns repeat or grow the same way each time. Find the rule, predict the next!", example:"2, 4, 8, 16, ?  →  Each doubles  →  32" },
    { visual:"🐙", title:"Brackets first!", body:"Always solve what's inside brackets (   ) before doing anything else.", example:"(3 + 4) × 2  →  7 × 2  →  14" },
    { visual:"🧠", title:"Comparing & the middle number", body:"To find the biggest, compare every number and pick the largest. To find the middle (median), line all the numbers up from smallest to biggest — the one in the middle is the median.", example:"8, 20, 12  →  in order: 8, 12, 20  →  middle = 12" },
  ],
  5: [
    { visual:"🔭", title:"Equations with x", body:"x is a mystery number. To find it, do the opposite operation on both sides.", example:"x + 7 = 15  →  x = 15 - 7  →  x = 8" },
    { visual:"📐", title:"Order of operations", body:"× and ÷ always go before + and −, unless there are brackets.", example:"3 + 4 × 2  →  3 + 8  →  11  (NOT 14)" },
  ],
  6: [
    { visual:"👑", title:"Fractions", body:"A fraction shows part of a whole. The bottom number is how many equal pieces. The top is how many you have.", example:"¼ of 20  →  20 ÷ 4  →  5" },
    { visual:"📖", title:"Word problems", body:"Read carefully. Underline the numbers. Decide: do you add, subtract, multiply or divide?", example:"\"5 boxes, 4 fish each\" → 5 × 4 = 20 fish" },
  ],
  7: [
    { visual:"🏆", title:"Champion mode!", body:"Every question could be any topic. Your weakest topics appear more often — to help you improve!", example:"Keep going — the Arctic needs its Guardian! 🦭" },
  ],
};
// S8: RU mirror of ISLAND_BRIEFINGS — same keys/order/visuals, math terms kept
// accurate (this is teaching content, not flavour text). Picked via briefingsFor().
const ISLAND_BRIEFINGS_RU = {
  0: [
    { visual:"🌊", title:"Сложение чисел", body:"Когда мы складываем, мы считаем дальше, чтобы найти сумму. Называй большее число первым — так быстрее!", example:"6 + 3 = ?  →  Начни с 6, посчитай дальше на 3  →  9" },
    { visual:"🐚", title:"Вычитание чисел", body:"Вычитание — это когда мы отнимаем. Подумай: какое число нужно ПРИБАВИТЬ, чтобы вернуться к началу?", example:"8 - 5 = ?  →  5 + ? = 8  →  3" },
  ],
  1: [
    { visual:"🐟", title:"Сложение до 100", body:"Сначала складывай десятки, потом единицы. Так числа остаются маленькими и простыми!", example:"34 + 25  →  30+20=50,  4+5=9  →  59" },
    { visual:"🚢", title:"Переход через десяток", body:"Когда единицы в сумме дают 10 или больше, лишний десяток переносится в столбец десятков.", example:"47 + 36  →  7+6=13, пишем 3, переносим 1  →  83" },
  ],
  2: [
    { visual:"🐳", title:"Умножение", body:"Умножение — это короткий способ складывать одно и то же число много раз.", example:"4 × 3 = 4 + 4 + 4 = 12\n(3 группы по 4)" },
    { visual:"🐠", title:"Деление", body:"Деление — это разделение на равные группы. Это противоположность умножению!", example:"12 ÷ 4 = ?  →  4 × ? = 12  →  3" },
  ],
  3: [
    { visual:"🐧", title:"Три числа", body:"Складываешь три числа? Сложи первые два, потом добавь третье. Шаг за шагом!", example:"5 + 7 + 3  →  12 + 3  →  15" },
    { visual:"❓", title:"Найди число", body:"Найди то, что прячется! Вычитай, чтобы найти спрятанное число.", example:"8 + ☐ = 13  →  13 - 8 = 5  →  ☐ = 5" },
  ],
  4: [
    { visual:"🔮", title:"Числовые закономерности", body:"Закономерность повторяется или растёт одинаково каждый раз. Найди правило и угадай следующее число!", example:"2, 4, 8, 16, ?  →  Каждое число удваивается  →  32" },
    { visual:"🐙", title:"Сначала скобки!", body:"Всегда сначала решай то, что внутри скобок (   ), а потом всё остальное.", example:"(3 + 4) × 2  →  7 × 2  →  14" },
    { visual:"🧠", title:"Сравнение и число посередине", body:"Чтобы найти самое большое число, сравни все числа и выбери наибольшее. Чтобы найти число посередине, расставь все числа по порядку, от меньшего к большему. Такое число называют медианой.", example:"8, 20, 12  →  по порядку: 8, 12, 20  →  посередине 12" },
  ],
  5: [
    { visual:"🔭", title:"Уравнения с x", body:"x — это таинственное число. Чтобы найти его, сделай противоположное действие с обеих сторон.", example:"x + 7 = 15  →  x = 15 - 7  →  x = 8" },
    { visual:"📐", title:"Порядок действий", body:"× и ÷ всегда выполняются раньше + и −, если нет скобок.", example:"3 + 4 × 2  →  3 + 8  →  11  (а НЕ 14)" },
  ],
  6: [
    { visual:"👑", title:"Дроби", body:"Дробь показывает часть целого. Нижнее число — сколько всего равных частей. Верхнее — сколько частей у тебя есть.", example:"¼ от 20  →  20 ÷ 4  →  5" },
    { visual:"📖", title:"Текстовые задачи", body:"Читай внимательно. Подчеркни числа. Решай: складывать, вычитать, умножать или делить?", example:"«5 коробок, по 4 рыбки» → 5 × 4 = 20 рыбок" },
  ],
  7: [
    { visual:"🏆", title:"Режим чемпиона!", body:"Каждый вопрос может быть на любую тему. Твои самые слабые темы появляются чаще — чтобы помочь тебе стать лучше!", example:"Не останавливайся — Арктике нужен её Хранитель! 🦭" },
  ],
};
function briefingsFor(worldId) { return (currentLang === "ru" ? ISLAND_BRIEFINGS_RU : ISLAND_BRIEFINGS)[worldId]; }

// ── Smart hint data ───────────────────────────────────────────
const SMART_HINTS = {
  add10:      { title:"Adding tip", text:"Count up from the bigger number. Use your fingers if it helps!", example:"4 + 7  →  start at 7, count up 4  →  11" },
  add20:      { title:"Make a ten", text:"Split one number to make a round ten first — it's much easier.", example:"8 + 6  →  8 + 2 + 4  →  10 + 4  →  14" },
  sub20:      { title:"Think addition", text:"Instead of taking away, ask: what do I ADD to get there?", example:"13 - 8 = ?  →  8 + ? = 13  →  5" },
  add100:     { title:"Tens then ones", text:"Add the tens column first, then the ones column.", example:"46 + 32  →  40+30=70,  6+2=8  →  78" },
  sub100:     { title:"Count up method", text:"Count up from the smaller number to the bigger one.", example:"73 - 48  →  48→50 (+2),  50→73 (+23)  →  25" },
  carryBorrow:{ title:"Line them up", text:"Keep ones under ones, tens under tens. Carry or borrow when a column is over 9 or needs more.", example:"57 + 36:  7+6=13, write 3 carry 1, 5+3+1=9  →  93" },
  multiply:   { title:"Equal groups", text:"Multiplication = equal groups. Draw the groups if it helps!", example:"3 × 5 = three groups of five = 5+5+5 = 15" },
  divide:     { title:"Use times tables", text:"Think: which multiplication gives you that number?", example:"24 ÷ 6 = ?  →  6 × ? = 24  →  4" },
  reverseMul: { title:"Divide to find it", text:"To find the missing factor, divide the product by the number you know.", example:"? × 7 = 42  →  42 ÷ 7 = 6" },
  missing:    { title:"Subtract to find it", text:"The missing number = big number minus the number you know.", example:"9 + ☐ = 16  →  16 - 9 = 7" },
  patterns:   { title:"Find the rule", text:"Look at how each number changes. Is it +something? ×something?", example:"3, 6, 12, 24…  each is ×2  →  next is 48" },
  logic:      { title:"Compare step by step", text:"Compare just two things at a time. Then compare the winner with the next.", example:"A > B,  B > C  →  A is the biggest" },
  equations:  { title:"Do the opposite", text:"Addition and subtraction are opposites. So are × and ÷. Use the opposite to isolate x.", example:"x + 9 = 14  →  x = 14 - 9  →  x = 5" },
  advEquations:{ title:"Isolate x", text:"Whatever is done to x, undo it on both sides of the equals sign.", example:"3 × x = 21  →  x = 21 ÷ 3  →  x = 7" },
  fractions:  { title:"Bottom number = pieces", text:"The bottom number tells you how many equal pieces the whole is cut into.", example:"¼ of 20  →  20 ÷ 4  →  5" },
  fracCompare:{ title:"More pieces, smaller slices", text:"A bigger bottom number means smaller slices. Think of a pizza cut into 2 vs 8 pieces.", example:"½ > ¼  because halves are bigger slices than quarters" },
  twoStep:    { title:"One step at a time", text:"Don't rush! Solve the FIRST part, write down the answer, then solve the SECOND part.", example:"Start: 15 fish.  Step 1: give 4 away → 11.  Step 2: catch 7 more → 18" },
  word:       { title:"Underline the numbers", text:"Read slowly. Underline every number. Then decide: add, subtract, multiply or divide?", example:"\"3 boats, 6 fish each\" → 3 × 6 = 18 total fish" },
  orderOfOps: { title:"× and ÷ go first", text:"Always do multiplication and division BEFORE addition and subtraction — left to right.", example:"2 + 3 × 4  →  2 + 12  →  14  (not 20!)" },
  brackets:   { title:"Brackets first — always", text:"Whatever is inside (   ) must be solved before anything outside.", example:"(6 + 2) × 3  →  8 × 3  →  24" },
};
// S8: RU mirror of SMART_HINTS — same keys, picked via smartHintsFor().
const SMART_HINTS_RU = {
  add10:      { title:"Совет по сложению", text:"Считай дальше от большего числа. Если нужно — помогай себе пальцами!", example:"4 + 7  →  начни с 7, посчитай дальше на 4  →  11" },
  add20:      { title:"Дополни до десятка", text:"Раздели одно число так, чтобы сначала получить круглый десяток — так намного проще.", example:"8 + 6  →  8 + 2 + 4  →  10 + 4  →  14" },
  sub20:      { title:"Думай через сложение", text:"Вместо вычитания спроси: что нужно ПРИБАВИТЬ, чтобы получить это число?", example:"13 - 8 = ?  →  8 + ? = 13  →  5" },
  add100:     { title:"Сначала десятки, потом единицы", text:"Сложи сначала десятки, потом единицы.", example:"46 + 32  →  40+30=70,  6+2=8  →  78" },
  sub100:     { title:"Метод счёта вперёд", text:"Считай от меньшего числа к большему.", example:"73 - 48  →  48→50 (+2),  50→73 (+23)  →  25" },
  carryBorrow:{ title:"Выстрой в столбик", text:"Единицы под единицами, десятки под десятками. Переноси или занимай, когда в столбце больше 9 или не хватает.", example:"57 + 36:  7+6=13, пишем 3, переносим 1, 5+3+1=9  →  93" },
  multiply:   { title:"Равные группы", text:"Умножение — это равные группы. Нарисуй группы, если это поможет!", example:"3 × 5 = три группы по пять = 5+5+5 = 15" },
  divide:     { title:"Вспомни таблицу умножения", text:"Подумай: какое умножение даёт это число?", example:"24 ÷ 6 = ?  →  6 × ? = 24  →  4" },
  reverseMul: { title:"Найди делением", text:"Чтобы найти неизвестный множитель, раздели произведение на известное число.", example:"? × 7 = 42  →  42 ÷ 7 = 6" },
  missing:    { title:"Найди вычитанием", text:"Пропущенное число = большое число минус известное число.", example:"9 + ☐ = 16  →  16 - 9 = 7" },
  patterns:   { title:"Найди правило", text:"Посмотри, как меняется каждое число. Это +что-то? ×что-то?", example:"3, 6, 12, 24…  каждое ×2  →  дальше 48" },
  logic:      { title:"Сравнивай по шагам", text:"Сравнивай только два числа за раз. Потом сравни победителя со следующим.", example:"A > B,  B > C  →  A самое большое" },
  equations:  { title:"Делай наоборот", text:"Сложение и вычитание — противоположности. Умножение и деление тоже. Используй обратное действие, чтобы найти x.", example:"x + 9 = 14  →  x = 14 - 9  →  x = 5" },
  advEquations:{ title:"Найди x", text:"Что бы ни делали с x, отмени это действие с обеих сторон от знака равенства.", example:"3 × x = 21  →  x = 21 ÷ 3  →  x = 7" },
  fractions:  { title:"Смотри на нижнее число", text:"Нижнее число показывает, на сколько равных частей разделено целое.", example:"¼ от 20  →  20 ÷ 4  →  5" },
  fracCompare:{ title:"Больше частей — меньше кусок", text:"Чем больше число внизу, тем меньше кусок. Представь пиццу, разрезанную на 2 и на 8 кусков.", example:"½ > ¼  потому что половинки крупнее четвертинок" },
  twoStep:    { title:"Шаг за шагом", text:"Не спеши! Реши ПЕРВУЮ часть, запиши ответ, потом реши ВТОРУЮ часть.", example:"Было: 15 рыбок.  Шаг 1: отдали 4 → 11.  Шаг 2: поймали ещё 7 → 18" },
  word:       { title:"Подчеркни числа", text:"Читай медленно. Подчеркни каждое число. Потом реши: сложить, вычесть, умножить или разделить?", example:"«3 лодки, по 6 рыбок» → 3 × 6 = 18 рыбок всего" },
  orderOfOps: { title:"× и ÷ идут первыми", text:"Всегда выполняй умножение и деление ПЕРЕД сложением и вычитанием — слева направо.", example:"2 + 3 × 4  →  2 + 12  →  14  (а не 20!)" },
  brackets:   { title:"Сначала скобки — всегда", text:"Всё, что внутри (   ), нужно решить раньше того, что снаружи.", example:"(6 + 2) × 3  →  8 × 3  →  24" },
};
function smartHintsFor(topic) { return (currentLang === "ru" ? SMART_HINTS_RU : SMART_HINTS)[topic]; }

// ── Consecutive mistake tracker ───────────────────────────────
let _consecutiveMistakes = 0;

// ── Island Briefing functions ─────────────────────────────────
let _briefingSlide = 0;
let _briefingSlides = [];
let _briefingWorldId = 0;

function showIslandBriefing(worldId) {
  const slides = briefingsFor(worldId);
  if (!slides || !slides.length) return;
  _briefingSlides  = slides;
  _briefingSlide   = 0;
  _briefingWorldId = worldId;
  renderBriefingSlide();
  const modal = $("briefingModal");
  if (modal) modal.hidden = false;
}

function renderBriefingSlide() {
  const slide = _briefingSlides[_briefingSlide];
  if (!slide) return;
  const total = _briefingSlides.length;
  $("briefingVisual").textContent = slide.visual;
  $("briefingTitle").textContent  = slide.title;
  $("briefingBody").textContent   = slide.body;
  $("briefingExample").textContent = slide.example || "";
  // dots
  const dotsEl = $("briefingDots");
  dotsEl.innerHTML = _briefingSlides.map((_,i) =>
    `<div class="briefing-dot ${i===_briefingSlide?"active":""}"></div>`
  ).join("");
  // next button label
  const nextBtn = $("briefingNext");
  if (nextBtn) nextBtn.textContent = _briefingSlide < total-1 ? t("next") : t("letsGoBtn");
  const skipBtn = $("briefingSkip");
  if (skipBtn) skipBtn.textContent = t("skip");
}

function briefingNext() {
  if (_briefingSlide < _briefingSlides.length - 1) {
    _briefingSlide++;
    renderBriefingSlide();
  } else {
    closeBriefing();
  }
}

function closeBriefing() {
  const modal = $("briefingModal");
  if (modal) modal.hidden = true;
  // mark as seen
  state.missions[`brief_${_briefingWorldId}`] = 1;
  save();
}

// ── Smart Hint functions ──────────────────────────────────────
function maybeShowSmartHint(topic) {
  _consecutiveMistakes++;
  if (_consecutiveMistakes < 2) return;          // only after 2nd mistake
  const hint = smartHintsFor(topic);
  if (!hint) return;
  const panel = $("smartHintPanel");
  if (!panel) return;
  $("smartHintTitle").textContent   = hint.title;
  // P12: topics like "logic" bundle several different sub-skills (comparing,
  // adding three groups, finding a median) under one generic hint. The
  // generic text could describe a completely different sub-skill than the
  // one the player actually got wrong, so prefer the hint generated for
  // THIS specific question when available, and keep the curated worked
  // example as supporting context either way.
  $("smartHintText").textContent    = (currentProblem && currentProblem.hint) || hint.text;
  $("smartHintExample").textContent = hint.example || "";
  panel.hidden = false;
  // auto-hide after 12 seconds
  clearTimeout(panel._timer);
  panel._timer = setTimeout(() => { panel.hidden = true; }, 12000);
}

function resetConsecutiveMistakes() {
  _consecutiveMistakes = 0;
}

function closeSmartHint() {
  const panel = $("smartHintPanel");
  if (panel) { panel.hidden = true; clearTimeout(panel._timer); }
}

// ── Rescue Celebration ────────────────────────────────────────
const RESCUE_DIALOGUES = {
  Pip:           ["Thank you, {name}! I thought the ice was forever!", "You came all this way for me? You're amazing, {name}!", "My flippers are cold but my heart is warm — thanks to you!"],
  Nori:          ["The fish are safe because of you, {name}!", "{name}! You solved every problem — I knew you could!", "I was waiting so long. Thank you, brave explorer!"],
  Bluebell:      ["BWOOSH! (That's whale for THANK YOU, {name}!)", "The whole ocean heard your clever answers!", "You're the best mathematician in the Arctic, {name}!"],
  Pebble:        ["The penguin parade can finally march again!", "{name}, your brain is bigger than this iceberg!", "I counted every answer — you were brilliant!"],
  Octo:          ["Your calculations are… *adjusts glasses* …impeccable.", "I've tested 847 explorers. You, {name}, are exceptional.", "Fascinating! A young mathematician of real talent!"],
  Miska:         ["You passed the Polar Academy test, {name}!", "I've never seen such determination. You've earned this!", "The Arctic has a new champion. Welcome to the academy!"],
  Nova:          ["{name}! I ran three times around the island with joy!", "My tusk is pointing at the cleverest mind in the Arctic — yours!", "You found me! I was hiding but honestly… I'm so glad."],
  Tumble:        ["SPLASH! That's me jumping for joy, {name}!", "I floated here on an ice floe waiting for a hero like you!", "The sea otters will sing songs about {name} forever!"],
  Wally:         ["My whiskers are tingling with joy, {name}!", "I kept my tusks on the ice and waited. You came, {name}!", "Big thanks from a big walrus, {name}!"],
  Frost:         ["A fox's nose knows a clever mind — and yours is the cleverest!", "You found me, {name}! White fox on white snow — well spotted!", "My tail is wagging for you, {name}!"],
};
// S8: RU mirror — same characters/keys/order, picked via rescueDialoguesFor().
const RESCUE_DIALOGUES_RU = {
  Pip:           ["Спасибо, {name}! Я думал, что этот лёд никогда не растает!", "Весь этот путь — ради меня? Вот это да, {name}!", "Мои ласты замёрзли, но сердце греется — благодаря тебе!"],
  Nori:          ["Рыбки в безопасности благодаря тебе, {name}!", "{name}! Все задачи решены! Я знала, что у тебя получится!", "Я так долго ждала. Спасибо тебе за смелость!"],
  Bluebell:      ["БУУУХ! (Это по-китовьи значит СПАСИБО, {name}!)", "Весь океан услышал твои умные ответы!", "Лучше тебя в Арктике никто не считает, {name}!"],
  Pebble:        ["Парад пингвинов снова может шагать!", "{name}, ума у тебя — целый айсберг!", "Я считал каждый твой ответ — просто блеск!"],
  Octo:          ["Твои вычисления… *поправляет очки* …безупречны.", "Я проверил 847 путешественников. Но такая умная голова — первая, {name}!", "Восхитительно! У тебя настоящий талант к математике!"],
  Miska:         ["Испытание Полярной академии пройдено, {name}!", "Я никогда не видел такого упорства. Это твоя победа!", "Вся Арктика гордится тобой. Добро пожаловать в академию!"],
  Nova:          ["{name}! Я три раза проплыл вокруг острова от радости!", "Мой бивень всегда показывает на самых умных. Сейчас — на тебя!", "Ура, меня нашли! Я прятался, но, честно говоря… я так рад."],
  Tumble:        ["ШЛЁП! Это я прыгаю от радости, {name}!", "Я плыл на льдине и ждал как раз тебя!", "{name}, морские выдры сложат о тебе песню!"],
  Wally:         ["У меня даже усы дрожат от радости, {name}!", "Я держался бивнями за льдину и ждал. И вот ты здесь, {name}!", "Большое спасибо от большого моржа, {name}!"],
  Frost:         ["Мой нос сразу чует умную голову. Твоя — самая умная!", "{name}, как тебе удалось найти белого песца на белом снегу?", "Мой хвост так и машет тебе, {name}!"],
};

// S5: briefingNext handler (avoids naming conflict with DOM element id)
function briefingNext_handle() { briefingNext(); }

function dialogFor(world, mission) {
  // S12: was generic flavor text where the character narrated about "a
  // friend" in third person while already chatting with you — confusing,
  // since that same character IS the friend you rescue. Now it's a small
  // arc: a faint distant voice, then them speaking for themselves while
  // stranded, then a grateful companion — closing the loop with the
  // "storm scattered everyone" premise from onboarding.
  const who = charName(world.character);
  const nb = nextBuilding();
  // The EN line already says "build the …", so the fallback is "town", not
  // "the town" (it read "build the the town" once every building was up).
  // RU quotes a building's name but not the plain word «город».
  const buildLabel = nb ? buildingName(nb) : (currentLang === "ru" ? "город" : "town");
  const buildLabelRu = nb ? `здание «${buildLabel}»` : buildLabel;
  const linesEn = [
    `${who}: I hear something out there, Sausage — almost like a tiny cry on the wind. Let's follow the clues.`,
    `${who}: Over here! I'm stuck and so cold... five good answers and that sled will reach me!`,
    `${who}: Phew, thank you! Let's help build the ${buildLabel} for whoever the storm scattered next.`,
    `${who}: I spotted something shiny while I was waiting to be found. Let's dig it out together!`,
    `${who}: One more push, Sausage. After this, the storm that scattered us all will finally rest.`
  ];
  const g = (he, she) => ruGender(world.character, he, she);
  const linesRu = [
    `${who}: Я что-то слышу, Сосиска, — будто тихий зов на ветру. Пойдём по следам.`,
    `${who}: Я тут! ${g("Застрял и так замёрз", "Застряла и так замёрзла")}... пять верных ответов — и нарты доберутся до меня!`,
    `${who}: Уф, спасибо! Поможем построить ${buildLabelRu} для тех, кого буря разбросала вслед за мной.`,
    `${who}: Я ${g("заметил", "заметила")} что-то блестящее, пока ${g("ждал", "ждала")} спасения. Давай выкопаем это вместе!`,
    `${who}: Ещё немного, Сосиска. После этого буря, что разбросала всех нас, наконец утихнет.`
  ];
  const lines = currentLang === "ru" ? linesRu : linesEn;
  return lines[mission] || (currentLang === "ru"
    ? `${who}: Теперь этот остров в безопасности благодаря тебе. Хочешь исследовать его снова за дополнительное сокровище?`
    : `${who}: This island is safe now, thanks to you. Want to explore it again for extra treasure?`);
}

function rescueQuote(animal) {
  const bank = (currentLang === "ru" ? RESCUE_DIALOGUES_RU : RESCUE_DIALOGUES)[animal.name];
  if (!bank) return "";
  const player = escapeHtml(getActiveProfile()?.name || t("explorer"));
  return `<p class="rescue-quote">«${bank[Math.floor(Math.random()*bank.length)].replace(/{name}/g, player)}»</p>`;
}

function speak(kind) {
  const bank = currentLang === "ru" ? dialogueBankRu : dialogueBank;
  const lines = bank[kind] || bank.before;
  const world = worlds[selectedWorld] || worlds[0];
  // P11: track recently-shown lines per dialogue kind (not one mixed list)
  // and avoid repeats across roughly half of that kind's bank — previously
  // this only excluded the last 3 lines across ALL kinds combined, which
  // barely reduced repeats for any single bank.
  if (!state.dialogueHistory || Array.isArray(state.dialogueHistory)) state.dialogueHistory = {};
  const recent     = state.dialogueHistory[kind] || [];
  const avoidCount = Math.max(3, Math.floor(lines.length / 2));
  const options = lines.filter(l => !recent.slice(-avoidCount).includes(l));
  const line = (options.length?options:lines)[Math.floor(Math.random()*(options.length?options.length:lines.length))];
  state.dialogueHistory[kind] = [...recent.slice(-(avoidCount+2)), line];
  if ($("dialogBox")) $("dialogBox").textContent = `${charName(world.character)}: ${line}`;
}
