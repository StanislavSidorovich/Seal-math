# Снимки под общим замком браузера (games/_work/browser.lock); ждёт до 100 секунд.
cd "$(dirname "$0")/../../.."
for i in $(seq 50); do mkdir ../browser.lock 2>/dev/null && { trap 'rmdir ../browser.lock' EXIT; node fixes/minigames-2.8/src/shoot.cjs "$@"; exit; }; sleep 2; done
echo "замок занят"; exit 1
