// Balance check for move recipes: does any recipe that fits the budget beat
// the five built-in specials?
//   node sim/browser/recipes.js web/public/play/rules.js [samples]
// A decent and a strong scripted player (from players.js) play side A against
// the Hard bot, the ranked opponent, with each built-in special and with
// recipes drawn at random at their cheapest cooldown, plus hand-made ones.
require(require("path").resolve(process.argv[2]));
const R = globalThis.Rules;
const SAMPLES = +(process.argv[3] || 400);

function lcg(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216; }; }

// whether pressing the special now does something useful
function pays(g, s, dir, rnd) {
  const me = g.F[s], o = g.F[1 - s], dd = (me.X - o.X) ** 2 + (me.Y - o.Y) ** 2;
  const rec = g.Move[s];
  if (!rec) switch (me.Class) {
    case R.Hunter: return dd <= R.Long * R.Long && o.Gold > 0 && g.clear(me, o);
    case R.Brawler: case R.Trickster: return dd <= R.Melee * R.Melee && o.Gold > 0;
    case R.Coward: return dir !== R.Still && rnd() < .3;
    case R.Reader: return g.nearestCoin(me, R.Magnet) >= 0;
  }
  const inR = (r) => dd <= R.reach[r] * R.reach[r] && (r === 1 || g.clear(me, o));
  for (const e of rec.Fx) switch (e.Kind) {
    case "S": if (o.Gold > 0 && inR(e.B)) return true; break;
    case "T": case "K": if (o.Gold > 0 && inR(e.B) && dd <= R.Melee * R.Melee * 2) return true; break;
    case "P": if (g.nearestCoin(me, e.B) >= 0) return true; break;
    case "H": if (!me.Shield && dd < 3000 * 3000) return true; break;
    case "I": if (me.Gold > 0 && dd < 2000 * 2000) return true; break;
    case "D":
      if (e.B === R.DashCoin && g.nearestCoin(me, 2) < 0 && g.NCoins > 0) return true;
      if (e.B === R.DashSteer && dir !== R.Still && rnd() < .3) return true;
      if (e.B === R.DashRival && o.Gold > 0 && dd < (e.A * 500 + R.Melee) ** 2 && dd > R.Melee * R.Melee) return true;
      if (e.B === R.DashAway && me.Gold > 0 && dd < 2000 * 2000) return true;
      break;
  }
  return false;
}

// the players from players.js (decent and strong), with pays() above for the special
const LEVELS = { decent: { think: 2, idle: .04, noise: 1500, fight: .7 }, strong: { think: 1, idle: 0, noise: 300, fight: 1 } };
function makePlayer(lv, seed) {
  const rnd = lcg(seed);
  let dir = R.Still, wait = 0, stuck = 0, lastX = 0, lastY = 0, side = 0;
  return function (g, s) {
    const me = g.F[s], o = g.F[1 - s], t = g.T;
    let act = R.None;
    if (wait > 0) wait--;
    else {
      wait = lv.think;
      if (rnd() < lv.idle) dir = R.Still;
      else {
        let best = -1, bv = Infinity;
        for (let c = 0; c < R.Cells; c++) {
          const v = g.Coin[c]; if (!v) continue;
          const cx = (c % R.Size) * R.U + 500, cy = ((c / R.Size) | 0) * R.U + 500;
          const score = Math.hypot(cx - me.X, cy - me.Y) - .35 * Math.hypot(cx - o.X, cy - o.Y) - (v > 1 ? 4000 : 0) + rnd() * lv.noise;
          if (score < bv) { bv = score; best = c; }
        }
        let tx = o.X, ty = o.Y;
        // a coin lying close (one knocked loose, say) beats chasing the rival
        const loose = best >= 0 && Math.hypot((best % R.Size) * R.U + 500 - me.X, ((best / R.Size) | 0) * R.U + 500 - me.Y) < 1800;
        const chase = !loose && o.Gold > 0 && Math.hypot(o.X - me.X, o.Y - me.Y) < 2500 && rnd() < lv.fight;
        if (!chase && best >= 0) { tx = (best % R.Size) * R.U + 500; ty = ((best / R.Size) | 0) * R.U + 500; }
        dir = R.dirOf((tx - me.X) / 1000, (ty - me.Y) / 1000);
        if (stuck > 2) { dir = (dir + (side ? 4 : 12)) % 16; stuck = 0; side ^= 1; wait = 4; }
      }
    }
    if (dir !== R.Still && Math.abs(me.X - lastX) + Math.abs(me.Y - lastY) < 60) stuck++; else stuck = 0;
    lastX = me.X; lastY = me.Y;
    const dd = (me.X - o.X) ** 2 + (me.Y - o.Y) ** 2;
    if (rnd() < lv.fight) {
      if (t >= me.CD && pays(g, s, dir, rnd)) act = R.Special;
      else if (dd <= R.Melee * R.Melee && o.Gold > 0 && t >= me.AtkCD) act = R.Attack;
      else if (dd <= (R.Melee + 300) ** 2 && me.Gold > o.Gold && rnd() < .3 && t >= me.BlockCD) act = R.Block;
    }
    return [dir, act];
  };
}

// Against the Hard bot, the ranked opponent: win rate and average gold margin
// over SEEDS seeds for each of the two players. Only the special changes.
// (Bot-against-bot head to head was tried and dropped: these scripted players
// snowball, so one early steal decides a match and the numbers are noise.)
const SEEDS = 24;
function vsHard(cls, rec) {
  let w = 0, m = 0, n = 0;
  for (const lv of Object.values(LEVELS)) for (let seed = 0; seed < SEEDS; seed++) {
    const g = new R.Game(seed, cls, R.BotClass[R.Hard][seed % 3]), b = new R.Bot(R.Hard, seed), p = makePlayer(lv, 7 + seed * 13 + cls);
    g.equip(0, rec);
    for (let t = 0; t < R.Ticks; t++) { const [m0, a0] = p(g, 0); const [m1, a1] = b.act(g, 1); g.step(m0, a0, m1, a1); }
    if (g.F[0].Gold > g.F[1].Gold) w++;
    m += g.F[0].Gold - g.F[1].Gold; n++;
  }
  return { win: w / n, margin: m / n };
}

const NAMES = ["Hunter", "Brawler", "Coward", "Trickster", "Reader"];
const fmt = (x) => (100 * x).toFixed(0).padStart(3) + "%";
const rows = [];
for (let c = 0; c < 5; c++) rows.push({ name: NAMES[c], ...vsHard(c, null) });
const builtBest = Math.max(...rows.map((r) => r.win));
const builtMargin = Math.max(...rows.map((r) => r.margin));

// random recipes at their cheapest cooldown
const rnd = lcg(12345), kinds = Object.keys(R.fxLimits);
const cands = new Set([
  "Sniper/44/S15K25", "Haymaker/78/S21K91T41", "Magnet/40/P24", "Flee/50/D82I70",
  "Pickpocket/20/S11", "Long Pull/24/P15", "Coin Dash/36/D82", "Grab/20/P12", "Pull3/72/P35",
  "Thief/40/S13", "Reach/34/S14", "Zap/24/T41", "Shield/20/H00", "Ward/38/H00I90",
  "Lunge/46/D81S12", "Dash Grab/44/D82P11", "Tank/38/S11T21", "Ranger/48/S15P11",
]);
while (cands.size < SAMPLES) {
  const n = 1 + Math.floor(rnd() * 3), fx = [];
  const ks = kinds.slice().sort(() => rnd() - .5).slice(0, n);
  for (const k of ks) {
    const [al, ah, bl, bh] = R.fxLimits[k];
    fx.push(k + (al + Math.floor(rnd() * (ah - al + 1))) + (bl + Math.floor(rnd() * (bh - bl + 1))));
  }
  const r = { Name: "R", CD: 20, Fx: fx.map((s) => ({ Kind: s[0], A: +s[1], B: +s[2] })) };
  const cd = R.recipeCost(r);
  if (cd <= R.MaxCD) cands.add("R/" + cd + "/" + fx.join(""));
}
const res = [];
const atCost = (s) => { // hand-made ones are moved to their cheapest cooldown
  const [n, , fx] = s.split("/"), r = { Name: n, CD: 0, Fx: fx.match(/.../g).map((e) => ({ Kind: e[0], A: +e[1], B: +e[2] })) };
  return n + "/" + R.recipeCost(r) + "/" + fx;
};
for (const s0 of cands) {
  const s = atCost(s0), rec = R.mustRecipe(s);
  res.push({ name: s, ...vsHard(0, rec) });
}
res.sort((a, b) => b.win - a.win || b.margin - a.margin);
const line = (r) => console.log(r.name.padEnd(24), fmt(r.win), r.margin.toFixed(1).padStart(6));
console.log("built-in specials (decent and strong player, " + 2 * SEEDS + " matches vs Hard): win, gold margin");
rows.forEach(line);
console.log("\nbest of " + res.length + " recipes at their cheapest cooldown:");
res.slice(0, 15).forEach(line);
console.log("\nhand-made:");
res.filter((r) => !r.name.startsWith("R/")).forEach(line);
const over = res.filter((r) => r.win > builtBest + .1 || r.margin > builtMargin + 3);
console.log(`\n${over.length} recipes clearly beat the best built-in (win > ${fmt(builtBest + .1)} or margin > ${(builtMargin + 3).toFixed(1)})`);
