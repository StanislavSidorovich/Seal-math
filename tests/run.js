// Zero-dependency test entry point: `npm test` → `node tests/run.js`.
// Each *.test.js runs its assertions at require-time against the real scripts
// loaded in a vm (see harness.js). We collect one shared pass/fail tally and
// exit non-zero if anything failed, so the suite is CI-friendly.

const lib = require("./lib");

console.log("Running Arctic Math Rescue test suite...\n");

require("./files.test");
require("./generators.test");
require("./explain.test");
require("./i18n.test");
require("./seal-rig.test");
require("./seal-trip.test");
require("./release26.test");
require("./friends.test");
require("./daily-path.test");
require("./surprise.test");
require("./minigames.test");
require("./minigames-art.test");
require("./mini-rounds.test");
require("./bottom-nav.test");
require("./mini-pick.test");
require("./saves.test");
const later = require("./sw.test");   // this one and audio are asynchronous
const sound = require("./audio.test");
require("./fishbay.test");
const move = require("./move.test");
const voice = require("./voice.test");

Promise.all([
  voice.catch(e => lib.check("voice.test.js runs to its end", false, e.stack)),
  move.catch(e => lib.check("move.test.js runs to its end", false, e.stack)),
  later.catch(e => lib.check("sw.test.js runs to its end", false, e.stack)),
  sound.catch(e => lib.check("audio.test.js runs to its end", false, e.stack)),
]).then(() => {
  const { pass, fail } = lib.counts;
  console.log(`\n─────────────────────────────────────`);
  console.log(`TOTAL: ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
});
