# Что добавить в CLAUDE.md игры (сам файл не менялся: это решает хаб или папа)

В «Conventions that are load-bearing»:

- **The bottom row** (`#bottomNav`: Home, Seal, Town, Album, Rewards) is only for
  upright phones (`max-width: 560px` and portrait, end of `styles-mobile.css`);
  elsewhere the tabs stay. Daily and Parents stay behind ☰. It is `--nav-h` tall,
  `z-index 15` (under every window), hidden in a mission and a mini-game, and
  `switchView()` moves `aria-current`. The quest buttons sit on it; `.hero`, the
  other views and `.toast-stack` make room. Up to 720px tall the header is one
  line and the town is narrower, so the whole scene is above the row.
- **The child picks the mini-game** (`MINI_GAMES` in `js/minigames.js`, pictures
  `MINI_TILES` in `js/minigames-art.js`): a new game goes at the end of the list,
  so places do not move. Back: game or result → choice → map (`miniBack()`).
- **Counters on the device only**: `state.miniOpens` / `state.miniPlays` by game
  id; the Parents block «Любимые мини-игры». A new state field also needs its line
  in `js/move.js`.

В «Current state»:

**v2.7.4** (`versionCode 24`, `CACHE_VERSION v34`): нижний ряд разделов на
телефоне, выбор мини-игры, счётчик любимых игр.
