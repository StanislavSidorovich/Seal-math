// Drawings of the friends (ANIMAL_SVGS), used by the rescue card, the
// album, the town and the mission.

// Unique SVG per animal species. Sources: art/v3/friends/.
// Gradient ids inside are prefixed "v3<name>-": put a drawing on the page
// through freshIds(), so that copies never share an id.
const ANIMAL_SVGS = [
  // 0: Baby seal (Nori)
  `<defs>
<radialGradient id="v3nori-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#e6f4fb"/>
<stop offset="1" stop-color="#a9d0e6"/>
</radialGradient>
<radialGradient id="v3nori-b" cx=".38" cy=".25" r=".85">
<stop stop-color="#f4fbff"/>
<stop offset="0.6" stop-color="#cce8f4"/>
<stop offset="1" stop-color="#93c0da"/>
</radialGradient>
<radialGradient id="v3nori-h" cx=".38" cy=".25" r=".85">
<stop stop-color="#ff9a94"/>
<stop offset="0.6" stop-color="#f4646c"/>
<stop offset="1" stop-color="#c93e4e"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M60 46C84 46 97 62 97 78C97 92 82 98 60 98C38 98 23 92 23 78C23 62 36 46 60 46Z" fill="url(#v3nori-a)"/>
<path d="M36 68C46 80 74 80 84 68L80 60H40Z" fill="#8fbdd8" opacity=".55" stroke="none"/>
<path d="M31 74C19 75 9 85 11 96C20 101 35 98 41 87C42 79 38 74 31 74Z" fill="url(#v3nori-b)"/>
<path d="M19 90L17 97M27 90L26 98" fill="none" stroke-width="2"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M31 74C19 75 9 85 11 96C20 101 35 98 41 87C42 79 38 74 31 74Z" fill="url(#v3nori-b)"/>
<path d="M19 90L17 97M27 90L26 98" fill="none" stroke-width="2"/>
</g>
<ellipse cx="60" cy="45" rx="30" ry="26" fill="url(#v3nori-a)"/>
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
<path d="M33 33C32 20 45 13 60 13C75 13 88 20 87 33C78 29 42 29 33 33Z" fill="url(#v3nori-h)"/>
<path d="M47 16Q43 21 43 27M60 14V26M73 16Q77 21 77 27" fill="none" stroke="#b93a45" stroke-width="2"/>
<path d="M32 30C42 24 78 24 88 30C91 32 91 37 88 38C78 33 42 33 32 38C29 37 29 32 32 30Z" fill="#fff" stroke-width="2.600"/>
<circle cx="60" cy="12.500" r="5" fill="#fff" stroke-width="2.600"/>
</g>`,

  // 1: Penguin (Pip)
  `<defs>
<radialGradient id="v3pip-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#5b76a4"/>
<stop offset="0.5" stop-color="#34496f"/>
<stop offset="1" stop-color="#1b2742"/>
</radialGradient>
<radialGradient id="v3pip-b" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#f3f8fc"/>
<stop offset="1" stop-color="#bcd3e4"/>
</radialGradient>
<radialGradient id="v3pip-c" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffe39a"/>
<stop offset="0.6" stop-color="#f6c65c"/>
<stop offset="1" stop-color="#dd9a34"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<use href="#v3pip-r" stroke="#d6eefb" stroke-width="7"/>
<g id="v3pip-r">
<path d="M44 95C35 93 31 100 35 102C41 105 51 104 54 100C54 96 50 94 44 95Z" fill="#ff9a3c"/>
<path d="M34 54C22 62 17 78 24 88C32 87 39 78 40 66Z" fill="url(#v3pip-a)"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M44 95C35 93 31 100 35 102C41 105 51 104 54 100C54 96 50 94 44 95Z" fill="#ff9a3c"/>
<path d="M34 54C22 62 17 78 24 88C32 87 39 78 40 66Z" fill="url(#v3pip-a)"/>
</g>
<path d="M60 36C80 36 90 52 90 69C90 88 78 99 60 99C42 99 30 88 30 69C30 52 40 36 60 36Z" fill="url(#v3pip-a)"/>
<ellipse cx="60" cy="33" rx="25" ry="23" fill="url(#v3pip-a)"/>
</g>
<path d="M60 52C73 52 79 62 79 74C79 87 71 95 60 95C49 95 41 87 41 74C41 62 47 52 60 52Z" fill="url(#v3pip-b)" stroke="none"/>
<ellipse cx="60" cy="33" rx="25" ry="23" fill="url(#v3pip-a)"/>
<path d="M60 23C66 15 80 19 79 32C78 44 70 50 60 50C50 50 42 44 41 32C40 19 54 15 60 23Z" fill="url(#v3pip-c)" stroke="none"/>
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
</g>`,

  // 2: Puffin (Pebble)
  `<defs>
<radialGradient id="v3pebble-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#565d86"/>
<stop offset="0.5" stop-color="#2f3452"/>
<stop offset="1" stop-color="#181b30"/>
</radialGradient>
<radialGradient id="v3pebble-b" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#f3f5f8"/>
<stop offset="1" stop-color="#bccbdc"/>
</radialGradient>
<radialGradient id="v3pebble-c" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffb65c"/>
<stop offset="0.6" stop-color="#ff8820"/>
<stop offset="1" stop-color="#d9600f"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<use href="#v3pebble-r" stroke="#d6eefb" stroke-width="7"/>
<g id="v3pebble-r">
<path d="M46 95C36 92 31 100 35 103C42 106 53 105 56 100C56 96 52 94 46 95Z" fill="url(#v3pebble-c)"/>
<path d="M33 62C19 60 11 74 17 89C27 93 37 86 40 72Z" fill="url(#v3pebble-c)"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M46 95C36 92 31 100 35 103C42 106 53 105 56 100C56 96 52 94 46 95Z" fill="url(#v3pebble-c)"/>
<path d="M33 62C19 60 11 74 17 89C27 93 37 86 40 72Z" fill="url(#v3pebble-c)"/>
</g>
<path d="M60 40C82 40 93 55 93 71C93 89 80 99 60 99C40 99 27 89 27 71C27 55 38 40 60 40Z" fill="url(#v3pebble-a)"/>
<ellipse cx="60" cy="37" rx="28" ry="25" fill="url(#v3pebble-a)"/>
</g>
<path d="M60 60C74 60 80 68 80 77C80 89 72 95 60 95C48 95 40 89 40 77C40 68 46 60 60 60Z" fill="url(#v3pebble-b)" stroke="none"/>
<ellipse cx="60" cy="37" rx="28" ry="25" fill="url(#v3pebble-a)"/>
<path d="M58 28C48 19 35 24 35 38C35 49 45 56 56 55Z" fill="url(#v3pebble-b)" stroke="none"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M58 28C48 19 35 24 35 38C35 49 45 56 56 55Z" fill="url(#v3pebble-b)" stroke="none"/>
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
<path d="M47 50C50 43 54 38 60 38C66 38 70 43 73 50C69 58 65 62 60 62C55 62 51 58 47 50Z" fill="url(#v3pebble-c)" stroke-width="2.500"/>
<path d="M55 44.500Q60 41.500 65 44.500" fill="none" stroke="#ffd98a" stroke-width="3.500"/>
<path d="M47.500 50Q60 57 72.500 50" fill="none" stroke-width="2.200"/>
</g>`,

  // 3: Polar bear (Miska)
  `<defs>
<radialGradient id="v3miska-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#f7f3ea"/>
<stop offset="1" stop-color="#c3cdd6"/>
</radialGradient>
<radialGradient id="v3miska-b" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#efeae0"/>
<stop offset="1" stop-color="#b9c4ce"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<circle cx="37" cy="24" r="10.5" fill="url(#v3miska-b)"/>
<circle cx="35.5" cy="22" r="5.5" fill="#efb3a6" stroke="none"/>
<g transform="matrix(-1 0 0 1 120 0)">
<circle cx="37" cy="24" r="10.5" fill="url(#v3miska-b)"/>
<circle cx="35.5" cy="22" r="5.5" fill="#efb3a6" stroke="none"/>
</g>
<path d="M60 46C88 46 101 62 101 79C101 94 84 100 60 100C36 100 19 94 19 79C19 62 32 46 60 46Z" fill="url(#v3miska-a)"/>
<path d="M32 67C44 82 76 82 88 67L82 58H38Z" fill="#a9bac8" opacity=".6" stroke="none"/>
<ellipse cx="60" cy="87" rx="19" ry="11" fill="#fff" opacity=".8" stroke="none"/>
<path d="M27 73C13 73 5 86 10 97C19 103 35 101 38 89C38 79 34 73 27 73Z" fill="url(#v3miska-b)"/>
<path d="M17 92L16 98M25 93V100" fill="none" stroke-width="2"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M27 73C13 73 5 86 10 97C19 103 35 101 38 89C38 79 34 73 27 73Z" fill="url(#v3miska-b)"/>
<path d="M17 92L16 98M25 93V100" fill="none" stroke-width="2"/>
</g>
<path d="M60 17C80 17 92 29 92 45C92 62 79 71 60 71C41 71 28 62 28 45C28 29 40 17 60 17Z" fill="url(#v3miska-a)"/>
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
</g>`,

  // 4: Walrus (Wally)
  `<defs>
<radialGradient id="v3wally-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#c69c86"/>
<stop offset="0.6" stop-color="#a07868"/>
<stop offset="1" stop-color="#6b473a"/>
</radialGradient>
<radialGradient id="v3wally-b" cx=".38" cy=".25" r=".85">
<stop stop-color="#b98f7c"/>
<stop offset="0.6" stop-color="#8a6050"/>
<stop offset="1" stop-color="#5c3b30"/>
</radialGradient>
<radialGradient id="v3wally-c" cx=".38" cy=".25" r=".85">
<stop stop-color="#f0d3bf"/>
<stop offset="0.6" stop-color="#d0a690"/>
<stop offset="1" stop-color="#a27a68"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M60 44C90 44 104 62 104 79C104 94 86 100 60 100C34 100 16 94 16 79C16 62 30 44 60 44Z" fill="url(#v3wally-a)"/>
<path d="M30 68C42 84 78 84 90 68L82 58H38Z" fill="#4b2c24" opacity=".35" stroke="none"/>
<path d="M44 92Q60 97 76 92" fill="none" stroke="#6b473a" stroke-width="2.200"/>
<path d="M25 75C11 75 3 88 9 98C18 103 34 101 37 90C37 80 32 75 25 75Z" fill="url(#v3wally-b)"/>
<path d="M17 93L16 99M25 94V100" fill="none" stroke-width="2"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M25 75C11 75 3 88 9 98C18 103 34 101 37 90C37 80 32 75 25 75Z" fill="url(#v3wally-b)"/>
<path d="M17 93L16 99M25 94V100" fill="none" stroke-width="2"/>
</g>
<path d="M60 16C80 16 93 29 93 46C93 62 80 71 60 71C40 71 27 62 27 46C27 29 40 16 60 16Z" fill="url(#v3wally-a)"/>
<path d="M52 24Q60 21 68 24M54 29Q60 27 66 29" fill="none" stroke="#7d5546" stroke-width="2"/>
<path d="M46 60C44 71 44 80 48 88C53 82 55 72 55 62Z" fill="#fffaf0" stroke-width="2.500"/>
<path d="M40 33Q45 29 49 32" fill="none" stroke="#5c3b30" stroke-width="3"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M46 60C44 71 44 80 48 88C53 82 55 72 55 62Z" fill="#fffaf0" stroke-width="2.500"/>
<path d="M40 33Q45 29 49 32" fill="none" stroke="#5c3b30" stroke-width="3"/>
</g>
<g stroke="none">
<ellipse cx="45" cy="42" rx="5.8" ry="6.6" fill="#14233a"/>
<circle cx="46.9" cy="39.6" r="2.1" fill="#fff"/>
<circle cx="43" cy="44.6" r="1" fill="#fff"/>
</g>
<g stroke="none">
<ellipse cx="75" cy="42" rx="5.8" ry="6.6" fill="#14233a"/>
<circle cx="76.9" cy="39.6" r="2.1" fill="#fff"/>
<circle cx="73" cy="44.6" r="1" fill="#fff"/>
</g>
<path d="M60 52C53 47 40 50 39 58C38 67 50 70 60 63Z" fill="url(#v3wally-c)" stroke-width="2.500"/>
<g fill="#5c3b30" stroke="none">
<circle cx="46" cy="57" r="1.300"/>
<circle cx="51" cy="56" r="1.300"/>
<circle cx="48" cy="61.500" r="1.300"/>
</g>
<path d="M38 57L30 55M38 61L31 63" fill="none" stroke-width="1.500"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M60 52C53 47 40 50 39 58C38 67 50 70 60 63Z" fill="url(#v3wally-c)" stroke-width="2.500"/>
<g fill="#5c3b30" stroke="none">
<circle cx="46" cy="57" r="1.300"/>
<circle cx="51" cy="56" r="1.300"/>
<circle cx="48" cy="61.500" r="1.300"/>
</g>
<path d="M38 57L30 55M38 61L31 63" fill="none" stroke-width="1.500"/>
</g>
<path d="M52.500 49Q60 45 67.500 49Q66 55.500 60 55.500Q54 55.500 52.500 49Z" fill="#3a2430" stroke="none"/>
</g>`,

  // 5: Whale (Bluebell)
  `<defs>
<radialGradient id="v3bluebell-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#8fd3f2"/>
<stop offset="0.6" stop-color="#4a9ecf"/>
<stop offset="1" stop-color="#2468a0"/>
</radialGradient>
<linearGradient id="v3bluebell-b" x2="0" y2="1">
<stop stop-color="#eefaff"/>
<stop offset="1" stop-color="#a9dcf2"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M44 34C44 27 41 23 35 22M44 34C44 27 47 23 53 22" fill="none" stroke-width="7.500"/>
<path d="M44 34C44 27 41 23 35 22M44 34C44 27 47 23 53 22" fill="none" stroke="#8fe0f5" stroke-width="3.500"/>
<path d="M7 66C7 47 25 37 48 37C70 37 82 50 95 55C96 47 100 39 111 36C117 45 114 54 107 59C114 62 118 69 116 77C107 79 100 76 96 72C88 88 70 97 46 97C22 97 7 84 7 66Z" fill="url(#v3bluebell-a)"/>
<path d="M9 72C22 81 48 84 76 86C67 92 57 95 46 95.500C25 95.500 11 85 9 72Z" fill="url(#v3bluebell-b)" stroke="none"/>
<path d="M20 86Q36 91 58 91M15 80Q34 86 66 87" fill="none" stroke="#7fb9d8" stroke-width="1.800"/>
<path d="M9 72Q18 78 32 73" fill="none" stroke-width="2.500"/>
<path d="M50 74C48 85 55 96 68 97C73 90 70 79 62 73Z" fill="url(#v3bluebell-a)"/>
<path d="M66 41C72 32 79 31 83 33C80 38 81 43 84 48Z" fill="#3a8ebf" stroke-width="3"/>
<ellipse cx="36" cy="70" rx="4.500" ry="2.800" fill="#f7a9c0" opacity=".7" stroke="none"/>
<path d="M20 49Q25 45 30 47" fill="none" stroke="#2a6d9f" stroke-width="2.600"/>
<g stroke="none">
<ellipse cx="27" cy="60" rx="6.4" ry="7.3" fill="#14233a"/>
<circle cx="29" cy="57.3" r="2.4" fill="#fff"/>
<circle cx="24.8" cy="62.9" r="1.2" fill="#fff"/>
</g>
</g>`,

  // 6: Narwhal (Nova)
  `<defs>
<radialGradient id="v3nova-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#b9acf0"/>
<stop offset="0.6" stop-color="#7868c8"/>
<stop offset="1" stop-color="#463894"/>
</radialGradient>
<linearGradient id="v3nova-b" x2="0" y2="1">
<stop stop-color="#f6f1ff"/>
<stop offset="1" stop-color="#c6b9f0"/>
</linearGradient>
<linearGradient id="v3nova-c" x2="0" y2="1">
<stop stop-color="#fff6da"/>
<stop offset="1" stop-color="#e6cf94"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M17 55L6 11C6 7 10 6 13 9L38 47Z" fill="url(#v3nova-c)"/>
<path d="M10 22L18 17M13 33L25 27M16 44L32 37" fill="none" stroke="#a98d55" stroke-width="2.400"/>
<path d="M9 70C9 53 26 43 48 43C69 43 82 54 95 58C97 51 102 45 112 44C116 52 113 59 107 63C113 67 116 73 113 80C105 82 99 78 95 74C87 89 69 98 47 98C24 98 9 87 9 70Z" fill="url(#v3nova-a)"/>
<path d="M11 76C24 84 48 87 74 88C66 93 57 96 47 96.500C27 96.500 14 88 11 76Z" fill="url(#v3nova-b)" stroke="none"/>
<g fill="#4f40a0" opacity=".7" stroke="none">
<circle cx="58" cy="52" r="2.600"/>
<circle cx="68" cy="55" r="2"/>
<circle cx="66" cy="63" r="2.600"/>
<circle cx="77" cy="62" r="2.200"/>
<circle cx="76" cy="71" r="1.800"/>
<circle cx="48" cy="50" r="1.800"/>
</g>
<path d="M12 76Q21 82 33 77" fill="none" stroke-width="2.500"/>
<path d="M50 77C48 87 54 97 66 98C71 92 69 82 62 76Z" fill="url(#v3nova-a)"/>
<ellipse cx="38" cy="75" rx="4.500" ry="2.800" fill="#ffa6cf" opacity=".75" stroke="none"/>
<path d="M23 55Q28 51 33 53" fill="none" stroke="#463894" stroke-width="2.600"/>
<g stroke="none">
<ellipse cx="29.5" cy="65" rx="6" ry="6.8" fill="#14233a"/>
<circle cx="31.4" cy="62.5" r="2.2" fill="#fff"/>
<circle cx="27.4" cy="67.7" r="1.1" fill="#fff"/>
</g>
</g>`,

  // 7: Arctic fox (Frost)
  `<defs>
<radialGradient id="v3frost-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#ffffff"/>
<stop offset="0.6" stop-color="#f4f3ee"/>
<stop offset="1" stop-color="#b9c9d8"/>
</radialGradient>
<linearGradient id="v3frost-b" x2="0" y2="1">
<stop stop-color="#ffffff"/>
<stop offset="1" stop-color="#c3d3e1"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M82 92C102 100 119 88 116 68C114 54 103 47 92 51C99 58 95 68 84 74Z" fill="url(#v3frost-a)"/>
<path d="M116 66C113 55 103 48 92 51C96 55 96 60 94 64C100 60 108 61 116 66Z" fill="#cfe0ec" stroke="none"/>
<path d="M116 68C114 54 103 47 92 51C99 58 95 68 84 74" fill="none"/>
<path d="M60 48C80 48 90 64 90 80C90 94 78 100 60 100C42 100 30 94 30 80C30 64 40 48 60 48Z" fill="url(#v3frost-a)"/>
<path d="M40 64L48 74L53 70L60 80L67 70L72 74L80 64Z" fill="#a9bed0" opacity=".6" stroke="none"/>
<path d="M44 80C37 82 34 90 37 98C43 102 53 102 56 97C57 88 52 80 44 80Z" fill="url(#v3frost-b)"/>
<path d="M43 95V100M49 95V100" fill="none" stroke-width="1.800"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M44 80C37 82 34 90 37 98C43 102 53 102 56 97C57 88 52 80 44 80Z" fill="url(#v3frost-b)"/>
<path d="M43 95V100M49 95V100" fill="none" stroke-width="1.800"/>
</g>
<path d="M34 40C29 26 30 14 34 8C44 12 52 20 55 30Z" fill="url(#v3frost-a)"/>
<path d="M38 31C35 23 35 18 37 15C43 19 46 23 48 28Z" fill="#f59aa0" stroke="none"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M34 40C29 26 30 14 34 8C44 12 52 20 55 30Z" fill="url(#v3frost-a)"/>
<path d="M38 31C35 23 35 18 37 15C43 19 46 23 48 28Z" fill="#f59aa0" stroke="none"/>
</g>
<path d="M60 23C76 23 86 31 88 43L96 52L88 54L90 61L80 62C74 69 67 72 60 72C53 72 46 69 40 62L30 61L32 54L24 52L32 43C34 31 44 23 60 23Z" fill="url(#v3frost-a)"/>
<path d="M60 48C67 48 76 54 78 61C72 68 66 70.500 60 70.500C54 70.500 48 68 42 61C44 54 53 48 60 48Z" fill="#fff" stroke="none"/>
<ellipse cx="41" cy="55" rx="4.200" ry="2.800" fill="#f7a9b4" opacity=".7" stroke="none"/>
<path d="M43 36Q47 33 51 35" fill="none" stroke="#8aa2b6" stroke-width="2.400"/>
<g transform="matrix(-1 0 0 1 120 0)">
<ellipse cx="41" cy="55" rx="4.200" ry="2.800" fill="#f7a9b4" opacity=".7" stroke="none"/>
<path d="M43 36Q47 33 51 35" fill="none" stroke="#8aa2b6" stroke-width="2.400"/>
</g>
<g stroke="none">
<ellipse cx="48" cy="46" rx="5.6" ry="6.4" fill="#14233a"/>
<circle cx="49.8" cy="43.6" r="2.1" fill="#fff"/>
<circle cx="46" cy="48.5" r="1" fill="#fff"/>
</g>
<g stroke="none">
<ellipse cx="72" cy="46" rx="5.6" ry="6.4" fill="#14233a"/>
<circle cx="73.8" cy="43.6" r="2.1" fill="#fff"/>
<circle cx="70" cy="48.5" r="1" fill="#fff"/>
</g>
<path d="M54.500 55Q60 52.500 65.500 55Q64 60 60 60.500Q56 60 54.500 55Z" fill="#2b2430" stroke="none"/>
<path d="M53 62Q57 66 60 62Q63 66 67 62" fill="none" stroke-width="2.200"/>
</g>`,

  // 8: Sea otter (Tumble)
  `<defs>
<radialGradient id="v3tumble-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#8f6246"/>
<stop offset="0.6" stop-color="#5c3a28"/>
<stop offset="1" stop-color="#3a2115"/>
</radialGradient>
<radialGradient id="v3tumble-b" cx=".38" cy=".25" r=".85">
<stop stop-color="#a87556"/>
<stop offset="0.6" stop-color="#7a5038"/>
<stop offset="1" stop-color="#4f3020"/>
</radialGradient>
<radialGradient id="v3tumble-c" cx=".38" cy=".25" r=".85">
<stop stop-color="#f3d8bd"/>
<stop offset="0.6" stop-color="#dcb795"/>
<stop offset="1" stop-color="#b78a68"/>
</radialGradient>
<linearGradient id="v3tumble-d" x2="0" y2="1">
<stop stop-color="#fff0b8"/>
<stop offset="1" stop-color="#eeb04c"/>
</linearGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M42 93C31 91 24 99 29 103C37 106 51 105 54 99Z" fill="url(#v3tumble-a)"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M42 93C31 91 24 99 29 103C37 106 51 105 54 99Z" fill="url(#v3tumble-a)"/>
</g>
<path d="M60 44C83 44 95 60 95 77C95 93 81 100 60 100C39 100 25 93 25 77C25 60 37 44 60 44Z" fill="url(#v3tumble-a)"/>
<ellipse cx="60" cy="81" rx="21" ry="16" fill="#a87c5e" stroke="none"/>
<path d="M36 64C46 77 74 77 84 64L78 56H42Z" fill="#2c170e" opacity=".4" stroke="none"/>
<circle cx="34" cy="26" r="7" fill="url(#v3tumble-a)"/>
<g transform="matrix(-1 0 0 1 120 0)">
<circle cx="34" cy="26" r="7" fill="url(#v3tumble-a)"/>
</g>
<path d="M60 14C79 14 90 26 90 42C90 58 78 67 60 67C42 67 30 58 30 42C30 26 41 14 60 14Z" fill="url(#v3tumble-b)"/>
<path d="M60 33C66 25 82 27 82 42C82 56 72 63 60 63C48 63 38 56 38 42C38 27 54 25 60 33Z" fill="url(#v3tumble-c)" stroke="none"/>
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
<path d="M54 96L52 91C42 86 43 73 60 72C77 73 78 86 68 91L66 96Z" fill="url(#v3tumble-d)" stroke-width="2.500"/>
<path d="M60 91V76M56 90L50 79M64 90L70 79" fill="none" stroke="#b9782a" stroke-width="2"/>
<path d="M27 74C33 71 45 76 50 83C51 89 46 92 41 90C33 88 26 82 27 74Z" fill="url(#v3tumble-b)"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M27 74C33 71 45 76 50 83C51 89 46 92 41 90C33 88 26 82 27 74Z" fill="url(#v3tumble-b)"/>
</g>
</g>`,

  // 9: Octopus (Octo)
  `<defs>
<radialGradient id="v3octo-a" cx=".38" cy=".25" r=".85">
<stop stop-color="#9af0e6"/>
<stop offset="0.6" stop-color="#35c9c0"/>
<stop offset="1" stop-color="#16878c"/>
</radialGradient>
</defs>
<g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M34 66C22 68 12 78 14 91C16 101 28 103 31 95C32 89 26 88 26 92" fill="none" stroke-width="15"/>
<path d="M34 66C22 68 12 78 14 91C16 101 28 103 31 95C32 89 26 88 26 92" fill="none" stroke="#2aa89c" stroke-width="9"/>
<g transform="matrix(-1 0 0 1 120 0)">
<path d="M34 66C22 68 12 78 14 91C16 101 28 103 31 95C32 89 26 88 26 92" fill="none" stroke-width="15"/>
<path d="M34 66C22 68 12 78 14 91C16 101 28 103 31 95C32 89 26 88 26 92" fill="none" stroke="#2aa89c" stroke-width="9"/>
</g>
<path d="M42 66C43 82 34 86 34 95C35 105 50 106 54 97C56 92 57 88 60 88C63 88 64 92 66 97C70 106 85 105 86 95C86 86 77 82 78 66Z" fill="url(#v3octo-a)"/>
<g fill="#c9fbf4" stroke="#16878c" stroke-width="1.200">
<circle cx="43" cy="96" r="2.500"/>
<circle cx="47.500" cy="89" r="2.200"/>
<circle cx="77" cy="96" r="2.500"/>
<circle cx="72.500" cy="89" r="2.200"/>
</g>
<path d="M60 10C84 10 97 27 97 46C97 58 91 66 84 73C76 80 44 80 36 73C29 66 23 58 23 46C23 27 36 10 60 10Z" fill="url(#v3octo-a)"/>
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
</g>`
];

// The same drawing can be on the page many times at once (album, town, win
// window), and a gradient defined inside a hidden copy stops painting the
// visible ones. So every copy gets ids of its own.
let _artCopy = 0;
function freshIds(markup) {
  const n = ++_artCopy;
  return markup.replace(/(id="|url\(#|href="#)(v3[\w-]+)/g, `$1$2_${n}`);
}

const FRIEND_SHADOW = `<ellipse cx="60" cy="100" rx="44" ry="6" fill="#0b4a70" opacity=".16"/>`;

function animalSvg(i) {
  const paths = freshIds(ANIMAL_SVGS[i] || ANIMAL_SVGS[0]);
  return `<svg viewBox="0 0 120 110" aria-hidden="true">${FRIEND_SHADOW}${paths}</svg>`;
}

function animalSvgLarge(i, species) {
  const paths = freshIds(ANIMAL_SVGS[i] || ANIMAL_SVGS[0]);
  return `<svg viewBox="0 0 120 110" class="animal-svg-large" aria-label="${species}" role="img">${FRIEND_SHADOW}${paths}</svg>`;
}
