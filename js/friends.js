// Drawings of the friends (ANIMAL_SVGS), used by the rescue card, the
// album, the town and the mission.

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
