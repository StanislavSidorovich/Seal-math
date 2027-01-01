// Every word of the two new mini-games and of the trial page, in both languages.
const MINI_ROUND_TEXTS = {
  ru: {
    slideName: "Ледяная горка", slideHow: "Веди пальцем влево и вправо. Нажми — прыжок!", slideKeys: "Стрелки ← → ведут, пробел — прыжок.",
    sharkName: "Салки с акулой", sharkHow: "Веди пальцем вверх и вниз. Плыви за рыбками!", sharkKeys: "Стрелки ↑ ↓ ведут.",
    jumpNow: "Нажми!", hop: "Хоп!", splash: "Плюх!", drift: "Ой, сугроб!", boost: "Ух!", seaDone: "Ура! Доехали!",
    sharkStart: "Я вожу!", stream: "Быстрее!", kelp: "Ой, водоросли!", tag: "Салки!", giggle: "Хи-хи-хи!", stuck: "Ой, застряла!",
    tryTitle: "Проба двух новых игр", again: "Ещё раз", choose: "Другая игра", back: "← Выйти",
    result: "Рыбок: {fish} из 12", stats: "Раунд {sec} с · {fps} кадров в секунду · рывков: {slow}", fps: "{fps} к/с",
  },
  en: {
    slideName: "Ice Slide", slideHow: "Slide your finger left and right. Tap to jump!", slideKeys: "Arrows ← → steer, space jumps.",
    sharkName: "Shark Tag", sharkHow: "Slide your finger up and down. Follow the fish!", sharkKeys: "Arrows ↑ ↓ steer.",
    jumpNow: "Tap!", hop: "Hop!", splash: "Splash!", drift: "Oops, snow!", boost: "Whee!", seaDone: "Hooray! We made it!",
    sharkStart: "I'm it!", stream: "Faster!", kelp: "Oops, seaweed!", tag: "Tag!", giggle: "Hee-hee-hee!", stuck: "Oops, I'm stuck!",
    tryTitle: "Try the two new games", again: "Play again", choose: "Other game", back: "← Leave",
    result: "Fish: {fish} of 12", stats: "Round {sec} s · {fps} frames per second · hitches: {slow}", fps: "{fps} fps",
  },
};
function miniRoundText(lang, key, values = {}) {
  return (MINI_ROUND_TEXTS[lang] || MINI_ROUND_TEXTS.en)[key].replace(/\{(\w+)\}/g, (_, k) => values[k]);
}
