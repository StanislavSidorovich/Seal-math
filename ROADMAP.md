# Arctic Math Rescue — quality roadmap (v3)

Written 26 Sep 2026, after an Opus 5.5 review of the whole game against Seal
Hospital (`D:\docs\2. study\Claude\0. Claude code\25. simexio\games\seal-island`,
github.com/StanislavSidorovich/SealHospital), which Sabrina already loves.
Short-term release chores (store screenshots, Play Console declarations, final
screen artwork) stay in `CLAUDE.md` → Roadmap. This file is the longer plan.

Mark items `[x]` as they land. One phase per release, not two: tester saves
live on phones, and a release that changes rules *and* adds a mechanic makes it
impossible to tell which one a bug report is about.

## Status, 30 Dec 2026

Re-reviewed after Seal Hospital's own audit: [HUB.md](HUB.md) (findings,
prototype, queue; in Russian) and
[PLAYTEST-2026-12-30.md](PLAYTEST-2026-12-30.md). The 2.6 fixes are in;
phase 0 is done, nothing in phases 1-5 is finished (partly there:
some topic-aware distractors, friends shown in the town).

**New order, approved by the owner on 30 Dec 2026:**

1. **2.6 bug release** (Sonnet): HUB.md section 2. **Done and pushed 30 Dec 2026**
   (`632dc8c`); version bumped to 2.6 (19) the same day,
   the AAB, phone check and upload are still to do.
2. **Phase 3 prototype first, in 2D**, on **Fish Bay**: carrying and borrowing
   as packing and opening crates of ten. No Three.js until the mechanic itself
   has been proven by Sabrina.
   **Built and checked 30 Dec 2026** (`35efe4b`): missions 1-2, off by default,
   `?proto=bay` turns it on.
3. Sabrina plays it: old version or new? Not before about 6 Jan 2027. Meanwhile
   the owner checks split + art + small fixes personally, then that goes to GitHub
   and Google Play with the prototype still off (decision of 30 Dec, HUB.md 10).
4. Phase 1 (save migrations, split `game.js`): **done 30 Dec.** New art, small
   fixes, recorded sounds, landscape layout, seal motion, Fish Bay scene: **done
   and live 30 Dec**, calm music, picture explanations of mistakes, laptop
   screens, the new town and new costumes too (cache v24), also at
   seal.simexio.com. **2.7 (20)**: live on
   the web (cache v26), in open testing since 30 Dec 2026. **2.7.2 (22)**: new phone
   screens and a recorded voice for the main screen (RU and EN), live on the
   web (cache v30), sent for review to open testing 31 Dec 2026; production
   after Dad's phone check. The rewards rework is next, as **2.8**.
5. **3.0** is what waits for Sabrina: hands-on Fish Bay missions 3-5 and Whale
   Coast, plus narration.
6. Idea, not approved: one entrance for this game and Seal Island (HUB.md 12).

Why: phase 1 is weeks of invisible work, and the open question is whether maths
as an action is more fun. A 2D prototype in its own file answers that cheaply.

## The diagnosis in one paragraph

The code and the art are not the main problem. **The maths sits next to the
game instead of inside it.** A mission is `16 - 12 = ?` + four buttons + a
marker sliding along a strip; nothing in the world responds to the maths.
Seal Hospital feels like a game because the child *does* things with their
hands — drags a magnifier, pulls a blanket, reels a fish. Every phase below
either removes an obstacle to fixing that (phase 1), fixes it (phases 2–3), or
makes the result look and feel as good as Seal Hospital (phases 4–5).

## Guard rails (apply to every phase)

- Positioning stays **private, offline, bilingual, no ads / IAP / analytics /
  accounts**. Nothing in this plan may cost the Play "No data collected" badge.
- Keep maths at the core of every screen, so the store listing stays accurate
  as the game changes. Play does not reject an update for changing a lot. It
  does reject a listing, content rating or Data Safety form that no longer
  matches the app. Update screenshots and declarations with each big release.
- No guilt loops: nothing decays while the child is away (the decaying hunger
  counter was rejected on 13 Aug 2026 for this reason; see memory).
- Verify on a 360×640 phone, in Russian, with the worst-case content. Sabrina
  is the play-tester: any new mechanic is a prototype until she has played it.
- Models: Opus for new mechanics, layout, art direction, copy taste and
  native plugins. Sonnet at medium for data, strings, SVG execution, and
  anything `npm test` or a live DOM measurement can verify.

---

## Phase 0 — ship what is already queued

- [x] Release to open testing: shipped as **2.5 (18)**, uploaded 26 Sep 2026.
- [x] **2.7 (20)** approved and published to open testing, 30 Dec 2026. Production track is still empty.
- [x] **2.7.2 (22)** published to open testing, 31 Dec 2026, with the Russian store name «Тюленья математика для детей».
- [x] **2.7.3 (23)** redrawn mini-games, published to open testing 31 Dec 2026.
- [x] **2.7.3 in Production**: full rollout live 1 Jan 2027, 178 countries.
- [x] **2.7.4 (24)** bottom row of sections on phones, choice of mini-game, favourites counted on the device. On the web 1 Jan 2027; reaches Google Play inside 2.8.
- [x] **2.8 (25) on the web**, 1 Jan 2027: new Ice Slide and Shark Tag, three speeds, hearts, a different course every time. The owner played it on his phone: fine, Normal a little easy for an adult.
- [ ] **2.8 in Google Play**: sent straight to Production 1 Jan 2027, in review. Then: update check on the phone, new store screenshots (`screenshots/store-2.8/`).
- [ ] Ice Slide turning left and right: an idea, no date.
- [ ] **2.9** rewards rework (moved from 2.8).
- [x] Web game moved to math.simexio.com, seal.simexio.com forwards saves, 30 Dec 2026.
- [x] New store screenshots: `scripts/store-shots.mjs`, 2026-09 pack uploaded.
- [x] Families / target audience / Data Safety: all green, 26 Sep 2026.

## Phase 1 — foundations (Opus, high effort)

Nothing visible. It makes phases 2–5 safe to build.

- [x] **Done 30 Dec 2026** (25 files, table in CLAUDE.md). **Split `game.js` (9,055 lines, 235 functions) into `js/*.js` plain
      scripts**, same rules as Seal Hospital: no bundler, no ES modules,
      ordered `<script>` tags, shared globals. Suggested cut: `state.js`
      (profiles/save), `i18n.js` (STRINGS), `problems.js` (generators +
      distractors), `mission.js`, `map.js`, `scenes.js` (ISLAND_SCENES SVGs),
      `seal.js` (rig/overlays), `town.js`, `shop.js`, `minigames.js`,
      `school.js`, `audio.js`, `main.js`. Update `sw.js` precache,
      `scripts/build-www.mjs` FILES, `CACHE_VERSION`.
- [x] **Done 30 Dec 2026** (`js/saves.js`). **Versioned save migrations**: `SAVE_VERSION` + `MIGRATIONS[]` +
      `sanitize()` with a default for every field. This is Seal Hospital's
      `data.js` pattern. It replaces one-off repairs such as `normalizeEquipped()`.
- [x] **Done 30 Dec 2026** (`tests/saves.test.js`). **Tests for saves and economy**: load every historical save shape
      (1.x, 2.0, 2.1 zones) and assert nothing is lost; simulate a campaign
      and assert currency earned vs sinks (catches the fish flood).
- [ ] Untranslated strings: the level-up toast (`game.js:4723`, "Level N!")
      and the answer buttons' `aria-label="Answer: …"` (`game.js:4081`). The full list of leftover English is longer: see HUB.md section 2.

## Phase 2 — learning feedback (Opus, medium)

The moment after a wrong answer is where learning happens, and it is the
thinnest part today: the child gets "Ответ: 4" plus one generic hint line.

- [ ] **Visual explanations per topic**, animated, 2–3 s, then "try a similar
      one": number line hops (add/sub), ten-frames (make-a-ten), base-ten blocks
      (carry/borrow), dot arrays (×), sharing into groups (÷), fraction bars
      (fractions, fracCompare), a balance scale (equations).
- [ ] **Voice**. `speak()` (`game.js:7617`) only writes text into a bubble, so
      a 6-year-old who cannot read yet gets nothing. Read the question and the
      seal's lines aloud through a native Android TTS plugin
      (`@capacitor-community/text-to-speech`; WebView `speechSynthesis` is
      unreliable), RU + EN, with a mute toggle. Already on the old roadmap as
      item 5.
      **31 Dec 2026:** starts with about 40 short recorded phrases of the main card
      (mp3 in the game, RU + EN, played once and on a 🔊 button). Voice: Google Cloud
      WaveNet or the owner; not Gemini or Edge TTS, their terms do not fit a
      children's app. Details: HUB.md section 14.
- [ ] **Re-ask what was missed**: a missed fact comes back 2 and 5 questions
      later (a small spaced-repetition queue per profile), rather than relying
      only on topic-level `weakness()`.
- [ ] Use answer time (already recorded in `topics[t].time/fast`) for fluency:
      fast and correct lets difficulty rise; slow and correct does not.
- [ ] Smarter distractors per topic: typical mistakes (off-by-ten on carry,
      digit swap 42↔24, "added instead of multiplied"), so a wrong pick tells
      the explanation which misconception to show.

## Phase 3 — maths inside the action (Opus, high: new mechanic)

Prototype on **one island** first, give it to Sabrina, and only then roll out.
Approved island: **Fish Bay**, design in HUB.md section 5 (30 Dec 2026).

- [ ] *(only after the 2D prototype succeeds)* **Port the Seal
      Hospital seal + penguin** (procedural Three.js,
      `../seal-island/js/seal.js`, toon material + back-face outline). Same owner,
      so there is no licensing question. Three.js r128 is vendored (~600 KB), fine for
      the APK and the service worker.
- [ ] **Performance gate**: measure FPS on a cheap Android phone in the
      WebView. Keep the current 2D SVG path as a fallback (`USE_3D` flag +
      auto-fallback when WebGL is missing or frames are slow).
- [ ] **Answer = action** mechanics, one per topic family, e.g.:
  - add/sub: the seal hops along an ice-floe number line to the answer floe;
  - ×: arrange fish in rows × columns on a tray (arrays);
  - ÷: share fish equally between hungry pups;
  - measurement/number line: read the thermometer (borrowed from the hospital);
  - comparison/fractions: cut the fish pie so both friends get the same;
  - catch game: reel in only the fish carrying the right answer (the
    hospital's fishing reel).
- [ ] The strip scene becomes a place where things happen: the rescued friend
      reacts to each answer, the storm visibly recedes, and so on.

## Phase 4 — rewards and economy (Opus direction, Sonnet execution)

Measured 13 Aug 2026: every correct answer pays fish + coins + stars + XP at
once (`gainRewards()`, `game.js:4706`). That is ~122 fish per island against a
2-fish feeding sink.

- [ ] "I'm full" feeding cap: the already agreed fix for the fish flood.
- [ ] **Island super-prize**: closing an island currently only unlocks the
      next one. Give a ceremony plus something unique: a friend moves into the
      town, a costume piece, a building.
- [ ] Simplify what a correct answer pays: fewer currencies per tap, with a
      clear purpose for each (fish = care for friends, stars = build the town,
      coins = shop). Pay mostly at mission end, not a shower on every tap.
- [ ] **Letters from rescued friends**: one short letter a day, adapted from
      Seal Hospital's Dad's mail (`../seal-island/js/mail.js`, `letters.js`).
      It gives the child a reason to come back without any guilt loop.
- [ ] **Friends who live somewhere**: rescued animals appear in the town and
      react when visited, like Ping moving in next door in the hospital.
- [ ] Holidays: New Year / Halloween / birthday decorations and a gift once a
      year (`../seal-island/js/holidays.js` pattern).

## Phase 5 — map, scenes, characters: visual pass (Opus direction → Sonnet SVG)

Aim for one visual language. Today there are three: a painted title screen,
flat vector game screens, and emoji avatars on the profile picker.

- [ ] **Map audit** (`renderMap()` `game.js:1742`, island path, travel seal):
      clean up busy decoration, keep paths legible at 360 px, clear locked
      and done states, and a "you are here" marker that is always visible.
- [ ] **Overlap audit** at 360×640, 390×844, 412×915, and tablet 800×1280
      portrait and landscape, RU and EN: map labels vs islands, town buildings vs
      ghost badges vs fish, friends vs seal in every `ISLAND_SCENES` entry,
      toasts vs the fixed quest bar, topbar currency pills vs buttons. The
      Aug 2026 scene-collision audit (`e8a9761`) covered only the seal landing,
      so this is the full version. Automate it: a Playwright script that
      compares the bounding boxes of named elements and reports overlaps.
- [ ] **Already found** while shooting the 2.5 store pack (26 Sep 2026):
  - map: the travel seal covers the label of the island it stands on
    ("4. Острова пингвинов") on phone and tablet;
  - town, RU at 360px: "🎣 Рыбалка (15 🐟)" wraps, and the 🐟 lands alone
    on a second line;
  - mission at 360×640: the short-screen trim leaves the scene about 2/3
    wide, pinned to the left, and "← Карта" covers the seal's head;
  - shop and closet cards still preview the **v1** seal head, while the
    seal itself is v2;
  - RU dialogue shows character names in Latin ("Professor Octo:",
    "Pebble:"). The friends keep English names on purpose, but "Professor"
    is a title and should read «Профессор Окто».
  - Fixed in 2.5 on the way: the stars pill clipped off the topbar at 360px
    (icons now), the About button wrapping to its own row on tablets, the
    closet seal centred below the fold on tablets, and "build the the town".
- [ ] **Character check**: each friend in a scene must match `ANIMAL_SVGS[id]`
      (silhouette, colours); check readability at phone scale; one consistent
      outline weight. If Phase 3 lands, redraw the friends in the Seal Hospital
      toon style so the 2D and 3D characters read as one family.
- [ ] Replace the emoji avatars with small drawings of the game's own animals.
- [ ] Scene declutter (the old roadmap item 7): fewer props, stronger silhouettes,
      less detail behind the question area.
- [ ] Topbar on phones: 3 currency pills + avatar + language + menu + sound + info
      is dense at 375 px. Move settings into the menu and show only the
      currency the current screen uses.
- [ ] "Juice" (old Sprint 2): the seal's wake trail, an arrival beat, friend
      reactions, and shorter dead-air pauses such as the 860 ms ones.

## Future options (not scheduled)

- **Co-op.** Parked on 26 Sep 2026: remote play needs a relay whatever store
  the game is in. Being on Google Play gives no networking. Google's real-time
  multiplayer service closed in 2020. Ordered by cost:
  1. *Same device*: two children on one tablet, taking turns or with a parent
     helping. No network, no Play changes.
  2. *Same room, Android↔Android*: Google Nearby Connections (Bluetooth/Wi-Fi,
     no internet or server). Needs a native Capacitor plugin.
  3. *Online*: signalling + TURN, as in Seal Hospital (PeerJS + Metered). This
     changes the content rating (players interact) and Data Safety. **Never
     voice or free text**: microphone + audio leaving the device in a kids'
     app loses "No data collected" and draws COPPA scrutiny. Do not ship
     TURN credentials in plain text: Seal Hospital's `js/net.js:18` shows them
     in a public repo, and anyone can drain the 0.5 GB quota.
- Teacher Approved submission once v3 settles (see `CLAUDE.md`).
- Final screen (blocked on artwork, see `CLAUDE.md`).

## Inspirations: what to borrow and from whom

Play each for 10 minutes on a phone before borrowing; these notes are from
general knowledge, not a fresh play-through.

| Game | Borrow | Avoid |
| --- | --- | --- |
| **DragonBox** (Numbers / Algebra) | Maths *is* the game rule: objects you manipulate *are* the numbers; symbols fade in later | — |
| **Slice Fractions** | Fractions as physical puzzles (cutting ice to drop onto a target), no text needed | — |
| **Todo Math** | Manipulatives (ten-frames, number lines) inside tasks; left-handed/dyslexia options; a calm parent view | — |
| **Khan Academy Kids** | Everything narrated; gentle characters; no fail states | Breadth race: not our niche |
| **Duolingo (ABC / Math)** | A clear path map with review nodes; short sessions; a celebratory end screen | Streak pressure, guilt notifications |
| **Prodigy** | Motivation from a world and pets | Maths as a toll gate before the "real" game; upsell pressure |
| **Toca Boca** | A toy-like world with no instructions and no failure; tactile animations | — |
| **Seal Hospital** (ours) | Toon 3D seal/penguin, hands-on mini-games, letters, pet growth, holidays | Online voice (see Co-op) |
