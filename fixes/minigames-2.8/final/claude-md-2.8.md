# Текст для CLAUDE.md (версия 2.8)

`CLAUDE.md` в этой сессии не менялся. Вставляет хаб.

## Таблица «Script files»: после строки `minigames.js`

| `mini-loop.js` | The loop of the running mini-games: time, finger, keys, pause |
| `mini-round.js` | What Ice Slide and Shark Tag share: choice of speed, hearts, road, bubble, seeded chance (`roundDice`), "Once more!", sounds |
| `ice-slide.js`, `shark-tag.js` | One game each: numbers, course from a seed, rules without a page, then the picture |

## «Conventions»: вместо абзаца «What is hit is what is drawn»

- **Ice Slide and Shark Tag** (`js/mini-round.js`, 2.8): rules are pure, the
  picture only draws them, so tests play whole rounds. Places are in seconds of a
  calm ride, not pixels. Three speeds (`SLIDE_LEVELS`, `SHARK_LEVELS`): Calm has no
  hearts and always arrives; Normal and Fast have three, and a round nobody
  steers must end early. Words stay kind, never "you lost". The finish pays 5
  coins, 2 stars and the fish of the run, the same at every speed; leaving or
  running out of hearts pays nothing.
- **A course is built from a seed** (`makeSlideTrack`, `makeSharkSea`): no danger
  in the first 12 s, a gift between two dangers, never three alike in a row, 12
  fish, the last stretch fastest. After changing any number run `npm test`:
  `tests/mini-rounds.test.js` plays 500 courses at every level and holds the time
  a danger is in sight (slide 1.2 s, shark 1 s).
- **Save fields**: `state.miniLevels` (last speed) and `state.miniRounds`
  (finished rounds of these two games; the "New" badge goes by it, because
  `miniPlays.slide` also counts the old slide).
- **Sprites are hidden by `visibility`, never `display`**, and moved by transform
  only: a rebuilt drawing costs a hitch. `.mr-again` is centred by margins,
  because a pressed `.primary` has a transform of its own.
- **Snowball Catch**: the box of `.snow-bucket` (52×38, 16px off the floor)
  catches and the pail is drawn to its edges; the seal beside it catches nothing.

Строка про `node scripts/slide-hit-check.cjs` больше не нужна: скрипт удалён.

## «Current state»: сверху

**v2.8** (`versionCode 25`, `CACHE_VERSION v35`): new Ice Slide (jumps, snow,
arrows) in place of the old one, new Shark Tag, three speeds, hearts, a different
course every time. Not published yet.
