// The mini-games' look: drawings, moving backgrounds and Sausage himself.
// No rules of any game live here (js/minigames.js has those); the motion is in
// css/minigames.css.

// Drawn in art/v3/minigames/. Edit there, then `node scripts/minigames-art.mjs`.
const MINI_ART = {
  // art:start (written by scripts/minigames-art.mjs)
  "aurora": `<svg aria-hidden="true" viewBox="0 0 800 200" preserveAspectRatio="none"><defs><linearGradient id="v3m-aur"><stop stop-color="#5ff0c4" stop-opacity="0"/><stop offset=".3" stop-color="#5ff0c4"/><stop offset=".7" stop-color="#b58cf5"/><stop offset="1" stop-color="#b58cf5" stop-opacity="0"/></linearGradient></defs><path d="M0 120C120 30 230 150 380 80C520 16 640 90 800 30V96C660 150 540 92 400 156C250 220 130 110 0 190Z" fill="url(#v3m-aur)" opacity=".55"/><path d="M0 150C120 70 230 180 380 112C520 50 640 118 800 62V80C650 132 530 80 390 142C250 200 120 100 0 172Z" fill="#fff" opacity=".22"/></svg>`,
  "bucket": `<svg aria-hidden="true" viewBox="0 0 52 38"><defs><linearGradient id="v3m-pail" x2="0" y2="1"><stop stop-color="#8fd0ff"/><stop offset="1" stop-color="#2f7fcb"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><g stroke-width="2.600"><path d="M4 6L9 32C9.500 35 13 36.600 26 36.600C39 36.600 42.500 35 43 32L48 6Z" fill="url(#v3m-pail)"/><path d="M10 12L13.500 31" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/><path d="M6.500 18C16 22 36 22 45.500 18L44.500 24C36 27 16 27 7.500 24Z" fill="#ffd45a" stroke-width="2"/><rect x="1.400" y="1.400" width="49.200" height="7" rx="3.500" fill="#dff2ff"/></g></g></svg>`,
  "card-back": `<svg aria-hidden="true" viewBox="0 0 60 60"><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M30 12V48M14.400 21L45.600 39M14.400 39L45.600 21M30 19L24.500 14M30 19L35.500 14M30 41L24.500 46M30 41L35.500 46M20.500 24.500L13.500 26.500M20.500 24.500L18.500 17.500M39.500 35.500L46.500 33.500M39.500 35.500L41.500 42.500M20.500 35.500L13.500 33.500M20.500 35.500L18.500 42.500M39.500 24.500L46.500 26.500M39.500 24.500L41.500 17.500" fill="none" stroke="#fff" stroke-width="3.600"/></g></svg>`,
  "cloud": `<svg aria-hidden="true" viewBox="0 0 120 60"><defs><linearGradient id="v3m-cloud" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#d5e8f8"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M26 54C10 54 4 44 8 35C11 27 20 25 26 28C28 14 40 6 53 8C64 9 71 16 73 24C82 18 95 21 98 32C110 31 116 38 114 46C112 52 106 54 98 54Z" fill="url(#v3m-cloud)" stroke="none"/></g></svg>`,
  "face-happy": `<svg aria-hidden="true" viewBox="0 0 260 220"><ellipse cx="52.600" cy="48.400" rx="9.200" ry="9.800" fill="#eef4f8" stroke="none"/><ellipse cx="94.600" cy="53" rx="10.200" ry="10.200" fill="#eef4f8" stroke="none"/><path d="M45 52Q52 40.500 60 53M86 57Q94.500 44.500 103.500 58" fill="none" stroke="#3a2e28" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  "face-wince": `<svg aria-hidden="true" viewBox="0 0 260 220"><ellipse cx="52.600" cy="48.400" rx="9.200" ry="9.800" fill="#eef4f8" stroke="none"/><ellipse cx="94.600" cy="53" rx="10.200" ry="10.200" fill="#eef4f8" stroke="none"/><path d="M46 42.500L58.500 49L46 54.500M102.500 47L88.500 53.500L102.500 60" fill="none" stroke="#3a2e28" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  "fish": `<svg aria-hidden="true" viewBox="0 0 64 34"><defs><radialGradient id="v3m-fish" cx=".45" cy=".2" r=".95"><stop stop-color="#ffe9a8"/><stop offset=".45" stop-color="var(--fish, #ffb52e)"/><stop offset="1" stop-color="var(--fish-deep, #ef7d1a)"/></radialGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><g stroke-width="2.400"><path d="M17 17L4 5C1.500 13 1.500 21 4 29Z" fill="var(--fish-deep, #ef7d1a)"/><path d="M30 6C34 1.500 42 1.500 46 5.500Z" fill="var(--fish-deep, #ef7d1a)"/><path d="M13 17C19 2 48 0 61 16.500C49 34 19 32 13 17Z" fill="url(#v3m-fish)"/><path d="M32 27C32 31 36 33 40 32C40 29 39 27 37 26Z" fill="var(--fish-deep, #ef7d1a)" stroke-width="1.800"/><circle cx="51" cy="13.500" r="3.200" fill="#17324f" stroke="none"/><circle cx="52.200" cy="12.300" r="1.100" fill="#fff" stroke="none"/><path d="M53 21.500Q56 22.500 58 20.500" fill="none" stroke-width="1.700"/><path d="M22 10Q28 5.500 35 5.500" fill="none" stroke="#fff" stroke-width="2" opacity=".75"/></g></g></svg>`,
  "ice-floe": `<svg aria-hidden="true" viewBox="0 0 100 30"><defs><linearGradient id="v3m-floe" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#cfe2f8"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M6 12L24 4L52 6L78 3L95 11L88 24L64 28L30 26L11 23Z" fill="#7fa9dc" stroke-width="2.200"/><path d="M6 12L24 4L52 6L78 3L95 11L78 17L50 19L24 17Z" fill="url(#v3m-floe)" stroke-width="2.200"/></g></svg>`,
  "ice-ridge": `<svg aria-hidden="true" viewBox="0 0 800 110"><defs><linearGradient id="v3m-ridge" x2="0" y2="1"><stop stop-color="#f3f0ff"/><stop offset="1" stop-color="#a9b8e6"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M-10 112V60L60 14L104 58L156 34L236 96L300 70L352 108L420 100L486 62L540 92L620 24L672 66L724 40L812 92V112Z" fill="url(#v3m-ridge)" stroke="none"/><path d="M60 14L70 60L40 112H-10V60ZM156 34L164 74L140 112H250L236 96ZM620 24L632 70L600 112H520L540 92ZM724 40L734 78L712 112H812V92Z" fill="#8497d6" opacity=".35" stroke="none"/></g></svg>`,
  "iceberg": `<svg aria-hidden="true" viewBox="0 0 90 80"><defs><linearGradient id="v3m-berg" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#bfe0f7"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="45" cy="71" rx="43" ry="8" fill="#1f6fa8" opacity=".25" stroke="none"/><path d="M4 64L10 42L18 34L24 16L40 5L58 9L68 24L77 32L86 60L78 72L56 76L28 75L12 72Z" fill="url(#v3m-berg)" stroke-width="2.800"/><path d="M58 9L68 24L77 32L86 60L78 72L70 74L74 52L62 30Z" fill="#7fb4e0" opacity=".6" stroke="none"/><path d="M24 16L30 26L18 34M40 5L44 15" fill="none" stroke="#9cc6e8" stroke-width="2.200"/><path d="M4 64L12 72L28 75L56 76L78 72L86 60" fill="none" stroke-width="2.800"/><path d="M14 45L20 38" fill="none" stroke="#fff" stroke-width="3.500"/></g></svg>`,
  "ledge": `<svg aria-hidden="true" viewBox="0 0 200 70"><defs><linearGradient id="v3m-ledge" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#cfe2f8"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M4 20C30 12 150 10 210 14V74H150C140 60 120 66 108 58C96 50 84 62 66 52C48 44 30 52 18 42C8 36 0 28 4 20Z" fill="#7fb4e0" stroke-width="3.500"/><path d="M4 20C30 12 150 10 210 14V34C190 40 176 32 160 38C140 44 120 34 100 38C76 42 60 32 40 34C22 36 4 32 4 20Z" fill="url(#v3m-ledge)" stroke-width="3.500"/></g></svg>`,
  "paw": `<svg aria-hidden="true" viewBox="0 0 40 20"><defs><linearGradient id="v3m-paw" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#d3e2ee"/></linearGradient></defs><path d="M39 1C28-1 14 2 5 7C0 10 1 15 6 15.500C16 17 30 15 39 13Z" fill="url(#v3m-paw)"/><path d="M39 1C28-1 14 2 5 7C0 10 1 15 6 15.500C16 17 30 15 39 13M4 11.500H10M7 14Q10 14 12 13" fill="none" stroke="#3a2e28" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  "rock": `<svg aria-hidden="true" viewBox="0 0 62 54"><defs><radialGradient id="v3m-rock" cx=".36" cy=".22" r=".9"><stop stop-color="#c3d3e2"/><stop offset=".55" stop-color="#8197ad"/><stop offset="1" stop-color="#526a84"/></radialGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M9 14C15 5 25 1.800 33 2C44 2.300 53 8 57.500 18C61.500 28 60 40 51 47C42 53.500 22 53.500 12 47.500C2 41 .500 25 9 14Z" fill="url(#v3m-rock)"/><path d="M22 14L31 21L28 31M46 24L40 33L45 41" fill="none" stroke-width="2" opacity=".55"/><path d="M12 17C18 8 27 5.500 36 6.500C31 9 28 8 24 12C20 15 16 13 12 17Z" fill="#fff" stroke="none" opacity=".9"/></g></svg>`,
  "rod": `<svg aria-hidden="true" viewBox="0 0 80 130"><g stroke="#17324f" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="M76 46L12 8" stroke-width="6"/><path d="M76 46L12 8" stroke="#ffd45a" stroke-width="2.600"/><path d="M12 8V108" stroke="#fff" stroke-width="1.800"/><path d="M12 104V111"/><path d="M4 118A8 8 0 0 1 20 118Z" fill="#f0565c"/><path d="M4 118A8 8 0 0 0 20 118Z" fill="#fff"/></g></svg>`,
  "sea-bush": `<svg aria-hidden="true" viewBox="0 0 80 80"><defs><linearGradient id="v3m-bush" x2="0" y2="1"><stop stop-color="#5fd3c0"/><stop offset="1" stop-color="#14798a"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M26 84C8 66 10 44 4 26C22 34 32 52 36 84Z" fill="url(#v3m-bush)"/><path d="M54 84C70 66 66 46 76 24C58 34 48 54 44 84Z" fill="url(#v3m-bush)"/><path d="M30 84C26 56 40 34 38 6C52 28 52 58 50 84Z" fill="url(#v3m-bush)"/><path d="M40 76C38 56 42 42 42 26" fill="none" stroke="#d3fff4" stroke-width="2" opacity=".6"/></g></svg>`,
  "sea-floor": `<svg aria-hidden="true" viewBox="0 0 800 120"><defs><linearGradient id="v3m-sandb" x2="0" y2="1"><stop stop-color="#7fc3cf"/><stop offset="1" stop-color="#3d8ea6"/></linearGradient><linearGradient id="v3m-sand" x2="0" y2="1"><stop stop-color="#ffe9b8"/><stop offset="1" stop-color="#dcae6d"/></linearGradient><linearGradient id="v3m-coral" x2="0" y2="1"><stop stop-color="#ff9d92"/><stop offset="1" stop-color="#d9505f"/></linearGradient><linearGradient id="v3m-stone" x2="0" y2="1"><stop stop-color="#a9bccd"/><stop offset="1" stop-color="#5f7a93"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M-10 122V62C60 30 130 40 210 60C300 82 360 40 450 44C540 48 600 84 690 60C740 46 780 44 810 54V122Z" fill="url(#v3m-sandb)" stroke="none" opacity=".8"/><path d="M-10 126V92C70 70 150 74 240 88C330 102 420 78 520 80C620 82 700 100 810 78V126Z" fill="url(#v3m-sand)"/><path d="M60 98Q84 92 108 98M300 108Q330 101 360 108M470 98Q492 92 514 98M640 106Q668 99 696 105" fill="none" stroke="#c4935a" stroke-width="2.500"/><path d="M252 92C252 72 268 62 284 64C300 66 312 78 312 96Z" fill="url(#v3m-stone)"/><path d="M262 78Q270 70 280 71" fill="none" stroke="#fff" opacity=".6"/><path d="M300 98C300 86 310 80 320 82C330 84 336 90 336 100Z" fill="url(#v3m-stone)"/><path d="M546 86V64M546 72C534 70 530 62 531 50M546 66C558 64 562 54 560 42M546 64V46M531 58L522 52M560 52L570 47" fill="none" stroke-width="13"/><path d="M546 86V64M546 72C534 70 530 62 531 50M546 66C558 64 562 54 560 42M546 64V46M531 58L522 52M560 52L570 47" fill="none" stroke="url(#v3m-coral)" stroke-width="7.500"/><path d="M546 85V47M531 57V50M560 51V42" fill="none" stroke="#e8616b" stroke-width="7"/><path d="M410 90L415 99L425 100L418 107L420 117L410 112L400 117L402 107L395 100L405 99Z" fill="#ffc24a" stroke-width="2.600"/><path d="M150 104C150 94 158 90 165 90C172 90 180 94 180 104Q165 110 150 104Z" fill="#ffd9e2" stroke-width="2.600"/><path d="M165 91V105M157 94L160 105M173 94L170 105" fill="none" stroke-width="1.800"/></g></svg>`,
  "sea-weed": `<svg aria-hidden="true" viewBox="0 0 40 120"><defs><linearGradient id="v3m-kelp" x2="0" y2="1"><stop stop-color="#7fe0a4"/><stop offset="1" stop-color="#1f8f76"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M13 124C5 98 17 82 11 60C6 40 15 22 22 4C32 24 22 40 27 60C32 82 22 98 28 124Z" fill="url(#v3m-kelp)"/><path d="M20 116C15 98 25 82 19 62C15 46 21 32 22 20" fill="none" stroke="#c9ffd9" stroke-width="2" opacity=".7"/></g></svg>`,
  "seal-floe": `<svg aria-hidden="true" viewBox="0 0 200 60"><defs><linearGradient id="v3m-sfloe" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#cfe2f8"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M6 22L40 8L104 11L160 6L194 20L184 46L128 55L58 52L18 44Z" fill="#7fa9dc" stroke-width="4"/><path d="M6 22L40 8L104 11L160 6L194 20L158 32L100 36L46 33Z" fill="url(#v3m-sfloe)" stroke-width="4"/></g></svg>`,
  "slide-bank-a": `<svg aria-hidden="true" viewBox="0 0 60 240"><defs><linearGradient id="v3m-bank"><stop stop-color="#ffffff"/><stop offset=".6" stop-color="#eef7ff"/><stop offset="1" stop-color="#bcdcf3"/></linearGradient><linearGradient id="v3m-pine" x2="0" y2="1"><stop stop-color="#4fb594"/><stop offset="1" stop-color="#1c6b66"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M-4-1H43V3H-4ZM-4 237H43V241H-4Z" fill="url(#v3m-bank)" stroke="none"/><path d="M-4 0H44C54 18 40 40 46 62C52 84 58 98 48 122C40 142 52 160 50 182C48 204 38 220 44 240H-4Z" fill="url(#v3m-bank)" stroke="none"/><path d="M44 0C54 18 40 40 46 62C52 84 58 98 48 122C40 142 52 160 50 182C48 204 38 220 44 240" fill="none" stroke="#7fb2da" stroke-width="3"/><g transform="translate(18 92) scale(.8)"><ellipse cx="3" cy="2" rx="17" ry="4" fill="#5d8fc0" opacity=".3" stroke="none"/><path d="M-3 0V-8H3V0Z" fill="#8a5530" stroke-width="2.400"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="url(#v3m-pine)"/><path d="M0-52L-9-38Q-4-34 0-38Q5-34 9-38ZM-15-21Q-8-17-3-21Q3-17 8-21Q12-19 15-21L11-26H-11Z" fill="#fff" stroke="none"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="none"/></g><g transform="translate(24 206) scale(.62)"><ellipse cx="3" cy="2" rx="17" ry="4" fill="#5d8fc0" opacity=".3" stroke="none"/><path d="M-3 0V-8H3V0Z" fill="#8a5530" stroke-width="2.400"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="url(#v3m-pine)"/><path d="M0-52L-9-38Q-4-34 0-38Q5-34 9-38ZM-15-21Q-8-17-3-21Q3-17 8-21Q12-19 15-21L11-26H-11Z" fill="#fff" stroke="none"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="none"/></g><path d="M8 128Q16 122 25 128M12 30Q20 24 30 30" fill="none" stroke="#b5d6ee" stroke-width="2.500"/></g></svg>`,
  "slide-bank-b": `<svg aria-hidden="true" viewBox="0 0 60 240"><defs><linearGradient id="v3m-bank"><stop stop-color="#ffffff"/><stop offset=".6" stop-color="#eef7ff"/><stop offset="1" stop-color="#bcdcf3"/></linearGradient><linearGradient id="v3m-pine" x2="0" y2="1"><stop stop-color="#4fb594"/><stop offset="1" stop-color="#1c6b66"/></linearGradient><linearGradient id="v3m-flag" x2="0" y2="1"><stop stop-color="#ff8d82"/><stop offset="1" stop-color="#dc434b"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M-4-1H43V3H-4ZM-4 237H43V241H-4Z" fill="url(#v3m-bank)" stroke="none"/><path d="M-4 0H46C38 20 54 36 50 58C46 82 38 96 46 120C54 142 44 160 42 182C42 204 54 220 46 240H-4Z" fill="url(#v3m-bank)" stroke="none"/><path d="M46 0C38 20 54 36 50 58C46 82 38 96 46 120C54 142 44 160 42 182C42 204 54 220 46 240" fill="none" stroke="#7fb2da" stroke-width="3"/><g transform="translate(16 60) scale(.66)"><ellipse cx="3" cy="2" rx="17" ry="4" fill="#5d8fc0" opacity=".3" stroke="none"/><path d="M-3 0V-8H3V0Z" fill="#8a5530" stroke-width="2.400"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="url(#v3m-pine)"/><path d="M0-52L-9-38Q-4-34 0-38Q5-34 9-38ZM-15-21Q-8-17-3-21Q3-17 8-21Q12-19 15-21L11-26H-11Z" fill="#fff" stroke="none"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="none"/></g><path d="M26 172V132" stroke-width="3.500"/><path d="M26 133L6 141L26 150Z" fill="url(#v3m-flag)" stroke-width="2.600"/><path d="M8 100Q18 94 28 100M10 214Q18 208 28 214" fill="none" stroke="#b5d6ee" stroke-width="2.500"/></g></svg>`,
  "slide-track": `<svg aria-hidden="true" viewBox="0 0 400 240" preserveAspectRatio="none"><g fill="none" stroke-linecap="round"><path d="M168 0C190 60 146 180 168 240M232 0C254 60 210 180 232 240" stroke="#ffffff" stroke-width="6" opacity=".6"/><path d="M174 0C196 60 152 180 174 240M226 0C248 60 204 180 226 240" stroke="#86bbe2" stroke-width="3" opacity=".45"/><path d="M84 40Q104 32 124 40M286 96Q306 88 326 96M96 158Q112 151 128 158M300 206Q316 199 332 206" stroke="#ffffff" stroke-width="5" opacity=".7"/></g></svg>`,
  "snow-hills": `<svg aria-hidden="true" viewBox="0 0 800 170"><defs><linearGradient id="v3m-hillb" x2="0" y2="1"><stop stop-color="#e3eefc"/><stop offset="1" stop-color="#a9c8ea"/></linearGradient><linearGradient id="v3m-hill" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#cfe4f6"/></linearGradient><linearGradient id="v3m-pine" x2="0" y2="1"><stop stop-color="#4fb594"/><stop offset="1" stop-color="#1c6b66"/></linearGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M-10 174V96L70 34L124 78L186 24L286 104L352 66L430 112L520 40L590 92L650 58L740 26L812 82V174Z" fill="url(#v3m-hillb)" stroke="none"/><path d="M70 34L52 48L64 56L74 50L86 60L90 50ZM186 24L164 46L178 56L190 46L206 58L212 44ZM520 40L502 54L514 62L526 54L538 64L542 56ZM740 26L712 40L728 52L742 44L758 52L764 46Z" fill="#fff" stroke="none"/><g transform="translate(96 126) scale(1)"><ellipse cx="3" cy="2" rx="17" ry="4" fill="#5d8fc0" opacity=".3" stroke="none"/><path d="M-3 0V-8H3V0Z" fill="#8a5530" stroke-width="2.400"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="url(#v3m-pine)"/><path d="M0-52L-9-38Q-4-34 0-38Q5-34 9-38ZM-15-21Q-8-17-3-21Q3-17 8-21Q12-19 15-21L11-26H-11Z" fill="#fff" stroke="none"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="none"/></g><g transform="translate(142 132) scale(.72)"><ellipse cx="3" cy="2" rx="17" ry="4" fill="#5d8fc0" opacity=".3" stroke="none"/><path d="M-3 0V-8H3V0Z" fill="#8a5530" stroke-width="2.400"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="url(#v3m-pine)"/><path d="M0-52L-9-38Q-4-34 0-38Q5-34 9-38ZM-15-21Q-8-17-3-21Q3-17 8-21Q12-19 15-21L11-26H-11Z" fill="#fff" stroke="none"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="none"/></g><g transform="translate(640 128) scale(.8)"><ellipse cx="3" cy="2" rx="17" ry="4" fill="#5d8fc0" opacity=".3" stroke="none"/><path d="M-3 0V-8H3V0Z" fill="#8a5530" stroke-width="2.400"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="url(#v3m-pine)"/><path d="M0-52L-9-38Q-4-34 0-38Q5-34 9-38ZM-15-21Q-8-17-3-21Q3-17 8-21Q12-19 15-21L11-26H-11Z" fill="#fff" stroke="none"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="none"/></g><g transform="translate(694 124) scale(1.1)"><ellipse cx="3" cy="2" rx="17" ry="4" fill="#5d8fc0" opacity=".3" stroke="none"/><path d="M-3 0V-8H3V0Z" fill="#8a5530" stroke-width="2.400"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="url(#v3m-pine)"/><path d="M0-52L-9-38Q-4-34 0-38Q5-34 9-38ZM-15-21Q-8-17-3-21Q3-17 8-21Q12-19 15-21L11-26H-11Z" fill="#fff" stroke="none"/><path d="M0-52L-13-32H-8L-18-18H-11L-19-5H19L11-18H18L8-32H13Z" fill="none"/></g><path d="M-10 176V126C80 100 170 108 270 130C370 150 450 118 560 116C660 114 720 128 812 112V176Z" fill="url(#v3m-hill)"/><path d="M40 146Q76 136 112 146M330 156Q362 148 396 156M590 140Q626 131 664 140" fill="none" stroke="#b5d3ec"/></g></svg>`,
  "snowball": `<svg aria-hidden="true" viewBox="0 0 26 26"><defs><radialGradient id="v3m-ball" cx=".36" cy=".22" r=".9"><stop stop-color="#ffffff"/><stop offset=".55" stop-color="#f1f8ff"/><stop offset="1" stop-color="#a9cbea"/></radialGradient></defs><g stroke="#17324f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><circle cx="13" cy="13" r="11.700" fill="url(#v3m-ball)" stroke-width="2.200"/><path d="M6.500 11C7.500 8 9.500 6.500 12 6" fill="none" stroke="#fff" stroke-width="2.400"/><path d="M15 18.500Q18 18 19.500 15.500" fill="none" stroke="#8fb5d8" stroke-width="1.800"/></g></svg>`,
  "waves": `<svg aria-hidden="true" viewBox="0 0 400 60"><g fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".5"><path d="M10 12Q24 6 38 12T66 12M170 20Q182 15 194 20T218 20M310 8Q324 2 338 8T366 8M70 44Q82 39 94 44T118 44M236 50Q250 44 264 50T292 50M352 38Q362 34 372 38"/></g></svg>`,
  // art:end
};

// One copy of a drawing, with gradient ids of its own.
function miniArt(name) { return freshIds(MINI_ART[name] || ""); }

// ─── Backgrounds ─────────────────────────────────────────────────────────────
// A background is a few separate layers placed in percent of the stage, so it
// fits a tall phone and a wide laptop alike, and each moving thing is an element
// of its own: the browser slides a ready picture and redraws nothing.
const miniLayer = (cls, art, style = "") =>
  `<div class="ms ${cls}"${style && ` style="${style}"`}>${art ? miniArt(art) : ""}</div>`;

const miniSea = () =>
  miniLayer("ms-rays") +
  [[4, 30, 0], [11, 22, 1.3], [90, 27, .6]].map(([x, w, d]) =>
    miniLayer("ms-weed", "sea-weed", `left:${x}%;width:${w}px;animation-delay:-${d}s`)).join("") +
  miniLayer("ms-weed", "sea-bush", "left:80%;width:46px;animation-delay:-2s") +
  miniLayer("ms-wide", "sea-floor") +
  [[14, 9, 7, 0], [30, 6, 9, 3], [47, 11, 8, 5.2], [63, 7, 10, 1.4], [78, 10, 7.5, 4], [92, 6, 9, 6.5]].map(([x, size, dur, d]) =>
    miniLayer("ms-bubble", "", `left:${x}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:-${d}s`)).join("");

const MINI_BACKDROPS = {
  catchfish: miniSea,
  lucky: miniSea,
  // The run slides down past him. Every row is the same, and the layer moves by
  // exactly one row, so it never jumps.
  slide: () => `<div class="ms ms-run">${Array.from({ length: 7 }, (_, i) =>
    `<div class="ms-row">${miniLayer("ms-track", "slide-track")}${miniLayer("ms-bank", "slide-bank-a")}${miniLayer("ms-bank ms-bank-right", "slide-bank-b")}</div>`).join("")}</div>`,
  snowball: () =>
    [[4, 92, 60], [42, 70, 78], [74, 104, 68]].map(([y, w, dur], i) =>
      miniLayer("ms-cloud", "cloud", `top:${[14, 30, 21][i]}%;width:${w}px;animation-duration:${dur}s;animation-delay:-${y}s`)).join("") +
    miniLayer("ms-wide", "snow-hills") +
    miniLayer("ms-flakes") + miniLayer("ms-flakes ms-flakes-near"),
  penguin: () =>
    miniLayer("ms-wide ms-horizon", "ice-ridge") +
    miniLayer("ms-waves", "waves", "top:41%") + miniLayer("ms-waves ms-waves-near", "waves", "top:72%") +
    [[8, 58, 0], [46, 40, 5], [76, 64, 9]].map(([x, w, d], i) =>
      miniLayer("ms-floe", "ice-floe", `left:${x}%;top:${[41, 39.5, 42][i]}%;width:${w}px;animation-delay:-${d}s`)).join(""),
  pairs: () =>
    miniLayer("ms-stars") + miniLayer("ms-aurora", "aurora") + miniLayer("ms-aurora ms-aurora-far", "aurora"),
};

function addMiniScenery(stage, kind) {
  const art = MINI_BACKDROPS[kind];
  if (!art) return;
  const layer = document.createElement("div");
  layer.className = `mini-scenery ms-${kind}`;
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = art();
  stage.appendChild(layer);
}

// ─── Sausage ─────────────────────────────────────────────────────────────────
// The seal of the big screens (js/seal.js), small, in what he is wearing now.
// Three nested boxes for three motions: .mini-seal is placed and leaned by the
// game, .mini-seal-act jumps and shakes, .seal-live breathes.
function miniSealHtml(cls = "") {
  const parts = equippedOverlayParts();
  const wear = list => list.map(sym => {
    const t = overlayTransform(sym);
    return `<use href="#${sym}"${t ? ` transform="${t}"` : ""}/>`;
  }).join("");
  const body = sealArtVersion === "v2"
    ? `<svg class="seal-torso" viewBox="0 0 260 220"><use href="#sausage-torso"/>${wear(parts.filter(p => !ridesHead(p)))}</svg>
       <svg class="seal-head" viewBox="0 0 260 220"><use href="#sausage-head"/>
         <g class="seal-lids"><use href="#sausage-lids"/></g>
         <g class="mini-face-happy">${miniArt("face-happy")}</g><g class="mini-face-oops">${miniArt("face-wince")}</g>
         ${wear(parts.filter(ridesHead))}</svg>`
    : `<svg viewBox="0 0 260 220"><use href="#sausage-body"/>${wear(parts)}</svg>`;
  return `<div class="mini-seal ${cls}" aria-hidden="true"><div class="mini-seal-act"><div class="seal-live">${body}</div></div></div>`;
}

// mood: "happy" or "oops". The last call wins, and he always comes back to rest.
const _miniMoodTimers = new WeakMap();
function miniSealReact(root, mood) {
  const seal = root?.matches?.(".mini-seal") ? root : root?.querySelector?.(".mini-seal");
  if (!seal?.classList) return;
  clearTimeout(_miniMoodTimers.get(seal));
  seal.classList.remove("happy", "oops");
  void seal.offsetWidth;            // start the motion again
  seal.classList.add(mood);
  _miniMoodTimers.set(seal, setTimeout(() => seal.classList.remove(mood), 900));
}

// ─── The choosing screen ─────────────────────────────────────────────────────
// A small still scene per game, made of that game's own drawings and of Sausage
// in what he is wearing. Places are in css/minigames.css (.mini-tile-<id>).
const miniPiece = (cls, html) => `<span class="tp ${cls}">${html}</span>`;
const miniSwimmer = (cls, i) =>
  `<span class="tp ${cls}" style="--fish:${MINI_FISH_COLORS[i][0]};--fish-deep:${MINI_FISH_COLORS[i][1]}">${miniArt("fish")}</span>`;
const MINI_TILES = {
  catchfish: () => miniPiece("tp-floor", miniArt("sea-floor")) + [0, 1, 2].map(i => miniSwimmer(`tp-fish${i}`, i)).join(""),
  penguin: () => miniPiece("tp-ridge", miniArt("ice-ridge")) + miniPiece("tp-penguin", animalSvg(1)) +
    ["tp-berg", "tp-berg-left", "tp-berg-right"].map(c => miniPiece(c, miniArt("iceberg"))).join(""),
  slide: () => miniPiece("tp-track", miniArt("slide-track")) + miniPiece("tp-bank", miniArt("slide-bank-a")) +
    miniPiece("tp-bank tp-bank-right", miniArt("slide-bank-b")) + miniPiece("tp-rock", miniArt("rock")) + miniPiece("tp-seal", miniSealHtml()),
  snowball: () => miniPiece("tp-hills", miniArt("snow-hills")) + [0, 1, 2].map(i => miniPiece(`tp-ball tp-ball${i}`, miniArt("snowball"))).join("") +
    miniPiece("tp-seal", miniSealHtml()) + miniPiece("tp-bucket", miniArt("bucket")),
  pairs: () => miniPiece("tp-aurora", miniArt("aurora")) +
    ["tp-card", "tp-card tp-card-right"].map(c => miniPiece(c, animalSvg(6))).join(""),
};
function miniTileArt(id) { return MINI_TILES[id] ? MINI_TILES[id]() : ""; }
