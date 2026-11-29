require(require("path").resolve(process.argv[2]));
const R = globalThis.Rules;
const gg = require("fs").readFileSync(require("path").resolve(process.argv[3]), "utf8");
// reuse ghostgen's float player bot
const makeBot = (new Function("R", gg.slice(gg.indexOf("function lcg"), gg.indexOf("const LEVELS")) + "; return makeBot;"))(R);
const players = { weak: { think: 4, idle: .15, noise: 3000, fight: .4 }, decent: { think: 2, idle: .04, noise: 1500, fight: .7 }, strong: { think: 1, idle: 0, noise: 300, fight: 1 } };
for (const [pn, pl] of Object.entries(players)) {
  const line = [];
  for (const level of [0, 1, 2]) {
    let w = 0, n = 0, gm = 0, gb = 0;
    for (let seed = 0; seed < 12; seed++) for (let cls = 0; cls < 5; cls++) {
      const g = new R.Game(seed, cls, R.BotClass[level][seed % 3]), b = new R.Bot(level, seed), p = makeBot(pl, 7 + seed * 13 + cls);
      let inA = "";
      for (let t = 0; t < R.Ticks; t++) { const [m0, a0] = p(g, 0, false); const [m1, a1] = b.act(g, 1); inA += R.encode(m0, a0); g.step(m0, a0, m1, a1); }
      const [a, bb] = R.versus(seed, cls, level, inA);
      if (a !== g.F[0].Gold || bb !== g.F[1].Gold) throw new Error("versus mismatch");
      n++; if (a > bb) w++; gm += a; gb += bb;
    }
    line.push(`${["easy", "normal", "hard"][level]} ${Math.round(100 * w / n)}% (${(gm / n).toFixed(0)}-${(gb / n).toFixed(0)})`);
  }
  console.log(pn.padEnd(7), line.join("   "));
}
