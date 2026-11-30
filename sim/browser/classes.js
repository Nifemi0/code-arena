// Class balance: the scripted players from players.js play each class against
// the Easy, Normal and Hard house bots. Prints win rate and average gold.
//   node sim/browser/classes.js web/public/play/rules.js sim/browser/players.js [seeds]
require(require("path").resolve(process.argv[2]));
const R = globalThis.Rules;
const gg = require("fs").readFileSync(require("path").resolve(process.argv[3]), "utf8");
const makeBot = (new Function("R", gg.slice(gg.indexOf("function lcg"), gg.indexOf("const LEVELS")) + "; return makeBot;"))(R);
const SEEDS = +(process.argv[4] || 24);
const players = { decent: { think: 2, idle: .04, noise: 1500, fight: .7 }, strong: { think: 1, idle: 0, noise: 300, fight: 1 } };
const NAMES = ["Hunter", "Brawler", "Coward", "Trickster", "Reader"];
for (const [pn, pl] of Object.entries(players)) {
  console.log(pn);
  for (let cls = 0; cls < 5; cls++) {
    const line = [];
    for (const level of [0, 1, 2]) {
      let w = 0, n = 0, gm = 0, gb = 0;
      for (let seed = 0; seed < SEEDS; seed++) {
        const g = new R.Game(seed, cls, R.BotClass[level][seed % 3]), b = new R.Bot(level, seed), p = makeBot(pl, 7 + seed * 13 + cls);
        for (let t = 0; t < R.Ticks; t++) { const [m0, a0] = p(g, 0, false); const [m1, a1] = b.act(g, 1); g.step(m0, a0, m1, a1); }
        n++; if (g.F[0].Gold > g.F[1].Gold) w++; gm += g.F[0].Gold; gb += g.F[1].Gold;
      }
      line.push(`${["easy", "normal", "hard"][level]} ${String(Math.round(100 * w / n)).padStart(3)}% (${(gm / n).toFixed(0)}-${(gb / n).toFixed(0)})`);
    }
    console.log("  " + NAMES[cls].padEnd(10), line.join("   "));
  }
}
