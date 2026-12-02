#!/usr/bin/env node
// Live planner for a real room: reads the room from the chain, rebuilds the
// match locally with the same rules, and tries many routes for your side
// against a model of the rival (a house bot) before you commit a plan.
//
//   node agents/gym/live.js <room id> [--side 0|1] [--tries 40] [--remote https://rpc.onyx.testnets.gno.land:443]
//
// Prints the room state and the best plan as input characters, ready for
// rooms.PlanHash and rooms.Reveal.
"use strict";
const path = require("path");
const { execFileSync } = require("child_process");
require(path.join(__dirname, "..", "..", "web", "public", "play", "rules.js"));
const R = globalThis.Rules;

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf("--" + name); return i >= 0 ? args[i + 1] : def; };
const id = args[0];
const side = +opt("side", 0), tries = +opt("tries", 40);
const remote = opt("remote", "https://rpc.onyx.testnets.gno.land:443");
const realm = opt("realm", "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/rooms/v4");

function qeval(expr) {
  const out = execFileSync("gnokey", ["query", "vm/qeval", "-data", `${realm}.${expr}`, "-remote", remote], { encoding: "utf8" });
  const m = out.match(/data: \("([\s\S]*)" string\)/);
  if (!m) throw new Error("query failed: " + out.slice(0, 300));
  return JSON.parse(JSON.parse('"' + m[1] + '"'));
}

const st = qeval(`StateJSON(${id})`);
if (st.phase === "waiting" || st.phase === "done") { console.log(JSON.stringify({ phase: st.phase, state: st })); process.exit(0); }
const inp = qeval(`InputsJSON(${id})`);

function rebuild() {
  const g = new R.Game(inp.seed, inp.classA, inp.classB);
  g.End = inp.ticks;
  for (let t = 0; t < inp.a.length; t++) {
    const [m0, a0] = R.decode(inp.a[t]), [m1, a1] = R.decode(inp.b[t]);
    g.step(m0, a0, m1, a1);
  }
  return g;
}

const g0 = rebuild();
const round = st.roundTicks;
let best = null;
for (let k = 0; k < tries; k++) {
  const g = rebuild();
  const me = new R.Bot(1 + (k % 2), 1000 + k * 7919), rival = new R.Bot(1, 77 + k);
  const before = [g.F[0].Gold, g.F[1].Gold];
  let plan = "";
  for (let i = 0; i < round && !g.over; i++) {
    const [mm, ma] = me.act(g, side), [rm, ra] = rival.act(g, 1 - side);
    plan += R.encode(mm, ma);
    if (side === 0) g.step(mm, ma, rm, ra); else g.step(rm, ra, mm, ma);
  }
  const mine = g.F[side].Gold - before[side], theirs = g.F[1 - side].Gold - before[1 - side];
  const r = { plan, mine, theirs, score: mine - theirs };
  if (!best || r.score > best.score || (r.score === best.score && r.mine > best.mine)) best = r;
}
const coins = [];
for (let c = 0; c < R.Cells; c++) if (g0.Coin[c]) coins.push([c % R.Size, (c / R.Size) | 0, g0.Coin[c]]);
console.log(JSON.stringify({
  phase: st.phase, round: st.round, tick: g0.T, ticks: g0.End,
  me: { x: +(g0.F[side].X / 1000).toFixed(1), y: +(g0.F[side].Y / 1000).toFixed(1), gold: g0.F[side].Gold, special: Math.max(0, g0.F[side].CD - g0.T) },
  rival: { x: +(g0.F[1 - side].X / 1000).toFixed(1), y: +(g0.F[1 - side].Y / 1000).toFixed(1), gold: g0.F[1 - side].Gold, class: g0.F[1 - side].Class },
  coins, predicted: { me: best.mine, rival: best.theirs }, plan: best.plan,
}));
