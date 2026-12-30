// The two second friends (worlds[].bonusAnimal): all ten can be brought home,
// a friend comes once, and a save that already earned one gets it on load.

const { createGame, makeElement } = require("./harness");
const { check } = require("./lib");

function boot(lang = "ru") {
  const g = createGame();
  const elements = {};
  g.documentStub.getElementById = id => elements[id] || (elements[id] = makeElement());
  g.run(`profiles = [{ id:"p", name:"A", state: defaultState() }]; activeProfileId = "p"; state = profiles[0].state;
         currentLang = "${lang}";`);
  return { ...g, elements };
}
const WIN = daily => `startMission(${daily}); for (let i = 0; i < trip.needed; i++) { trip.solved++; trip.correct++; gainRewards(); } completeMission();`;
const cards = g => (g.elements.rewardText.innerHTML.match(/class="rescue-card"/g) || []).length;

// ── 1. The whole campaign, mission by mission ───────────────────────────────
for (const lang of ["ru", "en"]) {
  const g = boot(lang);
  const arrived = [];
  for (let w = 0; w < 8; w++) {
    g.run(`selectedWorld = ${w}; state.unlockedWorld = Math.max(state.unlockedWorld, ${w});`);
    for (let m = 1; m <= 5; m++) {
      const had = g.run("state.animals.length");
      g.run(WIN(false));
      g.run("state.animals.slice(" + had + ")").forEach(id => arrived.push(`${id}@${w}.${m}`));
      if ((w === 5 || w === 6) && m === 5) {
        const id = w === 5 ? 4 : 7;
        const name = lang === "ru" ? (id === 4 ? "Уолли" : "Фрост") : (id === 4 ? "Wally" : "Frost");
        check(`${lang}: the win window shows ${name}`, cards(g) === 1
          && g.elements.rewardTitle.textContent.startsWith(name)
          && g.elements.rewardText.innerHTML.includes(name), g.elements.rewardTitle.textContent);
      }
    }
  }
  check(`${lang}: each friend at its mission`, arrived.join() === "1@0.2,0@1.2,5@2.2,2@3.2,9@4.2,3@5.2,4@5.5,6@6.2,7@6.5,8@7.2", arrived.join());
  check(`${lang}: ten friends of ten`, g.run("state.animals.length === 10 && new Set(state.animals).size === 10"));
  for (const title of ["Animal Hero", "Guardian of the Arctic"]) {
    check(`${lang}: «${title}» opens`, g.run(`state.achievements.includes(achievementNames.indexOf("${title}"))`));
  }
  g.run("selectedWorld = 5;" + WIN(false));
  check(`${lang}: a replay brings nobody twice`, g.run("state.animals.length") === 10 && cards(g) === 0);
  g.run("renderAlbum();");
  check(`${lang}: the album has no locked card`, !g.elements.albumGrid.innerHTML.includes("locked"));
}

// ── 2. The daily task and practice bring no second friend ───────────────────
{
  const g = boot();
  g.run(`selectedWorld = 5; state.unlockedWorld = 5; state.missions.w5 = 4; state.animals = [3];
         state.daily = { date: todayKey(), solved: 0, claimed: false };`);
  g.run(WIN(true));
  check("daily task: no second friend", !g.run("state.animals.includes(4)") && g.run("state.missions.w5") === 4);
  g.run(`selectedWorld = 5; startMission(false); trip.practice = true; trip.solved = trip.needed; completeMission();`);
  check("practice: no second friend", !g.run("state.animals.includes(4)"));
}

// ── 3. Where to look: the locked card and the island panel ──────────────────
{
  const g = boot();
  g.run("state.animals = []; renderAlbum(); selectedWorld = 6; renderQuest();");
  const html = g.elements.albumGrid.innerHTML;
  check("album: says where Wally and Frost are", html.includes("Полярной академии") && html.includes("Северного королевства"));
  check("quest panel: a second friend is announced", g.elements.nextRewardText.textContent.includes("ещё один друг"));
  g.run("state.animals = [7]; renderQuest();");
  check("quest panel: silent once he is home", !g.elements.nextRewardText.textContent.includes("ещё один друг"));
  g.run("selectedWorld = 0; renderQuest();");
  check("quest panel: silent on the other islands", !g.elements.nextRewardText.textContent.includes("ещё один друг"));
}

// ── 4. A save that finished these islands before ────────────────────────────
{
  const g = boot();
  const load = s => g.run(`loadProfileState({ state: ${JSON.stringify(s)} })`);
  const old = { saveVersion: 1, animals: [1, 0, 3, 6], missions: { w0: 5, w5: 5, w6: 5 } };
  const once = load(old);
  check("old save: both friends on load", once.animals.join() === "1,0,3,6,4,7", once.animals.join());
  check("old save: loading again adds nobody", load(once).animals.join() === once.animals.join());
  check("old save: four missions are not enough", load({ animals: [3], missions: { w5: 4, w6: "4" } }).animals.join() === "3");
  check("old save: a player card counts them before opening", g.run(`bonusFriendsDue(${JSON.stringify(old)}).length`) === 2);
  check("old save: a broken card is harmless", g.run("bonusFriendsDue(undefined).length + bonusFriendsDue({ animals: 5, missions: null }).length") === 0);
  g.elements.saveBox = makeElement();
  g.elements.saveBox.value = JSON.stringify(old);
  g.elements.rewardModal = makeElement(); g.elements.rewardModal.hidden = true;
  g.run("importProgress();");
  check("import: both friends, no reward window", g.run("state.animals.length") === 6 && g.elements.rewardModal.hidden === true);
}
