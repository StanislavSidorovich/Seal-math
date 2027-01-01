# Takes the shared browser lock (games/_work/browser.lock), waits WAIT x 2 seconds (50 by default), always gives it back.
cd "$(dirname "$0")/../../.."
for i in $(seq ${WAIT:-50}); do mkdir ../browser.lock 2>/dev/null && { trap 'rmdir ../browser.lock' EXIT; node fixes/minigames-2.8/final/check.cjs "$@"; exit; }; sleep 2; done
echo "замок занят"; exit 1
