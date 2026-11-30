// Records the house ghosts and checks how hard each level is to beat.
// node ghostgen.js <rules.js> [out.json]
require(process.argv[2]);
const R = globalThis.Rules;
const fs = require("fs");

function lcg(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216; }; }

// A bot that plays one side. lv: { think, idle, noise, fight }
function makeBot(lv, seed) {
  const rnd = lcg(seed);
  let target = -1, dir = R.Still, wait = 0, stuck = 0, lastX = 0, lastY = 0, side = 0;
  return function (g, s, mirrorDirs) {
    const me = g.F[s], o = g.F[1 - s], t = g.T;
    let act = R.None;
    if (wait > 0) wait--;
    else {
      wait = lv.think;
      if (rnd() < lv.idle) { dir = R.Still; target = -1; }
      else {
        // pick a coin: near ones first, the jackpot is worth a detour, noise for the weaker levels
        let best = -1, bv = Infinity;
        for (let c = 0; c < R.Cells; c++) {
          const v = g.Coin[c]; if (!v) continue;
          const cx = (c % R.Size) * R.U + 500, cy = ((c / R.Size) | 0) * R.U + 500;
          const dm = Math.hypot(cx - me.X, cy - me.Y), dn = Math.hypot(cx - o.X, cy - o.Y);
          const score = dm - .35 * dn - (v > 1 ? 4000 : 0) + rnd() * lv.noise;
          if (score < bv) { bv = score; best = c; }
        }
        target = best;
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
    // buttons
    const dd = (me.X - o.X) ** 2 + (me.Y - o.Y) ** 2;
    if (rnd() < lv.fight) {
      const ready = t >= me.CD;
      let pays = false;
      if (ready) switch (me.Class) {
        case R.Hunter: pays = dd <= R.Long * R.Long && o.Gold > 0 && g.clear(me, o); break;
        case R.Brawler: case R.Trickster: pays = dd <= R.Melee * R.Melee && o.Gold > 0; break;
        case R.Coward: pays = dir !== R.Still && rnd() < .3; break;
        case R.Reader: pays = g.nearestCoin(me, R.Magnet) >= 0; break;
      }
      if (pays) act = R.Special;
      else if (dd <= R.Melee * R.Melee && o.Gold > 0 && t >= me.AtkCD) act = R.Attack;
      else if (dd <= (R.Melee + 300) ** 2 && me.Gold > o.Gold && rnd() < .3 && t >= me.BlockCD) act = R.Block;
    }
    let m = dir;
    if (mirrorDirs && m !== R.Still) m = (m + 8) % 16; // a ghost recorded from corner A, steering from B
    return [m, act];
  };
}

const LEVELS = {
  easy: { think: 5, idle: .3, noise: 6000, fight: .25 },
  normal: { think: 2, idle: .06, noise: 2500, fight: .6 },
  hard: { think: 1, idle: 0, noise: 300, fight: 1 },
};
const PLAYER = { think: 2, idle: .04, noise: 1500, fight: .7 }; // stand-in for a decent human

// record a ghost: the bot plays side A against a shadow opponent
function record(seed, cls, lv, botSeed) {
  const g = new R.Game(seed, cls, (cls + 2) % 5);
  const me = makeBot(lv, botSeed), shadow = makeBot(LEVELS.normal, botSeed + 99);
  let out = "";
  for (let t = 0; t < R.Ticks; t++) {
    const [m0, a0] = me(g, 0, false), [m1, a1] = shadow(g, 1, false);
    out += R.encode(m0, a0);
    g.step(m0, a0, m1, a1);
  }
  return out;
}

// a closed-loop "player" fights a ghost the way the chain will replay it
function vsGhost(seed, cls, ghost, playerSeed) {
  const g = new R.Game(seed, cls, ghost.cls);
  const p = makeBot(PLAYER, playerSeed);
  let inA = "";
  for (let t = 0; t < R.Ticks; t++) {
    const [m0, a0] = p(g, 0, false);
    let [m1, a1] = R.decode(ghost.in[t]); if (m1 !== R.Still) m1 = (m1 + 8) % 16;
    inA += R.encode(m0, a0);
    g.step(m0, a0, m1, a1);
  }
  const [a, b] = R.duel(seed, cls, ghost.cls, inA, ghost.in);
  if (a !== g.F[0].Gold || b !== g.F[1].Gold) throw new Error("replay mismatch");
  return [a, b];
}

const CLS = { easy: [R.Coward, R.Trickster, R.Reader], normal: [R.Hunter, R.Brawler, R.Reader], hard: [R.Brawler, R.Hunter, R.Trickster] };
const NAMES = ["Hunter", "Brawler", "Coward", "Trickster", "Reader"];
const house = [];
let id = 1;
for (const [li, lvName] of ["easy", "normal", "hard"].entries()) {
  for (let arena = 0; arena < 3; arena++) {
    const seed = arena + 3 * li, cls = CLS[lvName][arena];
    const inp = record(seed, cls, LEVELS[lvName], 1000 + id * 17);
    house.push({ id, level: lvName, name: `${lvName[0].toUpperCase() + lvName.slice(1)} ${NAMES[cls]}`, seed, cls, in: inp });
    id++;
  }
}
for (const h of house) {
  let wins = 0, n = 0, my = 0, their = 0;
  for (let ps = 0; ps < 5; ps++) for (let k = 0; k < 4; k++) {
    const [a, b] = vsGhost(h.seed, ps, h, 5000 + k * 31 + h.id);
    n++; if (a > b) wins++; my += a; their += b;
  }
  console.log(`#${h.id} ${h.name.padEnd(16)} ${R.arenaNames[h.seed % 3].padEnd(9)} player wins ${wins}/${n}  avg ${(my / n).toFixed(1)}-${(their / n).toFixed(1)}`);
}
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(house));
