// ═══════════════════════════════════════════════════════════════
// SPRINT 3 — PROFILE SYSTEM + LEARNING MODE
// ═══════════════════════════════════════════════════════════════
const SAVE_KEY        = "sausage-arctic-math-save-v1";  // legacy (migration)
const PROFILES_KEY    = "sausage-profiles-v1";
const DAMAGED_KEY     = "sausage-profiles-damaged";     // raw text of a profile list we could not read in full
const ACTIVE_KEY      = "sausage-active-profile";
const APP_LANG_KEY    = "sausage-app-lang";
const MAX_PROFILES    = 20;

const PROFILE_EMOJIS  = ["🦭","🐧","🐻","🦊","🐳","🦁","🐼","🦋","🐸","🦄",
                          "🐨","🐯","🦀","🦆","🐬","🦭","🐺","🦝","🦥","🐙"];

// Shown in the About modal. MUST be kept in step with `versionName` in
// android/app/build.gradle — it sat at 1.0.0 through five releases (QA M-05),
// which made every user-reported "I'm on version X" untrustworthy.
const GAME_VERSION = "2.6";

// Version of the SAVED DATA, not of the game: raise it only when the meaning of
// something already saved changes, and add the step to MIGRATIONS. A plain new
// field needs only a default in defaultState(). Saves up to 2.6 carry no number
// and count as version 0.
const SAVE_VERSION = 2;

// ─── Learning Mode (lang = "learn") ─────────────────────────────────────────
// Shows English + Russian translation below every string.
// Stored per-profile in profile.lang.

const todayKey = () => new Date().toISOString().slice(0, 10);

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
  { title:"Разведать берег",      objective:"Найти следы бури",            reward:"12 рыбок, 6 монет, 3 звезды", story:"Тюлень ищет на снегу следы друзей." },
  { title:"Спасти друга",         objective:"Добраться до друга на льдине",reward:"новый друг, рыбки, звёзды",   story:"Тихий голосок зовёт с дрейфующей льдины." },
  { title:"Построить помощника",  objective:"Собрать припасы для города",  reward:"прогресс города",             story:"Городу нужен свет, тёплые дома и оживлённые пристани." },
  { title:"Открыть сокровище",    objective:"Открыть замёрзший сундук",    reward:"шанс редкого сокровища",      story:"Что-то блестящее вмёрзло в синий лёд." },
  { title:"Успокоить бурю",       objective:"Завершить спасение острова",  reward:"путь к следующему острову",   story:"Последний порыв ветра стихает, когда друзья работают вместе." }
];
function md(i) { return (currentLang === "ru" ? missionDetailsRu : missionDetails)[i] || missionDetails[i]; }

const dialogueBank = {
  before: [
    "I packed snacks and bravery. Mostly snacks.",
    "This island feels different today. Let's peek around.",
    "If the wind gets loud, we answer with courage.",
    "A tiny clue is still a clue. Follow me!",
    "The wind smells like adventure today.",
    "Three questions, then we're heroes.",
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
    "Я взял с собой смелость и закуски. Чаще закуски.",
    "Этот остров сегодня кажется другим. Давай осмотримся.",
    "Если ветер расшумится, мы ответим смелостью.",
    "Даже маленькая подсказка — это подсказка. За мной!",
    "Сегодня ветер пахнет приключениями.",
    "Три вопроса — и мы герои.",
    "Готов? Остров наблюдает.",
    "Тюлень взволнованно ёрзает. Идём!",
    "Я слышу, как где-то там зовёт друг.",
    "Каждый верный ответ приближает спасательную лодку.",
    "Глубокий вдох. Мы справимся вместе.",
    "Буря оставила загадку — давай разгадаем её.",
    "Тёплые ласты, тёплое сердце. Спасём кого-нибудь!",
    "Сегодня похоже на день золотой звезды."
  ],
  correct: [
    "От этого снег засверкал!",
    "Тюлень радостно проскользил на животе!",
    "Спасательные нарты рванули вперёд.",
    "Отличная мысль. Остров заметил.",
    "Лёд засветился — отличный ответ!",
    "Рыбка подпрыгнула от радости!",
    "Тюлень хлопнул ластом! Превосходно.",
    "Вот это ответ. Идеально!",
    "Спасательная лодка стала ближе. Продолжай!",
    "Блестяще! Даже облака зааплодировали.",
    "Этот ответ согрел весь айсберг.",
    "Тюлень кружится от радости!",
    "Ещё один шаг к тому, чтобы вернуть друга домой.",
    "Звёзды засияли ярче. Потрясающе!"
  ],
  wrong: [
    "Не переживай. Даже путешественники скользят на льду.",
    "Попробуем другой путь. Я верю в нас.",
    "Было близко. Подсказка может помочь.",
    "Тюлень отряхивается и продолжает улыбаться.",
    "Посмотри ещё раз — ответ прячется рядом.",
    "Всё в порядке. Мы учимся каждый раз.",
    "Ответ ближе, чем ты думаешь.",
    "Каждый путешественник иногда сворачивает не туда. Попробуй снова!",
    "Не совсем, но приключение продолжается!",
    "Лёд бывает хитрым. Посмотри подсказку.",
    "Тюлень кивает — это случается со всеми.",
    "Подумай немного — ты сможешь разобраться.",
    "Смелая попытка! Посмотри на правильный ответ.",
    "Ошибки — это то, как мы учимся. У тебя получится."
  ],
  town: [
    "Сегодня в городе слышно больше шума.",
    "Кто-то заглянул на Рыбный рынок.",
    "Я услышал всплеск возле гавани.",
    "Спасённые друзья делают это место своим домом.",
    "Смотри — Пип играет у маяка!",
    "Сегодня утром Блюбелл заметили у гавани.",
    "Новые друзья делают город живым.",
    "На рынке пахнет свежей рыбой и приключениями."
  ],
  reward: [
    "Сокровище приятнее, когда друзья в безопасности.",
    "Этот сундук ждал умного путешественника.",
    "Городу досталась новая искра!",
    "Награды, заработанные доброй душой, — самые лучшие.",
    "Тюлень заслужил это. Каждый ответ был важен.",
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
  "Спасибо, Тюлень! Я думал, что никогда не выберусь с этой льдины!",
  "Ты нашёл меня! Я сохранил это сокровище специально для тебя.",
  "Это было храбро и умно. Я переезжаю в Арктический город!",
  "Мне было холодно, но теперь я в безопасности. Давай праздновать!"
];
function rescueLine() { const arr = currentLang === "ru" ? rescueLinesRu : rescueLines; return arr[Math.floor(Math.random()*arr.length)]; }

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
// The name to show for a friend or character in the current language.
function charName(name) {
  return currentLang === "ru" && NAME_RU[name] ? NAME_RU[name].nom : name;
}

// Russian noun forms: after 1, after 2–4, after 5+.
const RU_NOUNS = {
  fish:["рыбка","рыбки","рыбок"], fishAcc:["рыбку","рыбки","рыбок"],
  coin:["монета","монеты","монет"], star:["звезда","звезды","звёзд"],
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
      ? { text:`На этой неделе кита «видели» ${ruN(a,"time")}. Из них просто облаком оказались: ${b}. Сколько раз видели настоящего кита?`, answer:a-b, hint:"Отними ложные наблюдения." }
      : { text:`A whale was spotted ${a} times this week, but ${b} sightings were just clouds. Real sightings?`, answer:a-b, hint:"Take away the false sightings." } },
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
      ? { text:`Есть ${a} иглу, и в каждом живёт по ${b} тюленей. Сколько тюленей всего?`, answer:a*b, hint:"Умножь, чтобы сосчитать равные группы." }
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
  return { topic:"word", text:prob.text, answer:prob.answer, hint:prob.hint };
}

// ─── Profile helpers ──────────────────────────────────────────────────────────
function loadProfiles() {
  let text = null, raw = null;
  try { text = localStorage.getItem(PROFILES_KEY); } catch {}
  if (!text) return null;
  try { raw = JSON.parse(text); } catch { keepDamagedCopy(text); return null; }
  if (raw === null) return null;
  if (!Array.isArray(raw)) { keepDamagedCopy(text); return null; }
  const list = raw.map(repairProfile).filter(Boolean);
  if (list.length !== raw.length || list.some((p, i) => p !== raw[i])) keepDamagedCopy(text);
  return list.length > 0 ? list : null;
}

// The next saveProfiles() overwrites whatever could not be read, so its text is
// put aside first. The earliest copy is never replaced; a later one goes to
// "-last", so repeated damage cannot fill the storage.
function keepDamagedCopy(text) {
  try {
    const first = localStorage.getItem(DAMAGED_KEY);
    if (first === text) return;
    localStorage.setItem(first === null ? DAMAGED_KEY : DAMAGED_KEY + "-last", text);
  } catch {}
}

// One damaged profile must not take the others down. A good profile comes back
// as the same object; a repairable one as a new object; anything else as null.
function repairProfile(p) {
  if (!isPlainObject(p)) return null;
  const fix = {};
  if (typeof p.id !== "string" || !p.id) fix.id = typeof p.id === "number" ? String(p.id) : newProfileId();
  if (typeof p.name !== "string")  fix.name  = "Player";
  if (typeof p.emoji !== "string") fix.emoji = "🦭";
  if (!isPlainObject(p.state))     fix.state = {};
  return Object.keys(fix).length ? { ...p, ...fix } : p;
}

function saveProfiles(profiles) {
  try { localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles)); } catch {}
}

function getActiveProfileId() {
  try { return localStorage.getItem(ACTIVE_KEY) || null; } catch { return null; }
}

function setActiveProfileId(id) {
  try { localStorage.setItem(ACTIVE_KEY, id); } catch {}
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

function newProfileId() { return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

function createProfile(name, emoji) {
  return {
    id:        newProfileId(),
    name:      name || "Player",
    emoji:     emoji || "🦭",
    createdAt: Date.now(),
    lastPlayed:Date.now(),
    lang:      currentLang,   // inherit the language chosen on the profile screen
    state:     defaultState()
  };
}

// Migrate old single save → first profile
function migrateOldSave() {
  try {
    const oldState = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!isPlainObject(oldState)) return null;
    const profile = createProfile("Player 1", "🦭");
    profile.state = loadProfileState({ state: oldState });
    return profile;
  } catch { return null; }
}

// ─── Profiles state ───────────────────────────────────────────────────────────
let profiles = [];
let activeProfileId = null;

function initProfiles() {
  let loaded = loadProfiles();
  if (!loaded) {
    // Try migration
    const migrated = migrateOldSave();
    if (migrated) {
      profiles = [migrated];
    } else {
      // Brand new install — show profile screen with no profiles, let user create
      profiles = [];
    }
    saveProfiles(profiles);
  } else {
    profiles = loaded;
  }
  activeProfileId = getActiveProfileId();
  // Validate active ID still exists
  if (!profiles.find(p => p.id === activeProfileId)) activeProfileId = null;
}

function getActiveProfile() {
  return profiles.find(p => p.id === activeProfileId) || null;
}

function switchToProfile(id) {
  // Save current state back first
  const curr = getActiveProfile();
  if (curr) {
    curr.state = state;
    curr.lastPlayed = Date.now();
    curr.lang = currentLang;
    saveProfiles(profiles);
  }
  activeProfileId = id;
  setActiveProfileId(id);
  const prof = getActiveProfile();
  if (!prof) return;
  state = loadProfileState(prof);
  currentLang = prof.lang || "en";
  selectedWorld = Math.min(state.unlockedWorld, worlds.length - 1);
  parentGateVerified = false; // re-lock the Parent tab for the newly active player
}

function isPlainObject(v) { return !!v && typeof v === "object" && !Array.isArray(v); }

// ─── Save versions ───────────────────────────────────────────────────────────
// Every saved state — a profile being opened, the pre-profile single save, an
// imported backup — goes through loadProfileState():
//   migrateState → setUnknownAside → cleanState → defaults.
// MIGRATIONS[v] turns version v into v + 1. A step gets raw data of any quality,
// returns a new object, never throws, and changes nothing when run twice.
const MIGRATIONS = [
  // 0 → 1: saves from before the welcome slides never recorded that the child
  // had passed them. Anyone with progress has.
  s => (s.solved !== undefined && typeof s.onboarded !== "boolean") ? { ...s, onboarded:true } : s,
  // 1 → 2: up to 2.0 `equipped` was keyed by item type { costume, accessory,
  // pet }; since 2.1 it is keyed by body zone. `pet` is the same in both.
  s => {
    const eq = s.equipped;
    if (!isPlainObject(eq) || !("costume" in eq || "accessory" in eq)) return s;
    return { ...s, equipped: placeOutfit([eq.costume, eq.accessory, ...EQUIP_ZONES.map(z => eq[z])]) };
  },
];

function migrateState(saved) {
  let s = isPlainObject(saved) ? { ...saved } : {};
  const from = Number.isInteger(s.saveVersion) && s.saveVersion >= 0 ? s.saveVersion : 0;
  for (let v = from; v < SAVE_VERSION; v++) s = MIGRATIONS[v](s);
  s.saveVersion = Math.max(from, SAVE_VERSION);   // a newer save keeps its number
  return s;
}

const kindOf = v => Array.isArray(v) ? "array" : v === null ? "null" : typeof v;

// A save can know things this code does not: a newer version's island, friend
// or shop item, or one that is not sold any more. The game cannot draw them, so
// they wait in `setAside` and return by themselves in a version that can.
function setUnknownAside(saved) {
  const s     = { ...saved };
  const base  = defaultState();
  const was   = isPlainObject(s.setAside) ? s.setAside : {};
  const aside = {};
  delete s.setAside;

  // Whole fields a newer version stores in another shape.
  const fields = isPlainObject(was.fields) ? { ...was.fields } : {};
  Object.keys(fields).forEach(key => {
    if (key in base && kindOf(fields[key]) === kindOf(base[key])) { s[key] = fields[key]; delete fields[key]; }
  });
  if (s.saveVersion > SAVE_VERSION) {
    Object.keys(base).forEach(key => {
      const v = s[key];
      if (v === undefined || v === null || key === "activeTrip" || kindOf(v) === kindOf(base[key])) return;
      if (typeof base[key] === "number" && typeof v === "string" && Number.isFinite(Number(v))) return;
      fields[key] = v;
      delete s[key];
    });
  }
  if (Object.keys(fields).length) aside.fields = fields;

  const known = { buildings:buildings.length, animals:animals.length, shop:shop.length,
    achievements:achievementNames.length, decorations:decorations.length };
  Object.entries(known).forEach(([key, count]) => {
    if (Array.isArray(was[key])) s[key] = [...(Array.isArray(s[key]) ? s[key] : []), ...was[key]];
    if (!Array.isArray(s[key])) return;
    const unknown = [...new Set(s[key])].filter(n => Number.isInteger(n) && n >= count);
    if (unknown.length) aside[key] = unknown;
    s[key] = s[key].filter(n => !unknown.includes(n));
  });

  const island = Math.max(...[s.unlockedWorld, was.unlockedWorld].filter(Number.isInteger));
  if (island > worlds.length - 1) aside.unlockedWorld = island;
  if (Number.isInteger(was.unlockedWorld)) s.unlockedWorld = island;   // cleanState() caps it

  if (isPlainObject(s.equipped) || isPlainObject(was.equipped)) {
    const worn = { ...(isPlainObject(s.equipped) ? s.equipped : {}) };
    Object.entries(isPlainObject(was.equipped) ? was.equipped : {}).forEach(([zone, id]) => {
      if (worn[zone] === null || worn[zone] === undefined) worn[zone] = id;
    });
    const unknown = Object.entries(worn).filter(([zone, id]) =>
      Number.isInteger(id) && id >= 0 && !(EQUIP_ZONES.includes(zone) && shop.some(i => i.id === id)));
    if (unknown.length) aside.equipped = Object.fromEntries(unknown);
    s.equipped = worn;                                                 // normalizeEquipped() drops the unknown
  }

  if (Object.keys(aside).length) s.setAside = aside;
  return s;
}

// A saved state from an old version or a hand-edited backup: every field of the
// wrong kind is dropped (the default takes its place), everything else is kept.
function cleanState(saved) {
  const raw  = isPlainObject(saved) ? { ...saved } : {};
  const base = defaultState();
  const newer = raw.saveVersion > SAVE_VERSION;
  const num  = v => {
    const n = typeof v === "string" && v.trim() ? Number(v) : v;
    return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const numbers = (obj, template) => {
    const out = { ...template };
    if (!isPlainObject(obj)) return out;
    Object.entries(obj).forEach(([k, v]) => {
      if (typeof template[k] === "string" || Array.isArray(template[k]) || typeof template[k] === "boolean") {
        if (typeof v === typeof template[k] && Array.isArray(v) === Array.isArray(template[k])) out[k] = v;
      } else if (num(v) !== undefined) out[k] = num(v);
      else if (newer && !(k in template) && Object.keys(template).length) out[k] = v;   // a newer version's detail
    });
    return out;
  };
  Object.entries(base).forEach(([key, def]) => {
    if (!(key in raw) || key === "equipped" || key === "activeTrip") return;
    const v = raw[key];
    if (typeof def === "number") { if (num(v) === undefined) delete raw[key]; else raw[key] = num(v); }
    else if (Array.isArray(def)) { if (!Array.isArray(v)) delete raw[key]; }
    else if (isPlainObject(def)) { if (!isPlainObject(v)) delete raw[key]; }
    else if (typeof v !== typeof def) delete raw[key];
  });
  const ids = (list, max) => [...new Set((list || []).map(Number))].filter(n => Number.isInteger(n) && n >= 0 && n < max);
  if (raw.buildings)    raw.buildings    = ids(raw.buildings, buildings.length);
  if (raw.animals)      raw.animals      = ids(raw.animals, animals.length);
  if (raw.shop)         raw.shop         = ids(raw.shop, shop.length);
  if (raw.achievements) raw.achievements = ids(raw.achievements, achievementNames.length);
  if (raw.decorations)  raw.decorations  = ids(raw.decorations, decorations.length);
  if (raw.unlockedWorld !== undefined) raw.unlockedWorld = Math.min(Math.floor(raw.unlockedWorld), worlds.length - 1);
  if (raw.level !== undefined) raw.level = Math.max(1, Math.floor(raw.level));
  if (raw.missions)    raw.missions    = numbers(raw.missions, {});
  if (raw.animalFeeds) raw.animalFeeds = numbers(raw.animalFeeds, {});
  if (raw.streak)      raw.streak      = numbers(raw.streak, base.streak);
  if (raw.daily)       raw.daily       = numbers(raw.daily, base.daily);
  raw.topics = Object.fromEntries(Object.keys({ ...base.topics, ...(isPlainObject(raw.topics) ? raw.topics : {}) })
    .map(t => [t, numbers(raw.topics?.[t], { correct:0, wrong:0, time:0, fast:0 })]));
  raw.activeTrip = null;
  const saved_ = saved?.activeTrip;
  if (isPlainObject(saved_)) {
    const [world, mission, solved, needed] = ["world","mission","solved","needed"].map(k => num(saved_[k]));
    if (worlds.some(w => w.id === world) && [mission, solved, needed].every(n => n !== undefined)) {
      raw.activeTrip = {
        ...saved_, world, mission, solved, needed,
        correct:  num(saved_.correct)  ?? 0,
        mistakes: num(saved_.mistakes) ?? 0,
        combo:    num(saved_.combo)    ?? 0,
        stormIntensity: Math.min(100, num(saved_.stormIntensity) ?? 100),
        earned: numbers(saved_.earned, { fish:0, coins:0, stars:0 }),
      };
    }
  }
  return raw;
}

function loadProfileState(profile) {
  const base = defaultState();
  const raw  = cleanState(setUnknownAside(migrateState(profile.state)));
  const merged = { ...base, ...raw };
  merged.topics   = { ...base.topics,   ...(raw.topics   || {}) };
  Object.keys(base.topics).forEach(t => merged.topics[t] = { ...base.topics[t], ...(raw.topics||{})[t] });
  merged.streak   = { ...base.streak,   ...(raw.streak   || {}) };
  merged.daily    = { ...base.daily,    ...(raw.daily    || {}) };
  merged.equipped = normalizeEquipped(raw.equipped);
  merged.missions = { ...base.missions, ...(raw.missions || {}) };
  if (!merged.dailySpecial) merged.dailySpecial = dailySpecialName();
  // P13: startedAt is a runtime checkpoint ("when did THIS session begin"),
  // not something meant to survive a save/reload. Without this reset, a
  // profile reopened a day later would compute its first elapsed-time as
  // the entire gap since it was last closed, and silently fold that whole
  // gap into Time Played — this, not just backgrounded tabs, is the main
  // reason that stat could read in the thousands of minutes.
  merged.startedAt = Date.now();
  return merged;
}

// ─── State ───────────────────────────────────────────────────────────────────
let state = defaultState();
let selectedWorld = 0;
let currentProblem = null;
let trip = { active:false, world:0, mission:0, solved:0, needed:3, correct:0, daily:false, mistakes:0, stormIntensity:100, combo:0 };
let audioReady = false;
let audioCtx = null;
let miniGameTimer = null;
let parentGateVerified = false; // re-armed each app load and on profile switch
let parentGateAnswer = null;
let _pageActive = true; // P13: tracks whether the tab/window is actually in front of the player

function $(id) { return document.getElementById(id); }
// Escapes user-typed text (currently: profile names) before it's interpolated
// into an innerHTML template, so a name containing "<" or "&" can't break the
// markup or inject elements. Developer-authored strings (animal/building/
// shop names etc.) come from constant arrays, not player input, so they
// don't need this.
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[ch]));
}

function defaultState() {
  const topics = {};
  ["add10","add20","sub20","add100","sub100","carryBorrow","multiply","divide","mixed","missing","patterns","logic","equations","word","adaptive","add3","brackets","orderOfOps","fractions",
   "twoStep","advEquations","reverseMul","fracCompare"]
    .forEach(t => topics[t] = { correct:0, wrong:0, time:0, fast:0 });
  return {
    saveVersion:SAVE_VERSION,
    fish:0, coins:0, stars:0, xp:0, level:1, unlockedWorld:0,
    solved:0, correct:0, wrong:0, timePlayed:0, startedAt:Date.now(),
    topics, buildings:[], animals:[], shop:[], achievements:[], decorations:[],
    muted:false, volume:1.0, streak:{ count:0, last:"", days:[], freezeTokens:1, longestStreak:0 }, daily:{ date:"", solved:0, claimed:false },
    hintsUsed:0, perfectTrips:0, missions:{}, equipped:{ head:null, face:null, neck:null, back:null, pet:null },
    miniGamesPlayed:0, rareTreasures:0, visitors:[], specialCosmetics:[],
    dialogueHistory:{}, dailySpecial:"", doubleRewardsUntil:0, mysteryVisits:0, animalFeeds:{},
    onboarded: false, tourDone: false, gameVersion: GAME_VERSION, guardianCrowned:false,
    activeTrip: null
  };
}

function loadState() { return defaultState(); } // legacy shim — not used after profile init

let _saveTimer = null;
function save(immediate = false) {
  // P13: previously this always added wall-clock time since the last save,
  // so "Time Played" kept growing even with the tab backgrounded or the
  // window unfocused (e.g. a phone left on the lock screen with the PWA
  // still "open"). Now it only accumulates while the page is actually the
  // active, visible thing — see pauseTimeTracking()/resumeTimeTracking().
  if (_pageActive) {
    state.timePlayed += Math.floor((Date.now() - state.startedAt) / 1000);
    state.startedAt = Date.now();
  }
  const curr = getActiveProfile();
  if (curr) {
    curr.state = state;
    curr.lastPlayed = Date.now();
    curr.lang = currentLang;
  }
  if (immediate) {
    if (_saveTimer) { clearTimeout(_saveTimer); _saveTimer = null; }
    saveProfiles(profiles);
    return;
  }
  if (_saveTimer) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    saveProfiles(profiles);
    _saveTimer = null;
  }, 600);
}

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
    { visual:"🧠", title:"Сравнение и среднее число", body:"Чтобы найти самое большое число, сравни все числа и выбери наибольшее. Чтобы найти середину (медиану), расставь все числа по порядку от меньшего к большему — число посередине и есть медиана.", example:"8, 20, 12  →  по порядку: 8, 12, 20  →  середина = 12" },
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
  multiply:   { title:"Groups of", text:"Multiplication = equal groups. Draw the groups if it helps!", example:"3 × 5 = three groups of five = 5+5+5 = 15" },
  divide:     { title:"Use times tables", text:"Think: which multiplication gives you that number?", example:"24 ÷ 6 = ?  →  6 × ? = 24  →  4" },
  reverseMul: { title:"Divide to find it", text:"To find the missing factor, divide the product by the number you know.", example:"? × 7 = 42  →  42 ÷ 7 = 6" },
  missing:    { title:"Subtract to find it", text:"The missing number = big number minus the number you know.", example:"9 + ☐ = 16  →  16 - 9 = 7" },
  patterns:   { title:"Find the rule", text:"Look at how each number changes. Is it +something? ×something?", example:"3, 6, 12, 24…  each is ×2  →  next is 48" },
  logic:      { title:"Compare step by step", text:"Compare just two things at a time. Then compare the winner with the next.", example:"A > B,  B > C  →  A is the biggest" },
  equations:  { title:"Do the opposite", text:"Addition and subtraction are opposites. So are × and ÷. Use the opposite to isolate x.", example:"x + 9 = 14  →  x = 14 - 9  →  x = 5" },
  advEquations:{ title:"Isolate x", text:"Whatever is done to x, undo it on both sides of the equals sign.", example:"3 × x = 21  →  x = 21 ÷ 3  →  x = 7" },
  fractions:  { title:"Denominator = pieces", text:"The bottom number tells you how many equal pieces the whole is cut into.", example:"¼ of 20  →  20 ÷ 4  →  5 pieces" },
  fracCompare:{ title:"Same-size slices", text:"Bigger denominator = smaller slices. Think of a pizza cut into 2 vs 8 pieces.", example:"½ > ¼  because halves are bigger slices than quarters" },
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
  multiply:   { title:"Группы по", text:"Умножение — это равные группы. Нарисуй группы, если это поможет!", example:"3 × 5 = три группы по пять = 5+5+5 = 15" },
  divide:     { title:"Вспомни таблицу умножения", text:"Подумай: какое умножение даёт это число?", example:"24 ÷ 6 = ?  →  6 × ? = 24  →  4" },
  reverseMul: { title:"Дели, чтобы найти", text:"Чтобы найти неизвестный множитель, раздели произведение на известное число.", example:"? × 7 = 42  →  42 ÷ 7 = 6" },
  missing:    { title:"Вычитай, чтобы найти", text:"Пропущенное число = большое число минус известное число.", example:"9 + ☐ = 16  →  16 - 9 = 7" },
  patterns:   { title:"Найди правило", text:"Посмотри, как меняется каждое число. Это +что-то? ×что-то?", example:"3, 6, 12, 24…  каждое ×2  →  дальше 48" },
  logic:      { title:"Сравнивай по шагам", text:"Сравнивай только два числа за раз. Потом сравни победителя со следующим.", example:"A > B,  B > C  →  A самое большое" },
  equations:  { title:"Делай наоборот", text:"Сложение и вычитание — противоположности. Умножение и деление тоже. Используй обратное действие, чтобы найти x.", example:"x + 9 = 14  →  x = 14 - 9  →  x = 5" },
  advEquations:{ title:"Найди x", text:"Что бы ни делали с x, отмени это действие с обеих сторон от знака равенства.", example:"3 × x = 21  →  x = 21 ÷ 3  →  x = 7" },
  fractions:  { title:"Знаменатель = частей", text:"Нижнее число показывает, на сколько равных частей разделено целое.", example:"¼ от 20  →  20 ÷ 4  →  5 частей" },
  fracCompare:{ title:"Одинаковые по размеру дольки", text:"Чем больше знаменатель — тем меньше дольки. Представь пиццу, разрезанную на 2 и на 8 кусков.", example:"½ > ¼  потому что половинки крупнее четвертинок" },
  twoStep:    { title:"Шаг за шагом", text:"Не спеши! Реши ПЕРВУЮ часть, запиши ответ, потом реши ВТОРУЮ часть.", example:"Было: 15 рыбок.  Шаг 1: отдал 4 → 11.  Шаг 2: поймал ещё 7 → 18" },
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
  Pip:           ["Спасибо, {name}! Я думал, что этот лёд никогда не растает!", "Ты пришёл сюда ради меня? Ты потрясающий, {name}!", "Мои ласты замёрзли, но сердце греется — благодаря тебе!"],
  Nori:          ["Рыбки в безопасности благодаря тебе, {name}!", "{name}! Ты решил все задачи — я знал, что ты справишься!", "Я так долго ждал. Спасибо тебе, смелый путешественник!"],
  Bluebell:      ["БУУУХ! (Это по-китовьи значит СПАСИБО, {name}!)", "Весь океан услышал твои умные ответы!", "Ты лучший математик Арктики, {name}!"],
  Pebble:        ["Парад пингвинов снова может шагать!", "{name}, твой мозг больше этого айсберга!", "Я считал каждый твой ответ — ты был великолепен!"],
  Octo:          ["Твои вычисления… *поправляет очки* …безупречны.", "Я проверил 847 путешественников. Ты, {name}, особенный.", "Восхитительно! Юный математик с настоящим талантом!"],
  Miska:         ["Ты прошёл испытание Полярной академии, {name}!", "Я никогда не видел такой решительности. Ты заслужил это!", "У Арктики новый чемпион. Добро пожаловать в академию!"],
  Nova:          ["{name}! Я три раза обежал остров от радости!", "Мой бивень показывает на самого умного в Арктике — на тебя!", "Ты нашёл меня! Я прятался, но, честно говоря… я так рад."],
  Tumble:        ["ШЛЁП! Это я прыгаю от радости, {name}!", "Я плыл сюда на льдине, ожидая героя вроде тебя!", "Морские выдры будут вечно петь песни о {name}!"],
  Wally:         ["У меня даже усы дрожат от радости, {name}!", "Я держался бивнями за льдину и ждал. Ты пришёл, {name}!", "Большое спасибо от большого моржа, {name}!"],
  Frost:         ["Лисий нюх чувствует умный ум — а твой самый умный!", "Ты нашёл меня, {name}! Белого песца на белом снегу!", "Мой хвост так и машет тебе, {name}!"],
};

// ── Sausage blink timer ───────────────────────────────────────
function startBlinkTimer() {
  const blink = () => {
    const sealEl = document.querySelector(".seal-svg-wrap");
    if (sealEl) {
      sealEl.classList.add("seal-blinking");
      setTimeout(() => sealEl.classList.remove("seal-blinking"), 200);
    }
    // blink every 3–7 seconds
    setTimeout(blink, 3000 + Math.random() * 4000);
  };
  setTimeout(blink, 2000 + Math.random() * 3000);
}

// ── Seal reaction poses ───────────────────────────────────────
function sealPose(pose) {
  const el = document.querySelector(".seal-svg-wrap");
  if (!el) return;
  el.classList.remove("seal-idle","seal-happy","seal-victory");
  void el.offsetWidth; // reflow to restart animation
  if (pose === "happy")   { el.classList.add("seal-happy");   setTimeout(()=>{ el.classList.remove("seal-happy");   el.classList.add("seal-idle"); }, 1500); }
  if (pose === "victory") { el.classList.add("seal-victory"); setTimeout(()=>{ el.classList.remove("seal-victory"); el.classList.add("seal-idle"); }, 2800); }
  if (pose === "idle")    el.classList.add("seal-idle");
}


function init() {
  // Before any seal is drawn — picks the art and the rig applySealLook() uses.
  setSealArt(window.USE_SEAL_V2 ? "v2" : "v1");
  // Seed the language from the remembered app-level choice so the profile
  // screen greets the user in their language before any profile is picked.
  currentLang = getAppLang();
  initProfiles();
  // Title screen first (every launch — see showTitleScreen); everything that
  // used to run here now runs when the child presses Play.
  showTitleScreen(bootIntoProfileOrGame);
}

// The original body of init(), split out so the title screen can defer it.
function bootIntoProfileOrGame() {
  // If no active profile → show profile screen
  if (!activeProfileId || !getActiveProfile()) {
    showProfileScreen();
    return;
  }
  // Load the active profile's state
  const prof = getActiveProfile();
  state = loadProfileState(prof);
  currentLang = prof.lang || "en";
  selectedWorld = Math.min(state.unlockedWorld, worlds.length - 1);
  launchGame();
}

// ═══════════════════════════════════════════════════════════════
// TITLE SCREEN
// ═══════════════════════════════════════════════════════════════
// Shown on EVERY launch, not just the first: pressing Play is the launch
// ritual the screen exists for, and skipping it after run 1 would take that
// away. It is also the app's first guaranteed user gesture, which is what
// mobile AudioContext needs to unlock — so the tap doubles as audio priming
// and the first sound of the session isn't swallowed.
function showTitleScreen(onPlay) {
  const ts = $("titleScreen");
  // No title screen in the DOM (older cached index.html) → don't strand the
  // player on a blank page, just boot straight through.
  if (!ts) { onPlay(); return; }
  ts.hidden = false;
  applyLangToDOM();
  const btn = $("titlePlayBtn");
  if (btn) {
    btn.addEventListener("click", () => {
      playSound("tap");
      ts.hidden = true;
      onPlay();
    }, { once: true });   // one-shot: the screen is gone after the first tap
    btn.focus();
  }
}

let _backgroundStarted = false; // surprise + blink loops, one each per run

function launchGame() {
  // Whatever the previous player left on screen is not this player's.
  leaveMissionScreen();
  _missionNews = [];
  stopMiniGame();
  $("miniGame").hidden = true;
  const app = $("app");
  if (app) app.hidden = false;
  const ps = $("profileScreen");
  if (ps) ps.style.display = "none";
  // Disable snow animation on low-end devices or if user prefers reduced motion
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lowEnd = navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 2;
  if (prefersReduced || lowEnd) {
    const snowEl = document.querySelector(".snow");
    if (snowEl) snowEl.remove();
  }
  renderMap();
  renderAll();
  attachEvents();
  startTimer();
  attachTimeTracking();
  checkAchievements();
  if (!_backgroundStarted) randomSurprise();
  if (window.FishBay?.onLaunch()) {
    // ?proto=bay — the Fish Bay prototype (js/fishbay.js) opened its mission.
  } else if (state.activeTrip) {
    // App process was killed (or the tab closed) mid-mission — resume it
    // instead of dropping the player back at the map (P16, see startMission()
    // / answer() / completeMission() for where this snapshot is maintained).
    startMission(state.activeTrip.daily, state.activeTrip);
  } else if (!state.onboarded) {
    showOnboarding();
  } else if (state.solved > 0) {
    showWelcomeBack();
  }
  applyLangToDOM();
  const langBtn = $("langBtn");
  if (langBtn) langBtn.textContent = langLabel(currentLang);
  updateProfileTopbar();
  // S5: start idle animations
  sealPose("idle");
  if (!_backgroundStarted) startBlinkTimer();
  _backgroundStarted = true;
  syncPlayMode();
}

// S5: briefingNext handler (avoids naming conflict with DOM element id)
function briefingNext_handle() { briefingNext(); }

// ═══════════════════════════════════════════════════════════════
// PROFILE SCREEN
// ═══════════════════════════════════════════════════════════════
function showProfileScreen() {
  cancelMissionStep();
  // A game left running would keep paying out while the players are swapped.
  stopMiniGame();
  $("miniGame").hidden = true;
  const hero = document.querySelector(".hero");
  if (hero && $("challenge").hidden) hero.hidden = false;
  const app = $("app");
  const ps  = $("profileScreen");
  if (app) app.hidden = true;
  if (ps)  ps.style.display = "";
  // Bind add button once
  const addBtn = $("profileAddBtn");
  if (addBtn && !addBtn.dataset.bound) {
    addBtn.dataset.bound = "1";
    addBtn.addEventListener("click", () => openProfileEdit(null));
  }
  // Bind the language picker once; selecting re-renders this screen in that
  // language and remembers the choice for boot + the next new profile.
  const langSel = $("profileLangSelect");
  if (langSel && !langSel.dataset.bound) {
    langSel.dataset.bound = "1";
    langSel.querySelectorAll(".profile-lang-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        currentLang = btn.dataset.lang;
        setAppLang(currentLang);
        const prof = getActiveProfile();
        if (prof) { prof.lang = currentLang; saveProfiles(profiles); }
        applyProfileScreenLang();
      });
    });
  }
  applyProfileScreenLang();
}

// Refresh every translatable bit of the profile screen for the current lang.
function applyProfileScreenLang() {
  applyLangToDOM();           // static [data-i18n] labels + button
  const langSel = $("profileLangSelect");
  if (langSel) langSel.querySelectorAll(".profile-lang-btn").forEach(b =>
    b.classList.toggle("active", b.dataset.lang === currentLang));
  renderProfileList();        // cards use t()
}

function renderProfileList() {
  const list = $("profileList");
  if (!list) return;
  if (profiles.length === 0) {
    list.innerHTML = `<div class="profile-empty">${t("noPlayers")}<br>${t("tapToCreate")}</div>`;
    return;
  }
  list.innerHTML = profiles.map(p => {
    const last = p.lastPlayed ? formatLastPlayed(p.lastPlayed) : t("lastNever");
    const safeName = escapeHtml(p.name);
    return `<div class="profile-card" data-pid="${p.id}">
      <button class="profile-play-btn" data-pid="${p.id}" aria-label="${t("playAs")} ${safeName}">
        <span class="profile-card-emoji">${p.emoji}</span>
        <div class="profile-card-info">
          <strong class="profile-card-name">${safeName}</strong>
          <span class="profile-card-sub">${t("profLevel")} ${p.state?.level||1} · ${p.state?.animals?.length||0}/${animals.length} ${t("profFriends")} · ${last}</span>
        </div>
      </button>
      <button class="profile-edit-btn" data-pid="${p.id}" aria-label="${t("editLabel")} ${safeName}">✏️</button>
    </div>`;
  }).join("");

  list.querySelectorAll(".profile-play-btn").forEach(btn => {
    btn.addEventListener("click", () => selectProfile(btn.dataset.pid));
  });
  list.querySelectorAll(".profile-edit-btn").forEach(btn => {
    btn.addEventListener("click", e => { e.stopPropagation(); openProfileEdit(btn.dataset.pid); });
  });
}

function formatLastPlayed(ts) {
  if (!ts) return t("lastNever");
  const diff = Date.now() - ts;
  const days = Math.floor(diff / 86400000);
  if (days === 0) return t("lastToday");
  if (days === 1) return t("lastYesterday");
  if (days < 7)  return t("lastDaysAgo").replace("{n}", days);
  return new Date(ts).toLocaleDateString();
}

function selectProfile(id) {
  activeProfileId = id;
  setActiveProfileId(id);
  const prof = getActiveProfile();
  if (!prof) return;
  state = loadProfileState(prof);
  currentLang = prof.lang || "en";
  selectedWorld = Math.min(state.unlockedWorld, worlds.length - 1);
  launchGame();
}

// ─── Profile Edit Modal ───────────────────────────────────────────────────────
function openProfileEdit(id) {
  const modal   = $("profileEditModal");
  const title   = $("profileEditTitle");
  const nameInp = $("profileNameInput");
  const emojiRow= $("profileEmojiRow");
  const actions = $("profileModalActions");
  if (!modal) return;

  const existing = id ? profiles.find(p => p.id === id) : null;
  let chosenEmoji = existing?.emoji || "🦭";

  title.textContent     = existing ? t("editPlayerTitle") : t("newPlayerTitle");
  nameInp.value         = existing?.name || "";
  nameInp.placeholder   = t("namePh");

  // Emoji picker
  emojiRow.innerHTML = PROFILE_EMOJIS.map(e =>
    `<button class="emoji-pick-btn ${e===chosenEmoji?"selected":""}" data-emoji="${e}" aria-label="${e}">${e}</button>`
  ).join("");
  emojiRow.querySelectorAll(".emoji-pick-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      chosenEmoji = btn.dataset.emoji;
      emojiRow.querySelectorAll(".emoji-pick-btn").forEach(b => b.classList.toggle("selected", b===btn));
    });
  });

  // QA M-02: an empty Name silently became the literal "Player", so a
  // multi-child household could end up with several identical "Player"
  // entries and no way to tell them apart. The field implies validation, so
  // give it some — inline, next to the input, rather than an alert() a
  // pre-reader can't dismiss meaningfully.
  const nameErr = $("profileNameError");
  const clearNameError = () => { if (nameErr) nameErr.hidden = true; nameInp.classList.remove("input-invalid"); };
  const showNameError = () => {
    if (nameErr) { nameErr.textContent = t("nameRequired"); nameErr.hidden = false; }
    nameInp.classList.add("input-invalid");
    nameInp.focus();
  };
  clearNameError();
  nameInp.oninput = clearNameError;

  // Action buttons
  if (existing) {
    actions.innerHTML = `
      <button class="primary profile-save-btn" id="pmSave">${t("savePlayer")}</button>
      <button class="secondary profile-dupe-btn" id="pmDupe">${t("dupePlayer")}</button>
      <button class="secondary danger profile-delete-btn" id="pmDelete">${t("deletePlayer")}</button>`;
    actions.querySelector("#pmSave").addEventListener("click", () => {
      const name = nameInp.value.trim();
      if (!name) { showNameError(); return; }
      existing.name  = name;
      existing.emoji = chosenEmoji;
      saveProfiles(profiles);
      closeProfileEdit();
      renderProfileList();
    });
    actions.querySelector("#pmDupe").addEventListener("click", () => {
      if (profiles.length >= MAX_PROFILES) { alert(t("maxPlayers")); return; }
      const dupe = JSON.parse(JSON.stringify(existing));
      dupe.id   = Date.now().toString(36) + Math.random().toString(36).slice(2,6);
      dupe.name = existing.name + " 2";
      dupe.createdAt = Date.now();
      profiles.push(dupe);
      saveProfiles(profiles);
      closeProfileEdit();
      renderProfileList();
    });
    actions.querySelector("#pmDelete").addEventListener("click", () => {
      if (!confirm(t("deletePlayerConfirm").replace("{name}", existing.name))) return;
      profiles = profiles.filter(p => p.id !== existing.id);
      if (activeProfileId === existing.id) { activeProfileId = null; setActiveProfileId(""); }
      saveProfiles(profiles);
      closeProfileEdit();
      renderProfileList();
    });
  } else {
    // New profile
    actions.innerHTML = `<button class="primary profile-save-btn" id="pmCreate">${t("createPlayer")}</button>`;
    actions.querySelector("#pmCreate").addEventListener("click", () => {
      if (profiles.length >= MAX_PROFILES) { alert(t("maxPlayers")); return; }
      const name = nameInp.value.trim();
      if (!name) { showNameError(); return; }
      const p = createProfile(name, chosenEmoji);
      profiles.push(p);
      saveProfiles(profiles);
      closeProfileEdit();
      renderProfileList();
    });
  }

  const cancelBtn = $("profileModalCancel");
  if (cancelBtn) { cancelBtn.onclick = closeProfileEdit; }

  modal.hidden = false;
  setTimeout(() => nameInp.focus(), 80);
}

function closeProfileEdit() {
  const modal = $("profileEditModal");
  if (modal) modal.hidden = true;
}

// ─── Profile topbar ───────────────────────────────────────────────────────────
function updateProfileTopbar() {
  const prof = getActiveProfile();
  const emojiEl = $("profileTopbarEmoji");
  const nameEl  = $("profileTopbarName");
  if (emojiEl) emojiEl.textContent = prof?.emoji || "🦭";
  if (nameEl)  nameEl.textContent  = prof?.name  || "Player";
}


// ── About / Privacy / Credits modal ──────────────────────────────────────────
function showAboutModal() {
  const modal = $("aboutModal");
  if (!modal) return;
  const vEl = $("aboutVersion");
  if (vEl) vEl.textContent = GAME_VERSION;
  switchAboutTab("about");
  const volSlider = $("volumeSlider");
  if (volSlider) {
    volSlider.value = Math.round((state.volume ?? 1.0) * 100);
    if (!volSlider.dataset.bound) {
      volSlider.dataset.bound = "1";
      volSlider.addEventListener("input", () => {
        state.volume = Number(volSlider.value) / 100;
        save();
      });
    }
  }
  modal.hidden = false;
}

function switchAboutTab(tab) {
  ["about","privacy","credits"].forEach(t => {
    const panel = $("aboutTab" + t.charAt(0).toUpperCase() + t.slice(1));
    if (panel) panel.hidden = (t !== tab);
    const btn = document.querySelector(`.about-tab-btn[data-tab="${t}"]`);
    if (btn) btn.classList.toggle("active", t === tab);
  });
}

function showWelcomeBack() {
  const overlay = $("welcomeBackOverlay");
  if (!overlay) return;
  const world  = worlds[Math.min(state.unlockedWorld, worlds.length-1)];
  const wName  = t(`world${world.id}`) || world.name;
  const toNext = 100 - (state.xp % 100);
  const streak = state.streak.count;
  const friendCount = state.animals.length;
  const ru = currentLang === "ru";
  const streakMsg  = streak >= 3 ? (ru ? `🔥 Серия ${streak} дней — продолжай!` : `🔥 ${streak}-day streak — keep it up!`) :
                     streak === 1 ? (ru ? `Ты вернулся! Серия начата.` : `You came back! Streak started.`) :
                                     (ru ? `Возвращайся завтра, чтобы начать серию!` : `Come back tomorrow to start a streak!`);
  overlay.innerHTML = `
    <div class="welcome-back-box">
      <div class="wb-seal">${animalSvgLarge(1,charName("Pip"))}</div>
      <h2 class="wb-title">${ru ? "С возвращением!" : "Welcome back!"}</h2>
      <div class="wb-stats">
        <div class="wb-stat"><span class="wb-num">${wName}</span><span class="wb-lbl">${ru ? "текущий остров" : "current island"}</span></div>
        <div class="wb-stat"><span class="wb-num">${state.level}</span><span class="wb-lbl">${ru ? "уровень" : "level"}</span></div>
        <div class="wb-stat"><span class="wb-num">${friendCount}/${animals.length}</span><span class="wb-lbl">${ru ? "друзей спасено" : "friends rescued"}</span></div>
      </div>
      <p class="wb-streak">${streakMsg}</p>
      <p class="wb-xp">${ru ? `${toNext} правильных ответов до уровня ${state.level+1}!` : `${toNext} correct answers to level ${state.level+1}!`}</p>
      <button class="primary wb-btn" id="wbCloseBtn">${ru ? "Поехали! 🚀" : "Let's go! 🚀"}</button>
    </div>`;
  overlay.hidden = false;
  const btn = overlay.querySelector("#wbCloseBtn");
  if (btn) btn.addEventListener("click", () => { overlay.hidden = true; });
}

// ─── Events ──────────────────────────────────────────────────────────────────
// Once per page load: launchGame() runs again after every player switch, and a
// second set of listeners made each tap act twice (the mute button undid itself).
let _eventsAttached = false;
function attachEvents() {
  if (_eventsAttached) return;
  _eventsAttached = true;
  $("startChallengeBtn").addEventListener("click", () => {
    const next = nextIslandOffer();
    if (next === null) startMission(false); else chooseIsland(next);
  });
  $("dailyBtn").addEventListener("click",          () => startMission(true));
  $("miniGameBtn").addEventListener("click",       startMiniGame);
  $("closeMiniBtn").addEventListener("click",      closeMiniGame);
  $("skipMiniBtn").addEventListener("click",       skipMiniGame);
  $("hintBtn").addEventListener("click",           showHint);
  $("rewardClose").addEventListener("click",       () => $("rewardModal").hidden = true);
  $("exportBtn").addEventListener("click",         exportProgress);
  $("importBtn").addEventListener("click",         importProgress);
  $("resetStatsBtn").addEventListener("click",     resetStatistics);
  $("newAdventureBtn").addEventListener("click",   newAdventure);
  $("resetAllBtn").addEventListener("click",       resetEverything);
  $("muteBtn").addEventListener("click",           () => { state.muted = !state.muted; save(); renderHeader(); });
  $("menuBtn").addEventListener("click",           () => $("tabs").classList.toggle("open"));
  // P14: Lucky Catch bonus game
  const luckyCatchEntryBtn = $("luckyCatchEntryBtn");
  const luckyCatchClose    = $("luckyCatchClose");
  if (luckyCatchEntryBtn) luckyCatchEntryBtn.addEventListener("click", openLuckyCatchEntry);
  if (luckyCatchClose)    luckyCatchClose.addEventListener("click", closeLuckyCatch);
  // Sea School reference (times table + rules)
  const schoolEntryBtn = $("schoolEntryBtn");
  const schoolClose    = $("schoolClose");
  if (schoolEntryBtn) schoolEntryBtn.addEventListener("click", openSchool);
  if (schoolClose)    schoolClose.addEventListener("click", closeSchool);
  const schoolTabs = $("schoolTabs");
  if (schoolTabs) schoolTabs.addEventListener("click", e => {
    const b = e.target.closest(".school-tab");
    if (b) switchSchoolTab(b.dataset.schoolTab);
  });
  document.querySelectorAll(".school-mode-btn").forEach(b =>
    b.addEventListener("click", () => switchSchoolTrainMode(b.dataset.trainMode)));
  // Delegated: renderSchoolHow() rewrites these buttons on every op change.
  const schoolHowOpsEl = $("schoolHowOps");
  if (schoolHowOpsEl) schoolHowOpsEl.addEventListener("click", e => {
    const b = e.target.closest(".school-how-op");
    if (b) switchSchoolHowOp(b.dataset.howOp);
  });
  const schoolQuizAnswersEl = $("schoolQuizAnswers");
  if (schoolQuizAnswersEl) schoolQuizAnswersEl.addEventListener("click", e => {
    const b = e.target.closest(".answer");
    if (b) handleSchoolQuizAnswer(b);
  });
  const schoolFillGridEl = $("schoolFillGrid");
  if (schoolFillGridEl) schoolFillGridEl.addEventListener("click", e => {
    const cell = e.target.closest(".school-cell.blank:not(.filled)");
    if (cell) handleSchoolFillCellTap(cell);
  });
  const schoolFillChoicesEl = $("schoolFillChoices");
  if (schoolFillChoicesEl) schoolFillChoicesEl.addEventListener("click", e => {
    const b = e.target.closest(".answer");
    if (b) handleSchoolFillAnswer(b);
  });
  const schoolFillNewBtn = $("schoolFillNew");
  if (schoolFillNewBtn) schoolFillNewBtn.addEventListener("click", renderSchoolFill);
  const schoolOverlay = $("schoolModal");
  if (schoolOverlay) schoolOverlay.addEventListener("click", e => {
    if (e.target === schoolOverlay) closeSchool();
  });
  // First-run coach-mark tour
  const tourNextBtn = $("tourNext");
  const tourSkipBtn = $("tourSkip");
  if (tourNextBtn) tourNextBtn.addEventListener("click", nextTour);
  if (tourSkipBtn) tourSkipBtn.addEventListener("click", endTour);
  window.addEventListener("resize", () => {
    const ov = $("tourOverlay");
    if (ov && !ov.hidden) showTourStep();
  });
  document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  document.addEventListener("pointerdown", initAudio, { once:true });
  // S5: Island briefing buttons
  const briefingNext = $("briefingNext");
  const briefingSkip = $("briefingSkip");
  if (briefingNext) briefingNext.addEventListener("click", briefingNext_handle);
  if (briefingSkip) briefingSkip.addEventListener("click", closeBriefing);

  // S5: Smart hint close
  const smartClose = $("smartHintClose");
  if (smartClose) smartClose.addEventListener("click", closeSmartHint);
  const profileTopbarBtn = $("profileTopbarBtn");
  if (profileTopbarBtn) {
    profileTopbarBtn.addEventListener("click", () => {
      save(true);
      showProfileScreen();
    });
  }
  // S3: language 3-way cycle: en → ru → learn → en
  const langBtn = $("langBtn");
  if (langBtn) {
    langBtn.textContent = langLabel(currentLang);
    langBtn.addEventListener("click", () => {
      const next = currentLang === "en" ? "ru" : currentLang === "ru" ? "learn" : "en";
      setLang(next);
    });
  }
  // P11: parental gate (math-problem check before entering Parent dashboard)
  const gateSubmit = $("parentGateSubmit");
  const gateCancel = $("parentGateCancel");
  const gateInput  = $("parentGateInput");
  if (gateSubmit) gateSubmit.addEventListener("click", submitParentGate);
  if (gateCancel) gateCancel.addEventListener("click", closeParentGate);
  if (gateInput)  gateInput.addEventListener("keydown", e => { if (e.key === "Enter") submitParentGate(); });
  // Exit-mission confirmation (custom modal, replaces native confirm())
  const exitConfirmBtn = $("exitMissionConfirmBtn");
  const exitCancelBtn  = $("exitMissionCancelBtn");
  if (exitConfirmBtn) exitConfirmBtn.addEventListener("click", confirmExitMission);
  if (exitCancelBtn)  exitCancelBtn.addEventListener("click", closeExitMissionModal);
  // P10: keyboard navigation for answer buttons (delegated)
  $("answers").addEventListener("keydown", e => {
    const btns = [...$("answers").querySelectorAll(".answer:not([disabled])")];
    const idx  = btns.indexOf(document.activeElement);
    if (e.key === "ArrowRight" || e.key === "ArrowDown")  { e.preventDefault(); btns[(idx+1) % btns.length]?.focus(); }
    if (e.key === "ArrowLeft"  || e.key === "ArrowUp")    { e.preventDefault(); btns[(idx-1+btns.length) % btns.length]?.focus(); }
  });

  setupHardwareBackButton();
  setupBrowserBackButton();
}

// ─── Android hardware back button (Capacitor) ─────────────────────────────
// No-op outside the native Android wrapper. Registering this listener hands
// Capacitor's default back-button behavior (exit the app from any screen)
// over to us entirely, so every branch below has to explicitly decide what
// "back" means instead of the OS just closing the app out from under a mid
// -mission child. Each closer here is the exact function the matching
// on-screen close/cancel button already calls, so back-button and tap
// behavior can't drift apart.
let _lastBackPressAt = 0;

// One shared answer to "what should Back do right now?", used by BOTH the
// Android hardware button and the browser's history back. Returns "consumed"
// when it handled the press, or "home" when there is genuinely nothing left
// to back out of.
function handleBackRequest() {
  const modalCloses = [
    ["exitMissionModal",   closeExitMissionModal],
    ["parentGateModal",    closeParentGate],
    ["profileEditModal",   closeProfileEdit],
    ["briefingModal",      closeBriefing],
    ["onboardingModal",    closeOnboarding],
    ["tourOverlay",        endTour],
    ["luckyCatchModal",    closeLuckyCatch],
    ["schoolModal",        closeSchool],
    ["smartHintPanel",     closeSmartHint],
    ["aboutModal",         () => { $("aboutModal").hidden = true; }],
    ["rewardModal",        () => { $("rewardModal").hidden = true; }],
    ["welcomeBackOverlay", () => { $("welcomeBackOverlay").hidden = true; }],
  ];
  for (const [id, close] of modalCloses) {
    const el = $(id);
    if (el && !el.hidden) { close(); return "consumed"; }
  }

  // Mobile nav drawer (hamburger menu) open.
  const tabsEl = $("tabs");
  if (tabsEl && tabsEl.classList.contains("open")) { tabsEl.classList.remove("open"); return "consumed"; }

  // Bonus mini-game panel open.
  const miniGameEl = $("miniGame");
  if (miniGameEl && !miniGameEl.hidden) { closeMiniGame(); return "consumed"; }

  // Mission in progress — same confirm dialog as the on-screen back-to-map button.
  if (trip && trip.active) { exitMission(); return "consumed"; }

  // Any tab other than the main Adventure map — return to it first.
  const activeView = document.querySelector(".view.active");
  const appEl = $("app");
  if (appEl && !appEl.hidden && activeView && activeView.id !== "adventure") {
    switchView("adventure");
    return "consumed";
  }

  // Title screen and the player picker have nothing above them, but they are
  // still inside the app — falling straight out of a stray tap there is the
  // thing this whole handler exists to prevent, so they get the same
  // press-again treatment as the map.
  return "home";
}

// Shared "are you sure" step for the two surfaces. True = really leave.
function backRequestsExit() {
  const now = Date.now();
  if (now - _lastBackPressAt < 2000) return true;
  _lastBackPressAt = now;
  toast(currentLang === "ru" ? "Нажмите «Назад» ещё раз для выхода" : "Press back again to exit");
  return false;
}

function setupHardwareBackButton() {
  const CapApp = window.Capacitor?.Plugins?.App;
  if (!window.Capacitor?.isNativePlatform?.() || !CapApp) return;
  CapApp.addListener("backButton", () => {
    if (handleBackRequest() === "consumed") return;
    if (backRequestsExit()) CapApp.exitApp();
  });
}

// Browser/PWA counterpart. Without this the game had NO history handling at
// all off-native: Android's Back was plain browser navigation, so one tap
// anywhere — mid-mission, inside the School, on the Town tab — left the game
// outright. A single sentinel history entry is kept in front of the app; a
// Back press pops it, we run the same chain the hardware button uses, and
// re-arm the sentinel so the player stays put. Only a second press on the
// home screen within 2s is allowed through to actually leave the page.
let _backSentinelArmed = false;
function armBackSentinel() {
  if (_backSentinelArmed) return;
  try { history.pushState({ sealGuard: true }, ""); _backSentinelArmed = true; } catch {}
}
function setupBrowserBackButton() {
  if (window.Capacitor?.isNativePlatform?.()) return;   // native path owns it
  armBackSentinel();
  window.addEventListener("popstate", () => {
    _backSentinelArmed = false;
    if (handleBackRequest() === "consumed") { armBackSentinel(); return; }
    if (backRequestsExit()) {
      // Sentinel already popped — one more step actually leaves the page.
      history.back();
      return;
    }
    armBackSentinel();
  });
}

const SECTION_RENDERERS = {
  adventure: () => { renderQuest(); applySealLook(); },
  seal:      () => { renderCloset(); applySealLook(); },
  town:      () => { renderTown(); },
  album:     () => { renderAlbum(); },
  rewards:   () => { renderShop(); renderAchievements(); },
  daily:     () => { renderDaily(); },
  parent:    () => { renderDashboard(); }
};

function switchView(id) {
  // P11: simple parental gate — a quick math problem only an adult/older
  // child could reliably solve, shown once per app session (or until the
  // active profile changes). Keeps curious kids from wandering into the
  // Parent dashboard/reset tools without needing a stored PIN to manage.
  if (id === "parent" && !parentGateVerified) { showParentGate(); return; }
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.view === id));
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === id));
  if (id === "town") speak("town");
  if (id === "adventure") startWorldMusic(selectedWorld);
  else stopWorldMusic();
  renderHeader();
  const renderer = SECTION_RENDERERS[id];
  if (renderer) renderer();
  syncPlayMode();
}

function showParentGate() {
  const a = 6 + Math.floor(Math.random()*4);  // 6-9
  const b = 7 + Math.floor(Math.random()*5);  // 7-11
  parentGateAnswer = a * b;
  const q = $("parentGateQuestion");
  if (q) q.textContent = currentLang === "ru"
    ? `Чтобы продолжить, решите: ${a} × ${b} = ?`
    : `To continue, solve: ${a} × ${b} = ?`;
  const input = $("parentGateInput");
  if (input) input.value = "";
  const err = $("parentGateError");
  if (err) err.hidden = true;
  const modal = $("parentGateModal");
  if (modal) modal.hidden = false;
  setTimeout(() => $("parentGateInput")?.focus(), 60);
}

function closeParentGate() {
  const modal = $("parentGateModal");
  if (modal) modal.hidden = true;
}

function submitParentGate() {
  const input = $("parentGateInput");
  const val = Number(input ? input.value : NaN);
  if (val === parentGateAnswer) {
    parentGateVerified = true;
    closeParentGate();
    switchView("parent");
  } else {
    const err = $("parentGateError");
    if (err) err.hidden = false;
    react("sad");
  }
}

// ─── Render ──────────────────────────────────────────────────────────────────
function renderAll() {
  renderHeader();
  renderQuest();
  renderTown();
  renderAlbum();
  renderShop();
  renderCloset();
  renderAchievements();
  renderDaily();
  renderDashboard();
  applySealLook();
}

function renderHeader() {
  $("fishCount").textContent  = state.fish;
  $("coinCount").textContent  = state.coins;
  $("starCount").textContent  = state.stars;
  $("levelNumber").textContent= state.level;
  $("xpMeter").style.width   = `${state.xp % 100}%`;
  $("muteBtn").title          = state.muted ? t("soundOff") : t("soundOn");
  $("muteBtn").style.opacity  = state.muted ? ".55" : "1";
  const badge = $("guardianBadge");
  if (badge) badge.hidden = !state.guardianCrowned;
}

function missionKey(worldId = selectedWorld) { return `w${worldId}`; }
function completedMissions(worldId = selectedWorld) { return Math.min(5, state.missions[missionKey(worldId)] || 0); }
function nextMission(worldId = selectedWorld) { return Math.min(4, completedMissions(worldId)); }

function renderMap() {
  $("worldMap").innerHTML = worlds.map(world => {
    const locked   = world.id > state.unlockedWorld;
    const done     = completedMissions(world.id);
    const nameKey  = `world${world.id}`;
    const wName    = t(nameKey) || world.name;
    // QA M-03: the badge used to be concatenated straight onto the island
    // name with no separator, so a wrapping label read "КоролевствоУр. 15" /
    // "KingdomLv 15". <small> is inline, so it needs a real space — and the
    // badge goes on its own line via .island-level so a long name can never
    // collide with it again.
    const levelBadge = locked
      ? ` <small class="island-level">${currentLang === "ru" ? "Ур." : "Lv"} ${recommendedLevels[world.id]}</small>`
      : "";
    return `<button class="island island-${world.id} ${locked?"locked":""} ${world.id===selectedWorld?"selected":""}" data-world="${world.id}" aria-label="${wName}, ${t("missionsDone").replace("{n}", done)}${locked?", "+t("islandLocked"):""}">
      ${islandSvg(world,locked)}<span>${world.id+1}. ${wName}${levelBadge}</span>
    </button>`;
  }).join("");
  document.querySelectorAll(".island").forEach(btn => btn.addEventListener("click", () => chooseIsland(Number(btn.dataset.world))));
  moveTravelSeal();
  drawIslandPath();
}

function chooseIsland(id) {
  const world = worlds[id];
  if (id > state.unlockedWorld) {
    // S5: soft lock — let curious/advanced kids explore ahead of the usual
    // order. Confirming must actually open the island (not just preview it),
    // or the lock icon never goes away and it feels broken on revisit.
    const rec  = recommendedLevels[id];
    const name = t(`world${id}`) || world.name;
    const msg  = t("aheadConfirm")
      .replace("{name}", name).replace("{rec}", rec).replace("{level}", state.level);
    if (!confirm(msg)) return;
    state.unlockedWorld = Math.max(state.unlockedWorld, id);
    save(true);
  }
  selectedWorld = id;
  startWorldMusic(id);
  react("swim");
  renderMap();
  renderQuest();
  speak("before");
  playIslandSound();
  // S5: show island briefing on first visit
  if (!state.missions[`brief_${id}`]) {
    showIslandBriefing(id);
  }
}

function moveTravelSeal() {
  const seal = $("travelSeal");
  const panel = document.querySelector(".map-panel");
  const islandBtn = document.querySelector(`[data-world="${selectedWorld}"]`);
  if (!seal || !panel) return;
  if (!islandBtn) { seal.style.left = "8%"; seal.style.top = "62%"; return; }
  // S9: was a hand-tuned percentage table from an older scattered island
  // layout — never updated when islands moved into a CSS grid, so the seal
  // drifted away from whichever island was actually selected. Now it reads
  // the island's real rendered position, so it can't go stale again.
  const panelRect  = panel.getBoundingClientRect();
  const islandRect = islandBtn.getBoundingClientRect();
  const left = ((islandRect.left + islandRect.width * 0.12 - panelRect.left) / panelRect.width) * 100;
  const top  = ((islandRect.top  + islandRect.height * 0.78 - panelRect.top) / panelRect.height) * 100;
  seal.style.left = `${left}%`;
  seal.style.top  = `${top}%`;
}

// S18: dashed trail connecting the islands in order, like the path on a
// game world-map. Reuses the exact same "read real rendered positions via
// getBoundingClientRect" approach moveTravelSeal() already relies on above,
// so it lines up correctly at any screen size instead of guessing fixed
// percentages. The SVG's own viewBox is set to the panel's actual current
// pixel size, so the stroke never gets stretched/distorted.
function drawIslandPath() {
  const svg   = $("islandPathSvg");
  const panel = document.querySelector(".map-panel");
  if (!svg || !panel) return;
  const panelRect = panel.getBoundingClientRect();
  if (!panelRect.width || !panelRect.height) return;
  svg.setAttribute("viewBox", `0 0 ${panelRect.width} ${panelRect.height}`);
  const points = worlds.map(w => {
    const btn = document.querySelector(`[data-world="${w.id}"]`);
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width * 0.5 - panelRect.left;
    const y = r.top  + r.height * 0.35 - panelRect.top;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).filter(Boolean);
  svg.innerHTML = points.length < 2 ? "" :
    `<polyline points="${points.join(" ")}" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="4" stroke-dasharray="9 9" stroke-linecap="round"/>`;
}

// S17: every decor shape has a dark outline + a fill that's deliberately
// NOT the same as the hill's own colour, so the icon doesn't blend
// invisibly into its own hill. Hoisted to module scope (was local to
// islandSvg()) so islandWatermarkSvg() can reuse the same per-island
// emblems as a cheap "this screen belongs to this island" accent
// elsewhere, without redrawing anything new.
const ISLAND_DECOR_STROKE = `stroke="#1d3a4a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const ISLAND_DECOR = [
  // 0 Snow Beach — sun + scallop shell
  `<circle cx="118" cy="40" r="13" fill="#ffd45a" ${ISLAND_DECOR_STROKE}/>
   <path d="M70 84Q70 56 90 50Q110 56 110 84Z" fill="#fff" ${ISLAND_DECOR_STROKE}/>
   <path d="M90 50V84M80 53V82M100 53V82" stroke="#ffb74d" stroke-width="2.5"/>`,
  // 1 Fish Bay — a little fish (warm orange, pops against the teal hill)
  `<ellipse cx="92" cy="55" rx="26" ry="15" fill="#ff9f4a" ${ISLAND_DECOR_STROKE}/>
   <path d="M66 55 42 40 48 55 42 70Z" fill="#ff9f4a" ${ISLAND_DECOR_STROKE}/>
   <circle cx="110" cy="50" r="3.5" fill="#1d3a4a"/>`,
  // 2 Whale Coast — a dark slate tail fluke, classic whale-against-sky look
  `<path d="M90 88C73 60 53 44 43 24c20 10 35 25 47 41 12-16 27-31 47-41-10 20-30 36-47 64Z" fill="#2c4a63" ${ISLAND_DECOR_STROKE}/>`,
  // 3 Penguin Islands — a standing penguin (already had good contrast)
  `<ellipse cx="90" cy="62" rx="20" ry="28" fill="#26364a" ${ISLAND_DECOR_STROKE}/>
   <ellipse cx="90" cy="66" rx="11" ry="20" fill="#fff"/>
   <path d="M82 38 90 29 98 38Z" fill="#ffb847" ${ISLAND_DECOR_STROKE}/>
   <circle cx="85" cy="42" r="2" fill="#fff"/><circle cx="95" cy="42" r="2" fill="#fff"/>`,
  // 4 Octopus Cave — coral octopus, clearly different from the teal hill
  `<ellipse cx="90" cy="48" rx="24" ry="20" fill="#ff8a73" ${ISLAND_DECOR_STROKE}/>
   <path d="M68 60q-10 10-4 20M79 64q-6 14 2 20M90 66q0 16 0 22M101 64q6 14-2 20M112 60q10 10 4 20"
         fill="none" stroke="#ff8a73" stroke-width="8" stroke-linecap="round"/>
   <circle cx="82" cy="44" r="3" fill="#1d3a4a"/><circle cx="98" cy="44" r="3" fill="#1d3a4a"/>`,
  // 5 Polar Academy — deep navy mortarboard cap, gold tassel
  `<path d="M90 38 130 52 90 66 50 52Z" fill="#274b73" ${ISLAND_DECOR_STROKE}/>
   <rect x="84" y="66" width="12" height="16" rx="2" fill="#fff" ${ISLAND_DECOR_STROKE}/>
   <circle cx="90" cy="38" r="3" fill="#ffd45a"/>
   <path d="M122 54v13q0 5-8 5t-8-5v-9" fill="none" stroke="#ffd45a" stroke-width="2.5"/>`,
  // 6 Northern Kingdom — gold crown (crowns read as crowns when gold, not purple)
  `<path d="M55 80 65 45 80 65 90 35 100 65 115 45 125 80Z" fill="#ffd45a" ${ISLAND_DECOR_STROKE}/>
   <rect x="55" y="78" width="70" height="10" rx="3" fill="#ffd45a" ${ISLAND_DECOR_STROKE}/>
   <circle cx="90" cy="35" r="4" fill="#ff5a7a"/>`,
  // 7 Arctic Champion — gold star (matches the game's own star icon colour)
  `<path d="M90 28 100 52 126 54 106 70 114 96 90 80 66 96 74 70 54 54 80 52Z" fill="#ffd45a" ${ISLAND_DECOR_STROKE}/>`
];

// P5 (lite): small ground-level details for the mission scene, tied to each
// island's theme — the corner watermark above already carries the island's
// "emblem", this is the cheap, low-opacity texture at snow/water level that
// was missing (footprints, bubbles, a wave line...). Same budget as the
// watermark: a handful of simple shapes, no new art assets.
const ISLAND_GROUND_ACCENT = [
  // 0 Snow Beach — a trail of paw prints + a tiny shell
  `<g fill="#d9a35c" opacity=".85">
     <ellipse cx="35" cy="52" rx="7" ry="9"/><circle cx="29" cy="42" r="3"/><circle cx="38" cy="40" r="3"/>
     <ellipse cx="62" cy="38" rx="7" ry="9"/><circle cx="56" cy="28" r="3"/><circle cx="65" cy="26" r="3"/>
     <ellipse cx="89" cy="24" rx="7" ry="9"/><circle cx="83" cy="14" r="3"/><circle cx="92" cy="12" r="3"/>
   </g>
   <path d="M250 56Q250 40 262 36Q274 40 274 56Z" fill="#fff" stroke="#ffb74d" stroke-width="2"/>
   <path d="M262 36V56M256 38V54M268 38V54" stroke="#ffb74d" stroke-width="1.5"/>`,
  // 1 Fish Bay — rising bubbles + a glinting fish
  `<circle cx="60" cy="50" r="5" fill="#fff" opacity=".55"/><circle cx="75" cy="32" r="3.5" fill="#fff" opacity=".5"/><circle cx="50" cy="22" r="2.5" fill="#fff" opacity=".45"/>
   <ellipse cx="240" cy="46" rx="14" ry="8" fill="#ff9f4a" opacity=".75"/><path d="M226 46 214 38 218 46 214 54Z" fill="#ff9f4a" opacity=".75"/>`,
  // 2 Whale Coast — a gentle waterline + a faint spout
  `<path d="M0 58Q20 46 40 58T80 58T120 58T160 58T200 58T240 58T280 58T320 58" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>
   <circle cx="250" cy="30" r="3" fill="#fff" opacity=".5"/><circle cx="256" cy="20" r="2" fill="#fff" opacity=".4"/>`,
  // 3 Penguin Islands — a trail of webbed footprints
  `<path d="M38 52l-5 9h10z" fill="#274263" opacity=".65"/><path d="M55 42l-5 9h10z" fill="#274263" opacity=".65"/>
   <path d="M72 32l-5 9h10z" fill="#274263" opacity=".65"/><path d="M89 22l-5 9h10z" fill="#274263" opacity=".65"/>`,
  // 4 Octopus Cave — bubbles + a small starfish
  `<circle cx="40" cy="40" r="4" fill="#fff" opacity=".5"/><circle cx="55" cy="24" r="3" fill="#fff" opacity=".45"/>
   <path d="M250 50 255 36 260 50 274 45 262 56 268 70 255 60 242 70 248 56 236 45Z" fill="#ff8a73" opacity=".7"/>`,
  // 5 Polar Academy — drifting snowflakes
  `<g stroke="#fff" stroke-width="2.5" opacity=".75"><path d="M250 28v22M239 39h22M242 32l14 14M256 32l-14 14"/></g>
   <g stroke="#fff" stroke-width="2" opacity=".55"><path d="M55 50v16M47 58h16M50 53l10 10M60 53l-10 10"/></g>`,
  // 6 Northern Kingdom — a string of royal bunting
  `<path d="M20 20h280" stroke="#fff" stroke-width="2" opacity=".45"/>
   <path d="M40 20l10 18 10-18Z" fill="#ff5a7a" opacity=".7"/>
   <path d="M80 20l10 18 10-18Z" fill="#ffd45a" opacity=".7"/>
   <path d="M240 20l10 18 10-18Z" fill="#b78cff" opacity=".7"/>
   <path d="M280 20l10 18 10-18Z" fill="#ffd45a" opacity=".7"/>`,
  // 7 Arctic Champion — aurora ribbon + sparkles
  `<path d="M0 50Q40 20 80 50T160 50T240 50T320 50" fill="none" stroke="#7af0c0" stroke-width="3" opacity=".4"/>
   <path d="M250 26l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffd45a" opacity=".8"/>
   <path d="M50 18l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#fff" opacity=".7"/>`
];
function islandGroundAccentSvg(worldId) {
  return `<svg viewBox="0 0 320 80" preserveAspectRatio="none" aria-hidden="true">${ISLAND_GROUND_ACCENT[worldId] || ""}</svg>`;
}

// ─── Custom per-island mission scenes ──────────────────────────────────────
// v2 design: the friend (Nori/Pip/Bluebell/Pebble) stays put for the whole
// mission at #islandFriendSpot — their stranded position, baked directly
// into each SVG (no JS positioning needed for them anymore). Sausage
// (#missionSealRig, a separate top-level element — see index.html) is what
// swims toward them as questions are answered. This matches the existing
// rescue dialogue ("...that sled will reach me!") better than the earlier
// version where the friend walked toward a stationary Sausage, and it's
// simpler too: one moving thing instead of two.
//
// To add another island later: build its SVG with the same conventions
// (viewBox 0 0 800 500, the friend drawn directly at their stranded spot,
// no rig needed for them), then add one line to ISLAND_SCENES below.

const FISH_BAY_SCENE_SVG        = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-label="Fish Bay — a wooden dock with a fishing boat, a jumping fish, a blinking lighthouse, and Nori the baby seal waving from the dock" role="img">

  <!-- ════════════════════════════════════════════════════════════
       FISH BAY — mission scene background (v2: animated + Nori)
       Sausage the Seal: Arctic Math Adventure
       Flat vector, no gradients — tonal depth comes from stacked
       flat-color bands instead. Self-contained: all motion is plain
       CSS @keyframes in the embedded <style> block below, so this
       still animates correctly as a bare <img src="...svg">, a CSS
       background-image, or inline markup — no JS required.

       NOTE ON THE FRIEND CHARACTER: the brief suggested "Pip the
       Penguin," but in the existing game data Pip is already the
       Penguin Islands character (species id 1). Fish Bay's own
       established friend is "Nori," the baby seal (species id 0,
       world.character = "Nori", with rescue dialogue and Russian
       declension already wired up in game.js). Used Nori here so
       this scene stays consistent with the mission dialogue and the
       rescue-card popup the player already sees for this island.

       v3: Nori now stays PUT at #islandFriendSpot — her stranded
       position near the lighthouse — for the whole mission. Sausage
       (a separate element, #missionSealRig in index.html) is what
       swims toward her as questions are answered; see syncMissionSeal()
       in game.js. Matches the rescue dialogue ("...that sled will
       reach me!") better than the earlier version where she walked to
       a stationary Sausage.
       ════════════════════════════════════════════════════════════ -->

  <defs>
    <clipPath id="fb-canvas"><rect x="0" y="0" width="800" height="500"/></clipPath>
  </defs>

  <style>
    /* Clouds drift — gentle horizontal sway, independent timing per cloud */
    .fb-cloud-a { animation: fb-drift-a 15s ease-in-out infinite; }
    .fb-cloud-b { animation: fb-drift-b 12s ease-in-out infinite; }
    .fb-cloud-c { animation: fb-drift-c 10s ease-in-out infinite; }
    .fb-cloud-d { animation: fb-drift-d 8s  ease-in-out infinite; }
    .fb-cloud-e { animation: fb-drift-b 13s ease-in-out infinite; animation-delay: -4s; }
    .fb-cloud-f { animation: fb-drift-c 9s  ease-in-out infinite; animation-delay: -2s; }
    @keyframes fb-drift-a { 0%,100% { transform: translateX(0); } 50% { transform: translateX(20px); } }
    @keyframes fb-drift-b { 0%,100% { transform: translateX(0); } 50% { transform: translateX(-16px); } }
    @keyframes fb-drift-c { 0%,100% { transform: translateX(0); } 50% { transform: translateX(14px); } }
    @keyframes fb-drift-d { 0%,100% { transform: translateX(0); } 50% { transform: translateX(-10px); } }

    /* Lighthouse beacon — bright flash with a soft pulsing glow ring */
    .fb-beacon { transform-origin: 48px 106px; animation: fb-blink 2.6s ease-in-out infinite; }
    .fb-beacon-glow { transform-origin: 48px 106px; animation: fb-glow 2.6s ease-in-out infinite; }
    @keyframes fb-blink { 0%,55%,100% { opacity: .55; } 70% { opacity: 1; } 85% { opacity: .55; } }
    @keyframes fb-glow  { 0%,55%,100% { opacity: 0; transform: scale(1); } 70% { opacity: .55; transform: scale(2.1); } 85% { opacity: 0; transform: scale(1); } }

    /* Boat rocking on the water, slow and easy */
    .fb-boat { transform-origin: 247px 236px; animation: fb-rock 3.6s ease-in-out infinite; }
    @keyframes fb-rock { 0%,100% { transform: rotate(-2.4deg) translateY(0); } 50% { transform: rotate(2.6deg) translateY(-2px); } }

    /* Fish leaping out of the water in a loop, with a synced splash */
    .fb-fish   { transform-origin: 420px 268px; animation: fb-jump 3.2s ease-in-out infinite; }
    .fb-splash { transform-origin: 392px 312px; animation: fb-splash 3.2s ease-in-out infinite; }
    @keyframes fb-jump {
      0%   { transform: translate(0,16px)   rotate(-4deg);  opacity: .9; }
      16%  { transform: translate(-8px,-26px) rotate(-24deg); opacity: 1; }
      30%  { transform: translate(-12px,-38px) rotate(-16deg); opacity: 1; }
      46%  { transform: translate(-4px,-8px)  rotate(-4deg);  opacity: 1; }
      58%  { transform: translate(0,16px)   rotate(-2deg);  opacity: .9; }
      64%  { opacity: 0; }
      96%  { opacity: 0; transform: translate(0,16px) rotate(-2deg); }
      100% { transform: translate(0,16px)   rotate(-4deg);  opacity: .9; }
    }
    @keyframes fb-splash {
      0%, 52%  { transform: scale(.4); opacity: 0; }
      60%      { transform: scale(1);  opacity: .6; }
      72%      { transform: scale(1.5); opacity: 0; }
      100%     { transform: scale(.4); opacity: 0; }
    }

    /* Nori — idle bob on the dock, with a friendly flipper wave */
    .fb-nori     { transform-origin: 231px 330px; animation: fb-bob 3s ease-in-out infinite; }
    .fb-nori-wave{ transform-origin: 257px 326px; animation: fb-wave 1.7s ease-in-out infinite; }
    @keyframes fb-bob  { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
    @keyframes fb-wave { 0%,100% { transform: rotate(-6deg); } 50% { transform: rotate(34deg); } }
  </style>

  <g clip-path="url(#fb-canvas)">

    <!-- ── Sky ─────────────────────────────────────────────── -->
    <rect x="0" y="0" width="800" height="230" fill="#eafdff"/>
    <rect x="0" y="172" width="800" height="58" fill="#d8fff1"/>

    <!-- ── Arctic clouds (now a fuller spread across the whole sky) ── -->
    <g fill="#ffffff" stroke="#cdeef5" stroke-width="2">
      <g class="fb-cloud-a">
        <ellipse cx="95" cy="58" rx="46" ry="20"/>
        <circle cx="64" cy="50" r="20"/><circle cx="96" cy="40" r="24"/><circle cx="128" cy="48" r="18"/>
      </g>
      <g class="fb-cloud-b">
        <ellipse cx="330" cy="40" rx="34" ry="15"/>
        <circle cx="312" cy="34" r="14"/><circle cx="338" cy="28" r="17"/><circle cx="358" cy="35" r="12"/>
      </g>
      <g class="fb-cloud-f">
        <ellipse cx="242" cy="112" rx="22" ry="10"/>
        <circle cx="230" cy="108" r="9"/><circle cx="252" cy="104" r="11"/>
      </g>
      <g class="fb-cloud-c">
        <ellipse cx="560" cy="62" rx="24" ry="11"/>
        <circle cx="548" cy="58" r="10"/><circle cx="568" cy="54" r="12"/>
      </g>
      <g class="fb-cloud-e">
        <ellipse cx="642" cy="34" rx="20" ry="9"/>
        <circle cx="632" cy="30" r="8"/><circle cx="650" cy="27" r="10"/>
      </g>
      <g class="fb-cloud-d">
        <ellipse cx="712" cy="42" rx="16" ry="7"/>
        <circle cx="704" cy="40" r="7"/><circle cx="718" cy="38" r="8"/>
      </g>
    </g>

    <!-- ── Distant icebergs, scattered for a less empty horizon ── -->
    <g stroke="#cfe6ee" stroke-width="2" stroke-linejoin="round" opacity=".9">
      <path d="M150 226 168 158 196 188 214 170 236 226Z" fill="#eef8fb"/>
      <path d="M196 226 210 184 232 226Z" fill="#e3f3f8"/>
    </g>
    <g stroke="#d8eef3" stroke-width="2" stroke-linejoin="round" opacity=".75">
      <path d="M368 226 382 200 404 226Z" fill="#eef8fb"/>
    </g>
    <g stroke="#d8eef3" stroke-width="2" stroke-linejoin="round" opacity=".7">
      <path d="M566 228 580 196 602 228Z" fill="#eef8fb"/>
      <path d="M598 228 608 208 624 228Z" fill="#eef8fb"/>
    </g>
    <g stroke="#dcf0f5" stroke-width="1.8" stroke-linejoin="round" opacity=".55">
      <path d="M732 228 742 210 758 228Z" fill="#eef8fb"/>
    </g>

    <!-- ── Seagulls (more of them, a few different heights) ──── -->
    <g fill="none" stroke="#1d3a4a" stroke-width="2.5" stroke-linecap="round">
      <path d="M292 72q9-10 18 0q9-10 18 0"/>
      <path d="M352 54q7-8 14 0q7-8 14 0"/>
      <path d="M180 42q6-7 12 0q6-7 12 0" stroke-width="2"/>
      <path d="M460 130q11-12 22 0q11-12 22 0" stroke-width="3"/>
      <path d="M584 50q6-6 11 0q6-6 11 0" stroke-width="2" opacity=".85"/>
    </g>

    <!-- ── Ocean: three flat tonal bands instead of one — lighter
         near the horizon, darker toward the bottom, no gradients ── -->
    <rect x="0" y="230" width="800" height="270" fill="#24bdd2"/>
    <path d="M0,300 Q40,283 80,300 T160,300 T240,300 T320,300 T400,300 T480,300 T560,300 T640,300 T720,300 T800,300 L800,230 L0,230 Z" fill="#46d6e8"/>
    <path d="M0,396 Q40,409 80,396 T160,396 T240,396 T320,396 T400,396 T480,396 T560,396 T640,396 T720,396 T800,396 L800,500 L0,500 Z" fill="#117e92"/>

    <!-- Ripple highlight lines, fading with depth -->
    <path d="M0,355 Q40,343 80,355 T160,355 T240,355 T320,355 T400,355 T480,355 T560,355 T640,355 T720,355 T800,355" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".4"/>
    <path d="M0,415 Q40,403 80,415 T160,415 T240,415 T320,415 T400,415 T480,415 T560,415 T640,415 T720,415 T800,415" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".25"/>
    <path d="M0,470 Q40,460 80,470 T160,470 T240,470 T320,470 T400,470 T480,470 T560,470 T640,470 T720,470 T800,470" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity=".18"/>

    <!-- ── Small school of minnow shadows (right side, subtle) ── -->
    <g fill="#0c5d6d" opacity=".4">
      <ellipse cx="618" cy="362" rx="9" ry="4"/>
      <ellipse cx="642" cy="378" rx="7" ry="3.5"/>
      <ellipse cx="600" cy="388" rx="6" ry="3"/>
      <ellipse cx="660" cy="356" rx="6" ry="3"/>
    </g>

    <!-- ── Lighthouse, on a rocky point at the far left ────── -->
    <g>
      <path d="M6 232 14 196 34 184 58 188 70 206 78 232Z" fill="#9fb3bb" stroke="#748a92" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M14 226 22 206 40 200 30 226Z" fill="#8aa0a8" opacity=".7"/>
      <rect x="33" y="112" width="30" height="84" rx="4" fill="#ffffff" stroke="#1d3a4a" stroke-width="3"/>
      <rect x="33" y="132" width="30" height="13" fill="#ff6f61"/>
      <rect x="33" y="166" width="30" height="13" fill="#ff6f61"/>
      <rect x="30" y="100" width="36" height="14" rx="2" fill="#1d3a4a"/>
      <path d="M30 100 48 80 66 100Z" fill="#ff6f61" stroke="#1d3a4a" stroke-width="2.5" stroke-linejoin="round"/>
      <circle class="fb-beacon-glow" cx="48" cy="106" r="4" fill="#ffe9a0"/>
      <circle class="fb-beacon" cx="48" cy="106" r="4" fill="#ffd45a"/>
    </g>

    <!-- ── Wooden fishing dock ─────────────────────────────── -->
    <g>
      <g fill="#a8703f" stroke="#6e4423" stroke-width="2">
        <rect x="16" y="226" width="11" height="64" rx="2"/>
        <rect x="76" y="226" width="11" height="64" rx="2"/>
        <rect x="136" y="226" width="11" height="64" rx="2"/>
        <rect x="196" y="226" width="11" height="64" rx="2"/>
      </g>
      <g fill="#ffffff" opacity=".35">
        <ellipse cx="21" cy="290" rx="10" ry="3.5"/>
        <ellipse cx="81" cy="290" rx="10" ry="3.5"/>
        <ellipse cx="141" cy="290" rx="10" ry="3.5"/>
        <ellipse cx="201" cy="290" rx="10" ry="3.5"/>
      </g>
      <g stroke="#8a5a30" stroke-width="4" stroke-linecap="round">
        <line x1="34" y1="184" x2="34" y2="206"/>
        <line x1="122" y1="184" x2="122" y2="206"/>
        <line x1="210" y1="184" x2="210" y2="206"/>
        <line x1="34" y1="186" x2="210" y2="186"/>
      </g>
      <rect x="0" y="204" width="215" height="26" fill="#c98c52" stroke="#8a5a30" stroke-width="2.5"/>
      <g stroke="#8a5a30" stroke-width="1.6" opacity=".55">
        <line x1="22" y1="204" x2="22" y2="230"/><line x1="44" y1="204" x2="44" y2="230"/>
        <line x1="66" y1="204" x2="66" y2="230"/><line x1="88" y1="204" x2="88" y2="230"/>
        <line x1="110" y1="204" x2="110" y2="230"/><line x1="132" y1="204" x2="132" y2="230"/>
        <line x1="154" y1="204" x2="154" y2="230"/><line x1="176" y1="204" x2="176" y2="230"/>
        <line x1="198" y1="204" x2="198" y2="230"/>
      </g>
      <!-- tiny crab, peeking out from under the deck's shadow -->
      <g transform="translate(48,222)">
        <ellipse cx="0" cy="0" rx="9" ry="6" fill="#ff8a73" stroke="#1d3a4a" stroke-width="2"/>
        <path d="M-7 -3q-7-5-9-1M7 -3q7-5 9-1" fill="none" stroke="#1d3a4a" stroke-width="2" stroke-linecap="round"/>
        <path d="M-4 6q-2 5-5 6M4 6q2 5 5 6" fill="none" stroke="#1d3a4a" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="-3" cy="-2" r="1.3" fill="#1d3a4a"/><circle cx="3" cy="-2" r="1.3" fill="#1d3a4a"/>
      </g>
      <!-- tiny starfish resting on the deck edge -->
      <path d="M192 200 195 208 203 208 196 213 199 221 192 216 185 221 188 213 181 208 189 208Z" fill="#ffd45a" stroke="#1d3a4a" stroke-width="1.8" stroke-linejoin="round"/>
    </g>

    <!-- ── Small fishing boat, docked just past the pier's end ── -->
    <!-- v4 fix: the previous translate(0,9) was on the SAME element as
         the .fb-boat CSS animation — and an animated \`transform\` always
         wins over a presentation-attribute \`transform\` on that element,
         so the offset was silently ignored and the boat never actually
         moved. Now the static position lives on this outer, non-animated
         wrapper, and the rocking animation stays on the inner group —
         the two no longer fight over the same property. Also moved right
         so it sits in open water past the dock instead of over the posts. -->
    <g transform="translate(45,9)">
      <g class="fb-boat">
        <path d="M186 224 Q188 244 246 248 Q304 244 308 224 Z" fill="#fef4e3" stroke="#1d3a4a" stroke-width="3" stroke-linejoin="round"/>
        <rect x="188" y="218" width="118" height="9" rx="3" fill="#27c7de" stroke="#1d3a4a" stroke-width="2"/>
        <rect x="222" y="190" width="44" height="30" rx="6" fill="#ffffff" stroke="#1d3a4a" stroke-width="2.5"/>
        <circle cx="244" cy="206" r="6" fill="#27c7de" stroke="#1d3a4a" stroke-width="2"/>
        <line x1="246" y1="190" x2="246" y2="166" stroke="#1d3a4a" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M246 166 268 174 246 182Z" fill="#ff8a73" stroke="#1d3a4a" stroke-width="2" stroke-linejoin="round"/>
        <path d="M306 232 Q322 244 318 262" fill="none" stroke="#5c6b73" stroke-width="1.6"/>
        <circle cx="317" cy="266" r="5" fill="#ff6f61" stroke="#1d3a4a" stroke-width="1.8"/>
        <path d="M312 266h10" stroke="#ffffff" stroke-width="1.6"/>
      </g>
    </g>
    <path d="M225,252 Q255,242 291,249 Q327,242 359,252 L359,262 L225,262 Z" fill="#46d6e8"/>
    <path d="M225,252 Q255,242 291,249 Q327,242 359,252" fill="none" stroke="#ffffff" stroke-width="2" opacity=".4"/>

    <!-- ── Nori the baby seal — swimming toward the boat. This group's
         id is the hook for game.js: it's a plain (non-animated) <g> so
         JS can safely set its transform directly (translateX) to show
         her progress, without fighting the CSS bob/wave animations,
         which live on the nested .fb-nori / .fb-nori-wave groups below.
         Shifted down 20px from the original sketch so her whole swim
         path stays clear of the dock-post bottoms (y226–290) no matter
         what x she's at. Default position here = "arrived" (next to
         the boat); game.js resets her to the "stranded" end at mission
         start and walks her across as questions are answered. ── -->
    <g id="islandFriendSpot" transform="translate(-141,0)">
    <g class="fb-nori">
      <path d="M203 346 C195 328 197 308 215 300 C233 292 253 298 257 316 C261 332 253 344 237 347 C225 349 211 348 203 346 Z" fill="#eef6fa" stroke="#1d3a4a" stroke-width="2.4"/>
      <ellipse cx="231" cy="338" rx="14" ry="8" fill="#c9e4ef"/>
      <ellipse cx="212" cy="322" rx="5" ry="3" fill="#ffb9c4" opacity=".55"/>
      <ellipse cx="248" cy="320" rx="5" ry="3" fill="#ffb9c4" opacity=".55"/>
      <ellipse cx="220" cy="315" rx="4.6" ry="5.6" fill="#1d3a4a"/>
      <ellipse cx="240" cy="313" rx="4.6" ry="5.6" fill="#1d3a4a"/>
      <circle cx="218.4" cy="312.6" r="1.4" fill="#ffffff"/>
      <circle cx="238.4" cy="310.6" r="1.4" fill="#ffffff"/>
      <path d="M225 326 Q231 320 237 326 Q235 332 231 334 Q227 332 225 326Z" fill="#ff8fa1"/>
      <path d="M227 334q4 3 8 0" stroke="#1d3a4a" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <g class="fb-nori-wave">
        <ellipse cx="259" cy="308" rx="9" ry="16" fill="#eef6fa" stroke="#1d3a4a" stroke-width="2.2"/>
      </g>
      <g fill="none" stroke="#ffffff" stroke-linecap="round">
        <ellipse cx="231" cy="350" rx="34" ry="7" opacity=".35" stroke-width="2.5"/>
        <ellipse cx="231" cy="350" rx="22" ry="5" opacity=".5" stroke-width="2.5"/>
      </g>
    </g>
    </g>

    <!-- ── Jumping orange fish, leaping in a loop, with a synced splash ── -->
    <!-- v4: nudged right ~35px for clearance from the boat's new spot -->
    <g transform="translate(35,0)">
    <g class="fb-fish">
      <ellipse cx="420" cy="268" rx="34" ry="19" fill="#ff9f4a" stroke="#1d3a4a" stroke-width="3"/>
      <path d="M388 268 358 250 365 268 358 286Z" fill="#ff9f4a" stroke="#1d3a4a" stroke-width="3" stroke-linejoin="round"/>
      <path d="M408 256q10-6 20-2" fill="none" stroke="#e8852e" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="444" cy="261" r="3.4" fill="#1d3a4a"/>
    </g>
    <g class="fb-splash" fill="none" stroke="#ffffff" stroke-linecap="round">
      <ellipse cx="392" cy="312" rx="22" ry="6" opacity=".5" stroke-width="3"/>
      <ellipse cx="392" cy="312" rx="34" ry="9" opacity=".3" stroke-width="2.5"/>
      <circle cx="372" cy="298" r="2.5" fill="#ffffff" opacity=".7" stroke="none"/>
      <circle cx="412" cy="300" r="3" fill="#ffffff" opacity=".6" stroke="none"/>
      <circle cx="402" cy="290" r="2" fill="#ffffff" opacity=".6" stroke="none"/>
    </g>
    </g>

    <!-- ── Floating buoys ───────────────────────────────────── -->
    <g>
      <g transform="translate(126,258)">
        <path d="M0 -16Q9 -22 9 -12" fill="none" stroke="#1d3a4a" stroke-width="2" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="15" fill="#ffffff" stroke="#1d3a4a" stroke-width="2.6"/>
        <rect x="-15" y="-6" width="30" height="6" fill="#ff6f61"/>
        <rect x="-15" y="4" width="30" height="6" fill="#ff6f61"/>
        <ellipse cx="0" cy="17" rx="13" ry="4" fill="#ffffff" opacity=".35"/>
      </g>
      <g transform="translate(548,332) scale(.75)">
        <circle cx="0" cy="0" r="15" fill="#ffffff" stroke="#1d3a4a" stroke-width="2.6"/>
        <rect x="-15" y="-6" width="30" height="6" fill="#ff6f61"/>
        <rect x="-15" y="4" width="30" height="6" fill="#ff6f61"/>
        <ellipse cx="0" cy="17" rx="13" ry="4" fill="#ffffff" opacity=".3"/>
      </g>
    </g>

    <!-- ── Drifting message bottle (right side, a quiet find) ── -->
    <g transform="translate(686,408) rotate(8)">
      <path d="M-7 -22h14v8q7 5 7 16v8q0 6-7 6h-14q-7 0-7-6v-8q0-11 7-16Z" fill="#7fd2a0" stroke="#1d3a4a" stroke-width="2" stroke-linejoin="round" opacity=".92"/>
      <rect x="-4" y="-28" width="8" height="8" rx="1.5" fill="#c98c52" stroke="#1d3a4a" stroke-width="1.8"/>
      <rect x="-4" y="-6" width="8" height="14" rx="1" fill="#fff7e6" opacity=".85"/>
      <ellipse cx="0" cy="20" rx="16" ry="4" fill="#ffffff" opacity=".3"/>
    </g>

  </g>
</svg>`;
const SNOW_BEACH_SCENE_SVG      = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-label="Snow Beach — a sunny shoreline scattered with shells and driftwood after a storm, with Pip the penguin waddling toward a cosy driftwood shelter" role="img">

  <!-- ════════════════════════════════════════════════════════════
       SNOW BEACH — mission scene background
       Sausage the Seal: Arctic Math Adventure
       Same conventions as the Fish Bay scene (flat vector, no
       gradients, navy #1d3a4a outlines, viewBox 0 0 800 500) so the
       islands read as one consistent world. Pip's colours are pulled
       directly from the existing ANIMAL_SVGS[1] icon in game.js so
       she matches her own rescue-card/town art exactly.

       FRIEND: #islandFriendSpot is Pip's permanent position for the
       whole mission — she stays put near the driftwood where she
       washed up. Sausage (a separate top-level element,
       #missionSealRig in index.html) is what now waddles/swims in
       toward her as questions are answered; see syncMissionSeal() in
       game.js. Matches the rescue dialogue better than the earlier
       version where she walked toward a stationary Sausage.
       ════════════════════════════════════════════════════════════ -->

  <defs>
    <clipPath id="sb-canvas"><rect x="0" y="0" width="800" height="500"/></clipPath>
  </defs>

  <style>
    .scn-cloud-a { animation: scn-drift-a 15s ease-in-out infinite; }
    .scn-cloud-b { animation: scn-drift-b 12s ease-in-out infinite; }
    .scn-cloud-c { animation: scn-drift-c 10s ease-in-out infinite; }
    .scn-cloud-d { animation: scn-drift-d 8s  ease-in-out infinite; }
    @keyframes scn-drift-a { 0%,100% { transform: translateX(0); } 50% { transform: translateX(18px); } }
    @keyframes scn-drift-b { 0%,100% { transform: translateX(0); } 50% { transform: translateX(-14px); } }
    @keyframes scn-drift-c { 0%,100% { transform: translateX(0); } 50% { transform: translateX(12px); } }
    @keyframes scn-drift-d { 0%,100% { transform: translateX(0); } 50% { transform: translateX(-9px); } }

    /* Lantern at the shelter — warm flicker + soft glow pulse */
    .scn-lantern      { transform-origin: 480px 408px; animation: scn-flicker 2.1s ease-in-out infinite; }
    .scn-lantern-glow { transform-origin: 480px 408px; animation: scn-glow 2.1s ease-in-out infinite; }
    @keyframes scn-flicker { 0%,100% { opacity: .8; } 30% { opacity: 1; } 45% { opacity: .65; } 70% { opacity: 1; } 85% { opacity: .75; } }
    @keyframes scn-glow    { 0%,100% { opacity: .25; transform: scale(1); } 50% { opacity: .55; transform: scale(1.4); } }

    /* A little barrel bobbing in the shallows, just past the shoreline */
    .scn-barrel { transform-origin: 560px 258px; animation: scn-rock 3.4s ease-in-out infinite; }
    @keyframes scn-rock { 0%,100% { transform: rotate(-3deg) translateY(0); } 50% { transform: rotate(3deg) translateY(-2px); } }

    /* A small fish leaping in the shallows, with a synced splash */
    .scn-fish   { transform-origin: 200px 236px; animation: scn-jump 3.2s ease-in-out infinite; }
    .scn-splash { transform-origin: 182px 256px; animation: scn-splash 3.2s ease-in-out infinite; }
    @keyframes scn-jump {
      0%   { transform: translate(0,10px)  rotate(-4deg);  opacity: .9; }
      16%  { transform: translate(-5px,-16px) rotate(-22deg); opacity: 1; }
      30%  { transform: translate(-8px,-24px) rotate(-14deg); opacity: 1; }
      46%  { transform: translate(-3px,-5px)  rotate(-4deg);  opacity: 1; }
      58%  { transform: translate(0,10px)  rotate(-2deg);  opacity: .9; }
      64%  { opacity: 0; }
      96%  { opacity: 0; transform: translate(0,10px) rotate(-2deg); }
      100% { transform: translate(0,10px)  rotate(-4deg);  opacity: .9; }
    }
    @keyframes scn-splash {
      0%, 52% { transform: scale(.4); opacity: 0; }
      60%     { transform: scale(1);  opacity: .6; }
      72%     { transform: scale(1.5); opacity: 0; }
      100%    { transform: scale(.4); opacity: 0; }
    }

    /* Pip — idle waddle + a friendly flipper wave */
    .scn-pip      { transform-origin: 60px 466px; animation: scn-waddle 2.6s ease-in-out infinite; }
    .scn-pip-wave { transform-origin: 84px 432px; animation: scn-wave 1.7s ease-in-out infinite; }
    @keyframes scn-waddle { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
    @keyframes scn-wave   { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(30deg); } }
  </style>

  <g clip-path="url(#sb-canvas)">

    <!-- ── Sky ─────────────────────────────────────────────── -->
    <rect x="0" y="0" width="800" height="200" fill="#fff7cf"/>
    <rect x="0" y="150" width="800" height="50" fill="#ffe9a8"/>

    <!-- ── Sun, warm and calm (this island already passed its storm) ── -->
    <circle cx="120" cy="90" r="52" fill="#ffe9a8" opacity=".6"/>
    <g stroke="#ffd45a" stroke-width="4" stroke-linecap="round" opacity=".55">
      <line x1="166" y1="90" x2="180" y2="90"/>
      <line x1="143" y1="50" x2="150" y2="38"/>
      <line x1="97" y1="50" x2="90" y2="38"/>
      <line x1="74" y1="90" x2="60" y2="90"/>
      <line x1="97" y1="130" x2="90" y2="142"/>
      <line x1="143" y1="130" x2="150" y2="142"/>
    </g>
    <circle cx="120" cy="90" r="40" fill="#ffd45a"/>

    <!-- ── Clouds, light and few — sunny after the storm ───── -->
    <g fill="#ffffff" stroke="#ffe9c0" stroke-width="2">
      <g class="scn-cloud-a">
        <ellipse cx="400" cy="52" rx="32" ry="14"/>
        <circle cx="384" cy="46" r="13"/><circle cx="404" cy="40" r="16"/><circle cx="422" cy="48" r="11"/>
      </g>
      <g class="scn-cloud-b">
        <ellipse cx="600" cy="74" rx="26" ry="11"/>
        <circle cx="588" cy="70" r="10"/><circle cx="606" cy="65" r="13"/>
      </g>
      <g class="scn-cloud-c">
        <ellipse cx="684" cy="42" rx="18" ry="8"/>
        <circle cx="676" cy="39" r="8"/><circle cx="692" cy="37" r="9"/>
      </g>
      <g class="scn-cloud-d">
        <ellipse cx="500" cy="112" rx="14" ry="6"/>
        <circle cx="494" cy="110" r="6"/><circle cx="506" cy="108" r="7"/>
      </g>
    </g>

    <!-- ── Distant snow dunes along the horizon ────────────── -->
    <g fill="#ffffff" stroke="#eef0e8" stroke-width="2">
      <ellipse cx="90" cy="200" rx="68" ry="20"/>
      <ellipse cx="150" cy="202" rx="46" ry="16"/>
    </g>
    <g fill="#f4f6ee" stroke="#e6e9dd" stroke-width="2" opacity=".85">
      <ellipse cx="690" cy="200" rx="60" ry="18"/>
      <ellipse cx="745" cy="202" rx="38" ry="14"/>
    </g>

    <!-- ── Seagulls ─────────────────────────────────────────── -->
    <g fill="none" stroke="#1d3a4a" stroke-width="2.5" stroke-linecap="round">
      <path d="M250 62q9-10 18 0q9-10 18 0"/>
      <path d="M330 46q7-8 14 0q7-8 14 0" stroke-width="2"/>
      <path d="M550 72q11-12 22 0q11-12 22 0" stroke-width="3"/>
      <path d="M460 102q6-6 11 0q6-6 11 0" stroke-width="2" opacity=".85"/>
    </g>

    <!-- ── Sea, just a band — this scene is mostly shore ───── -->
    <rect x="0" y="200" width="800" height="80" fill="#9eeeff"/>
    <rect x="0" y="200" width="800" height="28" fill="#c5f3ff"/>
    <path d="M0,228 Q40,220 80,228 T160,228 T240,228 T320,228 T400,228 T480,228 T560,228 T640,228 T720,228 T800,228" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity=".4"/>
    <path d="M0,258 Q40,250 80,258 T160,258 T240,258 T320,258 T400,258 T480,258 T560,258 T640,258 T720,258 T800,258" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity=".3"/>

    <!-- small barrel bobbing in the shallows -->
    <g class="scn-barrel">
      <rect x="546" y="246" width="28" height="24" rx="6" fill="#c98c52" stroke="#1d3a4a" stroke-width="2.4"/>
      <rect x="546" y="251" width="28" height="4" fill="#8a5a30"/>
      <rect x="546" y="262" width="28" height="4" fill="#8a5a30"/>
      <ellipse cx="560" cy="271" rx="17" ry="4" fill="#ffffff" opacity=".3"/>
    </g>

    <!-- small fish leaping in the shallows -->
    <g class="scn-fish">
      <ellipse cx="200" cy="236" rx="20" ry="11" fill="#ff9f4a" stroke="#1d3a4a" stroke-width="2.4"/>
      <path d="M182 236 165 225 169 236 165 247Z" fill="#ff9f4a" stroke="#1d3a4a" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="214" cy="232" r="2.2" fill="#1d3a4a"/>
    </g>
    <g class="scn-splash" fill="none" stroke="#ffffff" stroke-linecap="round">
      <ellipse cx="182" cy="256" rx="14" ry="4" opacity=".5" stroke-width="2.4"/>
      <ellipse cx="182" cy="256" rx="22" ry="6" opacity=".3" stroke-width="2"/>
    </g>

    <!-- ── Shoreline: wet sand, then the main beach ─────────── -->
    <rect x="0" y="285" width="800" height="215" fill="#f5ecd6"/>
    <path d="M0,280 Q40,268 80,280 T160,280 T240,280 T320,280 T400,280 T480,280 T560,280 T640,280 T720,280 T800,280 L800,312 L0,312 Z" fill="#fff8ea"/>
    <path d="M0,280 Q40,268 80,280 T160,280 T240,280 T320,280 T400,280 T480,280 T560,280 T640,280 T720,280 T800,280" fill="none" stroke="#ffffff" stroke-width="3" opacity=".55"/>

    <!-- footprint trail, leading toward the shelter -->
    <g fill="#d9a35c" opacity=".65">
      <ellipse cx="172" cy="448" rx="7" ry="9"/><circle cx="166" cy="438" r="3"/><circle cx="176" cy="436" r="3"/>
      <ellipse cx="232" cy="440" rx="7" ry="9"/><circle cx="226" cy="430" r="3"/><circle cx="236" cy="428" r="3"/>
      <ellipse cx="292" cy="434" rx="7" ry="9"/><circle cx="286" cy="424" r="3"/><circle cx="296" cy="422" r="3"/>
      <ellipse cx="352" cy="428" rx="7" ry="9"/><circle cx="346" cy="418" r="3"/><circle cx="356" cy="416" r="3"/>
    </g>

    <!-- driftwood, small (near where Pip washed up) -->
    <g transform="translate(110,463) rotate(8)">
      <rect x="-34" y="-9" width="68" height="18" rx="9" fill="#a8703f" stroke="#1d3a4a" stroke-width="2.2"/>
      <line x1="-18" y1="-9" x2="-18" y2="9" stroke="#6e4423" stroke-width="1.6"/>
      <line x1="6"   y1="-9" x2="6"   y2="9" stroke="#6e4423" stroke-width="1.6"/>
    </g>

    <!-- driftwood, larger (right side, balance) -->
    <g transform="translate(645,432) rotate(-6)">
      <rect x="-46" y="-11" width="92" height="22" rx="11" fill="#a8703f" stroke="#1d3a4a" stroke-width="2.4"/>
      <line x1="-24" y1="-11" x2="-24" y2="11" stroke="#6e4423" stroke-width="1.8"/>
      <line x1="4"   y1="-11" x2="4"   y2="11" stroke="#6e4423" stroke-width="1.8"/>
      <line x1="28"  y1="-11" x2="28"  y2="11" stroke="#6e4423" stroke-width="1.8"/>
    </g>

    <!-- tiny crab on the sand -->
    <g transform="translate(200,438)">
      <ellipse cx="0" cy="0" rx="9" ry="6" fill="#ff8a73" stroke="#1d3a4a" stroke-width="2"/>
      <path d="M-7 -3q-7-5-9-1M7 -3q7-5 9-1" fill="none" stroke="#1d3a4a" stroke-width="2" stroke-linecap="round"/>
      <path d="M-4 6q-2 5-5 6M4 6q2 5 5 6" fill="none" stroke="#1d3a4a" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="-3" cy="-2" r="1.3" fill="#1d3a4a"/><circle cx="3" cy="-2" r="1.3" fill="#1d3a4a"/>
    </g>

    <!-- scattered shells -->
    <g stroke="#1d3a4a" stroke-width="1.8" stroke-linejoin="round">
      <g transform="translate(330,452)">
        <path d="M-16 8Q-16 -10 0 -16Q16 -10 16 8Z" fill="#ffb9c4"/>
        <path d="M0 -16V8M-8 -13V6M8 -13V6" stroke="#ff8fa1" stroke-width="1.6"/>
      </g>
      <g transform="translate(560,440) scale(.8)">
        <path d="M-16 8Q-16 -10 0 -16Q16 -10 16 8Z" fill="#fff0d0"/>
        <path d="M0 -16V8M-8 -13V6M8 -13V6" stroke="#e8c98a" stroke-width="1.6"/>
      </g>
      <g transform="translate(262,468) scale(.55)">
        <path d="M-16 8Q-16 -10 0 -16Q16 -10 16 8Z" fill="#ffd9b0"/>
        <path d="M0 -16V8M-8 -13V6M8 -13V6" stroke="#e8a05a" stroke-width="1.6"/>
      </g>
      <path transform="translate(608,464)" d="M0 10Q-10 8 -9 -2Q-8 -10 1 -9Q9 -8 7 1Q5 9 0 10Z" fill="#ffd9b0"/>
    </g>

    <!-- ── Driftwood shelter with a warm lantern — the "safe spot" ── -->
    <g>
      <path d="M480 372 L432 460 M480 372 L528 460 M480 372 L468 460 M480 372 L492 460" fill="none" stroke="#a8703f" stroke-width="9" stroke-linecap="round"/>
      <path d="M480 372 L432 460 M480 372 L528 460 M480 372 L468 460 M480 372 L492 460" fill="none" stroke="#6e4423" stroke-width="2" stroke-linecap="round" opacity=".5"/>
      <path d="M452 430 L508 430" stroke="#8a5a30" stroke-width="5" stroke-linecap="round"/>
      <circle class="scn-lantern-glow" cx="480" cy="408" r="10" fill="#ffe9a0"/>
      <circle class="scn-lantern" cx="480" cy="408" r="9" fill="#ffb347" stroke="#1d3a4a" stroke-width="1.8"/>
      <path class="scn-lantern" d="M480 401 483 408 480 415 477 408Z" fill="#ff6f1f"/>
    </g>

    <!-- ── Pip the penguin — waddling toward the shelter. Colours
         match ANIMAL_SVGS[1] exactly (dark navy-black #1a2030, belly
         #f0f4f8, beak #f0c060) so she's recognizably "the same Pip"
         seen elsewhere in the game. ── -->
    <g id="islandFriendSpot" transform="translate(300,0)">
    <g class="scn-pip">
      <ellipse cx="60" cy="452" rx="24" ry="11" fill="#f0c060" opacity=".9"/>
      <ellipse cx="60" cy="448" rx="26" ry="30" fill="#1a2030" stroke="#1d3a4a" stroke-width="2.2"/>
      <ellipse cx="60" cy="450" rx="17" ry="23" fill="#f0f4f8"/>
      <ellipse cx="60" cy="420" rx="19" ry="17" fill="#1a2030" stroke="#1d3a4a" stroke-width="2.2"/>
      <ellipse cx="60" cy="418" rx="12" ry="11" fill="#f0c060"/>
      <circle cx="53" cy="416" r="4.6" fill="#1a2030"/><circle cx="67" cy="416" r="4.6" fill="#1a2030"/>
      <circle cx="51.6" cy="414.4" r="1.3" fill="#fff"/><circle cx="65.6" cy="414.4" r="1.3" fill="#fff"/>
      <path d="M55 423q5 4 10 0" fill="none" stroke="#c08020" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="33" cy="438" rx="9" ry="13" fill="#1a2030" stroke="#1d3a4a" stroke-width="2"/>
      <g class="scn-pip-wave">
        <ellipse cx="84" cy="432" rx="9" ry="13" fill="#1a2030" stroke="#1d3a4a" stroke-width="2"/>
      </g>
    </g>
    </g>

  </g>
</svg>`;
const WHALE_COAST_SCENE_SVG     = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-label="Whale Coast — a rocky sea arch with kelp and a softly glowing song-rock, with Bluebell the whale swimming in from the open sea" role="img">

  <!-- ════════════════════════════════════════════════════════════
       WHALE COAST — mission scene background
       Sausage the Seal: Arctic Math Adventure
       Same conventions as Fish Bay / Snow Beach (flat vector, no
       gradients, navy #1d3a4a outlines, viewBox 0 0 800 500).
       Bluebell's colours are pulled directly from ANIMAL_SVGS[5] in
       game.js so she matches her own rescue-card/town art exactly.

       FRIEND: #islandFriendSpot is Bluebell's permanent position for
       the whole mission — she stays out in the open sea, away from
       the coast. Sausage (a separate top-level element,
       #missionSealRig in index.html) is what now swims toward her as
       questions are answered; see syncMissionSeal() in game.js.
       ════════════════════════════════════════════════════════════ -->

  <defs>
    <clipPath id="wc-canvas"><rect x="0" y="0" width="800" height="500"/></clipPath>
  </defs>

  <style>
    .scn-cloud-a { animation: scn-drift-a 15s ease-in-out infinite; }
    .scn-cloud-b { animation: scn-drift-b 12s ease-in-out infinite; }
    .scn-cloud-c { animation: scn-drift-c 10s ease-in-out infinite; }
    .scn-cloud-d { animation: scn-drift-d 9s  ease-in-out infinite; }
    @keyframes scn-drift-a { 0%,100% { transform: translateX(0); } 50% { transform: translateX(16px); } }
    @keyframes scn-drift-b { 0%,100% { transform: translateX(0); } 50% { transform: translateX(-13px); } }
    @keyframes scn-drift-c { 0%,100% { transform: translateX(0); } 50% { transform: translateX(11px); } }
    @keyframes scn-drift-d { 0%,100% { transform: translateX(0); } 50% { transform: translateX(-8px); } }

    /* The song-rock at the coast — soft cyan pulse, doubling as the
       "blinking light" beat the other islands have */
    .scn-songrock { transform-origin: 600px 450px; animation: scn-rock-pulse 2.4s ease-in-out infinite; }
    .scn-songrock-glow { transform-origin: 600px 450px; animation: scn-rock-glow 2.4s ease-in-out infinite; }
    @keyframes scn-rock-pulse { 0%,100% { opacity: .8; } 50% { opacity: 1; } }
    @keyframes scn-rock-glow  { 0%,100% { opacity: .2; transform: scale(1); } 50% { opacity: .5; transform: scale(1.5); } }

    /* Music notes drifting up from the song-rock, fading as they rise */
    .scn-note-1 { animation: scn-note-rise 4s  ease-in   infinite; }
    .scn-note-2 { animation: scn-note-rise 4.6s ease-in   infinite; animation-delay: -1.4s; }
    .scn-note-3 { animation: scn-note-rise 3.6s ease-in   infinite; animation-delay: -2.6s; }
    @keyframes scn-note-rise {
      0%   { opacity: 0; transform: translateY(0) scale(.8); }
      15%  { opacity: .85; }
      80%  { opacity: .15; }
      100% { opacity: 0; transform: translateY(-72px) scale(1.05); }
    }

    /* Kelp swaying gently */
    .scn-kelp-1 { transform-origin: 652px 500px; animation: scn-sway 3.4s ease-in-out infinite; }
    .scn-kelp-2 { transform-origin: 670px 500px; animation: scn-sway 3.8s ease-in-out infinite; animation-delay: -1.1s; }
    .scn-kelp-3 { transform-origin: 685px 500px; animation: scn-sway 3s   ease-in-out infinite; animation-delay: -.6s; }
    @keyframes scn-sway { 0%,100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }

    /* A small fish leaping further out, with a synced splash */
    .scn-fish   { transform-origin: 350px 420px; animation: scn-jump 3.2s ease-in-out infinite; }
    .scn-splash { transform-origin: 332px 440px; animation: scn-splash 3.2s ease-in-out infinite; }
    @keyframes scn-jump {
      0%   { transform: translate(0,10px)  rotate(-4deg);  opacity: .9; }
      16%  { transform: translate(-5px,-16px) rotate(-22deg); opacity: 1; }
      30%  { transform: translate(-8px,-24px) rotate(-14deg); opacity: 1; }
      46%  { transform: translate(-3px,-5px)  rotate(-4deg);  opacity: 1; }
      58%  { transform: translate(0,10px)  rotate(-2deg);  opacity: .9; }
      64%  { opacity: 0; }
      96%  { opacity: 0; transform: translate(0,10px) rotate(-2deg); }
      100% { transform: translate(0,10px)  rotate(-4deg);  opacity: .9; }
    }
    @keyframes scn-splash {
      0%, 52% { transform: scale(.4); opacity: 0; }
      60%     { transform: scale(1);  opacity: .6; }
      72%     { transform: scale(1.5); opacity: 0; }
      100%    { transform: scale(.4); opacity: 0; }
    }

    /* Bluebell — slow idle bob, and an occasional little spout */
    .scn-bluebell { transform-origin: 555px 312px; animation: scn-bob 3.6s ease-in-out infinite; }
    .scn-spout    { transform-origin: 570px 282px; animation: scn-spout-puff 4.2s ease-in-out infinite; }
    @keyframes scn-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
    @keyframes scn-spout-puff {
      0%, 68% { opacity: 0; transform: scale(.6) translateY(0); }
      78%     { opacity: .8; transform: scale(1) translateY(-6px); }
      90%     { opacity: .3; transform: scale(1.3) translateY(-16px); }
      100%    { opacity: 0; transform: scale(1.4) translateY(-20px); }
    }
  </style>

  <g clip-path="url(#wc-canvas)">

    <!-- ── Sky ─────────────────────────────────────────────── -->
    <rect x="0" y="0" width="800" height="200" fill="#e3f0ff"/>
    <rect x="0" y="150" width="800" height="50" fill="#cfe6fb"/>

    <!-- ── Clouds ───────────────────────────────────────────── -->
    <g fill="#ffffff" stroke="#d6ebfa" stroke-width="2">
      <g class="scn-cloud-a">
        <ellipse cx="160" cy="48" rx="30" ry="13"/>
        <circle cx="146" cy="43" r="12"/><circle cx="164" cy="38" r="15"/><circle cx="180" cy="46" r="10"/>
      </g>
      <g class="scn-cloud-b">
        <ellipse cx="380" cy="38" rx="24" ry="10"/>
        <circle cx="370" cy="34" r="9"/><circle cx="386" cy="30" r="12"/>
      </g>
      <g class="scn-cloud-c">
        <ellipse cx="560" cy="62" rx="22" ry="10"/>
        <circle cx="550" cy="58" r="9"/><circle cx="566" cy="54" r="11"/>
      </g>
      <g class="scn-cloud-d">
        <ellipse cx="450" cy="92" rx="14" ry="6"/>
        <circle cx="444" cy="90" r="6"/><circle cx="456" cy="88" r="7"/>
      </g>
    </g>

    <!-- ── A small distant rock with a tail fluke — hints she has
         company out there, classic whale-against-sky silhouette ── -->
    <g opacity=".55">
      <ellipse cx="250" cy="206" rx="16" ry="7" fill="#cfd8df"/>
      <path d="M254 200C247 188 239 180 235 170c10 5 17 12 23 20 6-8 13-15 23-20-5 10-15 18-23 32Z" fill="#2c4a63"/>
    </g>

    <!-- ── Seagulls ─────────────────────────────────────────── -->
    <g fill="none" stroke="#1d3a4a" stroke-width="2.5" stroke-linecap="round">
      <path d="M220 70q9-10 18 0q9-10 18 0"/>
      <path d="M480 52q7-8 14 0q7-8 14 0" stroke-width="2"/>
      <path d="M620 86q11-12 22 0q11-12 22 0" stroke-width="3"/>
      <path d="M300 100q6-6 11 0q6-6 11 0" stroke-width="2" opacity=".85"/>
    </g>

    <!-- ── Sea: three flat tonal bands — lighter near the horizon,
         deeper toward the bottom ── -->
    <rect x="0" y="200" width="800" height="300" fill="#5ca6e8"/>
    <path d="M0,266 Q40,250 80,266 T160,266 T240,266 T320,266 T400,266 T480,266 T560,266 T640,266 T720,266 T800,266 L800,200 L0,200 Z" fill="#8cc6f2"/>
    <path d="M0,398 Q40,412 80,398 T160,398 T240,398 T320,398 T400,398 T480,398 T560,398 T640,398 T720,398 T800,398 L800,500 L0,500 Z" fill="#2f6fa8"/>
    <path d="M0,330 Q40,318 80,330 T160,330 T240,330 T320,330 T400,330 T480,330 T560,330 T640,330 T720,330 T800,330" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".35"/>
    <path d="M0,460 Q40,449 80,460 T160,460 T240,460 T320,460 T400,460 T480,460 T560,460 T640,460 T720,460 T800,460" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity=".2"/>

    <!-- small fish leaping further out, with a splash -->
    <g class="scn-fish">
      <ellipse cx="350" cy="420" rx="22" ry="12" fill="#ff9f4a" stroke="#1d3a4a" stroke-width="2.6"/>
      <path d="M330 420 311 408 315 420 311 432Z" fill="#ff9f4a" stroke="#1d3a4a" stroke-width="2.6" stroke-linejoin="round"/>
      <circle cx="365" cy="416" r="2.4" fill="#1d3a4a"/>
    </g>
    <g class="scn-splash" fill="none" stroke="#ffffff" stroke-linecap="round">
      <ellipse cx="332" cy="440" rx="15" ry="4.5" opacity=".5" stroke-width="2.6"/>
      <ellipse cx="332" cy="440" rx="24" ry="6.5" opacity=".3" stroke-width="2.2"/>
    </g>

    <!-- ── Rocky coastal arch, far right ────────────────────── -->
    <g fill="#7d8fa0" stroke="#5c6b78" stroke-width="3" stroke-linejoin="round">
      <path d="M636 500 L644 300 Q650 250 668 232 Q686 248 682 300 L692 500 Z"/>
      <path d="M726 500 L734 260 Q740 170 766 130 Q793 110 800 130 L800 500 Z"/>
      <path d="M655 225 Q710 130 780 140 L788 175 Q725 175 675 250 Z"/>
    </g>
    <g stroke="#5c6b78" stroke-width="2" opacity=".5">
      <line x1="652" y1="340" x2="660" y2="420"/>
      <line x1="672" y1="320" x2="666" y2="400"/>
      <line x1="748" y1="280" x2="756" y2="380"/>
      <line x1="772" y1="220" x2="766" y2="300"/>
    </g>

    <!-- kelp swaying at the foot of the near pillar -->
    <g fill="#2f9c8a" stroke="#1d3a4a" stroke-width="1.8">
      <path class="scn-kelp-1" d="M652 500 Q640 458 656 418 Q668 458 660 500Z"/>
      <path class="scn-kelp-2" d="M670 500 Q662 452 678 412 Q686 456 680 500Z"/>
      <path class="scn-kelp-3" d="M685 500 Q695 460 684 422 Q674 460 680 500Z"/>
    </g>

    <!-- the song-rock — soft glow, music notes drifting up -->
    <circle class="scn-songrock-glow" cx="600" cy="450" r="16" fill="#d9f7ff"/>
    <ellipse class="scn-songrock" cx="600" cy="450" rx="18" ry="14" fill="#eafdff" stroke="#1d3a4a" stroke-width="2.2"/>
    <g fill="#ffffff" opacity=".9">
      <g class="scn-note-1" transform="translate(594,432)">
        <ellipse cx="0" cy="0" rx="4.5" ry="3.6" transform="rotate(-18)"/>
        <line x1="4" y1="-1" x2="4" y2="-15" stroke="#ffffff" stroke-width="2"/>
        <path d="M4 -15q7 1 6 8" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="scn-note-2" transform="translate(608,436) scale(.85)">
        <ellipse cx="0" cy="0" rx="4.5" ry="3.6" transform="rotate(-18)"/>
        <line x1="4" y1="-1" x2="4" y2="-15" stroke="#ffffff" stroke-width="2"/>
      </g>
      <g class="scn-note-3" transform="translate(600,440) scale(.7)">
        <ellipse cx="0" cy="0" rx="4.5" ry="3.6" transform="rotate(-18)"/>
        <line x1="4" y1="-1" x2="4" y2="-15" stroke="#ffffff" stroke-width="2"/>
        <path d="M4 -15q7 1 6 8" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
      </g>
    </g>

    <!-- ── Bluebell the whale — swimming in toward the coast. Colours
         match ANIMAL_SVGS[5] exactly (body #4a9ecf, fin accent
         #3a8ebf, belly sheen #7fd0f0) so she's recognizably the same
         Bluebell seen elsewhere in the game. ── -->
    <!-- P-collision-audit: was translate(-440,0), which put Bluebell inside
         the seal rig's ~150px-wide landing box at 14% (measured 42%/38% bbox
         overlap at 538px/375px scene widths — worse than Snow Beach's
         accepted 16%/24% baseline). Shifted right; still reads as "out in
         the open sea" (well clear of the sea-arch/kelp at x636-800), now 0%
         overlap at both widths, same fix pattern as Pip's translate(300,0)
         in Snow Beach. -->
    <g id="islandFriendSpot" transform="translate(-120,0)">
      <g class="scn-bluebell">
        <path d="M480 322 Q490 292 530 290 Q580 286 620 302 Q630 318 610 326 Q560 338 510 334 Q484 332 480 322Z" fill="#4a9ecf" stroke="#1d3a4a" stroke-width="2.6"/>
        <path d="M500 308 Q540 300 600 310 Q560 316 520 316Z" fill="#7fd0f0" opacity=".5"/>
        <ellipse cx="570" cy="294" rx="5" ry="3" fill="#1a2030"/>
        <g class="scn-spout" fill="none" stroke="#eafdff" stroke-linecap="round">
          <path d="M570 280 Q566 270 570 262" stroke-width="3" opacity=".8"/>
          <path d="M570 280 Q574 268 572 258" stroke-width="2.4" opacity=".6"/>
          <circle cx="568" cy="256" r="2.4" fill="#eafdff" stroke="none" opacity=".7"/>
        </g>
        <circle cx="608" cy="310" r="5" fill="#1a2030"/>
        <circle cx="609.6" cy="308.4" r="1.6" fill="#ffffff"/>
        <path d="M598 318 Q608 323 616 317" fill="none" stroke="#f0f8ff" stroke-width="2.2" stroke-linecap="round"/>
      </g>
    </g>

  </g>
</svg>`;
const PENGUIN_ISLANDS_SCENE_SVG = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-label="Penguin Islands — an aurora-lit ice platform with a marching penguin parade and a small drum, with Pebble the puffin waddling along the ice to rejoin the group" role="img">

  <!-- ════════════════════════════════════════════════════════════
       PENGUIN ISLANDS — mission scene background
       Sausage the Seal: Arctic Math Adventure
       Same conventions as the other islands (flat vector, no
       gradients, navy #1d3a4a outlines, viewBox 0 0 800 500).

       A NOTE ON WHO'S WHO: the island's theme/scenery is a penguin
       colony ("Guide the penguin parade"), but the actual named friend
       — world.character "Pebble" — is a PUFFIN (animal id 2 in
       game.js, ANIMAL_SVGS[2]), not one of the penguins. That's not a
       data error like Octopus Cave's was; nothing else in the data
       claims Pebble is a penguin. Read here as: Pebble is a puffin who
       ended up among this penguin colony and is making her way back
       to the group — so the scene shows BOTH: a background "parade"
       of generic colony penguins (colours matching the existing
       ISLAND_DECOR[3] emblem: navy #26364a body, gold #ffb847 beak),
       and Pebble herself drawn in her own established colours
       (ANIMAL_SVGS[2]: near-black #1a1a2a body, bright orange #ff8820
       beak/flippers) so she's clearly a different bird, not a
       recolour of the same one.

       Pebble's whole path stays on solid ice (no swimming partway and
       standing the rest) — the rig only moves her sideways, it can't
       change her pose, so giving her one continuous standing/waddling
       pose for the full distance was the only way to avoid an
       "walking on water" moment partway through.

       FRIEND: #islandFriendSpot is Pebble's permanent position for
       the whole mission — she stays isolated on the ice, away from
       the parade. Sausage (a separate top-level element,
       #missionSealRig in index.html) is what now waddles/swims in
       toward her as questions are answered; see syncMissionSeal() in
       game.js.
       ════════════════════════════════════════════════════════════ -->

  <defs>
    <clipPath id="pi-canvas"><rect x="0" y="0" width="800" height="500"/></clipPath>
  </defs>

  <style>
    .scn-cloud-a { animation: scn-drift-a 15s ease-in-out infinite; }
    .scn-cloud-b { animation: scn-drift-b 12s ease-in-out infinite; }
    @keyframes scn-drift-a { 0%,100% { transform: translateX(0); } 50% { transform: translateX(14px); } }
    @keyframes scn-drift-b { 0%,100% { transform: translateX(0); } 50% { transform: translateX(-12px); } }

    /* Aurora ribbons shimmering — this island's stand-in for the
       lighthouse/lantern/song-rock "blinking light" beat */
    .scn-aurora-1 { animation: scn-shimmer 4.2s ease-in-out infinite; }
    .scn-aurora-2 { animation: scn-shimmer 5s   ease-in-out infinite; animation-delay: -1.6s; }
    .scn-aurora-3 { animation: scn-shimmer 3.6s ease-in-out infinite; animation-delay: -.8s; }
    @keyframes scn-shimmer { 0%,100% { opacity: .22; } 50% { opacity: .45; } }

    /* A little parade drum, bopping to its own beat */
    .scn-drum { transform-origin: 700px 462px; animation: scn-bop 1.1s ease-in-out infinite; }
    @keyframes scn-bop { 0%,100% { transform: scaleY(1); } 40% { transform: scaleY(.88); } 55% { transform: scaleY(1.04); } }

    /* The colony penguins waddling in their parade line */
    .scn-waddle-mini { animation: scn-waddle-mini 1.6s ease-in-out infinite; }
    @keyframes scn-waddle-mini { 0%,100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }

    /* Small fish leaping in the little inlet, with a synced splash */
    .scn-fish   { transform-origin: 750px 452px; animation: scn-jump 3.2s ease-in-out infinite; }
    .scn-splash { transform-origin: 736px 468px; animation: scn-splash 3.2s ease-in-out infinite; }
    @keyframes scn-jump {
      0%   { transform: translate(0,8px)  rotate(-4deg);  opacity: .9; }
      16%  { transform: translate(-4px,-14px) rotate(-22deg); opacity: 1; }
      30%  { transform: translate(-7px,-20px) rotate(-14deg); opacity: 1; }
      46%  { transform: translate(-2px,-4px)  rotate(-4deg);  opacity: 1; }
      58%  { transform: translate(0,8px)  rotate(-2deg);  opacity: .9; }
      64%  { opacity: 0; }
      96%  { opacity: 0; transform: translate(0,8px) rotate(-2deg); }
      100% { transform: translate(0,8px)  rotate(-4deg);  opacity: .9; }
    }
    @keyframes scn-splash {
      0%, 52% { transform: scale(.4); opacity: 0; }
      60%     { transform: scale(1);  opacity: .6; }
      72%     { transform: scale(1.5); opacity: 0; }
      100%    { transform: scale(.4); opacity: 0; }
    }

    /* Pebble — idle waddle + a flipper wave (her flippers are orange,
       unlike the colony penguins', which helps her read as different) */
    .scn-pebble      { transform-origin: 645px 462px; animation: scn-waddle 2.4s ease-in-out infinite; }
    .scn-pebble-wave { transform-origin: 665px 446px; animation: scn-wave 1.7s ease-in-out infinite; }
    @keyframes scn-waddle { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
    @keyframes scn-wave   { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(30deg); } }
  </style>

  <g clip-path="url(#pi-canvas)">

    <!-- ── Sky ─────────────────────────────────────────────── -->
    <rect x="0" y="0" width="800" height="190" fill="#f7f7ff"/>
    <rect x="0" y="140" width="800" height="50" fill="#d8dcf7"/>

    <!-- ── Aurora, shimmering softly ────────────────────────── -->
    <path class="scn-aurora-1" d="M0,110 Q100,70 200,100 T400,100 T600,100 T800,100 L800,140 Q600,115 400,135 T200,130 T0,140 Z" fill="#9ce8c8"/>
    <path class="scn-aurora-2" d="M0,95 Q120,60 240,90 T480,88 T720,92 L800,100 L800,130 Q600,100 400,122 T160,118 T0,128 Z" fill="#c9b8f0"/>
    <path class="scn-aurora-3" d="M0,128 Q140,98 280,118 T560,116 T800,120 L800,150 Q600,128 400,146 T200,142 T0,150 Z" fill="#a8c8f0"/>

    <!-- ── Clouds, sparse — aurora is the sky's main event here ── -->
    <g fill="#ffffff" stroke="#e4e6fa" stroke-width="2">
      <g class="scn-cloud-a">
        <ellipse cx="200" cy="50" rx="22" ry="10"/>
        <circle cx="190" cy="46" r="9"/><circle cx="206" cy="42" r="11"/>
      </g>
      <g class="scn-cloud-b">
        <ellipse cx="620" cy="55" rx="20" ry="9"/>
        <circle cx="612" cy="52" r="8"/><circle cx="626" cy="49" r="10"/>
      </g>
    </g>

    <!-- ── Distant ice floes near the horizon — the "Islands" part ── -->
    <g fill="#eef4ff" stroke="#d4dcf2" stroke-width="2">
      <ellipse cx="530" cy="178" rx="38" ry="12"/>
      <ellipse cx="715" cy="182" rx="30" ry="10"/>
    </g>

    <!-- ── Gulls ────────────────────────────────────────────── -->
    <g fill="none" stroke="#1d3a4a" stroke-width="2.5" stroke-linecap="round">
      <path d="M540 90q9-10 18 0q9-10 18 0"/>
      <path d="M295 75q7-8 14 0q7-8 14 0" stroke-width="2"/>
    </g>

    <!-- ── Sea, a band behind the ice platform ─────────────── -->
    <rect x="0" y="190" width="800" height="130" fill="#7c8fe8"/>
    <rect x="0" y="190" width="800" height="40" fill="#a8b8f5"/>
    <path d="M0,280 Q40,268 80,280 T160,280 T240,280 T320,280 T400,280 T480,280 T560,280 T640,280 T720,280 T800,280" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity=".35"/>

    <!-- ── Ice platform — the whole parade ground, so Pebble's
         path is solid the entire way (see header note) ──────── -->
    <path d="M0,500 L0,330 Q100,312 200,326 T400,318 T600,328 T800,316 L800,440 Q760,420 700,440 L700,500 Z" fill="#f7faff" stroke="#dbe4f5" stroke-width="2.5"/>
    <g stroke="#cdd8ec" stroke-width="2" opacity=".6">
      <path d="M120 360 Q180 380 250 364" fill="none"/>
      <path d="M420 340 Q480 360 540 346" fill="none"/>
      <path d="M260 420 Q310 436 360 424" fill="none"/>
    </g>
    <!-- a small open-water inlet at the corner, for the fish to jump in -->
    <path d="M700,440 Q760,420 800,440 L800,500 L700,500 Z" fill="#7c8fe8"/>
    <path d="M700,440 Q760,420 800,440" fill="none" stroke="#ffffff" stroke-width="2.5" opacity=".4"/>

    <!-- footprint trail across the ice -->
    <g fill="#5c6b8a" opacity=".5">
      <ellipse cx="160" cy="468" rx="6" ry="8"/><circle cx="155" cy="459" r="2.6"/><circle cx="164" cy="457" r="2.6"/>
      <ellipse cx="230" cy="464" rx="6" ry="8"/><circle cx="225" cy="455" r="2.6"/><circle cx="234" cy="453" r="2.6"/>
      <ellipse cx="320" cy="460" rx="6" ry="8"/><circle cx="315" cy="451" r="2.6"/><circle cx="324" cy="449" r="2.6"/>
      <ellipse cx="400" cy="458" rx="6" ry="8"/><circle cx="395" cy="449" r="2.6"/><circle cx="404" cy="447" r="2.6"/>
      <ellipse cx="490" cy="460" rx="6" ry="8"/><circle cx="485" cy="451" r="2.6"/><circle cx="494" cy="449" r="2.6"/>
      <ellipse cx="570" cy="462" rx="6" ry="8"/><circle cx="565" cy="453" r="2.6"/><circle cx="574" cy="451" r="2.6"/>
    </g>

    <!-- small fish leaping in the inlet -->
    <g class="scn-fish">
      <ellipse cx="750" cy="452" rx="16" ry="9" fill="#ff9f4a" stroke="#1d3a4a" stroke-width="2.2"/>
      <path d="M735 452 720 443 723 452 720 461Z" fill="#ff9f4a" stroke="#1d3a4a" stroke-width="2.2" stroke-linejoin="round"/>
    </g>
    <g class="scn-splash" fill="none" stroke="#ffffff" stroke-linecap="round">
      <ellipse cx="736" cy="468" rx="11" ry="3.5" opacity=".5" stroke-width="2.2"/>
      <ellipse cx="736" cy="468" rx="18" ry="5" opacity=".3" stroke-width="2"/>
    </g>

    <!-- ── The penguin parade (background colony, generic colours) ── -->
    <g fill="#26364a" stroke="#1d3a4a" stroke-width="1.8">
      <g class="scn-waddle-mini" style="transform-origin:420px 460px; animation-delay:-.1s">
        <ellipse cx="420" cy="460" rx="11" ry="17"/>
        <ellipse cx="420" cy="463" rx="6" ry="11" fill="#ffffff" stroke="none"/>
        <path d="M414 446 420 438 426 446Z" fill="#ffb847" stroke="#1d3a4a" stroke-width="1.4"/>
      </g>
      <g class="scn-waddle-mini" style="transform-origin:465px 463px; animation-delay:-.5s">
        <ellipse cx="465" cy="463" rx="11" ry="17"/>
        <ellipse cx="465" cy="466" rx="6" ry="11" fill="#ffffff" stroke="none"/>
        <path d="M459 449 465 441 471 449Z" fill="#ffb847" stroke="#1d3a4a" stroke-width="1.4"/>
      </g>
      <g class="scn-waddle-mini" style="transform-origin:510px 460px; animation-delay:-.9s">
        <ellipse cx="510" cy="460" rx="11" ry="17"/>
        <ellipse cx="510" cy="463" rx="6" ry="11" fill="#ffffff" stroke="none"/>
        <path d="M504 446 510 438 516 446Z" fill="#ffb847" stroke="#1d3a4a" stroke-width="1.4"/>
      </g>
      <g class="scn-waddle-mini" style="transform-origin:555px 463px; animation-delay:-1.3s">
        <ellipse cx="555" cy="463" rx="11" ry="17"/>
        <ellipse cx="555" cy="466" rx="6" ry="11" fill="#ffffff" stroke="none"/>
        <path d="M549 449 555 441 561 449Z" fill="#ffb847" stroke="#1d3a4a" stroke-width="1.4"/>
      </g>
      <g class="scn-waddle-mini" style="transform-origin:600px 460px; animation-delay:-1.5s">
        <ellipse cx="600" cy="460" rx="11" ry="17"/>
        <ellipse cx="600" cy="463" rx="6" ry="11" fill="#ffffff" stroke="none"/>
        <path d="M594 446 600 438 606 446Z" fill="#ffb847" stroke="#1d3a4a" stroke-width="1.4"/>
      </g>
    </g>

    <!-- small parade drum -->
    <g class="scn-drum">
      <path d="M686 462 L686 478 Q700 486 714 478 L714 462Z" fill="#ff6f61" stroke="#1d3a4a" stroke-width="2.2"/>
      <ellipse cx="700" cy="462" rx="14" ry="7" fill="#fff0d0" stroke="#1d3a4a" stroke-width="2.2"/>
      <path d="M686 462 Q700 468 714 462" fill="none" stroke="#1d3a4a" stroke-width="1.4" opacity=".5"/>
    </g>

    <!-- ── Pebble the puffin — waddling along the ice to rejoin the
         group. Colours match ANIMAL_SVGS[2] exactly (near-black
         #1a1a2a body, bright orange #ff8820 beak AND flippers — the
         orange flippers are the easiest "this isn't a penguin" tell
         next to the colony's navy ones). ── -->
    <!-- P-collision-audit: was translate(-525,0), landing Pebble inside the
         seal rig's landing box (25%/40% bbox overlap at 375px/538px — worse
         than Snow Beach's accepted 24%/16% baseline). Shifted right toward
         the parade group (x420-600) — 0% overlap at both widths, and now
         narratively closer to "rejoining the group". -255 cleared the seal
         but left Pebble brushing the parade's first penguin (12% of her
         box); -275 clears both — still 0%/8% seal overlap at 538/375px,
         comfortably under Snow Beach's 16%/24% baseline. -->
    <g id="islandFriendSpot" transform="translate(-275,0)">
      <g class="scn-pebble">
        <ellipse cx="645" cy="476" rx="22" ry="8" fill="#ff8820" opacity=".85"/>
        <ellipse cx="645" cy="462" rx="22" ry="26" fill="#1a1a2a" stroke="#1d3a4a" stroke-width="2.4"/>
        <ellipse cx="645" cy="465" rx="13" ry="18" fill="#f0f0f0"/>
        <ellipse cx="645" cy="436" rx="16" ry="15" fill="#1a1a2a" stroke="#1d3a4a" stroke-width="2.4"/>
        <circle cx="638" cy="433" r="4.6" fill="#1a1a2a"/><circle cx="652" cy="433" r="4.6" fill="#1a1a2a"/>
        <circle cx="639.6" cy="431.4" r="1.5" fill="#fff"/><circle cx="653.6" cy="431.4" r="1.5" fill="#fff"/>
        <path d="M639 443 Q645 448 651 443 Q649 439 645 437 Q641 439 639 443Z" fill="#ff8820" stroke="#1d3a4a" stroke-width="1.6"/>
        <ellipse cx="623" cy="455" rx="7" ry="10" fill="#ff8820" stroke="#1d3a4a" stroke-width="1.8"/>
        <g class="scn-pebble-wave">
          <ellipse cx="665" cy="448" rx="7" ry="10" fill="#ff8820" stroke="#1d3a4a" stroke-width="1.8"/>
        </g>
      </g>
    </g>

  </g>
</svg>`;

const POLAR_ACADEMY_SCENE_SVG   = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-label="Polar Academy — a snowy ice-domed schoolhouse with falling snowflakes, where Miska the polar bear is stuck in a snowdrift on her way to the door" role="img">

  <!-- ════════════════════════════════════════════════════════════
       POLAR ACADEMY — mission scene background
       Sausage the Seal: Arctic Math Adventure
       Same conventions as the other islands (flat vector, no
       gradients, navy/slate outlines, viewBox 0 0 800 500). Palette
       pulled straight from worlds[5].palette (#ffffff / #8bd5ff) —
       crisp snow-and-sky-blue, distinct from every other island's
       warmer or deeper tones so far.

       The academy building (ice dome + flag + a little stack of
       slate "books" by the door) sits right-of-centre as the
       DESTINATION Miska can't reach — not where she's stuck. She's
       out front in a snowdrift instead, which both explains why
       she's stuck (buried, can't walk) and keeps her near
       #islandFriendSpot's usual left-side position so Sausage's
       swim-in distance matches every other island.

       FRIEND: #islandFriendSpot is Miska's permanent position for
       the whole mission — pinned in the snowdrift partway to the
       academy door. Sausage (a separate top-level element,
       #missionSealRig in index.html) is what swims/waddles in as
       questions are answered; see syncMissionSeal() in game.js.
       Colours match ANIMAL_SVGS[3] exactly (body #f4f0e8, eyes
       #1a2030, nose #2a1a14) so she's recognizably the same Miska
       seen on her rescue card.
       ════════════════════════════════════════════════════════════ -->

  <defs>
    <clipPath id="pa-canvas"><rect x="0" y="0" width="800" height="500"/></clipPath>
  </defs>

  <style>
    /* Snowflakes drifting down, each at a slightly different speed/
       delay so they don't fall in visible lockstep */
    .scn-flake-1 { animation: scn-fall 6s linear infinite; }
    .scn-flake-2 { animation: scn-fall 7.4s linear infinite; animation-delay: -2.4s; }
    .scn-flake-3 { animation: scn-fall 5.6s linear infinite; animation-delay: -1.1s; }
    .scn-flake-4 { animation: scn-fall 6.8s linear infinite; animation-delay: -3.6s; }
    @keyframes scn-fall {
      0%   { transform: translateY(0) rotate(0deg);   opacity: .85; }
      100% { transform: translateY(380px) rotate(70deg); opacity: .2; }
    }

    /* The academy's round windows give a faint warm pulse, like a
       lamp inside — small life/welcome cue on an otherwise empty
       building */
    .scn-window { animation: scn-window-glow 3.2s ease-in-out infinite; }
    @keyframes scn-window-glow { 0%,100% { opacity: 1; } 50% { opacity: .6; } }

    /* Miska — idle bob, same proven trick as every other friend */
    .scn-miska { transform-origin: 0px 2px; animation: scn-bob 3.6s ease-in-out infinite; }
    @keyframes scn-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }

    /* The flag on the academy roof, a light flutter */
    .scn-flag { transform-origin: 0px 0px; animation: scn-flutter 2.4s ease-in-out infinite; }
    @keyframes scn-flutter { 0%,100% { transform: scaleX(1); } 50% { transform: scaleX(.85); } }
  </style>

  <g clip-path="url(#pa-canvas)">

    <!-- ── Sky ───────────────────────────────────────────────────── -->
    <rect width="800" height="320" fill="#cdeeff"/>
    <rect y="280" width="800" height="220" fill="#eaf6ff"/>

    <!-- ── Distant snowy peaks ───────────────────────────────────── -->
    <g fill="#d8eefc">
      <path d="M380 300 L470 200 L560 300Z"/>
      <path d="M0 300 L70 220 L150 300Z"/>
    </g>
    <g fill="#bfe2f5">
      <path d="M420 300 L490 230 L570 300Z" opacity=".7"/>
      <path d="M20 300 L80 240 L160 300Z" opacity=".7"/>
    </g>

    <!-- ── The academy: an ice-domed schoolhouse ────────────────── -->
    <g transform="translate(160,0)">
      <path d="M300 300 L300 230 Q400 160 500 230 L500 300Z" fill="#eaf8ff" stroke="#7fb8d8" stroke-width="3"/>
      <rect x="300" y="280" width="200" height="60" fill="#d8eefc" stroke="#7fb8d8" stroke-width="3"/>
      <path d="M380 340 L380 290 Q400 278 420 290 L420 340Z" fill="#bfe2f5" stroke="#7fb8d8" stroke-width="2.5"/>
      <circle class="scn-window" cx="350" cy="255" r="16" fill="#8bd5ff" stroke="#7fb8d8" stroke-width="2.5"/>
      <circle class="scn-window" cx="450" cy="255" r="16" fill="#8bd5ff" stroke="#7fb8d8" stroke-width="2.5"/>
      <g fill="#eaf8ff" stroke="#9cd0ec" stroke-width="1.5">
        <path d="M305 228 L313 228 L309 248Z"/>
        <path d="M325 226 L334 226 L329 252Z"/>
        <path d="M466 226 L475 226 L470 250Z"/>
        <path d="M487 228 L495 228 L491 246Z"/>
      </g>
      <line x1="400" y1="160" x2="400" y2="130" stroke="#7fb8d8" stroke-width="3"/>
      <path class="scn-flag" d="M400 130 L430 138 L400 146Z" fill="#8bd5ff"/>
      <!-- a stack of ice-slate "books" by the door — small worldbuilding -->
      <rect x="440" y="318" width="34" height="8" rx="2" fill="#bfe2f5" stroke="#7fb8d8" stroke-width="1.5"/>
      <rect x="443" y="310" width="28" height="8" rx="2" fill="#d8eefc" stroke="#7fb8d8" stroke-width="1.5"/>
      <rect x="441" y="302" width="32" height="8" rx="2" fill="#eaf8ff" stroke="#7fb8d8" stroke-width="1.5"/>
    </g>

    <!-- ── Snowdrift floor ───────────────────────────────────────── -->
    <path d="M0,400 Q150,378 300,398 T600,396 T800,392 L800,500 L0,500Z" fill="#ffffff"/>
    <path d="M0,400 Q150,378 300,398 T600,396 T800,392" fill="none" stroke="#d4ecfa" stroke-width="3" opacity=".8"/>

    <!-- ── Small standalone icicle cluster for texture, away from
         the academy ── -->
    <g fill="#eaf8ff" stroke="#bfe2f5" stroke-width="1.5">
      <path d="M610 460 L622 460 L616 488Z"/>
      <path d="M626 458 L636 458 L631 482Z"/>
    </g>

    <!-- ── Falling snowflakes ────────────────────────────────────── -->
    <g stroke="#fff" stroke-width="2" fill="none">
      <path class="scn-flake-1" d="M120 60v16M112 68h16M115 63l10 10M125 63l-10 10"/>
      <path class="scn-flake-2" d="M540 40v14M533 47h14M536 42l8 8M544 42l-8 8"/>
      <path class="scn-flake-3" d="M700 70v16M692 78h16M695 73l10 10M705 73l-10 10"/>
      <path class="scn-flake-4" d="M260 50v12M254 56h12M256 52l8 8M262 52l-8 8"/>
    </g>

    <!-- ── MISKA — stuck in a snowdrift partway to the academy door,
         blocked by the storm. Colours match ANIMAL_SVGS[3] exactly. ── -->
    <!-- P-collision-audit: had no outer transform, landing Miska inside the
         seal rig's landing box (38%/24% bbox overlap at 538px/375px — worse
         than Snow Beach's accepted 16%/24% baseline). Shifted right toward
         the academy door (still clear of the building, which starts at
         local x460) — down to 7%/19%, both better than baseline. -->
    <g id="islandFriendSpot" transform="translate(300,0)">
      <g transform="translate(95,330)">
        <g class="scn-miska">
          <ellipse cx="0" cy="58" rx="40" ry="14" fill="#fff" opacity=".9"/>
          <ellipse cx="0" cy="2" rx="40" ry="32" fill="#f4f0e8" stroke="#d8d0c0" stroke-width="2.5"/>
          <path d="M-38 8 Q-52 5 -48 25 Q-32 28 -30 14Z" fill="#ece8e0" stroke="#d8d0c0" stroke-width="2.2"/>
          <path d="M38 8 Q52 5 48 25 Q32 28 30 14Z" fill="#ece8e0" stroke="#d8d0c0" stroke-width="2.2"/>
          <ellipse cx="0" cy="-24" rx="28" ry="24" fill="#f4f0e8" stroke="#d8d0c0" stroke-width="2.5"/>
          <ellipse cx="-14" cy="-42" rx="10" ry="9" fill="#f4f0e8" stroke="#d8d0c0" stroke-width="2.2"/>
          <ellipse cx="14" cy="-42" rx="10" ry="9" fill="#f4f0e8" stroke="#d8d0c0" stroke-width="2.2"/>
          <circle cx="-11" cy="-26" r="6" fill="#1a2030"/><circle cx="-9" cy="-28" r="2" fill="#fff"/>
          <circle cx="11" cy="-26" r="6" fill="#1a2030"/><circle cx="13" cy="-28" r="2" fill="#fff"/>
          <ellipse cx="0" cy="-15" rx="10" ry="7" fill="#e0d8c8"/>
          <ellipse cx="-1" cy="-16" rx="5" ry="3.5" fill="#2a1a14"/>
          <path d="M-8 -9 Q0 -3 8 -9" fill="none" stroke="#8a7060" stroke-width="2" stroke-linecap="round"/>
        </g>
      </g>
      <!-- the drift pinning her — drawn after Miska, low, so it visually
           buries her lower body/paws -->
      <path d="M25 392 Q60 364 95 372 Q130 364 165 392 L165 412 L25 412Z" fill="#fdfeff" stroke="#d4ecfa" stroke-width="2"/>
    </g>

  </g>
</svg>`;

const OCTOPUS_CAVE_SCENE_SVG    = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-label="Octopus Cave — an underwater grotto lit by shafts of light from above, with glowing coral, a drifting jellyfish, and Professor Octo the octopus wedged near a carved riddle-stone" role="img">

  <!-- ════════════════════════════════════════════════════════════
       OCTOPUS CAVE — mission scene background
       Sausage the Seal: Arctic Math Adventure
       Same conventions as the other islands (flat vector, no
       gradients, navy #1d3a4a outlines, viewBox 0 0 800 500) — but
       the first fully UNDERWATER scene, since this island is a cave
       grotto rather than a surface/beach/ice location. Depth comes
       from three flat water bands instead of sky+sea, plus a pair of
       translucent light shafts standing in for the "sky" beat.

       DATA FIX: worlds[4].animal now correctly points at id 9
       (Octopus, ANIMAL_SVGS[9]) instead of id 4 (Walrus) — see the
       game.js diff that added the Octopus species. Professor Octo's
       colours here are pulled directly from ANIMAL_SVGS[9] (mantle
       #35c9c0, dark tentacles #2aa89c, highlight #6fe0d4) so he
       matches his own rescue-card/town art exactly, same rule as
       every other friend. The round glasses are new here (not part
       of the small ANIMAL_SVGS icon) — a nod to his "*adjusts
       glasses*" rescue dialogue line, so the visual personality and
       the text personality reinforce each other.

       FRIEND: #islandFriendSpot is Octo's permanent position for the
       whole mission — wedged by the cave wall with one tentacle
       pinned under a fallen rock (why he's stuck, not just resting).
       Sausage (a separate top-level element, #missionSealRig in
       index.html) is what swims toward him as questions are
       answered; see syncMissionSeal() in game.js.
       ════════════════════════════════════════════════════════════ -->

  <defs>
    <clipPath id="oc-canvas"><rect x="0" y="0" width="800" height="500"/></clipPath>
  </defs>

  <style>
    /* Light shafts from the cave opening above — this island's stand-in
       for the other islands' sky/aurora beat, same slow shimmer trick */
    .scn-ray-a { animation: scn-shimmer 7s ease-in-out infinite; }
    .scn-ray-b { animation: scn-shimmer 5.4s ease-in-out infinite; animation-delay: -2s; }
    @keyframes scn-shimmer { 0%,100% { opacity: .8; } 50% { opacity: 1; } }

    /* Small fish school drifting slowly side to side, deeper in the cave */
    .scn-fish-a { animation: scn-fish-drift 5s ease-in-out infinite; }
    .scn-fish-b { animation: scn-fish-drift 4.2s ease-in-out infinite; animation-delay: -1.4s; }
    .scn-fish-c { animation: scn-fish-drift 4.6s ease-in-out infinite; animation-delay: -2.6s; }
    @keyframes scn-fish-drift { 0%,100% { transform: translateX(0); } 50% { transform: translateX(14px); } }

    /* Kelp swaying at the cave floor — same proven sway as Whale Coast */
    .scn-kelp-1 { transform-origin: 178px 500px; animation: scn-sway 3.6s ease-in-out infinite; }
    .scn-kelp-2 { transform-origin: 202px 500px; animation: scn-sway 3.1s ease-in-out infinite; animation-delay: -1s; }
    @keyframes scn-sway { 0%,100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }

    /* Bioluminescent coral and the carved riddle-stone — same soft
       pulse-glow as the song-rock/aurora beats on other islands */
    .scn-glow-halo { animation: scn-rock-glow 2.6s ease-in-out infinite; }
    .scn-glow-tip  { animation: scn-rock-pulse 2.6s ease-in-out infinite; }
    @keyframes scn-rock-glow  { 0%,100% { opacity: .18; transform: scale(1); } 50% { opacity: .4; transform: scale(1.3); } }
    @keyframes scn-rock-pulse { 0%,100% { opacity: .7; } 50% { opacity: 1; } }

    /* Jellyfish — bell pulses, tentacles trail behind. Origins are in
       the LOCAL coordinate space of each path (this group already
       sits inside its own translate(660,210) wrapper) — each tentacle
       pivots from where it actually meets the bell. */
    .scn-jelly-bell { transform-origin: 0px 0px;   animation: scn-pulse 2.2s ease-in-out infinite; }
    .scn-jelly-t1 { transform-origin: -14px 0px; animation: scn-sway 2.6s ease-in-out infinite; }
    .scn-jelly-t2 { transform-origin: 0px 0px;   animation: scn-sway 2.9s ease-in-out infinite; animation-delay: -.9s; }
    .scn-jelly-t3 { transform-origin: 14px 0px;  animation: scn-sway 2.4s ease-in-out infinite; animation-delay: -.4s; }
    @keyframes scn-pulse { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(.82); } }

    /* Bubbles rising from the cave floor, fading as they go */
    .scn-bubble-1 { animation: scn-bubble-rise 3.6s ease-in infinite; }
    .scn-bubble-2 { animation: scn-bubble-rise 4.2s ease-in infinite; animation-delay: -1.4s; }
    .scn-bubble-3 { animation: scn-bubble-rise 3s   ease-in infinite; animation-delay: -.7s; }
    .scn-bubble-4 { animation: scn-bubble-rise 4.6s ease-in infinite; animation-delay: -2.3s; }
    .scn-bubble-5 { animation: scn-bubble-rise 3.3s ease-in infinite; animation-delay: -1.9s; }
    @keyframes scn-bubble-rise {
      0%   { opacity: 0; transform: translateY(0) scale(.7); }
      12%  { opacity: .6; }
      85%  { opacity: .15; }
      100% { opacity: 0; transform: translateY(-90px) scale(1.1); }
    }

    /* Professor Octo — idle bob, plus one tentacle giving a slow
       thoughtful curl (his "thinking it over" tell) */
    .scn-octo         { transform-origin: 0px 32px;  animation: scn-bob 3.4s ease-in-out infinite; }
    .scn-octo-tentacle{ transform-origin: 26px 52px; animation: scn-think 3.8s ease-in-out infinite; }
    @keyframes scn-bob   { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
    @keyframes scn-think { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(10deg); } }
  </style>

  <g clip-path="url(#oc-canvas)">

    <!-- ── Water depth bands — darkest at the floor, lightest near
         the cave opening, standing in for the sky/sea split the
         surface islands use ── -->
    <rect x="0" y="0"   width="800" height="500" fill="#163f4d"/>
    <rect x="0" y="0"   width="800" height="190" fill="#2f6f7a"/>
    <rect x="0" y="150" width="800" height="170" fill="#225a68"/>

    <!-- ── Light shafts from the cave opening above ─────────────── -->
    <g fill="#f4e8ff">
      <path class="scn-ray-a" d="M460 0 L620 500 L520 500 L420 0Z" opacity=".16"/>
      <path class="scn-ray-b" d="M510 0 L600 500 L530 500 L470 0Z" opacity=".16"/>
    </g>
    <path d="M440 0 L560 500 L500 500 L410 0Z" fill="#ffffff" opacity=".1"/>

    <!-- ── Cave walls framing both sides, plus a few ceiling
         stalactites ── -->
    <g fill="#2c2440" stroke="#1d3a4a" stroke-width="3" stroke-linejoin="round">
      <path d="M0,0 L0,500 L130,500 Q150,360 110,260 Q150,170 95,70 Q120,30 70,0Z"/>
      <path d="M800,0 L800,500 L660,500 Q645,380 690,290 Q650,190 705,90 Q675,40 730,0Z"/>
    </g>
    <g fill="#2c2440" stroke="#1d3a4a" stroke-width="2.5" stroke-linejoin="round">
      <path d="M260,0 L284,0 L272,58Z"/>
      <path d="M340,0 L358,0 L349,40Z"/>
      <path d="M540,0 L562,0 L551,46Z"/>
    </g>

    <!-- ── Small fish school drifting deeper in the cave ────────── -->
    <g fill="#bfe8e0" stroke="#1d3a4a" stroke-width="2">
      <g class="scn-fish-a"><ellipse cx="300" cy="130" rx="11" ry="6"/><path d="M291 130 280 124 283 130 280 136Z"/><circle cx="307" cy="128" r="1.3" fill="#1d3a4a"/></g>
      <g class="scn-fish-b"><ellipse cx="330" cy="148" rx="9" ry="5"/><path d="M323 148 314 143 316 148 314 153Z"/><circle cx="336" cy="146.5" r="1.1" fill="#1d3a4a"/></g>
      <g class="scn-fish-c"><ellipse cx="270" cy="158" rx="8" ry="4.5"/><path d="M264 158 256 154 258 158 256 162Z"/><circle cx="275" cy="157" r="1" fill="#1d3a4a"/></g>
    </g>

    <!-- ── Kelp at the cave floor ────────────────────────────────── -->
    <g fill="#2a9c88" stroke="#1d3a4a" stroke-width="1.8">
      <path class="scn-kelp-1" d="M170 500 Q158 450 178 404 Q192 450 182 500Z"/>
      <path class="scn-kelp-2" d="M190 500 Q182 442 202 398 Q210 446 200 500Z"/>
    </g>

    <!-- ── Bioluminescent coral cluster ──────────────────────────── -->
    <g>
      <circle class="scn-glow-halo" cx="565" cy="438" r="22" fill="#9ce8d8"/>
      <path d="M556 460 Q553 432 565 414 Q577 432 574 460Z" fill="#35c9c0"/>
      <path d="M546 460 Q546 438 556 424 Q564 440 562 460Z" fill="#2aa89c"/>
      <path d="M576 460 Q578 440 569 426 Q561 440 564 460Z" fill="#2aa89c"/>
      <circle class="scn-glow-tip" cx="565" cy="416" r="4" fill="#d8f8f0"/>
    </g>

    <!-- ── Carved riddle-stone, lit by the shaft above — a nod to
         "Solve Professor Octo's riddles" ── -->
    <g>
      <ellipse cx="430" cy="476" rx="60" ry="22" fill="#1a3540" stroke="#1d3a4a" stroke-width="2.6"/>
      <g class="scn-glow-tip" stroke="#bdf6ec" stroke-width="2.4" fill="none" stroke-linecap="round">
        <circle cx="402" cy="470" r="8"/>
        <path d="M425 462 Q436 466 432 476 Q428 484 418 480 Q412 474 420 466"/>
        <path d="M450 478 L458 470 M450 478 L458 486"/>
      </g>
    </g>

    <!-- ── Jellyfish drifting ────────────────────────────────────── -->
    <g transform="translate(660,210)" opacity=".6">
      <path class="scn-jelly-bell" d="M-22 0 Q-22 -20 0 -20 Q22 -20 22 0Z" fill="#d8b8f8"/>
      <path class="scn-jelly-t1" d="M-14 0 Q-12 22 -16 40" fill="none" stroke="#d8b8f8" stroke-width="2.5" stroke-linecap="round"/>
      <path class="scn-jelly-t2" d="M0 0 Q2 24 -2 44" fill="none" stroke="#d8b8f8" stroke-width="2.5" stroke-linecap="round"/>
      <path class="scn-jelly-t3" d="M14 0 Q16 20 12 38" fill="none" stroke="#d8b8f8" stroke-width="2.5" stroke-linecap="round"/>
    </g>

    <!-- ── Bubbles rising from the floor ─────────────────────────── -->
    <g fill="#cdf3ff">
      <circle class="scn-bubble-1" cx="500" cy="420" r="5"/>
      <circle class="scn-bubble-2" cx="515" cy="380" r="3.5"/>
      <circle class="scn-bubble-3" cx="490" cy="340" r="4"/>
      <circle class="scn-bubble-4" cx="160" cy="300" r="4.5"/>
      <circle class="scn-bubble-5" cx="700" cy="350" r="4"/>
    </g>

    <!-- ── Cave floor ────────────────────────────────────────────── -->
    <path d="M0,460 Q120,440 240,458 T480,458 T720,452 L800,460 L800,500 L0,500Z" fill="#10303c"/>

    <!-- ── Professor Octo the octopus — wedged by the wall, colours
         match ANIMAL_SVGS[9] exactly (mantle #35c9c0, dark tentacles
         #2aa89c, highlight #6fe0d4) so he's recognizably the same
         Octo seen on his rescue card. Round glasses are this scene's
         own touch, tying back to his "*adjusts glasses*" line. ── -->
    <!-- P-collision-audit: had no outer transform, landing Octo inside the
         seal rig's landing box (40% bbox overlap at 538px — worse than Snow
         Beach's accepted 16% baseline). Shifted right, clear of the
         riddle-stone (x370-490 local) and kelp (x170-210) — 0% overlap at
         both 375/538px widths. -->
    <g id="islandFriendSpot" transform="translate(300,0)">
      <g transform="translate(95,330)">
        <g class="scn-octo">
          <path d="M-30 50 Q-44 60 -40 76 Q-32 84 -24 74 Q-18 62 -26 52Z" fill="#2aa89c"/>
          <g class="scn-octo-tentacle">
            <path d="M30 50 Q44 60 40 76 Q32 84 24 74 Q18 62 26 52Z" fill="#2aa89c"/>
          </g>
          <ellipse cx="0" cy="32" rx="34" ry="30" fill="#35c9c0" stroke="#1d3a4a" stroke-width="3"/>
          <ellipse cx="-10" cy="16" rx="17" ry="13" fill="#6fe0d4" opacity=".55"/>
          <path d="M-16 56 Q-24 70 -18 84 Q-10 88 -7 76 Q-6 64 -12 56Z" fill="#35c9c0" stroke="#1d3a4a" stroke-width="2.6"/>
          <path d="M16 56 Q24 70 18 84 Q10 88 7 76 Q6 64 12 56Z" fill="#35c9c0" stroke="#1d3a4a" stroke-width="2.6"/>
          <circle cx="-12" cy="28" r="7.5" fill="#1a2030"/><circle cx="-9.8" cy="25.8" r="2.3" fill="#fff"/>
          <circle cx="12" cy="28" r="7.5" fill="#1a2030"/><circle cx="14.2" cy="25.8" r="2.3" fill="#fff"/>
          <g fill="none" stroke="#eafdff" stroke-width="2.2" opacity=".9">
            <circle cx="-12" cy="28" r="11"/><circle cx="12" cy="28" r="11"/><line x1="-1" y1="28" x2="1" y2="28"/>
          </g>
          <path d="M-9 42 Q0 48 9 42" fill="none" stroke="#1a8a80" stroke-width="2.2" stroke-linecap="round"/>
        </g>
      </g>
      <!-- the rock pinning him, deliberately OUTSIDE .scn-octo so it
           stays put on the floor while he bobs -->
      <g stroke="#1a3540" stroke-width="1.6" opacity=".5">
        <ellipse cx="135" cy="412" rx="16" ry="11" fill="#22404c" stroke="#1d3a4a" stroke-width="2.5"/>
        <line x1="125" y1="408" x2="140" y2="406"/>
      </g>
    </g>

  </g>
</svg>`;

const NORTHERN_KINGDOM_SCENE_SVG = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-label="Northern Kingdom — a crowned ice castle on a rise under a violet aurora, with a loaded supply sled on the road and Nova the narwhal beached on the snow beside it" role="img">

  <!-- ════════════════════════════════════════════════════════════
       NORTHERN KINGDOM — mission scene background
       Sausage the Seal: Arctic Math Adventure
       Same conventions as the other islands (flat vector, no
       gradients, navy/slate outlines, viewBox 0 0 800 500). Palette
       pulled straight from worlds[6].palette (#ffe5ee / #b78cff) —
       rose-and-violet royal twilight, the only purple island.

       The castle sits right-of-centre as the DESTINATION the
       supplies have to reach, matching worlds[6].subtitle ("Carry
       supplies to the castle"). The loaded sled is stalled on the
       road below it, which is the problem Sausage turns up to fix.

       FRIEND: #islandFriendSpot is Nova's permanent position for the
       whole mission — beached on the snow left of the castle and
       clear of the seal rig's landing box, which is both why she
       needs rescuing and what keeps her readable. Colours and
       silhouette match ANIMAL_SVGS[6] (body #7868c8, belly #a898e8,
       tusk #e0d0f8, eye #1a2030) so she is recognizably the same
       Nova from her rescue card.
       ════════════════════════════════════════════════════════════ -->

  <defs>
    <clipPath id="nk-canvas"><rect x="0" y="0" width="800" height="500"/></clipPath>
  </defs>

  <style>
    /* Aurora curtains over the castle — slow, offset drifts so the sky
       never reads as a static backdrop */
    .nk-aurora-1 { animation: nk-drift 11s ease-in-out infinite; }
    .nk-aurora-2 { animation: nk-drift 14s ease-in-out infinite; animation-delay: -4s; }
    .nk-aurora-3 { animation: nk-drift 9s  ease-in-out infinite; animation-delay: -7s; }
    @keyframes nk-drift {
      0%,100% { transform: translateX(0) scaleY(1);    opacity: .55; }
      50%     { transform: translateX(26px) scaleY(1.12); opacity: .8; }
    }

    /* Castle windows lit from inside — the kingdom is awake and waiting */
    .nk-window { animation: nk-lamp 3.6s ease-in-out infinite; }
    .nk-window-b { animation: nk-lamp 3.6s ease-in-out infinite; animation-delay: -1.8s; }
    @keyframes nk-lamp { 0%,100% { opacity: 1; } 50% { opacity: .55; } }

    /* Pennants on the towers */
    .nk-pennant   { transform-origin: 0px 0px; animation: nk-flutter 2.2s ease-in-out infinite; }
    .nk-pennant-b { transform-origin: 0px 0px; animation: nk-flutter 2.2s ease-in-out infinite; animation-delay: -1.1s; }
    @keyframes nk-flutter { 0%,100% { transform: scaleX(1); } 50% { transform: scaleX(.82); } }

    /* Nova — idle bob, same proven trick as every other friend */
    .nk-nova { transform-origin: 0px 2px; animation: nk-bob 3.8s ease-in-out infinite; }
    @keyframes nk-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }


    /* The crown finial above the keep gives a slow royal glint */
    .nk-crown { animation: nk-glint 4.2s ease-in-out infinite; }
    @keyframes nk-glint { 0%,100% { opacity: .85; } 50% { opacity: 1; } }
  </style>

  <g clip-path="url(#nk-canvas)">

    <!-- ── Twilight sky ──────────────────────────────────────────── -->
    <rect width="800" height="330" fill="#c9aee8"/>
    <rect y="200" width="800" height="140" fill="#e2cdf4"/>
    <rect y="290" width="800" height="60" fill="#ffe5ee" opacity=".7"/>

    <!-- ── Stars ─────────────────────────────────────────────────── -->
    <g fill="#fff6fb">
      <circle cx="70"  cy="52"  r="2.5" opacity=".9"/>
      <circle cx="180" cy="90"  r="2"   opacity=".7"/>
      <circle cx="300" cy="44"  r="2.2" opacity=".85"/>
      <circle cx="470" cy="78"  r="2"   opacity=".6"/>
      <circle cx="620" cy="40"  r="2.6" opacity=".9"/>
      <circle cx="720" cy="96"  r="2"   opacity=".7"/>
      <circle cx="392" cy="120" r="1.8" opacity=".55"/>
    </g>

    <!-- ── Aurora curtains ───────────────────────────────────────── -->
    <g fill="none" stroke-linecap="round">
      <path class="nk-aurora-1" d="M-40 150 Q180 96 400 142 T860 116" stroke="#ffffff" stroke-width="18" opacity=".45"/>
      <path class="nk-aurora-2" d="M-40 194 Q220 142 460 186 T860 158" stroke="#ffe5ee" stroke-width="12" opacity=".5"/>
      <path class="nk-aurora-3" d="M-40 116 Q240 72 520 108 T860 84"   stroke="#8be0d8" stroke-width="10" opacity=".35"/>
    </g>

    <!-- ── Distant peaks ─────────────────────────────────────────── -->
    <g fill="#b193dd">
      <path d="M0 340 L90 246 L184 340Z"/>
      <path d="M636 340 L714 262 L800 340Z"/>
    </g>
    <g fill="#c9b0ea" opacity=".9">
      <path d="M120 340 L196 272 L276 340Z"/>
      <path d="M560 340 L628 284 L700 340Z"/>
    </g>

    <!-- ── The castle on its rise, right-of-centre ───────────────── -->
    <g transform="translate(500,0)">
      <!-- rise the castle stands on -->
      <path d="M-60 372 Q60 316 190 340 Q250 352 268 376 L268 400 L-60 400Z" fill="#e6dcf6" stroke="#c6b2e6" stroke-width="2.5"/>

      <!-- keep -->
      <rect x="34" y="196" width="118" height="150" rx="6" fill="#efe6fb" stroke="#a98cd8" stroke-width="3"/>
      <path d="M34 200 L34 176 L52 190 L70 176 L88 190 L106 176 L124 190 L142 176 L152 190 L152 200Z" fill="#dcc9f4" stroke="#a98cd8" stroke-width="2.5"/>
      <!-- side towers -->
      <rect x="-6" y="228" width="44" height="118" rx="5" fill="#e6dcf6" stroke="#a98cd8" stroke-width="3"/>
      <rect x="148" y="228" width="44" height="118" rx="5" fill="#e6dcf6" stroke="#a98cd8" stroke-width="3"/>
      <path d="M-6 232 L-6 212 L6 222 L18 212 L30 222 L38 212 L38 232Z" fill="#dcc9f4" stroke="#a98cd8" stroke-width="2.5"/>
      <path d="M148 232 L148 212 L160 222 L172 212 L184 222 L192 212 L192 232Z" fill="#dcc9f4" stroke="#a98cd8" stroke-width="2.5"/>
      <!-- gate -->
      <path d="M74 346 L74 296 Q93 278 112 296 L112 346Z" fill="#8f6fc4" stroke="#6f4fa4" stroke-width="2.5"/>
      <!-- lit windows -->
      <circle class="nk-window"   cx="62"  cy="240" r="11" fill="#ffe5ee" stroke="#a98cd8" stroke-width="2.5"/>
      <circle class="nk-window-b" cx="124" cy="240" r="11" fill="#ffe5ee" stroke="#a98cd8" stroke-width="2.5"/>
      <rect class="nk-window-b" x="10" y="262" width="16" height="26" rx="7" fill="#ffe5ee" stroke="#a98cd8" stroke-width="2"/>
      <rect class="nk-window"   x="164" y="262" width="16" height="26" rx="7" fill="#ffe5ee" stroke="#a98cd8" stroke-width="2"/>
      <!-- crown finial over the keep -->
      <g class="nk-crown" transform="translate(93,150)">
        <path d="M-26 22 L-26 -2 L-13 10 L0 -8 L13 10 L26 -2 L26 22Z" fill="#ffd45a" stroke="#e0a828" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="0" cy="-13" r="4" fill="#ff9dc0"/>
      </g>
      <!-- pennants -->
      <line x1="16" y1="212" x2="16" y2="182" stroke="#a98cd8" stroke-width="3"/>
      <path class="nk-pennant" d="M16 182 L46 191 L16 200Z" fill="#ff9dc0"/>
      <line x1="170" y1="212" x2="170" y2="182" stroke="#a98cd8" stroke-width="3"/>
      <path class="nk-pennant-b" d="M170 182 L200 191 L170 200Z" fill="#8be0d8"/>
    </g>

    <!-- ── Snow ground ───────────────────────────────────────────── -->
    <path d="M0,398 Q160,378 320,396 T640,392 T800,386 L800,500 L0,500Z" fill="#f6eefc"/>
    <path d="M0,398 Q160,378 320,396 T640,392 T800,386" fill="none" stroke="#d9c9ee" stroke-width="3" opacity=".85"/>

    <!-- ── The supply road up to the gate ────────────────────────── -->
    <path d="M300 486 Q460 452 592 400" fill="none" stroke="#e6dcf6" stroke-width="16" stroke-linecap="round" opacity=".75"/>
    <path d="M300 486 Q460 452 592 400" fill="none" stroke="#cbb6e8" stroke-width="2.5" stroke-dasharray="14 16" stroke-linecap="round" opacity=".8"/>

    <!-- ── The stalled supply sled — the mission, in one prop ────── -->
    <g transform="translate(150,404)">
      <rect x="-6"  y="-42" width="44" height="30" rx="4" fill="#e2b98c" stroke="#b98f5e" stroke-width="2.5"/>
      <rect x="38"  y="-34" width="36" height="22" rx="4" fill="#d8a97a" stroke="#b98f5e" stroke-width="2.5"/>
      <rect x="8"   y="-64" width="32" height="24" rx="4" fill="#eecfa6" stroke="#b98f5e" stroke-width="2.5"/>
      <line x1="-6" y1="-27" x2="38" y2="-27" stroke="#b98f5e" stroke-width="2"/>
      <line x1="8"  y1="-52" x2="40" y2="-52" stroke="#b98f5e" stroke-width="2"/>
      <rect x="-14" y="-12" width="96" height="9" rx="4" fill="#a98cd8" stroke="#7f63ae" stroke-width="2.5"/>
      <path d="M-14 -3 L-24 8 M82 -3 L92 8" stroke="#7f63ae" stroke-width="3" stroke-linecap="round"/>
      <path d="M-26 8 L94 8" stroke="#7f63ae" stroke-width="4" stroke-linecap="round"/>
    </g>

    <!-- ── Banner poles lining the road ──────────────────────────── -->
    <g stroke="#a98cd8" stroke-width="3" stroke-linecap="round">
      <line x1="286" y1="440" x2="286" y2="386"/>
      <line x1="438" y1="424" x2="438" y2="372"/>
    </g>
    <path class="nk-pennant"   d="M286 386 L316 395 L286 404Z" fill="#ffd45a"/>
    <path class="nk-pennant-b" d="M438 372 L468 381 L438 390Z" fill="#ff9dc0"/>

    <!-- ── NOVA — beached on the ice, which is both why she needs rescuing
         and what keeps her readable. She was previously drawn in a pool of
         open water, but a small flat-coloured ellipse at this scale reads as
         a purple stain on the snow rather than as water. Silhouette follows
         ANIMAL_SVGS[6] so she is the same Nova as on her rescue card: long
         body, tail fluke right, eye and spiral tusk left. ── -->
    <g id="islandFriendSpot" transform="translate(300,0)">
      <g transform="translate(64,398) scale(1.3)">
        <!-- contact shadow, so she sits ON the snow instead of hovering -->
        <ellipse cx="0" cy="26" rx="48" ry="9" fill="#a98cd8" opacity=".28"/>
        <g class="nk-nova">
          <ellipse cx="0" cy="2" rx="40" ry="23" fill="#7868c8"/>
          <ellipse cx="-4" cy="8" rx="28" ry="12" fill="#a898e8" opacity=".45"/>
          <!-- tail fluke -->
          <path d="M38 2 Q54 -10 58 2 Q54 14 38 2Z" fill="#7868c8"/>
          <path d="M40 -3 Q50 -8 49 2Z" fill="#5848a8"/>
          <path d="M40 7  Q50 12 49 2Z" fill="#5848a8"/>
          <!-- eye + smile -->
          <circle cx="-26" cy="-4" r="7" fill="#1a2030"/><circle cx="-23.5" cy="-6.5" r="2.5" fill="#fff"/>
          <path d="M-38 6 Q-31 11 -22 8" fill="none" stroke="#5848a8" stroke-width="2.2" stroke-linecap="round"/>
          <!-- the spiral tusk: the one feature that says narwhal, so it is
               drawn long and angled up where nothing overlaps it -->
          <path d="M-40 -6 Q-56 -26 -72 -50 Q-66 -56 -61 -49 Q-48 -26 -34 -8Z" fill="#e0d0f8"/>
          <path d="M-40 -6 L-72 -50" fill="none" stroke="#c0b0e0" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M-50 -19 L-45 -24 M-58 -30 L-53 -35 M-65 -41 L-60 -45" stroke="#c0b0e0" stroke-width="1.3" stroke-linecap="round"/>
        </g>
      </g>
    </g>

  </g>
</svg>`;

const ARCTIC_CHAMPION_SCENE_SVG = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-label="Arctic Champion — a golden dawn over the Guardian's podium, ringed with bunting and rising stars, where Tumble the sea otter sits on the ice holding a champion's shell" role="img">

  <!-- ════════════════════════════════════════════════════════════
       ARCTIC CHAMPION — mission scene background
       Sausage the Seal: Arctic Math Adventure
       Same conventions as the other islands (flat vector, no
       gradients, navy/slate outlines, viewBox 0 0 800 500). Palette
       pulled straight from worlds[7].palette (#fff8b8 / #2dd6a6) —
       gold-and-green, the warmest sky in the game, because this is
       the campaign finale and it should not look like another cold
       island.

       The Guardian's podium sits right-of-centre as the DESTINATION,
       matching worlds[7].subtitle ("Become Guardian of the Arctic")
       and the Guardian ceremony that completeMission() fires when
       this island's fifth mission lands. Bunting, sunburst rays and
       rising stars carry the "final celebration" read.

       FRIEND: #islandFriendSpot is Tumble's permanent position for
       the whole mission — sitting up on the ice holding the
       champion's shell he is waiting to hand over. Drawn FRONT-ON,
       pose for pose with ANIMAL_SVGS[8] (body #5c3a28, head #7a5038,
       muzzle #c8a080, eye #1a2030), because that is the picture the
       child already met on his rescue card.
       ════════════════════════════════════════════════════════════ -->

  <defs>
    <clipPath id="ac-canvas"><rect x="0" y="0" width="800" height="500"/></clipPath>
  </defs>

  <style>
    /* Sunburst behind the podium — a very slow turn, so the finale sky
       reads as alive without ever pulling the eye off the problem text */
    .ac-rays { transform-origin: 596px 300px; animation: ac-turn 48s linear infinite; }
    @keyframes ac-turn { to { transform: rotate(360deg); } }

    /* Stars rising toward the podium */
    .ac-star-1 { animation: ac-rise 5.2s ease-in-out infinite; }
    .ac-star-2 { animation: ac-rise 6.4s ease-in-out infinite; animation-delay: -2.1s; }
    .ac-star-3 { animation: ac-rise 4.6s ease-in-out infinite; animation-delay: -3.4s; }
    .ac-star-4 { animation: ac-rise 7s   ease-in-out infinite; animation-delay: -1.2s; }
    @keyframes ac-rise {
      0%   { transform: translateY(10px) scale(.8); opacity: .25; }
      50%  { transform: translateY(-16px) scale(1); opacity: .95; }
      100% { transform: translateY(-42px) scale(.8); opacity: 0; }
    }

    /* The Guardian's star on the podium — a steady champion's pulse */
    .ac-trophy { transform-origin: 0px 0px; animation: ac-pulse 3s ease-in-out infinite; }
    @keyframes ac-pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.08); } }

    /* Bunting */
    .ac-bunting   { transform-origin: 0px 0px; animation: ac-sway 3.2s ease-in-out infinite; }
    .ac-bunting-b { transform-origin: 0px 0px; animation: ac-sway 3.2s ease-in-out infinite; animation-delay: -1.6s; }
    @keyframes ac-sway { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(5deg); } }

    /* Tumble — floating bob, a touch slower than the land friends so he
       reads as riding the swell rather than hopping */
    .ac-tumble { transform-origin: 0px 2px; animation: ac-float 4.4s ease-in-out infinite; }
    @keyframes ac-float {
      0%,100% { transform: translateY(0) rotate(-1.5deg); }
      50%     { transform: translateY(-5px) rotate(1.5deg); }
    }
  </style>

  <g clip-path="url(#ac-canvas)">

    <!-- ── Golden dawn sky ───────────────────────────────────────── -->
    <rect width="800" height="340" fill="#ffeaa0"/>
    <rect y="150" width="800" height="190" fill="#fff8b8"/>
    <rect y="280" width="800" height="70" fill="#d8f4dc"/>

    <!-- ── Sunburst behind the podium ────────────────────────────── -->
    <g class="ac-rays" fill="#ffd45a" opacity=".38">
      <path d="M596 300 L520 -20 L672 -20Z"/>
      <path d="M596 300 L300 120 L340 -10Z"/>
      <path d="M596 300 L880 130 L850 -10Z"/>
      <path d="M596 300 L250 340 L250 250Z"/>
      <path d="M596 300 L940 340 L940 250Z"/>
    </g>

    <!-- ── Distant green-lit peaks ───────────────────────────────── -->
    <g fill="#9fe3c4">
      <path d="M0 348 L96 250 L196 348Z"/>
      <path d="M600 348 L700 244 L800 348Z"/>
    </g>
    <g fill="#6fd3ae" opacity=".85">
      <path d="M120 348 L206 276 L296 348Z"/>
      <path d="M486 348 L566 286 L648 348Z"/>
    </g>

    <!-- ── The Guardian's podium, right-of-centre ────────────────── -->
    <g transform="translate(596,0)">
      <!-- tiered ice steps -->
      <rect x="-96" y="356" width="192" height="34" rx="6" fill="#dff6ec" stroke="#7fc9ab" stroke-width="3"/>
      <rect x="-74" y="322" width="148" height="36" rx="6" fill="#eafbf4" stroke="#7fc9ab" stroke-width="3"/>
      <rect x="-52" y="286" width="104" height="38" rx="6" fill="#f6fffb" stroke="#7fc9ab" stroke-width="3"/>
      <!-- pedestal column -->
      <rect x="-24" y="206" width="48" height="82" rx="5" fill="#eafbf4" stroke="#7fc9ab" stroke-width="3"/>
      <rect x="-38" y="194" width="76" height="16" rx="5" fill="#dff6ec" stroke="#7fc9ab" stroke-width="3"/>
      <!-- the Guardian's star, waiting to be claimed -->
      <g transform="translate(0,150)">
        <g class="ac-trophy">
          <path d="M0 -34 L11 -11 L36 -8 L18 9 L23 34 L0 22 L-23 34 L-18 9 L-36 -8 L-11 -11Z"
                fill="#ffd45a" stroke="#e0a828" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="0" cy="0" r="8" fill="#fff8b8"/>
        </g>
      </g>
      <line x1="0" y1="180" x2="0" y2="194" stroke="#7fc9ab" stroke-width="3"/>
      <!-- step numbers as tiny laurel ticks, purely decorative -->
      <g fill="#7fc9ab">
        <circle cx="-70" cy="373" r="3"/><circle cx="70" cy="373" r="3"/>
        <circle cx="-52" cy="340" r="3"/><circle cx="52" cy="340" r="3"/>
      </g>
    </g>

    <!-- ── Bunting strung across the top of the scene ────────────── -->
    <path d="M-10 74 Q200 140 400 92 T810 116" fill="none" stroke="#2dd6a6" stroke-width="3"/>
    <g>
      <path class="ac-bunting"   d="M110 108 L134 108 L122 136Z" fill="#ff9dc0"/>
      <path class="ac-bunting-b" d="M196 124 L220 124 L208 152Z" fill="#ffd45a"/>
      <path class="ac-bunting"   d="M284 124 L308 124 L296 152Z" fill="#8be0d8"/>
      <path class="ac-bunting-b" d="M372 100 L396 100 L384 128Z" fill="#ff9dc0"/>
      <path class="ac-bunting"   d="M472 92  L496 92  L484 120Z" fill="#ffd45a"/>
      <path class="ac-bunting-b" d="M584 100 L608 100 L596 128Z" fill="#8be0d8"/>
      <path class="ac-bunting"   d="M692 110 L716 110 L704 138Z" fill="#ff9dc0"/>
    </g>

    <!-- ── Rising stars ──────────────────────────────────────────── -->
    <g fill="#ffd45a">
      <path class="ac-star-1" d="M150 250 L156 264 L171 266 L160 276 L163 291 L150 284 L137 291 L140 276 L129 266 L144 264Z" opacity=".9"/>
      <path class="ac-star-2" d="M330 210 L335 221 L347 223 L338 231 L340 243 L330 237 L320 243 L322 231 L313 223 L325 221Z" opacity=".8"/>
      <path class="ac-star-3" d="M700 230 L705 241 L717 243 L708 251 L710 263 L700 257 L690 263 L692 251 L683 243 L695 241Z" opacity=".85"/>
      <path class="ac-star-4" d="M446 178 L450 187 L460 188 L453 195 L455 205 L446 200 L437 205 L439 195 L432 188 L442 187Z" opacity=".75"/>
    </g>

    <!-- ── Snow ground ───────────────────────────────────────────── -->
    <path d="M0,402 Q170,380 340,398 T660,394 T800,388 L800,500 L0,500Z" fill="#f4fffa"/>
    <path d="M0,402 Q170,380 340,398 T660,394 T800,388" fill="none" stroke="#c7ead9" stroke-width="3" opacity=".9"/>

    <!-- ── A path of pressed snow leading to the steps ───────────── -->
    <path d="M300 490 Q440 456 500 412" fill="none" stroke="#e4f7ee" stroke-width="18" stroke-linecap="round" opacity=".8"/>
    <path d="M300 490 Q440 456 500 412" fill="none" stroke="#a9dfc7" stroke-width="2.5" stroke-dasharray="14 16" stroke-linecap="round" opacity=".75"/>

    <!-- ── TUMBLE — sitting up on the ice holding the champion\'s shell.
         Drawn FRONT-ON to match ANIMAL_SVGS[8] pose for pose, because that
         is the picture the child already met on his rescue card; the earlier
         side-on floating pose was unrecognisable at this size (play-testers
         read it as a bear). The open-water lead is gone for the same reason
         Nova\'s pool is: a small flat ellipse reads as a green stain. ── -->
    <g id="islandFriendSpot" transform="translate(290,0)">
      <g transform="translate(64,392) scale(1.22)">
        <!-- contact shadow -->
        <ellipse cx="0" cy="36" rx="44" ry="9" fill="#2a9c86" opacity=".22"/>
        <g class="ac-tumble">
          <!-- body + the two dark paws, exactly as on the rescue card -->
          <ellipse cx="0" cy="8" rx="36" ry="28" fill="#5c3a28"/>
          <path d="M-35 16 Q-48 18 -44 32 Q-30 34 -28 20Z" fill="#4c2a18"/>
          <path d="M35 16 Q48 18 44 32 Q30 34 28 20Z" fill="#4c2a18"/>
          <!-- head -->
          <ellipse cx="0" cy="-14" rx="24" ry="20" fill="#7a5038"/>
          <ellipse cx="-20" cy="-28" rx="6.5" ry="6" fill="#5c3a28"/>
          <ellipse cx="20" cy="-28" rx="6.5" ry="6" fill="#5c3a28"/>
          <ellipse cx="0" cy="-11" rx="15" ry="12" fill="#c8a080"/>
          <circle cx="-11" cy="-17" r="6" fill="#1a2030"/><circle cx="-9" cy="-19" r="2.2" fill="#fff"/>
          <circle cx="11" cy="-17" r="6" fill="#1a2030"/><circle cx="13" cy="-19" r="2.2" fill="#fff"/>
          <ellipse cx="0" cy="-6" rx="7" ry="4.5" fill="#3a2018"/>
          <path d="M-7 -1 Q0 4 7 -1" fill="none" stroke="#3a2018" stroke-width="2" stroke-linecap="round"/>
          <!-- whiskers — the cue that separates an otter from a bear cub -->
          <g stroke="#e8d8c8" stroke-width="1.6" stroke-linecap="round" opacity=".9">
            <path d="M-15 -8 L-30 -11 M-15 -5 L-30 -4 M15 -8 L30 -11 M15 -5 L30 -4"/>
          </g>
          <!-- the champion\'s shell, held on his belly the way the card shows -->
          <g transform="translate(0,16)">
            <path d="M0 8 Q-16 4 -13 -8 Q0 -18 13 -8 Q16 4 0 8Z" fill="#ffe0ea" stroke="#e0a8bc" stroke-width="2.2"/>
            <path d="M0 8 L-7 -10 M0 8 L0 -13 M0 8 L7 -10" stroke="#e0a8bc" stroke-width="1.5" stroke-linecap="round"/>
          </g>
        </g>
      </g>
    </g>

  </g>
</svg>`;

const ISLAND_SCENES = {
  0: SNOW_BEACH_SCENE_SVG,      // Snow Beach      — Pip,      stranded near driftwood
  1: FISH_BAY_SCENE_SVG,        // Fish Bay        — Nori,     stranded near the lighthouse
  2: WHALE_COAST_SCENE_SVG,     // Whale Coast     — Bluebell, stranded out in the open sea
  3: PENGUIN_ISLANDS_SCENE_SVG, // Penguin Islands — Pebble,   stranded, isolated on the ice
  4: OCTOPUS_CAVE_SCENE_SVG,    // Octopus Cave    — Professor Octo, wedged by the wall, tentacle pinned under a rock
  5: POLAR_ACADEMY_SCENE_SVG,   // Polar Academy   — Miska,    stuck in a snowdrift on the way to the schoolhouse
  6: NORTHERN_KINGDOM_SCENE_SVG,// Northern Kingdom— Nova,     waiting in a cracked ice pool below the castle road
  7: ARCTIC_CHAMPION_SCENE_SVG, // Arctic Champion — Tumble,   floating in an open lead by the Guardian's podium
};

// Mounts/unmounts the bespoke scene in #challengeCustomBg. Islands with no
// entry in ISLAND_SCENES just get the container hidden/cleared — no behavior
// change for them, they keep using the existing gradient + generic watermark.
function setupIslandScene(scene, worldId) {
  const bg = scene.querySelector("#challengeCustomBg");
  if (!bg) return;
  const svg = ISLAND_SCENES[worldId];
  if (svg) {
    if (bg.dataset.world !== String(worldId)) {
      bg.innerHTML = svg;
      bg.dataset.world = String(worldId);
    }
    // The art carries an English description; say the island name instead.
    bg.querySelector?.("svg")?.setAttribute("aria-label", t(`world${worldId}`));
    bg.hidden = false;
  } else {
    bg.hidden = true;
    bg.innerHTML = "";
    delete bg.dataset.world;
  }
  // P17: bespoke scenes are drawn at an 800x500 (8:5) canvas and use
  // preserveAspectRatio="...slice" to cover the box, which crops whatever
  // doesn't match that ratio. .challenge-scene's old fixed min-height
  // (320px, tuned for the generic gradient+iceberg fallback used by
  // islands with no bespoke art) doesn't track that ratio, so on wider
  // screens the art got cropped top+bottom — friends/props near the top
  // or bottom of the canvas (the driftwood shelter, shells, etc.) went
  // missing. Only applied when bespoke art is active — the generic
  // fallback's absolutely-positioned iceberg/watermark are tuned for the
  // old fixed height and shouldn't be touched.
  // The generic per-island layers (iceberg, emblem watermark, ground accent)
  // would otherwise sit on top of — and visually clash with — the bespoke art,
  // so this class hides them; the rule lives in styles.css.
  //
  // It has to be a CSS rule rather than the inline display juggling that used
  // to be here: startMission() CREATES .challenge-watermark and
  // .challenge-ground-accent lazily, and it does that AFTER calling this
  // function. On the first mission of a session they simply did not exist yet
  // when we tried to hide them, so the emblem and the footprints/bubbles layer
  // were painted straight over the bespoke scene on every one of these
  // islands until the player happened to start a second mission.
  scene.classList.toggle("has-custom-bg", !!svg);
}

// Sausage swims in from off-screen-left toward his usual spot as
// trip.solved/trip.needed increases — on EVERY island, not just ones with
// bespoke scene art, since this is plain CSS positioning independent of the
// background. Percent-based (not px) so it scales with the actual rendered
// width of .challenge-scene, which varies a lot (mobile full-width vs the
// desktop grid column).
//
// NOTE — this is an approximation, not pixel-perfect alignment: the
// background SVGs use their own internal 0–800 coordinate space (scaled to
// "cover" the container via preserveAspectRatio="...slice", which crops
// rather than fits), while #missionSealRig is positioned in plain CSS
// percent relative to .challenge-scene's actual rendered box. The two
// coordinate systems don't translate 1:1 across every aspect ratio/viewport,
// so Sausage will land "in the right neighborhood" near the friend rather
// than exactly on top of them pixel-for-pixel. Good enough for a charming
// mascot animation; true pixel-perfect sync would need reading the SVG's
// actual on-screen transform at runtime (getScreenCTM() or similar), which
// is a fair bit more work — say if that's worth doing later.
//
// P-seal-journey: previously this only tracked progress WITHIN the current
// mission, resetting to START at the top of every mission — so across a
// whole 5-mission island the rig only ever covered the -12%→14% gap, never
// any further, even once the friend was long since rescued (missions 3-5
// are post-rescue per dialogFor()). Now it's a single continuous journey
// across all 5 missions of an island:
//   • missions 1-2 (index 0-1): -12% → 14%, arriving AT the friend exactly
//     when mission 2 completes — matches dialogFor()'s "...that sled will
//     reach me!" line landing on mission index 1.
//   • missions 3-5 (index 2-4): 14% → 60%, continuing on together — by the
//     time the island is fully cleared, the rig has swum roughly half the
//     scene width, well clear of every island's right-side geometry (cave
//     wall, sea arch, academy building) checked by hand against all 6 of
//     the built scenes. 60% isn't arbitrary either: it lands the rig right
//     at Snow Beach's driftwood shelter/lantern, which only works out
//     because all the islands share the same friend position (~14%) and
//     roughly comparable scene layout — if a future island's geometry
//     turns out tighter, give it its own override here rather than
//     reshuffling this for everyone.
// Mission count and the "reached the friend" mission are pulled from the
// same values used elsewhere (startMission's needed formula, dialogFor's
// 5-line arc) rather than re-guessed here.
const SEAL_SWIM_START_LEFT_PCT  = -12; // just entering frame from the left edge.
                                       // Briefly 0 while the v2 art letterboxed
                                       // itself ~18px inside its own box and -12%
                                       // cropped the tail; #sausage-body-v2 now
                                       // repacks onto v1's exact footprint, so the
                                       // original hand-tuned value is right again.
const SEAL_SWIM_FRIEND_LEFT_PCT = 14;  // arrived, at the friend's side
const SEAL_SWIM_FINAL_LEFT_PCT  = 60;  // island fully cleared, swum on together
const SEAL_SWIM_MISSION_COUNT   = 5;   // missions per island (0-indexed 0..4)
const SEAL_SWIM_FRIEND_AT_MISSION = 2; // friend reached after this many completed missions (i.e. at the end of mission index 1)

function syncMissionSeal() {
  if (!trip) return;
  const rig = document.querySelector("#missionSealRig");
  if (!rig) return;
  const withinMission = Math.min(1, trip.solved / trip.needed);
  // overall: 0 at the very start of mission 1, 1 once mission 5 is solved —
  // missions already finished (trip.mission) plus how far into the current
  // one we are, all divided by the total mission count.
  const overall = (trip.mission + withinMission) / SEAL_SWIM_MISSION_COUNT;
  const breakpoint = SEAL_SWIM_FRIEND_AT_MISSION / SEAL_SWIM_MISSION_COUNT;
  let left;
  if (overall <= breakpoint) {
    left = SEAL_SWIM_START_LEFT_PCT + (SEAL_SWIM_FRIEND_LEFT_PCT - SEAL_SWIM_START_LEFT_PCT) * (overall / breakpoint);
  } else {
    left = SEAL_SWIM_FRIEND_LEFT_PCT + (SEAL_SWIM_FINAL_LEFT_PCT - SEAL_SWIM_FRIEND_LEFT_PCT) * ((overall - breakpoint) / (1 - breakpoint));
  }
  const next = `${left.toFixed(1)}%`;
  const moved = rig.style.left !== next;
  rig.style.left = next;
  if (moved) {
    rig.classList.add("swimming");
    setTimeout(() => rig.classList.remove("swimming"), 740);
  }
}

function islandSvg(world, locked) {
  const [c1,c2] = locked ? ["#d6dde0","#aebbc2"] : world.palette;
  const decor = ISLAND_DECOR[world.id];
  return `<svg viewBox="0 0 180 160" aria-hidden="true">
    <ellipse cx="90" cy="116" rx="72" ry="30" fill="${c1}"/>
    <path d="M28 112c22-52 50-72 84-60 22 8 38 28 48 60z" fill="${c2}"/>
    <path d="M47 101h86" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
    ${decor}
  </svg>`;
}

// P15: lightweight per-island accent for the challenge screen — just the
// island's own emblem (sun+shell, fish, whale tail, penguin, octopus,
// mortarboard, crown, star), no hill/ground beneath it, faded into a corner
// watermark. Reuses ISLAND_DECOR directly, so this is zero new art.
function islandWatermarkSvg(worldId) {
  return `<svg viewBox="20 18 140 88" aria-hidden="true">${ISLAND_DECOR[worldId] || ""}</svg>`;
}

function renderQuest() {
  const w       = worlds[selectedWorld];
  const done    = completedMissions();
  const mission = nextMission();
  const details = md(mission) || md(4);
  const islandPct = Math.round((done/5)*100);
  const wName   = t(`world${selectedWorld}`) || w.name;
  $("questTitle").textContent    = wName;
  const rec = recommendedLevels[selectedWorld];
  const wSub = currentLang === "ru" ? (w.subtitleRu || w.subtitle) : w.subtitle;
  $("questText").textContent     = `${wSub}. ${details.story} ${t("recommendedLevel")} ${rec}.`;
  $("dialogBox").textContent     = state.level < rec ? t("underleveledHint").replace("{character}", charName(w.character)).replace("{rec}", rec) : dialogFor(w, mission);
  $("islandProgressText").textContent  = `${t("islandProgress")} ${islandPct}%`;
  $("islandMeter").style.width   = `${islandPct}%`;
  $("missionProgressText").textContent = done >= 5 ? t("islandComplete") : `${t("missionOf")} ${mission+1} / 5`;
  $("missionMeter").style.width  = `${done >= 5 ? 100 : 0}%`;
  $("nextRewardText").textContent = `${t("objective")}: ${details.objective}. ${t("rewardLabel")}: ${details.reward}.`;
  updateStartButton();
  const next = nextIslandOffer();
  if (next !== null) $("dialogBox").textContent = `${t("newIsland")}: ${t(`world${next}`)}!`;
  updateSealQuickBubble(done, mission, rec);
}

function updateStartButton() {
  const done = completedMissions();
  const next = nextIslandOffer();
  $("startChallengeBtn").textContent =
    next !== null ? `${t("sailTo")}: ${t(`world${next}`)} ⛵` :
    done >= 5     ? t("replayMission") : `${t("startMission")} ${nextMission()+1}`;
}

// Small 2-4 word nudge chip beside the seal's head, for players who can't
// read the longer #dialogBox story lines yet. It now names the ACTUAL job of
// the mission about to start ("Спасаем друга!", "Открываем сундук!") instead
// of a generic "Let's go!" — same 5 missions as missionDetails, in the same
// order, so the chip, the mission title and the objective all agree.
// Priority: underleveled warning > island-complete > this mission's job.
function updateSealQuickBubble(done, mission, rec) {
  const el = $("sealQuickBubble");
  if (!el) return;
  el.textContent =
    state.level < rec ? t("sealNudgeTricky") :
    done >= 5         ? t("sealNudgeIslandDone") :
                        t(`sealNudgeM${Math.min(mission, 4)}`);
}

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
  const buildLabelRu = nb ? `«${buildLabel}»` : buildLabel;
  const linesEn = [
    `${who}: I hear something out there, Sausage — almost like a tiny cry on the wind. Let's follow the clues.`,
    `${who}: Over here! I'm stuck and so cold... three good answers and that sled will reach me!`,
    `${who}: Phew, thank you! Let's help build the ${buildLabel} for whoever the storm scattered next.`,
    `${who}: I spotted something shiny while I was waiting to be found. Let's dig it out together!`,
    `${who}: One more push, Sausage. After this, the storm that scattered us all will finally rest.`
  ];
  const linesRu = [
    `${who}: Я что-то слышу, Тюлень — будто тихий зов на ветру. Пойдём по следам.`,
    `${who}: Я тут! Застрял и так замёрз... три верных ответа — и нарты доберутся до меня!`,
    `${who}: Уф, спасибо! Поможем построить ${buildLabelRu} для тех, кого буря разбросала вслед за мной.`,
    `${who}: Я заметил что-то блестящее, пока ждал спасения. Давай выкопаем это вместе!`,
    `${who}: Ещё немного, Тюлень. После этого буря, что разбросала всех нас, наконец утихнет.`
  ];
  const lines = currentLang === "ru" ? linesRu : linesEn;
  return lines[mission] || (currentLang === "ru"
    ? `${who}: Теперь этот остров в безопасности благодаря тебе. Хочешь исследовать его снова за дополнительное сокровище?`
    : `${who}: This island is safe now, thanks to you. Want to explore it again for extra treasure?`);
}

// ─── Mission ─────────────────────────────────────────────────────────────────
// The pause between a right answer and the next question (or the win). Leaving
// the mission cancels it, so a late timer can never finish a mission the child
// walked away from — or the one they started afterwards.
let _stepTimer = null;
function cancelMissionStep() {
  if (_stepTimer) { clearTimeout(_stepTimer); _stepTimer = null; }
}
function missionStep(fn, ms) {
  cancelMissionStep();
  _stepTimer = setTimeout(() => {
    _stepTimer = null;
    if (!trip.active) return;
    // Still deciding in the "leave?" dialog, or looking at another tab: wait.
    const asking = $("exitMissionModal");
    const view = document.querySelector(".view.active");
    if ((asking && !asking.hidden) || (view && view.id && view.id !== "adventure")) return missionStep(fn, 400);
    fn();
  }, ms);
}

// A prototype mission can run on an island that is still locked; the map must
// not stay there afterwards. Never true in the ordinary game.
function backToOpenIsland() {
  if (selectedWorld > state.unlockedWorld) selectedWorld = state.unlockedWorld;
}

// Back to the map screen without counting anything.
function leaveMissionScreen() {
  cancelMissionStep();
  trip.active = false;
  window.FishBay?.hide();
  backToOpenIsland();
  $("challenge").hidden = true;
  const heroEl = document.querySelector(".hero");
  if (heroEl) heroEl.hidden = false;
  const old = $("backToMapBtn");
  if (old) old.remove();
  syncPlayMode();
}

// On phones the header and tabs make way for the mission or the mini-game.
function syncPlayMode() {
  if (!document.body || !document.body.classList) return;
  const view = document.querySelector(".view.active");
  const onAdventure = !view || !view.id || view.id === "adventure";
  document.body.classList.toggle("in-mission", onAdventure && !$("challenge").hidden);
  document.body.classList.toggle("in-mini", onAdventure && !$("miniGame").hidden);
}

// The island to sail to once this one is finished, or null. Only until the
// child makes a start there — after that the old island offers a replay again.
function nextIslandOffer() {
  const next = selectedWorld + 1;
  return completedMissions(selectedWorld) >= 5 && next < worlds.length &&
    next === state.unlockedWorld && completedMissions(next) === 0 ? next : null;
}

function exitMission() {
  const modal = $("exitMissionModal");
  if (modal) modal.hidden = false;
  else confirmExitMission(); // fallback if the modal markup is ever missing
}

function confirmExitMission() {
  const modal = $("exitMissionModal");
  if (modal) modal.hidden = true;
  leaveMissionScreen();
  state.activeTrip = heldBack(trip);
  save(true);
  if (trip.proto) renderMap();
  renderQuest();
  flushMissionNews();
}

function closeExitMissionModal() {
  const modal = $("exitMissionModal");
  if (modal) modal.hidden = true;
}

// An ordinary mission put aside for the Fish Bay prototype. It comes back marked
// `fromBay`, which nothing in the ordinary game ever sets.
function heldBack(done) {
  const held = done.held;
  if (!held) return null;
  // Once this island's story mission is counted, its half-done copy would count
  // the next one unplayed. A daily one never counts, so it is always kept.
  const counted = done.finished && !done.practice && !done.daily;
  if (counted && !held.daily && held.world === done.world) return null;
  return { ...held, fromBay: true };
}

function startMission(daily, resumeTrip = null) {
  const kept = !resumeTrip && state.activeTrip?.fromBay ? state.activeTrip : null;
  // Same island, same kind: go on where the child stopped.
  if (kept && kept.world === selectedWorld && !!kept.daily === !!daily) resumeTrip = kept;
  if (miniGameTimer) { clearTimeout(miniGameTimer); miniGameTimer = null; }
  cancelMissionStep();
  switchView("adventure");
  const stack = $("toastStack");
  if (stack) stack.innerHTML = "";
  if (resumeTrip) {
    // Resuming after the app process was killed mid-mission (see launchGame())
    // — reuse the exact in-progress trip instead of starting over at Q1.
    trip = { ...resumeTrip, active:true };
    selectedWorld = trip.world;
  } else {
    const mission = daily ? 0 : nextMission();
    trip = { active:true, world:selectedWorld, mission, solved:0, needed:5+(mission>2?2:0), correct:0, daily, mistakes:0, stormIntensity:100, combo:0 };
    if (kept) trip.held = kept;   // another mission first: keep it for later
    window.FishBay?.prepareTrip(trip);
    _missionNews = [];
  }
  delete trip.fromBay;
  // What this mission has really paid out; the win window shows exactly this.
  trip.earned = { fish:0, coins:0, stars:0, ...(trip.earned || {}) };
  // Killed between the last right answer and the win screen: finish it now.
  if (resumeTrip && (trip.mission === 4 ? trip.stormIntensity <= 0 : trip.solved >= trip.needed)) {
    completeMission();
    return;
  }
  state.activeTrip = { ...trip };
  save();
  syncMissionSeal();
  $("challenge").hidden = false;
  $("miniGame").hidden  = true;
  // P16: hide the map+seal-card instead of scrolling past them — on phones
  // their combined height left no scrollable room below the fold for
  // scrollIntoView to fully clear them, so a sliver of the map stayed
  // visible above the question card. Hiding is the reliable fix.
  const heroEl = document.querySelector(".hero");
  if (heroEl) heroEl.hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
  const stormEl  = $("stormOverlay");
  const cloudsEl = $("stormClouds");
  if (stormEl)  { stormEl.classList.remove("calm-flash"); stormEl.hidden  = trip.mission !== 4; }
  if (cloudsEl) cloudsEl.hidden = trip.mission !== 4;
  if (trip.mission === 4) syncStormVisuals();
  // Back-to-map button — recreate fresh each time, overlay on the scene
  const old = $("backToMapBtn");
  if (old) old.remove();
  const backBtn = document.createElement("button");
  backBtn.id = "backToMapBtn";
  backBtn.className = "back-to-map-btn";
  backBtn.innerHTML = `← ${t("backToMap")}`;
  backBtn.addEventListener("click", exitMission);
  const sceneEl = document.querySelector(".challenge-scene");
  if (sceneEl) sceneEl.prepend(backBtn);
  else $("challenge").prepend(backBtn);
  // P6: apply island palette to challenge scene
  const w = worlds[trip.world];
  const scene = document.querySelector(".challenge-scene");
  if (scene) {
    scene.style.background = `linear-gradient(${w.palette[0]} 0 45%, ${w.palette[1]} 45% 100%)`;
    setupIslandScene(scene, w.id);
    // P15: faint per-island emblem watermark — cheap reuse of the existing
    // map-icon art, just enough to make the challenge screen feel like it
    // belongs to this specific island instead of only the background color.
    let wm = scene.querySelector(".challenge-watermark");
    if (!wm) {
      wm = document.createElement("div");
      wm.className = "challenge-watermark";
      scene.appendChild(wm);
    }
    wm.innerHTML = islandWatermarkSvg(w.id);
    // P5 (lite): ground-level themed accent (footprints, bubbles, etc.) —
    // inserted right after .iceberg in DOM order (not appended at the end)
    // and given no z-index, so it naturally paints above the plain
    // background but below the seal/fish-stream/storm layers that follow it.
    let ga = scene.querySelector(".challenge-ground-accent");
    if (!ga) {
      ga = document.createElement("div");
      ga.className = "challenge-ground-accent";
      const icebergEl = scene.querySelector(".iceberg");
      if (icebergEl) icebergEl.insertAdjacentElement("afterend", ga);
      else scene.prepend(ga);
    }
    ga.innerHTML = islandGroundAccentSvg(w.id);
  }
  react("swim");
  syncPlayMode();
  makeProblem();
}

// S11: goal icon for the mission trail — mission 1 (Rescue a Friend) shows
// the actual friend waiting on this island; other mission types get a
// generic icon matching their theme. Same trail/marker works for all of them.
function nextBuilding() { return buildings.find(b => !state.buildings.includes(b.id)); }
function buildingName(b) { return currentLang === "ru" ? (buildingNamesRu[b.id] || b.name) : b.name; }

function missionGoalIcon(world, mission) {
  if (mission === 1) return animalSvg(world.animal);
  if (mission === 2) { const nb = nextBuilding(); if (nb) return buildingSvg(nb.id); }
  // S13: was `["🔍","🏗️","🎁","☀️"][mission]` — a plain index lookup that
  // silently shifted by one for every mission after 1 (which returns above
  // before reaching this array), so Build showed a gift, Treasure showed a
  // sun, and Storm fell through to the "🏁" fallback. Explicit keys instead.
  const icons = { 0:"🔍", 2:"🏗️", 3:"🎁", 4:"☀️" };
  return icons[mission] || "🏁";
}

// % across the track. The 8→92 range this used to return was a double inset:
// .mission-trail is ALREADY inset left:8%/right:8% inside the scene, and the
// start/goal icons hang OUTSIDE the track (left:-6px / right:-6px), so there
// was nothing at either end to stay clear of. The visible effect was that a
// finished mission left the marker stranded short of the goal icon instead of
// arriving at it.
function missionTrailPos(solved, needed) {
  return Math.min(1, solved / needed) * 100;
}

// S15/S16: storm boss mode — progress is driven by stormIntensity (clamped
// 0-100), not the usual solved/needed ratio, since mistakes can push it back
// up. syncStormVisuals() is the single place that draws it (tint + clouds +
// trail + label) so init and every answer share the exact same code path —
// no risk of one spot drawing a stale state.
function stormTrailPos() {
  return Math.min(1, Math.max(0, (100 - trip.stormIntensity) / 100)) * 100;
}
function syncStormVisuals() {
  const pct = trip.stormIntensity / 100;
  const overlayEl = $("stormOverlay");
  if (overlayEl) overlayEl.style.opacity = String(Math.pow(pct, 0.7) * 0.72);
  const cloudsEl = $("stormClouds");
  if (cloudsEl) {
    cloudsEl.style.opacity = String(Math.pow(pct, 0.55) * 0.95); // stays visible longer, only clears near the very end
    cloudsEl.querySelectorAll(".storm-cloud").forEach((c, i) => {
      const drift = (1 - pct) * (45 + i * 20); // each cloud blows away at a slightly different rate
      const dir   = i % 2 === 0 ? -1 : 1;
      c.style.transform = `translateX(${dir * drift}%) scale(${1 - (1-pct)*0.35})`;
    });
  }
  $("missionTrailMarker").style.left = `${stormTrailPos()}%`;
  $("questionsLeft").textContent = currentLang === "ru"
    ? `🌪️ Буря: ${Math.round(trip.stormIntensity)}%`
    : `🌪️ Storm: ${Math.round(trip.stormIntensity)}%`;
}
function adjustStorm(delta) {
  trip.stormIntensity = Math.max(0, Math.min(100, trip.stormIntensity + delta));
  syncStormVisuals();
}

function makeProblem() {
  if (window.FishBay?.show()) return;
  const world   = worlds[trip.world];
  const topic   = chooseTopic(world.topics);
  const details = md(trip.mission) || md(0);
  const wName   = t(`world${world.id}`) || world.name;
  currentProblem = generateProblem(topic);
  currentProblem.started = Date.now();
  // P18: the eyebrow used to read "<island> - <mission>", and the strip
  // immediately below it repeats "Mission N: <mission>". On a 360px phone
  // that duplicate wrapped to a second line and cost a whole answer button
  // of height, so the eyebrow now carries only what the strip does not: the
  // island.
  $("topicLabel").innerHTML    = currentLang === "learn"
    ? `${wName}<span class="learn-ru">${topicLabelRu(topic)}</span>`
    : wName;
  $("missionTitle").textContent  = trip.daily ? t("dailyRescue") : `${t("missionOf")} ${trip.mission+1}: ${details.title}`;
  if (trip.mission === 4) {
    syncStormVisuals();
  } else {
    $("questionsLeft").textContent = questionsLeftLabel(Math.max(0, trip.needed-trip.solved));
    $("missionTrailMarker").style.left = `${missionTrailPos(trip.solved, trip.needed)}%`;
  }
  syncMissionSeal();
  $("missionTrailGoal").innerHTML = missionGoalIcon(world, trip.mission);
  // Arithmetic prompts stay headline-sized; word problems are full sentences
  // and step down to a normal reading size so the answers stay above the fold.
  const problemEl = $("problemText");
  problemEl.textContent = currentProblem.text;
  problemEl.classList.toggle("is-long",  currentProblem.text.length > 40);
  problemEl.classList.toggle("is-xlong", currentProblem.text.length > 80);
  $("hintText").hidden           = true;
  $("hintText").textContent      = currentProblem.hint;
  // P2: clear any previous correct-reveal and continue button
  $("correctReveal").hidden = true;
  const oldContinue = $("continueBtn");
  if (oldContinue) oldContinue.remove();
  // P7: clear any previous second-chance nudge
  $("retryNudge").hidden = true;

  const choices = shuffle([currentProblem.answer, ...wrongAnswers(currentProblem)]);
  const labels  = currentProblem.optionLabels; // e.g. fracCompare: show the fraction, not its numeric code
  $("answers").innerHTML = choices.map((v,i) =>
    `<button class="answer" data-value="${v}" aria-label="${t("answerAria")}: ${labels ? labels[v] : v}" tabindex="${i===0?0:-1}">${labels ? labels[v] : v}</button>`
  ).join("");
  document.querySelectorAll(".answer").forEach(btn =>
    btn.addEventListener("click", () => answer(Number(btn.dataset.value), btn))
  );
  // Keyboard users start on the first answer. Never on a touch screen: there
  // the focus frame looked like the game had already picked it for the child.
  if (hasKeyboardPointer()) $("answers").querySelector(".answer")?.focus();
  $("missionMeter").style.width = `${Math.round((trip.solved/trip.needed)*100)}%`;
}

function chooseTopic(topics) {
  if (topics.includes("adaptive")) {
    const eligible = Object.keys(state.topics)
      .filter(t => {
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
                answer:max, hint:"Сравни все три числа и найди самое большое." }
            : { text:`${chars[0]} has ${vals[0]} fish. ${chars[1]} has ${vals[1]} fish. ${chars[2]} has ${vals[2]} fish. What is the largest number of fish anyone has?`,
                answer:max, hint:"Compare all three numbers and find the biggest." };
        },
        // simple puffin logic (original, keep variety)
        () => {
          const a=rand(8), b=rand(8);
          return isRu
            ? { text:`Один тупик принёс ${ruN(a,"fishAcc")}, другой — ${ruN(b,"fishAcc")}. Потом они нашли ещё 2. Сколько всего рыбок?`, answer:a+b+2, hint:"Сложи все три группы рыб." }
            : { text:`Two puffins bring ${a} fish and ${b} fish, then find 2 more. Total?`, answer:a+b+2, hint:"Add all three groups of fish." };
        },
        // ordering / median
        () => {
          const a=rand(20)+5, b=rand(20)+5, c=rand(20)+5;
          const sorted=[a,b,c].sort((x,y)=>x-y);
          return isRu
            ? { text:`У Сосиски ${ruN(a,"fish")}, у Пипа ${ruN(b,"fish")}, у Нори ${ruN(c,"fish")}. Какое из этих чисел посередине?`, answer:sorted[1], hint:"Расставь числа по порядку и найди то, что в середине." }
            : { text:`Sausage has ${a} fish, Pip has ${b}, Nori has ${c}. What is the middle (median) amount?`, answer:sorted[1], hint:"Put the numbers in order and find the middle one." };
        },
      ];
      const lf = logicForms[Math.floor(Math.random()*logicForms.length)]();
      text=lf.text; answer=lf.answer; hint=lf.hint; break;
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
          return { text: isRu ? `${whole} ÷ ${d} = ? (одна ${partRu} от ${whole})` : `${whole} ÷ ${d} = ? (one ${partEn} of ${whole})`, answer:whole/d, hint: isRu ? `Раздели ${whole} на ${d} равных групп.` : `Divide ${whole} into ${d} equal groups.` }; },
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
  return { topic, text, answer, hint };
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
    : { text:`${ch} had ${a} snowballs. ${b} melted in the sun. Then she made ${c} new ones. How many snowballs now?`,        answer:a-b+c, hint:`Subtract the melted ones, then add the new ones.` },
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
    ? { text:`У ${ruCh(ch,"gen")} ${ruN(a,"basket")}, в каждой по ${ruN(b,"fish")}. На берегу нашлось ещё ${ruN(c,"fish")}. Сколько рыбок всего?`, answer:a*b+c, hint:`Умножь, чтобы найти рыбок в корзинах, потом прибавь лишних.` }
    : { text:`${ch} has ${a} baskets with ${b} fish each. She finds ${c} more fish on the shore. How many fish in total?`,   answer:a*b+c, hint:`Multiply to find fish in baskets, then add the extra ones.` },
  (a,b,c,ch,isRu) => isRu
    ? { text:`${ruN(a,"boat")}, и в каждой по ${ruN(b,"penguin")}. Потом на борт запрыгнуло ещё ${c}. Сколько пингвинов всего?`, answer:a*b+c, hint:`Сначала умножь, потом прибавь лишних пингвинов.` }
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

  // For multiply templates, keep factors reasonable
  const mulA = rand(5)+2, mulB = rand(8)+2, mulC = rand(10)+1;

  const pool = level < 6
    ? twoStepTemplates.slice(0,6)   // add/sub only for lower levels
    : twoStepTemplates;

  const tpl = pool[Math.floor(Math.random()*pool.length)];

  // detect multiply template by index
  const idx = twoStepTemplates.indexOf(tpl);
  const isRu = currentLang === "ru";
  let prob;
  if (idx === 6 || idx === 7) {
    prob = tpl(mulA, mulB, mulC, char, isRu);
  } else if (idx === 8) {
    const addA=rand(15)+3, addB=rand(12)+2, mult=rand(3)+2;
    prob = tpl(addA, addB, mult, char, isRu);
  } else {
    prob = tpl(a, b, c, char, isRu);
  }

  return { topic:"twoStep", text:prob.text, answer:prob.answer, hint:prob.hint };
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
      ? `Какая дробь больше? (1) ${aStr}   или   (2) ${bStr}   — введи 1, 2, или 0, если поровну`
      : `Which is larger? (1) ${aStr}   or   (2) ${bStr}   — type 1, 2, or 0 if equal`,
    answer:p.answer,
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

// ─── P2: Answer handling — show correct answer on wrong ──────────────────────
// P7: the first wrong tap on a given problem is a free, unscored retry — it
// disables just that option and lets the player reconsider, instead of
// immediately disabling everything and revealing the answer. Stats, the
// smart hint, and the full reveal only kick in once the player misses a
// *second* time on the same problem (or gets it right on the retry).
// `btn` is optional: the Fish Bay prototype answers without one. `done` makes a
// second call during the pause after a finished problem a no-op.
function answer(value, btn) {
  if (!currentProblem || currentProblem.done) return;
  const correct = value === currentProblem.answer;

  if (!correct && !currentProblem.attempts) {
    currentProblem.attempts = 1;
    if (btn) {
      btn.disabled = true;
      btn.classList.add("wrong");
    }
    showRetryNudge();
    react("thinking");
    playSound("wrong");
    speak("wrong");
    return;
  }
  currentProblem.done = true;
  hideRetryNudge();

  const topic   = currentProblem.topic;
  const elapsed = Math.max(1, Math.floor((Date.now() - currentProblem.started) / 1000));

  document.querySelectorAll(".answer").forEach(b => {
    b.disabled = true;
    // highlight the correct button in green regardless of what was tapped
    if (Number(b.dataset.value) === currentProblem.answer) b.classList.add("correct");
  });
  if (!correct && btn) btn.classList.add("wrong");

  state.solved++;
  state.topics[topic].time += elapsed;
  if (elapsed <= 5) state.topics[topic].fast++;

  if (correct) {
    resetConsecutiveMistakes();
    closeSmartHint();
    sealPose("happy");
    state.correct++;
    state.topics[topic].correct++;
    trip.correct++;
    trip.solved++;
    trip.combo = (trip.combo || 0) + 1;
    const reward  = gainRewards();
    const comboMsg = comboCelebration(trip.combo);
    animateFish();
    react("happy");
    playSound("correct");
    speak("correct");
    if (comboMsg) { toast(comboMsg); playSound("achievement"); }
    else           toast(encouragement(reward));
    announceResult(true, currentProblem.answer, currentProblem.topic);
    if (trip.mission === 4) {
      adjustStorm(-18);
      missionStep(() => trip.stormIntensity <= 0 ? clearStorm() : makeProblem(), 1000);
    } else {
      $("questionsLeft").textContent = questionsLeftLabel(Math.max(0, trip.needed-trip.solved));
      $("missionMeter").style.width  = `${Math.round((trip.solved/trip.needed)*100)}%`;
      $("missionTrailMarker").style.left = `${missionTrailPos(trip.solved, trip.needed)}%`;
      syncMissionSeal();
      missionStep(() => trip.solved >= trip.needed ? completeMission() : makeProblem(), trip.proto ? 600 : 1000);
    }
  } else {
    state.wrong++;
    state.topics[topic].wrong++;
    trip.mistakes++;
    trip.combo = 0;
    if (trip.mission === 4) adjustStorm(9);
    react("sad");
    playSound("wrong");
    speak("wrong");
    announceResult(false, currentProblem.answer, currentProblem.topic);
    if (!trip.proto) {   // the prototype shows the solution on its own objects
      showCorrectReveal(currentProblem);
      maybeShowSmartHint(topic);   // S5: smart hint after 2+ mistakes
      showContinueButton();
    }
  }

  if (trip.daily) updateDaily(correct);
  checkAchievements();
  // Keep the persisted snapshot current so a killed/reopened app resumes this
  // mission's progress instead of restarting it at question 1 (see
  // launchGame()'s state.activeTrip check and completeMission()'s clear of it).
  state.activeTrip = trip.active ? { ...trip } : null;
  save();
  // P1 fix: only re-render header + mission progress, not all 8 sections on every tap
  renderHeader();
}

// P7: soft nudge shown after the first wrong tap — encourages a retry
// without revealing the answer or penalizing stats yet.
function showRetryNudge() {
  const el = $("retryNudge");
  if (!el) return;
  el.textContent = `🤔 ${t("tryAgainNudge")}`;
  el.hidden = false;
}
function hideRetryNudge() {
  const el = $("retryNudge");
  if (el) el.hidden = true;
}

// P2: show the correct answer with explanation + continue button
function showCorrectReveal(problem) {
  const el = $("correctReveal");
  if (!el) return;
  let answerText = `${t("answerIs")} ${problem.answer}`;
  if (problem.topic === "equations") answerText = `x = ${problem.answer}`;

  let vocabHtml = "";
  if (currentLang === "learn") {
    const MATH_VOCAB = {
      add10:      ["Add · Сложить", "Sum · Сумма"],
      add20:      ["Add · Сложить", "Plus · Плюс"],
      sub20:      ["Subtract · Вычесть", "Minus · Минус", "Difference · Разность"],
      add100:     ["Add · Сложить", "Carry · Перенос"],
      sub100:     ["Subtract · Вычесть", "Borrow · Заём"],
      multiply:   ["Multiply · Умножить", "Times · Умножить на", "Product · Произведение"],
      divide:     ["Divide · Разделить", "Quotient · Частное", "Equal groups · Равные группы"],
      missing:    ["Missing number · Пропущенное число"],
      patterns:   ["Pattern · Закономерность", "Sequence · Последовательность"],
      logic:      ["Compare · Сравнить", "Most · Больше всего", "Least · Меньше всего"],
      equations:  ["Equation · Уравнение", "Variable x · Переменная x", "Solve · Решить"],
      fractions:  ["Fraction · Дробь", "Numerator · Числитель", "Denominator · Знаменатель"],
      word:       ["Word problem · Задача", "Total · Итого", "Remaining · Осталось"],
      twoStep:    ["Two steps · Два действия", "First · Сначала", "Then · Затем", "Total · Итого"],
      advEquations:["Equation · Уравнение", "Unknown x · Неизвестное x", "Multiply · Умножить", "Divide · Разделить"],
      reverseMul: ["Missing factor · Пропущенный множитель", "Divide · Разделить", "Product · Произведение"],
      fracCompare:["Fraction · Дробь", "Larger · Больше", "Smaller · Меньше", "Equal · Равные"],
    };
    const words = MATH_VOCAB[problem.topic] || [];
    if (words.length) {
      vocabHtml = `<div class="learn-vocab">${words.map(w=>`<span class="learn-vocab-chip">${w}</span>`).join("")}</div>`;
    }
  }

  el.innerHTML = `
    <span class="reveal-answer">✓ ${answerText}</span>
    <span class="reveal-hint">${problem.hint}</span>
    ${vocabHtml}`;
  el.hidden = false;
}

function showContinueButton() {
  // Add a "Next Question →" button after the reveal panel
  const el = $("correctReveal");
  if (!el) return;
  // Remove any existing continue btn first
  const existing = $("continueBtn");
  if (existing) existing.remove();
  const btn = document.createElement("button");
  btn.id = "continueBtn";
  btn.className = "continue-btn";
  btn.textContent = t("nextQuestion");
  btn.setAttribute("aria-label", t("continueAria"));
  btn.addEventListener("click", () => {
    btn.remove();
    el.hidden = true;
    makeProblem();
  });
  el.appendChild(btn);
  if (hasKeyboardPointer()) btn.focus();
  // A long explanation must not leave the only way on below the edge.
  btn.scrollIntoView?.({ block:"nearest" });
}

function hasKeyboardPointer() {
  return !!window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;
}

// P10: live region announcement
function announceResult(correct, answer, topic) {
  const region = $("a11yLive");
  if (!region) return;
  region.textContent = correct
    ? t("announceCorrect")
    : t("announceWrong").replace("{answer}", `${topic==="equations"?"x = ":""}${answer}`);
}

function gainRewards() {
  const mult = Date.now() < (state.doubleRewardsUntil||0) ? 2 : 1;
  // P11: small randomization (0.8x-1.3x) so identical actions don't pay out
  // identically every time — keeps rewards feeling alive instead of mechanical.
  const vary = base => Math.max(1, Math.round(base * (0.8 + Math.random()*0.5))) * mult;
  const fishGain  = vary(4);
  const coinsGain = vary(2);
  const starsGain = vary(1);
  const xpGain    = vary(18);
  state.fish  += fishGain;
  state.coins += coinsGain;
  state.stars += starsGain;
  state.xp    += xpGain;
  addEarned(fishGain, coinsGain, starsGain);
  while (state.xp >= 100) {
    state.xp -= 100;
    state.level++;
    playSound("level");
    announce(t("levelUp").replace("{n}", state.level));
  }
  return { fish:fishGain, coins:coinsGain, stars:starsGain, xp:xpGain };
}

function addEarned(fish, coins, stars) {
  if (!trip.active) return;
  const e = trip.earned || (trip.earned = { fish:0, coins:0, stars:0 });
  e.fish += fish; e.coins += coins; e.stars += stars;
}

// S15: storm fully calmed — let the flash play, say something fitting,
// then fall through to the exact same completeMission() every other
// mission uses (rewards/unlocks/buildings all stay identical).
function clearStorm() {
  const el = $("stormOverlay");
  const cloudsEl = $("stormClouds");
  if (el) { el.classList.add("calm-flash"); }
  if (cloudsEl) { cloudsEl.style.opacity = "0"; }
  playSound("perfect");
  toast(currentLang === "ru" ? "Буря стихла! ☀️" : "The storm has calmed! ☀️");
  missionStep(() => {
    if (el)      { el.hidden = true; el.classList.remove("calm-flash"); }
    if (cloudsEl) cloudsEl.hidden = true;
    completeMission();
  }, 1100);
}

function completeMission() {
  cancelMissionStep();
  // Achievements and level-ups from here on go into the win window.
  _holdNews = true;
  const earned = { fish:0, coins:0, stars:0, ...(trip.earned || {}) };
  trip.earned = earned;
  const notes = [];
  $("challenge").hidden = true;
  const heroEl = document.querySelector(".hero");
  if (heroEl) heroEl.hidden = false;
  // Previously left unset after completion, so trip.active stayed stuck true
  // (the hardware back button's "mission in progress?" check relies on this
  // being accurate) and a completed mission's snapshot lingered in
  // state.activeTrip, which would wrongly resume it on the next app launch.
  trip.active = false;
  window.FishBay?.hide();
  state.activeTrip = heldBack({ ...trip, finished: true });
  backToOpenIsland();
  syncPlayMode();
  if (trip.mistakes === 0 && !trip.practice) state.perfectTrips++;

  const world    = worlds[trip.world];
  const oldDone  = completedMissions(trip.world);
  if (!trip.daily && !trip.practice && oldDone < 5) state.missions[missionKey(trip.world)] = oldDone + 1;
  // Practice (prototype on a locked or already finished mission): only the
  // fish, coins and stars of the answers — no friend, building or new island.
  const newDone  = trip.practice ? 0 : completedMissions(trip.world);

  let animal   = null;
  let building = null;
  let rare     = false;
  let newIsland = null;
  const isCampaignFinale = trip.world === 7 && newDone >= 5 && !state.guardianCrowned;

  if (!state.animals.includes(world.animal) && newDone >= 2) {
    animal = animals[world.animal];
    state.animals.push(world.animal);
  }
  if (newDone >= 3) {
    building = buildings.find(b => !state.buildings.includes(b.id) && state.stars >= b.cost);
    if (building) {
      state.buildings.push(building.id);
      // P14: stars are now actually spent on the building, not just checked
      // as a threshold — previously they never decreased, so every building
      // became "affordable" the moment total stars passed 24 and stayed
      // that way forever. Total cost across all 8 buildings is 108, which
      // comfortably matches ~100-110 correct answers across the campaign,
      // so no rebalancing was needed — just removing the bug.
      state.stars -= building.cost;
    } else {
      // P8: tell player how many stars they still need
      const next = buildings.find(b => !state.buildings.includes(b.id));
      if (next) {
        const need = Math.max(0, next.cost - state.stars);
        // QA S-03: read "Need 1 more stars" before.
        notes.push(currentLang === "ru"
          ? `Ещё ${need} ⭐ до постройки: ${buildingName(next)}!`
          : `Need ${need} more ${need === 1 ? "star" : "stars"} to build ${buildingName(next)}!`);
      }
    }
  }
  if (newDone >= 4 && Math.random() < .35) {
    rare = true;
    state.rareTreasures++;
    state.coins += 25;
    earned.coins += 25;
  }
  if (newDone >= 5 && trip.world === state.unlockedWorld && state.unlockedWorld < worlds.length-1) {
    state.unlockedWorld++;
    newIsland = state.unlockedWorld;
  }
  if (isCampaignFinale) {
    state.guardianCrowned = true;
    const cape = shop.find(s => s.className === "guardiancape");
    if (cape && !state.shop.includes(cape.id)) {
      state.shop.push(cape.id);
      equipWithZoneCheck(cape);
    }
  }
  if (trip.daily && state.daily.solved >= 5 && !state.daily.claimed) {
    state.daily.claimed = true;
    const streakBonus = Math.min(20, state.streak.count * 3);
    state.coins += 20 + streakBonus;
    state.fish  += 15 + streakBonus;
    earned.coins += 20 + streakBonus;
    earned.fish  += 15 + streakBonus;
    if (!state.specialCosmetics.includes(state.dailySpecial)) state.specialCosmetics.push(state.dailySpecial);
    updateStreak();
  }
  if (trip.practice) notes.push(t("bayPractice"));
  else if (!trip.daily && newDone < 5 && newDone % 2 === 0) notes.push(t("miniUnlocked"));

  react("victory");
  sealPose("victory");   // S5: victory animation
  speak("reward");
  playSound(building ? "build" : "perfect");
  confetti();

  checkAchievements();
  _holdNews = false;
  showReward(animal, building, rare, { earned, newIsland, notes, news:_missionNews.splice(0), finale:isCampaignFinale });
  if (trip.proto) window.FishBay?.afterWin();
  save(true);
  renderMap();
  renderAll();
}

function encouragement(reward) {
  const rewardLine = reward
    ? rewardBits(reward).join(", ")
    : (currentLang === "ru" ? "+4 рыбки, +2 монеты, +1 звезда" : "+4 fish, +2 coins, +1 star");
  const lines = currentLang === "ru"
    ? ["Тюлень плывёт вперёд!","Отличный спасательный ход!", rewardLine, "Остров становится светлее!","Отличная мысль!"]
    : ["Sausage splashes ahead!","Great rescue move!", rewardLine, "The island gets brighter!","Nice thinking!"];
  return lines[Math.floor(Math.random()*lines.length)];
}

// P11: in-session combo feedback — separate from the daily/global streak.
// Resets on any wrong answer (see answer()); celebrates at 3/5/8/12, then
// every 5 after that, so a long run keeps getting new feedback instead of
// going silent.
function comboCelebration(n) {
  const tiers = { 3:"🔥", 5:"⭐", 8:"🌟", 12:"💎" };
  let icon = tiers[n];
  if (!icon && n > 12 && n % 5 === 0) icon = "💎";
  if (!icon) return null;
  return currentLang === "ru" ? `${icon} ${n} подряд!` : `${icon} ${n} in a row!`;
}

function showHint() {
  state.hintsUsed++;
  $("hintText").hidden = false;
  react("excited");
  checkAchievements();
  save();
}

// ─── Seal reactions ───────────────────────────────────────────────────────────
function react(type) {
  ["heroSeal","missionSeal","customSeal"].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.classList.remove("happy","sad","excited","victory","swim","surprised","thinking","wriggle");
    void el.offsetWidth;
    el.classList.add(type);
    setTimeout(() => {
      el.classList.remove(type);
      el.classList.add(id === "missionSeal" ? "swim" : "idle");
    }, type === "victory" ? 1800 : 1100);
  });
  applySealLook();
}

// ─── SVG costume layer system ────────────────────────────────────────────────
// Which overlay symbols each shop item puts on the seal. An item can name more
// than one — the Guardian Cape is a crown plus a cape, and those ride different
// parts of the body, so they have to be placed independently.
const COSTUME_SYMBOLS = {
  pirate:       { parts:["costume-pirate"] },
  astronaut:    { parts:["costume-astronaut"] },
  king:         { parts:["costume-king"] },
  superhero:    { parts:["costume-superhero"] },
  telnyashka:   { parts:["costume-telnyashka"] },
  guardiancape: { parts:["costume-guardiancape","costume-guardiancrown"] },
  wizard:       { parts:["costume-wizard"] },
  sunny:        { parts:["accessory-sunny"] },
  scarf:        { parts:["accessory-scarf"] },
  goggles:      { parts:["accessory-goggles"] },
  bowtie:       { parts:["accessory-bowtie"] },
  pet:          { parts:["pet-fish"] },
  owlpet:       { parts:["pet-owl"] }
};

// ─── Seal rig ────────────────────────────────────────────────────────────────
// Every overlay symbol is drawn against the *v1* seal's anatomy, in the shared
// 260×220 frame. To hang the same art on a differently-posed seal we don't
// redraw it — we retarget it: each part declares which body landmark it belongs
// to, each seal version publishes where its landmarks are, and the part gets a
// similarity transform mapping one onto the other.
//
// An anchor is a circle: {x, y} is where the landmark sits, r is how big it is
// on that seal, so r sets the scale. Adding a future seal pose costs one entry
// here, not twelve redrawn symbols.
//
// v2's numbers come from its silhouette mask, measured in the 1254² art space
// and mapped through the same repack transform #sausage-body-v2 applies
// (p260 = p1254 * 0.2166 + t, t = (-18.05, -26.14)):
//   head   skull circle, crown of head y≈204 to chin y≈500 → (443,350) r 155
//   neck   collar line where the neck meets the chest       → (450,545) r 150
//   pet    clear floor to the right of the rear flippers    → (1080,955) r 90
// The `eyes` anchor exists because v2's eyes sit both closer together and
// higher on a smaller head than v1's — the one landmark that does NOT scale
// with the skull. Goggles (the only overlay worn *on* the eyes rather than on
// top of the head) hang off it; hats keep using `head`. r is half the
// eye-to-eye span, measured the same way on both seals so the ratio is a true
// scale. v2's eye centres come from rasterising #sausage-body-v2 and clustering
// the dark pixels: (52.1, 48.9) and (94.5, 53.8).
//
// `body` exists on v2 ONLY, and that is a fact about the art, not an omission.
// Measured as the largest circle that fits inside the silhouette (rasterised at
// 4x, distance transform, pick the maximum) — the same rule on both seals. On
// v2 it lands on the chest and flank, exactly where a vest goes. On v1 the same
// rule returns a circle sitting almost entirely on the FACE, because v1 is a
// sausage: its head and its body are one circle and it has no torso to dress.
// So a body-anchored garment cannot be retargeted between the seals — there is
// nowhere on v1 to put it. Parts anchored here are skipped when a seal without
// the anchor is active; see overlayFitsSeal.
const SEAL_RIG = {
  v1: {
    head: { x:  90, y:  90, r: 72 },
    eyes: { x:  87, y:  78, r: 25 },
    neck: { x:  90, y: 144, r: 40 },
    pet:  { x: 210, y: 165, r: 20 }
  },
  v2: {
    head: { x: 77.9,  y:  49.7, r: 33.6 },
    eyes: { x: 73.3,  y:  51.3, r: 21.2 },
    neck: { x: 79.4,  y:  91.9, r: 32.5 },
    body: { x: 109.5, y: 130.8, r: 51.4 },
    pet:  { x: 215.9, y: 180.7, r: 19.5 }
  }
};

// Body landmark each overlay symbol hangs off, plus its stacking order within
// the overlay group (low draws first). Capes go under their badge and crown;
// pets sit on top of everything since they're beside the seal, not on it.
//
// `k` is an optical correction on the retarget, and it only exists because v2
// shrank the head far more than the rest of the seal: the `head` anchor went
// from r 72 to r 33.6 (x0.47) while `neck` went 40 -> 32.5 (x0.81) and `pet`
// barely moved. A geometrically honest rescale therefore drops every hat to
// under half the size it was drawn at, and at the 92px the seal is shown at in
// the topbar a crown stops reading as a crown.
//
// The part is scaled about the **top of its anchor circle**, not the centre.
// That distinction is the whole trick: scaling a hat about the centre of the
// skull pushes it up and away, and at k 1.2 it visibly floats off the head.
// Seating it at the crown of the skull instead grows it outward and sideways
// while its brim stays put, which is how a bigger hat actually sits.
//
// Left off, `k` means 1 — an honest rescale — which is what everything at
// neck/eyes/pet scale wants. Only head-anchored art carries a correction, and
// the astronaut's is smaller than the hats' because its ring wraps the face
// rather than sitting on the skull, so it has less room to grow upward.
//
// The correction belongs to the retarget, not to the art, so it is NOT applied
// when the active seal is the one the part was drawn for. See overlayTransform.
//
// `authored` names the seal the art was drawn against, and defaults to "v1"
// because everything from the original shop was. New art is drawn for the seal
// that actually ships, so it says "v2" and needs neither a retarget nor a `k`.
const OVERLAY_PARTS = {
  "costume-telnyashka":    { anchor:"body", z:  5, authored:"v2" },
  "costume-superhero":     { anchor:"neck", z: 10 },
  "costume-guardiancape":  { anchor:"neck", z: 10 },
  "accessory-scarf":       { anchor:"neck", z: 20 },
  "accessory-bowtie":      { anchor:"neck", z: 20 },
  "costume-pirate":        { anchor:"head", z: 30, k: 1.3 },
  "costume-king":          { anchor:"head", z: 30, k: 1.3 },
  "costume-wizard":        { anchor:"head", z: 30, k: 1.3 },
  "accessory-sunny":       { anchor:"head", z: 30, k: 1.3 },
  "costume-guardiancrown": { anchor:"head", z: 30, k: 1.3 },
  "costume-astronaut":     { anchor:"head", z: 40, k: 1.2 },
  "accessory-goggles":     { anchor:"eyes", z: 40 },
  "pet-fish":              { anchor:"pet",  z: 50 },
  "pet-owl":               { anchor:"pet",  z: 50 }
};

// Which seal art is live. Set once at boot from the USE_SEAL_V2 flag.
let sealArtVersion = "v1";

// Point the game's single art reference at the chosen seal. Everything draws
// through #sausage-body, including the rescue overlay and the ice-slide seal
// that game.js builds at runtime, so this one href covers all of them.
function setSealArt(version) {
  sealArtVersion = SEAL_RIG[version] ? version : "v1";
  const ref = $("sealArtRef");
  if (ref) ref.setAttribute("href", "#sausage-body-" + sealArtVersion);
}

// Similarity transform taking a part from the pose it was drawn for (v1) to
// where it belongs on the active seal. Identity when v1 is active.
//
// Composing the honest fit with an optical scale about the crown of the anchor
// circle collapses back into one translate/scale/translate, because both are
// similarities: the total scale is fit*k, and the only thing k changes in the
// translation is a downward nudge of (k-1)*to.r that keeps the crown fixed.
// So the top of the v1 anchor circle always lands on the top of the target's —
// that is the invariant the rig test checks, and it holds for every k.
function overlayTransform(symbol) {
  const part = OVERLAY_PARTS[symbol];
  if (!part) return null;
  const from = (SEAL_RIG[part.authored || "v1"] || SEAL_RIG.v1)[part.anchor];
  const to   = (SEAL_RIG[sealArtVersion] || SEAL_RIG.v1)[part.anchor];
  if (!from || !to) return null;
  const fit = to.r / from.r;
  // No retarget happening: the art is already in the right pose, and the
  // optical correction has nothing to correct.
  if (fit === 1 && to.x === from.x && to.y === from.y) return null;
  const k = part.k || 1;
  const scale = fit * k;
  const y = to.y + (k - 1) * to.r;
  return `translate(${+to.x.toFixed(2)},${+y.toFixed(2)}) scale(${+scale.toFixed(4)}) ` +
         `translate(${-from.x},${-from.y})`;
}

// P14: what the seal can wear at once.
//
// This used to be three type slots — costume / accessory / pet — one item
// apiece, with a zone check on top that took off anything sharing a region of
// the body. That made the common case wrong: Snow Goggles and the Star Scarf
// touch completely different parts of the seal, yet each knocked the other
// off simply because both are typed "accessory". Children read that as "I am
// only allowed one thing".
//
// The slots are now the body zones the art actually covers, so anything that
// does not physically overlap can be worn together — a hat, goggles, a scarf,
// a cape and a pet all at the same time. Only real collisions are still
// exclusive: two hats on one head, two things round the neck, two pets.
//
// An item lists every zone its art occupies. The Guardian Cape is a crown
// plus a cape, so it takes `head` and `back`; the astronaut helmet wraps the
// face as well as the skull, so goggles cannot go under it.
// "body" is deliberately absent while the Striped Shirt is unsold: the closet
// draws one chip per zone, so a zone with nothing to put in it would show a
// permanent empty "Body" slot the player can never fill. Re-add it together
// with the shop row.
const EQUIP_ZONES = ["head", "face", "neck", "back", "pet"];

const ITEM_ZONES = {
  pirate: ["head"], astronaut: ["head", "face"], king: ["head"], wizard: ["head"],
  sunny:  ["head"], guardiancape: ["head", "back"], superhero: ["back"],
  scarf:  ["neck"], bowtie: ["neck"], goggles: ["face"],
  telnyashka: ["body"],
  pet:    ["pet"],  owlpet: ["pet"]
};

function itemZones(item) {
  return (item && ITEM_ZONES[item.className]) || [];
}

// Worn right now? A multi-zone item is checked with `some` so a half-cleared
// save can still be taken off.
function isEquipped(item) {
  return itemZones(item).some(z => state.equipped[z] === item.id);
}

// Take an item off every zone it holds — not just the one being looked at, or
// the Guardian Cape would leave its crown behind when its cape came off.
function unequipItem(item) {
  EQUIP_ZONES.forEach(z => { if (state.equipped[z] === item.id) state.equipped[z] = null; });
}

// Equip an item, removing only what shares a body zone with it. Returns the
// items that had to come off (possibly none), so callers can say why.
function equipWithZoneCheck(item) {
  const zones = itemZones(item);
  const replaced = [];
  zones.forEach(zone => {
    const otherId = state.equipped[zone];
    if (otherId === null || otherId === undefined || otherId === item.id) return;
    const otherItem = shop.find(s => s.id === otherId);
    if (!otherItem) { state.equipped[zone] = null; return; }
    if (!replaced.includes(otherItem)) replaced.push(otherItem);
    unequipItem(otherItem);
  });
  zones.forEach(zone => { state.equipped[zone] = item.id; });
  return replaced;
}

// Puts items on in order. An id the shop no longer has, or one whose zone is
// already taken, is dropped rather than left dangling.
function placeOutfit(ids) {
  const out = {};
  EQUIP_ZONES.forEach(z => { out[z] = null; });
  ids.forEach(id => {
    if (id === null || id === undefined) return;
    const item = shop.find(s => s.id === id);
    const zones = itemZones(item);
    if (!zones.length) return;
    if (zones.some(z => out[z] !== null && out[z] !== item.id)) return;
    zones.forEach(z => { out[z] = item.id; });
  });
  return out;
}

// The final check of a saved outfit. The older shape, keyed by item type, is
// rewritten by MIGRATIONS before it gets here.
function normalizeEquipped(raw) {
  return placeOutfit(isPlainObject(raw) ? EQUIP_ZONES.map(z => raw[z]) : []);
}

// Collect the overlay symbols the equipped items call for, in draw order.
// Exported shape is a plain array of symbol ids so it can be asserted on
// without a DOM.
function equippedOverlayParts() {
  const parts = [];
  Object.values(state.equipped || {}).forEach(itemId => {
    if (itemId === null || itemId === undefined) return;
    const item = shop.find(s => s.id === itemId);
    if (!item) return;
    const mapping = COSTUME_SYMBOLS[item.className];
    if (!mapping) return;
    mapping.parts.forEach(sym => {
      if (OVERLAY_PARTS[sym] && !parts.includes(sym)) parts.push(sym);
    });
  });
  return parts.filter(overlayFitsSeal)
              .sort((a, b) => OVERLAY_PARTS[a].z - OVERLAY_PARTS[b].z);
}

// Can this part be placed on the seal that is live? Not every landmark exists
// on every seal — v1 has no torso — and a part whose anchor is missing has
// nowhere to go. Dropping it is the honest answer: drawing it untransformed
// would land a vest on a face. The item stays owned and equipped, it simply
// isn't visible on a seal that cannot wear it.
function overlayFitsSeal(symbol) {
  const part = OVERLAY_PARTS[symbol];
  if (!part) return false;
  const rig = SEAL_RIG[sealArtVersion] || SEAL_RIG.v1;
  return !!rig[part.anchor] && !!(SEAL_RIG[part.authored || "v1"] || {})[part.anchor];
}

function applySealLook() {
  const parts = equippedOverlayParts();

  ["heroSeal","missionSeal","customSeal","travelSeal"].forEach(prefix => {
    const group = $(prefix + "Overlays");
    if (!group) return;
    group.textContent = "";
    parts.forEach(sym => {
      const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
      use.setAttribute("href", "#" + sym);
      const t = overlayTransform(sym);
      if (t) use.setAttribute("transform", t);
      group.appendChild(use);
    });
  });
}

// ─── Animations ───────────────────────────────────────────────────────────────
function animateFish() {
  const stream = $("fishStream");
  for (let i=0; i<6; i++) {
    const fish = document.createElement("i");
    fish.className   = "fish";
    fish.style.left  = `${20+Math.random()*80}px`;
    fish.style.bottom= `${30+Math.random()*80}px`;
    fish.style.animationDelay = `${i*.05}s`;
    stream.appendChild(fish);
    setTimeout(() => fish.remove(), 1600);
  }
}

function confetti() {
  for (let i=0; i<44; i++) {
    const p = document.createElement("div");
    p.className = "confetti-particle";
    p.style.left      = `${Math.random()*100}%`;
    p.style.top       = "-30px";
    p.style.background= ["#ffd45a","#4fd6a8","#ff7b7b","#27c7de","#856de8"][i%5];
    p.style.transform = `rotate(${Math.random()*180}deg)`;
    document.body.appendChild(p);
    p.animate(
      [{ transform:p.style.transform, top:"-30px" }, { transform:"rotate(400deg)", top:"100vh" }],
      { duration:1400+Math.random()*800, easing:"cubic-bezier(.2,.7,.3,1)" }
    );
    setTimeout(() => p.remove(), 2400);
  }
}

// ─── Reward window ───────────────────────────────────────────
// The one window after a mission: the rescued friend, what was really paid
// out, the new building, achievements and the way to a new island.
function showReward(animal, building, rare, extra = {}) {
  const earned = extra.earned || trip.earned || { fish:0, coins:0, stars:0 };
  const finale = !!extra.finale;
  const friend = animal ? charName(animal.name) : "";
  $("rewardTitle").textContent = finale ? t("guardianTitle")
    : animal ? `${friend} ${t("rescued")}` : (rare ? t("rareTreasure") : t("missionComplete"));

  let html = "";
  if (finale) {
    const cape = shop.find(s => s.className === "guardiancape");
    html += `<div class="rescue-card">${cape ? costumeSvg(cape.id) : ""}<p class="rescue-fact">${t("guardianBody")}</p></div>`;
  }
  if (animal) {
    const isRu = currentLang === "ru";
    const species = isRu ? (animalSpeciesRu[animal.id] || animal.species) : animal.species;
    const fact    = isRu ? (animalFactRu[animal.id] || animal.fact) : animal.fact;
    html += `<div class="rescue-card">${animalSvgLarge(animal.id, species)}
      <strong>${isRu ? `${friend} — ${species}` : `${friend} the ${species}`}</strong>
      ${rescueQuote(animal)}
      <p class="rescue-fact">${fact}</p>
      <p class="rescue-town">${t("joinedTown")}</p></div>`;
  }
  html += `<p class="reward-bits">${rewardBits(earned).join(" · ")}</p>`;
  if (building) {
    html += `<div class="reward-building">${buildingSvg(building.id)}<p>${t("builtLabel")}: ${buildingName(building)} (−${building.cost} ⭐)</p></div>`;
  }
  const lines = [...(extra.notes || []), ...(extra.news || [])];
  if (lines.length) html += `<ul class="reward-news">${lines.map(l => `<li>${l}</li>`).join("")}</ul>`;
  $("rewardText").innerHTML = html;

  const next = $("rewardNext");
  const hasNext = extra.newIsland !== null && extra.newIsland !== undefined;
  next.hidden = !hasNext;
  next.innerHTML = hasNext
    ? `<p>${t("newIsland")}: <b>${t(`world${extra.newIsland}`)}</b>!</p><button class="primary" id="goIslandBtn">${t("sailThere")} ⛵</button>`
    : "";
  if (hasNext) {
    const go = next.querySelector("#goIslandBtn");
    if (go) go.addEventListener("click", () => {
      $("rewardModal").hidden = true;
      switchView("adventure");
      chooseIsland(extra.newIsland);
      window.scrollTo(0, 0);
    });
  }
  $("rewardClose").className = hasNext ? "secondary" : "primary";
  $("rewardClose").textContent = t("keepExploring");
  $("rewardText").scrollTop = 0;
  $("rewardModal").hidden = false;
}

function rewardBits(e) {
  return currentLang === "ru"
    ? [`+${ruN(e.fish, "fish")} 🐟`, `+${ruN(e.coins, "coin")} 🪙`, `+${ruN(e.stars, "star")} ⭐`]
    : [`+${e.fish} fish 🐟`, `+${e.coins} coin${e.coins === 1 ? "" : "s"} 🪙`, `+${e.stars} star${e.stars === 1 ? "" : "s"} ⭐`];
}

function rescueQuote(animal) {
  const bank = (currentLang === "ru" ? RESCUE_DIALOGUES_RU : RESCUE_DIALOGUES)[animal.name];
  if (!bank) return "";
  const player = escapeHtml(getActiveProfile()?.name || t("explorer"));
  return `<p class="rescue-quote">«${bank[Math.floor(Math.random()*bank.length)].replace(/{name}/g, player)}»</p>`;
}

// S7: ghost silhouette of the next building Sausage hasn't unlocked yet.
// Shows kids exactly where the town is about to grow and how many stars are
// left, so the scene always promises something instead of just listing it
// in a separate grid below.
function townGhostHtml(positions) {
  const next = nextBuilding();
  if (!next) return "";
  const [left, bottom, depth] = positions[next.id];
  const finale = next.id === 7 ? " is-finale" : "";
  const far    = depth === "far" ? " is-far" : "";
  const need = Math.max(0, next.cost - state.stars);
  const badge = currentLang === "ru"
    ? `⭐ ${need} до постройки: ${buildingName(next)}`
    : `⭐ ${need} to build ${buildingName(next)}`;
  // The badge is a UI caption, not scenery, so it is a SIBLING of the ghost
  // rather than a child. Two reasons: `.town-ghost-wrap` sets a z-index and
  // therefore a stacking context, so a nested badge can never rise above the
  // friends row (z-index 5, deliberately over every building) — it ended up
  // half-hidden behind a walrus. And as a direct child of the scene the badge
  // can be pinned to the scene's own edge.
  //
  // Buildings sit anywhere from left:7% (Lighthouse) to left:94% (Arctic
  // Museum). Centred on an edge building the badge cannot fit at phone
  // widths, so near an edge it pins to that edge instead of the building.
  const side = left >= 70 ? " badge-end" : left <= 30 ? " badge-start" : "";
  // Edge variants get their `left`/`right` from CSS — emitting an inline
  // `left:${left}%` here would win over the class and undo the pinning.
  const badgePos = side
    ? `bottom:calc(${bottom}% - 20px)`
    : `left:${left}%;bottom:calc(${bottom}% - 20px)`;
  return `<div class="town-ghost-wrap${finale}${far}" style="left:${left}%;bottom:${bottom}%" aria-hidden="true">
    <div class="town-building-ghost">${buildingSvg(next.id)}</div>
  </div>
  <div class="town-ghost-badge${side}" style="${badgePos}" aria-hidden="true">${badge}</div>`;
}

// S7: a recognizable little fish for the swimming background decoration —
// was a plain yellow CSS oval+triangle, easy to mistake for a water splash.
// Three real Arctic species as colour variants so it's not one fish on loop.
function townFishSvg(variant = 0) {
  const palettes = [
    { body:"#5fc6e8", belly:"#8fdaf0", fin:"#3aa8cc" }, // 0 Arctic cod
    { body:"#c9d6e0", belly:"#eef3f6", fin:"#9fb0bd" }, // 1 Capelin — paler, silvery
    { body:"#5ca8c2", belly:"#ffb8c4", fin:"#3f8aa0" }, // 2 Arctic char — pink belly
  ];
  const p = palettes[variant] || palettes[0];
  const spots = variant === 2
    ? `<circle cx="24" cy="10" r="1" fill="#ffe1e8"/><circle cx="31" cy="15" r="1" fill="#ffe1e8"/>`
    : "";
  return `<svg viewBox="0 0 48 26" aria-hidden="true">
    <path d="M10 13 0 3 4 13 0 23Z" fill="${p.fin}"/>
    <ellipse cx="28" cy="13" rx="15" ry="9" fill="${p.body}"/>
    <ellipse cx="28" cy="17" rx="11" ry="4" fill="${p.belly}" opacity=".7"/>
    <path d="M20 5Q27-1 32 5Q27 7 20 5Z" fill="${p.fin}"/>
    ${spots}
    <circle cx="36" cy="10" r="2.4" fill="#143247"/>
    <circle cx="36.8" cy="9.2" r=".9" fill="#fff"/>
  </svg>`;
}

// ─── Town ─────────────────────────────────────────────────────────────────────
// S7: positions are clustered onto one shared ground band instead of scattered
// across the whole scene, with Ice Castle (id 7, the priciest/finale building)
// centered, set slightly further back, and rendered larger via .is-finale.
function renderTown() {
  // Layout is a staged composition, not a scatter. Two depth rows on the snow
  // band — a FAR row set higher up and drawn ~20% smaller, and a NEAR row at
  // full size in front of it — with the friends walking along the very front.
  //
  // Everything here is bottom-anchored and `left` is the object's CENTRE (the
  // CSS pairs each width with a matching negative margin-left). The old table
  // anchored by top-left with no centring, so the real footprint of every
  // building started at its `left` and ran a further ~20% right: neighbours
  // ran into each other, the castle sat on top of Seal House and Penguin
  // Village, the school label landed on the castle, and the friends row cut
  // straight through all of it.
  //
  // Slots are interleaved so the two rows fill each other's gaps — the
  // "checkerboard" effect — and no two objects in the SAME row overlap in x.
  const FAR = "far", NEAR = "near";
  const positions = [
    [ 8, 16, NEAR],  // 0 Fish Market
    [ 7, 27, FAR],   // 1 Lighthouse
    [37, 27, FAR],   // 2 Aquarium
    [28, 16, NEAR],  // 3 Seal House
    [22, 27, FAR],   // 4 Penguin Village
    [72, 16, NEAR],  // 5 Harbor
    [94, 27, FAR],   // 6 Arctic Museum
    // Right of centre by enough that the School's roof label clears its
    // left tower — the two used to sit on top of each other at 50%.
    [72, 33, FAR],   // 7 Ice Castle
  ];
  // The School is the one building the player actually opens (times table,
  // rules, drills, "How to count"), so it takes the strongest spot in the
  // composition: dead centre, in the NEAR row, standing in front of the
  // castle. The castle keeps the centre of the FAR row and is raised a little
  // so its towers and crown still clear the schoolhouse roof behind it.
  const SCHOOL_POS = [50, 14];
  const depthClass = d => d === FAR ? " is-far" : "";

  // S6: Living Town — aurora, stars, snowflakes
  const starCount = 18;
  const stars = Array.from({length:starCount}, (_,i) => {
    const dur  = 1.5 + Math.random()*3;
    const del  = Math.random()*4;
    return `<div class="town-star" style="left:${Math.random()*100}%;top:${Math.random()*40}%;width:${2+Math.random()*3}px;height:${2+Math.random()*3}px;animation-duration:${dur}s;animation-delay:${del}s"></div>`;
  }).join("");

  const flakeEmojis = ["❄","❅","❆","✦"];
  const flakes = Array.from({length:8}, (_,i) => {
    const dur = 4+Math.random()*5;
    const del = Math.random()*6;
    return `<div class="town-flake" style="left:${Math.random()*90}%;animation-duration:${dur}s;animation-delay:${del}s">${flakeEmojis[i%4]}</div>`;
  }).join("");

  const auroraHtml = `<div class="town-aurora"><div class="town-aurora-band"></div><div class="town-aurora-band"></div><div class="town-aurora-band"></div>${stars}${flakes}</div>`;
  const groundHtml = `<div class="town-ground-back"></div><div class="town-ground-snow"></div>`;

  const livelyExtras = `
    ${auroraHtml}
    ${groundHtml}
    <span class="town-fish" style="left:-50px;top:50%;animation-delay:0s;animation-duration:17s">${townFishSvg(0)}</span>
    <span class="town-fish" style="left:-130px;top:62%;animation-delay:4s;animation-duration:21s">${townFishSvg(1)}</span>
    <span class="town-fish" style="left:-90px;top:44%;animation-delay:9s;animation-duration:19s">${townFishSvg(2)}</span>
    <span class="town-splash" style="left:76%;bottom:24%"></span>
    <span class="town-critter" style="left:42%;bottom:22%">${animalSvg(1)}</span>
    <span class="town-critter" style="left:68%;bottom:21%;animation-delay:1s">${animalSvg(8)}</span>
  `;
  $("townScene").innerHTML = livelyExtras +
    buildings.map((b,i) => {
      if (!state.buildings.includes(b.id)) return "";
      const [left,bottom,depth] = positions[i];
      const finale = b.id === 7 ? " is-finale" : "";
      return `<button class="town-building${finale}${depthClass(depth)}" style="left:${left}%;bottom:${bottom}%" data-building="${b.id}" aria-label="${buildingName(b)}">${buildingSvg(b.id)}</button>`;
    }).join("") +
    `<button class="town-building town-school" style="left:${SCHOOL_POS[0]}%;bottom:${SCHOOL_POS[1]}%" data-school="1" aria-label="${currentLang==="ru"?"Морская школа — таблица и правила":"Sea School — times table and rules"}"><span class="town-school-label">${currentLang==="ru"?"🎓 Школа":"🎓 School"}</span>${schoolBuildingSvg()}</button>` +
    townGhostHtml(positions) +
    decorations.map(d => {
      if (!state.decorations.includes(d.id)) return "";
      return `<div class="town-decor" style="left:${d.left}%;${d.anchor}:${d.pos}%" data-decor="${d.id}" aria-hidden="true">${decorationSvg(d.id)}</div>`;
    }).join("") +
    state.animals.slice(0,9).map((id,i) => {
      const a       = animals.find(x => x.id === id);
      const feeds   = (state.animalFeeds && state.animalFeeds[id]) || 0;
      const canFeed = state.fish >= FEED_COST;
      const badge   = feeds > 0 ? `❤️${feeds}` : "🐟";
      const label   = currentLang === "ru"
        ? `Покормить: ${a ? charName(a.name) : "друг"} — ${FEED_COST} рыбки`
        : `Feed ${a ? a.name : "friend"} — ${FEED_COST} fish`;
      // Friends walk the front of the scene in two staggered depths. The old
      // 8%-per-friend step was narrower than a friend is wide, so nine of them
      // piled into a single overlapping clump across the middle of the town.
      // 11% apart, so same-row neighbours (22% apart) never touch and the two
      // rows sit 8.5% of the scene height from each other.
      const left   = 6 + i * 11;
      const bottom = i % 2 === 0 ? 3 : 11.5;
      return `<button class="town-friend${canFeed?"":" feed-disabled"}" style="left:${left}%;bottom:${bottom}%;animation-delay:${i*.25}s" data-feed="${id}" ${canFeed?"":"disabled"} aria-label="${label}">${animalSvg(id)}<span class="town-friend-badge">${badge}</span></button>`;
    }).join("");
  const scene = $("townScene");
  if (scene && !scene.dataset.bound) {
    scene.dataset.bound = "1";
    scene.addEventListener("click", e => {
      const feedBtn = e.target.closest("[data-feed]");
      if (feedBtn) {
        if (!feedBtn.disabled) feedAnimal(Number(feedBtn.dataset.feed));
        return;
      }
      const schoolBtn = e.target.closest("[data-school]");
      if (schoolBtn) { playSound("tap"); openSchool(); return; }
      const btn = e.target.closest("[data-building]");
      if (!btn) return;
      const building = buildings[Number(btn.dataset.building)];
      const bName = currentLang === "ru" ? (buildingNamesRu[building.id] || building.name) : building.name;
      toast(currentLang === "ru" ? `Сегодня в «${bName}» гость!` : `${bName} has a visitor today!`);
      speak("town");
    });
  }
  const ru = currentLang === "ru";
  $("townGrid").innerHTML = buildings.map(b => {
    const built = state.buildings.includes(b.id);
    const starsNeeded = Math.max(0, b.cost - state.stars);
    const bName = ru ? (buildingNamesRu[b.id] || b.name) : b.name;
    const desc = built
      ? t("buildingOpen")
      : starsNeeded > 0
        // QA S-03: singular/plural on both sides ("1 звёзд"/"1 stars" before).
        ? (ru ? `Нужно ещё ${starsNeeded} ${ruPluralStars(starsNeeded)} и прогресс в миссиях.`
              : `Need ${starsNeeded} more ${starsNeeded === 1 ? "star" : "stars"} and mission progress.`)
        : t("buildingLocked");
    return `<article class="item-card ${built?"":"locked"}">${buildingSvg(b.id)}<h3>${bName}</h3>
      <p>${desc}</p></article>`;
  }).join("");
  // P9: Town Decorations grid — coins-based, same buy-row pattern as the shop
  $("decorGrid").innerHTML = decorations.map(d => {
    const owned = state.decorations.includes(d.id);
    return `<article class="item-card">${decorationSvg(d.id)}<h3>${decorName(d.id)}</h3>
      <p>${owned ? t("decorOwned") : t("decorAvailable")}</p>
      <div class="buy-row"><b>${d.cost} ${t("coins")}</b>
        <button data-decor-buy="${d.id}" ${owned||state.coins<d.cost?"disabled":""} aria-label="${owned?t("owned"):(t("buy")+" "+decorName(d.id)+" — "+d.cost)}">${owned?t("owned"):t("buy")}</button>
      </div></article>`;
  }).join("");
  const decorGrid = $("decorGrid");
  if (decorGrid && !decorGrid.dataset.bound) {
    decorGrid.dataset.bound = "1";
    decorGrid.addEventListener("click", e => {
      const btn = e.target.closest("[data-decor-buy]");
      if (btn && !btn.disabled) buyDecoration(Number(btn.dataset.decorBuy));
    });
  }
  const lcBtn = $("luckyCatchEntryBtn");
  if (lcBtn) {
    lcBtn.disabled = !canAffordLuckyCatch();
    lcBtn.textContent = currentLang === "ru"
      ? `🎣 Рыбалка (${LUCKY_CATCH_COST} 🐟)`
      : `🎣 Go Fishing (${LUCKY_CATCH_COST} 🐟)`;
  }
}

const FEED_COST = 2;
// P14: milestone flavor text shown when a feed count hits a nice round
// number — purely celebratory, nothing is ever required and nothing ever
// decays. Feeding (or never feeding) a friend has zero downside either way.
const FEED_MILESTONES = {
  5:  { en:"loves the snacks!",                 ru:"обожает рыбные перекусы!" },
  10: { en:"is your best friend now!",          ru:"теперь твой лучший друг!" },
  25: { en:"can't imagine the Arctic without you!", ru:"не представляет Арктику без тебя!" },
};

function renderAlbum() {
  $("albumGrid").innerHTML = animals.map(a => {
    const rescued = state.animals.includes(a.id);
    const feeds   = (state.animalFeeds && state.animalFeeds[a.id]) || 0;
    const feedRow = rescued ? `<div class="feed-row">
        <button class="feed-btn" data-feed="${a.id}" ${state.fish<FEED_COST?"disabled":""} aria-label="${currentLang==="ru"?`Покормить: ${charName(a.name)} — ${FEED_COST} рыбки`:`Feed ${a.name} — ${FEED_COST} fish`}">🐟 ${currentLang==="ru"?"Покормить":"Feed"} (${FEED_COST})</button>
        ${feeds>0 ? `<span class="feed-count">${currentLang==="ru"?"Покормлен":"Fed"} ${feeds}×</span>` : ""}
      </div>` : "";
    const speciesLabel = currentLang === "ru" ? (animalSpeciesRu[a.id] || a.species) : a.species;
    const factLabel    = currentLang === "ru" ? (animalFactRu[a.id] || a.fact) : a.fact;
    return `<article class="item-card ${rescued?"":"locked"}">${animalSvg(a.id)}<h3>${rescued?charName(a.name):t("hiddenFriend")}</h3>
      <p>${rescued?`${speciesLabel}: ${factLabel}`:t("completeStory")}</p>
      ${feedRow}</article>`;
  }).join("");
  const albumGrid = $("albumGrid");
  if (albumGrid && !albumGrid.dataset.bound) {
    albumGrid.dataset.bound = "1";
    albumGrid.addEventListener("click", e => {
      const btn = e.target.closest("[data-feed]");
      if (!btn || btn.disabled) return;
      feedAnimal(Number(btn.dataset.feed));
    });
  }
}

function feedAnimal(id) {
  if (state.fish < FEED_COST) return;
  const a = animals.find(x => x.id === id);
  if (!a) return;
  state.fish -= FEED_COST;
  state.animalFeeds = state.animalFeeds || {};
  state.animalFeeds[id] = (state.animalFeeds[id] || 0) + 1;
  const count     = state.animalFeeds[id];
  const milestone = FEED_MILESTONES[count];
  playSound("coin");
  react("excited");
  toast(milestone
    ? `${charName(a.name)} ${currentLang === "ru" ? milestone.ru : milestone.en}`
    : (currentLang === "ru" ? `${charName(a.name)} рад рыбке! 🐟` : `${a.name} enjoyed the fish! 🐟`));
  checkAchievements();
  save();
  renderAlbum();
  renderTown();
  renderHeader();
}

function renderShop() {
  $("shopGrid").innerHTML = shop.filter(s => !s.earnedOnly).map(s => {
    const owned    = state.shop.includes(s.id);
    const equipped = isEquipped(s);
    const statusText = owned ? (equipped ? t("equippedOnSausage") : t("ownedEquipInMySeal")) : t("visibleReward");
    return `<article class="item-card">${costumeSvg(s.id)}<h3>${shopName(s)}</h3>
      <p>${statusText}</p>
      <div class="buy-row"><b>${s.cost} ${t("coins")}</b>
        <button data-shop="${s.id}" ${owned||state.coins<s.cost?"disabled":""} aria-label="${owned?t("owned"):(t("buy")+" "+shopName(s)+" — "+s.cost)}">${owned?t("owned"):t("buy")}</button>
      </div></article>`;
  }).join("");
  const shopGrid = $("shopGrid");
  if (shopGrid && !shopGrid.dataset.bound) {
    shopGrid.dataset.bound = "1";
    shopGrid.addEventListener("click", e => {
      const btn = e.target.closest("[data-shop]");
      if (btn && !btn.disabled) buyItem(Number(btn.dataset.shop));
    });
  }
}

function buyItem(id) {
  const item = shop[id];
  if (state.coins >= item.cost && !state.shop.includes(item.id)) {
    state.coins -= item.cost;
    state.shop.push(item.id);
    equipWithZoneCheck(item);
    playSound("coin");
    react("excited");
    toast(`${shopName(item)} ${t("unlockedAndEquipped")}`);
    checkAchievements();
    save();
    renderAll();
  }
}

function renderCloset() {
  // P14: one chip per body zone, not per item type — several zones can be
  // filled at once. A two-zone item (the Guardian Cape) shows under both of
  // the zones it takes up, which is the honest answer to "why can't I also
  // wear a crown".
  const equippedItems = EQUIP_ZONES.map(zone => {
    const id = state.equipped[zone];
    return { zone, item: (id === null || id === undefined) ? null : shop.find(s => s.id === id) };
  });
  const zoneLabel = zone => t("zone_" + zone);

  // P14: the badge column that used to hang beside the preview said exactly
  // what the summary chips below say, and with five zones instead of three
  // slots it turned into a wall of text over the seal. Chips only now.

  // S6: Summary chips row — every zone, so an empty one reads as an invitation.
  const summaryHtml = `<div class="equipped-summary">${equippedItems.map(({zone,item}) =>
    item
      ? `<span class="equipped-summary-chip">${zoneLabel(zone)}: <b>${shopName(item)}</b></span>`
      : `<span class="equipped-summary-chip empty">${zoneLabel(zone)}: ${t("zoneEmpty")}</span>`
  ).join("")}</div>`;

  // Clear the pre-P14 badge column if an older render left one behind.
  const previewEl = document.querySelector(".seal-preview");
  if (previewEl) {
    const existing = previewEl.querySelector(".equipment-overlay");
    if (existing) existing.remove();
  }

  $("equippedList").innerHTML = summaryHtml;
  $("closetGrid").innerHTML   = shop.map(item => {
    const owned  = state.shop.includes(item.id);
    const active = isEquipped(item);
    const lockedText = item.earnedOnly ? t("earnedOnlyLocked") : t("buyInRewards").replace("{cost}", item.cost);
    const wornOn = itemZones(item).map(zoneLabel).join(" + ");
    return `<article class="item-card ${owned?"":"locked"}">${costumeSvg(item.id)}<h3>${shopName(item)}</h3>
      <p>${owned?`${t("wornOn")}: ${wornOn}`:lockedText}</p>
      <button class="equip-btn ${active?"active":""}" data-equip="${item.id}" ${owned?"":"disabled"} aria-label="${active?t("unequip"):t("equip")+" "+shopName(item)}">${active?t("unequip"):t("equip")}</button></article>`;
  }).join("");
  const closetGrid = $("closetGrid");
  if (closetGrid && !closetGrid.dataset.bound) {
    closetGrid.dataset.bound = "1";
    closetGrid.addEventListener("click", e => {
      const btn = e.target.closest("[data-equip]");
      if (!btn || btn.disabled) return;
      const item = shop[Number(btn.dataset.equip)];
      if (!item) return;
      // S9: clicking an already-equipped item now unequips it (back to bare
      // Sausage for that zone) instead of being a one-way-only action.
      if (isEquipped(item)) {
        unequipItem(item);
      } else {
        // P14: only the items sharing a zone come off, and the toast names
        // them — silently losing a hat you liked is what made this confusing.
        const replaced = equipWithZoneCheck(item);
        if (replaced.length) {
          const names = replaced.map(shopName).join(", ");
          toast(currentLang === "ru"
            ? `«${shopName(item)}» и «${names}» занимают одно место — теперь на Тюлене «${shopName(item)}».`
            : `${shopName(item)} and ${names} share the same spot — wearing ${shopName(item)} now.`);
        }
      }
      react("excited");
      save();
      renderCloset();
      applySealLook();
    });
  }
}

function renderAchievements() {
  const unlocked = new Set(state.achievements);
  $("achievementProgress").textContent = currentLang === "ru"
    ? `${unlocked.size} из ${achievementNames.length} открыто`
    : `${unlocked.size} of ${achievementNames.length} unlocked`;
  $("achievementGrid").innerHTML = achievementNames.map((name,i) =>
    `<article class="item-card achievement ${unlocked.has(i)?"unlocked":"locked"}">
      <span class="achievement-badge">${ACHIEVEMENT_ICONS[i] || "⭐"}</span>
      <h3>${achievementName(i)}</h3><p>${unlocked.has(i)?t("achUnlocked"):t("achLocked")}</p>
    </article>`
  ).join("");
}

// ─── P9: Daily Challenge with narrative ──────────────────────────────────────
function renderDaily() {
  if (state.daily.date !== todayKey()) {
    state.daily     = { date:todayKey(), solved:0, claimed:false };
    state.dailySpecial = dailySpecialName();
  }
  if (!state.dailySpecial) state.dailySpecial = dailySpecialName();

  // P9: pick a narrative based on day of week
  const dayIdx = new Date().getDay() % dailyNarratives.length;
  const narrativeText = currentLang === "ru" ? dailyNarrativesRu[dayIdx] : dailyNarratives[dayIdx].text;
  const remaining = Math.max(0, 5 - state.daily.solved);

  $("dailyText").textContent = state.daily.claimed
    ? t("dailyClaimed")
    : narrativeText + (currentLang === "ru" ? ` (осталось ${remaining})` : ` (${remaining} more to go)`);
  const streakBonus = Math.min(20, state.streak.count*3);
  const specialName = dailySpecialDisplay(state.dailySpecial);
  const specialIcon = DAILY_SPECIAL_ICONS[state.dailySpecial]||"✨";
  $("dailyBonus").textContent = currentLang === "ru"
    ? `Приз дня: ${specialIcon} ${specialName}. Бонус за серию: +${streakBonus} рыбок и монет.`
    : `Today's treasure: ${specialIcon} ${specialName}. Streak bonus: +${streakBonus} fish and coins.`;
  $("dailyBtn").disabled      = state.daily.claimed;

  // P9: show collected daily specials if any
  const collectedEl = $("dailyCollected");
  if (collectedEl) {
    if (state.specialCosmetics.length > 0) {
      collectedEl.innerHTML = `<p class="daily-collected-label">${t("yourCollection")} (${state.specialCosmetics.length}):</p>
        <div class="daily-collected-grid">${state.specialCosmetics.map(n=>`<span class="daily-badge">${DAILY_SPECIAL_ICONS[n]||"✨"} ${dailySpecialDisplay(n)}</span>`).join("")}</div>`;
      collectedEl.hidden = false;
    } else {
      collectedEl.hidden = true;
    }
  }

  // P11: streak grid shows progress through the *current* 7-day cycle so it
  // stays meaningful past day 7, plus a summary line with the real streak
  // count, next milestone, and any banked freeze tokens.
  const dayInCycle = state.streak.count > 0 ? ((state.streak.count - 1) % 7) + 1 : 0;
  const dayWord = currentLang === "ru" ? "День" : "Day";
  const doneWord = currentLang === "ru" ? " — выполнено" : " - completed";
  $("streakGrid").innerHTML = Array.from({length:7}, (_,i) =>
    `<div class="day ${i < dayInCycle?"done":""}" aria-label="${dayWord} ${i+1}${i<dayInCycle?doneWord:""}">${dayWord}<br>${i+1}</div>`
  ).join("");

  const milestones     = [7, 14, 30, 60, 100];
  const nextMilestone  = milestones.find(m => m > state.streak.count);
  const freezeTokens   = state.streak.freezeTokens || 0;
  const streakSummaryEl = $("streakSummary");
  if (streakSummaryEl) {
    streakSummaryEl.innerHTML = currentLang === "ru"
      ? `<p>🔥 Серия: ${state.streak.count} ${state.streak.count===1?"день":"дней"}${nextMilestone?` · значок на ${nextMilestone}-й день`:""}</p>
         <p>❄️ ${freezeTokens} заморозк${freezeTokens===1?"а":"и"} серии в запасе</p>`
      : `<p>🔥 Streak: ${state.streak.count} day${state.streak.count===1?"":"s"}${nextMilestone?` · next badge at day ${nextMilestone}`:""}</p>
         <p>❄️ ${freezeTokens} streak freeze${freezeTokens===1?"":"s"} banked — auto-protects one missed day</p>`;
  }
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
// ─── Dashboard ────────────────────────────────────────────────────────────────
function renderDashboard() {
  const prof        = getActiveProfile();
  const accuracy    = state.solved ? Math.round((state.correct/state.solved)*100) : 0;
  // Strong/weak are only meaningful for topics the child has actually met.
  // Every topic is pre-seeded at {correct:0, wrong:0}, and weakness() scores an
  // untouched topic (1/3) as worse than a perfectly answered one (1/13) — so
  // ranking the raw list and taking the bottom three reported topics that had
  // never come up, and kept reporting three "weak" topics at 100% accuracy.
  // Attempted topics only, and a topic has to genuinely be below par to be
  // named. WEAK_MIN_ATTEMPTS stops one unlucky miss on a fresh topic from
  // labelling it a weakness.
  const WEAK_MIN_ATTEMPTS = 4;
  const WEAK_MAX_ACCURACY = 0.7;
  const STRONG_MIN_ACCURACY = 0.8;
  const attempted = Object.entries(state.topics)
    .map(([key, v]) => ({ key, total: v.correct + v.wrong, acc: (v.correct + v.wrong) ? v.correct/(v.correct+v.wrong) : 0 }))
    .filter(x => x.total > 0);
  const strongList = attempted
    .filter(x => x.acc >= STRONG_MIN_ACCURACY)
    .sort((a,b) => b.acc - a.acc || b.total - a.total)
    .slice(0,3);
  const weakList = attempted
    .filter(x => x.total >= WEAK_MIN_ATTEMPTS && x.acc < WEAK_MAX_ACCURACY)
    .sort((a,b) => a.acc - b.acc || b.total - a.total)
    .slice(0,3);
  const strong = strongList.map(x => topicLabel(x.key)).join(", ")
    || (attempted.length ? t("keepPracticing") : t("playToDiscover"));
  const weak = weakList.map(x => topicLabel(x.key)).join(", ")
    || (attempted.length ? t("noWeakTopics") : t("playToDiscover"));
  const minutes     = Math.round((state.timePlayed+(Date.now()-state.startedAt)/1000)/60);
  const missionTotal= Object.values(state.missions).reduce((a,b)=>a+b,0);
  const langDisplay = currentLang === "learn" ? "📖 Learning" : currentLang === "ru" ? "🇷🇺 Русский" : "🇺🇸 English";

  // S6: Accuracy ring
  const circ     = Math.PI * 2 * 34;
  const filled   = circ * (accuracy / 100);
  const ringColor= accuracy >= 80 ? "#4fd6a8" : accuracy >= 55 ? "#ffd45a" : "#ff7b7b";
  const accuracyRingHtml = `
    <div class="parent-chart-area">
      <p class="parent-chart-title">${t("accuracy")}</p>
      <div class="accuracy-ring-wrap">
        <div class="accuracy-ring">
          <svg viewBox="0 0 88 88">
            <circle cx="44" cy="44" r="34" fill="none" stroke="#e0f0f8" stroke-width="9"/>
            <circle cx="44" cy="44" r="34" fill="none" stroke="${ringColor}" stroke-width="9"
              stroke-dasharray="${filled.toFixed(1)} ${(circ-filled).toFixed(1)}"
              stroke-linecap="round"/>
          </svg>
          <div class="accuracy-ring-text">
            <span class="accuracy-ring-pct">${accuracy}%</span>
            <span class="accuracy-ring-lbl">${t("accShort")}</span>
          </div>
        </div>
        <div class="accuracy-stats-list">
          <div class="accuracy-stat-item">${t("solvedProblems")} <span>${state.solved}</span></div>
          <div class="accuracy-stat-item">${t("correctLabel")} <span>${state.correct}</span></div>
          <div class="accuracy-stat-item">${t("wrongLabel")} <span>${state.wrong}</span></div>
          <div class="accuracy-stat-item">${t("timePlayed")} <span>${minutes} ${t("minutesShort")}</span></div>
        </div>
      </div>
    </div>`;

  // S6: Topic performance bars
  const playedTopics = Object.entries(state.topics)
    .map(([key, v]) => ({ key, total: v.correct + v.wrong, acc: v.correct + v.wrong > 0 ? Math.round(v.correct/(v.correct+v.wrong)*100) : null }))
    .filter(x => x.total > 0)
    .sort((a,b) => b.total - a.total)
    .slice(0, 8);
  const topicBarsHtml = playedTopics.length > 0 ? `
    <div class="parent-chart-area">
      <p class="parent-chart-title">${t("topicPerformance")}</p>
      <div class="topic-bar-chart">
        ${playedTopics.map(({ key, acc }) => {
          const cls = acc === null ? "mid" : acc >= 80 ? "strong" : acc >= 55 ? "mid" : "weak";
          const pct = acc ?? 0;
          return `<div class="topic-bar-row">
            <span class="topic-bar-label">${topicLabel(key)}</span>
            <div class="topic-bar-track"><div class="topic-bar-fill ${cls}" style="width:${pct}%"></div></div>
            <span class="topic-bar-pct">${acc !== null ? acc+"%" : "—"}</span>
          </div>`;
        }).join("")}
      </div>
    </div>` : "";

  // S6: Island progress timeline
  const worldBars   = worlds.map(w => {
    const done = completedMissions(w.id);
    const pct  = done / 5 * 100;
    const wName= t(`world${w.id}`) || w.name;
    return `<div class="timeline-bar" style="height:${Math.max(4,pct*0.54)}px" data-label="${wName}: ${done}/5"></div>`;
  }).join("");
  const worldLabels = worlds.map(w => `<span class="timeline-label">${w.id+1}</span>`).join("");
  const timelineHtml = `
    <div class="parent-chart-area">
      <p class="parent-chart-title">${t("islandProgressTitle")}</p>
      <div class="progress-timeline">${worldBars}</div>
      <div class="timeline-labels">${worldLabels}</div>
    </div>`;

  // Stat overview cards
  const statCards = [
    [t("playerLabel") || "Player",         prof ? `${prof.emoji} ${escapeHtml(prof.name)}` : "—"],
    [t("languageLabel") || "Language",     langDisplay],
    [t("currentLevel"),                    state.level],
    [t("missionProgress"),                 `${missionTotal}/40`],
    [t("townProgress"),                    `${state.buildings.length}/8`],
    [t("friendRescue"),                    `${state.animals.length}/${animals.length}`],
    [t("collection"),                      `${state.shop.length}/${shop.filter(s=>!s.earnedOnly).length}`],
    [t("strongTopics"),                    strong],
    [t("weakTopics"),                      weak],
  ].map(s => `<article class="stat-card"><h3>${s[0]}</h3><p>${s[1]}</p></article>`).join("");

  $("dashboard").innerHTML = `
    ${accuracyRingHtml}
    ${topicBarsHtml}
    ${timelineHtml}
    <p class="parent-section-title">${t("overview")}</p>
    <div style="display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(148px,1fr))">${statCards}</div>
  `;
}


// ─── S2: Mini-games (5 games, Treasure Hunt removed) ─────────────────────────
// ─── Mini-game session plumbing ──────────────────────────────────────────────
// Every mini-game runs open-ended async loops (rock/snowball spawn chains,
// Web Animations onfinish callbacks) that live in their own closure and only
// stop when that closure's own `active` flag is cleared by its end function.
// That was fine while the ONLY way out of a game was finishing it — but the
// skip button lets a child abandon a game mid-flight, leaving the old chain
// running and spawning rocks into the new game's stage (same #miniStage DOM
// node gets reused). `miniGen` is a generation token: every starter takes a
// fresh one, and every loop checks it's still the current generation before
// touching anything. Anything from a previous generation quietly no-ops.
let miniGen = 0;
// Rotation offset for the skip button. Deliberately NOT persisted and NOT
// folded into state.miniGamesPlayed — that field is a lifetime stat feeding
// achievements, so bumping it on a skip would award progress for a game the
// child never actually played.
let miniSkipOffset = 0;
// Detaches whatever the running game hung outside its own DOM nodes.
let _miniCleanup = null;

function stopMiniGame() {
  miniGen++;                       // stop any in-flight spawn loop
  if (miniGameTimer) { clearTimeout(miniGameTimer); miniGameTimer = null; }
  if (_miniCleanup) _miniCleanup();
  _miniCleanup = null;
}

function startMiniGame() {
  $("miniGame").hidden  = false;
  $("challenge").hidden = true;
  // Same treatment missions already get (P16): hide the map + seal card
  // rather than scrolling past them. scrollIntoView left a sliver of the map
  // above the stage on phones, which both wasted vertical space the game
  // needs and made it ambiguous whether you were still "on the map".
  const heroEl = document.querySelector(".hero");
  if (heroEl) heroEl.hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
  stopMiniGame();
  syncPlayMode();
  const gameIndex = (state.miniGamesPlayed + miniSkipOffset) % 5;
  if      (gameIndex === 0) startCatchFish();
  else if (gameIndex === 1) startFindPenguin();
  else if (gameIndex === 2) startIceSlide();
  else if (gameIndex === 3) startSnowballCatch();
  else                       startMatchPairs();
}

// Single exit path for the mini-game panel. There are three ways out (the
// header button, Android back, and the result screen's Return to Map) and
// each one has to undo everything startMiniGame() did — most importantly
// un-hide `.hero`, or the child lands on a page with no island map at all.
function closeMiniGame() {
  $("miniGame").hidden = true;
  stopMiniGame();
  const heroEl = document.querySelector(".hero");
  if (heroEl) heroEl.hidden = false;
  syncPlayMode();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// "Not feeling this one" — jump straight to the next mini-game without
// finishing or scoring the current one. Deliberately awards nothing: it's an
// escape hatch, not a way to farm the completion rewards.
function skipMiniGame() {
  if (miniGameTimer) { clearTimeout(miniGameTimer); miniGameTimer = null; }
  miniSkipOffset++;
  startMiniGame();
}

// Decorative scenery layer for a mini-game stage. Purely visual: absolutely
// positioned (so it is never a grid item in Match Pairs' grid stage), z-index
// 0 behind every gameplay element, and pointer-events:none so it can't eat
// the taps/drags that Snowball Catch and friends read off the stage itself.
// Each game gets art matching what it actually asks the player to DO —
// previously every stage was the same two-band blue gradient, so the fishing
// game, the sledding game and the snowball game all read as the same place.
// Each scene keeps its own gameplay corridor clear (see the per-game notes).
const MINI_SCENERY = {
  // Fish swim horizontally across the middle band; speed bar occupies the top
  // ~56px. Art is kept to the seabed and the far edges.
  catchfish: `
    <path d="M40 0 L120 300 L70 300 L10 0Z" fill="#eafdff" opacity=".14"/>
    <path d="M250 0 L320 300 L280 300 L215 0Z" fill="#eafdff" opacity=".1"/>
    <path d="M0 258 Q60 232 130 254 Q210 274 290 250 Q350 234 400 252 L400 300 L0 300Z" fill="#0e7c9b"/>
    <path d="M0 272 Q80 254 160 270 Q250 288 330 268 Q370 258 400 266 L400 300 L0 300Z" fill="#0a6480"/>
    <g fill="#2f9c8a" stroke="#0a4f63" stroke-width="2">
      <path d="M28 300 Q14 250 34 208 Q50 252 42 300Z"/>
      <path d="M52 300 Q44 244 66 202 Q76 250 68 300Z"/>
      <path d="M356 300 Q346 254 366 214 Q378 256 370 300Z"/>
    </g>
    <g fill="#ff9d6e" stroke="#0a4f63" stroke-width="2">
      <path d="M300 300 Q296 268 312 256 Q328 268 324 300Z"/>
      <circle cx="312" cy="262" r="5" fill="#ffd45a" stroke="none"/>
    </g>
    <g fill="#cdf3ff" opacity=".55">
      <circle cx="96" cy="196" r="5"/><circle cx="108" cy="162" r="3.5"/>
      <circle cx="344" cy="184" r="4.5"/><circle cx="332" cy="150" r="3"/>
      <circle cx="196" cy="212" r="4"/>
    </g>`,
  // Icebergs with the answer numbers sit low and centre; the problem chip is
  // pinned at the top. Scenery stays on the horizon and the far edges.
  penguin: `
    <circle cx="330" cy="52" r="30" fill="#fff6c8" opacity=".75"/>
    <circle cx="330" cy="52" r="19" fill="#fffdf0" opacity=".9"/>
    <g fill="#dff2ff">
      <path d="M0 150 L54 96 L104 150Z"/>
      <path d="M84 150 L134 104 L182 150Z"/>
      <path d="M250 150 L300 100 L352 150Z"/>
    </g>
    <g fill="#c3e6f8" opacity=".8">
      <path d="M22 150 L60 116 L100 150Z"/>
      <path d="M268 150 L302 120 L340 150Z"/>
    </g>
    <g fill="#ffffff" opacity=".85">
      <ellipse cx="60" cy="168" rx="34" ry="8"/>
      <ellipse cx="340" cy="176" rx="28" ry="7"/>
      <ellipse cx="196" cy="162" rx="22" ry="6"/>
    </g>`,
  // Rocks fall down the whole centre corridor (10%-90% of the width), the seal
  // sits low and the Left/Right buttons own the bottom strip — so the art is
  // pushed to the extreme edges and the top ridge line only.
  slide: `
    <g fill="#e3f4ff">
      <path d="M0 88 L70 20 L140 88Z"/>
      <path d="M120 88 L200 12 L280 88Z"/>
      <path d="M250 88 L322 24 L396 88Z"/>
    </g>
    <g fill="#cfe9fa" opacity=".85">
      <path d="M22 88 L72 44 L124 88Z"/>
      <path d="M262 88 L324 40 L388 88Z"/>
    </g>
    <path d="M0 84 Q100 74 200 84 Q300 94 400 82 L400 96 L0 96Z" fill="#ffffff"/>
    <path d="M0 96 Q40 130 26 190 Q14 244 34 300 L0 300Z" fill="#f2fbff"/>
    <path d="M400 96 Q362 132 376 192 Q388 246 368 300 L400 300Z" fill="#f2fbff"/>
    <g fill="#4a9a72" stroke="#2f6b50" stroke-width="2">
      <path d="M22 168 L34 140 L46 168Z"/><path d="M20 186 L34 154 L48 186Z"/>
      <rect x="31" y="184" width="6" height="12" fill="#7a5230" stroke="none"/>
      <path d="M356 196 L370 164 L384 196Z"/><path d="M354 214 L370 180 L386 214Z"/>
      <rect x="367" y="212" width="6" height="12" fill="#7a5230" stroke="none"/>
    </g>
    <g stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".35">
      <line x1="60" y1="132" x2="52" y2="168"/>
      <line x1="344" y1="140" x2="352" y2="176"/>
    </g>`,
  // Snowballs fall the full width; the bucket owns the bottom ~54px. Hills and
  // trees sit below the bucket line so nothing hides a falling ball.
  snowball: `
    <g fill="#ffffff" opacity=".75">
      <ellipse cx="70" cy="44" rx="34" ry="16"/><ellipse cx="98" cy="38" rx="26" ry="13"/>
      <ellipse cx="310" cy="60" rx="30" ry="14"/><ellipse cx="336" cy="54" rx="22" ry="11"/>
    </g>
    <g fill="#e8f4fd">
      <path d="M0 176 L58 122 L118 176Z"/>
      <path d="M288 176 L344 128 L400 176Z"/>
    </g>
    <path d="M0 244 Q70 218 148 240 Q230 264 306 238 Q356 222 400 236 L400 300 L0 300Z" fill="#ffffff"/>
    <path d="M0 268 Q80 250 168 266 Q252 282 330 264 Q368 256 400 262 L400 300 L0 300Z" fill="#eef8ff"/>
    <g fill="#4a9a72" stroke="#2f6b50" stroke-width="2">
      <path d="M28 250 L40 220 L52 250Z"/><rect x="37" y="248" width="6" height="12" fill="#7a5230" stroke="none"/>
      <path d="M348 246 L362 214 L376 246Z"/><rect x="359" y="244" width="6" height="13" fill="#7a5230" stroke="none"/>
    </g>
    <g fill="#dceefb"><circle cx="150" cy="252" r="9"/><circle cx="166" cy="256" r="6"/></g>`,
  // The card grid covers most of the stage — only the gaps show, so this is
  // deliberately a soft wash rather than distinct shapes.
  pairs: `
    <path d="M0 0 Q120 60 400 24 L400 0Z" fill="#a8e8ff" opacity=".45"/>
    <path d="M0 40 Q140 96 400 58 L400 24 Q120 60 0 0Z" fill="#8fd8f8" opacity=".3"/>
    <g fill="#ffffff" opacity=".7">
      <circle cx="52" cy="86" r="2.5"/><circle cx="148" cy="52" r="2"/><circle cx="256" cy="94" r="2.5"/>
      <circle cx="348" cy="60" r="2"/><circle cx="196" cy="140" r="2"/><circle cx="88" cy="188" r="2.5"/>
      <circle cx="320" cy="196" r="2"/><circle cx="244" cy="250" r="2.5"/><circle cx="120" cy="262" r="2"/>
    </g>`,
  // Shells are laid out at 25% and 58% from the top, so the sand detail sits
  // below them and along the edges.
  treasure: `
    <path d="M0 150 Q60 138 130 150 Q210 164 290 148 Q350 138 400 148 L400 300 L0 300Z" fill="#d9c187"/>
    <g stroke="#c4a96a" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7">
      <path d="M20 200 Q70 192 120 200"/><path d="M180 226 Q240 218 300 226"/>
      <path d="M60 262 Q120 254 180 262"/><path d="M250 272 Q310 264 370 272"/>
    </g>
    <g fill="#2f9c8a" stroke="#7a6434" stroke-width="2">
      <path d="M24 300 Q12 258 30 222 Q44 260 38 300Z"/>
      <path d="M372 300 Q384 256 366 220 Q352 258 358 300Z"/>
    </g>
    <g fill="#ff9d6e" stroke="#b06a44" stroke-width="2">
      <path d="M320 268 l8 -18 l8 18 l18 4 l-14 12 l4 18 l-16 -10 l-16 10 l4 -18 l-14 -12Z"/>
    </g>
    <g fill="#f4e0bb" opacity=".8"><circle cx="150" cy="284" r="5"/><circle cx="212" cy="292" r="4"/></g>`
};

function addMiniScenery(stage, kind) {
  const art = MINI_SCENERY[kind];
  if (!art) return;
  const layer = document.createElement("div");
  layer.className = "mini-scenery";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${art}</svg>`;
  stage.appendChild(layer);
}

// Simple fish icon used by the Catch Fish mini-game — body, tail fork, dorsal fin, eye
const FISH_SVG = `<svg viewBox="0 0 64 34" aria-hidden="true">
  <path d="M6 17 Q1 9 11 5 Q5 12 9 17 Q5 22 11 29 Q1 25 6 17Z" fill="#ff9d2e"/>
  <ellipse cx="36" cy="17" rx="22" ry="12.5" fill="#ffc23c"/>
  <path d="M30 5 Q37 -2 45 4 Q38 8 31 9Z" fill="#ff9d2e"/>
  <path d="M22 25 Q28 31 34 26" fill="none" stroke="#e88018" stroke-width="2" stroke-linecap="round"/>
  <path d="M30 17 h16" stroke="rgba(120,60,0,.18)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="50" cy="14" r="3.4" fill="#1c1c2e"/>
  <circle cx="51" cy="13" r="1.1" fill="#fff"/>
</svg>`;

// Mini-game 1: Catch Fish — fish swim across; catch 5 before they all escape to win
function startCatchFish() {
  $("miniTitle").textContent = t("catchFish_title");
  $("miniText").textContent  = t("catchFish_text");
  const stage = $("miniStage");
  const gen = ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-catchfish";
  addMiniScenery(stage, "catchfish");

  let fishSpeed = 9000; // ms to cross screen (slow)
  const speedBar = document.createElement("div");
  speedBar.className = "mini-speed-bar";
  speedBar.innerHTML = `
    <button class="speed-btn active" data-speed="9000">🐢 ${t("speedSlow")}</button>
    <button class="speed-btn" data-speed="5500">🐟 ${t("speedNormal")}</button>
    <button class="speed-btn" data-speed="3000">⚡ ${t("speedFast")}</button>`;
  stage.appendChild(speedBar);

  const TOTAL = 9;
  let caught   = 0;
  let resolved = 0;   // caught + escaped off-screen
  let finished = false;
  const fishEls = [];

  function finish() {
    if (finished || gen !== miniGen) return;
    finished = true;
    finishMiniGame(caught, "catchfish");
  }

  function spawnAll(speed) {
    if (gen !== miniGen) return;
    fishEls.forEach(f => f.remove());
    fishEls.length = 0;
    caught = 0; resolved = 0; finished = false;

    const stageW = stage.offsetWidth  || 360;
    const stageH = stage.offsetHeight || 260;
    const topMin = 56; // clears the speed-bar (~8px top + its own height)
    const safeH  = Math.max(30, stageH - topMin - 50);

    for (let i = 0; i < TOTAL; i++) {
      const fish = document.createElement("button");
      fish.className = "mini-target";
      fish.innerHTML = FISH_SVG;
      fish.style.left = `${-90 - i * 80}px`;
      fish.style.top  = `${topMin + Math.random() * safeH}px`;
      fish.style.setProperty("--swim-dist", `${stageW + 140}px`);
      fish.style.setProperty("--swim-dur",  `${speed + i * 200}ms`);
      fish.style.animationDelay = `${i * 0.3}s`;
      fish.setAttribute("aria-label", currentLang === "ru" ? "Поймай эту рыбку" : "Catch this fish");
      // A fish that reaches the far edge without being caught "escapes"
      fish.addEventListener("animationend", () => {
        if (fish.dataset.resolved) return;
        fish.dataset.resolved = "1";
        resolved++;
        if (resolved >= TOTAL) finish();
      });
      fish.addEventListener("click", () => {
        if (fish.dataset.resolved) return;
        fish.dataset.resolved = "1";
        caught++; resolved++;
        fish.style.opacity = "0";
        fish.style.pointerEvents = "none";
        state.fish += 2;
        playSound("coin");
        toast(currentLang === "ru" ? `+2 рыбки! (${caught}/5)` : `+2 fish! (${caught}/5)`);
        renderHeader();
        if (caught >= 5 || resolved >= TOTAL) finish();
      });
      stage.appendChild(fish);
      fishEls.push(fish);
    }
  }

  speedBar.querySelectorAll(".speed-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      speedBar.querySelectorAll(".speed-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      fishSpeed = Number(btn.dataset.speed);
      spawnAll(fishSpeed); // changing speed restarts the round fresh
    });
  });

  // Wait one frame so the stage has real dimensions before placing fish
  requestAnimationFrame(() => spawnAll(fishSpeed));
}

// Mini-game 2: Treasure Hunt — tap the right shell to find coins
function startTreasureHunt() {
  $("miniTitle").textContent = t("treasureHunt_title");
  $("miniText").textContent  = t("treasureHunt_text");
  const stage = $("miniStage");
  ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-treasure";
  addMiniScenery(stage, "treasure");

  const SHELLS = 6;
  const secretIdx = Math.floor(Math.random()*SHELLS);
  let attempts = 0;
  let done = false;

  for (let i=0; i<SHELLS; i++) {
    const shell = document.createElement("button");
    shell.className = "shell-btn";
    shell.setAttribute("aria-label", currentLang === "ru" ? `Ракушка ${i+1}` : `Shell ${i+1}`);
    shell.style.left = `${10+(i%3)*32}%`;
    shell.style.top  = `${i<3 ? 25 : 58}%`;
    shell.innerHTML  = `<svg viewBox="0 0 60 60" aria-hidden="true"><ellipse cx="30" cy="38" rx="22" ry="16" fill="#f4e0bb"/><path d="M10 38 Q30 8 50 38" fill="#e8c98a"/><line x1="30" y1="22" x2="30" y2="54" stroke="#c9a96e" stroke-width="2"/><line x1="15" y1="32" x2="45" y2="32" stroke="#c9a96e" stroke-width="2"/></svg>`;
    shell.addEventListener("click", () => {
      if (done) return;
      attempts++;
      if (i === secretIdx) {
        done = true;
        shell.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="10" y="28" width="40" height="26" rx="5" fill="#ffcb58"/><path d="M8 30 Q30 12 52 30z" fill="#e8a020"/><circle cx="30" cy="36" r="5" fill="#fff4a0"/></svg>`;
        const bonus = Math.max(5, 15-attempts*2);
        state.coins += bonus;
        playSound("coin");
        toast(currentLang === "ru" ? `Сокровище! +${ruN(bonus,"coin")} 🎁` : `Treasure! +${bonus} coins 🎁`);
        renderHeader();
        if (miniGameTimer) clearTimeout(miniGameTimer);
        miniGameTimer = setTimeout(() => finishMiniGame(5, "treasure"), 1200);
      } else {
        shell.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><ellipse cx="30" cy="38" rx="22" ry="16" fill="#d4c4a0"/><text x="30" y="42" text-anchor="middle" font-size="18">❌</text></svg>`;
        shell.disabled = true;
        // Count remaining enabled shells — if only the treasure one is left, reveal it
        const remaining = stage.querySelectorAll(".shell-btn:not(:disabled)").length;
        if (remaining <= 1 && !done) {
          done = true;
          // Auto-reveal the treasure shell
          const treasureShell = stage.querySelectorAll(".shell-btn:not(:disabled)")[0];
          if (treasureShell) {
            treasureShell.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="10" y="28" width="40" height="26" rx="5" fill="#ffcb58"/><path d="M8 30 Q30 12 52 30z" fill="#e8a020"/><circle cx="30" cy="36" r="5" fill="#fff4a0"/></svg>`;
            treasureShell.disabled = true;
          }
          const bonus = 3;
          state.coins += bonus;
          playSound("coin");
          toast(currentLang === "ru" ? `Нашёл! +${ruN(bonus,"coin")} 🎁` : `Found it! +${bonus} coins 🎁`);
          renderHeader();
          if (miniGameTimer) clearTimeout(miniGameTimer);
          miniGameTimer = setTimeout(() => finishMiniGame(3, "treasure"), 1400);
        }
      }
    });
    stage.appendChild(shell);
  }
  miniGameTimer = setTimeout(() => { if (!done) finishMiniGame(0, "treasure"); }, 18000);
}

// Mini-game 3: Find the Penguin — solve a problem, tap the iceberg with the right answer
// Difficulty -> topic pools. "Обычно" (normal) matches the old fixed mix;
// easy drops multiply/divide, hard drops the addition topics and adds
// missing-number problems.
const PENGUIN_DIFFICULTY_TOPICS = {
  easy:   ["add10","sub20"],
  normal: ["add20","sub20","multiply"],
  hard:   ["multiply","divide","missing"]
};
const PENGUIN_ROUNDS = 5;
// Optional per-round countdown — off by default (see roadmap note: rushing
// hurts a skill still being formed). Long enough that reading + solving a
// hard-difficulty problem isn't itself the challenge.
const PENGUIN_TIMER_SECONDS = 15;

// initialDifficulty/initialTimerOn carry the child's choices across the
// restart either toggle triggers — same contract as startSnowballCatch's
// initialSpeed (closure variables would snap back to defaults instead).
function startFindPenguin(initialDifficulty, initialTimerOn) {
  $("miniTitle").textContent = t("findPenguin_title");
  $("miniText").textContent  = t("findPenguin_text");
  const stage = $("miniStage");
  const gen = ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-penguin";
  addMiniScenery(stage, "penguin");

  const difficulty = PENGUIN_DIFFICULTY_TOPICS[initialDifficulty] ? initialDifficulty : "normal";
  const timerOn = !!initialTimerOn;

  // The HUD (difficulty bar, round counter, timer, problem) is laid out in
  // normal flow (.penguin-hud), NOT absolute-positioned pixel offsets —
  // this game has more top-of-stage chrome than any other mini-game
  // (Ice Slide/Snowball never combine a full difficulty bar with corner
  // chips), and RU labels ("Полегче"/"Обычно"/"Посложнее") plus longer
  // problem text (missing-number, 3-digit results) genuinely don't all fit
  // one absolute-positioned row on a narrow phone — verified by measuring
  // real rendered widths, not guessed. Flow layout adapts to any
  // width/text length automatically instead of needing new hardcoded
  // offsets every time content gets longer.
  const hud = document.createElement("div");
  hud.className = "penguin-hud";
  stage.appendChild(hud);

  const diffBar = document.createElement("div");
  diffBar.className = "mini-speed-bar";
  diffBar.innerHTML = [
    ["easy",   "🐣", t("penguinDiffEasy")],
    ["normal", "🐧", t("penguinDiffNormal")],
    ["hard",   "🦈", t("penguinDiffHard")]
  ].map(([key,icon,label]) => `<button class="speed-btn${key === difficulty ? " active" : ""}" data-diff="${key}">${icon} ${label}</button>`).join("");
  hud.appendChild(diffBar);
  diffBar.querySelectorAll(".speed-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.dataset.diff === difficulty) return;
      startFindPenguin(btn.dataset.diff, timerOn);
    });
  });

  const hudRow2 = document.createElement("div");
  hudRow2.className = "penguin-hud-row2";
  hud.appendChild(hudRow2);

  // Doubles as the toggle (tap to switch) and, once on, the live countdown.
  const timerEl = document.createElement("button");
  timerEl.type = "button";
  timerEl.className = "penguin-timer" + (timerOn ? " active" : "");
  timerEl.setAttribute("aria-pressed", timerOn);
  timerEl.setAttribute("aria-label", t("penguinTimerToggle"));
  timerEl.textContent = "⏱";
  timerEl.addEventListener("click", () => startFindPenguin(difficulty, !timerOn));
  hudRow2.appendChild(timerEl);

  const problemEl = document.createElement("div");
  problemEl.className = "penguin-problem";
  hudRow2.appendChild(problemEl);

  const scoreEl = document.createElement("div");
  scoreEl.className = "slide-score";
  hudRow2.appendChild(scoreEl);

  const colors = ["#e0f7ff","#c8f0ff","#b0e8ff","#d8f4ff","#f0fbff"];
  let roundIdx     = 0; // rounds completed so far
  let correctTotal = 0;

  function nextRound() {
    if (gen !== miniGen) return;
    if (roundIdx >= PENGUIN_ROUNDS) {
      finishMiniGame(correctTotal, "penguin");
      return;
    }
    scoreEl.textContent = t("findPenguin_progress").replace("{n}", roundIdx+1).replace("{total}", PENGUIN_ROUNDS);
    stage.querySelectorAll(".iceberg-btn").forEach(b => b.remove());

    const topic   = chooseTopic(PENGUIN_DIFFICULTY_TOPICS[difficulty]);
    const problem = generateProblem(topic);
    problemEl.textContent = problem.text;

    // Build 4 distinct wrong numbers alongside the correct answer
    let spread  = problem.answer < 10 ? 2 : problem.answer < 30 ? 4 : problem.answer < 100 ? 10 : 20;
    const wrong = [...wrongAnswers(problem)];
    let attempts = 0;
    while (wrong.length < 4 && attempts < 80) {
      attempts++;
      if (attempts % 15 === 0) spread += 3; // widen the search if small numbers run out of room
      const offset = Math.floor(Math.random()*(spread*2+1)) - spread || (Math.random()<.5?-1:1);
      const v = Math.max(0, problem.answer + offset);
      if (v !== problem.answer && !wrong.includes(v)) wrong.push(v);
    }
    const values    = shuffle([problem.answer, ...wrong.slice(0,4)]);
    const secretIdx = values.indexOf(problem.answer);

    let done = false;
    let countdownInterval = null;
    const clearCountdown = () => { if (countdownInterval) { clearInterval(countdownInterval); countdownInterval = null; } };

    const endRound = (correct, berg) => {
      if (done || gen !== miniGen) return;
      done = true;
      clearCountdown();
      if (miniGameTimer) clearTimeout(miniGameTimer);
      if (berg) {
        berg.querySelector(".iceberg-number")?.remove();
        berg.innerHTML += `<div class="penguin-found">${animalSvg(1)}</div>`;
      }
      if (correct) {
        correctTotal++;
        state.fish += 2;
        playSound("coin");
        react("excited");
      } else {
        playSound("wrong");
      }
      renderHeader();
      roundIdx++;
      miniGameTimer = setTimeout(() => { if (gen === miniGen) nextRound(); }, berg ? 1200 : 400);
    };

    values.forEach((val, i) => {
      const berg = document.createElement("button");
      berg.className = "iceberg-btn";
      berg.setAttribute("aria-label", currentLang === "ru" ? `Айсберг с числом ${val}` : `Iceberg showing ${val}`);
      berg.style.left   = `${8+(i*18)}%`;
      berg.style.bottom = `${25+Math.random()*15}%`;
      berg.innerHTML = `<svg viewBox="0 0 90 80" aria-hidden="true">
        <ellipse cx="45" cy="68" rx="40" ry="14" fill="${colors[i]}"/>
        <path d="M12 65 Q25 20 45 15 Q65 20 78 65z" fill="white"/>
        <path d="M20 65 Q32 35 45 28 Q58 35 70 65z" fill="${colors[i]}"/>
      </svg><span class="iceberg-number">${val}</span>`;
      berg.addEventListener("click", () => {
        if (done || gen !== miniGen) return;
        if (i === secretIdx) {
          endRound(true, berg);
        } else {
          berg.style.opacity = ".45";
          berg.disabled = true;
          playSound("wrong");
          const remaining = stage.querySelectorAll(".iceberg-btn:not(:disabled)");
          if (remaining.length <= 1) endRound(false, remaining[0] || null);
        }
      });
      stage.appendChild(berg);
    });

    if (miniGameTimer) clearTimeout(miniGameTimer);
    if (timerOn) {
      let secondsLeft = PENGUIN_TIMER_SECONDS;
      timerEl.classList.remove("urgent");
      timerEl.textContent = `⏱ ${secondsLeft}`;
      countdownInterval = setInterval(() => {
        if (done || gen !== miniGen) { clearCountdown(); return; }
        secondsLeft--;
        timerEl.textContent = `⏱ ${secondsLeft}`;
        timerEl.classList.toggle("urgent", secondsLeft <= 5);
        if (secondsLeft <= 0) endRound(false, null);
      }, 1000);
      _miniCleanup = clearCountdown;
      // Safety net in case the tab is backgrounded and setInterval stalls —
      // same guard pattern as the always-on 30s fallback below.
      miniGameTimer = setTimeout(() => endRound(false, null), (PENGUIN_TIMER_SECONDS + 3) * 1000);
    } else {
      timerEl.textContent = "⏱";
      miniGameTimer = setTimeout(() => endRound(false, null), 30000);
    }
  }

  nextRound();
}

// ─── P14: Lucky Catch — fish-gated math bonus game (the main fish sink) ──────
// Distinct from the free 5-game mini-game rotation above: this one costs
// fish to play, so it's the deliberate "save up and spend" loop the
// economy redesign needed. One question per round; 4 fish swim by, one
// carries the correct answer. Tapping the right one starts a brief
// auto-resolving "reeling in" beat (no need to hold a finger down — more
// forgiving for younger/less precise touch input) before paying out.
// Payout is coins/stars-weighted with only a small fish trickle back, so
// each round is a net fish sink even on success.
const LUCKY_CATCH_COST = 15;
let _luckyCatchResolved = false;

function canAffordLuckyCatch() { return state.fish >= LUCKY_CATCH_COST; }

function openLuckyCatchEntry() {
  if (!canAffordLuckyCatch()) {
    toast(currentLang === "ru"
      ? `Нужно ${LUCKY_CATCH_COST} 🐟 — у тебя ${state.fish}.`
      : `You need ${LUCKY_CATCH_COST} 🐟 — you have ${state.fish}.`);
    return;
  }
  state.fish -= LUCKY_CATCH_COST;
  renderHeader();
  renderTown();
  save();
  startLuckyCatch();
}

function startLuckyCatch() {
  const modal = $("luckyCatchModal");
  if (!modal) return;
  modal.hidden = false;
  _luckyCatchResolved = false;

  // Pull the topic from everything unlocked so far, reusing the same
  // weakness-weighted picker the adaptive world already uses, so this
  // bonus round is levelled to where the player actually is.
  const unlockedTopics = [...new Set(worlds.slice(0, state.unlockedWorld+1).flatMap(w => w.topics))]
    .filter(tp => tp !== "adaptive");
  const topic   = chooseTopic(unlockedTopics.length ? unlockedTopics : ["add10"]);
  const problem = generateProblem(topic);

  $("luckyCatchProblem").textContent = problem.text;
  const resultEl = $("luckyCatchResult");
  resultEl.hidden = true;
  resultEl.textContent = "";

  const stage = $("luckyCatchStage");
  stage.innerHTML = "";
  const stageW  = stage.offsetWidth || 320;
  const choices = shuffle([problem.answer, ...wrongAnswers(problem)]);

  choices.forEach((val, i) => {
    const fish = document.createElement("button");
    fish.className = "lucky-fish";
    fish.innerHTML = FISH_SVG + `<span class="lucky-fish-num">${val}</span>`;
    fish.style.top = `${14 + i * 22}%`;
    fish.style.setProperty("--swim-dist", `${stageW + 140}px`);
    fish.style.setProperty("--swim-dur", `${4200 + i * 500}ms`);
    fish.style.animationDelay = `${i * 0.35}s`;
    fish.dataset.correct = (val === problem.answer) ? "1" : "0";
    fish.setAttribute("aria-label", `${t("catchFishWith")} ${val}`);
    fish.addEventListener("animationend", () => {
      if (fish.dataset.resolved) return;
      fish.dataset.resolved = "1";
      fish.remove();
      checkLuckyCatchAllGone();
    });
    fish.addEventListener("click", () => handleLuckyCatchTap(fish));
    stage.appendChild(fish);
  });
}

function handleLuckyCatchTap(fishEl) {
  if (_luckyCatchResolved || fishEl.dataset.resolved) return;
  if (fishEl.dataset.correct === "1") {
    fishEl.dataset.resolved = "1";
    _luckyCatchResolved = true;
    fishEl.classList.add("hooked");
    setTimeout(() => finishLuckyCatch(true), 650);
  } else {
    fishEl.dataset.resolved = "1";
    fishEl.classList.add("escaped");
    react("sad");
    setTimeout(() => { fishEl.remove(); checkLuckyCatchAllGone(); }, 260);
  }
}

function checkLuckyCatchAllGone() {
  if (_luckyCatchResolved) return;
  const stage = $("luckyCatchStage");
  if (stage && stage.children.length === 0) finishLuckyCatch(false);
}

function finishLuckyCatch(success) {
  _luckyCatchResolved = true;
  const resultEl = $("luckyCatchResult");
  if (success) {
    state.coins += 8;
    state.stars += 3;
    state.fish  += 3; // small trickle-back — still a net sink vs the 15-fish entry
    playSound("perfect");
    confetti();
    react("excited");
    resultEl.textContent = currentLang === "ru"
      ? "Отличный улов! +8 монет, +3 ⭐, +3 🐟"
      : "Great catch! +8 coins, +3 ⭐, +3 fish";
  } else {
    playSound("wrong");
    react("sad");
    resultEl.textContent = currentLang === "ru"
      ? "Рыба ушла — повезёт в следующий раз!"
      : "It got away — better luck next time!";
  }
  resultEl.hidden = false;
  checkAchievements();
  save();
  renderAll();
  setTimeout(closeLuckyCatch, 2200);
}

function closeLuckyCatch() {
  const modal = $("luckyCatchModal");
  if (modal) modal.hidden = true;
  const stage = $("luckyCatchStage");
  if (stage) stage.innerHTML = "";
}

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

function finishMiniGame(caught, type) {
  if ($("miniGame").hidden) return;
  if (miniGameTimer) { clearTimeout(miniGameTimer); miniGameTimer = null; }
  state.miniGamesPlayed++;
  state.coins += Math.min(caught, 5);
  if (caught >= 5) {
    state.stars += 2;
    react("victory");
    playSound("level");
  }
  save();

  // Show result overlay inside mini-game instead of hiding it.
  // The class has to be reset, not just the innerHTML: each starter stamps its
  // own layout onto the shared #miniStage node, and Match Pairs' is a 4-column
  // CSS grid. Leaving it in place made the result card a grid item, so "Well
  // done!" rendered pinned to the left quarter of the stage instead of centred.
  const stage = $("miniStage");
  stage.className = "mini-stage mini-result-stage";
  const isRu = currentLang === "ru";
  const resultMsg = caught >= 5 ? t("miniWellDone") : t("miniGoodEffort");
  const coinsBit  = isRu
    ? `+${ruN(Math.min(caught,5),"coin")}${caught >= 5 ? " и +2 звезды!" : ""}`
    : `+${Math.min(caught,5)} coins${caught >= 5 ? " and +2 stars earned!" : ""}`;
  stage.innerHTML = `
    <div class="mini-result">
      <div class="mini-result-icon">${caught >= 5 ? "🎉" : "💪"}</div>
      <div class="mini-result-msg">${resultMsg}</div>
      <div class="mini-result-sub">${coinsBit}</div>
      <div class="mini-result-btns">
        <button class="secondary mini-retry-btn">🔁 ${t("miniPlayAgain")}</button>
        <button class="primary mini-play-again-btn">${t("miniNextGame")} 🎮</button>
        <button class="secondary mini-map-btn">${t("miniReturnMap")} 🗺️</button>
      </div>
    </div>`;
  stage.querySelector(".mini-retry-btn").addEventListener("click", () => {
    const starters = {
      catchfish: startCatchFish, treasure: startTreasureHunt, penguin: startFindPenguin,
      slide: startIceSlide, snowball: startSnowballCatch, pairs: startMatchPairs
    };
    (starters[type] || startMiniGame)();
  });
  stage.querySelector(".mini-play-again-btn").addEventListener("click", () => {
    startMiniGame();
  });
  stage.querySelector(".mini-map-btn").addEventListener("click", () => {
    closeMiniGame();
    renderAll();
  });
  renderHeader();
}

// ─── S2: Mini-game 4 — Ice Slide: tap LEFT/RIGHT to dodge rocks ──────────────
function startIceSlide() {
  $("miniTitle").textContent = t("minigame_slide_title");
  $("miniText").textContent  = t("minigame_slide_text");
  const stage = $("miniStage");
  const gen = ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-slide";
  addMiniScenery(stage, "slide");

  let pos = 50; // seal x% position
  let score = 0;
  let missed = 0;
  let active = true;
  const ROCKS = 12;
  const LIVES = 2; // was an invisible 3 — see the hearts row below
  let rocksDone = 0;

  // Seal on slide. Was 60px, which on a phone made both the seal and the
  // rocks read as small specks in a large empty stage.
  const sealEl = document.createElement("div");
  sealEl.className = "slide-seal";
  sealEl.style.left = pos + "%";
  sealEl.innerHTML = `<svg viewBox="0 0 260 220" style="width:92px"><use href="#sausage-body"/></svg>`;
  stage.appendChild(sealEl);

  // Score display
  const scoreEl = document.createElement("div");
  scoreEl.className = "slide-score";
  scoreEl.textContent = `${t("miniDodged")}: 0`;
  stage.appendChild(scoreEl);

  // Lives. `missed` used to be a purely internal counter — the child got no
  // warning before the game ended, so a loss felt arbitrary. Hearts make the
  // stake visible on every hit, which is also what makes 2 lives readable as
  // a rule rather than as a bug.
  const livesEl = document.createElement("div");
  livesEl.className = "slide-lives";
  const renderLives = () => {
    livesEl.textContent = "❤️".repeat(Math.max(0, LIVES - missed)) + "🤍".repeat(Math.min(missed, LIVES));
  };
  renderLives();
  stage.appendChild(livesEl);

  // Left / Right buttons
  const btnWrap = document.createElement("div");
  btnWrap.className = "slide-controls";
  btnWrap.innerHTML = `<button class="slide-btn" id="slideLeft">← ${t("left")}</button><button class="slide-btn" id="slideRight">${t("right")} →</button>`;
  stage.appendChild(btnWrap);

  // Step widened 18%->22% to stay ahead of the bigger sprites: the hit test
  // below is the sum of the seal's and the rock's half-widths, so growing both
  // widened the danger zone — a single tap has to still be enough to clear it.
  const moveLeft  = () => { if (!active) return; pos = Math.max(10, pos-22); sealEl.style.left = pos+"%"; };
  const moveRight = () => { if (!active) return; pos = Math.min(90, pos+22); sealEl.style.left = pos+"%"; };
  btnWrap.querySelector("#slideLeft").addEventListener("click",  moveLeft);
  btnWrap.querySelector("#slideRight").addEventListener("click", moveRight);
  // keyboard
  const keyHandler = e => {
    if (e.key==="ArrowLeft")  moveLeft();
    if (e.key==="ArrowRight") moveRight();
  };
  document.addEventListener("keydown", keyHandler);
  _miniCleanup = () => { active = false; document.removeEventListener("keydown", keyHandler); };

  // Spawn rocks from top
  function spawnRock() {
    if (!active || gen !== miniGen) return;
    const rock = document.createElement("div");
    rock.className = "slide-rock";
    const rockX = 10 + Math.random()*80;
    const scale = 0.9 + Math.random()*0.45; // size variety: some rocks are noticeably bigger
    rock.style.width  = Math.round(62*scale) + "px";
    rock.style.height = Math.round(54*scale) + "px";
    rock.style.left = rockX+"%";
    rock.style.top  = "-40px";
    stage.appendChild(rock);
    rocksDone++;

    const fall = rock.animate(
      [{ top:"-40px" }, { top: stage.offsetHeight+"px" }],
      { duration: 1600 - Math.min(score*40,800), easing:"linear" }
    );
    fall.onfinish = () => {
      if (!active || gen !== miniGen) return;
      // Both `rockX` and `pos` are sprite CENTRES — .slide-rock and .slide-seal
      // each carry translateX(-50%). Before that, the rock's `left` was its
      // edge while the seal's was its centre, so the whole hit window sat half
      // a rock too far left and a rock that visibly cleared the seal on the
      // right still scored as a hit.
      const stageW       = stage.offsetWidth || 360;
      const sealHalfPct  = (sealEl.offsetWidth/2  / stageW) * 100;
      const rockHalfPct  = (rock.offsetWidth/2    / stageW) * 100;
      // .82 forgiveness factor: both sprites grew, and a hitbox that matches
      // their full drawn width punishes near-misses that visually look clear
      // (the seal art has transparent margins inside its 260x220 viewBox).
      if (Math.abs(rockX - pos) < (sealHalfPct + rockHalfPct) * .82) {
        missed++;
        renderLives();
        rock.classList.add("rock-hit");
        playSound("wrong");
        sealEl.classList.add("slide-ouch");
        setTimeout(() => sealEl.classList.remove("slide-ouch"), 400);
      } else {
        score++;
        scoreEl.textContent = `${t("miniDodged")}: ${score}`;
        state.fish++;
        renderHeader();
      }
      rock.remove();
      if (missed >= LIVES || rocksDone >= ROCKS) {
        endSlide(missed >= LIVES);
      } else {
        setTimeout(spawnRock, 500+Math.random()*600);
      }
    };
  }

  function endSlide(outOfLives) {
    if (!active) return;
    active = false;
    document.removeEventListener("keydown", keyHandler);
    const won = score >= 6 && !outOfLives;
    if (won) {
      state.coins += 4; state.stars++;
      toast(`${t("miniSlideWin").replace("{n}", currentLang === "ru" ? ruN(score,"stone") : score)} ⭐`);
    } else if (outOfLives) {
      toast(`${t("miniSlideOut")} 🪨`);
    } else {
      toast(`${t("miniSlideTry").replace("{n}", score)} 🧊`);
    }
    if (miniGameTimer) clearTimeout(miniGameTimer);
    miniGameTimer = setTimeout(() => { if (gen === miniGen) finishMiniGame(won ? 5 : 2, "slide"); }, 1000);
  }

  setTimeout(spawnRock, 600);
  miniGameTimer = setTimeout(() => { if (active) endSlide(false); }, 22000);
}

// ─── S2: Mini-game 5 — Snowball Catch: swipe bucket to catch snowballs ────────
// initialSpeed carries the child's speed choice across the restart that a
// speed change triggers — without it, picking "Fast" would immediately snap
// the selector back to the default.
function startSnowballCatch(initialSpeed) {
  $("miniTitle").textContent = t("minigame_snow_title");
  $("miniText").textContent  = t("minigame_snow_text");
  const stage = $("miniStage");
  const gen = ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-snowball";
  addMiniScenery(stage, "snowball");

  let bucketX = 50;
  let caught = 0;
  let missed = 0;
  let active = true;
  const TOTAL = 14;
  let spawned = 0;
  // Fall time for the first snowball. Was a fixed 1200ms accelerating to
  // 600ms, which is genuinely hard for a 6-year-old — same problem Catch Fish
  // already solved with a speed selector, so this reuses that exact control
  // and likewise defaults to the SLOWEST setting.
  let ballSpeed = initialSpeed || 2400;

  const speedBar = document.createElement("div");
  speedBar.className = "mini-speed-bar";
  speedBar.innerHTML = [[2400,"🐢",t("speedSlow")],[1700,"❄️",t("speedNormal")],[1150,"⚡",t("speedFast")]]
    .map(([ms,icon,label]) => `<button class="speed-btn${ms === ballSpeed ? " active" : ""}" data-speed="${ms}">${icon} ${label}</button>`)
    .join("");
  stage.appendChild(speedBar);

  // Bucket
  const bucket = document.createElement("div");
  bucket.className = "snow-bucket";
  bucket.style.left = bucketX+"%";
  stage.appendChild(bucket);

  // Score
  const goal = Math.ceil(TOTAL*0.6);
  const scoreEl = document.createElement("div");
  scoreEl.className = "slide-score";
  scoreEl.textContent = `${t("miniCaught")}: 0/${goal}`;
  stage.appendChild(scoreEl);

  // Drag / click to move bucket
  const moveBucket = e => {
    if (!active) return;
    const rect = stage.getBoundingClientRect();
    bucketX = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width)*100));
    bucket.style.left = bucketX+"%";
  };
  stage.addEventListener("pointermove", moveBucket);
  stage.addEventListener("click", moveBucket);
  // The stage node is shared by all games, so its listeners must come off.
  _miniCleanup = () => {
    active = false;
    stage.removeEventListener("pointermove", moveBucket);
    stage.removeEventListener("click", moveBucket);
  };

  function spawnBall() {
    if (!active || spawned >= TOTAL || gen !== miniGen) return;
    spawned++;
    const ball = document.createElement("div");
    ball.className = "snow-ball";
    const ballX = 8 + Math.random()*84;
    ball.style.left = ballX+"%";
    ball.style.top  = "-20px";
    stage.appendChild(ball);

    // Ramp softened too (was -50ms per catch capped at -600): on top of a
    // faster base that made the back half of a round much harder than the
    // front, which reads as the game "breaking" rather than getting harder.
    const dur = Math.max(700, ballSpeed - Math.min(caught*35, 420));
    const landTop = stage.offsetHeight-30;
    const anim = ball.animate(
      [{ top:"-20px" }, { top: landTop+"px" }],
      { duration: dur, easing:"linear", fill: "forwards" }
    );
    anim.onfinish = () => {
      if (!active || gen !== miniGen) return;
      if (Math.abs(ballX - bucketX) < 14) {
        caught++;
        state.fish++;
        playSound("coin");
        scoreEl.textContent = `${t("miniCaught")}: ${caught}/${goal}`;
        renderHeader();
        // Drop the ball into the bucket so the catch is unmistakable
        const bucketTop = stage.offsetHeight - 16 - 26;
        ball.animate(
          [
            { left: ballX+"%", top: landTop+"px", opacity: 1 },
            { left: bucketX+"%", top: bucketTop+"px", opacity: 0.6 }
          ],
          { duration: 160, easing: "ease-in", fill: "forwards" }
        );
        ball.classList.add("ball-caught");
        bucket.classList.add("bucket-catch");
        setTimeout(() => bucket.classList.remove("bucket-catch"), 220);
        setTimeout(() => ball.remove(), 170);
      } else {
        missed++;
        ball.classList.add("ball-missed");
        setTimeout(() => ball.remove(), 200);
      }
      const remaining = TOTAL - spawned;
      const needed    = goal - caught;
      if (remaining === 0 || (missed > TOTAL*0.5 && needed > remaining)) {
        endSnow();
      } else {
        setTimeout(spawnBall, 300+Math.random()*500);
      }
    };
  }

  function endSnow() {
    if (!active) return;
    active = false;
    const won = caught >= goal;
    if (won) {
      state.coins += 3; state.stars++;
      toast(`${t("miniSnowWin").replace("{n}", caught)} ❄️`);
    } else {
      toast(`${t("miniSnowTry").replace("{n}", caught)} ❄️`);
    }
    if (miniGameTimer) clearTimeout(miniGameTimer);
    miniGameTimer = setTimeout(() => { if (gen === miniGen) finishMiniGame(won ? 5 : 1, "snowball"); }, 900);
  }

  // Changing speed restarts the round fresh, same contract as Catch Fish.
  speedBar.querySelectorAll(".speed-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      speedBar.querySelectorAll(".speed-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      stopMiniGame();
      startSnowballCatch(Number(btn.dataset.speed));
    });
  });

  for (let i=0; i<3; i++) setTimeout(spawnBall, i*400+300);
  miniGameTimer = setTimeout(() => { if (active) endSnow(); }, 24000);
}

// ─── S6: Mini-game 6 — Match Pairs: flip cards to find emoji pairs ────────────
function startMatchPairs() {
  $("miniTitle").textContent = t("matchPairs_title") || "Match Pairs!";
  $("miniText").textContent  = t("matchPairs_text")  || "Flip cards and find matching pairs!";
  const stage = $("miniStage");
  ++miniGen;
  stage.innerHTML = "";
  stage.className = "mini-stage mini-pairs";
  addMiniScenery(stage, "pairs");
  // The moves counter lives OUTSIDE the stage (stage is the card grid), so
  // clearing stage.innerHTML doesn't remove it — every replay used to leave
  // another dead "moves: N" line stacked above the board.
  document.querySelectorAll(".pairs-info").forEach(el => el.remove());

  const EMOJIS = ["🐧","🐟","🐻","🦊","🐳","🦭","🌟","❄"];
  const GRID_SIZE = EMOJIS.length;  // 8 pairs = 16 cards
  const deck = [...EMOJIS, ...EMOJIS].sort(() => Math.random()-.5);

  let flipped   = [];   // indices of currently face-up (unmatched) cards
  let matched   = 0;
  let moves     = 0;
  let locked    = false;
  const cards   = [];

  const infoEl = document.createElement("p");
  infoEl.className = "pairs-info";
  infoEl.textContent = `${t("matchPairs_moves") || "moves"}: 0`;
  stage.before(infoEl);    // insert before the stage grid

  deck.forEach((emoji, idx) => {
    const card = document.createElement("button");
    card.className = "pairs-card";
    card.dataset.emoji = emoji;
    card.dataset.idx   = idx;
    card.setAttribute("aria-label", `${t("cardLabel")} ${idx+1}`);
    card.textContent   = emoji;

    card.addEventListener("click", () => {
      if (locked || card.classList.contains("matched") || card.classList.contains("flipped")) return;

      card.classList.add("flipped");
      flipped.push(idx);

      if (flipped.length === 2) {
        moves++;
        infoEl.textContent = `${t("matchPairs_moves") || "moves"}: ${moves}`;
        locked = true;

        const [a, b] = flipped;
        if (cards[a].dataset.emoji === cards[b].dataset.emoji) {
          // Match!
          cards[a].classList.add("matched");
          cards[b].classList.add("matched");
          matched++;
          flipped = [];
          locked  = false;
          playSound("coin");
          state.fish += 2;
          renderHeader();
          if (matched >= GRID_SIZE) {
            // All matched — win!
            const bonus = Math.max(5, 20 - Math.floor(moves * 0.3));
            state.coins += bonus;
            state.stars += 2;
            playSound("level");
            confetti();
            toast(`${t("matchPairs_win")} +${currentLang === "ru" ? ruN(bonus,"coin") : `${bonus} coins`} ⭐`);
            save();
            if (miniGameTimer) clearTimeout(miniGameTimer);
            miniGameTimer = setTimeout(() => finishMiniGame(5, "pairs"), 900);
          }
        } else {
          // No match — flip back after 900ms
          setTimeout(() => {
            cards[a].classList.remove("flipped");
            cards[b].classList.remove("flipped");
            cards[a].classList.add("wrong");
            cards[b].classList.add("wrong");
            setTimeout(() => {
              cards[a].classList.remove("wrong");
              cards[b].classList.remove("wrong");
            }, 400);
            flipped = [];
            locked  = false;
          }, 900);
        }
      }
    });

    cards[idx] = card;
    stage.appendChild(card);
  });

  miniGameTimer = setTimeout(() => finishMiniGame(matched >= 4 ? 3 : 0, "pairs"), 60000);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function dailySpecialName() {
  return dailySpecialNames[new Date().getDate() % dailySpecialNames.length];
}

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

// ─── Achievements ─────────────────────────────────────────────────────────────
function checkAchievements() {
  const tests = [
    state.fish>=1, state.correct>=1, state.correct>=10, state.correct>=25, state.correct>=50,
    state.correct>=100, state.buildings.length>=1, state.buildings.length>=2, state.buildings.length>=5,
    state.animals.length>=1, state.animals.length>=5, state.animals.length>=animals.length, state.stars>=1,
    state.coins>=25, state.coins>=75, state.hintsUsed>=1, state.wrong>=1, completedMissions(0)>=5,
    completedMissions(1)>=5, completedMissions(2)>=5, completedMissions(3)>=5, completedMissions(4)>=5,
    completedMissions(5)>=5, completedMissions(6)>=5, completedMissions(7)>=5||state.correct>=80,
    state.topics.add20.correct>=12||state.topics.add100.correct>=12,
    state.topics.sub20.correct>=12||state.topics.sub100.correct>=12, state.topics.multiply.correct>=12,
    state.topics.divide.correct>=12, state.topics.patterns.correct>=8, state.topics.equations.correct>=8,
    state.topics.word.correct>=8, state.perfectTrips>=1, Object.values(state.topics).some(t=>t.fast>=5),
    state.daily.claimed, state.streak.count>=3, state.streak.count>=7, state.shop.length>=3,
    state.shop.includes(7), state.shop.length>=1, state.stars>=50, state.fish>=100, state.level>=5,
    state.level>=10, state.perfectTrips>=3, state.wrong>0&&state.correct>=20, state.solved>=150,
    state.animals.length>=5&&state.buildings.length>=5, state.buildings.length>=buildings.length,
    state.animals.length>=animals.length&&state.unlockedWorld>=7,
    state.streak.longestStreak>=14, state.streak.longestStreak>=30,
    Object.values(state.animalFeeds||{}).some(c => c >= 10)
  ];
  tests.forEach((ok,i) => {
    if (ok && !state.achievements.includes(i)) {
      state.achievements.push(i);
      playSound("achievement");
      announce(`${t("achievementToast")}: ${achievementName(i)} 🏆`);
    }
  });
}

function updateDaily(correct) {
  if (state.daily.date !== todayKey()) state.daily = { date:todayKey(), solved:0, claimed:false };
  if (correct && !state.daily.claimed) state.daily.solved++;
}

// P11: streak now has one auto-applied "freeze" that bridges a single missed
// day instead of resetting to 1, and the ladder extends past 7 days with
// milestone toasts + a bonus freeze token at each one (capped at 3 banked).
function updateStreak() {
  const today     = todayKey();
  if (state.streak.last === today) return;
  const yesterday  = new Date(Date.now()-86400000).toISOString().slice(0,10);
  const dayBefore  = new Date(Date.now()-2*86400000).toISOString().slice(0,10);
  if (!state.streak.freezeTokens) state.streak.freezeTokens = 0;

  if (state.streak.last === yesterday) {
    state.streak.count++;
  } else if (state.streak.last === dayBefore && state.streak.freezeTokens > 0 && state.streak.count > 0) {
    state.streak.freezeTokens--;
    state.streak.count++;
    announce(currentLang === "ru"
      ? "Заморозка серии спасла твою серию! ❄️"
      : "A streak freeze saved your streak! ❄️");
  } else {
    state.streak.count = 1;
  }
  state.streak.last  = today;
  state.streak.days.push(today);
  state.streak.longestStreak = Math.max(state.streak.longestStreak||0, state.streak.count);

  const milestones = [14, 30, 60, 100];
  if (milestones.includes(state.streak.count)) {
    state.streak.freezeTokens = Math.min(3, state.streak.freezeTokens + 1);
    announce(currentLang === "ru"
      ? `${state.streak.count} дней подряд! +1 заморозка серии ❄️`
      : `${state.streak.count}-day streak! +1 streak freeze ❄️`);
  }
}

// ─── Audio ────────────────────────────────────────────────────────────────────
function initAudio() {
  if (audioReady) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  audioReady = true;
  // Some Android WebViews create the context already suspended even inside
  // a user-gesture handler like this one, and every scheduled tone/oscillator
  // silently no-ops on a suspended context instead of throwing — resume()
  // is a no-op if the context is already running, so this is safe everywhere.
  if (audioCtx.state === "suspended") audioCtx.resume();
  // The OS can also suspend the context when the app is backgrounded; without
  // this, sound stays dead after the child returns from a call/notification.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  });
  const adventureView = document.getElementById("adventure");
  if (adventureView && adventureView.classList.contains("active")) startWorldMusic(selectedWorld);
}

function playIslandSound() {
  if (!audioReady || state.muted) return;
  const base = [520,460,390,610,330,700,570,780][selectedWorld];
  [base, base*1.25, base*1.5].forEach((f,i) => setTimeout(()=>tone(f,.07,"sine"),i*80));
}

// P7: varied sounds
function playSound(type) {
  if (state.muted || !audioReady) return;
  const variants = {
    correct: [
      [660,880],
      [740,960,1100],
      [520,700,880,1050]
    ],
    wrong:       [[180,120]],
    coin:        [[760,1040]],
    achievement: [[520,780,1040]],
    build:       [[320,520,720,900]],
    level:       [[440,660,880,1180]],
    // P7: perfect mission fanfare
    perfect:     [[440,550,660,880,1100,1320]],
    // Short, light double-click — School's table-cell/building taps. Was
    // missing from this map entirely, so both call sites fell through to
    // the single-note [[440]] fallback (the same flat "error beep"-ish
    // tone as every other unmapped type, on the two most frequently
    // repeated taps in the app).
    tap:         [[880,660]]
  };
  const pool  = variants[type] || [[440]];
  const notes = pool[Math.floor(Math.random()*pool.length)];
  const wave  = type === "wrong" ? "sawtooth" : type === "build" ? "square" : "sine";
  // `tap` fires on every times-table cell — keep it quiet and tight so it
  // reads as UI feedback, not as a reward chime competing with `correct`.
  const isTap = type === "tap";
  const vol   = isTap ? .09 : .18;
  const gap   = isTap ? 55  : 90;
  notes.forEach((freq,i) => setTimeout(()=>tone(freq,(isTap?.05:.08)+i*.01,wave,vol),i*gap));
}

// S14: ambient soundscape — replaces the short melodic loop (at speed it
// read as a tick-tock) with gentle recurring waves plus sparse creature
// calls that vary per world. Timers reschedule themselves with randomized
// jitter rather than a fixed interval, so nothing repeats on a metronome.
function createNoiseBuffer(seconds) {
  const size   = Math.floor(audioCtx.sampleRate * seconds);
  const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
  const data   = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function playWaveSound() {
  const now = audioCtx.currentTime;
  const dur = 2 + Math.random() * 1.2;
  const src = audioCtx.createBufferSource();
  src.buffer = createNoiseBuffer(dur);
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 450 + Math.random() * 300;
  const gain = audioCtx.createGain();
  const v = .052 * (state.volume ?? 1.0);
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(v, now + dur * 0.4);
  gain.gain.exponentialRampToValueAtTime(.0001, now + dur);
  src.connect(filter).connect(gain).connect(audioCtx.destination);
  src.start(now);
  src.stop(now + dur + .1);
}

const worldAmbience = ["gull","gull","whale","penguin","bubble","chime","horn","fanfare"];

function playCritterCall(kind) {
  const now  = audioCtx.currentTime;
  const osc  = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain).connect(audioCtx.destination);
  const fire = (vol, len) => {
    const v = vol * (state.volume ?? 1.0);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(v, now + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, now + len);
    osc.start(now);
    osc.stop(now + len + .05);
  };
  if (kind === "penguin") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + .12);
    osc.frequency.exponentialRampToValueAtTime(300, now + .24);
    fire(.07, .28);
  } else if (kind === "whale") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 1.1);
    fire(.08, 1.3);
  } else if (kind === "bubble") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(700, now);
    osc.frequency.exponentialRampToValueAtTime(1400, now + .15);
    fire(.065, .18);
  } else if (kind === "chime") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1318, now);
    fire(.07, .5);
  } else if (kind === "horn") {
    osc.type = "square";
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(247, now + .3);
    fire(.065, .55);
  } else if (kind === "fanfare") {
    osc.type = "square";
    osc.frequency.setValueAtTime(523, now);
    osc.frequency.exponentialRampToValueAtTime(784, now + .3);
    fire(.07, .4);
  } else { // gull — default
    osc.type = "sine";
    osc.frequency.setValueAtTime(2100, now);
    osc.frequency.exponentialRampToValueAtTime(3000, now + .09);
    osc.frequency.exponentialRampToValueAtTime(1900, now + .2);
    fire(.075, .22);
  }
}

// Per-island musical motif. worlds[].music has always described one
// ("bright bells", "royal horns", ...) but nothing ever read the field —
// the ambience was waves + a critter call, identical in musical character
// on every island. These are the descriptors turned into an actual short
// phrase: 3-4 notes, low volume, fired SPARSELY (see motifTimer below) so
// each island has a recognisable sound signature without turning into a
// background loop a child hears on repeat for twenty minutes.
// Index matches worlds[] exactly; `wave` picks the timbre implied by the
// descriptor (triangle = bell/sparkle, square = horn/drum, sine = soft).
const WORLD_MOTIFS = [
  { notes: [1046, 1318, 1568],       wave: "triangle", gap: 190, len: .34 }, // 0 bright bells
  { notes: [659, 880, 659, 988],     wave: "sine",     gap: 130, len: .16 }, // 1 bouncy marimba
  { notes: [523, 784, 659],          wave: "sine",     gap: 420, len: .70 }, // 2 slow ocean chimes
  { notes: [330, 330, 440, 330],     wave: "square",   gap: 115, len: .10 }, // 3 tap-dance drums
  { notes: [440, 622, 523],          wave: "sine",     gap: 260, len: .38 }, // 4 mysterious bubbles
  { notes: [1318, 1568, 1975],       wave: "triangle", gap: 150, len: .26 }, // 5 sparkly classroom
  { notes: [392, 523, 659],          wave: "square",   gap: 230, len: .34 }, // 6 royal horns
  { notes: [523, 659, 784, 1046],    wave: "square",   gap: 165, len: .28 }  // 7 victory fanfare
];

function playWorldMotif(worldId) {
  const m = WORLD_MOTIFS[worldId];
  if (!m) return;
  m.notes.forEach((freq, i) => setTimeout(() => tone(freq, m.len, m.wave, .05), i * m.gap));
}

let waveTimer    = null;
let critterTimer = null;
let motifTimer   = null;
let musicWorld   = null;

function startWorldMusic(worldId) {
  if (musicWorld === worldId && (waveTimer || critterTimer)) return; // already ambient for this island
  stopWorldMusic();
  musicWorld = worldId;
  if (!audioReady) return;
  const scheduleWave = () => {
    if (!state.muted) playWaveSound();
    waveTimer = setTimeout(scheduleWave, 2400 + Math.random() * 1800);
  };
  const scheduleCritter = () => {
    if (!state.muted) playCritterCall(worldAmbience[worldId] || "gull");
    critterTimer = setTimeout(scheduleCritter, 11000 + Math.random() * 9000); // periodic, not frequent
  };
  // Sparser than the critter call on purpose: a pitched melody draws far
  // more attention than a one-shot animal noise, so it has to stay rare
  // enough to feel like a place having a mood rather than a loop.
  const scheduleMotif = () => {
    if (!state.muted) playWorldMotif(worldId);
    motifTimer = setTimeout(scheduleMotif, 26000 + Math.random() * 16000);
  };
  waveTimer    = setTimeout(scheduleWave, 600);
  critterTimer = setTimeout(scheduleCritter, 4000 + Math.random() * 4000);
  // First motif comes early — it's the island's "signature", so it should
  // land while the child is still looking at the island they just picked.
  motifTimer   = setTimeout(scheduleMotif, 1400);
}

function stopWorldMusic() {
  if (waveTimer)    { clearTimeout(waveTimer);    waveTimer = null; }
  if (critterTimer) { clearTimeout(critterTimer); critterTimer = null; }
  if (motifTimer)   { clearTimeout(motifTimer);   motifTimer = null; }
  musicWorld = null;
}

function tone(freq, len, wave="sine", vol=.18) {
  const v = vol * (state.volume ?? 1.0);
  const osc  = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = wave;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(.0001, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(v, audioCtx.currentTime+.02);
  gain.gain.exponentialRampToValueAtTime(.0001, audioCtx.currentTime+len);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime+len+.03);
}

// During a mission nothing may sit on the answer buttons: passing messages show
// as one line inside the scene, achievements wait for the end of the mission.
let _missionNews = [];
let _holdNews = false;
let _noteTimer = null;

function announce(message) {
  if (trip.active || _holdNews) _missionNews.push(message); else toast(message);
}
function flushMissionNews() {
  _missionNews.splice(0).forEach(toast);
}
function showMissionNote(message) {
  const scene = document.querySelector(".challenge-scene");
  if (!scene) return;
  let note = scene.querySelector(".mission-note");
  if (!note) {
    note = document.createElement("div");
    note.className = "mission-note";
    note.setAttribute("role", "status");
    scene.appendChild(note);
  }
  note.textContent = message;
  note.hidden = false;
  clearTimeout(_noteTimer);
  _noteTimer = setTimeout(() => { note.hidden = true; }, 1800);
}

function toast(message) {
  if (trip.active && !$("challenge").hidden) { showMissionNote(message); return; }
  const el = document.createElement("div");
  el.className   = "toast";
  el.textContent = message;
  el.setAttribute("role","status");
  $("toastStack").appendChild(el);
  setTimeout(()=>el.remove(), 3000);
}

let _autoSaveInterval = null;
function startTimer() {
  if (_autoSaveInterval) clearInterval(_autoSaveInterval);
  _autoSaveInterval = setInterval(() => { save(true); renderDashboard(); }, 30000);
}

// P13: pause/resume the "Time Played" clock based on whether the tab is
// actually visible and focused, instead of counting wall-clock time
// unconditionally. Flushes whatever time accrued while active before
// freezing, and restarts the clock fresh on return (the hidden/unfocused
// span itself is never counted).
function pauseTimeTracking() {
  if (!_pageActive) return;
  state.timePlayed += Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
  _pageActive = false;
  save(true);
}

function resumeTimeTracking() {
  if (_pageActive) return;
  _pageActive = true;
  state.startedAt = Date.now();
}

let _timeTrackingBound = false;
function attachTimeTracking() {
  if (_timeTrackingBound) return;
  _timeTrackingBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseTimeTracking(); else resumeTimeTracking();
  });
  window.addEventListener("blur",  pauseTimeTracking);
  window.addEventListener("focus", resumeTimeTracking);
}

function shuffle(arr) { return arr.sort(()=>Math.random()-.5); }

// ─── SVG helpers ──────────────────────────────────────────────────────────────
// Sea School building — a dedicated, NEVER-gated Town landmark (unlike the
// star-unlocked cosmetic buildings). Warm roof + book + bell so it reads as
// "school/learning" to adults at a glance. Same 120×110 viewBox convention.
function schoolBuildingSvg() {
  return `<svg viewBox="0 0 120 110" aria-hidden="true">
    <ellipse cx="60" cy="103" rx="48" ry="6" fill="rgba(0,80,120,.10)"/>
    <rect x="22" y="56" width="76" height="44" rx="6" fill="#fff3da" stroke="#f2d9a8" stroke-width="1.5"/>
    <path d="M16 58 L60 32 L104 58 Z" fill="#ff9d6e"/>
    <rect x="16" y="54" width="88" height="8" rx="3" fill="#f5854f"/>
    <path d="M60 40 Q54 37 47 39 L47 49 Q54 47 60 50 Q66 47 73 49 L73 39 Q66 37 60 40 Z" fill="#fff"/>
    <path d="M60 40 L60 50" stroke="#f5854f" stroke-width="1.3"/>
    <rect x="53" y="20" width="14" height="14" rx="2" fill="#ffd45a"/>
    <path d="M51 22 L60 12 L69 22 Z" fill="#f5b800"/>
    <circle cx="60" cy="27" r="3.2" fill="#8a5a00"/>
    <rect x="59" y="6" width="2" height="8" fill="#8a6030"/>
    <path d="M61 6 L69 9 L61 12 Z" fill="#ff7b7b"/>
    <rect x="30" y="66" width="14" height="14" rx="2" fill="#8fdaf0"/>
    <path d="M37 66 L37 80 M30 73 L44 73" stroke="#fff" stroke-width="1.2"/>
    <rect x="76" y="66" width="14" height="14" rx="2" fill="#8fdaf0"/>
    <path d="M83 66 L83 80 M76 73 L90 73" stroke="#fff" stroke-width="1.2"/>
    <rect x="52" y="74" width="16" height="26" rx="3" fill="#7bc8e8"/>
    <circle cx="64" cy="88" r="1.4" fill="#fff"/>
  </svg>`;
}

function buildingSvg(i) {
  const svgs = [
    // 0: Fish Market — stall with awning, fish hanging
    `<rect x="10" y="50" width="100" height="48" rx="6" fill="#f4f8e8"/>
     <path d="M6 50 Q60 38 114 50" fill="#4fd6a8" stroke="#38b890" stroke-width="1.5"/>
     <rect x="6" y="47" width="108" height="8" rx="3" fill="#38b890"/>
     <rect x="30" y="62" width="12" height="10" rx="3" fill="#8fdaf0"/>
     <rect x="54" y="62" width="12" height="10" rx="3" fill="#8fdaf0"/>
     <rect x="78" y="62" width="12" height="10" rx="3" fill="#8fdaf0"/>
     <path d="M25 48 Q27 40 30 42 Q33 40 35 48" fill="#ffb847"/>
     <path d="M50 48 Q52 39 55 41 Q58 39 60 48" fill="#ff9060"/>
     <path d="M75 48 Q77 40 80 42 Q83 40 85 48" fill="#ffb847"/>`,
    // 1: Lighthouse — tall tower, light beam
    `<rect x="44" y="28" width="32" height="72" rx="6" fill="#f0f8ff"/>
     <path d="M40 28 Q60 14 80 28Z" fill="#ff7b7b"/>
     <rect x="36" y="24" width="48" height="8" rx="4" fill="#ff7b7b"/>
     <ellipse cx="60" cy="32" rx="14" ry="10" fill="#ffd45a" opacity="0.9"/>
     <circle cx="60" cy="32" r="7" fill="#fff7a0"/>
     <rect x="52" y="72" width="16" height="24" rx="3" fill="#8fdaf0"/>
     <path d="M36 96 Q60 102 84 96" fill="none" stroke="#c8d8e8" stroke-width="2"/>
     <path d="M60 32 Q90 20 104 12" fill="none" stroke="#ffd45a" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>`,
    // 2: Aquarium — glass dome, fish inside
    `<rect x="14" y="52" width="92" height="48" rx="8" fill="#c8f0ff" opacity="0.9"/>
     <rect x="14" y="52" width="92" height="48" rx="8" fill="none" stroke="#8fdaf0" stroke-width="2"/>
     <path d="M14 70 Q60 62 106 70 Q106 100 60 100 Q14 100 14 70Z" fill="#a0e4f8" opacity="0.4"/>
     <path d="M30 74 Q40 68 50 74" fill="#27c7de" stroke="none"/>
     <path d="M50 74 Q60 70 70 74" fill="#ffd45a" stroke="none"/>
     <path d="M70 74 Q80 68 90 74" fill="#ff9060" stroke="none"/>
     <ellipse cx="40" cy="80" rx="8" ry="5" fill="#27c7de" opacity="0.7"/>
     <ellipse cx="70" cy="84" rx="10" ry="6" fill="#4fd6a8" opacity="0.7"/>
     <path d="M8 52 Q60 32 112 52" fill="#8fdaf0" stroke="#4fbfe8" stroke-width="1.5"/>`,
    // 3: Seal House — round cosy igloo shape
    `<path d="M14 96 Q14 50 60 36 Q106 50 106 96Z" fill="#e8f4f8"/>
     <path d="M24 96 Q24 56 60 44 Q96 56 96 96Z" fill="#f4f8fc"/>
     <path d="M44 96 Q44 68 60 62 Q76 68 76 96Z" fill="#8fdaf0"/>
     <path d="M10 72 Q14 56 18 64 Q14 72 18 80 Q14 88 10 72Z" fill="#d0e8f4"/>
     <path d="M110 72 Q106 56 102 64 Q106 72 102 80 Q106 88 110 72Z" fill="#d0e8f4"/>
     <ellipse cx="60" cy="38" rx="18" ry="8" fill="#b8ddf0"/>
     <circle cx="60" cy="52" r="8" fill="#ffd45a" opacity="0.8"/>`,
    // 4: Penguin Village — cluster of small buildings
    `<rect x="10" y="60" width="30" height="38" rx="5" fill="#e8eeff"/>
     <path d="M6 62 l19-18 19 18z" fill="#856de8"/>
     <rect x="45" y="52" width="30" height="46" rx="5" fill="#f0eeff"/>
     <path d="M41 54 l19-20 19 20z" fill="#7858d8"/>
     <rect x="80" y="66" width="30" height="32" rx="5" fill="#e8eeff"/>
     <path d="M76 68 l19-16 19 16z" fill="#6848c8"/>
     <rect x="22" y="74" width="10" height="12" rx="2" fill="#b8c8ff"/>
     <rect x="55" y="68" width="10" height="14" rx="2" fill="#b8c8ff"/>
     <rect x="90" y="78" width="10" height="10" rx="2" fill="#b8c8ff"/>`,
    // 5: Harbor — dock with boat
    `<rect x="8" y="62" width="104" height="36" rx="4" fill="#a0d8f0"/>
     <path d="M8 75 Q60 68 112 75 L112 98 Q60 98 8 98Z" fill="#60b8e0"/>
     <rect x="28" y="38" width="44" height="32" rx="4" fill="#f8f0dc"/>
     <path d="M24 40 l28-24 28 24z" fill="#ffb847"/>
     <rect x="46" y="28" width="6" height="34" rx="3" fill="#c8a060"/>
     <rect x="36" y="72" width="48" height="8" rx="3" fill="#8a6030"/>
     <path d="M10 78 Q30 74 50 76" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.5"/>`,
    // 6: Arctic Museum — grand columns
    `<rect x="16" y="48" width="88" height="50" rx="4" fill="#f0f4f8"/>
     <rect x="10" y="90" width="100" height="8" rx="3" fill="#d8e4f0"/>
     <path d="M10 48 l50-32 50 32z" fill="#90d8ff"/>
     <rect x="10" y="44" width="100" height="8" rx="2" fill="#70c8ef"/>
     <rect x="24" y="48" width="10" height="42" rx="3" fill="#e0ecf8"/>
     <rect x="42" y="48" width="10" height="42" rx="3" fill="#e0ecf8"/>
     <rect x="68" y="48" width="10" height="42" rx="3" fill="#e0ecf8"/>
     <rect x="86" y="48" width="10" height="42" rx="3" fill="#e0ecf8"/>
     <rect x="48" y="64" width="24" height="34" rx="2" fill="#8fdaf0"/>`,
    // 7: Ice Castle — towers, flags
    `<rect x="24" y="44" width="52" height="56" rx="4" fill="#dff0f8"/>
     <rect x="10" y="54" width="20" height="46" rx="4" fill="#e8f4fc"/>
     <rect x="90" y="54" width="20" height="46" rx="4" fill="#e8f4fc"/>
     <path d="M10 56 L10 44 L14 48 L18 44 L22 48 L26 44 L30 56Z" fill="#b4ecff"/>
     <path d="M90 56 L90 44 L94 48 L98 44 L102 48 L106 44 L110 56Z" fill="#b4ecff"/>
     <path d="M24 46 L24 34 L28 38 L32 34 L36 38 L40 34 L44 38 L48 34 L52 38 L56 34 L60 38 L64 34 L68 38 L72 34 L76 46Z" fill="#c8eeff"/>
     <rect x="44" y="68" width="22" height="32" rx="3" fill="#8fdaf0"/>
     <circle cx="55" cy="58" r="10" fill="#dff8ff" stroke="#8fdaf0" stroke-width="1.5"/>
     <circle cx="55" cy="58" r="5" fill="#b4ecff"/>
     <path d="M44 38 L44 28 L52 34Z" fill="#ff7b7b"/>
     <path d="M72 42 L72 32 L80 38Z" fill="#ffd45a"/>`
  ];
  return `<svg viewBox="0 0 120 110" aria-hidden="true">${svgs[i]||svgs[0]}<ellipse cx="60" cy="102" rx="52" ry="6" fill="rgba(0,80,120,.10)"/></svg>`;
}

// P9: Town Decorations — small cosmetic props, second coin sink alongside
// the costume shop. Same viewBox/shadow convention as buildingSvg above.
function decorationSvg(i) {
  const svgs = [
    // 0: Snowman — three stacked balls, twig arms, top hat
    `<ellipse cx="60" cy="86" rx="22" ry="18" fill="#fff" stroke="#cfe0ea" stroke-width="2"/>
     <ellipse cx="60" cy="56" rx="16" ry="14" fill="#fff" stroke="#cfe0ea" stroke-width="2"/>
     <ellipse cx="60" cy="32" rx="11" ry="10" fill="#fff" stroke="#cfe0ea" stroke-width="2"/>
     <circle cx="56" cy="29" r="1.6" fill="#1a1a2e"/><circle cx="64" cy="29" r="1.6" fill="#1a1a2e"/>
     <path d="M58 34 L62 34 L60 37Z" fill="#ffb840"/>
     <rect x="50" y="18" width="20" height="6" rx="1" fill="#274263"/><rect x="48" y="12" width="24" height="8" rx="1" fill="#274263"/>
     <line x1="44" y1="56" x2="28" y2="48" stroke="#7a5a3a" stroke-width="2" stroke-linecap="round"/>
     <line x1="76" y1="56" x2="92" y2="48" stroke="#7a5a3a" stroke-width="2" stroke-linecap="round"/>
     <circle cx="60" cy="56" r="2" fill="#274263"/><circle cx="60" cy="48" r="2" fill="#274263"/><circle cx="60" cy="64" r="2" fill="#274263"/>`,
    // 1: Ice Lantern — glowing lantern on a short post
    `<rect x="54" y="70" width="12" height="28" rx="2" fill="#a8c8d8"/>
     <path d="M44 40 Q44 28 60 26 Q76 28 76 40 L76 64 L44 64Z" fill="#bdeaff" opacity="0.85"/>
     <rect x="44" y="58" width="32" height="8" rx="2" fill="#8fdaf0"/>
     <ellipse cx="60" cy="46" rx="10" ry="12" fill="#fff7a0" opacity="0.9"/>
     <path d="M56 26 L60 18 L64 26Z" fill="#8fdaf0"/>`,
    // 2: Park Bench
    `<rect x="20" y="64" width="80" height="8" rx="2" fill="#b07a4a"/>
     <rect x="20" y="76" width="80" height="8" rx="2" fill="#9a6a3e"/>
     <rect x="26" y="40" width="8" height="26" rx="2" fill="#b07a4a"/>
     <rect x="46" y="40" width="8" height="26" rx="2" fill="#b07a4a"/>
     <rect x="66" y="40" width="8" height="26" rx="2" fill="#b07a4a"/>
     <rect x="86" y="40" width="8" height="26" rx="2" fill="#b07a4a"/>
     <rect x="22" y="84" width="8" height="16" rx="2" fill="#7a5230"/>
     <rect x="90" y="84" width="8" height="16" rx="2" fill="#7a5230"/>`,
    // 3: Ice Sculpture — little seal carved in ice
    `<path d="M40 96 Q34 60 60 50 Q86 60 80 96Z" fill="#cdf0fb" opacity="0.9" stroke="#8fdaf0" stroke-width="2"/>
     <circle cx="52" cy="60" r="4" fill="#fff" opacity="0.7"/>
     <circle cx="68" cy="66" r="3" fill="#fff" opacity="0.6"/>
     <ellipse cx="60" cy="44" rx="14" ry="12" fill="#dff8ff" stroke="#8fdaf0" stroke-width="2"/>
     <circle cx="55" cy="42" r="2" fill="#274263"/><circle cx="65" cy="42" r="2" fill="#274263"/>`,
    // 4: Garland Flags — bunting strung between two poles
    `<line x1="14" y1="40" x2="106" y2="40" stroke="#8fdaf0" stroke-width="2"/>
     <rect x="10" y="40" width="4" height="50" fill="#8fdaf0"/>
     <rect x="106" y="40" width="4" height="50" fill="#8fdaf0"/>
     <path d="M24 40 l10 16 10-16Z" fill="#ff7b7b"/>
     <path d="M50 40 l10 16 10-16Z" fill="#ffd45a"/>
     <path d="M76 40 l10 16 10-16Z" fill="#4fd6a8"/>`
  ];
  return `<svg viewBox="0 0 120 110" aria-hidden="true">${svgs[i]||svgs[0]}</svg>`;
}

function buyDecoration(id) {
  const d = decorations[id];
  if (!d || state.decorations.includes(id) || state.coins < d.cost) return;
  state.coins -= d.cost;
  state.decorations.push(id);
  playSound("coin");
  react("excited");
  toast(`${decorName(id)} ${t("decorPlaced")}`);
  checkAchievements();
  save();
  renderTown();
  renderHeader();
}

// Unique SVG per animal species
const ANIMAL_SVGS = [
  // 0: Baby seal (Nori) — small round, lighter colour
  `<ellipse cx="60" cy="68" rx="36" ry="26" fill="#e0f2f8"/>
   <path d="M27 75 Q15 80 18 92 Q30 94 34 82Z" fill="#cce8f4"/>
   <path d="M93 75 Q105 80 102 92 Q90 94 86 82Z" fill="#cce8f4"/>
   <ellipse cx="60" cy="52" rx="26" ry="22" fill="#eaf6fb"/>
   <circle cx="50" cy="50" r="5" fill="#1a2e3e"/><circle cx="51.5" cy="48.5" r="1.5" fill="#fff"/>
   <circle cx="70" cy="50" r="5" fill="#1a2e3e"/><circle cx="71.5" cy="48.5" r="1.5" fill="#fff"/>
   <ellipse cx="60" cy="58" rx="7" ry="5" fill="#e8a0aa"/>
   <path d="M53 63 Q60 68 67 63" fill="none" stroke="#b07080" stroke-width="2" stroke-linecap="round"/>`,

  // 1: Penguin (Pip) — black+white tuxedo shape
  `<ellipse cx="60" cy="70" rx="28" ry="32" fill="#1a2030"/>
   <ellipse cx="60" cy="72" rx="18" ry="24" fill="#f0f4f8"/>
   <ellipse cx="60" cy="42" rx="20" ry="18" fill="#1a2030"/>
   <ellipse cx="60" cy="40" rx="13" ry="12" fill="#f0c060"/>
   <circle cx="52" cy="38" r="5" fill="#1a2030"/><circle cx="53.5" cy="36.5" r="1.5" fill="#fff"/>
   <circle cx="68" cy="38" r="5" fill="#1a2030"/><circle cx="69.5" cy="36.5" r="1.5" fill="#fff"/>
   <path d="M55 46 Q60 50 65 46" fill="none" stroke="#c08020" stroke-width="2" stroke-linecap="round"/>
   <path d="M32 60 Q22 70 28 84 Q36 82 38 70Z" fill="#1a2030"/>
   <path d="M88 60 Q98 70 92 84 Q84 82 82 70Z" fill="#1a2030"/>`,

  // 2: Puffin (Pebble) — black body, big coloured beak
  `<ellipse cx="60" cy="66" rx="30" ry="28" fill="#1a1a2a"/>
   <ellipse cx="60" cy="68" rx="18" ry="20" fill="#f0f0f0"/>
   <ellipse cx="60" cy="46" rx="20" ry="18" fill="#1a1a2a"/>
   <circle cx="51" cy="44" r="5.5" fill="#1a1a2a"/><circle cx="52.5" cy="42.5" r="1.8" fill="#fff"/>
   <circle cx="69" cy="44" r="5.5" fill="#1a1a2a"/><circle cx="70.5" cy="42.5" r="1.8" fill="#fff"/>
   <path d="M52 54 Q60 60 68 54 Q66 50 60 48 Q54 50 52 54Z" fill="#ff8820"/>
   <path d="M28 70 Q16 68 20 86 Q32 88 34 74Z" fill="#ff8820"/>
   <path d="M92 70 Q104 68 100 86 Q88 88 86 74Z" fill="#ff8820"/>`,

  // 3: Polar bear (Miska) — creamy white, large round
  `<ellipse cx="60" cy="72" rx="40" ry="32" fill="#f4f0e8"/>
   <path d="M22 78 Q8 75 12 95 Q28 98 30 84Z" fill="#ece8e0"/>
   <path d="M98 78 Q112 75 108 95 Q92 98 90 84Z" fill="#ece8e0"/>
   <ellipse cx="60" cy="46" rx="28" ry="24" fill="#f4f0e8"/>
   <ellipse cx="46" cy="28" rx="10" ry="9" fill="#f4f0e8"/>
   <ellipse cx="74" cy="28" rx="10" ry="9" fill="#f4f0e8"/>
   <circle cx="49" cy="44" r="6" fill="#1a2030"/><circle cx="51" cy="42" r="2" fill="#fff"/>
   <circle cx="71" cy="44" r="6" fill="#1a2030"/><circle cx="73" cy="42" r="2" fill="#fff"/>
   <ellipse cx="60" cy="55" rx="10" ry="7" fill="#e0d8c8"/>
   <ellipse cx="59" cy="54" rx="5" ry="3.5" fill="#2a1a14"/>
   <path d="M52 61 Q60 67 68 61" fill="none" stroke="#8a7060" stroke-width="2" stroke-linecap="round"/>`,

  // 4: Walrus (Wally) — brown, big tusks, moustache
  `<ellipse cx="60" cy="74" rx="42" ry="30" fill="#9a7060"/>
   <path d="M18 80 Q4 82 10 98 Q26 98 26 84Z" fill="#8a6050"/>
   <path d="M102 80 Q116 82 110 98 Q94 98 94 84Z" fill="#8a6050"/>
   <ellipse cx="60" cy="50" rx="30" ry="26" fill="#a07868"/>
   <circle cx="47" cy="46" r="7" fill="#1a2030"/><circle cx="49" cy="44" r="2.2" fill="#fff"/>
   <circle cx="73" cy="46" r="7" fill="#1a2030"/><circle cx="75" cy="44" r="2.2" fill="#fff"/>
   <ellipse cx="60" cy="60" rx="14" ry="10" fill="#8a6050"/>
   <path d="M46 64 Q40 72 44 80" fill="none" stroke="#f8f0e0" stroke-width="4" stroke-linecap="round"/>
   <path d="M74 64 Q80 72 76 80" fill="none" stroke="#f8f0e0" stroke-width="4" stroke-linecap="round"/>
   <path d="M46 66 Q60 72 74 66" fill="none" stroke="#6a4030" stroke-width="2" stroke-linecap="round"/>`,

  // 5: Whale (Bluebell) — large horizontal, tail fin
  `<ellipse cx="56" cy="68" rx="48" ry="26" fill="#4a9ecf"/>
   <path d="M104 68 Q116 56 118 68 Q116 80 104 68Z" fill="#4a9ecf"/>
   <path d="M104 62 Q112 58 108 68Z" fill="#3a8ebf"/>
   <path d="M104 74 Q112 78 108 68Z" fill="#3a8ebf"/>
   <ellipse cx="52" cy="70" rx="34" ry="16" fill="#7fd0f0" opacity="0.4"/>
   <circle cx="34" cy="60" r="8" fill="#1a2030"/><circle cx="36" cy="58" r="2.5" fill="#fff"/>
   <path d="M28 75 Q44 82 60 78" fill="none" stroke="#f0f8ff" stroke-width="2.5" stroke-linecap="round"/>
   <ellipse cx="70" cy="48" rx="7" ry="4" fill="#4a9ecf" transform="rotate(-30 70 48)"/>`,

  // 6: Narwhal (Nova) — purple-blue, spiral horn
  `<ellipse cx="60" cy="68" rx="40" ry="24" fill="#7868c8"/>
   <path d="M100 68 Q112 58 114 68 Q112 78 100 68Z" fill="#7868c8"/>
   <path d="M100 62 Q108 58 106 68Z" fill="#5848a8"/>
   <path d="M100 74 Q108 78 106 68Z" fill="#5848a8"/>
   <ellipse cx="56" cy="68" rx="28" ry="14" fill="#a898e8" opacity="0.35"/>
   <circle cx="30" cy="60" r="7" fill="#1a2030"/><circle cx="32" cy="58" r="2" fill="#fff"/>
   <path d="M16 64 Q12 52 8 40 Q12 38 14 42 Q18 50 22 62Z" fill="#e0d0f8"/>
   <path d="M16 64 L8 40" fill="none" stroke="#c0b0e0" stroke-width="1" stroke-linecap="round"/>`,

  // 7: Arctic fox (Frost) — white/cream, bushy tail, pointed ears
  `<ellipse cx="60" cy="72" rx="34" ry="26" fill="#f0ece0"/>
   <path d="M92 78 Q110 82 112 68 Q108 58 96 62 Q90 66 88 76Z" fill="#f0ece0"/>
   <path d="M96 70 Q108 72 106 62 Q100 56 94 62Z" fill="#e0dcd0"/>
   <ellipse cx="60" cy="50" rx="24" ry="20" fill="#f0ece0"/>
   <path d="M44 36 Q40 24 48 28 Q52 36 50 42Z" fill="#f0ece0"/>
   <path d="M76 36 Q80 24 72 28 Q68 36 70 42Z" fill="#f0ece0"/>
   <path d="M44 36 Q42 28 48 30 Q52 36 50 40Z" fill="#f08080" opacity="0.6"/>
   <path d="M76 36 Q78 28 72 30 Q68 36 70 40Z" fill="#f08080" opacity="0.6"/>
   <circle cx="50" cy="48" r="6" fill="#1a2030"/><circle cx="52" cy="46" r="2" fill="#fff"/>
   <circle cx="70" cy="48" r="6" fill="#1a2030"/><circle cx="72" cy="46" r="2" fill="#fff"/>
   <ellipse cx="60" cy="58" rx="8" ry="5" fill="#e0c0b0"/>
   <path d="M53 64 Q60 70 67 64" fill="none" stroke="#a08070" stroke-width="2" stroke-linecap="round"/>`,

  // 8: Sea otter (Tumble) — dark brown, holds something
  `<ellipse cx="60" cy="72" rx="36" ry="28" fill="#5c3a28"/>
   <path d="M25 80 Q12 82 16 96 Q30 98 32 84Z" fill="#4c2a18"/>
   <path d="M95 80 Q108 82 104 96 Q90 98 88 84Z" fill="#4c2a18"/>
   <ellipse cx="60" cy="50" rx="24" ry="20" fill="#7a5038"/>
   <ellipse cx="60" cy="53" rx="15" ry="12" fill="#c8a080"/>
   <circle cx="49" cy="47" r="6" fill="#1a2030"/><circle cx="51" cy="45" r="2" fill="#fff"/>
   <circle cx="71" cy="47" r="6" fill="#1a2030"/><circle cx="73" cy="45" r="2" fill="#fff"/>
   <ellipse cx="60" cy="58" rx="8" ry="5" fill="#5c3a28"/>
   <path d="M53 63 Q60 68 67 63" fill="none" stroke="#3a2018" stroke-width="2" stroke-linecap="round"/>
   <rect x="48" y="78" width="24" height="14" rx="7" fill="#e8c070"/>`,

  // 9: Octopus (Octo) — teal mantle, two front tentacles + two back, big curious eyes
  `<path d="M30 70 Q16 80 20 96 Q28 104 36 94 Q42 82 34 72Z" fill="#2aa89c"/>
   <path d="M90 70 Q104 80 100 96 Q92 104 84 94 Q78 82 86 72Z" fill="#2aa89c"/>
   <ellipse cx="60" cy="52" rx="34" ry="30" fill="#35c9c0"/>
   <ellipse cx="50" cy="36" rx="17" ry="13" fill="#6fe0d4" opacity="0.55"/>
   <path d="M44 76 Q36 90 42 104 Q50 108 53 96 Q54 84 48 76Z" fill="#35c9c0"/>
   <path d="M76 76 Q84 90 78 104 Q70 108 67 96 Q66 84 72 76Z" fill="#35c9c0"/>
   <ellipse cx="47" cy="93" rx="3" ry="2" fill="#1a8a80" opacity="0.4"/>
   <ellipse cx="73" cy="93" rx="3" ry="2" fill="#1a8a80" opacity="0.4"/>
   <circle cx="48" cy="48" r="7.5" fill="#1a2030"/><circle cx="50.2" cy="45.8" r="2.3" fill="#fff"/>
   <circle cx="72" cy="48" r="7.5" fill="#1a2030"/><circle cx="74.2" cy="45.8" r="2.3" fill="#fff"/>
   <path d="M51 62 Q60 68 69 62" fill="none" stroke="#1a8a80" stroke-width="2.2" stroke-linecap="round"/>`
];

function animalSvg(i) {
  const paths = ANIMAL_SVGS[i] || ANIMAL_SVGS[0];
  return `<svg viewBox="0 0 120 110" aria-hidden="true">${paths}<ellipse cx="60" cy="100" rx="44" ry="6" fill="rgba(0,80,120,.10)"/></svg>`;
}

function animalSvgLarge(i, species) {
  const paths = ANIMAL_SVGS[i] || ANIMAL_SVGS[0];
  return `<svg viewBox="0 0 120 110" class="animal-svg-large" aria-label="${species}" role="img">${paths}<ellipse cx="60" cy="100" rx="44" ry="6" fill="rgba(0,80,120,.10)"/></svg>`;
}

function costumeSvg(i) {
  const item = shop[i];
  const cls  = item ? item.className : null;

  // Shared seal-face base (head, eyes, mouth, body shadow)
  const face = `<ellipse cx="60" cy="64" rx="40" ry="28" fill="#f8fcff"/><circle cx="48" cy="57" r="5" fill="#26364a"/><circle cx="72" cy="57" r="5" fill="#26364a"/><path d="M54 68c4 4 8 4 12 0" fill="none" stroke="#7890a4" stroke-width="4" stroke-linecap="round"/>`;
  const body = `<ellipse cx="60" cy="96" rx="44" ry="7" fill="#bcecf8"/>`;

  // Item-specific overlay, drawn to match the shape of its real in-game costume/accessory/pet
  let overlay = "";
  switch (cls) {
    case "pirate": // black tricorn hat + skull badge
      overlay = `<path d="M28 38h64l-9 19H38z" fill="#18182a"/><ellipse cx="60" cy="38" rx="34" ry="6" fill="#18182a"/><circle cx="60" cy="27" r="7" fill="#f0ede0"/><circle cx="57" cy="25" r="1.6" fill="#18182a"/><circle cx="63" cy="25" r="1.6" fill="#18182a"/><path d="M56 30h8" stroke="#18182a" stroke-width="1.3" stroke-linecap="round"/>`;
      break;
    case "astronaut": // helmet ring + control buttons
      overlay = `<ellipse cx="60" cy="58" rx="46" ry="38" fill="none" stroke="#d0eeff" stroke-width="6" opacity="0.85"/><ellipse cx="60" cy="58" rx="40" ry="32" fill="rgba(160,220,255,0.18)"/><rect x="98" y="48" width="11" height="8" rx="3" fill="#ff7b7b"/><rect x="98" y="60" width="11" height="8" rx="3" fill="#4fd6a8"/><rect x="11" y="48" width="11" height="8" rx="3" fill="#ffd45a"/>`;
      break;
    case "king": // crown with gems
      overlay = `<rect x="40" y="29" width="40" height="7" rx="2" fill="#e8a820" stroke="#c88010" stroke-width="1"/><polygon points="40,29 46,17 52,29" fill="#ffd45a" stroke="#c88010" stroke-width="1"/><polygon points="54,29 60,15 66,29" fill="#ffd45a" stroke="#c88010" stroke-width="1"/><polygon points="68,29 74,17 80,29" fill="#ffd45a" stroke="#c88010" stroke-width="1"/><circle cx="60" cy="18" r="3" fill="#ff6080"/><circle cx="46" cy="19" r="2" fill="#60c8ff"/><circle cx="74" cy="19" r="2" fill="#80e860"/>`;
      break;
    case "superhero": // cape (drawn behind face) + S badge on chest
      overlay = { before: `<path d="M38 72 Q21 96 25 116 Q46 105 60 109 Q74 105 95 116 Q99 96 82 72 Q71 84 60 86 Q49 84 38 72Z" fill="#e02020"/>`,
                  after:  `<circle cx="60" cy="90" r="9" fill="#ffd45a" stroke="#c8a020" stroke-width="1.4"/><text x="60" y="94" text-anchor="middle" font-size="10" font-weight="900" fill="#c01010">S</text>` };
      break;
    case "guardiancape": // icy crown + cape — exclusive Guardian Cape reward
      overlay = { before: `<path d="M38 72 Q21 96 25 116 Q46 105 60 109 Q74 105 95 116 Q99 96 82 72 Q71 84 60 86 Q49 84 38 72Z" fill="#17869f"/>`,
                  after:  `<rect x="40" y="29" width="40" height="7" rx="2" fill="#bdf3ea" stroke="#1a9b7a" stroke-width="1"/><polygon points="40,29 46,17 52,29" fill="#e8fffb" stroke="#1a9b7a" stroke-width="1"/><polygon points="54,29 60,15 66,29" fill="#e8fffb" stroke="#1a9b7a" stroke-width="1"/><polygon points="68,29 74,17 80,29" fill="#e8fffb" stroke="#1a9b7a" stroke-width="1"/><circle cx="60" cy="18" r="3" fill="#2dd6a6"/><circle cx="46" cy="19" r="2" fill="#60c8ff"/><circle cx="74" cy="19" r="2" fill="#60c8ff"/><circle cx="60" cy="90" r="9" fill="#fff8b8" stroke="#2dd6a6" stroke-width="1.4"/><text x="60" y="94" text-anchor="middle" font-size="10" font-weight="900" fill="#17869f">★</text>` };
      break;
    case "sunny": // wide-brim sun hat
      overlay = `<ellipse cx="60" cy="37" rx="34" ry="6" fill="#ffd45a"/><path d="M46 37 Q47 25 60 23 Q73 25 74 37Z" fill="#ffd45a"/><path d="M48 35 Q49 27 60 26 Q71 27 72 35Z" fill="#ffb820"/><path d="M48 37 Q60 34 72 37" fill="none" stroke="#e84040" stroke-width="2" stroke-linecap="round"/>`;
      break;
    case "scarf": // star scarf around the neck
      overlay = `<path d="M37 85 Q60 79 83 85 Q84 93 83 96 Q60 91 37 96 Q36 93 37 85Z" fill="#7858d8"/><path d="M37 85 Q29 99 34 114" fill="none" stroke="#7858d8" stroke-width="6" stroke-linecap="round"/><text x="50" y="92" font-size="8" fill="#ffd45a">★</text><text x="59" y="89" font-size="7" fill="#ffd45a">★</text><text x="67" y="92" font-size="6" fill="#ffd45a">★</text>`;
      break;
    case "goggles": // snow goggles over the eyes
      overlay = `<path d="M40 53 Q33 49 28 52" fill="none" stroke="#444" stroke-width="2" stroke-linecap="round"/><path d="M80 53 Q87 49 92 52" fill="none" stroke="#444" stroke-width="2" stroke-linecap="round"/><rect x="39" y="49" width="19" height="14" rx="6" fill="#00b8d8" opacity="0.8"/><rect x="62" y="49" width="19" height="14" rx="6" fill="#00b8d8" opacity="0.8"/><rect x="57" y="53" width="6" height="5" rx="2" fill="#335"/>`;
      break;
    case "pet": // tiny fish swimming alongside
      overlay = `<ellipse cx="97" cy="92" rx="14" ry="9" fill="#ffb840"/><path d="M111 92 Q120 86 120 92 Q120 98 111 92Z" fill="#ffb840"/><circle cx="89" cy="89" r="2" fill="#1a1a2e"/><path d="M93 95 Q96 98 99 95" fill="none" stroke="#c07020" stroke-width="1" stroke-linecap="round"/>`;
      break;
    case "wizard": // pointed wizard hat with star
      overlay = `<ellipse cx="60" cy="31" rx="32" ry="6" fill="#3a2270"/><path d="M40 31 Q45 18 60 14 Q75 18 80 31Z" fill="#5b3aa0"/><path d="M43 29 Q48 19 60 16 Q72 19 77 29Z" fill="#6f4bc0"/><path d="M44 30 Q60 27 76 30" fill="none" stroke="#ffd45a" stroke-width="2" stroke-linecap="round"/><text x="55" y="24" font-size="7" fill="#ffd45a">★</text>`;
      break;
    case "bowtie": // bow tie at the neck
      overlay = `<path d="M60 90 L46 84 Q43 90 46 96 L60 90Z" fill="#e0405a"/><path d="M60 90 L74 84 Q77 90 74 96 L60 90Z" fill="#e0405a"/><circle cx="60" cy="90" r="5" fill="#b82c44"/>`;
      break;
    case "owlpet": // tiny snow owl friend
      overlay = `<ellipse cx="98" cy="88" rx="11" ry="13" fill="#f4f8fb" stroke="#cfe0ea" stroke-width="1.5"/><circle cx="94" cy="84" r="3.5" fill="#fff"/><circle cx="102" cy="84" r="3.5" fill="#fff"/><circle cx="94" cy="84" r="1.8" fill="#1a1a2e"/><circle cx="102" cy="84" r="1.8" fill="#1a1a2e"/><path d="M97 88 L100 88 L98.5 90Z" fill="#ffb840"/>`;
      break;
    default:
      overlay = `<ellipse cx="60" cy="30" r="10" fill="#27c7de"/>`;
  }

  const before = typeof overlay === "object" ? overlay.before : "";
  const after  = typeof overlay === "object" ? overlay.after  : overlay;
  return `<svg viewBox="0 0 120 110" aria-hidden="true">${before}${face}${after}${body}</svg>`;
}

// ─── Parent tools ─────────────────────────────────────────────────────────────
function exportProgress() {
  const prof = getActiveProfile();
  const json = JSON.stringify({ profile: prof, state });
  $("saveBox").value = json;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(json).then(()=>toast(t("progressExported"))).catch(()=>toast(t("progressExportedFallback")));
  } else {
    toast(t("progressExportedFallback"));
  }
}

function importProgress() {
  try {
    const raw = JSON.parse($("saveBox").value);
    if (!raw || typeof raw !== "object") throw new Error("Invalid save");
    // Support both old single-state format and new profile format
    const imported = raw.state || raw;
    // Something with no progress in it is not a save, and must not wipe one.
    if (!isPlainObject(imported) ||
        !["solved","fish","coins","stars","level","missions","topics"].some(k => k in imported)) {
      throw new Error("Invalid save");
    }
    state = loadProfileState({ state: imported });
    state.activeTrip = null;
    leaveMissionScreen();
    const curr = getActiveProfile();
    if (curr) { curr.state = state; saveProfiles(profiles); }
    selectedWorld = Math.min(state.unlockedWorld, worlds.length-1);
    renderMap(); renderAll();
    toast(t("progressImported"));
  } catch {
    toast(t("importFailed"));
  }
}

function resetStatistics() {
  if (!confirm(t("confirmResetStats"))) return;
  Object.keys(state.topics).forEach(t => state.topics[t] = { correct:0, wrong:0, time:0, fast:0 });
  state.solved = 0; state.correct = 0; state.wrong = 0;
  state.timePlayed = 0; state.startedAt = Date.now();
  save(); renderAll();
  toast(t("statsReset"));
}

function newAdventure() {
  if (!confirm(t("confirmNewAdventure"))) return;
  const keep = { shop:state.shop, equipped:state.equipped, achievements:state.achievements, specialCosmetics:state.specialCosmetics, muted:state.muted };
  state = { ...defaultState(), ...keep, startedAt:Date.now(), dailySpecial:dailySpecialName(), onboarded:true };
  selectedWorld = 0;
  save(); renderMap(); renderAll();
  toast(t("adventureStarted"));
}

function resetEverything() {
  if (!confirm(t("confirmResetAll"))) return;
  state = defaultState();
  state.dailySpecial = dailySpecialName();
  selectedWorld = 0;
  save(true);
  renderMap(); renderAll();
  toast(t("everythingReset"));
}

// ─── Surprise events ──────────────────────────────────────────────────────────
function randomSurprise() {
  setTimeout(() => {
    const roll = Math.random();
    if      (roll < .18) { state.doubleRewardsUntil = Date.now()+120000; toast(t("surpriseDoubleRewards")); react("surprised"); }
    else if (roll < .34) { state.coins+=18; state.rareTreasures++; toast(t("surpriseChest")); confetti(); }
    else if (roll < .50) { state.fish+=8; toast(t("surpriseFish")); }
    else if (roll < .62) { state.mysteryVisits++; toast(t("surpriseVisitor")); speak("town"); }
    else if (roll < .72) { state.stars+=2; toast(t("surpriseWhale")); }
    if (roll < .72) { save(); renderAll(); }
    randomSurprise();
  }, 100000+Math.random()*140000); // was 24-50s; ~5x less frequent (100-240s / ~1.5-4min)
}

// ─── P3: Onboarding ───────────────────────────────────────────────────────────
const onboardingSteps = [
  {
    titleKey:"onboard1_title",
    textKey:"onboard1_text",
    emoji:"🌊"
  },
  {
    titleKey:"onboard2_title",
    text:"",  // rendered as grade picker
    emoji:"📚",
    gradePickerStep: true
  },
  {
    titleKey:"onboard3_title",
    textKey:"onboard3_text",
    emoji:"🐧"
  },
  {
    titleKey:"onboard4_title",
    textKey:"onboard4_text",
    emoji:"🎁"
  }
];

// Maps grade choice → starting island
const GRADE_STARTS = { "1-2": 0, "3": 1, "4": 2, "5+": 4 };

let onboardStep = 0;

function showOnboarding() {
  const modal = $("onboardingModal");
  if (!modal) return;
  onboardStep = 0;
  renderOnboardStep();
  modal.hidden = false;
}

function renderOnboardStep() {
  const step  = onboardingSteps[onboardStep];
  const total = onboardingSteps.length;
  const modal = $("onboardingModal");
  if (!modal) return;
  modal.querySelector(".onboard-emoji").textContent = step.emoji;
  modal.querySelector(".onboard-title").textContent = t(step.titleKey);
  const textEl = modal.querySelector(".onboard-text");

  if (step.gradePickerStep) {
    textEl.innerHTML = `<p style="margin:0 0 12px;color:var(--muted)">${t("onboard2_intro")}</p>
      <div class="grade-grid">
        <button class="grade-btn" data-grade="1-2">${t("grade1_2")}<small>${t("grade1_2_age")}</small></button>
        <button class="grade-btn" data-grade="3">${t("grade3")}<small>${t("grade3_age")}</small></button>
        <button class="grade-btn selected" data-grade="4">${t("grade4")}<small>${t("grade4_age")} ✓</small></button>
        <button class="grade-btn" data-grade="5+">${t("grade5plus")}<small>${t("grade5plus_age")}</small></button>
      </div>`;
    textEl.querySelectorAll(".grade-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        textEl.querySelectorAll(".grade-btn").forEach(b=>b.classList.remove("selected"));
        btn.classList.add("selected");
        const startIsland = GRADE_STARTS[btn.dataset.grade] ?? 0;
        state.unlockedWorld = Math.max(state.unlockedWorld, startIsland);
        selectedWorld = startIsland;
        save();
      });
    });
  } else {
    textEl.innerHTML = t(step.textKey); // allow emoji
  }

  modal.querySelector(".onboard-dots").innerHTML = onboardingSteps.map((_,i)=>
    `<span class="onboard-dot ${i===onboardStep?"active":""}"></span>`).join("");
  const nextBtn = modal.querySelector(".onboard-next");
  nextBtn.textContent = onboardStep < total-1 ? t("onboardNext") : t("onboardStart");
  const skipBtn = modal.querySelector(".onboard-skip");
  if (skipBtn) skipBtn.textContent = t("onboardSkip");
}

function advanceOnboarding() {
  if (onboardStep < onboardingSteps.length-1) {
    onboardStep++;
    renderOnboardStep();
  } else {
    closeOnboarding();
  }
}

function closeOnboarding() {
  const modal = $("onboardingModal");
  if (modal) modal.hidden = true;
  state.onboarded = true;
  save();
  // First-run coach-mark tour follows the welcome slides (new players only —
  // existing saves never pass through here again, so they're never interrupted).
  if (!state.tourDone) setTimeout(startTour, 380);
}

// ── First-run coach-mark tour ──────────────────────────────────────────────
// Spotlights the real nav tabs and the Sea School building one at a time, then
// lands the player on Adventure. Handles the mobile edge case where the nav is
// a collapsed hamburger drawer (opens it for tab steps, closes it for the
// in-scene School step).
let tourStep = 0;

function tourStepsDef() {
  const ru = currentLang === "ru";
  return [
    { view:"adventure", openTabs:true,  target:() => document.querySelector('.tab[data-view="adventure"]'),
      text: ru ? "Здесь ты играешь и спасаешь друзей по островам! 🌊"
               : "Here you play and rescue friends across the islands! 🌊" },
    { view:"seal", openTabs:true, target:() => document.querySelector('.tab[data-view="seal"]'),
      text: ru ? "Тут наряжаешь тюленя — костюмы, друзья и питомцы. 🎨"
               : "Dress up your seal — costumes, friends and pets. 🎨" },
    { view:"town", openTabs:false, scroll:true, target:() => document.querySelector('.town-school'),
      text: ru ? "🎓 Морская школа: таблица умножения и правила. Заглядывай, когда нужно вспомнить!"
               : "🎓 Sea School: the times table and rules. Pop in whenever you need a reminder!" },
    { view:"daily", openTabs:true, target:() => document.querySelector('.tab[data-view="daily"]'),
      text: ru ? "Заходи каждый день за наградой и не теряй серию! ⭐"
               : "Come back each day for a treat and keep your streak going! ⭐" },
  ];
}

function startTour() {
  const overlay = $("tourOverlay");
  if (!overlay) return;
  tourStep = 0;
  overlay.hidden = false;
  showTourStep();
}

function showTourStep() {
  const overlay = $("tourOverlay");
  if (!overlay || overlay.hidden) return;
  const steps = tourStepsDef();
  const step  = steps[tourStep];
  const ru    = currentLang === "ru";

  if (step.view) switchView(step.view);
  const tabs = $("tabs");
  if (tabs) tabs.classList.toggle("open", !!step.openTabs);

  $("tourText").textContent = step.text;
  $("tourSkip").textContent = ru ? "Пропустить" : "Skip";
  $("tourNext").textContent = tourStep < steps.length - 1
    ? (ru ? "Дальше →" : "Next →")
    : (ru ? "Играть! 🎮" : "Play! 🎮");

  // Wait for the view switch + drawer transition (max-height .25s) to settle
  // before measuring the target's on-screen position.
  setTimeout(() => {
    if (overlay.hidden) return;
    const el = step.target && step.target();
    if (!el) { nextTour(); return; }               // target missing → don't stall
    if (step.scroll) el.scrollIntoView({ block: "center", behavior: "auto" });
    requestAnimationFrame(() => positionTour(el));
  }, 300);
}

function positionTour(el) {
  const pad = 8, gap = 14;
  const r   = el.getBoundingClientRect();
  const spot = $("tourSpot");
  spot.style.left   = (r.left - pad) + "px";
  spot.style.top    = (r.top  - pad) + "px";
  spot.style.width  = (r.width  + pad * 2) + "px";
  spot.style.height = (r.height + pad * 2) + "px";

  const tip = $("tourTip");
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  const vw = window.innerWidth, vh = window.innerHeight;
  let top = r.bottom + gap;
  if (top + th > vh - 10) top = r.top - th - gap;  // no room below → go above
  top = Math.max(10, Math.min(top, vh - th - 10));
  let left = r.left + r.width / 2 - tw / 2;
  left = Math.max(10, Math.min(left, vw - tw - 10));
  tip.style.left = left + "px";
  tip.style.top  = top  + "px";
}

function nextTour() {
  const steps = tourStepsDef();
  if (tourStep < steps.length - 1) { tourStep++; showTourStep(); }
  else endTour();
}

function endTour() {
  const overlay = $("tourOverlay");
  if (overlay) overlay.hidden = true;
  const tabs = $("tabs");
  if (tabs) tabs.classList.remove("open");
  switchView("adventure");
  state.tourDone = true;
  save();
}


// ═══════════════════════════════════════════════════════════════════════════
// S2: Internationalisation (EN / RU)
// ═══════════════════════════════════════════════════════════════════════════
// ── S2: Internationalisation — currentLang is set per-profile in init()
let currentLang = "en"; // will be overwritten by profile lang on launchGame()

const STRINGS = {
  en: {
    // Fish Bay prototype (js/fishbay.js)
    bayName:"Fish Bay: pack the fish",
    baySweep:"Sweep the fish into the crate!",
    bayLid:"Exactly 10! Shut the lid.",
    bayStow:"Put the crate with the others.",
    bayAsks:"Nori needs {n}. Give them to her!",
    bayOpen:"Not enough fish. Open a crate!",
    bayEnough:"Now there are enough. Give Nori the fish!",
    bayCratesToo:"Now give her the crates!",
    bayAll:"How many fish in all?",
    bayLeft:"How many fish are left?",
    bayCheckCrates:"Almost! Count the crates again.",
    bayCheckFish:"Almost! Count the fish again.",
    bayCheckBoth:"Count the crates and the fish again.",
    bayShown:"{crates} and {fish} make {n}.",
    bayCrateForms:"crate|crates",
    bayFishForms:"fish|fish",
    bayRight:"That's right!",
    bayReady:"Done",
    bayNext:"Next",
    bayTens:"Crates",
    bayOnes:"Fish",
    bayPileAria:"Fish: {n}. Sweep into the crate",
    bayLidAria:"Shut the lid",
    bayStowAria:"Put the crate with the others",
    bayOpenAria:"Open a crate",
    bayGiveCratesAria:"Give Nori the crates",
    bayGiveFishAria:"Give Nori the fish",
    bayNoriWaits:"Nori is waiting for her fish!",
    bayHelpNori:"Help Nori",
    bayEnd:"You did both bay missions!",
    bayAgain:"Play again",
    bayToMap:"To the map",
    bayPractice:"This was a practice run: the map stays as it was.",
    newIsland:"New island unlocked",
    sailThere:"Sail there",
    sailTo:"Sail on",
    builtLabel:"built",
    joinedTown:"Joined Arctic Town!",
    explorer:"Explorer",
    miniUnlocked:"Bonus game unlocked between missions!",
    levelUp:"Level {n}! 🎉",
    answerAria:"Answer",
    continueAria:"Continue to next question",
    announceCorrect:"Correct! Well done.",
    announceWrong:"Not quite. The answer was {answer}. Keep going!",
    missionsDone:"{n} of 5 missions complete",
    soundOn:"Sound on",
    soundOff:"Sound off",
    playAs:"Play as",
    editLabel:"Edit",
    accShort:"acc",
    catchFishWith:"Catch the fish showing",
    cardLabel:"Card",
    confirmResetStats:"Reset learning statistics but keep adventure rewards and progress?",
    confirmNewAdventure:"Start a new adventure while keeping purchased rewards and achievements?",
    confirmResetAll:"Reset everything for this player? This cannot be undone.",
    luckyTitle:"🎣 Lucky Catch",
    aboutTabAboutLbl:"About",
    aboutTabPrivacyLbl:"Privacy",
    aboutTabCreditsLbl:"Credits",
    aboutIntro:"An educational math game for children aged 6–11. Help Sausage the Seal rescue friends across the Arctic Ocean by solving math problems.",
    aboutFree:"🐟 Free to play. No ads. No in-app purchases. All data stays on your device.",
    aboutFeedback:"For feedback:",
    privacyTitle:"Privacy Policy",
    privacy1:"This app does not collect, store, or share any personal data. All game progress is saved locally on your device only.",
    privacy2:"We do not use analytics, advertising networks, or third-party SDKs that collect data.",
    privacy3:"This app is designed for children. No account registration is required. No data leaves your device.",
    privacyUpdated:"Last updated: June 2026",
    creditsDesign:"Game Design & Development",
    creditsDesignWho:"Stanislav (indie developer)",
    creditsArt:"Art & Characters",
    creditsArtWho:"SVG illustrations created for this project",
    creditsSound:"Sound",
    creditsSoundWho:"Web Audio API · No third-party assets",
    creditsBuilt:"Built with vanilla JavaScript, HTML & CSS. No frameworks. 🧊",
    closeBtn:"Close",
    switchPlayer:"Switch player",
    guardianName:"Guardian of the Arctic",
    switchLang:"Switch language",
    openSections:"Open sections",
    sectionsName:"Sections",
    gameSections:"Game sections",
    playerRewards:"Player rewards",
    toggleSound:"Toggle sound",
    aboutName:"About",
    mapName:"Arctic world map",
    sealName:"Sausage the seal",
    challengeName:"Math challenge",
    chooseAnswer:"Choose your answer",
    miniName:"Bonus mini-game",
    customSealName:"Customized Sausage",
    streakName:"Seven day streak",
    saveBoxName:"Exported or imported save data",
    closeTip:"Close tip",
    welcomeBackName:"Welcome back",
    tourName:"Quick tour",
    // Nav
    adventure:"Adventure", mysSeal:"My Seal", town:"Town", album:"Album",
    rewards:"Rewards", daily:"Daily", parent:"Parent",
    // Topbar
    fish:"fish", coins:"coins", stars:"stars",
    // Quest panel
    chooseIsland:"Choose an island",
    questIntro:"A storm scattered Sausage's friends. Sail out, solve adventure problems, and bring everyone home.",
    startMission:"Start Mission", replayMission:"Replay Island Mission",
    playBonus:"Play Bonus Game",
    // Challenge
    questionsLeft:"questions remaining", showHint:"Show a friendly hint",
    // Split out so questionsLeftLabel() can pick the right form (QA M-04).
    questionSingular:"question", questionPlural:"questions", remainingWord:"remaining",
    nameRequired:"Please enter a name.",
    tryAgainNudge:"Not quite — give it one more try!",
    // Mini-games
    returnToMap:"Return to Map",
    backToMap:"Map",
    minigame_slide_title:"Ice Slide!", minigame_slide_text:"Tap Left / Right to dodge the rocks!",
    minigame_snow_title:"Snowball Catch!", minigame_snow_text:"Move the bucket to catch falling snowballs!",
    left:"Left", right:"Right",
    catchFish_title:"Catch Fish!", catchFish_text:"Tap the fish before they swim away! Catch 5 to win.",
    speedSlow:"Slow", speedNormal:"Normal", speedFast:"Fast",
    treasureHunt_title:"Treasure Hunt!", treasureHunt_text:"One shell hides a treasure chest. Find it!",
    findPenguin_title:"Find the Penguin!", findPenguin_text:"Solve it, then tap the iceberg with the right answer!",
    findPenguin_progress:"Round {n} of {total}",
    penguinDiffEasy:"Easier", penguinDiffNormal:"Normal", penguinDiffHard:"Harder",
    penguinTimerToggle:"Toggle round timer",
    miniWellDone:"Well done!", miniGoodEffort:"Good effort!",
    miniPlayAgain:"Play Again", miniNextGame:"Next Mini-game", miniReturnMap:"Return to Map",
    // In-stage HUD labels — these were hardcoded English and showed up
    // untranslated on a Russian device ("Dodge: 0", "Caught: 5/9").
    miniDodged:"Dodged", miniCaught:"Caught", miniSkip:"Next game",
    miniSlideWin:"Ice Slide! Dodged {n} rocks! +4 coins",
    miniSlideTry:"Dodged {n} rocks. Nice try!",
    miniSlideOut:"Ouch! Out of hearts — try again!",
    miniSnowWin:"Snowball catch! {n} caught! +3 coins",
    miniSnowTry:"Caught {n}. Slippery flakes!",
    // Rewards / shop
    costumesAndPets:"Costumes and Pets", spendCoins:"Spend coins on playful looks for Sausage.",
    achievements:"Achievements", owned:"Owned", buy:"Buy", equip:"Equip", equipped:"Equipped",
    unequip:"Unequip",
    volumeLabel:"Volume",
    equippedOnSausage:"Equipped on Sausage.", ownedEquipInMySeal:"Owned. Equip it in My Seal.",
    ownedTapToEquip:"Owned. Tap to equip.",
    visibleReward:"A visible reward for Sausage.", unlockedAndEquipped:"unlocked and equipped!",
    earnedOnlyLocked:"🏆 Defeat the Arctic Storm on Arctic Champion to unlock.",
    // P14: body zones — the closet's slots are now parts of the seal.
    zone_head:"Head", zone_face:"Face", zone_neck:"Neck", zone_back:"Back", zone_body:"Body", zone_pet:"Pet",
    zoneEmpty:"free", wornOn:"Worn on", buyInRewards:"Buy in Rewards for {cost} coins.",
    guardianTitle:"🏆 Guardian of the Arctic!",
    guardianBody:"You braved every island and calmed the Great Arctic Storm. Sausage is now the Guardian of the Arctic — and earned an exclusive Guardian Cape, found only here. Go equip it in My Seal!",
    // Town
    arcticTown:"Arctic Town", townDesc:"Buildings appear as Sausage earns stars and rescues friends.",
    townDecorations:"Town Decorations", townDecorationsDesc:"Spend coins on cosy props for Arctic Town.",
    decorPlaced:"placed in your town!", decorOwned:"Placed in your town.", decorAvailable:"A cosy prop for Arctic Town.", buyFor:"Buy for",
    // Album
    rescueAlbum:"Rescue Album", albumDesc:"Every rescued friend brings a fun Arctic fact.",
    hiddenFriend:"Hidden Friend", completeStory:"Complete story missions to discover this friend.",
    // Daily
    dailyChallenge:"Daily Challenge", playDaily:"Play Daily Challenge",
    dailyClaimed:"Today's treasure is claimed. Come back tomorrow for another surprise!",
    yourCollection:"Your collection",
    // Parent
    parentDashboard:"Parent Dashboard", parentDesc:"Progress is saved on this device only.",
    exportCopy:"Export & Copy", importProgress:"Import Progress",
    resetStats:"Reset Statistics", newAdventure:"New Adventure", resetAll:"Reset Everything",
    saveCodeLabel:"Quick Code (partial)", saveCodeDesc:"This short code only restores your level and fish count — not your full progress. For a complete backup, use \"Export & Copy\" above.",
    saveCodePlaceholder:"Enter 8-character code to restore...",
    restoreBtn:"Restore",
    exportedBox:"Exported progress appears here. Paste progress here to import.",
    // Stat cards
    accuracy:"Accuracy", solvedProblems:"Solved Problems", currentLevel:"Current Level",
    strongTopics:"Strong Topics", weakTopics:"Weak Topics", timePlayed:"Time Played",
    missionProgress:"Mission Progress", townProgress:"Town Progress",
    friendRescue:"Friend Rescue", collection:"Collection", playToDiscover:"Play to discover",
    noWeakTopics:"None yet — all topics on track", keepPracticing:"Still building — keep practising",
    dedication:"For Sabrina ❤️",
    // Toasts
    statsReset:"Statistics reset. Adventure progress stayed safe.",
    adventureStarted:"New adventure started. Rewards stayed in the closet.",
    everythingReset:"Everything reset for a fresh start.",
    progressImported:"Progress imported.",
    importFailed:"Import did not work. Paste a valid exported save.",
    progressExported:"Progress copied to clipboard!",
    progressExportedFallback:"Progress exported into the box.",
    // Save code
    saveCodeCopied:"Save code copied!",
    saveCodeRestored:"Level and fish restored (partial)!",
    saveCodeInvalid:"Invalid save code. Check all 8 characters.",
    // Levels
    level:"Level",
    // Misc
    islandComplete:"Island complete", missionOf:"Mission",
    dailyRescue:"Daily Rescue",
    objective:"Objective", rewardLabel:"Reward",
    recommendedLevel:"Recommended level",
    aheadConfirm:"You haven't reached {name} yet — Sausage usually visits islands in order. It's tuned for level {rec}, and you're level {level}.\n\nExplore it early anyway?",
    underleveledHint:"{character}: This place is level {rec}, but brave explorers may still visit unlocked islands.",
    exitMissionConfirm:"Exit this mission? Your progress on this question will be lost.",
    exitMissionTitle:"Leave this mission?", exitMissionYes:"Yes, go to map", keepPlaying:"Keep playing",
    stormCovers:"Storm clouds still cover that island.",
    keepExploring:"Keep Exploring", keepExploringMap:"Keep Exploring 🗺️",
    answerIs:"The answer is", nextQuestion:"Next Question →", joinedTown:"Joined Arctic Town!",
    missionComplete:"Mission Complete!", rareTreasure:"Rare Treasure!",
    rescued:"rescued!",
    // Surprise (town) events
    surpriseDoubleRewards:"Double Rewards! The next 2 minutes sparkle. ✨",
    surpriseChest:"Mystery treasure chest! +18 coins 🎁",
    surpriseFish:"Lost fish found their way home! +8 fish 🐟",
    surpriseVisitor:"Mystery visitor waved from the snow! 👋",
    surpriseWhale:"Bonus whale splash! +2 stars 🐋",
    // Town buildings, achievements, daily, parent dashboard
    buildingOpen:"Open, animated, and part of Arctic Town.",
    buildingLocked:"Keep completing missions to unlock.",
    yourCollection:"Your collection",
    achUnlocked:"Unlocked!",
    achLocked:"Keep adventuring to discover this badge.",
    achievementToast:"Achievement",
    correctLabel:"Correct", wrongLabel:"Wrong", minutesShort:"min",
    topicPerformance:"Topic Performance", islandProgressTitle:"Island Progress", overview:"Overview",
    mySealPanel:"My Seal", mySealPanelDesc:"Dress Sausage up — a hat, goggles, a scarf, a cape and a pet can all be worn at once. Only things that share a spot swap out. Equipped rewards appear in missions and town.",
    costumesPanel:"Costumes and Pets", achievementsPanel:"Achievements",
    dailyChallengePanel:"Daily Challenge", parentDashboardPanel:"Parent Dashboard",
    parentSavedNote:"Progress is saved on this device only.",
    albumPanel:"Rescue Album", albumPanelDesc:"Every rescued friend brings a fun Arctic fact.",
    goFishing:"🎣 Go Fishing",
    openSchool:"🎓 Sea School", seaSchool:"🎓 Sea School",
    schoolHow:"How to count", schoolTable:"Times table", schoolRules:"Rules", schoolTapCell:"Tap a cell 👆",
    schoolTrain:"Practice", schoolQuiz:"Quiz", schoolFillMode:"Fill the grid", schoolNewPuzzle:"New puzzle",
    schoolFillPick:"pick the answer below 👇",
    // Title screen
    titleTagline:"Seal Adventure", titlePlay:"▶ Play",
    // Profile screen + editor
    chooseProfile:"Choose Player", newPlayerBtn:"➕ New Player",
    noPlayers:"No players yet.", tapToCreate:"Tap ➕ to create one!",
    profLevel:"Level", profFriends:"friends",
    lastNever:"Never", lastToday:"Today", lastYesterday:"Yesterday", lastDaysAgo:"{n} days ago",
    editPlayerTitle:"Edit Player", newPlayerTitle:"New Player", namePh:"Name…",
    createPlayer:"Create Player", savePlayer:"Save", dupePlayer:"Duplicate", deletePlayer:"Delete", cancelBtn:"Cancel",
    maxPlayers:"Maximum 20 players reached.", deletePlayerConfirm:"Delete {name}? All progress will be lost.",
    parentGateTitle:"Grown-ups Only", parentGateContinue:"Continue", parentGateCancel:"Cancel",
    parentGateAnswerPh:"Answer", parentGateErr:"Not quite — try again.",
    // Quest panel progress
    islandProgress:"Island Progress",
    missionsLabel:"missions — level",
    // Island world names
    world0:"Snow Beach", world1:"Fish Bay", world2:"Whale Coast",
    world3:"Penguin Islands", world4:"Octopus Cave", world5:"Polar Academy",
    world6:"Northern Kingdom", world7:"Arctic Champion",
    // Parent dashboard labels
    playerLabel:"Player", languageLabel:"Language",
    // Match Pairs mini-game
    matchPairs_title:"Match Pairs!", matchPairs_text:"Flip cards and find matching pairs!",
    matchPairs_win:"All pairs matched! Great job!", matchPairs_moves:"moves",
    // Onboarding
    onboard1_title:"Welcome to Arctic Adventure! 🦭",
    onboard1_text:"Meet Sausage the Seal! A big storm has scattered all friends across the icy ocean. Can you bring them home?",
    onboard2_title:"Which year are you in?",
    onboard2_intro:"Pick your school year so Sausage picks the right islands for you!",
    grade1_2:"Year 1–2", grade1_2_age:"Ages 5–7",
    grade3:"Year 3", grade3_age:"Age 8",
    grade4:"Year 4", grade4_age:"Age 9",
    grade5plus:"Year 5+", grade5plus_age:"Age 10+",
    onboard3_title:"Rescue Friends!",
    onboard3_text:"Sail to each island, answer maths questions, and bring your friends safely back home.",
    onboard4_title:"Earn Rewards!",
    onboard4_text:"Every correct answer earns fish 🐟, coins 💰, and stars ⭐. Use them to unlock costumes and build your Arctic Town!",
    onboardNext:"Next →", onboardStart:"Start Adventure! 🚀", onboardSkip:"Skip",
    // Briefing buttons
    skip:"Skip", next:"Next →", letsGoBtn:"Let's go! 🦭",
    // Seal quick-nudge bubble (2-4 words, pre-readers) — see renderQuest().
    // sealNudgeM0..M4 mirror missionDetails[0..4]: same job, kid-sized wording.
    sealNudgeIslandDone:"Island done! 🎉", sealNudgeTricky:"This one's tricky!",
    sealNudgeM0:"Find the clues! 🔍", sealNudgeM1:"Rescue a friend! 🆘",
    sealNudgeM2:"Gather supplies! 📦", sealNudgeM3:"Open the chest! 🎁",
    sealNudgeM4:"Calm the storm! 🌊",
  },
  ru: {
    // Fish Bay prototype (js/fishbay.js)
    bayName:"Рыбная бухта: собери рыбок",
    baySweep:"Сгреби рыбок в ящик!",
    bayLid:"Ровно 10! Закрой крышку.",
    bayStow:"Поставь ящик к остальным.",
    bayAsks:"Нори просит {n}. Поделись с ней!",
    bayOpen:"Рыбок не хватает. Открой ящик!",
    bayEnough:"Теперь хватит. Отдай Нори рыбок!",
    bayCratesToo:"Теперь отдай ей ящики!",
    bayAll:"Сколько рыбок всего?",
    bayLeft:"Сколько рыбок осталось?",
    bayCheckCrates:"Почти! Пересчитай ящики.",
    bayCheckFish:"Почти! Пересчитай рыбок.",
    bayCheckBoth:"Пересчитай ящики и рыбок.",
    bayShown:"{crates} и {fish} — это {n}.",
    bayCrateForms:"ящик|ящика|ящиков",
    bayFishForms:"рыбка|рыбки|рыбок",
    bayRight:"Верно!",
    bayReady:"Готово",
    bayNext:"Дальше",
    bayTens:"Ящики",
    bayOnes:"Рыбки",
    bayPileAria:"Рыбки: {n}. Сгрести в ящик",
    bayLidAria:"Закрыть крышку",
    bayStowAria:"Поставить ящик к остальным",
    bayOpenAria:"Открыть ящик",
    bayGiveCratesAria:"Отдать Нори ящики",
    bayGiveFishAria:"Отдать Нори рыбок",
    bayNoriWaits:"Нори ждёт своих рыбок!",
    bayHelpNori:"Помочь Нори",
    bayEnd:"Обе миссии бухты пройдены!",
    bayAgain:"Ещё раз",
    bayToMap:"На карту",
    bayPractice:"Это была проба: на карте всё как раньше.",
    newIsland:"Открыт новый остров",
    sailThere:"Плыть туда",
    sailTo:"Плыть дальше",
    builtLabel:"построено",
    joinedTown:"Теперь живёт в Арктическом городе!",
    explorer:"Путешественник",
    miniUnlocked:"Между миссиями открыта мини-игра!",
    levelUp:"Уровень {n}! 🎉",
    answerAria:"Ответ",
    continueAria:"Перейти к следующему вопросу",
    announceCorrect:"Верно! Молодец.",
    announceWrong:"Не совсем. Правильный ответ: {answer}. Продолжай!",
    missionsDone:"пройдено миссий: {n} из 5",
    soundOn:"Звук включён",
    soundOff:"Звук выключен",
    playAs:"Играть за",
    editLabel:"Изменить",
    accShort:"верно",
    catchFishWith:"Поймай рыбку с числом",
    cardLabel:"Карточка",
    confirmResetStats:"Сбросить статистику учёбы? Награды и прогресс останутся.",
    confirmNewAdventure:"Начать приключение заново? Покупки и достижения останутся.",
    confirmResetAll:"Сбросить всё для этого игрока? Вернуть будет нельзя.",
    luckyTitle:"🎣 Удачный улов",
    aboutTabAboutLbl:"Об игре",
    aboutTabPrivacyLbl:"Данные",
    aboutTabCreditsLbl:"Авторы",
    aboutIntro:"Обучающая игра по математике для детей 6–11 лет. Помоги тюленю Сосиске спасти друзей в Арктике, решая задачи.",
    aboutFree:"🐟 Бесплатно. Без рекламы и покупок. Все данные остаются на твоём устройстве.",
    aboutFeedback:"Для отзывов:",
    privacyTitle:"Политика конфиденциальности",
    privacy1:"Приложение не собирает, не хранит у себя и никому не передаёт личные данные. Прогресс сохраняется только на этом устройстве.",
    privacy2:"Мы не используем аналитику, рекламные сети и чужие модули, собирающие данные.",
    privacy3:"Приложение сделано для детей. Регистрация не нужна. Данные не покидают устройство.",
    privacyUpdated:"Обновлено: июнь 2026",
    creditsDesign:"Идея и разработка",
    creditsDesignWho:"Станислав (независимый разработчик)",
    creditsArt:"Рисунки и персонажи",
    creditsArtWho:"Нарисованы специально для этой игры",
    creditsSound:"Звук",
    creditsSoundWho:"Создаётся самой игрой, без чужих записей",
    creditsBuilt:"Сделано на JavaScript, HTML и CSS без сторонних библиотек. 🧊",
    closeBtn:"Закрыть",
    switchPlayer:"Сменить игрока",
    guardianName:"Хранитель Арктики",
    switchLang:"Сменить язык",
    openSections:"Открыть разделы",
    sectionsName:"Разделы",
    gameSections:"Разделы игры",
    playerRewards:"Награды игрока",
    toggleSound:"Включить или выключить звук",
    aboutName:"Об игре",
    mapName:"Карта Арктики",
    sealName:"Тюлень Сосиска",
    challengeName:"Задание по математике",
    chooseAnswer:"Выбери ответ",
    miniName:"Мини-игра",
    customSealName:"Наряженный Сосиска",
    streakName:"Серия за семь дней",
    saveBoxName:"Копия сохранения",
    closeTip:"Закрыть подсказку",
    welcomeBackName:"С возвращением",
    tourName:"Короткий тур",
    // Nav
    adventure:"Приключение", mysSeal:"Мой Тюлень", town:"Город", album:"Альбом",
    rewards:"Награды", daily:"Каждый день", parent:"Родителям",
    // Topbar
    fish:"рыбок", coins:"монет", stars:"звёзд",
    // Quest panel
    chooseIsland:"Выбери остров",
    questIntro:"Буря разогнала друзей Сосиски. Плыви вперёд, решай задачи и возвращай всех домой.",
    startMission:"Начать миссию", replayMission:"Повторить миссию",
    playBonus:"Мини-игра",
    // Challenge
    questionsLeft:"вопросов осталось", showHint:"Подсказка",
    questionSingular:"вопрос", questionPlural:"вопросов", remainingWord:"осталось",
    nameRequired:"Пожалуйста, введи имя.",
    tryAgainNudge:"Почти! Попробуй ещё раз.",
    // Mini-games
    returnToMap:"На карту",
    backToMap:"Карта",
    minigame_slide_title:"Ледяная горка!", minigame_slide_text:"Нажимай Влево / Вправо, чтобы уклоняться!",
    minigame_snow_title:"Лови снежки!", minigame_snow_text:"Двигай ведро и лови снежки!",
    left:"Влево", right:"Вправо",
    catchFish_title:"Лови рыбу!", catchFish_text:"Тапай по рыбкам, пока они не уплыли! Поймай 5, чтобы выиграть.",
    speedSlow:"Медленно", speedNormal:"Нормально", speedFast:"Быстро",
    treasureHunt_title:"Охота за сокровищем!", treasureHunt_text:"В одной ракушке спрятан сундук с сокровищем. Найди её!",
    findPenguin_title:"Найди пингвина!", findPenguin_text:"Реши задачу, потом нажми на айсберг с правильным ответом!",
    findPenguin_progress:"Раунд {n} из {total}",
    penguinDiffEasy:"Полегче", penguinDiffNormal:"Обычно", penguinDiffHard:"Посложнее",
    penguinTimerToggle:"Таймер раунда",
    miniWellDone:"Отлично!", miniGoodEffort:"Хорошая попытка!",
    miniPlayAgain:"Играть снова", miniNextGame:"Следующая игра", miniReturnMap:"На карту",
    miniDodged:"Уклонился", miniCaught:"Поймал", miniSkip:"Другая игра",
    miniSlideWin:"Ледяная горка! Уклонился: {n}! +4 монеты",
    miniSlideTry:"Уклонился от {n} камней. Хорошая попытка!",
    miniSlideOut:"Ой! Сердечки кончились — попробуй ещё!",
    miniSnowWin:"Снежки пойманы: {n}! +3 монеты",
    miniSnowTry:"Поймал {n}. Скользкие снежинки!",
    // Rewards / shop
    costumesAndPets:"Костюмы и питомцы", spendCoins:"Трать монеты на образы для Сосиски.",
    achievements:"Достижения", owned:"Куплено", buy:"Купить", equip:"Надеть", equipped:"Надето",
    unequip:"Снять",
    volumeLabel:"Громкость",
    equippedOnSausage:"Надето на Тюленя.", ownedEquipInMySeal:"Куплено. Надень в разделе «Мой Тюлень».",
    ownedTapToEquip:"Куплено. Нажми, чтобы надеть.",
    visibleReward:"Заметная награда для Тюленя.", unlockedAndEquipped:"открыт и надет!",
    earnedOnlyLocked:"🏆 Открывается за победу над Великой Арктической Бурей на острове «Арктический чемпион».",
    zone_head:"Голова", zone_face:"Лицо", zone_neck:"Шея", zone_back:"Спина", zone_body:"Тело", zone_pet:"Питомец",
    zoneEmpty:"свободно", wornOn:"Надевается на", buyInRewards:"Купить в «Наградах» за {cost} монет.",
    guardianTitle:"🏆 Хранитель Арктики!",
    guardianBody:"Ты прошёл все острова и успокоил Великую Арктическую Бурю. Сосиска теперь Хранитель Арктики — и получил эксклюзивный Плащ Хранителя, который больше нигде не получить. Надень его в разделе «Мой Тюлень»!",
    // Town
    arcticTown:"Арктический город", townDesc:"Здания появляются по мере зарабатывания звёзд и спасения друзей.",
    townDecorations:"Украшения города", townDecorationsDesc:"Трать монеты на уютные мелочи для Арктического города.",
    decorPlaced:"теперь стоит в твоём городе!", decorOwned:"Стоит в твоём городе.", decorAvailable:"Уютная мелочь для Арктического города.", buyFor:"Купить за",
    // Album
    rescueAlbum:"Альбом спасений", albumDesc:"Каждый спасённый друг приносит интересный факт об Арктике.",
    hiddenFriend:"Скрытый друг", completeStory:"Выполняй миссии, чтобы найти этого друга.",
    // Daily
    dailyChallenge:"Ежедневный вызов", playDaily:"Играть сейчас",
    dailyClaimed:"Сегодняшнее сокровище получено. Возвращайся завтра!",
    yourCollection:"Твоя коллекция",
    // Parent dashboard
    parentDashboard:"Панель родителя", parentDesc:"Прогресс сохраняется только на этом устройстве.",
    exportCopy:"Экспорт", importProgress:"Импорт",
    resetStats:"Сбросить статистику", newAdventure:"Новое приключение", resetAll:"Сбросить всё",
    saveCodeLabel:"Быстрый код (частично)", saveCodeDesc:"Этот короткий код восстанавливает только уровень и рыбу — не весь прогресс. Для полного резервного копирования используй кнопку «Экспорт и копия» выше.",
    saveCodePlaceholder:"Введи код для восстановления...",
    restoreBtn:"Восстановить",
    exportedBox:"Сюда экспортируется прогресс. Вставь код сюда для импорта.",
    // Stat cards
    accuracy:"Точность", solvedProblems:"Решено задач", currentLevel:"Текущий уровень",
    strongTopics:"Сильные темы", weakTopics:"Слабые темы", timePlayed:"Время в игре",
    missionProgress:"Прогресс миссий", townProgress:"Прогресс города",
    friendRescue:"Спасённые друзья", collection:"Коллекция", playToDiscover:"Играй, чтобы узнать",
    noWeakTopics:"Пока нет — все темы в порядке", keepPracticing:"Пока набирается — продолжайте",
    dedication:"Для Сабрины ❤️",
    // Toasts
    statsReset:"Статистика сброшена. Приключение сохранено.",
    adventureStarted:"Новое приключение! Награды остались в гардеробе.",
    everythingReset:"Всё сброшено. Свежий старт!",
    progressImported:"Прогресс импортирован.",
    importFailed:"Импорт не удался. Вставь правильный код сохранения.",
    progressExported:"Прогресс скопирован в буфер!",
    progressExportedFallback:"Прогресс экспортирован в поле ниже.",
    // Save code
    saveCodeCopied:"Код сохранения скопирован!",
    saveCodeRestored:"Уровень и рыба восстановлены (частично)!",
    saveCodeInvalid:"Неверный код. Проверь все 8 символов.",
    // Levels
    level:"Уровень",
    // Misc
    islandComplete:"Остров пройден", missionOf:"Миссия",
    dailyRescue:"Ежедневное спасение",
    objective:"Задание", rewardLabel:"Награда",
    recommendedLevel:"Рекомендуемый уровень",
    aheadConfirm:"Ты ещё не добрался до острова «{name}» — Тюлень обычно путешествует по порядку. Этот остров рассчитан на уровень {rec}, а у тебя {level}.\n\nИсследовать заранее?",
    underleveledHint:"{character}: Это место для уровня {rec}, но смелые путешественники могут заглянуть и раньше.",
    exitMissionConfirm:"Выйти из миссии? Прогресс по этому вопросу будет потерян.",
    exitMissionTitle:"Покинуть миссию?", exitMissionYes:"Да, на карту", keepPlaying:"Остаться",
    stormCovers:"Этот остров ещё закрыт бурей.",
    keepExploring:"Продолжить!", keepExploringMap:"Продолжить! 🗺️",
    answerIs:"Ответ:", nextQuestion:"Следующий вопрос →", joinedTown:"Теперь в Арктическом городе!",
    missionComplete:"Миссия выполнена!", rareTreasure:"Редкое сокровище!",
    rescued:"спасён!",
    // Surprise (town) events
    surpriseDoubleRewards:"Двойные награды! Следующие 2 минуты сверкают. ✨",
    surpriseChest:"Таинственный сундук с сокровищами! +18 монет 🎁",
    surpriseFish:"Потерянные рыбки нашли дорогу домой! +8 рыбок 🐟",
    surpriseVisitor:"Таинственный гость помахал из снега! 👋",
    surpriseWhale:"Бонусный всплеск кита! +2 звезды 🐋",
    // Town buildings, achievements, daily, parent dashboard
    buildingOpen:"Открыто, оживлённое и часть Арктического города.",
    buildingLocked:"Проходи миссии, чтобы открыть.",
    yourCollection:"Твоя коллекция",
    achUnlocked:"Открыто!",
    achLocked:"Продолжай приключение, чтобы открыть этот значок.",
    achievementToast:"Достижение",
    correctLabel:"Верно", wrongLabel:"Ошибки", minutesShort:"мин",
    topicPerformance:"Успехи по темам", islandProgressTitle:"Прогресс по островам", overview:"Обзор",
    mySealPanel:"Мой Тюлень", mySealPanelDesc:"Наряжай Тюленя — шляпу, очки, шарф, плащ и питомца можно надеть все сразу. Меняются только вещи, которые занимают одно место. Надетые награды появляются в миссиях и городе.",
    costumesPanel:"Костюмы и питомцы", achievementsPanel:"Достижения",
    dailyChallengePanel:"Ежедневное задание", parentDashboardPanel:"Родителям",
    parentSavedNote:"Прогресс сохраняется только на этом устройстве.",
    albumPanel:"Альбом спасений", albumPanelDesc:"Каждый спасённый друг приносит интересный факт об Арктике.",
    goFishing:"🎣 На рыбалку",
    openSchool:"🎓 Морская школа", seaSchool:"🎓 Морская школа",
    schoolHow:"Как считать", schoolTable:"Таблица", schoolRules:"Правила", schoolTapCell:"Нажми на клетку 👆",
    schoolTrain:"Тренировка", schoolQuiz:"Викторина", schoolFillMode:"Заполни таблицу", schoolNewPuzzle:"Новая головоломка",
    schoolFillPick:"выбери ответ ниже 👇",
    // Экран профиля + редактор
    // Title screen
    titleTagline:"Приключения тюленя", titlePlay:"▶ Играть",
    // Profile screen + editor
    chooseProfile:"Выбери игрока", newPlayerBtn:"➕ Новый игрок",
    noPlayers:"Пока нет игроков.", tapToCreate:"Нажми ➕, чтобы создать!",
    profLevel:"Уровень", profFriends:"друзей",
    lastNever:"Никогда", lastToday:"Сегодня", lastYesterday:"Вчера", lastDaysAgo:"{n} дн. назад",
    editPlayerTitle:"Изменить игрока", newPlayerTitle:"Новый игрок", namePh:"Имя…",
    createPlayer:"Создать игрока", savePlayer:"Сохранить", dupePlayer:"Копия", deletePlayer:"Удалить", cancelBtn:"Отмена",
    maxPlayers:"Достигнут максимум — 20 игроков.", deletePlayerConfirm:"Удалить {name}? Весь прогресс будет потерян.",
    parentGateTitle:"Только для взрослых", parentGateContinue:"Продолжить", parentGateCancel:"Отмена",
    parentGateAnswerPh:"Ответ", parentGateErr:"Не совсем — попробуйте ещё раз.",
    // Island names (used in map)
    islandLocked:"Закрыто", missionsCount:"миссий",
    // Achievement descriptions shown in UI
    achFirst:"Первые шаги", achPerfect:"Идеальная миссия", achStreak:"Серия дней",
    achFriend:"Друг спасён", achBuilder:"Строитель", achCollector:"Коллекционер",
    // Onboarding
    welcomeTitle:"Добро пожаловать!", welcomeText:"Буря в Арктике! Помоги Сосиске спасти друзей.",
    onboardMath:"Решай задачи, чтобы двигаться вперёд.", onboardRewards:"Получай рыбу, монеты и звёзды!",
    onboardTown:"Строй Арктический город с друзьями.", letsGo:"Поплыли! 🦭",
    // Welcome back
    welcomeBack:"С возвращением!", continueAdventure:"Продолжаем приключение",
    // Briefing buttons
    skip:"Пропустить", next:"Далее →", letsGoBtn:"Поехали! 🦭",
    // Quest panel progress (previously untranslated)
    islandProgress:"Прогресс острова",
    missionsLabel:"миссий — уровень",
    // Island world names
    world0:"Снежный пляж", world1:"Рыбная бухта", world2:"Китовый берег",
    world3:"Острова пингвинов", world4:"Пещера осьминога", world5:"Полярная академия",
    world6:"Северное королевство", world7:"Арктический чемпион",
    // Parent dashboard labels
    playerLabel:"Игрок", languageLabel:"Язык",
    // Match Pairs mini-game
    matchPairs_title:"Найди пару!", matchPairs_text:"Открывай карточки и находи совпадающие пары!",
    matchPairs_win:"Все пары найдены! Молодец!", matchPairs_moves:"ходов",
    // Onboarding
    onboard1_title:"Добро пожаловать в Арктику! 🦭",
    onboard1_text:"Познакомься с Сосиской Тюленем! Сильный шторм разбросал всех друзей по ледяному океану. Сможешь вернуть их домой?",
    onboard2_title:"В каком ты классе?",
    onboard2_intro:"Выбери свой класс, чтобы Сосиска подобрал подходящие острова!",
    grade1_2:"1–2 класс", grade1_2_age:"5–7 лет",
    grade3:"3 класс", grade3_age:"8 лет",
    grade4:"4 класс", grade4_age:"9 лет",
    grade5plus:"5+ класс", grade5plus_age:"10+ лет",
    onboard3_title:"Спасай друзей!",
    onboard3_text:"Плыви на каждый остров, решай задачки по математике и возвращай друзей домой в целости.",
    onboard4_title:"Получай награды!",
    onboard4_text:"За каждый правильный ответ — рыбки 🐟, монеты 💰 и звёзды ⭐. Используй их, чтобы открыть костюмы и построить свой Арктический Город!",
    onboardNext:"Далее →", onboardStart:"Начать приключение! 🚀", onboardSkip:"Пропустить",
    // Seal quick-nudge bubble (2-4 words, pre-readers) — see renderQuest().
    // sealNudgeM0..M4 mirror missionDetailsRu[0..4]: same job, kid-sized wording.
    sealNudgeIslandDone:"Остров наш! 🎉", sealNudgeTricky:"Тут трудно!",
    sealNudgeM0:"Ищем следы! 🔍", sealNudgeM1:"Спасаем друга! 🆘",
    sealNudgeM2:"Собираем припасы! 📦", sealNudgeM3:"Откроем сундук! 🎁",
    sealNudgeM4:"Успокоим бурю! 🌊",
  }
};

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
}

function applyLangToDOM() {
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
    miniGameBtn:       t("playBonus"),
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

init();
