# Sausage the Seal — Arctic Math Rescue

Educational math game for children aged 6–11. Plain HTML/CSS/JS, no framework,
no build step. Ships two ways: as a PWA on GitHub Pages, and as an Android app
via Capacitor.

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | Every screen's markup. All views/modals live here and are shown/hidden. |
| `js/*.js` | The game, as plain scripts sharing globals. `index.html` lists them in load order; see "Script files" below. |
| `styles.css` | Main stylesheet. |
| `css/town.css` | The town, loaded after both stylesheets. |
| `css/minigames.css` | The mini-games' look and motion, loaded last. |
| `styles-mobile.css` | Loaded *after* styles.css — phone overrides win on source order. |
| `css/laptop.css` | Loaded after both — one-screen layouts from 1024px wide, landscape. |
| `sw.js` | Service worker. Network-first online; the offline copy is one complete version, written only when a new worker installs. |
| `tests/` | Node test suite, no DOM. `npm test`. |
| `scripts/build-www.mjs` | Assembles `www/` for Capacitor and the web. |
| `og-image.png` | The link preview (`og:` tags in `index.html`); redraw with `node scripts/og-image.mjs` from `scripts/og/og.html`. |
| `seal-redirect/` | History: the page that stood at seal.simexio.com on 30 Dec 2026. Do not deploy. |
| `android/` | Capacitor Android project. |
| `AUDIT.md`, `FIXES.md` | Pre-publish audit and the fixes that answered it. |
| `ROADMAP.md` | The v3 quality plan, in phases. |

There is no bundler and no transpile step. What you edit is what ships.

### Script files

A `<script>` list, not modules: every file sees every other file's globals once
the page has loaded. **At load time a file may use only what is listed above
it** (functions are not hoisted across files), and `main.js` runs `init()`, so
it stays last. Before v17 of the cache all of this was one `game.js`.

| File in `js/` | What is in it |
| --- | --- |
| `move.js` | Receives the saves sent from the old address; first, before anything reads them |
| `core.js` | `GAME_VERSION`, `$`, `escapeHtml`, `toast`, `shuffle` |
| `strings.js` | `STRINGS.en` / `STRINGS.ru` |
| `i18n.js` | `t()`, applying a language, Russian case forms and counted nouns |
| `data.js` | Islands, missions, friends, buildings, shop, decorations, achievements, daily specials |
| `dialogue.js` | What the characters say; island briefings, smart hints |
| `problems.js` | Topic choice, generators, wrong answers |
| `saves.js` | Players in storage, `SAVE_VERSION`, `MIGRATIONS`, `state`, autosave, export / import |
| `sound-engine.js` | `window.SealAudio`: effects (WAV from `audio/sfx/`, the rest synthesised) and the looped music: crossfade, duck under effects |
| `audio.js` | `playSound()`: one sound per event, the player's mute and volume, the button click; `syncMusic()`: which tune a screen plays, the Music switch |
| `voice-phrases.js` | `VOICE_PHRASES`, what the voice says (also read by `scripts/voice.mjs`); `VOICE_READY`, which files exist |
| `voice.js` | The mission read aloud on the main screen, the 🔊 button |
| `friends.js` | `ANIMAL_SVGS` |
| `seal.js` | Seal poses and reactions, the live seal (blink, turning head), costume rig, equipment zones |
| `scenes.js` | `ISLAND_SCENES`, the eight mission scenes |
| `map.js` | World map, island icons, quest panel |
| `mission-scene.js` | Placing the scene, the seal's trip to the friend, trail, storm, fish |
| `explain.js` | The picture after a mistake: problem → model → steps, the return queue, the screen (`css/explain.css`) |
| `mission.js` | A mission from start to win |
| `rewards.js` | Win window, achievements, daily challenge, streak |
| `town.js`, `album.js`, `shop.js`, `school.js` | One screen each; `shop.js` also has the closet, `town.js` the decorations |
| `minigames-art.js` | The mini-games' drawings, moving backgrounds and small Sausage (`miniSealHtml`, `miniSealReact`) |
| `minigames.js` | The mini-games and Lucky Catch: the rules |
| `mini-loop.js` | The loop of the running mini-games: time, finger, keys, pause |
| `mini-round.js` | What Ice Slide and Shark Tag share: choice of speed, hearts, road, bubble, seeded chance (`roundDice`), "Once more!", sounds |
| `ice-slide.js`, `shark-tag.js` | One game each: numbers, course from a seed, rules without a page, then the picture |
| `onboarding.js` | Welcome slides and the first tour |
| `parent.js` | Parent gate, dashboard, reset buttons |
| `profiles.js` | Player screens, welcome back |
| `ui.js` | Tabs, button wiring, Back button, About |
| `main.js` | Title screen, launch, `init()` |
| `fishbay.js` | The Fish Bay prototype, loaded after the game |

A new file (script or sound) goes into **three** lists: `index.html` (scripts
only), `ASSETS_TO_CACHE` in `sw.js`, `FILES` in `scripts/build-www.mjs`. `tests/files.test.js` fails if they
differ, if a file is missing, or if the order breaks loading.

Music (`audio/music/`) is the exception: `sw.js` lists it in `MUSIC_TO_CACHE`,
not `ASSETS_TO_CACHE`, so a slow download never fails the install. Each MP3 is
the loop with half a second of itself repeated at both ends (that is why it
repeats without a gap); its loop length is written in `TUNES` in `js/audio.js`.

The voice (`audio/voice/<lang>/<id>.mp3`) is made by `scripts/voice.mjs` with
Google Cloud Text-to-Speech, **WaveNet voices only**: the rules of Gemini TTS and
Chirp 3 HD forbid children's apps, and the script refuses them. The script writes
the list of files into `VOICE_READY` (`js/voice-phrases.js`) and
`VOICE_TO_CACHE` (`sw.js`); never by hand. A phrase without a file has no button.
The key stays in `games/_work/google-tts-key.txt`, outside git. Change a text on
the main screen and you must change it in `js/voice-phrases.js` and run the script
again; `tests/voice.test.js` compares them. New recordings need a new
`CACHE_VERSION`. The two-language mode reads English, then Russian.

## Running it

```bash
python3 -m http.server 8777     # then open http://localhost:8777/index.html
npm test                         # ~84k assertions, must be 0 failed
```

State lives in `localStorage` under `sausage-profiles-v1` /
`sausage-active-profile` / `sausage-app-lang`. To test a specific situation,
seed a profile there and reload rather than playing through.

## Release checklist

The web game has two addresses: GitHub Pages (updated by a push to `main`) and
https://math.simexio.com (Cloudflare Worker `math-game`, `wrangler.jsonc`,
updated only by `npm run deploy:web`). Publish to both together. Progress is
kept per address.

Since 31 Dec 2026 the former address https://seal.simexio.com belongs to the
other game, Seal World (`../seal-island`, Worker `seal-island`). When a device
still has `sausage-…` keys there, that game asks which one to play and sends them
to `math.simexio.com` in the URL fragment, where `js/move.js` merges them without
losing a player. Never deploy `seal-redirect/` again: it would take the address
away from Seal World (its npm script is gone for that reason).

The web build and the Android build are **not** the same thing. Pushing to
`main` updates GitHub Pages only; Play testers stay on the old APK until a new
AAB is uploaded.

1. `npm test` — must pass.
2. Bump all the versions together (they are checked against each other by eye,
   nothing enforces it):
   - `GAME_VERSION` in `js/core.js`
   - `#aboutVersion` in `index.html` (shown in About — the only way a tester can
     tell which build they are on)
   - `versionCode` + `versionName` in `android/app/build.gradle`
   - `version` in `manifest.json`
   - `CACHE_VERSION` in `sw.js` — **required whenever any cached asset changes**.
     The offline copy is written only when a new worker installs, so without a
     bump online players get the new files and the offline copy stays old.
3. `npm run release:android` — tests, rebuilds `www/`, then `cap sync android`
   in one step. Use this rather than the three commands separately: `www/` is
   gitignored, so a `cap sync` that skips the rebuild silently ships the
   *previous* bundle, and the resulting APK looks exactly like "the fix did
   not work". (`npm run build:www` + `npx cap sync android` still work if you
   need them apart.)
4. Android Studio → Build → Generate Signed Bundle / APK → **Android App Bundle**.
5. Upload the AAB to Play Console.

Play rejects an AAB whose `versionCode` already exists, so step 2 is not
optional even for a rebuild of otherwise identical code.

### Android toolchain — do not let the IDE upgrade it

The project is pinned to **AGP 8.13.0** (`android/build.gradle`) and **Gradle
8.14.3** (`gradle/wrapper/gradle-wrapper.properties`). Android Studio offers an
"AGP Upgrade Assistant" on open; accepting it once silently rewrote three files
to AGP 9.3.1 / Gradle 9.5.0 and added a block of compatibility flags to
`gradle.properties`. Nothing about that combination has been tested against
Capacitor 8.4.2, and it is not worth finding out mid-release.

Dismiss the prompt with **"Don't ask for this project"**. If it has already run,
the fix is to revert only those files — the change is local, never push it:

```bash
git checkout -- android/build.gradle android/gradle.properties \
  android/gradle/wrapper/gradle-wrapper.properties
```

Related: `getDefaultProguardFile('proguard-android.txt')` throws under AGP 8.13
("no longer supported"), which is why `android/app/build.gradle` references
`proguard-android-optimize.txt`. `minifyEnabled` is false either way.

### Windows / PowerShell

`npm` and `npx` resolve to `.ps1` shims that the default execution policy
blocks (`PSSecurityException`). Either call `npm.cmd` / `npx.cmd`, or set the
policy once:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

## Conventions that are load-bearing

- **Town layout** (`TOWN_SPOTS` in `js/town.js`, rules in `css/town.css`): every
  thing has a place of its own, `[centre, ground line, width]` by id, in the
  units of a stage: wide 800×485 and phone 400×580 (under 600px wide). They
  reach the page as percentages of the stage, so place and size change
  together; never px or `vw`, or the rows collide. Centring is `margin-left`,
  not `transform`, which belongs to the animations. The stage stands on the
  bottom of the scene box and the drawing (`townBack`) goes on past it, so a
  wider or taller box shows more sky and sea. Order is sky, snow, sea: fish
  and the three swimming friends (`TOWN_SWIMMERS`) only in the sea. After
  moving anything run `node scripts/fit-check.mjs --only=town,townempty,townfull,towncard`:
  it reports overlaps. From 960×540 sideways the town takes exactly one screen.
- **Island scene SVGs** live inline in `js/scenes.js`, keyed by world id in
  `ISLAND_SCENES`. Canvas is `0 0 800 500`, `preserveAspectRatio="xMidYMid slice"`.
  Put the animated class on an **inner** `<g>` with no `transform` attribute: a
  CSS `transform` animation overwrites the SVG `transform` presentation
  attribute on the same element.
- **Friends in scenes** must match their `ANIMAL_SVGS[id]` silhouette and
  colours — that is the picture the child already met on the rescue card, and
  deviating from it makes them unrecognisable at phone scale.
- **The art lives twice**: sources in `art/v3/` (not shipped), inline copies in
  `js/friends.js`, `js/map.js` (islands, sea), `js/town.js` (from "Town art" on) and `js/scenes.js` (scenes add a
  `<style>` with their motion). Change both.
- **Friend and island drawings go on the page through `freshIds()`**: their
  gradient ids start with `v3`, the same drawing is there many times, and a
  gradient inside a hidden copy stops painting the visible ones. Fish Bay's
  `ANIMAL_SVGS[0]` is the only raw use.
- **A mission is one whole trip of the seal** (`js/mission-scene.js`): left edge
  at the first question, beside the friend at the last answer, equal steps
  between; the storm mission follows `stormIntensity`. The end is measured from
  `#islandFriendSpot` (a bare group: no transform, no animation of its own) and
  from how the art lies on the screen, never a fixed percent. `SCENE_TRIPS`
  holds each scene's ground line and where its ground ends, in the art's
  800×500 units: redraw a shore and you must change it there. His size is
  `SEAL_UNITS` of the same units, never px, so he is always bigger than Nori.
  `tests/seal-trip.test.js` runs it over box shapes.
- **Each motion of the mission seal has its own element**: `.mission-seal-rig`
  travels (place, lean and the flip to the right in one transform),
  `#missionSeal` plays reactions, `.seal-live` breathes, `.seal-head` turns. Two
  motions on one element make a jump. Reactions there start and end at rest.
- **The three big seals are cut in two at the neck** (`bringToLife` in
  `js/seal.js`, `seal-cut-*` in `index.html`). The head turns about the centre
  of the circle the cut follows; move one and you must move the other. A part
  that must turn with the head is anchored to `head` / `eyes` or says
  `rides:"head"`. Halves are separate `<svg>` elements on purpose: a moving
  group inside one svg is redrawn every frame. `#…Overlays` is hidden on a live
  seal and kept full, because Fish Bay copies `#missionSealOverlays`.
- **Nori wears a coral hat everywhere** so the baby seal is not taken for a
  second Sausage. Nori is a girl («она»): a line that depends on the friend goes
  through `ruGender()` in `js/i18n.js`.
- **The map is laid out from the real island positions** (`islandArtBox`): the
  route, the seal beside the selected island. No fixed percentages.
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
  in `js/move.js`. Nothing is sent anywhere: the store says "no data collected".
- **Mini-game drawings** live in `art/v3/minigames/`; edit there, then
  `node scripts/minigames-art.mjs`. A background is separate layers
  (`MINI_BACKDROPS`) moved by transform and opacity only.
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
- **Match Pairs**: eight friends (`PAIR_ANIMALS`), two cards each, one back for
  all. The puffin and the whale are left out: on a small card they look like the
  penguin and the narwhal. Each animal has its own card colour (`data-animal` in
  `css/minigames.css`). There is no timer. No sums here: the owner wants
  mini-games to be a rest from problems (31 Dec 2026).
- **i18n**: `t(key)` + `STRINGS.en` / `STRINGS.ru`; static markup uses
  `data-i18n`. Every new user-facing string needs both languages.
- **Back navigation**: one shared `handleBackRequest()` drives both the
  Capacitor hardware button and the browser's `popstate`. Add new modals to its
  `modalCloses` list, not to a separate handler.
- **The two quest buttons are a fixed bar on phones.** `.quest-actions` wraps
  Start Mission + Bonus Game and is `position: fixed; bottom: 0` under 768px.
  It deliberately lives inside `.quest-panel`, so it inherits both ways the
  adventure screen disappears — the view losing `.active`, and `.hero` being
  hidden during a mission or mini-game — and needs no JS to show or hide.
  Its clearance (`padding-bottom`) belongs on `.hero` for the same reason;
  putting it on `#adventure` also padded the mission screen, which is a
  different child of the same view.
- **Nothing the child must tap may sit below the fold.** The mission screen is
  the tight one: topbar + scene + strip + question + four answers on a 360px
  phone. Answers are a 2x2 grid on phones (a single column ran 270px and hid
  the bottom two), and `@media (max-width:768px) and (max-height:720px)` in
  `styles-mobile.css` trims the scene and the island eyebrow so a 360x640
  phone still shows every answer. Check the **worst case** — the longest word
  problem, in Russian — not a `3 + 4 = ?`, and measure at 640/720/800 tall.
- **Wide and low screens have their own layout**, all of it at the end of
  `styles-mobile.css` inside `(orientation: landscape)`, so upright phones and
  tablets are not touched. A mission is two columns (scene left, question
  right) exactly as tall as the screen; the scene picture stands on the bottom of
  its box, at most 1.35 of the box wide, and each scene has a strip of sky above
  its canvas for a tall box. From 769px wide the map stands beside the quest
  panel and `.quest-scroll` scrolls so the two buttons stay in view. Header and
  tabs leave during a mission or mini-game up to 820px tall. After changing any
  layout run `node scripts/fit-check.mjs`: twelve sizes, every screen a child
  taps, fails when a control is off screen or covered. index.html has fallback
  `<style>` rules after both stylesheets, so overriding `.profile-*` needs a
  more specific selector.
- **From 1024px wide, landscape, every main screen is one screen tall**
  (`css/laptop.css`, windows from 540px high): Adventure, My Seal, Album, Daily,
  Parents. Rows share the height with `minmax(0, 1fr)` and type is sized by
  `vh`, so a longer text takes room from the pictures. Town, Rewards and all
  smaller or upright screens are not touched there. What a laptop shows and a
  phone does not (`.tile-pick`, `.closet-detail`, `.daily-pips`, `.streak-path`,
  `.dash-empty`) is in the DOM everywhere and hidden at the top of that file.
  `fit-check` fails if one of these screens scrolls or a text leaves its card.
- **My Seal on a laptop is a grid of tiles and one panel**: a tap picks
  (`_closetPick`), the panel says what the thing is and holds its only action.
  Buying stays in Rewards. Wearing goes through `toggleEquip()` on every screen.
- **The seven-day path promises what is really paid** (`streakWeek()` in
  `js/rewards.js`): the bonus counts the streak *before* today, a badge is shown
  only while it is not yet won, each day's treasure comes from its date. Change
  the payout in `completeMission()` or `updateStreak()` and change it there too;
  `tests/daily-path.test.js` compares the two.
- **Equipment slots are body zones, not item types.** `state.equipped` is keyed
  by `EQUIP_ZONES` (`head` / `face` / `neck` / `back` / `pet`), so a hat,
  goggles, a scarf, a cape and a pet are all worn at once and only genuine
  overlaps swap. A new shop item needs an `ITEM_ZONES` entry listing **every**
  zone its art covers — the Guardian Cape is `["head","back"]`, the astronaut
  helmet `["head","face"]` because its visor rules out goggles. Get that array
  wrong and two pieces of art draw on top of each other. Read/write it through
  `isEquipped()` / `equipWithZoneCheck()` / `unequipItem()`, never by poking
  `state.equipped[item.type]` — that shape is gone, and a step in
  `MIGRATIONS` rewrites pre-v2.1 saves onto the zones.
- **The seal's clothes are drawn on the v2 seal**, sources in
  `art/v3/clothes/*.svg` (260×220, the seal's own canvas, contour `#17324f`).
  Edit the source, then `node scripts/clothes-art.mjs`: it rewrites the symbols
  between the `clothes:start` / `clothes:end` marks of `index.html`, and
  `tests/seal-rig.test.js` fails while the two differ. Gradient ids start with
  `v3c-`. Every row of `OVERLAY_PARTS` says `authored:"v2"`; the size correction
  `k` is gone. The v1 seal (flag `USE_SEAL_V2`) gets the same art retargeted.
- **Pieces of different zones share the seal by strips**, because they are worn
  together: a hat's brim ends above the goggles, the goggles above the nose, neck
  pieces lie over the cape's strap and beside its clasp, a cape hangs on the back
  and leaves the chest and the front flipper free, a pet stands under the tail.
  A cape's strap runs just outside the head's cut circle (r 43 about 79.6, 62.3).
  Move one piece and look at full outfits, with the head turned too.
- **Hats are taller than the canvas** (up to 20 units above it): symbols, and
  every `<svg>` or scrolling box that shows the dressed seal, must leave room or
  have `overflow: visible`.
- **The picture in a shop or closet card is the worn drawing itself**, cut out by
  `ICON_BOX` in `js/shop.js`. A new item needs a row there. `--strap: hidden`
  takes the neck strap off a cape's card.
- **Anchors are per-version.**
  `SEAL_RIG.v2.body` (109.5, 130.8) r 51.4 is the chest/flank, measured as the
  largest circle fitting inside the silhouette — rasterise the seal at 4x, run
  a distance transform, take the maximum. **v1 has no `body` on purpose**: the
  same measurement on v1 returns a circle sitting on its face, because a
  sausage has no torso. A part whose anchor the live seal lacks is dropped by
  `overlayFitsSeal` rather than drawn in the wrong place — the item stays owned
  and equipped, it just isn't visible on a seal that cannot wear it.
- **Costume pieces are sold separately, not bundled into sets.** A pirate shirt
  under a crown is the whole point of the v2.1 zones, and a set claiming
  head+face+body would take that back. The cost is a longer shop grid; group it
  only if the real grid on a phone actually breaks, not before.
- **The `body` zone exists in the rig but is not sold.** The Striped Shirt was
  built, tested and then pulled before release: on the v2 seal the art reads as
  a panel painted onto the flank, not as a garment — no collar, no shoulder
  line, no edge where cloth meets fur. Everything under it survives and stays
  under test (`SEAL_RIG.v2.body`, the `costume-telnyashka` part,
  `ITEM_ZONES.telnyashka`, the `zone_body` strings); what came out is the
  `shop` row and `"body"` from `EQUIP_ZONES`. **Both go back together** — the
  closet draws one chip per zone, so a zone with nothing to put in it shows a
  permanent empty "Тело: свободно" slot the child can never fill. Whoever
  redraws the shirt should draw it in `art/v3/clothes/` like the rest and give
  it the outline a garment needs before re-listing it.
- **After a mistake a picture explains** (`js/explain.js`). First miss: a still
  picture that must not hold the answer. Second: the same picture in 2–4 steps,
  «Понятно» on the last one, which no timer closes. It covers the *scene* and
  takes the place of the used answers, never something to tap. A plan is plain
  data (`{ hint, steps }`, items in 320×160 units; the same `id` in two steps
  makes the item travel), and in the last step the `v` of the `ans:true` items
  add up to the answer: `tests/explain.test.js` holds every topic to that.
- **A new form of problem needs a model.** `modelOf()` reads the text, or
  `about` (template number and numbers) for word, two-step, logic and fraction
  comparing, and works the answer out again. Reorder a template and you must
  reorder `STORIES` / `STORIES2`. No model or another answer means no picture:
  the old text reveal and the smart hint card come instead.
- **`state.comeBack`** (at most 3): a problem missed twice returns two or three
  questions later and once in the next mission, in place of a question, never on
  top. Tables return as they were, the rest with other numbers of the same kind.
- **Every delayed step inside a mission goes through `missionStep(fn, ms)`**,
  never a bare `setTimeout`. Leaving calls `cancelMissionStep()` (via
  `leaveMissionScreen()`), and the step waits while the "leave?" dialog or
  another tab is open. With bare timers a mission the child had walked out of
  was still won a second later.
- **Nothing pops up over the answers.** During a mission achievements and
  level-ups go through `announce()`, which holds them for the win window;
  short feedback goes through `showMissionNote()`, one line inside the scene.
  `toast()` is for outside a mission. The smart hint card opens over the scene.
- **One reward window, and it shows only what was credited.** Payouts add to
  `trip.earned`; `completeMission()` calls `showReward()` once, with the friend,
  building, news and next island all in it. A new payout must be added to
  `earned` too — `tests/release26.test.js` compares shown with credited.
- **Every saved state goes through `loadProfileState()`**, on load, player
  switch and import alike: `migrateState` → `setUnknownAside` → `cleanState`.
  Raise `SAVE_VERSION` and add a step to `MIGRATIONS` only when the meaning of
  something already saved changes; a step must be safe to run twice. Items,
  friends or islands this code does not know wait in `state.setAside` and come
  back in a version that does, so never reorder or remove rows of the lists in
  `js/data.js`. `cleanState()` is the final type check: it drops fields of the wrong type and keeps
  the rest. A new state field needs a default of the right type in
  `defaultState()`, or the check cannot protect it.
- **The hero is «Сосиска» in Russian, never «Колбаска»**, and is a boy seal:
  «Сосиска поймал», «у Сосиски». Case forms live in `NAME_RU`; counted nouns
  go through `ruN()`.

## Current state

**v2.8** (`versionCode 25`, `CACHE_VERSION v35`): new Ice Slide (jumps, snow,
arrows) in place of the old one, new Shark Tag, three speeds, hearts, a different
course every time. Live on the web 1 Jan 2027, next for Google Play with 2.7.4
inside. Texts and steps: `fixes/release-2.8/` (gitignored).

**v2.7.4** (`versionCode 24`, `CACHE_VERSION v34`): the bottom row of sections on
phones, the child picks the mini-game, favourite games counted on the device.
Live on the web 1 Jan 2027; reaches Google Play inside 2.8.

**v2.7.3** (`versionCode 23`, `CACHE_VERSION v33`): the mini-games redrawn
(Sausage in each, moving backgrounds, fair hits, animals in Match Pairs, three
rounds in Find the Penguin). **In Production since 1 Jan 2027**, 178 countries. Texts and
steps: `fixes/release-2.7.3/` (gitignored).

**v2.7.2** (`versionCode 22`, `CACHE_VERSION v30`) — live on the web, AAB sent
to Google for review 31 Dec 2026 (open testing), with the Russian store name
«Тюленья математика для детей». New since 2.7: phone screens without scrolling
and a recorded voice on the main screen. 2.7.1 was never uploaded. Production
is empty and waits for the owner's check on a phone. Release notes and steps:
`fixes/release-2.7.2/` (gitignored). The upload key alias is `key0`.

**v2.7** (`versionCode 20`, `CACHE_VERSION v26`, `manifest.json` 2.7) —
in **open testing since 30 Dec 2026**, with the new listing. It shipped instead of 2.6,
which was never uploaded. Since 2.5: the 13 playtest fixes,
new art for friends, islands, map and town, the 12 seal items redrawn, a
picture that explains a mistake, recorded sounds and calm music with a switch,
landscape and laptop layouts without scrolling. The rewards rework is not in
it. The Fish Bay prototype ships switched off and is not mentioned in the
store. Store texts and the AAB walkthrough: `fixes/release-2.7/` in the main
checkout (gitignored). Current plan and queue: [HUB.md](HUB.md).

Before it:

**v2.5** (`versionCode 18`, `CACHE_VERSION v15`, `manifest.json` 2.5). In
**open testing** on Google Play. **2.5 (18)** AAB + the 2026-09 screenshot
pack uploaded 26 Sep 2026 (App content: nothing needs attention; Data safety
"no data collected", Families committed, ages 6–8 + 9–12, IARC 3+). Before
that, 2.3 (16) published 30 Aug 2026 (Submission 14). The listing is a normal public store
page — a stranger following the link gets a plain Install button, no "join
the beta" step — but it is not in Play search, so the link is the only way in.
The web build on GitHub Pages is updated by pushing to `main`; testers only
see a change once a new AAB is uploaded.

Fixes stacked since 2.0; **2.1–2.3 are live; 2.4 was never uploaded and ships
as 2.5** (same content plus the body-zone groundwork, bumped 26 Sep 2026):

- **v2.1 — multi-clothing.** The owner's daughter asked why the seal could
  only wear one thing. It could in fact wear three (one per type slot), but
  the slots cut across the art — Snow Goggles and the Star Scarf knocked each
  other off despite sitting on different parts of the seal. Slots are now body
  zones; see the equipment convention above.
- **v2.2 — answers above the fold.** On her phone only two of the four answer
  buttons were visible; the child had no way to know the other two existed.
  Answers are 2x2 on phones now, the eyebrow no longer repeats the mission
  name the strip already shows, and short screens trim the scene.
- **v2.3 — Start Mission above the fold.** Same class of bug on the adventure
  screen: the quest panel ran ~740px, so the button landed at the fold and
  the bonus-game button below it. Both are a fixed bottom bar on phones now.
- **v2.4 → shipped as 2.5 — hats read again on the v2 seal.** No new art: an optical `k` on the
  head-anchored overlays, described with the equipment convention below. The
  Striped Shirt built alongside it is **not** in this release — the owner saw
  it on the seal and it did not read as clothing; it is unlisted, not deleted
  (see the `body`-zone convention above). The missing `zone_body` label it
  exposed is fixed either way.

Store artwork is ready and committed: the launcher icon is the game's own
seal on a night-aurora backdrop (all `mipmap-*` densities), and
`store-assets/` holds `app-icon-512.png` plus the EN and RU feature graphics.

Shipped before that: v2.0 branding unification on "Arctic Math Rescue",
the `manifest.json` version/orientation fix, and the town ghost-badge overflow
fix in Russian. Earlier: Android build fix (AGP proguard), `www` build step,
dedication in Credits, back button off-native + device language + support
email, town ground/spacing + %-based widths, island friends redrawn, service-
worker cache busting, and the original batch of nine gameplay/UI fixes.

### Verifying which build is actually on the phone

An owner report of "looks the same" is usually a stale build, not a failed
fix: `www/` is gitignored, so `npx cap sync android` without a preceding
`npm run build:www` ships the previous bundle. Two checks, in order:

1. **About (ℹ️) shows the version.** It must match `GAME_VERSION`. If it is
   behind, nothing about the layout is worth debugging yet.
2. Watch for a **known visual marker** of the release. For 2.7 the town is
   the new one (a night sky over mountains, snow, then sea with three friends
   swimming) and the seal's clothes are redrawn (the goggles sit on the face,
   the cape hangs on the back). For 2.6 a finished island offers the next one
   in the win window. For 2.2+ the mission eyebrow reads just the island
   ("СНЕЖНЫЙ ПЛЯЖ"); through 2.1 it repeated the mission ("СНЕЖНЫЙ ПЛЯЖ -
   РАЗВЕДАТЬ БЕРЕГ").

The fix is `git pull` → `npm run release` → `npx cap sync android` → rebuild.

## Roadmap

The long-term quality plan (v3: split `game.js` — done, learning feedback + voice,
maths inside the action with the Seal Hospital toon seal, rewards/economy,
map/scene/character visual pass, co-op as a parked future option) lives in
**[ROADMAP.md](ROADMAP.md)**. Check its current phase before starting larger
work and tick items there. Below are only the near-term release chores.

### Blocked on the owner

- **Final screen** after completing the game. Waiting on artwork:
  `finalvert.jpeg` ~700×1550 and `finalhor.jpeg` ~1300×820, matching the title
  screen (`sealvert.jpeg` is 688×1529, `sealhor.jpeg` 1312×816). Keep the
  vertical middle clear — a heading sits at the top and a button at the bottom,
  and only those edges get a scrim. Owner chose a hand-drawn PNG over a
  composed-from-vector-art version.

### Before the production release

- **Store screenshots — `node scripts/store-shots.mjs`.** One command
  writes all 48 (EN+RU x phone 1080×1920 / tablet7 1920×1200 / tablet10
  2560×1600 x 8 screens) from a seeded late-game save, no server needed, to
  `screenshots/store-<yyyy-mm>/` or to the folder given as an argument. The
  2.7 pack is `screenshots/store-2027-01/` in the main checkout. It uses the
  headless shell Playwright already has; `CHROME_PATH` overrides it.
  Everything below is the history of *why* the script works the way it does.
  The old `screenshots/` pack was 720×1600 = 2.22:1
  against Google Play's 2:1 limit and predates the current UI. A Play-legal
  pack was regenerated into `screenshots/store-2026-08/` (EN+RU x phone /
  tablet7 / tablet10 x 8 shots) — **gitignored**, so it lives only on the
  owner's machine and is reproducible from the Playwright script. It shows
  2.0, and **the screenshots on the live listing are older still** — their
  mission shot repeats the mission name in the eyebrow, the pre-2.2 marker —
  so this is now the first thing anyone following a link to the store sees.
  Capture at **1080×1920**.

  Two traps, both hit while shooting the 2.3 pack:

  - **Headless Chrome's `--window-size` is not the viewport on Windows.**
    Windows display scaling makes `--window-size=360,640` produce a 486 CSS px
    viewport while the PNG is still 1080 wide, so the image shows only ~74% of
    the layout and every screen looks cut off on the right. Drive the viewport
    through Playwright's `setViewportSize` instead, which is exact.
  - **Playwright here has `deviceScaleFactor` 1**, so a 360-wide viewport gives
    a 360-wide PNG. To get 1080 without losing the phone layout, load the app
    in an iframe fixed at `360×640` and put **`zoom: 3`** on the iframe (not
    `transform: scale`, which clips the rasterised iframe to a third of its
    box, and not `zoom` on the app's own root, which does not move the media
    query). The inner viewport stays 360 CSS px, the mobile CSS matches, and
    text renders as vectors at 3x.

  To seed a state, inject a small `shot.js` **before** the game scripts in a throwaway
  copy of the tree: it writes `sausage-profiles-v1` + `sausage-active-profile`
  synchronously (so `init()` finds a profile), then on `load` hides
  `#titleScreen`, calls `initProfiles()` + `bootIntoProfileOrGame()`, and jumps
  with `switchView(id)` / `openSchool()` / `startMission(false)`. Beats clicking:
  the title screen and profile cards both animate, so Playwright's stability
  check never lets a real `.click()` land. Watch three details — `state.buildings`
  holds building **ids** (`[0,1,2,3,4]`), not names, or the town renders empty;
  set `solved`/`correct`/`wrong` to the sums of the seeded `topics` or the
  parent dashboard shows 0% next to 94% bars; and hide `#welcomeBackOverlay`,
  which opens whenever `solved > 0`.
- Confirm **Families policy / target audience / Data Safety** are filled in
  Play Console. Easy case: no ads, no IAP, no analytics, no accounts, nothing
  leaves the device.
- **Astronaut helmet vs. goggles**: the helmet claims `head` + `face`, so Snow
  Goggles can't go under the visor. That is the art being honest, but if the
  daughter asks for it, the fix is to redraw the visor around the goggles
  rather than to loosen the zones.

### After production, once the build has settled

- **Teacher Approved** (Play Console → Policy and Programmes → *Expert
  Approved*). Opt-in is open to anything meeting Families policy, but selection
  is not guaranteed and teachers rate the **live build** on design, appeal,
  enrichment and age fit. Do not submit while the app is still changing weekly.
  Age bands are 5-and-under / 6–8 / 9–12; this game spans the last two.
- Open testing is now live — real users outside the tester circle, and a
  natural pause for the build to stabilise before production.

### Cleanup, no hurry

- The four `*-scene.svg` files in the repo root are unused leftovers; the scenes
  moved inline into `js/scenes.js`. `scripts/build-www.mjs` already excludes them.

## Context worth keeping

- Positioning: the honest niche is a **private, offline, bilingual RU/EN** math
  game — no ads, no purchases, no analytics, no account. Khan Academy Kids and
  Prodigy beat it on content volume and curriculum alignment; competing on
  breadth is not the play.
- The owner reviews on a real Android phone and reports visually. Several bugs
  this session were invisible at desktop width and only showed at 360–412px, so
  check phone widths before calling something done.
