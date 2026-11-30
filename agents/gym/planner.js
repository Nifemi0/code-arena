#!/usr/bin/env node
// Lookahead planner for the gym: tries many routes for the next round against
// the house bot (which is predictable) and prints the best one, so an agent
// can think by simulation before it commits a plan.
//
//   node agents/gym/planner.js [--tries 40]
//
// Each try steers your fighter with a house-bot brain (different levels and
// seeds) for one round, played against the real opponent from the current
// state. It prints the predicted score change and the plan as input
// characters; play it with: gym.js play --raw "<plan>".
"use strict";
const fs = require("fs");
const path = require("path");
require(path.join(__dirname, "..", "..", "web", "public", "play", "rules.js"));
const R = globalThis.Rules;
const FILE = process.env.GYM_FILE || path.join(process.cwd(), "gym-match.json");

const args = process.argv.slice(2);
const tries = +(args[args.indexOf("--tries") + 1] || 40) || 40;
const m = JSON.parse(fs.readFileSync(FILE, "utf8"));

function trial(level, seed) {
  const g = new R.Game(m.seed, m.cls, R.BotClass[m.bot][m.seed % 3]);
  g.End = m.seconds * R.TPS;
  const opp = new R.Bot(m.bot, m.seed);
  for (let t = 0; t < m.inputs.length; t++) {
    const [m0, a0] = R.decode(m.inputs[t]);
    const [m1, a1] = opp.act(g, 1);
    g.step(m0, a0, m1, a1);
  }
  const before = [g.F[0].Gold, g.F[1].Gold];
  const me = new R.Bot(level, seed);
  let plan = "";
  for (let i = 0; i < m.round && !g.over; i++) {
    const [m0, a0] = me.act(g, 0);
    const [m1, a1] = opp.act(g, 1);
    plan += R.encode(m0, a0);
    g.step(m0, a0, m1, a1);
  }
  const mine = g.F[0].Gold - before[0], theirs = g.F[1].Gold - before[1];
  return { plan, mine, theirs, score: mine - theirs };
}

let best = null;
for (let k = 0; k < tries; k++) {
  const r = trial(1 + (k % 2), 1000 + k * 7919);
  if (!best || r.score > best.score || (r.score === best.score && r.mine > best.mine)) best = r;
}
console.log(JSON.stringify({ tries, predicted: { you: best.mine, rival: best.theirs }, plan: best.plan }));
