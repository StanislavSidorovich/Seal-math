// The seven-day path on the Daily screen promises coins, fish and badges ahead
// of time. What it promises for today must be what completeMission() pays, and
// the day it calls today must be the one updateStreak() arrives at.

const { createGame } = require("./harness");
const { check } = require("./lib");

const day = ago => new Date(Date.now() - ago * 86400000).toISOString().slice(0, 10);
const cases = [
  { name: "first day ever", streak: { count: 0, last: "", freezeTokens: 1 }, today: 1 },
  { name: "third day", streak: { count: 2, last: day(1), freezeTokens: 1 }, today: 3 },
  { name: "eighth day opens a new week", streak: { count: 7, last: day(1), freezeTokens: 0 }, today: 8 },
  { name: "a freeze bridges one missed day", streak: { count: 4, last: day(2), freezeTokens: 1 }, today: 5 },
  { name: "a missed day without a freeze", streak: { count: 4, last: day(2), freezeTokens: 0 }, today: 1 },
  { name: "a long break", streak: { count: 40, last: day(9), freezeTokens: 3 }, today: 1 },
];
for (const c of cases) {
  const { run } = createGame();
  run(`state.streak = { days: [], longestStreak: 0, ...${JSON.stringify(c.streak)} }; state.dailySpecial = dailySpecialName();`);
  const week = run("streakWeek()"), now = week.find(d => d.when === "today");
  check(`daily path, ${c.name}: today is day ${c.today}`, now.day === c.today, `got ${now.day}`);
  check(`daily path, ${c.name}: seven days in a row`, week.length === 7 && week.every((d, i) => d.day === week[0].day + i));
  run(`state.daily = { date: todayKey(), solved: 5, claimed: false };
       trip = { active: true, world: 0, mission: 0, solved: 5, needed: 5, correct: 5, daily: true, mistakes: 1, stormIntensity: 100, combo: 0 };`);
  const before = run("({ coins: state.coins, fish: state.fish })");
  run("var _shown = null; showReward = (a, b, r, extra) => { _shown = extra; }; completeMission();");
  const got = run("({ coins: state.coins, fish: state.fish, count: state.streak.count, badges: state.achievements })");
  const plain = createGame();
  plain.run(`trip = { active: true, world: 0, mission: 0, solved: 5, needed: 5, correct: 5, daily: true, mistakes: 1, stormIntensity: 100, combo: 0 };
       state.daily = { date: todayKey(), solved: 5, claimed: true }; showReward = () => {};`);
  const p0 = plain.run("({ coins: state.coins, fish: state.fish })");
  plain.run("completeMission();");
  const p1 = plain.run("({ coins: state.coins, fish: state.fish })");
  check(`daily path, ${c.name}: coins as promised`, got.coins - before.coins - (p1.coins - p0.coins) === now.coins, `${got.coins - before.coins} - ${p1.coins - p0.coins} vs ${now.coins}`);
  check(`daily path, ${c.name}: fish as promised`, got.fish - before.fish - (p1.fish - p0.fish) === now.fish);
  check(`daily path, ${c.name}: the streak lands on that day`, got.count === c.today, `got ${got.count}`);
  if (now.badge !== null) check(`daily path, ${c.name}: badge as promised`, got.badges.includes(now.badge));
  check(`daily path, ${c.name}: afterwards today is done`, run("streakWeek().find(d => d.when === 'today').done") === true);
}
