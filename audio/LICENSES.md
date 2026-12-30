# Звуки и их лицензии

## Файлы в audio/sfx/

Все из набора **Interface Sounds (1.0)**, автор **Kenney** (www.kenney.nl),
лицензия **CC0 1.0** (http://creativecommons.org/publicdomain/zero/1.0/).
Источник: https://kenney.nl/assets/interface-sounds, скачано 30.12.2026.
Текст лицензии из архива: `audio/sfx/KENNEY-LICENSE.txt`.

Изменения: переделаны из OGG в WAV (моно, 44,1 кГц, 16 бит), потому что Safari
плохо играет OGG, а WAV играют все браузеры и Android WebView.

| Файл | Был в наборе | Автор | Лицензия | Где звучит |
| --- | --- | --- | --- | --- |
| correct-1.wav | confirmation_001.ogg | Kenney | CC0 1.0 | верный ответ |
| correct-2.wav | confirmation_002.ogg | Kenney | CC0 1.0 | верный ответ |
| correct-3.wav | confirmation_004.ogg | Kenney | CC0 1.0 | верный ответ |
| coin.wav | glass_001.ogg | Kenney | CC0 1.0 | монета |
| tap.wav | select_002.ogg | Kenney | CC0 1.0 | касание |
| fish-1.wav | drop_002.ogg | Kenney | CC0 1.0 | рыбка |
| fish-2.wav | drop_004.ogg | Kenney | CC0 1.0 | рыбка |

## Фоновая музыка в audio/music/

Обе мелодии под **CC0 1.0** (http://creativecommons.org/publicdomain/zero/1.0/),
скачаны с opengameart.org 30.12.2026. Указывать авторов CC0 не требует, но они
названы в игре (About → Credits). Оригиналы лежат вне репозитория, в
`fixes/music/`.

| Файл | Название | Автор | Источник | Где звучит |
| --- | --- | --- | --- | --- |
| peaceful.mp3 | Peaceful theme | pebonius | https://opengameart.org/node/156541 | карта, город, альбом, магазин, школа и другие спокойные экраны; мини-игры (тише) |
| underwater.mp3 | Underwater theme | Cleyton Kauffman | https://opengameart.org/content/underwater-theme | миссия (вдвое тише) |

Изменения: сведены в моно, 32 кГц, MP3 (56 и 48 кбит/с); срезан резкий верх
(после 3,5 кГц тише, выше 8,5 кГц убрано); громкие аккорды приглушены медленным
выравниванием; обе приведены к −20 LUFS; у Peaceful убрано затухание в конце и
конец плавно (4 с) перетекает в начало, у Underwater стык сглажен за 0,05 с.
В начале и в конце файла добавлено по полсекунды повтора петли, чтобы MP3
повторялся без паузы (границы петли заданы в `js/audio.js`).

## Звуки, созданные кодом

Ошибка, награда, новый уровень, постройка, победа и крышка ящика
синтезируются в `js/sound-engine.js`. Это код проекта, чужих материалов в нём нет.
