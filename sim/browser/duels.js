// Class against class: the same player plays both sides, so only the classes
// differ. Each pairing is played from both corners on every seed. Prints the
// row class's win rate against each column class, and how much of the gold
// knocked loose by hits the victim's side took back with a magnet or pull.
//   node sim/browser/duels.js web/public/play/rules.js sim/browser/players.js [seeds] [player]
// player: strong (scripted, default), decent, or hard (the Hard house bot)
require(require("path").resolve(process.argv[2]));
const R = globalThis.Rules;
const gg = require("fs").readFileSync(require("path").resolve(process.argv[3]), "utf8");
const makeBot = (new Function("R", gg.slice(gg.indexOf("function lcg"), gg.indexOf("const LEVELS")) + "; return makeBot;"))(R);
const SEEDS = +(process.argv[4] || 24);
const WHO = process.argv[5] || "strong";
const PL = { decent: { think: 2, idle: .04, noise: 1500, fight: .7 }, strong: { think: 1, idle: 0, noise: 300, fight: 1 } };
const NAMES = ["Hunter", "Brawler", "Coward", "Trickster", "Reader"];

function player(side, seed, cls) {
  if (WHO === "hard") { const b = new R.Bot(R.Hard, seed * 7 + side); return (g) => b.act(g, side); }
  const p = makeBot(PL[WHO], 7 + seed * 13 + cls * 3 + side);
  return (g) => p(g, side, false);
}

// returns [gold of side 0, gold of side 1]
function duel(seed, c0, c1) {
  const g = new R.Game(seed, c0, c1), p0 = player(0, seed, c0), p1 = player(1, seed, c1);
  for (let t = 0; t < R.Ticks; t++) { const [m0, a0] = p0(g); const [m1, a1] = p1(g); g.step(m0, a0, m1, a1); }
  return [g.F[0].Gold, g.F[1].Gold];
}

const win = [...Array(5)].map(() => Array(5).fill(0));
const margin = [...Array(5)].map(() => Array(5).fill(0));
for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) {
  if (a === b) continue;
  let w = 0, n = 0, m = 0;
  for (let seed = 0; seed < SEEDS; seed++) {
    const [x, y] = duel(seed, a, b); n++; m += x - y; if (x > y) w++; else if (x === y) w += .5;
    const [u, v] = duel(seed, b, a); n++; m += v - u; if (v > u) w++; else if (v === u) w += .5;
  }
  win[a][b] = Math.round(100 * w / n); margin[a][b] = m / n;
}
console.log(`${WHO} player on both sides, ${SEEDS} seeds x 2 corners. Row class win % (avg gold margin) vs column class:`);
console.log("".padEnd(11) + NAMES.map((n) => n.padStart(14)).join("") + "   overall");
for (let a = 0; a < 5; a++) {
  let tot = 0;
  const cells = NAMES.map((_, b) => { if (a === b) return "-".padStart(14); tot += win[a][b]; return `${win[a][b]}% (${margin[a][b] >= 0 ? "+" : ""}${margin[a][b].toFixed(1)})`.padStart(14); });
  console.log(NAMES[a].padEnd(11) + cells.join("") + `   ${(tot / 4).toFixed(0)}%`);
}
