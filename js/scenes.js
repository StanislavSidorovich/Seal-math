// The eight island mission scenes, drawn as SVG (ISLAND_SCENES).
// Code that moves things in them is in mission-scene.js.

// Every scene but Fish Bay comes from art/v3/scenes/, plus a <style> block with
// its motion. Animated classes sit on inner <g>s with no transform attribute.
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
       declension already wired up in js/i18n.js). Used Nori here so
       this scene stays consistent with the mission dialogue and the
       rescue-card popup the player already sees for this island.

       v3: Nori now stays PUT at #islandFriendSpot — her stranded
       position near the lighthouse — for the whole mission. Sausage
       (a separate element, #missionSealRig in index.html) is what
       swims toward her as questions are answered; see syncMissionSeal()
       in js/mission-scene.js. Matches the rescue dialogue ("...that sled will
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

    /* Nori — idle bob on the water */
    .fb-nori     { transform-origin: 231px 330px; animation: fb-bob 3s ease-in-out infinite; }
    @keyframes fb-bob  { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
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
         id is the hook for js/mission-scene.js: it's a plain (non-animated) <g> so
         JS can safely set its transform directly (translateX) to show
         her progress, without fighting the CSS bob animation,
         which live on the nested .fb-nori group below.
         Shifted down 20px from the original sketch so her whole swim
         path stays clear of the dock-post bottoms (y226–290) no matter
         what x she's at. Default position here = "arrived" (next to
         the boat); js/mission-scene.js resets her to the "stranded" end at mission
         start and walks her across as questions are answered. ── -->
    <g id="islandFriendSpot" transform="translate(-141,0)">
    <g class="fb-nori">
      <g transform="translate(176,263) scale(.92)">
<defs>
<radialGradient id="v3fbnori-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#e6f4fb"/>
<stop offset="1" stop-color="#a9d0e6"/>
</radialGradient>
<radialGradient id="v3fbnori-b" cx=".38" cy=".25" r=".85">
<stop stop-color="#f4fbff"/>
<stop offset="0.6" stop-color="#cce8f4"/>
<stop offset="1" stop-color="#93c0da"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M60 46C84 46 97 62 97 78C97 92 82 98 60 98C38 98 23 92 23 78C23 62 36 46 60 46Z" fill="url(#v3fbnori-a)"/>
<path d="M36 68C46 80 74 80 84 68L80 60H40Z" fill="#8fbdd8" opacity=".55" stroke="none"/>
<path d="M31 74C19 75 9 85 11 96C20 101 35 98 41 87C42 79 38 74 31 74Z" fill="url(#v3fbnori-b)"/>
<path d="M19 90L17 97M27 90L26 98" fill="none" stroke-width="2"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M31 74C19 75 9 85 11 96C20 101 35 98 41 87C42 79 38 74 31 74Z" fill="url(#v3fbnori-b)"/>
<path d="M19 90L17 97M27 90L26 98" fill="none" stroke-width="2"/>
</g>
<ellipse cx="60" cy="45" rx="30" ry="26" fill="url(#v3fbnori-a)"/>
<ellipse cx="41" cy="56" rx="5" ry="3.2" fill="#f7a9b4" opacity=".75" stroke="none"/>
<path d="M45 34Q48 31 51 33" fill="none" stroke="#6f9cb8" stroke-width="2.4"/>
<path d="M45 58L35 57M46 61L37 64" fill="none" stroke-width="1.3"/>
<g transform="matrix(-1 0 0 1 120 0)">
<ellipse cx="41" cy="56" rx="5" ry="3.2" fill="#f7a9b4" opacity=".75" stroke="none"/>
<path d="M45 34Q48 31 51 33" fill="none" stroke="#6f9cb8" stroke-width="2.4"/>
<path d="M45 58L35 57M46 61L37 64" fill="none" stroke-width="1.3"/>
</g>
<g stroke="none">
<ellipse cx="48" cy="45" rx="5.6" ry="6.4" fill="#14233a"/>
<circle cx="49.8" cy="42.6" r="2.1" fill="#fff"/>
<circle cx="46" cy="47.5" r="1" fill="#fff"/>
</g>
<g stroke="none">
<ellipse cx="72" cy="45" rx="5.6" ry="6.4" fill="#14233a"/>
<circle cx="73.8" cy="42.6" r="2.1" fill="#fff"/>
<circle cx="70" cy="47.5" r="1" fill="#fff"/>
</g>
<ellipse cx="60" cy="53" rx="6" ry="4.2" fill="#ee94a3" stroke-width="2"/>
<path d="M60 57V59M52 60Q56 65 60 60Q64 65 68 60" fill="none" stroke-width="2.2"/>
</g>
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
const SNOW_BEACH_SCENE_SVG      = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Snow Beach: Pip the penguin on a drifting ice floe just off the shore">
<style>
  .scn-pip { transform-box: fill-box; transform-origin: 50% 100%; animation: scn-waddle 2.6s ease-in-out infinite; }
  @keyframes scn-waddle { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
  .scn-waves { animation: scn-slide 5s ease-in-out infinite; }
  @keyframes scn-slide { 0%,100% { transform: translateX(0); } 50% { transform: translateX(10px); } }
</style>
<defs>
<radialGradient id="v3s0-fa" cx=".38" cy=".25" r=".85">
<stop stop-color="#5b76a4"/>
<stop offset="0.5" stop-color="#34496f"/>
<stop offset="1" stop-color="#1b2742"/>
</radialGradient>
<radialGradient id="v3s0-fb" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#f3f8fc"/>
<stop offset="1" stop-color="#bcd3e4"/>
</radialGradient>
<radialGradient id="v3s0-fc" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffe39a"/>
<stop offset="0.6" stop-color="#f6c65c"/>
<stop offset="1" stop-color="#dd9a34"/>
</radialGradient>
<linearGradient id="v3s0-sky" x2="0" y2="1">
<stop offset="0" stop-color="#1c679f"/>
<stop offset="0.45" stop-color="#55aecb"/>
<stop offset="0.8" stop-color="#ffd7a1"/>
<stop offset="1" stop-color="#fff0c9"/>
</linearGradient>
<linearGradient id="v3s0-sea" x2="0" y2="1">
<stop offset="0" stop-color="#a5e3dc"/>
<stop offset="0.35" stop-color="#4dbccb"/>
<stop offset="1" stop-color="#157a9d"/>
</linearGradient>
<linearGradient id="v3s0-sand" x2="0" y2="1">
<stop offset="0" stop-color="#f8e3b6"/>
<stop offset="1" stop-color="#d9a765"/>
</linearGradient>
<linearGradient id="v3s0-t" x2="0" y2="1">
<stop offset="0" stop-color="#fff"/>
<stop offset="1" stop-color="#d9f1fb"/>
</linearGradient>
<linearGradient id="v3s0-s" x2="0" y2="1">
<stop offset="0" stop-color="#a5dcf0"/>
<stop offset="1" stop-color="#4f9fca"/>
</linearGradient>
<linearGradient id="v3s0-m" x2="0" y2="1">
<stop offset="0" stop-color="#f7fbff"/>
<stop offset="1" stop-color="#a9cfe4"/>
</linearGradient>
<linearGradient id="v3s0-w" x2="0" y2="1">
<stop offset="0" stop-color="#c98d57"/>
<stop offset="1" stop-color="#8a5530"/>
</linearGradient>
<radialGradient id="v3s0-glow">
<stop stop-color="#fff3bf" stop-opacity=".95"/>
<stop offset="1" stop-color="#ffdf96" stop-opacity="0"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<g stroke="none">
<path d="M0 0H800V230H0Z" fill="url(#v3s0-sky)"/>
<circle cx="462" cy="196" r="150" fill="url(#v3s0-glow)"/>
<circle cx="462" cy="192" r="34" fill="#fff1a8"/>
<path d="M0 218V168L52 132L92 160L142 122L204 172L236 158L330 218Z" fill="url(#v3s0-m)"/>
<path d="M52 132L64 172L34 218H0V168ZM142 122L150 176L118 218H176L204 172Z" fill="#8dbbd6" opacity=".55"/>
<path d="M590 218L654 172L690 190L744 142L800 178V218Z" fill="url(#v3s0-m)"/>
<path d="M744 142L738 186L762 218H800V178ZM654 172L658 218H700L690 190Z" fill="#8dbbd6" opacity=".55"/>
<path d="M0 214H800V500H0Z" fill="url(#v3s0-sea)"/>
<path d="M430 222H496L508 230H416ZM440 240H488L498 247H428ZM404 258H470L480 265H396ZM452 278H500L506 284H444Z" fill="#fff6cf" opacity=".75"/>
</g>
<g class="scn-waves" fill="none" stroke="#d9f8f5" stroke-width="4" opacity=".65">
<path d="M330 292Q352 284 374 292M690 262Q712 254 734 262M560 242Q576 236 592 242M742 398Q764 390 786 398"/>
</g>
<path d="M0 286C90 274 180 284 270 304C370 326 440 366 540 402C620 430 720 432 800 426V500H0Z" fill="#fff" stroke="none"/>
<path d="M0 298C90 286 178 296 266 316C364 338 432 376 532 413C616 443 716 444 800 438V500H0Z" fill="#c98f52" stroke="none" opacity=".75"/>
<path d="M0 306C90 294 176 304 262 324C358 346 428 384 526 421C612 453 716 454 800 448V500H0Z" fill="url(#v3s0-sand)" stroke="none"/>
<path d="M0 304C28 270 74 262 112 280C140 290 164 300 176 312C126 324 58 330 0 328Z" fill="#fff" stroke="none"/>
<path d="M0 328C58 330 126 324 176 312C130 318 58 320 0 317Z" fill="#b9d8e8" stroke="none"/>
<path d="M40 462Q72 454 104 462M396 470Q424 463 452 470M210 484Q232 478 254 484" fill="none" stroke="#c08a4d" stroke-width="4" opacity=".55"/>
<g transform="translate(640 356) scale(1.08)" stroke-width="3.7">
<ellipse cx="0" cy="22" rx="104" ry="24" fill="#0f5f86" opacity=".28" stroke="none"/>
<path d="M-104 28Q-84 46-44 50M50 50Q92 44 108 26" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>
<path d="M-88-2L-66-16L-18-22L36-21L72-13L88 3L82 18L44 30L-14 32L-62 25L-80 14Z" fill="url(#v3s0-s)"/>
<path d="M-88-2L-62 10L-14 15L44 13L88 3L72-13L36-21L-18-22L-66-16Z" fill="url(#v3s0-t)" stroke="none"/>
<path d="M-88-2L-62 10L-14 15L44 13L88 3" fill="none" stroke="#fff" stroke-width="3"/>
<path d="M-88-2L-66-16L-18-22L36-21L72-13L88 3L82 18L44 30L-14 32L-62 25L-80 14Z" fill="none"/>
</g>
<g id="islandFriendSpot">
<g transform="translate(640 354)">
<ellipse cx="4" cy="1" rx="67.19999999999999" ry="11.2" fill="#1c4a78" opacity=".3" stroke="none"/>
</g>
<g transform="translate(556 212.60000000000002) scale(1.4)" >
<g class="scn-pip">
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<use href="#v3s0-fr" stroke="#d6eefb" stroke-width="7"/>
<g id="v3s0-fr">
<path d="M44 95C35 93 31 100 35 102C41 105 51 104 54 100C54 96 50 94 44 95Z" fill="#ff9a3c"/>
<path d="M34 54C22 62 17 78 24 88C32 87 39 78 40 66Z" fill="url(#v3s0-fa)"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M44 95C35 93 31 100 35 102C41 105 51 104 54 100C54 96 50 94 44 95Z" fill="#ff9a3c"/>
<path d="M34 54C22 62 17 78 24 88C32 87 39 78 40 66Z" fill="url(#v3s0-fa)"/>
</g>
<path d="M60 36C80 36 90 52 90 69C90 88 78 99 60 99C42 99 30 88 30 69C30 52 40 36 60 36Z" fill="url(#v3s0-fa)"/>
<ellipse cx="60" cy="33" rx="25" ry="23" fill="url(#v3s0-fa)"/>
</g>
<path d="M60 52C73 52 79 62 79 74C79 87 71 95 60 95C49 95 41 87 41 74C41 62 47 52 60 52Z" fill="url(#v3s0-fb)" stroke="none"/>
<ellipse cx="60" cy="33" rx="25" ry="23" fill="url(#v3s0-fa)"/>
<path d="M60 23C66 15 80 19 79 32C78 44 70 50 60 50C50 50 42 44 41 32C40 19 54 15 60 23Z" fill="url(#v3s0-fc)" stroke="none"/>
<ellipse cx="46" cy="41" rx="4" ry="2.6" fill="#f08a4a" opacity=".6" stroke="none"/>
<g transform="matrix(-1 0 0 1 120 0)">
<ellipse cx="46" cy="41" rx="4" ry="2.6" fill="#f08a4a" opacity=".6" stroke="none"/>
</g>
<g stroke="none">
<ellipse cx="50.5" cy="32" rx="5.2" ry="5.9" fill="#14233a"/>
<circle cx="52.2" cy="29.8" r="1.9" fill="#fff"/>
<circle cx="48.7" cy="34.3" r="0.9" fill="#fff"/>
</g>
<g stroke="none">
<ellipse cx="69.5" cy="32" rx="5.2" ry="5.9" fill="#14233a"/>
<circle cx="71.2" cy="29.8" r="1.9" fill="#fff"/>
<circle cx="67.7" cy="34.3" r="0.9" fill="#fff"/>
</g>
<path d="M53 39Q60 34 67 39Q64 47 60 47Q56 47 53 39Z" fill="#ff8a2a" stroke-width="2"/>
</g>
</g>
</g>
</g>
<g class="scn-driftwood">
<ellipse cx="674" cy="482" rx="104" ry="9" fill="#7d4f24" opacity=".35" stroke="none"/>
<path d="M586 462C584 448 594 444 606 446L742 452C756 454 760 464 758 472C756 482 746 484 734 484L604 480C592 479 587 472 586 462Z" fill="url(#v3s0-w)"/>
<path d="M640 448L628 426L642 422L656 449Z" fill="#a86d3d"/>
<ellipse cx="604" cy="463" rx="12" ry="16" fill="#edc794"/>
<path d="M604 457Q610 463 604 469" fill="none" stroke="#a86d3d" stroke-width="3"/>
<path d="M640 464H684M676 474H724" fill="none" stroke="#74451f" stroke-width="3.500"/>
</g>
<g>
<ellipse cx="540" cy="484" rx="30" ry="5" fill="#7d4f24" opacity=".35" stroke="none"/>
<path d="M526 482L520 474C506 460 516 440 540 438C564 440 574 460 560 474L554 482Z" fill="#fff3e4"/>
<path d="M540 480V446M533 480L525 453M547 480L555 453" fill="none" stroke="#f08a4a" stroke-width="4"/>
</g>
</g>
</svg>`;
const WHALE_COAST_SCENE_SVG     = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Whale Coast: Bluebell the whale shut in by sea ice, her family calling from the open sea">
<style>
  .scn-bluebell { animation: scn-bob 3.6s ease-in-out infinite; }
  @keyframes scn-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
  .scn-waves { animation: scn-slide 5s ease-in-out infinite; }
  @keyframes scn-slide { 0%,100% { transform: translateX(0); } 50% { transform: translateX(10px); } }
  .scn-family { transform-box: fill-box; transform-origin: 50% 100%; animation: scn-tail 4s ease-in-out infinite; }
  @keyframes scn-tail { 0%,100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
  .scn-song { animation: scn-song 2.4s ease-in-out infinite; }
  @keyframes scn-song { 0%,100% { opacity: .25; } 50% { opacity: .9; } }
</style>
<defs>
<radialGradient id="v3s2-fa" cx=".38" cy=".25" r=".85">
<stop stop-color="#8fd3f2"/>
<stop offset="0.6" stop-color="#4a9ecf"/>
<stop offset="1" stop-color="#2468a0"/>
</radialGradient>
<linearGradient id="v3s2-fb" x2="0" y2="1">
<stop stop-color="#eefaff"/>
<stop offset="1" stop-color="#a9dcf2"/>
</linearGradient>
<linearGradient id="v3s2-sky" x2="0" y2="1">
<stop offset="0" stop-color="#1668b8"/>
<stop offset="0.6" stop-color="#6cbcee"/>
<stop offset="1" stop-color="#dff4ff"/>
</linearGradient>
<linearGradient id="v3s2-sea" x2="0" y2="1">
<stop offset="0" stop-color="#5fb4e6"/>
<stop offset="0.4" stop-color="#2b82c9"/>
<stop offset="1" stop-color="#154a8c"/>
</linearGradient>
<linearGradient id="v3s2-r" x2="0" y2="1">
<stop offset="0" stop-color="#9fb0c4"/>
<stop offset="1" stop-color="#5c7088"/>
</linearGradient>
<linearGradient id="v3s2-i" x2="0" y2="1">
<stop offset="0" stop-color="#fff"/>
<stop offset="1" stop-color="#a9d8f2"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<g stroke="none">
<path d="M0 0H800V220H0Z" fill="url(#v3s2-sky)"/>
<path d="M330 142C340 124 366 124 374 136C392 126 414 136 412 150H322C318 146 322 142 330 142Z" fill="#fff" opacity=".75"/>
<path d="M0 214V176L60 160L120 172L190 190L250 214Z" fill="#8fb6d8"/>
<path d="M0 176L60 160L120 172L190 190L130 186L70 176L0 192Z" fill="#fff"/>
<path d="M0 212H800V500H0Z" fill="url(#v3s2-sea)"/>
</g>
<path d="M612 226C616 176 628 140 664 128C704 114 760 116 830 124V232H752C752 196 736 178 706 180C682 182 672 200 670 230Z" fill="url(#v3s2-r)"/>
<path d="M628 146C640 128 690 114 830 122V146C770 138 700 134 628 146Z" fill="#fff"/>
<path d="M778 160L772 222M646 168L636 220" fill="none" stroke="#4b5f78" stroke-width="3"/>
<path d="M600 230Q640 222 682 232M740 234Q776 226 810 234" fill="none" stroke="#fff" stroke-width="5"/>
<g class="scn-family">
<path d="M452 246C448 232 436 224 422 222C426 236 436 244 447 247L445 262H465L462 247C473 244 483 236 487 222C473 224 458 232 452 246Z" fill="#3b6288"/>
<path d="M432 263Q455 253 480 263" fill="none" stroke="#fff" stroke-width="4"/>
</g>
<g>
<path d="M440 326L452 296L486 286L520 298L532 326ZM520 322L540 282L584 270L616 292L624 322ZM700 322L712 286L752 272L796 284L812 326Z" fill="url(#v3s2-i)"/>
<path d="M612 322L630 292L668 284L704 296L716 322Z" fill="url(#v3s2-i)"/>
<path d="M486 286L494 312M584 270L578 306M668 284L664 308M752 272L760 308" fill="none" stroke="#7fb9dc" stroke-width="3"/>
</g>
<path d="M430 326C520 312 700 312 810 326V336C700 330 520 330 430 336Z" fill="#fff" opacity=".6" stroke="none"/>
<g class="scn-song" fill="none" stroke="#d4f0ff" stroke-width="4" opacity=".7">
<path d="M500 214Q512 228 506 244M518 204Q534 226 524 250"/>
</g>
<g id="islandFriendSpot">
<g transform="translate(531 255.1) scale(1.85)">
<g class="scn-bluebell">
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M44 34C44 27 41 23 35 22M44 34C44 27 47 23 53 22" fill="none" stroke-width="7.500"/>
<path d="M44 34C44 27 41 23 35 22M44 34C44 27 47 23 53 22" fill="none" stroke="#8fe0f5" stroke-width="3.500"/>
<path d="M7 66C7 47 25 37 48 37C70 37 82 50 95 55C96 47 100 39 111 36C117 45 114 54 107 59C114 62 118 69 116 77C107 79 100 76 96 72C88 88 70 97 46 97C22 97 7 84 7 66Z" fill="url(#v3s2-fa)"/>
<path d="M9 72C22 81 48 84 76 86C67 92 57 95 46 95.500C25 95.500 11 85 9 72Z" fill="url(#v3s2-fb)" stroke="none"/>
<path d="M20 86Q36 91 58 91M15 80Q34 86 66 87" fill="none" stroke="#7fb9d8" stroke-width="1.800"/>
<path d="M9 72Q18 78 32 73" fill="none" stroke-width="2.500"/>
<path d="M50 74C48 85 55 96 68 97C73 90 70 79 62 73Z" fill="url(#v3s2-fa)"/>
<path d="M66 41C72 32 79 31 83 33C80 38 81 43 84 48Z" fill="#3a8ebf" stroke-width="3"/>
<ellipse cx="36" cy="70" rx="4.500" ry="2.800" fill="#f7a9c0" opacity=".7" stroke="none"/>
<path d="M20 49Q25 45 30 47" fill="none" stroke="#2a6d9f" stroke-width="2.600"/>
<g stroke="none">
<ellipse cx="27" cy="60" rx="6.4" ry="7.3" fill="#14233a"/>
<circle cx="29" cy="57.3" r="2.4" fill="#fff"/>
<circle cx="24.8" cy="62.9" r="1.2" fill="#fff"/>
</g>
</g>
</g>
</g>
<path d="M500 418C520 404 548 414 566 408C590 400 610 414 640 408C672 402 690 412 716 404C744 398 766 402 786 412C780 440 720 456 642 456C566 456 508 444 500 418Z" fill="#256fb4" stroke="none"/>
<path d="M506 418C520 404 548 414 566 408C590 400 610 414 640 408C672 402 690 412 716 404C744 398 762 402 780 410" fill="none" stroke="#fff" stroke-width="6"/>
</g>
<g class="scn-waves" fill="none" stroke="#bfe4fb" stroke-width="4" opacity=".6">
<path d="M560 478Q580 470 600 478M690 474Q712 466 734 474M300 262Q318 254 336 262M200 246Q214 240 228 246"/>
</g>
<path d="M-10 292L40 278L96 290L150 282L214 306L276 312L332 344L392 356L446 386L528 418L540 462L580 510H-10Z" fill="url(#v3s2-r)"/>
<path d="M-10 292L40 278L96 290L150 282L214 306L276 312L332 344L392 356L446 386L500 408C430 420 380 392 330 380C250 360 120 330 -10 346Z" fill="#fff" stroke="none"/>
<path d="M120 420L176 408L232 424M330 452L386 442L424 462M40 470L96 462" fill="none" stroke="#4b5f78" stroke-width="4" opacity=".6"/>
</g>
</svg>`;
const PENGUIN_ISLANDS_SCENE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Penguin Islands: Pebble the puffin on a broken-off floe, the penguin parade waiting on the ice shelf behind">
<style>
  .scn-pebble { transform-box: fill-box; transform-origin: 50% 100%; animation: scn-waddle 2.4s ease-in-out infinite; }
  @keyframes scn-waddle { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
  .scn-waves { animation: scn-slide 5s ease-in-out infinite; }
  @keyframes scn-slide { 0%,100% { transform: translateX(0); } 50% { transform: translateX(10px); } }
  .scn-aurora { animation: scn-shimmer 5s ease-in-out infinite; }
  @keyframes scn-shimmer { 0%,100% { opacity: 1; } 50% { opacity: .6; } }
  .scn-parade { animation: scn-march 1.6s ease-in-out infinite; }
  @keyframes scn-march { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
</style>
<defs>
<radialGradient id="v3s3-fa" cx=".38" cy=".25" r=".85">
<stop stop-color="#565d86"/>
<stop offset="0.5" stop-color="#2f3452"/>
<stop offset="1" stop-color="#181b30"/>
</radialGradient>
<radialGradient id="v3s3-fb" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#f3f5f8"/>
<stop offset="1" stop-color="#bccbdc"/>
</radialGradient>
<radialGradient id="v3s3-fc" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffb65c"/>
<stop offset="0.6" stop-color="#ff8820"/>
<stop offset="1" stop-color="#d9600f"/>
</radialGradient>
<linearGradient id="v3s3-sky" x2="0" y2="1">
<stop offset="0" stop-color="#27418f"/>
<stop offset="0.5" stop-color="#6d7fd2"/>
<stop offset="0.85" stop-color="#e9bfe2"/>
<stop offset="1" stop-color="#ffdfe2"/>
</linearGradient>
<linearGradient id="v3s3-sea" x2="0" y2="1">
<stop offset="0" stop-color="#a9bdf2"/>
<stop offset="0.3" stop-color="#6480d6"/>
<stop offset="1" stop-color="#33489e"/>
</linearGradient>
<linearGradient id="v3s3-g" x2="0" y2="1">
<stop offset="0" stop-color="#eaf0ff"/>
<stop offset="1" stop-color="#a9bdeb"/>
</linearGradient>
<linearGradient id="v3s3-t" x2="0" y2="1">
<stop offset="0" stop-color="#fff"/>
<stop offset="1" stop-color="#dfe7fd"/>
</linearGradient>
<linearGradient id="v3s3-s" x2="0" y2="1">
<stop offset="0" stop-color="#b6c5f8"/>
<stop offset="1" stop-color="#6a80da"/>
</linearGradient>
<linearGradient id="v3s3-m" x2="0" y2="1">
<stop offset="0" stop-color="#eef0ff"/>
<stop offset="1" stop-color="#a3aee4"/>
</linearGradient>
<linearGradient id="v3s3-a">
<stop stop-color="#5ff0c4" stop-opacity="0"/>
<stop offset=".4" stop-color="#5ff0c4"/>
<stop offset=".75" stop-color="#b58cf5"/>
<stop offset="1" stop-color="#b58cf5" stop-opacity="0"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<g stroke="none">
<path d="M0 0H800V220H0Z" fill="url(#v3s3-sky)"/>
<g class="scn-aurora">
<path d="M180 128C300 84 380 158 500 118C610 82 690 106 800 84V108C700 132 610 116 508 154C390 194 300 128 180 156Z" fill="url(#v3s3-a)" opacity=".5"/>
</g>
<path d="M0 214V150L58 116L104 156L150 134L226 186L262 174L340 214Z" fill="url(#v3s3-m)"/>
<path d="M58 116L66 164L36 214H0V150ZM150 134L156 184L128 214H196L226 186Z" fill="#8290d2" opacity=".5"/>
<path d="M0 210H800V500H0Z" fill="url(#v3s3-sea)"/>
</g>
<g stroke="none">
<path d="M384 292C480 304 700 304 800 292V276H384Z" fill="#33489e" opacity=".3"/>
</g>
<path d="M372 256L398 240L452 230L560 224L690 226L830 218V282L700 288L590 284L470 288L392 278Z" fill="url(#v3s3-s)"/>
<path d="M372 256L398 240L452 230L560 224L690 226L830 218V254L700 262L590 258L470 264Z" fill="url(#v3s3-t)" stroke="none"/>
<path d="M372 256L470 264L590 258L700 262L830 254" fill="none" stroke="#fff" stroke-width="3"/>
<path d="M372 256L398 240L452 230L560 224L690 226L830 218V282L700 288L590 284L470 288L392 278Z" fill="none"/>
<g class="scn-parade">
<g transform="translate(478 252) scale(0.92)" stroke-width="3.3">
<ellipse cx="3" cy="1" rx="20" ry="4" fill="#5b6cb8" opacity=".5" stroke="none"/>
<path d="M-17-22V-78" fill="none" stroke-width="5"/>
<path d="M-17-78L-50-68L-17-56Z" fill="#ff6b7d"/>
<path d="M-9 0H-1M3 0H11" stroke="#ff9a3c" stroke-width="6"/>
<path d="M0-62C14-62 18-50 18-38V-20C18-6 10-1 0-1C-10-1-18-6-18-20V-38C-18-50-14-62 0-62Z" fill="#33466c"/>
<path d="M-4-46C-13-48-14-34-13-20C-12-8-8-5-2-5C5-5 9-10 9-21C9-32 6-45-4-46Z" fill="#fff" stroke="none"/>
<circle cx="-7" cy="-40" r="3" fill="#17324f" stroke="none"/>
<path d="M-14-36L-25-32L-14-29Z" fill="#ffa52e" stroke-width="2.500"/>
</g>
<g transform="translate(548 247) scale(0.92)" stroke-width="3.3">
<ellipse cx="3" cy="1" rx="20" ry="4" fill="#5b6cb8" opacity=".5" stroke="none"/>
<path d="M-9 0H-1M3 0H11" stroke="#ff9a3c" stroke-width="6"/>
<path d="M0-62C14-62 18-50 18-38V-20C18-6 10-1 0-1C-10-1-18-6-18-20V-38C-18-50-14-62 0-62Z" fill="#33466c"/>
<path d="M-4-46C-13-48-14-34-13-20C-12-8-8-5-2-5C5-5 9-10 9-21C9-32 6-45-4-46Z" fill="#fff" stroke="none"/>
<circle cx="-7" cy="-40" r="3" fill="#17324f" stroke="none"/>
<path d="M-14-36L-25-32L-14-29Z" fill="#ffa52e" stroke-width="2.500"/>
</g>
<g transform="translate(606 248) scale(0.92)" stroke-width="3.3">
<ellipse cx="3" cy="1" rx="20" ry="4" fill="#5b6cb8" opacity=".5" stroke="none"/>
<path d="M-9 0H-1M3 0H11" stroke="#ff9a3c" stroke-width="6"/>
<path d="M0-62C14-62 18-50 18-38V-20C18-6 10-1 0-1C-10-1-18-6-18-20V-38C-18-50-14-62 0-62Z" fill="#33466c"/>
<path d="M-4-46C-13-48-14-34-13-20C-12-8-8-5-2-5C5-5 9-10 9-21C9-32 6-45-4-46Z" fill="#fff" stroke="none"/>
<circle cx="-7" cy="-40" r="3" fill="#17324f" stroke="none"/>
<path d="M-14-36L-25-32L-14-29Z" fill="#ffa52e" stroke-width="2.500"/>
</g>
<g transform="translate(664 247) scale(0.92)" stroke-width="3.3">
<ellipse cx="3" cy="1" rx="20" ry="4" fill="#5b6cb8" opacity=".5" stroke="none"/>
<path d="M-9 0H-1M3 0H11" stroke="#ff9a3c" stroke-width="6"/>
<path d="M0-62C14-62 18-50 18-38V-20C18-6 10-1 0-1C-10-1-18-6-18-20V-38C-18-50-14-62 0-62Z" fill="#33466c"/>
<path d="M-4-46C-13-48-14-34-13-20C-12-8-8-5-2-5C5-5 9-10 9-21C9-32 6-45-4-46Z" fill="#fff" stroke="none"/>
<circle cx="-7" cy="-40" r="3" fill="#17324f" stroke="none"/>
<path d="M-14-36L-25-32L-14-29Z" fill="#ffa52e" stroke-width="2.500"/>
</g>
<g transform="translate(722 246) scale(0.92)" stroke-width="3.3">
<ellipse cx="3" cy="1" rx="20" ry="4" fill="#5b6cb8" opacity=".5" stroke="none"/>
<path d="M-9 0H-1M3 0H11" stroke="#ff9a3c" stroke-width="6"/>
<path d="M0-62C14-62 18-50 18-38V-20C18-6 10-1 0-1C-10-1-18-6-18-20V-38C-18-50-14-62 0-62Z" fill="#33466c"/>
<path d="M-4-46C-13-48-14-34-13-20C-12-8-8-5-2-5C5-5 9-10 9-21C9-32 6-45-4-46Z" fill="#fff" stroke="none"/>
<circle cx="-7" cy="-40" r="3" fill="#17324f" stroke="none"/>
<path d="M-14-36L-25-32L-14-29Z" fill="#ffa52e" stroke-width="2.500"/>
</g>
</g>
<g class="scn-waves" fill="none" stroke="#dfe8ff" stroke-width="4" opacity=".6">
<path d="M300 262Q318 255 336 262M430 318Q450 310 470 318M752 330Q770 323 788 330M724 470Q746 462 768 470M206 238Q220 233 234 238"/>
</g>
<path d="M-10 296C80 284 180 292 280 306L372 318L430 344L500 358L528 388L580 404L596 436L646 458L664 510H-10Z" fill="url(#v3s3-s)"/>
<path d="M-10 296C80 284 180 292 280 306L372 318L430 344L500 358L522 378L566 392L578 424L624 446L636 510H-10Z" fill="url(#v3s3-g)" stroke="none"/>
<path d="M372 318L430 344L500 358L522 378L566 392L578 424L624 446L636 510" fill="none" stroke="#fff" stroke-width="3"/>
<path d="M-14 296C80 284 180 292 280 306L372 318L430 344L500 358L528 388L580 404L596 436L646 458L664 514" fill="none"/>
<path d="M-10 330C60 306 150 306 250 322C160 326 70 340 -10 362Z" fill="#fff" opacity=".7" stroke="none"/>
<path d="M20 452Q80 440 140 450M330 474Q380 464 430 472" fill="none" stroke="#8fa5de" stroke-width="4" opacity=".6"/>
<g class="scn-prints" fill="#8da1da" opacity=".8" stroke="none">
<ellipse cx="290" cy="452" rx="11" ry="5.500"/>
<ellipse cx="330" cy="436" rx="11" ry="5.500"/>
<ellipse cx="372" cy="448" rx="11" ry="5.500"/>
<ellipse cx="412" cy="430" rx="11" ry="5.500"/>
<ellipse cx="454" cy="438" rx="11" ry="5.500"/>
<ellipse cx="492" cy="418" rx="11" ry="5.500"/>
</g>
<g transform="translate(676 386) scale(1.1)" stroke-width="3.64">
<ellipse cx="0" cy="22" rx="104" ry="24" fill="#0f5f86" opacity=".28" stroke="none"/>
<path d="M-104 28Q-84 46-44 50M50 50Q92 44 108 26" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>
<path d="M-88-2L-66-16L-18-22L36-21L72-13L88 3L82 18L44 30L-14 32L-62 25L-80 14Z" fill="url(#v3s3-s)"/>
<path d="M-88-2L-62 10L-14 15L44 13L88 3L72-13L36-21L-18-22L-66-16Z" fill="url(#v3s3-t)" stroke="none"/>
<path d="M-88-2L-62 10L-14 15L44 13L88 3" fill="none" stroke="#fff" stroke-width="3"/>
<path d="M-88-2L-66-16L-18-22L36-21L72-13L88 3L82 18L44 30L-14 32L-62 25L-80 14Z" fill="none"/>
</g>
<g id="islandFriendSpot">
<g transform="translate(676 385)">
<ellipse cx="4" cy="1" rx="57.599999999999994" ry="9.6" fill="#1c4a78" opacity=".3" stroke="none"/>
</g>
<g transform="translate(604 263.8) scale(1.2)" >
<g class="scn-pebble">
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<use href="#v3s3-fr" stroke="#d6eefb" stroke-width="7"/>
<g id="v3s3-fr">
<path d="M46 95C36 92 31 100 35 103C42 106 53 105 56 100C56 96 52 94 46 95Z" fill="url(#v3s3-fc)"/>
<path d="M33 62C19 60 11 74 17 89C27 93 37 86 40 72Z" fill="url(#v3s3-fc)"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M46 95C36 92 31 100 35 103C42 106 53 105 56 100C56 96 52 94 46 95Z" fill="url(#v3s3-fc)"/>
<path d="M33 62C19 60 11 74 17 89C27 93 37 86 40 72Z" fill="url(#v3s3-fc)"/>
</g>
<path d="M60 40C82 40 93 55 93 71C93 89 80 99 60 99C40 99 27 89 27 71C27 55 38 40 60 40Z" fill="url(#v3s3-fa)"/>
<ellipse cx="60" cy="37" rx="28" ry="25" fill="url(#v3s3-fa)"/>
</g>
<path d="M60 60C74 60 80 68 80 77C80 89 72 95 60 95C48 95 40 89 40 77C40 68 46 60 60 60Z" fill="url(#v3s3-fb)" stroke="none"/>
<ellipse cx="60" cy="37" rx="28" ry="25" fill="url(#v3s3-fa)"/>
<path d="M58 28C48 19 35 24 35 38C35 49 45 56 56 55Z" fill="url(#v3s3-fb)" stroke="none"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M58 28C48 19 35 24 35 38C35 49 45 56 56 55Z" fill="url(#v3s3-fb)" stroke="none"/>
</g>
<g stroke="none">
<ellipse cx="45.5" cy="37" rx="5.6" ry="6.4" fill="#14233a"/>
<circle cx="47.3" cy="34.6" r="2.1" fill="#fff"/>
<circle cx="43.5" cy="39.5" r="1" fill="#fff"/>
</g>
<g stroke="none">
<ellipse cx="74.5" cy="37" rx="5.6" ry="6.4" fill="#14233a"/>
<circle cx="76.3" cy="34.6" r="2.1" fill="#fff"/>
<circle cx="72.5" cy="39.5" r="1" fill="#fff"/>
</g>
<path d="M47 50C50 43 54 38 60 38C66 38 70 43 73 50C69 58 65 62 60 62C55 62 51 58 47 50Z" fill="url(#v3s3-fc)" stroke-width="2.500"/>
<path d="M55 44.500Q60 41.500 65 44.500" fill="none" stroke="#ffd98a" stroke-width="3.500"/>
<path d="M47.500 50Q60 57 72.500 50" fill="none" stroke-width="2.200"/>
</g>
</g>
</g>
</g>
</g>
</svg>`;

const POLAR_ACADEMY_SCENE_SVG   = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Polar Academy: Miska the bear stuck in a snowdrift on the path to the lit school">
<style>
  .scn-miska { animation: scn-bob 3.6s ease-in-out infinite; }
  @keyframes scn-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
  .scn-aurora { animation: scn-shimmer 5s ease-in-out infinite; }
  @keyframes scn-shimmer { 0%,100% { opacity: 1; } 50% { opacity: .6; } }
  .scn-window { animation: scn-glow 3.2s ease-in-out infinite; }
  @keyframes scn-glow { 0%,100% { opacity: 1; } 50% { opacity: .75; } }
  .scn-stars { animation: scn-twinkle 2.8s ease-in-out infinite; }
  @keyframes scn-twinkle { 0%,100% { opacity: 1; } 50% { opacity: .45; } }
</style>
<defs>
<radialGradient id="v3s5-fa" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#f7f3ea"/>
<stop offset="1" stop-color="#c3cdd6"/>
</radialGradient>
<radialGradient id="v3s5-fb" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#efeae0"/>
<stop offset="1" stop-color="#b9c4ce"/>
</radialGradient>
<linearGradient id="v3s5-sky" x2="0" y2="1">
<stop offset="0" stop-color="#0a2350"/>
<stop offset="0.6" stop-color="#17508a"/>
<stop offset="1" stop-color="#4aa3bd"/>
</linearGradient>
<linearGradient id="v3s5-g" x2="0" y2="1">
<stop offset="0" stop-color="#d6eafb"/>
<stop offset="1" stop-color="#86aedb"/>
</linearGradient>
<linearGradient id="v3s5-h" x2="0" y2="1">
<stop offset="0" stop-color="#fff"/>
<stop offset="1" stop-color="#9cc6e6"/>
</linearGradient>
<linearGradient id="v3s5-c" x2="0" y2="1">
<stop offset="0" stop-color="#4d78ab"/>
<stop offset="1" stop-color="#1b3a61"/>
</linearGradient>
<linearGradient id="v3s5-y" x2="0" y2="1">
<stop offset="0" stop-color="#ffedaa"/>
<stop offset="1" stop-color="#ffb93c"/>
</linearGradient>
<radialGradient id="v3s5-l">
<stop stop-color="#ffd873" stop-opacity="0.8"/>
<stop offset="1" stop-color="#ffd873" stop-opacity="0"/>
</radialGradient>
<linearGradient id="v3s5-a">
<stop stop-color="#5ff0a8" stop-opacity="0"/>
<stop offset=".5" stop-color="#5ff0a8"/>
<stop offset="1" stop-color="#5ff0a8" stop-opacity="0"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<g stroke="none">
<path d="M0 0H800V300H0Z" fill="url(#v3s5-sky)"/>
<g class="scn-aurora">
<path d="M250 150C360 90 430 170 560 116C650 82 720 110 800 92V124C720 142 650 116 570 154C440 208 370 130 250 186Z" fill="url(#v3s5-a)" opacity=".4"/>
</g>
<g class="scn-stars" fill="#fff">
<circle cx="300" cy="108" r="2.500"/>
<circle cx="352" cy="92" r="2"/>
<circle cx="620" cy="150" r="2.500"/>
<circle cx="730" cy="160" r="2"/>
<circle cx="270" cy="190" r="2"/>
<circle cx="560" cy="88" r="2"/>
</g>
<path d="M0 290V210L70 160L130 206L190 176L300 262L420 236L560 268L680 220L800 252V300Z" fill="#6fa3cf"/>
<path d="M70 160L84 206L50 250L0 262V210ZM190 176L198 220L180 262H300Z" fill="#4a7fb3" opacity=".6"/>
<path d="M0 282C160 256 330 262 480 270C620 276 720 262 800 270V500H0Z" fill="#b8d6f0"/>
</g>
<g transform="translate(640 290) scale(0.85)" stroke-width="4.1">
<path d="M-5 0V-14H5V0Z" fill="#6b4a35"/>
<path d="M0-96L34-12H-34Z" fill="#1f6d6a"/>
<path d="M0-96L15-58L6-62L0-54L-7-62L-15-58ZM-23-40L-14-44L-4-34L6-44L14-36L23-40L27-28H-27Z" fill="#fff" stroke="none"/>
</g>
<g transform="translate(752 296) scale(1.05)" stroke-width="3.3">
<path d="M-5 0V-14H5V0Z" fill="#6b4a35"/>
<path d="M0-96L34-12H-34Z" fill="#1f6d6a"/>
<path d="M0-96L15-58L6-62L0-54L-7-62L-15-58ZM-23-40L-14-44L-4-34L6-44L14-36L23-40L27-28H-27Z" fill="#fff" stroke="none"/>
</g>
<g transform="translate(700 302) scale(1.2)" stroke-width="2.9">
<path d="M-5 0V-14H5V0Z" fill="#6b4a35"/>
<path d="M0-96L34-12H-34Z" fill="#1f6d6a"/>
<path d="M0-96L15-58L6-62L0-54L-7-62L-15-58ZM-23-40L-14-44L-4-34L6-44L14-36L23-40L27-28H-27Z" fill="#fff" stroke="none"/>
</g>
<ellipse cx="478" cy="292" rx="180" ry="56" fill="url(#v3s5-l)" stroke="none"/>
<ellipse cx="480" cy="316" rx="124" ry="12" fill="#3a6aa3" opacity=".4" stroke="none"/>
<path d="M370 312C362 246 410 208 474 208C540 208 588 246 582 312C520 324 430 324 370 312Z" fill="url(#v3s5-h)"/>
<path d="M376 276Q396 284 416 284M392 246Q420 254 440 252M536 284Q560 282 576 274M528 250Q548 248 562 242M404 286V308M552 286V306" fill="none" stroke="#7fb0d4" stroke-width="3"/>
<g class="scn-window">
<circle cx="418" cy="268" r="13" fill="url(#v3s5-y)"/>
<circle cx="532" cy="268" r="13" fill="url(#v3s5-y)"/>
<path d="M446 319V294C446 262 504 262 504 294V319C486 322 464 322 446 319Z" fill="url(#v3s5-y)"/>
</g>
<path d="M440 196V214C452 226 496 226 508 214V196Z" fill="url(#v3s5-c)"/>
<path d="M474 164L552 190L474 216L396 190Z" fill="url(#v3s5-c)"/>
<path d="M474 189Q520 188 538 197V214" fill="none" stroke="#ffd45a" stroke-width="5"/>
<circle cx="538" cy="218" r="5" fill="#ffd45a" stroke-width="3"/>
<path d="M-10 322C120 300 260 330 400 346C540 362 680 336 810 344V510H-10Z" fill="url(#v3s5-g)" stroke="none"/>
<path d="M446 321C436 356 470 380 540 398C600 414 620 440 600 510H470C500 460 470 440 430 420C370 392 390 350 446 321Z" fill="#fff" opacity=".6" stroke="none"/>
<path d="M-10 324C120 302 260 332 400 348" fill="none" stroke="#fff" stroke-width="5"/>
<g id="islandFriendSpot">
<g transform="translate(582.8 308.6) scale(1.42)">
<g class="scn-miska">
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<circle cx="37" cy="24" r="10.5" fill="url(#v3s5-fb)"/>
<circle cx="35.5" cy="22" r="5.5" fill="#efb3a6" stroke="none"/>
<g transform="matrix(-1 0 0 1 120 0)">
<circle cx="37" cy="24" r="10.5" fill="url(#v3s5-fb)"/>
<circle cx="35.5" cy="22" r="5.5" fill="#efb3a6" stroke="none"/>
</g>
<path d="M60 46C88 46 101 62 101 79C101 94 84 100 60 100C36 100 19 94 19 79C19 62 32 46 60 46Z" fill="url(#v3s5-fa)"/>
<path d="M32 67C44 82 76 82 88 67L82 58H38Z" fill="#a9bac8" opacity=".6" stroke="none"/>
<ellipse cx="60" cy="87" rx="19" ry="11" fill="#fff" opacity=".8" stroke="none"/>
<path d="M27 73C13 73 5 86 10 97C19 103 35 101 38 89C38 79 34 73 27 73Z" fill="url(#v3s5-fb)"/>
<path d="M17 92L16 98M25 93V100" fill="none" stroke-width="2"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M27 73C13 73 5 86 10 97C19 103 35 101 38 89C38 79 34 73 27 73Z" fill="url(#v3s5-fb)"/>
<path d="M17 92L16 98M25 93V100" fill="none" stroke-width="2"/>
</g>
<path d="M60 17C80 17 92 29 92 45C92 62 79 71 60 71C41 71 28 62 28 45C28 29 40 17 60 17Z" fill="url(#v3s5-fa)"/>
<ellipse cx="60" cy="56" rx="14.5" ry="11" fill="#e7dfd1" stroke="none"/>
<ellipse cx="60" cy="54.500" rx="13" ry="8.500" fill="#fbf8f1" stroke="none"/>
<ellipse cx="39" cy="54" rx="4.6" ry="3" fill="#f7b3a8" opacity=".7" stroke="none"/>
<path d="M44 31Q48 28 51 30" fill="none" stroke="#a59c8d" stroke-width="2.4"/>
<g transform="matrix(-1 0 0 1 120 0)">
<ellipse cx="39" cy="54" rx="4.6" ry="3" fill="#f7b3a8" opacity=".7" stroke="none"/>
<path d="M44 31Q48 28 51 30" fill="none" stroke="#a59c8d" stroke-width="2.4"/>
</g>
<g stroke="none">
<ellipse cx="47" cy="42" rx="5.8" ry="6.6" fill="#14233a"/>
<circle cx="48.9" cy="39.6" r="2.1" fill="#fff"/>
<circle cx="45" cy="44.6" r="1" fill="#fff"/>
</g>
<g stroke="none">
<ellipse cx="73" cy="42" rx="5.8" ry="6.6" fill="#14233a"/>
<circle cx="74.9" cy="39.6" r="2.1" fill="#fff"/>
<circle cx="71" cy="44.6" r="1" fill="#fff"/>
</g>
<path d="M52.500 49.500Q60 45.500 67.500 49.500Q66 56 60 56Q54 56 52.500 49.500Z" fill="#2b2430" stroke="none"/>
<ellipse cx="57.500" cy="50" rx="2.200" ry="1.200" fill="#fff" opacity=".7" stroke="none"/>
<path d="M60 56V59M52 60Q56 65 60 60Q64 65 68 60" fill="none" stroke-width="2.2"/>
</g>
</g>
</g>
<path d="M548 470C546 438 572 426 596 432C612 408 640 420 652 428C672 412 704 414 712 432C738 418 780 436 784 470C740 486 590 486 548 470Z" fill="url(#v3s5-h)"/>
<path d="M572 452Q584 440 600 444M716 444Q736 438 752 450" fill="none" stroke="#8db9dc" stroke-width="4"/>
</g>
<g>
<ellipse cx="520" cy="472" rx="26" ry="5" fill="#3a6aa3" opacity=".45" stroke="none"/>
<path d="M498 460L530 452L544 462L512 471Z" fill="#ff7b6b"/>
<path d="M498 460V466L512 477L544 468V462L512 471Z" fill="#fff" stroke-width="3"/>
</g>
<path d="M50 460Q90 450 130 460M250 476Q290 466 330 476" fill="none" stroke="#6f97c9" stroke-width="4" opacity=".6"/>
</g>
</svg>`;

const OCTOPUS_CAVE_SCENE_SVG    = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Octopus Cave: Professor Octo on the cave floor, a fallen riddle stone on his tentacle">
<style>
  .scn-octo { animation: scn-bob 3.4s ease-in-out infinite; }
  @keyframes scn-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
  .scn-rays { animation: scn-shimmer 7s ease-in-out infinite; }
  @keyframes scn-shimmer { 0%,100% { opacity: 1; } 50% { opacity: .65; } }
  .scn-kelp { transform-box: fill-box; transform-origin: 50% 100%; animation: scn-sway 3.6s ease-in-out infinite; }
  @keyframes scn-sway { 0%,100% { transform: rotate(-1.5deg); } 50% { transform: rotate(1.5deg); } }
  .scn-bubbles { animation: scn-rise 4.2s ease-in-out infinite; }
  @keyframes scn-rise { 0% { transform: translateY(14px); opacity: 0; } 30%,70% { opacity: .85; } 100% { transform: translateY(-34px); opacity: 0; } }
</style>
<defs>
<radialGradient id="v3s4-fa" cx=".38" cy=".25" r=".85">
<stop stop-color="#9af0e6"/>
<stop offset="0.6" stop-color="#35c9c0"/>
<stop offset="1" stop-color="#16878c"/>
</radialGradient>
<linearGradient id="v3s4-w" x2="0" y2="1">
<stop offset="0" stop-color="#0f3a4c"/>
<stop offset="1" stop-color="#14586a"/>
</linearGradient>
<linearGradient id="v3s4-r" x2="0" y2="1">
<stop offset="0" stop-color="#3a2d63"/>
<stop offset="1" stop-color="#241c46"/>
</linearGradient>
<linearGradient id="v3s4-g" x2="0" y2="1">
<stop offset="0" stop-color="#3f7f86"/>
<stop offset="1" stop-color="#17424f"/>
</linearGradient>
<linearGradient id="v3s4-s" x2="0" y2="1">
<stop offset="0" stop-color="#b9a7dc"/>
<stop offset="1" stop-color="#7763a8"/>
</linearGradient>
<radialGradient id="v3s4-l">
<stop stop-color="#8ff5e4" stop-opacity="0.75"/>
<stop offset="1" stop-color="#8ff5e4" stop-opacity="0"/>
</radialGradient>
<linearGradient id="v3s4-o" x2="0" y2="1">
<stop offset="0" stop-color="#c4fff0"/>
<stop offset="1" stop-color="#3fb7bd"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<g stroke="none">
<path d="M0 0H800V500H0Z" fill="url(#v3s4-w)"/>
<path d="M372 118C420 78 520 78 566 126C606 168 604 246 580 300H360C330 240 332 160 372 118Z" fill="url(#v3s4-o)" opacity=".75"/>
<path d="M360 300C352 268 372 246 396 262C410 232 444 236 452 266C480 250 506 262 510 286C534 268 566 274 580 300Z" fill="#2f8f99"/>
<g class="scn-rays">
<path d="M430 100L520 96L770 440H520Z" fill="#c4fff0" opacity=".16"/>
<path d="M470 98L500 97L690 430H590Z" fill="#c4fff0" opacity=".16"/>
</g>
</g>
<path d="M-10-10H250C230 40 262 70 226 110C190 146 214 196 176 232C150 262 160 292 140 330H-10Z" fill="url(#v3s4-r)"/>
<path d="M810-10H700C716 40 690 84 716 122C746 160 728 206 752 246C770 280 756 306 770 340H810Z" fill="url(#v3s4-r)"/>
<path d="M214 34Q204 60 216 80M168 160Q160 184 146 196M748 60Q742 84 754 100" fill="none" stroke="#6b58a0" stroke-width="4"/>
<path d="M-10 330C90 300 200 304 320 312C460 320 620 300 810 326V510H-10Z" fill="url(#v3s4-g)"/>
<path d="M-10 332C90 304 200 308 320 316C460 324 620 304 810 330V350C620 326 460 344 320 334C200 326 90 326 -10 352Z" fill="#7cc4bd" opacity=".45" stroke="none"/>
<ellipse cx="630" cy="430" rx="170" ry="36" fill="url(#v3s4-l)" stroke="none"/>
<g class="scn-kelp">
<path d="M738 352C724 320 750 300 738 262C764 290 752 322 756 352ZM760 354C756 326 780 312 776 282C796 310 780 330 780 356Z" fill="#2fae8e"/>
</g>
<g id="islandFriendSpot">
<ellipse cx="616" cy="441" rx="72" ry="12" fill="#0b2b3a" opacity=".35" stroke="none"/>
<g transform="translate(522 288.5) scale(1.5)">
<g class="scn-octo">
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M34 66C22 68 12 78 14 91C16 101 28 103 31 95C32 89 26 88 26 92" fill="none" stroke-width="15"/>
<path d="M34 66C22 68 12 78 14 91C16 101 28 103 31 95C32 89 26 88 26 92" fill="none" stroke="#2aa89c" stroke-width="9"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M34 66C22 68 12 78 14 91C16 101 28 103 31 95C32 89 26 88 26 92" fill="none" stroke-width="15"/>
<path d="M34 66C22 68 12 78 14 91C16 101 28 103 31 95C32 89 26 88 26 92" fill="none" stroke="#2aa89c" stroke-width="9"/>
</g>
<path d="M42 66C43 82 34 86 34 95C35 105 50 106 54 97C56 92 57 88 60 88C63 88 64 92 66 97C70 106 85 105 86 95C86 86 77 82 78 66Z" fill="url(#v3s4-fa)"/>
<g fill="#c9fbf4" stroke="#16878c" stroke-width="1.200">
<circle cx="43" cy="96" r="2.500"/>
<circle cx="47.500" cy="89" r="2.200"/>
<circle cx="77" cy="96" r="2.500"/>
<circle cx="72.500" cy="89" r="2.200"/>
</g>
<path d="M60 10C84 10 97 27 97 46C97 58 91 66 84 73C76 80 44 80 36 73C29 66 23 58 23 46C23 27 36 10 60 10Z" fill="url(#v3s4-fa)"/>
<g fill="#1f9d9b" opacity=".55" stroke="none">
<circle cx="60" cy="19" r="3"/>
<circle cx="68" cy="23" r="2.200"/>
<circle cx="53" cy="24" r="1.800"/>
</g>
<g stroke="none">
<ellipse cx="46" cy="46" rx="7" ry="8" fill="#14233a"/>
<circle cx="48.2" cy="43.1" r="2.6" fill="#fff"/>
<circle cx="43.5" cy="49.1" r="1.3" fill="#fff"/>
</g>
<g stroke="none">
<ellipse cx="74" cy="46" rx="7" ry="8" fill="#14233a"/>
<circle cx="76.2" cy="43.1" r="2.6" fill="#fff"/>
<circle cx="71.5" cy="49.1" r="1.3" fill="#fff"/>
</g>
<ellipse cx="35" cy="61" rx="4.500" ry="2.800" fill="#f79fb2" opacity=".75" stroke="none"/>
<path d="M38 28Q45 24 51 28" fill="none" stroke="#14747a" stroke-width="2.800"/>
<g transform="matrix(-1 0 0 1 120 0)">
<ellipse cx="35" cy="61" rx="4.500" ry="2.800" fill="#f79fb2" opacity=".75" stroke="none"/>
<path d="M38 28Q45 24 51 28" fill="none" stroke="#14747a" stroke-width="2.800"/>
</g>
<path d="M51 61Q60 70 69 61" fill="none" stroke-width="2.600"/>
</g>
</g>
</g>
<g fill="none">
<g stroke="#f4fffd" stroke-width="5">
<circle cx="591" cy="357" r="17"/>
<circle cx="633" cy="357" r="17"/>
<path d="M608 357H616"/>
</g>
</g>
</g>
<g>
<ellipse cx="722" cy="464" rx="76" ry="10" fill="#0b2b3a" opacity=".5" stroke="none"/>
<path d="M656 446L672 402L700 388L784 414L790 448L770 466L676 464Z" fill="url(#v3s4-s)"/>
<path d="M672 402L700 388L784 414L776 424L684 410Z" fill="#ddd0f3" stroke="none"/>
<g fill="none" stroke="#4a3a7a" stroke-width="5">
<circle cx="694" cy="434" r="9"/>
<path d="M718 446L729 426L740 448ZM754 434H772V450H754Z"/>
</g>
</g>
<g class="scn-bubbles" fill="#d9fff8" stroke="#6fd0cc" stroke-width="2" opacity=".85">
<circle cx="528" cy="318" r="7"/>
<circle cx="516" cy="284" r="5"/>
<circle cx="530" cy="256" r="4"/>
</g>
<path d="M60 462Q90 454 120 462M300 474Q336 464 372 474M452 470Q474 464 496 470" fill="none" stroke="#0f3543" stroke-width="4" opacity=".6"/>
</g>
</svg>`;

const NORTHERN_KINGDOM_SCENE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Northern Kingdom: Nova the narwhal stopped by ice on the river to the castle, a raft of supplies behind her">
<style>
  .scn-nova { animation: scn-bob 3.8s ease-in-out infinite; }
  .scn-raft { animation: scn-bob 4.4s ease-in-out infinite; }
  @keyframes scn-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
</style>
<defs>
<radialGradient id="v3s6-fa" cx=".38" cy=".25" r=".85">
<stop stop-color="#b9acf0"/>
<stop offset="0.6" stop-color="#7868c8"/>
<stop offset="1" stop-color="#463894"/>
</radialGradient>
<linearGradient id="v3s6-fb" x2="0" y2="1">
<stop stop-color="#f6f1ff"/>
<stop offset="1" stop-color="#c6b9f0"/>
</linearGradient>
<linearGradient id="v3s6-fc" x2="0" y2="1">
<stop stop-color="#fff6da"/>
<stop offset="1" stop-color="#e6cf94"/>
</linearGradient>
<linearGradient id="v3s6-sky" x2="0" y2="1">
<stop offset="0" stop-color="#6d2a78"/>
<stop offset="0.5" stop-color="#c4588f"/>
<stop offset="0.85" stop-color="#ffb7a0"/>
<stop offset="1" stop-color="#ffe0b0"/>
</linearGradient>
<linearGradient id="v3s6-g" x2="0" y2="1">
<stop offset="0" stop-color="#ffe4ea"/>
<stop offset="1" stop-color="#dd9dc0"/>
</linearGradient>
<linearGradient id="v3s6-w" x2="0" y2="1">
<stop offset="0" stop-color="#d987c4"/>
<stop offset="0.4" stop-color="#8a4fb0"/>
<stop offset="1" stop-color="#4e2c86"/>
</linearGradient>
<linearGradient id="v3s6-h" x2="0" y2="1">
<stop offset="0" stop-color="#fff3f4"/>
<stop offset="1" stop-color="#eab4cf"/>
</linearGradient>
<linearGradient id="v3s6-a" x2="0" y2="1">
<stop offset="0" stop-color="#fff7fb"/>
<stop offset="1" stop-color="#e0b9e0"/>
</linearGradient>
<linearGradient id="v3s6-b" x2="0" y2="1">
<stop offset="0" stop-color="#a468d8"/>
<stop offset="1" stop-color="#6a3aa8"/>
</linearGradient>
<linearGradient id="v3s6-i" x2="0" y2="1">
<stop offset="0" stop-color="#fff"/>
<stop offset="1" stop-color="#dcc0ee"/>
</linearGradient>
<radialGradient id="v3s6-l">
<stop stop-color="#ffe7a8" stop-opacity="0.85"/>
<stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<g stroke="none">
<path d="M0 0H800V260H0Z" fill="url(#v3s6-sky)"/>
<circle cx="470" cy="216" r="150" fill="url(#v3s6-l)"/>
<path d="M0 250V196L70 148L132 194L188 168L300 250ZM600 250L680 176L724 200L770 168L800 188V250Z" fill="#c987b8"/>
<path d="M70 148L84 196L50 250H0V196ZM188 168L196 214L170 250H300ZM770 168L762 210L786 250H800V188Z" fill="#9a5a9c" opacity=".6"/>
<path d="M0 246H800V500H0Z" fill="url(#v3s6-w)"/>
</g>
<path d="M330 258C370 226 420 212 480 214C550 214 600 230 640 260C560 274 410 274 330 258Z" fill="url(#v3s6-h)"/>
<g stroke-width="3.500">
<path d="M420 226V160H436V170H450V160H466V170H480V160H496V170H510V160H526V226Z" fill="url(#v3s6-a)"/>
<path d="M396 228V142H426V228ZM520 228V142H550V228ZM456 164V124H490V164Z" fill="url(#v3s6-a)"/>
<path d="M390 144L411 104L432 144ZM514 144L535 104L556 144ZM450 126L473 86L496 126Z" fill="url(#v3s6-b)"/>
<path d="M458 226V204C458 188 488 188 488 204V226Z" fill="#6a3aa8"/>
<path d="M411 164V176M535 164V176M473 138V148" fill="none" stroke="#ffd45a" stroke-width="6"/>
</g>
<path d="M458 227C450 246 470 252 474 268H496C500 250 484 244 488 227Z" fill="#fff" opacity=".85" stroke="none"/>
<g class="scn-raft">
<ellipse cx="744" cy="352" rx="66" ry="12" fill="#3a2070" opacity=".4" stroke="none"/>
<path d="M686 336L704 324L780 322L804 338L790 354L704 356Z" fill="url(#v3s6-i)"/>
<path d="M686 336L712 343L804 338" fill="none" stroke="#fff" stroke-width="3"/>
<g stroke-width="3.500">
<path d="M708 337h30v-30h-30Z" fill="#d99a5b"/>
<path d="M711 334L735 310" fill="none" stroke="#8a5530" stroke-width="3"/>
<path d="M742 336h34v-34h-34Z" fill="#d99a5b"/>
<path d="M745 333L773 305" fill="none" stroke="#8a5530" stroke-width="3"/>
<path d="M724 306h26v-26h-26Z" fill="#d99a5b"/>
<path d="M727 303L747 283" fill="none" stroke="#8a5530" stroke-width="3"/>
</g>
</g>
<path d="M722 346Q734 366 728 380" fill="none" stroke="#8a5530" stroke-width="5"/>
<g id="islandFriendSpot">
<g transform="translate(536 286.4) scale(1.6)">
<g class="scn-nova">
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M17 55L6 11C6 7 10 6 13 9L38 47Z" fill="url(#v3s6-fc)"/>
<path d="M10 22L18 17M13 33L25 27M16 44L32 37" fill="none" stroke="#a98d55" stroke-width="2.400"/>
<path d="M9 70C9 53 26 43 48 43C69 43 82 54 95 58C97 51 102 45 112 44C116 52 113 59 107 63C113 67 116 73 113 80C105 82 99 78 95 74C87 89 69 98 47 98C24 98 9 87 9 70Z" fill="url(#v3s6-fa)"/>
<path d="M11 76C24 84 48 87 74 88C66 93 57 96 47 96.500C27 96.500 14 88 11 76Z" fill="url(#v3s6-fb)" stroke="none"/>
<g fill="#4f40a0" opacity=".7" stroke="none">
<circle cx="58" cy="52" r="2.600"/>
<circle cx="68" cy="55" r="2"/>
<circle cx="66" cy="63" r="2.600"/>
<circle cx="77" cy="62" r="2.200"/>
<circle cx="76" cy="71" r="1.800"/>
<circle cx="48" cy="50" r="1.800"/>
</g>
<path d="M12 76Q21 82 33 77" fill="none" stroke-width="2.500"/>
<path d="M50 77C48 87 54 97 66 98C71 92 69 82 62 76Z" fill="url(#v3s6-fa)"/>
<ellipse cx="38" cy="75" rx="4.500" ry="2.800" fill="#ffa6cf" opacity=".75" stroke="none"/>
<path d="M23 55Q28 51 33 53" fill="none" stroke="#463894" stroke-width="2.600"/>
<g stroke="none">
<ellipse cx="29.5" cy="65" rx="6" ry="6.8" fill="#14233a"/>
<circle cx="31.4" cy="62.5" r="2.2" fill="#fff"/>
<circle cx="27.4" cy="67.7" r="1.1" fill="#fff"/>
</g>
</g>
</g>
</g>
<path d="M512 432C522 420 540 428 560 422C586 414 610 428 636 420C664 414 690 424 712 416C730 412 742 420 748 430C730 456 680 466 620 466C560 466 512 456 500 432Z" fill="#6a3c9c" stroke="none"/>
<path d="M514 430C522 420 540 428 560 422C586 414 610 428 636 420C664 414 690 424 712 416C726 412 736 418 742 426" fill="none" stroke="#fff" stroke-width="6"/>
</g>
<g>
<path d="M520 480L536 458L576 452L604 466L610 484L560 494ZM632 486L650 464L690 460L716 474L712 492L660 498Z" fill="url(#v3s6-i)"/>
<path d="M736 470L750 448L784 444L810 456V482L760 486Z" fill="url(#v3s6-i)"/>
<path d="M576 452L570 480M690 460L684 488M784 444L780 474" fill="none" stroke="#b48fd0" stroke-width="3"/>
</g>
<path d="M-10 300C80 282 190 290 280 308C350 322 400 340 440 372C480 394 510 414 526 440C540 462 544 490 546 510H-10Z" fill="url(#v3s6-g)"/>
<path d="M-10 304C80 286 190 294 280 312C350 326 400 344 436 376C380 362 330 346 270 340C180 330 80 330 -10 346Z" fill="#fff" opacity=".75" stroke="none"/>
<path d="M40 462Q84 450 128 460M250 474Q300 462 350 472" fill="none" stroke="#c07aa8" stroke-width="4" opacity=".6"/>
</g>
</svg>`;

const ARCTIC_CHAMPION_SCENE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Arctic Champion: Tumble the otter on a lone ice pillar, the bridge to the winners' podium broken">
<style>
  .scn-tumble { animation: scn-bob 4.4s ease-in-out infinite; }
  @keyframes scn-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
  .scn-star { transform-box: fill-box; transform-origin: 50% 50%; animation: scn-pulse 3s ease-in-out infinite; }
  @keyframes scn-pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.08); } }
  .scn-flags { transform-box: fill-box; transform-origin: 50% 0; animation: scn-flutter 3.2s ease-in-out infinite; }
  @keyframes scn-flutter { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(1.08); } }
</style>
<defs>
<radialGradient id="v3s7-fa" cx=".38" cy=".25" r=".85">
<stop stop-color="#8f6246"/>
<stop offset="0.6" stop-color="#5c3a28"/>
<stop offset="1" stop-color="#3a2115"/>
</radialGradient>
<radialGradient id="v3s7-fb" cx=".38" cy=".25" r=".85">
<stop stop-color="#a87556"/>
<stop offset="0.6" stop-color="#7a5038"/>
<stop offset="1" stop-color="#4f3020"/>
</radialGradient>
<radialGradient id="v3s7-fc" cx=".38" cy=".25" r=".85">
<stop stop-color="#f3d8bd"/>
<stop offset="0.6" stop-color="#dcb795"/>
<stop offset="1" stop-color="#b78a68"/>
</radialGradient>
<linearGradient id="v3s7-fd" x2="0" y2="1">
<stop stop-color="#fff0b8"/>
<stop offset="1" stop-color="#eeb04c"/>
</linearGradient>
<linearGradient id="v3s7-sky" x2="0" y2="1">
<stop offset="0" stop-color="#075a55"/>
<stop offset="0.5" stop-color="#27a583"/>
<stop offset="0.85" stop-color="#d5f0a0"/>
<stop offset="1" stop-color="#fff6b8"/>
</linearGradient>
<linearGradient id="v3s7-g" x2="0" y2="1">
<stop offset="0" stop-color="#dffbea"/>
<stop offset="1" stop-color="#7fd0ae"/>
</linearGradient>
<linearGradient id="v3s7-c" x2="0" y2="1">
<stop offset="0" stop-color="#4fc7a4"/>
<stop offset="0.5" stop-color="#14796d"/>
<stop offset="1" stop-color="#07413f"/>
</linearGradient>
<linearGradient id="v3s7-i" x2="0" y2="1">
<stop offset="0" stop-color="#f2fff8"/>
<stop offset="1" stop-color="#8fdcc2"/>
</linearGradient>
<linearGradient id="v3s7-s" x2="0" y2="1">
<stop offset="0" stop-color="#a5ecd4"/>
<stop offset="1" stop-color="#2a9c86"/>
</linearGradient>
<linearGradient id="v3s7-y" x2="0" y2="1">
<stop offset="0" stop-color="#fff2a0"/>
<stop offset="1" stop-color="#f5a92e"/>
</linearGradient>
<radialGradient id="v3s7-l">
<stop stop-color="#fff3a0" stop-opacity="0.95"/>
<stop offset="1" stop-color="#fff3a0" stop-opacity="0"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<g stroke="none">
<path d="M0 0H800V270H0Z" fill="url(#v3s7-sky)"/>
<circle cx="486" cy="190" r="170" fill="url(#v3s7-l)"/>
<path d="M0 262V190L64 140L120 184L176 156L290 262Z" fill="#7fcdb0"/>
<path d="M64 140L78 190L40 262H0V190ZM176 156L186 206L160 262H290Z" fill="#3f9d86" opacity=".6"/>
<path d="M640 262L716 176L752 204L800 170V262Z" fill="#7fcdb0"/>
<path d="M716 176L722 216L700 262H800V240L752 204Z" fill="#3f9d86" opacity=".6"/>
<path d="M0 256H800V500H0Z" fill="url(#v3s7-c)"/>
</g>
<path d="M300 268C380 248 640 246 830 262V318L780 326L720 316L650 332L570 318L500 330L420 316L350 306Z" fill="url(#v3s7-s)"/>
<path d="M300 268C380 248 640 246 830 262V282C700 296 420 296 300 268Z" fill="url(#v3s7-g)" stroke="none"/>
<path d="M300 268C420 296 700 296 830 282" fill="none" stroke="#fff" stroke-width="3"/>
<path d="M372 272V172" fill="none" stroke-width="8"/>
<path d="M372 272V172" fill="none" stroke="#ffd45a" stroke-width="3"/>
<path d="M604 274V174" fill="none" stroke-width="8"/>
<path d="M604 274V174" fill="none" stroke="#ffd45a" stroke-width="3"/>
<g class="scn-flags">
<path d="M372 172Q488 212 604 174" fill="none" stroke-width="3"/>
<path d="M394 179L418 186L402 204ZM436 190L460 194L446 212ZM520 194L544 190L534 212ZM560 187L584 180L578 203Z" fill="#ff6b7d" stroke-width="3"/>
</g>
<ellipse cx="490" cy="284" rx="90" ry="7" fill="#14796d" opacity=".4" stroke="none"/>
<path d="M410 282V258H458V232H522V250H570V282C520 288 460 288 410 282Z" fill="url(#v3s7-i)"/>
<path d="M458 258V283M522 250V283" fill="none" stroke="#4fb596" stroke-width="3"/>
<g class="scn-star">
<path d="M490 166L500 188L524 191L506 207L511 231L490 219L469 231L474 207L456 191L480 188Z" fill="url(#v3s7-y)"/>
</g>
<path d="M566 414L590 398L650 388L716 392L764 406L774 422L756 450L762 510H586L592 458Z" fill="url(#v3s7-s)"/>
<path d="M566 414L590 398L650 388L716 392L764 406L774 422L720 434L640 436L592 428Z" fill="url(#v3s7-i)" stroke="none"/>
<path d="M566 414L592 428L640 436L720 434L774 422" fill="none" stroke="#fff" stroke-width="3"/>
<path d="M640 436L646 510M720 434L712 510" fill="none" stroke="#1d8571" stroke-width="3"/>
<path d="M566 414L590 398L650 388L716 392L764 406L774 422L756 450L762 510H586L592 458Z" fill="none"/>
<g id="islandFriendSpot">
<ellipse cx="672" cy="417" rx="68.16" ry="11.36" fill="#14796d" opacity=".35" stroke="none"/>
<g transform="translate(582.8 272.6) scale(1.42)">
<g class="scn-tumble">
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M42 93C31 91 24 99 29 103C37 106 51 105 54 99Z" fill="url(#v3s7-fa)"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M42 93C31 91 24 99 29 103C37 106 51 105 54 99Z" fill="url(#v3s7-fa)"/>
</g>
<path d="M60 44C83 44 95 60 95 77C95 93 81 100 60 100C39 100 25 93 25 77C25 60 37 44 60 44Z" fill="url(#v3s7-fa)"/>
<ellipse cx="60" cy="81" rx="21" ry="16" fill="#a87c5e" stroke="none"/>
<path d="M36 64C46 77 74 77 84 64L78 56H42Z" fill="#2c170e" opacity=".4" stroke="none"/>
<circle cx="34" cy="26" r="7" fill="url(#v3s7-fa)"/>
<g transform="matrix(-1 0 0 1 120 0)">
<circle cx="34" cy="26" r="7" fill="url(#v3s7-fa)"/>
</g>
<path d="M60 14C79 14 90 26 90 42C90 58 78 67 60 67C42 67 30 58 30 42C30 26 41 14 60 14Z" fill="url(#v3s7-fb)"/>
<path d="M60 33C66 25 82 27 82 42C82 56 72 63 60 63C48 63 38 56 38 42C38 27 54 25 60 33Z" fill="url(#v3s7-fc)" stroke="none"/>
<ellipse cx="44" cy="51" rx="4.200" ry="2.700" fill="#ee8f78" opacity=".6" stroke="none"/>
<path d="M42 53L28 50M42 56.500L30 59" fill="none" stroke-width="1.500"/>
<g transform="matrix(-1 0 0 1 120 0)">
<ellipse cx="44" cy="51" rx="4.200" ry="2.700" fill="#ee8f78" opacity=".6" stroke="none"/>
<path d="M42 53L28 50M42 56.500L30 59" fill="none" stroke-width="1.500"/>
</g>
<g stroke="none">
<ellipse cx="48.5" cy="41" rx="5.4" ry="6.2" fill="#14233a"/>
<circle cx="50.2" cy="38.7" r="2" fill="#fff"/>
<circle cx="46.6" cy="43.4" r="1" fill="#fff"/>
</g>
<g stroke="none">
<ellipse cx="71.5" cy="41" rx="5.4" ry="6.2" fill="#14233a"/>
<circle cx="73.2" cy="38.7" r="2" fill="#fff"/>
<circle cx="69.6" cy="43.4" r="1" fill="#fff"/>
</g>
<path d="M52.500 48.500Q60 44.500 67.500 48.500Q66 54.500 60 54.500Q54 54.500 52.500 48.500Z" fill="#3a2018" stroke="none"/>
<path d="M53 57Q57 61 60 57Q63 61 67 57" fill="none" stroke-width="2.200"/>
<path d="M54 96L52 91C42 86 43 73 60 72C77 73 78 86 68 91L66 96Z" fill="url(#v3s7-fd)" stroke-width="2.500"/>
<path d="M60 91V76M56 90L50 79M64 90L70 79" fill="none" stroke="#b9782a" stroke-width="2"/>
<path d="M27 74C33 71 45 76 50 83C51 89 46 92 41 90C33 88 26 82 27 74Z" fill="url(#v3s7-fb)"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M27 74C33 71 45 76 50 83C51 89 46 92 41 90C33 88 26 82 27 74Z" fill="url(#v3s7-fb)"/>
</g>
</g>
</g>
</g>
</g>
<path d="M-10 302C80 282 180 290 270 306L352 322L420 350L488 362L506 396L544 414L530 460L552 510H-10Z" fill="url(#v3s7-s)"/>
<path d="M-10 302C80 282 180 290 270 306L352 322L420 350L488 362L506 396L544 414C520 428 510 440 512 460L520 510H-10Z" fill="url(#v3s7-g)" stroke="none"/>
<path d="M544 414C520 428 510 440 512 460L520 510" fill="none" stroke="#fff" stroke-width="3"/>
<path d="M-10 306C80 286 180 294 270 310L352 326C260 336 120 324 -10 348Z" fill="#fff" opacity=".7" stroke="none"/>
<path d="M-10 302C80 282 180 290 270 306L352 322L420 350L488 362L506 396L544 414L530 460L552 510" fill="none"/>
<path d="M40 464Q84 452 128 462M250 476Q300 464 350 474" fill="none" stroke="#4fae90" stroke-width="4" opacity=".6"/>
<g class="scn-bridge">
<g fill="#c98d57" stroke-width="3">
<path d="M509 392L531 398L527 408L505 402ZM520 409L538 421L531 429L514 417ZM528 427L540 443L531 449L520 433Z"/>
<path d="M586 396L564 403L567 413L589 406ZM575 414L558 427L565 435L581 422ZM569 432L557 449L566 454L577 438Z"/>
</g>
<path d="M508 372V402M588 376V406" fill="none" stroke-width="11"/>
<path d="M508 372V402M588 376V406" fill="none" stroke="#c98d57" stroke-width="5"/>
<path d="M508 376Q534 386 539 444M588 380Q562 390 556 448" fill="none" stroke-width="4"/>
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
