// The game's lists: islands, missions, friends, buildings, shop, decorations,
// achievements, daily specials. Saves store positions in these lists, so new
// rows go at the end and old rows are never removed or reordered.

const worlds = [
  { name: "Snow Beach",      topics: ["add10","add20","sub20"],                          subtitle: "Find warm shells after the storm",        subtitleRu: "Найди тёплые ракушки после бури",         palette: ["#fff7cf","#9eeeff"],   character: "Pip",           animal: 1, music: "bright bells" },
  { name: "Fish Bay",        topics: ["add100","sub100","carryBorrow"],                  subtitle: "Repair the fish docks",                  subtitleRu: "Отремонтируй рыбные пристани",            palette: ["#d8fff1","#24bdd2"],   character: "Nori",          animal: 0, music: "bouncy marimba" },
  { name: "Whale Coast",     topics: ["multiply","divide","reverseMul"],                 subtitle: "Follow Bluebell's song",                 subtitleRu: "Следуй за песней Блюбелл",                palette: ["#e3f0ff","#5ca6e8"],   character: "Bluebell",      animal: 5, music: "slow ocean chimes" },
  { name: "Penguin Islands", topics: ["mixed","add3","twoStep"],                         subtitle: "Guide the penguin parade",               subtitleRu: "Проведи парад пингвинов",                 palette: ["#f7f7ff","#7c8fe8"],   character: "Pebble",        animal: 2, music: "tap-dance drums" },
  { name: "Octopus Cave",    topics: ["missing","patterns","brackets","logic"],          subtitle: "Solve Professor Octo's riddles",         subtitleRu: "Разгадай загадки Профессора Окто",        palette: ["#f4e8ff","#35c9c0"],   character: "Professor Octo",animal: 9, music: "mysterious bubbles" },
  { name: "Polar Academy",   topics: ["equations","advEquations","orderOfOps"],          subtitle: "Train with Miska",                       subtitleRu: "Тренируйся с Миской",                     palette: ["#ffffff","#8bd5ff"],   character: "Miska",         animal: 3, music: "sparkly classroom" },
  { name: "Northern Kingdom",topics: ["word","fractions","fracCompare"],                 subtitle: "Carry supplies to the castle",           subtitleRu: "Доставь припасы в замок",                 palette: ["#ffe5ee","#b78cff"],   character: "Nova",          animal: 6, music: "royal horns" },
  { name: "Arctic Champion", topics: ["adaptive"],                                       subtitle: "Become Guardian of the Arctic",          subtitleRu: "Стань Хранителем Арктики",                palette: ["#fff8b8","#2dd6a6"],   character: "Tumble",        animal: 8, music: "victory fanfare" }
].map((w, i) => ({ ...w, id: i }));

const miniGames      = ["Catch Fish","Treasure Hunt","Find Hidden Penguins","Ice Slide","Feed Baby Seals"];
const recommendedLevels = [1,3,6,8,10,12,15,18];
const missionDetails = [
  { title:"Scout the Shore",   objective:"Find storm clues",            reward:"12 fish, 6 coins, 3 stars",    story:"Sausage checks the snow for friendly footprints." },
  { title:"Rescue a Friend",   objective:"Reach the stranded friend",   reward:"new friend, fish, stars",      story:"A tiny voice calls from a drifting ice floe." },
  { title:"Build a Helper",    objective:"Gather town supplies",        reward:"building progress",             story:"The town needs lights, warm homes, and busy docks." },
  { title:"Open the Treasure", objective:"Unlock a frozen chest",       reward:"rare treasure chance",         story:"Something shiny is trapped under blue ice." },
  { title:"Calm the Storm",    objective:"Finish the island rescue",    reward:"next island path",              story:"The last gust fades when friends work together." }
];
// S8: RU mirror of missionDetails — same shape/order, picked via md(i).
const missionDetailsRu = [
  { title:"Разведать берег",      objective:"Найти следы бури",            reward:"12 рыбок, 6 монет, 3 звезды", story:"Сосиска ищет на снегу следы друзей." },
  { title:"Спасти друга",         objective:"Добраться до друга на льдине",reward:"новый друг, рыбки, звёзды",   story:"Тихий голосок зовёт с дрейфующей льдины." },
  { title:"Построить помощника",  objective:"Собрать припасы для города",  reward:"прогресс города",             story:"Городу нужен свет, тёплые дома и оживлённые пристани." },
  { title:"Открыть сокровище",    objective:"Открыть замёрзший сундук",    reward:"шанс редкого сокровища",      story:"Что-то блестящее вмёрзло в синий лёд." },
  { title:"Успокоить бурю",       objective:"Завершить спасение острова",  reward:"путь к следующему острову",   story:"Последний порыв ветра стихает, когда друзья работают вместе." }
];
function md(i) { return (currentLang === "ru" ? missionDetailsRu : missionDetails)[i] || missionDetails[i]; }

const animals = [
  ["Baby seal","Nori","Seal pups can recognize their mother's call."],
  ["Penguin","Pip","Penguins are excellent swimmers."],
  ["Puffin","Pebble","Puffins can hold many little fish at once."],
  ["Polar bear","Miska","Polar bears have wide paws for snow and ice."],
  ["Walrus","Wally","Walruses use their tusks to rest on ice."],
  ["Whale","Bluebell","Some whales sing songs that travel for miles."],
  ["Narwhal","Nova","A narwhal's tusk is a long tooth."],
  ["Arctic fox","Frost","Arctic foxes change coat color with the seasons."],
  ["Sea otter","Tumble","Sea otters often float on their backs."],
  ["Octopus","Octo","Octopuses have three hearts and can change color."]
].map((a,i) => ({ id:i, species:a[0], name:a[1], fact:a[2] }));
// RU species names + fun facts, indexed by animal id (names stay as-is —
// they're the friends' proper names). Used on the rescue reward card.
const animalSpeciesRu = ["Тюленёнок","Пингвин","Тупик","Белый медведь","Морж","Кит","Нарвал","Песец","Калан","Осьминог"];
const animalFactRu = [
  "Тюленята узнают голос своей мамы.",
  "Пингвины — отличные пловцы.",
  "Тупик может держать во рту сразу много рыбок.",
  "У белых медведей широкие лапы для снега и льда.",
  "Моржи опираются на бивни, чтобы отдыхать на льду.",
  "Некоторые киты поют песни, которые слышно за много километров.",
  "Бивень нарвала — это длинный зуб.",
  "Песцы меняют цвет шубки со сменой сезонов.",
  "Каланы часто лежат на спине на воде.",
  "У осьминога три сердца, и он умеет менять цвет.",
];

const buildings = ["Fish Market","Lighthouse","Aquarium","Seal House","Penguin Village","Harbor","Arctic Museum","Ice Castle"]
  .map((name,i) => ({ id:i, name, cost:(i+1)*3 }));
// S13: RU names — were never translated; the ghost-silhouette badge in Town
// and now the Build-mission goal icon both show this name to the player.
const buildingNamesRu = ["Рыбный рынок","Маяк","Океанариум","Дом тюленей","Деревня пингвинов","Гавань","Арктический музей","Ледяной замок"];

const shop = [
  ["Pirate Seal",   20,"costume","pirate"],
  ["Astronaut Seal",30,"costume","astronaut"],
  ["King Seal",     40,"costume","king"],
  ["Superhero Seal",45,"costume","superhero"],
  ["Sunny Hat",     12,"accessory","sunny"],
  ["Star Scarf",    16,"accessory","scarf"],
  ["Snow Goggles",  18,"accessory","goggles"],
  ["Tiny Fish Pet", 25,"pet","pet"],
  ["Guardian Cape", 0, "costume","guardiancape", true],
  // P9: economy expansion — 3 new buyable items, one per equip type, priced
  // above the existing top tier in their type so there's always a next
  // thing to save for even after owning everything above.
  ["Wizard Seal",   55,"costume","wizard"],
  ["Bow Tie",       14,"accessory","bowtie"],
  ["Snow Owl Pet",  32,"pet","owlpet"]
  // P15: the Striped Shirt — the first body-anchored garment — is built and
  // tested but NOT sold. On the v2 seal it reads as a painted-on panel rather
  // than as something the seal is wearing: no collar, no shoulder line, no
  // edge where cloth meets fur. The rig side of it (SEAL_RIG.v2.body, the
  // costume-telnyashka part, ITEM_ZONES.telnyashka, the zone_body strings) is
  // all still here and still under test — put this row back and re-add
  // "body" to EQUIP_ZONES once the art is redrawn to read as a garment.
].map((s,i) => ({ id:i, name:s[0], cost:s[1], type:s[2], className:s[3], earnedOnly:!!s[4] }));
// RU shop names, same order/index as `shop`. Used everywhere a costume/pet
// name is shown (shop grid, My Seal closet badges, buy toast).
const shopNamesRu = ["Тюлень-пират","Тюлень-космонавт","Тюлень-король","Тюлень-супергерой","Летняя шляпа","Звёздный шарф","Снежные очки","Рыбка-питомец","Плащ Хранителя","Тюлень-волшебник","Галстук-бабочка","Полярная сова"];
function shopName(item) { return currentLang === "ru" ? (shopNamesRu[item.id] || item.name) : item.name; }

// P9: economy expansion — Town Decorations, a second coin sink alongside
// the costume shop. Purely cosmetic, no zone-collision logic needed (unlike
// costumes you simply collect them all). Every prop is bottom-anchored so it
// stands on the snow, and `pos` puts them on the front-most ground line of
// the scene — nearer the viewer than the friends, who are in turn nearer
// than the two building rows (see the depth ladder in renderTown).
// `left` is the prop's CENTRE, and each one is parked in a gap between two
// friends (the friends row steps 11% from 6%), so a bought decoration never
// grows out of a friend's back.
const decorations = [
  ["Snowman",        10, 11.5, 1, "bottom"],
  ["Ice Lantern",      8, 88.5, 1, "bottom"],
  ["Park Bench",      12, 33.5, 1, "bottom"],
  ["Ice Sculpture",   16, 55.5, 1, "bottom"],
  // The garland is two poles with bunting strung between them — anchored to
  // the ground like the other props, NOT to `top` (it used to sit at top:6%,
  // i.e. its poles floated in the middle of the night sky).
  ["Garland Flags",   20, 77.5, 1, "bottom"],
].map((d,i) => ({ id:i, name:d[0], cost:d[1], left:d[2], pos:d[3], anchor:d[4] }));
const decorationNamesRu = ["Снеговик","Ледяной фонарь","Скамейка","Ледяная скульптура","Гирлянда флажков"];
function decorName(i) { return currentLang === "ru" ? (decorationNamesRu[i] || decorations[i].name) : decorations[i].name; }

const achievementNames = [
  "First Fish","First Correct Answer","10 Correct Answers","25 Correct Answers","50 Correct Answers",
  "100 Correct Answers","First Building","Town Starter","Busy Builder","First Rescue","Five Friends",
  "Animal Hero","First Star","Coin Collector","Treasure Keeper","Hint Helper","Brave Retry",
  "Snow Beach Scout","Fish Bay Sailor","Whale Coast Wonder","Penguin Island Pal","Octopus Cave Thinker",
  "Polar Academy Scholar","Northern Kingdom Knight","Arctic Champion","Master of Addition",
  "Master of Subtraction","Master of Multiplication","Division Diver","Pattern Finder","Equation Explorer",
  "Word Problem Wizard","Perfect Trip","Fast Flipper","Daily Visitor","Three Day Streak","Seven Day Streak",
  "Costume Collector","Pet Pal","Coin Spender","Star Saver","Fish Feast","Level 5","Level 10",
  "No Mistake Run","Comeback Kid","Super Solver","Guardian Helper","Town Complete","Guardian of the Arctic",
  "Two Week Streak","One Month Streak","Animal's Best Friend"
];
// RU achievement names, same order/index as achievementNames.
const achievementNamesRu = [
  "Первая рыбка","Первый верный ответ","10 верных ответов","25 верных ответов","50 верных ответов",
  "100 верных ответов","Первое здание","Основатель города","Усердный строитель","Первое спасение","Пять друзей",
  "Герой животных","Первая звезда","Собиратель монет","Хранитель сокровищ","Помощник с подсказками","Смелая попытка",
  "Разведчик Снежного пляжа","Моряк Рыбной бухты","Чудо Китового берега","Друг Островов пингвинов","Мыслитель Пещеры осьминога",
  "Учёный Полярной академии","Рыцарь Северного королевства","Чемпион Арктики","Мастер сложения",
  "Мастер вычитания","Мастер умножения","Ныряльщик деления","Искатель закономерностей","Исследователь уравнений",
  "Волшебник задач","Идеальный поход","Быстрый ласт","Ежедневный гость","Серия 3 дня","Серия 7 дней",
  "Собиратель костюмов","Друг питомцев","Транжира монет","Копитель звёзд","Рыбный пир","Уровень 5","Уровень 10",
  "Забег без ошибок","Возвращение в игру","Супер-решала","Помощник Хранителя","Город построен","Хранитель Арктики",
  "Серия 2 недели","Серия 1 месяц","Лучший друг животных"
];
function achievementName(i) { return currentLang === "ru" ? (achievementNamesRu[i] || achievementNames[i]) : achievementNames[i]; }

// P16: one emoji badge per achievement instead of a generic ⭐ for all 53 —
// cheap (no new SVG art), but gives each one a distinct, recognizable
// identity. Same order/index as achievementNames; streak-family badges
// intentionally share 🔥 (consistent iconography for one category, same
// idea as Duolingo reusing one streak icon across all its milestones).
const ACHIEVEMENT_ICONS = [
  "🐟","✅","🔟","🎯","🌟","💯","🏠","🏘️","🔨","🧡","👥",
  "🦸","⭐","🪙","💰","💡","💪","🏖️","⛵","🐳","🐧","🐙",
  "🎓","🏰","🏆","➕","➖","✖️","➗","🔮","🧮","📖","💎",
  "⚡","📅","🔥","🔥","👒","🐠","🛍️","✨","🍽️","5️⃣","🔝",
  "🥇","🔁","🧠","🛡️","🏙️","👑","🔥","🔥","🐾"
];

// ─── Daily special names ─────────────────────────────────────────────────────
const dailySpecialNames = [
  "Glitter Shell","Aurora Scarf Pin","Crystal Fish Badge","Snowflake Sticker",
  "Tiny Crown Charm","Moonlit Pebble","Golden Flipper Token"
];
// RU display names, keyed by the (English) canonical name that gets stored in
// state.dailySpecial — so the stored value stays a stable key.
const DAILY_SPECIAL_NAMES_RU = {
  "Glitter Shell":"Блестящая ракушка", "Aurora Scarf Pin":"Значок-шарф «Аврора»",
  "Crystal Fish Badge":"Хрустальный значок-рыбка", "Snowflake Sticker":"Наклейка-снежинка",
  "Tiny Crown Charm":"Крошечная корона-подвеска", "Moonlit Pebble":"Лунный камушек",
  "Golden Flipper Token":"Золотой жетон-ласт"
};
function dailySpecialDisplay(name) { return currentLang === "ru" ? (DAILY_SPECIAL_NAMES_RU[name] || name) : name; }

// P16: one icon per daily-special instead of a generic ✨ for all of them.
const DAILY_SPECIAL_ICONS = {
  "Glitter Shell":"🐚", "Aurora Scarf Pin":"🧣", "Crystal Fish Badge":"💎",
  "Snowflake Sticker":"❄️", "Tiny Crown Charm":"👑", "Moonlit Pebble":"🌙",
  "Golden Flipper Token":"🏅"
};

// ─── Daily challenge narratives ──────────────────────────────────────────────
const dailyNarratives = [
  { who:"Pip",     text:"Pip needs help finding breakfast today. Answer 5 questions to fill the fish bowl!" },
  { who:"Nori",    text:"Nori spotted a storm cloud heading for the docks. Help secure everything in time!" },
  { who:"Bluebell",text:"Bluebell wants to teach you a new song. Solve 5 puzzles and learn the first verse!" },
  { who:"Pebble",  text:"Pebble lost their favourite pebble in the snow. Can you help find it in 5 answers?" },
  { who:"Miska",   text:"Miska set up an extra training session at the Academy. Show off your skills today!" },
  { who:"Nova",    text:"Nova is delivering supplies to the castle. Answer 5 questions and help carry the load!" },
  { who:"Tumble",  text:"Tumble is practising for the Arctic Games. Be their training partner for 5 rounds!" }
];
// RU narratives, same order/index as dailyNarratives.
const dailyNarrativesRu = [
  "Пипу сегодня нужна помощь с завтраком. Реши 5 задач и наполни миску рыбками!",
  "Нори заметила грозовую тучу над пристанью. Помоги всё закрепить вовремя!",
  "Блюбелл хочет научить тебя новой песне. Реши 5 задач и выучи первый куплет!",
  "Пебл потерял любимый камушек в снегу. Поможешь найти его за 5 ответов?",
  "Миска устроил дополнительную тренировку в Академии. Покажи сегодня, на что ты способен!",
  "Нова везёт припасы в замок. Реши 5 задач и помоги донести груз!",
  "Тамбл готовится к Арктическим играм. Стань его напарником на 5 раундов!"
];

function topicLabel(topic) {
  if (currentLang === "ru") return topicLabelRu(topic);
  return {
    add10:"Addition within 10", add20:"Addition within 20", sub20:"Subtraction within 20",
    add100:"Addition within 100", sub100:"Subtraction within 100", carryBorrow:"Carrying and borrowing",
    multiply:"Multiplication", divide:"Division", mixed:"Mixed arithmetic", missing:"Missing numbers",
    patterns:"Number patterns", logic:"Logic puzzle", equations:"Equations with x", word:"Word problem",
    adaptive:"Adaptive", add3:"Three-number addition", brackets:"Brackets", orderOfOps:"Order of operations",
    fractions:"Fractions",
    twoStep:"Two-step problems", advEquations:"Advanced equations", reverseMul:"Reverse multiplication",
    fracCompare:"Comparing fractions"
  }[topic] || "Math adventure";
}

function topicLabelRu(topic) {
  return {
    add10:"Сложение до 10", add20:"Сложение до 20", sub20:"Вычитание до 20",
    add100:"Сложение до 100", sub100:"Вычитание до 100", carryBorrow:"Перенос и заём",
    multiply:"Умножение", divide:"Деление", mixed:"Смешанные действия",
    missing:"Пропущенные числа", patterns:"Закономерности", logic:"Логическая задача",
    equations:"Уравнение", word:"Задача", adaptive:"Адаптивный",
    add3:"Сложение трёх чисел", brackets:"Скобки", orderOfOps:"Порядок действий",
    fractions:"Дроби",
    twoStep:"Задачи в два действия", advEquations:"Сложные уравнения",
    reverseMul:"Обратное умножение", fracCompare:"Сравнение дробей"
  }[topic] || "Математика";
}
