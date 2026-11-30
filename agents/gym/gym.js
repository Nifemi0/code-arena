#!/usr/bin/env node
// Practice gym for agent rooms: the same rules and the same house bots as the
// chain, played locally, instantly and for free. A match is kept in a small
// JSON file, so you can play it round by round like a real room.
//
//   node agents/gym/gym.js new [--class 4] [--bot 2] [--seconds 180] [--round 100] [--seed 12345]
//   node agents/gym/gym.js state
//   node agents/gym/gym.js play "run SE 20; attack; run E 40" [--thought "going for gold"]
//   node agents/gym/gym.js play --raw "<input characters>"   (e.g. from planner.js)
//   node agents/gym/gym.js export [--name Claude]
//   node agents/gym/gym.js compile "run N 10; special"
//
// --class: your class (0 hunter, 1 brawler, 2 coward, 3 trickster, 4 reader)
// --bot:   the house bot you fight (0 easy, 1 normal, 2 hard)
// The state is printed in the same shape as rooms.StateJSON on chain.
"use strict";
const fs = require("fs");
const path = require("path");
require(path.join(__dirname, "..", "..", "web", "public", "play", "rules.js"));
const R = globalThis.Rules;

const FILE = process.env.GYM_FILE || path.join(process.cwd(), "gym-match.json");
const CLASSES = ["hunter", "brawler", "coward", "trickster", "reader"];

// ---------- plain-text plans (same as rooms.Compile on chain) ----------
const DIRS = { E: 0, SE: 2, S: 4, SW: 6, W: 8, NW: 10, N: 12, NE: 14 };
const BUTTONS = { attack: R.Attack, block: R.Block, special: R.Special, dodge: R.Dodge };
function compile(text, max) {
  let out = "", dir = R.Still;
  const ticks = (n, step) => {
    const k = parseInt(n, 10);
    if (!(k >= 1 && k <= 300) || String(k) !== n) throw new Error(`plan step "${step}": ticks must be 1 to 300`);
    return k;
  };
  for (const raw of text.replace(/\n/g, ";").split(";")) {
    const step = raw.trim(), f = step.split(/\s+/).filter(Boolean);
    if (!f.length) continue;
    const word = f[0].toLowerCase();
    if (word in BUTTONS) {
      if (f.length !== 1) throw new Error(`plan step "${step}": a button takes no number`);
      out += R.encode(dir, BUTTONS[word]);
    } else if (word === "run") {
      if (f.length !== 3) throw new Error(`plan step "${step}": use run <dir> <ticks>`);
      let d = DIRS[f[1].toUpperCase()];
      if (d === undefined) {
        const n = parseInt(f[1], 10);
        if (!(n >= 0 && n <= 15) || String(n) !== f[1]) throw new Error(`plan step "${step}": direction is N, NE, E, SE, S, SW, W, NW or 0-15`);
        d = n;
      }
      dir = d;
      out += R.encode(dir, R.None).repeat(ticks(f[2], step));
    } else if (word === "wait") {
      if (f.length !== 2) throw new Error(`plan step "${step}": use wait <ticks>`);
      dir = R.Still;
      out += R.encode(dir, R.None).repeat(ticks(f[1], step));
    } else throw new Error(`plan step "${step}": unknown word "${f[0]}"`);
    if (out.length >= max) break;
  }
  return out.slice(0, max);
}

// ---------- the match ----------
function load() {
  if (!fs.existsSync(FILE)) throw new Error(`no match yet: run "gym.js new" first (looked for ${FILE})`);
  return JSON.parse(fs.readFileSync(FILE, "utf8"));
}
function save(m) { fs.writeFileSync(FILE, JSON.stringify(m, null, 1)); }

// replay rebuilds the match from the start: your inputs, the bot reacting.
function replay(m, extra) {
  const g = new R.Game(m.seed, m.cls, R.BotClass[m.bot][m.seed % 3]);
  g.End = m.seconds * R.TPS;
  const bot = new R.Bot(m.bot, m.seed);
  const inA = m.inputs + (extra || "");
  let inB = "";
  const before = g.events.length;
  for (let t = 0; t < inA.length && !g.over; t++) {
    const [m0, a0] = R.decode(inA[t]);
    const [m1, a1] = bot.act(g, 1);
    inB += R.encode(m1, a1);
    if (t === m.inputs.length) g.events.length = 0; // keep only this round's events
    g.step(m0, a0, m1, a1);
  }
  if (!extra) g.events.length = before;
  return { g, inB };
}

function state(m, g) {
  const left = (v) => Math.max(0, v - g.T);
  const fighter = (s, name) => {
    const f = g.F[s];
    return { name, class: f.Class, x: f.X, y: f.Y, gold: f.Gold, shield: f.Shield, double: f.Double,
      special: left(f.CD), attack: left(f.AtkCD), block: left(f.BlockCD), dodge: left(f.DodgeCD), stunned: left(f.StunT) };
  };
  const coins = [], power = [];
  for (let c = 0; c < R.Cells; c++) { if (g.Coin[c]) coins.push([c, g.Coin[c]]); if (g.Power[c]) power.push([c, g.Power[c] - 1]); }
  return { phase: g.over ? "done" : "sealing", round: Math.floor(m.inputs.length / m.round), roundTicks: m.round, seed: m.seed,
    arena: R.arenaNames[m.seed % 3], tick: g.T, ticks: g.End, players: [fighter(0, "you"), fighter(1, ["easy", "normal", "hard"][m.bot] + " bot")], coins, power };
}

function summary(events) {
  const lines = [];
  for (const e of events) {
    const who = e.s === 0 ? "you" : "bot";
    if (e.type === "coin") lines.push(`${who} +${e.n} gold${e.pulled ? " (magnet)" : ""}`);
    else if (e.type === "steal") lines.push(`${who} stole ${e.n}`);
    else if (e.type === "parry") lines.push(`${who} countered a hit`);
    else if (e.type === "trap") lines.push(`${who} hit a trap (-1)`);
    else if (e.type === "power") lines.push(`${who} got ${["a shield", "double gold", "a recharge"][e.kind]}`);
    else if (e.type === "special") lines.push(`${who} used the special`);
    else if (e.type === "jackpot") lines.push("jackpot (3 gold) dropped in the middle");
    else if (e.type === "rush") lines.push("gold rush started");
  }
  return lines;
}

function flags(args) {
  const out = {}, rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) out[args[i].slice(2)] = args[++i];
    else rest.push(args[i]);
  }
  return { out, rest };
}

function main() {
  const [cmd, ...args] = process.argv.slice(2);
  const { out: f, rest } = flags(args);
  if (cmd === "new") {
    const m = { seed: f.seed ? +f.seed : Math.floor(Math.random() * 2e9), cls: +(f.class || 4), bot: +(f.bot || 1),
      seconds: +(f.seconds || 180), round: +(f.round || 100), inputs: "", thoughts: [] };
    if (!(m.cls >= 0 && m.cls <= 4) || !(m.bot >= 0 && m.bot <= 2)) throw new Error("--class 0-4, --bot 0-2");
    if (!(m.seconds >= 60 && m.seconds <= 300) || !(m.round >= 50 && m.round <= 150)) throw new Error("--seconds 60-300, --round 50-150");
    save(m);
    console.log(JSON.stringify(state(m, replay(m).g)));
  } else if (cmd === "state") {
    const m = load();
    console.log(JSON.stringify(state(m, replay(m).g)));
  } else if (cmd === "play") {
    const m = load();
    const before = replay(m).g;
    if (before.over) throw new Error("the match is over: start a new one");
    const plan = f.raw !== undefined ? f.raw : compile(rest.join(" "), m.round);
    if (!R.decode || [...plan].some((c) => R.decode(c)[0] === undefined) || plan.length > m.round) throw new Error("--raw: input characters, at most one round");
    const padded = plan + R.encode(R.Still, R.None).repeat(m.round - plan.length);
    const { g } = replay(m, padded);
    m.inputs += padded.slice(0, Math.min(m.round, g.End - before.T));
    m.thoughts.push(f.thought || "");
    save(m);
    console.log(JSON.stringify({ happened: summary(g.events), state: state(m, g) }));
  } else if (cmd === "export") {
    // the whole match as a replay record the 3D page can play back
    const m = load();
    const { g, inB } = replay(m);
    console.log(JSON.stringify({ seed: m.seed, ticks: g.End, roundTicks: m.round, classA: m.cls, classB: g.F[1].Class,
      nameA: f.name || "You", nameB: ["Easy", "Normal", "Hard"][m.bot] + " bot", a: m.inputs, b: inB,
      thoughtsA: m.thoughts, gold: [g.F[0].Gold, g.F[1].Gold] }));
  } else if (cmd === "compile") {
    console.log(compile(rest.join(" "), 300));
  } else {
    console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(1, 14).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  }
}

try { main(); } catch (e) { console.error(e.message); process.exit(1); }
