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
// move recipes: same list and matches as TestParityMoves in parity_test.gno
const recipeChecks = [
  "Blink Thief/84/D82S11", "Haymaker/150/S21K91T41", "Sniper/54/S15K25", "Magnet/40/P24",
  "Turtle/147/H00I90", "Bully/90/D41T53K94", "Grab Dash/33/P11D62", "Flee/36/D83",
  "A/32/S11", "Rush-in/50/D71I30", "O'Hare/150/S22P13T21", "Z/200/P35", "Pick/20/P11",
  "A/20/S11", "A/31/S11", "Sniper/53/S15K25", "", "x", "A/20/", "A/020/S11", "A/19/H00", "A/201/H00", " A/20/H00", "A /20/H00", "A/20/H01",
  "A/20/S11S11", "A/20/Q11", "A/20/S1", "A/99/S11H00I90K11", "A|B/20/H00", "A/30/S12H00",
  "Thief Lord/200/S35", "ABCDEFGHIJKLMNOPQ/20/H00", "A/20/D80", "A/20/D90", "A/20/S01", "A/20/S16",
  "A/20/I91", "A/20/T05", "A/20/K95", "A/2x/H00", "A/20/H00/", "A/20/h00",
];
let rl = "";
const rs = [];
for (const s of recipeChecks) {
  const { r } = R.parseRecipe(s);
  if (!r) { rl += "x "; continue; }
  rs.push(r);
  rl += R.recipeString(r) + "=" + R.recipeCost(r) + " ";
}
console.log("RECIPES " + rl);
function mfp(seed, ca, cb, inA, inB, mirror, ra, rb) {
  const g = new R.Game(seed, ca, cb);
  g.equip(0, ra); g.equip(1, rb);
  let h = 0;
  for (let t = 0; t < R.Ticks; t++) {
    let [m0, a0] = t < inA.length ? R.decode(inA[t]) : [R.Still, 0];
    let [m1, a1] = t < inB.length ? R.decode(inB[t]) : [R.Still, 0];
    if (mirror && m1 !== R.Still) m1 = (m1 + 8) % 16;
    g.step(m0, a0, m1, a1);
    for (const f of g.F) h = (Math.imul(h, 31) + ((f.X + 7 * f.Y + 13 * f.Gold + 17 * f.StunT + 19 * f.InvT) >>> 0)) >>> 0;
    h = (Math.imul(h, 31) + g.NCoins + 5 * g.NPower) >>> 0;
  }
  return g.F[0].Gold + "-" + g.F[1].Gold + ":" + h;
}
let mo = "";
for (let i = 0; i < 22; i++) {
  const ra = rs[i % rs.length], rb = i % 4 === 0 ? null : rs[(i * 3 + 1) % rs.length];
  mo += mfp(i * 11 + 3, i % 5, (i * 2 + 3) % 5, gen(300 + 2 * i), gen(301 + 2 * i), i % 2 === 1, ra, rb) + " ";
}
console.log("MOVES " + mo);
let mb = "";
for (let i = 0; i < 11; i++) {
  const [a, b] = R.versusMove(i * 13 + 2, i % 5, i % 3, gen(400 + i), R.recipeString(rs[i % rs.length]));
  mb += a + "-" + b + " ";
}
console.log("MOVEBOT " + mb);
// bot profiles: same list and matches as TestParityProfiles in parity_test.gno
const profileChecks = [
  "c1t3i1f6j8r6a7b2s5d4k0", "c0t3i0f9j9r8a9b9s9d9k5", "c4t9i9f0j0r1a0b0s0d0k0", "c2t4i2f1j5r4a3b6s9d8k3",
  "c3t3i0f7j2r8a9b1s7d2k1", "c0t5i4f3j9r3a5b5s5d5k2", "c1t3i0f0j0r8a0b0s0d0k0",
  "", "c5t3i1f6j8r6a7b2s5d4k0", "c1t1i1f6j8r6a7b2s5d4k0", "c1t2i1f6j8r6a7b2s5d4k0", "c1t3i1f6j8r9a7b2s5d4k0", "c1t3i1f6j8r0a7b2s5d4k0",
  "c1t3i1f6j8r6a7b2s5d4k6", "c1t3i1f6j8r6a7b2s5d4k", "c1t3i1f6j8r6a7b2s5d4k00", "t3c1i1f6j8r6a7b2s5d4k0",
  "C1t3i1f6j8r6a7b2s5d4k0", "c1t3i1f6j8r6a7b2s5d4kx", "c1t3i1f6j8r6a7b2s5d4k/", "c1t3 i1f6j8r6a7b2s5d4k0",
];
function pfp(seed, ca, p, inA) {
  const g = new R.Game(seed, ca, p.Class), b = new R.ProfileBot(p, seed);
  let h = 0;
  for (let t = 0; t < R.Ticks; t++) {
    const [m0, a0] = t < inA.length ? R.decode(inA[t]) : [R.Still, 0];
    const [m1, a1] = b.act(g, 1);
    g.step(m0, a0, m1, a1);
    for (const f of g.F) h = (Math.imul(h, 31) + ((f.X + 7 * f.Y + 13 * f.Gold + 17 * f.StunT + 19 * f.InvT) >>> 0)) >>> 0;
  }
  return g.F[0].Gold + "-" + g.F[1].Gold + ":" + h;
}
let po = "";
const ps = [];
for (const s of profileChecks) {
  const { p } = R.parseProfile(s);
  if (!p) { po += "x "; continue; }
  ps.push(p);
  po += R.profileString(p) + " ";
}
for (let i = 0; i < 14; i++) po += pfp(i * 17 + 4, i % 5, ps[i % ps.length], gen(500 + i)) + " ";
const [pa, pb] = R.versusProfile(9, 2, R.profileString(ps[0]), gen(600));
console.log("PROFILEBOT " + po + pa + "-" + pb);
// smart plans: same list and rounds as TestParityPlans in parity_test.gno
const planChecks = [
  "collect 120; chase 60; if near 1.4: attack; auto 60",
  "run NE 20; goto 7,7; collect 100; if near 5: special; flee 30",
  "chase 40; attack; block; special; dodge; wait 5; chase 40; if near 2 attack",
  "auto 300",
  "goto (12,2) 80; goto 2, 12; collect 300",
  "RUN se 10\nWAIT 3\nCollect 50;if NEAR 3.5 : Special",
  "flee 100; run 5 20; collect 120",
  "",
  "chase 30; if near 1.4: attack; chase 10; if near 1.4: attack; chase 10; if near 1.4: attack; collect 200",
  "goto 0,14; goto 14,0; goto 7,3; dodge; collect 150",
  "run N", "run X 5", "run 16 5", "wait 0", "wait 301", "attack 3", "goto 15,3", "goto 3", "if far 2: attack",
  "if near 0: attack", "if near 1.45: attack", "if near 2: jump", "fly 3", "collect", "chase -3", "run N 5 ; ; dance",
  "caf\u00e9 3", "if near 2:", "goto 3,4 0",
  "guard on; auto 50; guard off; collect 40", "guard on; collect 240", "chase 60; guard on; if near 1.45: attack; chase 60; collect 100",
  "strike on; collect 100; strike off; chase 40; special", "behind 2: strike on; ahead 3: guard on; collect 200", "strike on; guard on; chase 100",
  "ahead 2: ahead 3: attack", "ahead 0: attack", "behind 3 attack", "ahead 100: wait 1", "ahead 2: fly 3", "auto 30; auto 31", "auto 30; wait 10; auto 30",
  "strike", "strike up", "behind 1: if near 2: special; chase 50; strike on; chase 120", "ahead 1: auto 60; behind 1: chase 80; strike on; collect 150",
  "guard", "guard maybe", "if near 1.456: attack", "if near 0.05: attack",
  "wait 1;".repeat(72),
];
function plfp(seed, ca, cb, pa, pb, i) {
  const g = new R.Game(seed, ca, cb);
  g.End = 240;
  const a = R.parsePlan(pa).plan, b = i % 2 === 0 ? R.parsePlan(pb).plan : null, bot = b ? null : new R.Bot(i % 3, seed);
  let h = 0;
  while (!g.over) {
    const [m0, a0] = a.next(g, 0);
    const [m1, a1] = b ? b.next(g, 1) : bot.act(g, 1);
    g.step(m0, a0, m1, a1);
    for (const f of g.F) h = (Math.imul(h, 31) + ((f.X + 7 * f.Y + 13 * f.Gold + 17 * f.StunT + 19 * m0 + 23 * a0) >>> 0)) >>> 0;
    h = (Math.imul(h, 31) + g.NCoins) >>> 0;
  }
  return g.F[0].Gold + "-" + g.F[1].Gold + ":" + (a.done ? 1 : 0) + ":" + h;
}
let pl = "";
const okPlans = [];
for (const s of planChecks) {
  const { error } = R.parsePlan(s);
  if (error) { pl += "[" + error + "] "; continue; }
  okPlans.push(s);
  pl += "ok ";
}
for (let i = 0; i < 16; i++) pl += plfp(i * 19 + 5, i % 5, (i * 2 + 1) % 5, okPlans[i % okPlans.length], okPlans[(i + 3) % okPlans.length], i) + " ";
console.log("PLANS " + pl);
