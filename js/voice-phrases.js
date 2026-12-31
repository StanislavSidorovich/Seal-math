// The phrases a voice reads aloud. The one list for the game (js/voice.js) and
// for scripts/voice.mjs, which makes the MP3 files from it.
//
//   id     never changes: it is the file's name, audio/voice/<lang>/<id>.mp3
//   group  "task" is what the game plays now, on the main screen. The other
//          groups are written down for later and are not made by default.
//   text   what the child sees, exactly (tests/voice.test.js compares)
//   say    what the voice reads: no digits, no emoji, «ё» always written, and an
//          accent mark (U+0301) after a stressed vowel that is easy to miss
const VOICE_PHRASES = [
  // The mission to play now: #questText.
  { id:"task-0", group:"task",
    en:{ text:"Let's find the friends' tracks.",        say:"Let's find our friends' tracks!" },
    ru:{ text:"Ищем следы друзей на снегу.",            say:"Ищем следы́ друзей на снегу́!" } },
  { id:"task-1", group:"task",
    en:{ text:"Let's reach our friend on the ice.",     say:"Let's reach our friend on the ice!" },
    ru:{ text:"Плывём к другу на льдине.",              say:"Плывём к дру́гу на льди́не!" } },
  { id:"task-2", group:"task",
    en:{ text:"Let's gather supplies for the town.",    say:"Let's gather supplies for the town!" },
    ru:{ text:"Собираем припасы для города.",           say:"Собираем припа́сы для го́рода!" } },
  { id:"task-3", group:"task",
    en:{ text:"Let's open the frozen chest.",           say:"Let's open the frozen chest!" },
    ru:{ text:"Открываем замёрзший сундук.",            say:"Открываем замёрзший сунду́к!" } },
  { id:"task-4", group:"task",
    en:{ text:"Let's calm the storm together.",         say:"Let's calm the storm together!" },
    ru:{ text:"Вместе успокоим бурю.",                  say:"Вместе успоко́им бу́рю!" } },
  { id:"island-done", group:"task",
    en:{ text:"Island complete!",                       say:"Island complete!" },
    ru:{ text:"Остров пройден!",                        say:"О́стров про́йден!" } },
  // The island is finished and the next one is waiting: #questText + #dialogBox.
  { id:"next-1", group:"task",
    en:{ text:"Island complete! New island unlocked: Fish Bay!",          say:"Island complete! New island unlocked: Fish Bay!" },
    ru:{ text:"Остров пройден! Открыт новый остров: Рыбная бухта!",       say:"О́стров про́йден! Откры́т новый остров: Ры́бная бу́хта!" } },
  { id:"next-2", group:"task",
    en:{ text:"Island complete! New island unlocked: Whale Coast!",       say:"Island complete! New island unlocked: Whale Coast!" },
    ru:{ text:"Остров пройден! Открыт новый остров: Китовый берег!",      say:"О́стров про́йден! Откры́т новый остров: Кито́вый бе́рег!" } },
  { id:"next-3", group:"task",
    en:{ text:"Island complete! New island unlocked: Penguin Islands!",   say:"Island complete! New island unlocked: Penguin Islands!" },
    ru:{ text:"Остров пройден! Открыт новый остров: Острова пингвинов!",  say:"О́стров про́йден! Откры́т новый остров: Острова́ пингви́нов!" } },
  { id:"next-4", group:"task",
    en:{ text:"Island complete! New island unlocked: Octopus Cave!",      say:"Island complete! New island unlocked: Octopus Cave!" },
    ru:{ text:"Остров пройден! Открыт новый остров: Пещера осьминога!",   say:"О́стров про́йден! Откры́т новый остров: Пеще́ра осьмино́га!" } },
  { id:"next-5", group:"task",
    en:{ text:"Island complete! New island unlocked: Polar Academy!",     say:"Island complete! New island unlocked: Polar Academy!" },
    ru:{ text:"Остров пройден! Открыт новый остров: Полярная академия!",  say:"О́стров про́йден! Откры́т новый остров: Поля́рная акаде́мия!" } },
  { id:"next-6", group:"task",
    en:{ text:"Island complete! New island unlocked: Northern Kingdom!",  say:"Island complete! New island unlocked: Northern Kingdom!" },
    ru:{ text:"Остров пройден! Открыт новый остров: Северное королевство!", say:"О́стров про́йден! Откры́т новый остров: Се́верное короле́вство!" } },
  { id:"next-7", group:"task",
    en:{ text:"Island complete! New island unlocked: Arctic Champion!",   say:"Island complete! New island unlocked: Arctic Champion!" },
    ru:{ text:"Остров пройден! Открыт новый остров: Арктический чемпион!", say:"О́стров про́йден! Откры́т новый остров: Аркти́ческий чемпио́н!" } },

  // What the friend says in the bubble: dialogFor(), without the name.
  { id:"friend-0", group:"friend",
    en:{ text:"I hear a tiny cry. Let's go!",  say:"I hear a tiny cry. Let's go!" },
    ru:{ text:"Слышу тихий зов. Идём!",        say:"Слышу тихий зов. Идём!" } },
  { id:"friend-1", group:"friend",
    en:{ text:"I'm stuck and cold!",           say:"I'm stuck, and cold!" },
    ru:{ text:"Застрял и замёрз!",             say:"Застря́л и замёрз!" } },
  { id:"friend-1-she", group:"friend",
    en:{ text:"I'm stuck and cold!",           say:"I'm stuck, and cold!" },
    ru:{ text:"Застряла и замёрзла!",          say:"Застря́ла и замёрзла!" } },
  { id:"friend-2", group:"friend",
    en:{ text:"Thank you! Let's build!",       say:"Thank you! Let's build!" },
    ru:{ text:"Спасибо! Давай строить!",       say:"Спасибо! Давай стро́ить!" } },
  { id:"friend-3", group:"friend",
    en:{ text:"I see something shiny!",        say:"I see something shiny!" },
    ru:{ text:"Вижу что-то блестящее!",        say:"Вижу что́-то блестя́щее!" } },
  { id:"friend-4", group:"friend",
    en:{ text:"Just one more push!",           say:"Just one more push!" },
    ru:{ text:"Ещё чуть-чуть!",                say:"Ещё чуть-чу́ть!" } },
  { id:"friend-5", group:"friend",
    en:{ text:"It's safe here now!",           say:"It's safe here now!" },
    ru:{ text:"Здесь теперь спокойно!",        say:"Здесь теперь споко́йно!" } },
  { id:"friend-can", group:"friend",
    en:{ text:"You can do it!",                say:"You can do it!" },
    ru:{ text:"Ты сможешь!",                   say:"Ты смо́жешь!" } },

  // The islands on the map: world0 … world7.
  { id:"island-0", group:"island", en:{ text:"Snow Beach",       say:"Snow Beach." },       ru:{ text:"Снежный пляж",         say:"Сне́жный пляж." } },
  { id:"island-1", group:"island", en:{ text:"Fish Bay",         say:"Fish Bay." },         ru:{ text:"Рыбная бухта",         say:"Ры́бная бу́хта." } },
  { id:"island-2", group:"island", en:{ text:"Whale Coast",      say:"Whale Coast." },      ru:{ text:"Китовый берег",        say:"Кито́вый бе́рег." } },
  { id:"island-3", group:"island", en:{ text:"Penguin Islands",  say:"Penguin Islands." },  ru:{ text:"Острова пингвинов",    say:"Острова́ пингви́нов." } },
  { id:"island-4", group:"island", en:{ text:"Octopus Cave",     say:"Octopus Cave." },     ru:{ text:"Пещера осьминога",     say:"Пеще́ра осьмино́га." } },
  { id:"island-5", group:"island", en:{ text:"Polar Academy",    say:"Polar Academy." },    ru:{ text:"Полярная академия",    say:"Поля́рная акаде́мия." } },
  { id:"island-6", group:"island", en:{ text:"Northern Kingdom", say:"Northern Kingdom." }, ru:{ text:"Северное королевство", say:"Се́верное короле́вство." } },
  { id:"island-7", group:"island", en:{ text:"Arctic Champion",  say:"Arctic Champion." },  ru:{ text:"Арктический чемпион",  say:"Аркти́ческий чемпио́н." } },

  // The chip beside Sausage: sealNudge… in js/strings.js.
  { id:"nudge-0", group:"nudge",      en:{ text:"Find the clues! 🔍",   say:"Find the clues!" },   ru:{ text:"Ищем следы! 🔍",       say:"Ищем следы́!" } },
  { id:"nudge-1", group:"nudge",      en:{ text:"Rescue a friend! 🆘",  say:"Rescue a friend!" },  ru:{ text:"Спасаем друга! 🆘",    say:"Спасаем дру́га!" } },
  { id:"nudge-2", group:"nudge",      en:{ text:"Gather supplies! 📦",  say:"Gather supplies!" },  ru:{ text:"Собираем припасы! 📦", say:"Собираем припа́сы!" } },
  { id:"nudge-3", group:"nudge",      en:{ text:"Open the chest! 🎁",   say:"Open the chest!" },   ru:{ text:"Откроем сундук! 🎁",   say:"Откро́ем сунду́к!" } },
  { id:"nudge-4", group:"nudge",      en:{ text:"Calm the storm! 🌊",   say:"Calm the storm!" },   ru:{ text:"Успокоим бурю! 🌊",    say:"Успоко́им бу́рю!" } },
  { id:"nudge-done", group:"nudge",   en:{ text:"Island done! 🎉",      say:"Island done!" },      ru:{ text:"Остров наш! 🎉",       say:"О́стров наш!" } },
  { id:"nudge-tricky", group:"nudge", en:{ text:"This one's tricky!",   say:"This one's tricky!" }, ru:{ text:"Тут трудно!",         say:"Тут тру́дно!" } },

  // The buttons of the main screen.
  { id:"button-start", group:"button",  en:{ text:"Start Mission",         say:"Start mission!" },         ru:{ text:"Начать миссию",    say:"Нача́ть ми́ссию!" } },
  { id:"button-replay", group:"button", en:{ text:"Replay Island Mission", say:"Replay the mission!" },    ru:{ text:"Повторить миссию", say:"Повтори́ть ми́ссию!" } },
  { id:"button-mini", group:"button",   en:{ text:"Play Bonus Game",       say:"Play a bonus game!" },     ru:{ text:"Мини-игра",        say:"Ми́ни-игра́!" } },
  { id:"button-map", group:"button",    en:{ text:"Map",                   say:"Map." },                   ru:{ text:"Карта",            say:"Ка́рта." } }
];

// The files there are, id -> a mark of the voice and words they were made from.
// Written by scripts/voice.mjs, never by hand. No file, no button.
// voice:start
const VOICE_READY = {
  en: {
    "task-0": "3021c4b7",
    "task-1": "2cef5a03",
    "task-2": "0383074b",
    "task-3": "d3053a78",
    "task-4": "a7e396e8",
    "island-done": "77358943",
    "next-1": "34169da5",
    "next-2": "bec98717",
    "next-3": "4ec6fce9",
    "next-4": "ae4dbea7",
    "next-5": "b4ae1a3c",
    "next-6": "4f5600f8",
    "next-7": "af039a85"
  },
  ru: {
    "task-0": "4a83065c",
    "task-1": "e0807d9c",
    "task-2": "8b44f086",
    "task-3": "73dc64fb",
    "task-4": "a181b3ec",
    "island-done": "ec389283",
    "next-1": "8727f2da",
    "next-2": "d0546e95",
    "next-3": "ea233ea0",
    "next-4": "5c2916f3",
    "next-5": "24164722",
    "next-6": "358f4fbe",
    "next-7": "a7ce6ede"
  }
};
// voice:end
