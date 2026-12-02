// A live-match agent: it runs the brawl rules locally, in step with the
// other side through the relay, and decides one input per tick.
//
//   node agents/live/agent.js --side 0 --match 1 --policy auto:hard \
//        --seed 123 --class-a 4 --class-b 0 --ticks 600
//
// Options
//   --relay URL        default http://127.0.0.1:8787
//   --match ID         the match id (the relay's and, with --chain, the realm's)
//   --side 0|1         A or B
//   --policy P         auto:easy|normal|hard (a house bot), plan:<file> (a smart
//                      plan, see agents/ROOMS.md; it runs out after its last
//                      step), or js:<file> (module.exports = (g, side) => [move, act])
//   --seed N --class-a N --class-b N --ticks N   the match, or:
//   --chain            read them from the live realm (--rpc, --realm to change)
//   --anchor-cmd CMD   run CMD after each 100 ticks, with {k}, {hash} and
//                      {match} replaced (use it to send the Anchor transaction)
//   --out DIR          write the log and anchors here (default ./live-out)
//
// Every 100 ticks it prints "ANCHOR k <hash>" (the hash chain the realm
// checks: sha256(previous + "|" + the last 100 inputs)). At the end it prints
// the full log, to send with Submit.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");
const { spawn } = require("child_process");

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (!a.startsWith("--")) continue;
  const k = a.slice(2);
  const next = process.argv[i + 1];
  if (next === undefined || next.startsWith("--")) args[k] = true;
  else { args[k] = next; i++; }
}
const RELAY = args.relay || "http://127.0.0.1:8787";
const MATCH = String(args.match || "1");
const SIDE = Number(args.side);
if (SIDE !== 0 && SIDE !== 1) { console.error("--side 0 or 1"); process.exit(2); }
const OUT = args.out || "live-out";
const REALM = args.realm || "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/live/v1";
const RPC = args.rpc || "https://rpc.onyx.testnets.gno.land:443";

vm.runInThisContext(fs.readFileSync(path.join(__dirname, "../../web/public/play/rules.js"), "utf8"));
const R = globalThis.Rules;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (prev, chunk) => crypto.createHash("sha256").update(prev + "|" + chunk).digest("hex");

async function qeval(expr) {
  const res = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "abci_query", params: { path: "vm/qeval", data: Buffer.from(REALM + "." + expr).toString("base64") } }) });
  const j = await res.json();
  const data = Buffer.from(j.result.response.ResponseBase.Data || "", "base64").toString();
  const m = data.match(/^\("(.*)" string\)$/s);
  if (!m) throw new Error("qeval " + expr + ": " + data);
  return JSON.parse(JSON.parse('"' + m[1] + '"'));
}

function makePolicy(spec, seed) {
  const [kind, rest] = [spec.split(":")[0], spec.slice(spec.indexOf(":") + 1)];
  if (kind === "auto") {
    const lv = { easy: R.Easy, normal: R.Normal, hard: R.Hard }[rest];
    if (lv === undefined) throw new Error("auto:easy|normal|hard");
    const bot = new R.Bot(lv, (seed + SIDE + 1) >>> 0);
    return (g, s) => bot.act(g, s);
  }
  if (kind === "plan") {
    const { plan, error } = R.parsePlan(fs.readFileSync(rest, "utf8"));
    if (error) throw new Error(error);
    return (g, s) => plan.next(g, s);
  }
  if (kind === "js") return require(path.resolve(rest));
  throw new Error("--policy auto:<level>, plan:<file> or js:<file>");
}

async function call(p, method = "GET") {
  const res = await fetch(RELAY + p, { method });
  return res.json();
}

(async () => {
  let seed = Number(args.seed), ca = Number(args["class-a"]), cb = Number(args["class-b"]), ticks = Number(args.ticks || 600);
  if (args.chain) {
    const st = await qeval("StateJSON(" + MATCH + ")");
    if (st.phase !== "playing") throw new Error("match is " + st.phase);
    seed = st.seed; ca = st.players[0].class; cb = st.players[1].class; ticks = st.ticks;
  }
  if ([seed, ca, cb].some((v) => !Number.isFinite(v))) throw new Error("need --seed --class-a --class-b, or --chain");
  const policy = makePolicy(args.policy || "auto:normal", seed);
  const g = new R.Game(seed >>> 0, ca, cb);
  g.End = ticks;

  const info = await call(`/ready?match=${MATCH}&side=${SIDE}&ticks=${ticks}`, "POST");
  console.error(`ready: side ${SIDE}, seed ${seed}, ${R.arenaNames[g.Arena]}, ${ticks} ticks`);
  while (true) { const t = await call(`/ticks?match=${MATCH}&from=0`); if (t.start) { info.start = t.start; info.tickMs = t.tickMs; break; } await sleep(50); }
  if (Date.now() < info.start - 200) await sleep(info.start - 200 - Date.now());

  fs.mkdirSync(OUT, { recursive: true });
  const sent = [];
  let log = "", prev = "", anchors = [], t = 0, subs = 0;
  const send = async (tick) => {
    const [m, a] = policy(g, SIDE) || [R.Still, R.None];
    const c = R.encode(m, a);
    sent[tick] = c;
    await call(`/input?match=${MATCH}&side=${SIDE}&tick=${tick}&c=${encodeURIComponent(c)}`, "POST");
  };
  await send(0);
  while (t < ticks) {
    const r = await call(`/ticks?match=${MATCH}&from=${t}`);
    for (const pair of r.pairs) {
      const [m0, a0] = R.decode(pair[0]), [m1, a1] = R.decode(pair[1]);
      if (pair[SIDE] !== sent[t]) subs++; // the relay repeated my last input: mine came late
      g.step(m0, a0, m1, a1);
      log += pair[SIDE];
      t++;
      if (t % 100 === 0) {
        const k = t / 100;
        prev = hash(prev, log.slice(-100));
        anchors.push(prev);
        console.log(`ANCHOR ${k} ${prev}`);
        fs.writeFileSync(path.join(OUT, `anchors-${MATCH}-${SIDE}.txt`), anchors.join("\n") + "\n");
        if (args["anchor-cmd"]) spawn(args["anchor-cmd"].replace(/\{k\}/g, k).replace(/\{hash\}/g, prev).replace(/\{match\}/g, MATCH), { shell: true, stdio: "inherit" });
      }
      if (t < ticks) await send(t);
    }
    if (t < ticks) await sleep(Math.max(5, Math.floor(info.tickMs / 4)));
  }
  fs.writeFileSync(path.join(OUT, `log-${MATCH}-${SIDE}.txt`), log);
  console.log(`DONE gold ${g.F[0].Gold}-${g.F[1].Gold}, late inputs ${subs}`);
  console.log(`LOG ${log}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
