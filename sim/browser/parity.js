require(require("path").resolve(process.argv[2]));
const R = globalThis.Rules;
function gen(seed) {
  let s = seed >>> 0, dir = 0, hold = 0, out = "";
  for (let t = 0; t < R.Ticks; t++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const r = s >>> 8;
    if (hold === 0) { dir = r % 17; hold = 5 + r % 12; }
    hold--;
    let act = 0;
    if (r % 7 === 0) act = 1 + (r >> 4) % 4;
    out += R.encode(dir, act);
  }
  return out;
}
function fp(seed, ca, cb, inA, inB, mirror) {
  const g = new R.Game(seed, ca, cb);
  let h = 0;
  for (let t = 0; t < R.Ticks; t++) {
    let [m0, a0] = t < inA.length ? R.decode(inA[t]) : [R.Still, 0];
    let [m1, a1] = t < inB.length ? R.decode(inB[t]) : [R.Still, 0];
    if (mirror && m1 !== R.Still) m1 = (m1 + 8) % 16;
    g.step(m0, a0, m1, a1);
    for (const f of g.F) h = (Math.imul(h, 31) + ((f.X + 7 * f.Y + 13 * f.Gold) >>> 0)) >>> 0;
    h = (Math.imul(h, 31) + g.NCoins + 5 * g.NPower) >>> 0;
  }
  return g.F[0].Gold + "-" + g.F[1].Gold + ":" + h;
}
let out = "";
for (let i = 0; i < 30; i++) out += fp(i * 7, i % 5, (i * 3 + 1) % 5, gen(2 * i + 1), gen(2 * i + 2), i % 2 === 1) + " ";
console.log("PARITY " + out);
function bfp(seed, ca, level, inA) {
  const g = new R.Game(seed, ca, R.BotClass[level][seed % 3]), b = new R.Bot(level, seed);
  let h = 0;
  for (let t = 0; t < R.Ticks; t++) {
    const [m0, a0] = t < inA.length ? R.decode(inA[t]) : [R.Still, 0];
    const [m1, a1] = b.act(g, 1);
    g.step(m0, a0, m1, a1);
    for (const f of g.F) h = (Math.imul(h, 31) + ((f.X + 7 * f.Y + 13 * f.Gold) >>> 0)) >>> 0;
  }
  return g.F[0].Gold + "-" + g.F[1].Gold + ":" + h;
}
let bo = "";
for (let i = 0; i < 18; i++) bo += bfp(i * 5 + 1, i % 5, i % 3, gen(100 + i)) + " ";
console.log("BOTPARITY " + bo);
