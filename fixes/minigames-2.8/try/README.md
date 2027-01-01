# Проба: «Ледяная горка» и «Салки с акулой»

Запуск из корня репозитория: `python -m http.server 8777`, на телефоне в той же сети `http://<адрес ноутбука>:8777/fixes/minigames-2.8/try/`.
Сохранения игры страница не читает и не пишет. В углу кадры в секунду, после раунда среднее и число рывков (кадр дольше 50 мс).

| Файл | Что в нём |
|---|---|
| `js/mini-loop.js` | время, палец, клавиши, пауза, очистка; про игры не знает |
| `js/mini-round.js` | общее на экране: путь, рыбки, реплики, поворот телефона, начало и конец раунда |
| `js/ice-slide.js`, `js/shark-tag.js` | сверху правила без страницы, ниже картинка |
| `js/mini-round-texts.js` | все слова, RU и EN |
| `js/mini-round-art.js` | собран из `../src/art/` командой `node build-art.cjs` |
| `mini-rounds.css` | вид обеих игр; `try.*` и `index.html` только для пробы |

## Как подключить к игре
```js
const stop = playIceSlide($("miniStage"), ({ fish }) => { _miniCleanup = null; /* рыбки в кошелёк */ finishMiniGame(5, "slide"); }, { lang: currentLang });
_miniCleanup = stop;   // stop() возвращает { fish, finished, seconds } и колбэк не зовёт
```
`playSharkTag` так же. Колбэк приходит один раз, после финишной сценки, сцена уже пустая. Вышел раньше: колбэка нет, значит и награды нет.

## Проверка
`node fixes/minigames-2.8/try/test.cjs` (правила), `bash fixes/minigames-2.8/try/check.sh shots` (экраны, касания, снимки), `... check.sh speed` (плавность, процессор в 6 раз медленнее). Последние две занимают `browser.lock`.
