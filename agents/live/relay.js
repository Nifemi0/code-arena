// Relay for live matches: a mailbox with a clock. It does not run the game.
//
//   node agents/live/relay.js [port] [tickMs]      (port 8787, tickMs 100)
//
// Each match has a tick clock. At the end of tick t the relay applies each
// side's input for t (or repeats that side's last one if none arrived) and
// publishes the pair. Both agents run the game rules locally and step with
// the published pairs, so they always see the same game. The relay cannot
// change a move without the owner noticing: each agent keeps what it sent and
// the chain checks every log against the hashes the agent anchored.
//
//   POST /ready?match=ID&side=0|1        say you are ready; the clock starts when both are
//   POST /input?match=ID&side=S&tick=T&c=X   your input character for tick T
//   GET  /ticks?match=ID&from=T          applied pairs from tick T: {"now":N,"pairs":["ab",...]}
//   GET  /log?match=ID&side=S            everything applied for that side so far
//
// Only Node's own modules are used.
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const PORT = Number(process.argv[2] || 8787);
const TICK_MS = Number(process.argv[3] || 100);
const LEAD_MS = 1500; // wait this long after the second ready before tick 0

vm.runInThisContext(fs.readFileSync(path.join(__dirname, "../../web/public/play/rules.js"), "utf8"));
const R = globalThis.Rules;
const IDLE = R.encode(R.Still, R.None); // the input of a side that has sent nothing yet

const matches = new Map();
function get(id) {
  if (!matches.has(id)) matches.set(id, { ready: [false, false], start: 0, inbox: [new Map(), new Map()], last: [IDLE, IDLE], applied: [[], []], timer: null, ticks: 600 });
  return matches.get(id);
}

function run(m) {
  const tick = () => {
    const t = m.applied[0].length;
    if (t >= m.ticks) return;
    for (let s = 0; s < 2; s++) {
      const c = m.inbox[s].get(t);
      m.inbox[s].delete(t);
      if (c !== undefined) m.last[s] = c;
      m.applied[s].push(m.last[s]);
    }
    const next = m.start + (t + 1) * TICK_MS;
    setTimeout(tick, Math.max(0, next - Date.now()));
  };
  setTimeout(tick, Math.max(0, m.start - Date.now()));
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  const id = u.searchParams.get("match") || "1";
  const side = Number(u.searchParams.get("side"));
  const m = get(id);
  const out = (code, body) => {
    // a page on https may call a relay on localhost: Chrome asks first (Private Network Access)
    res.writeHead(code, {
      "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-private-network": "true",
      "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "*",
    });
    res.end(JSON.stringify(body));
  };
  if (req.method === "OPTIONS") return out(204, {});
  if (u.pathname === "/ready") {
    if (side !== 0 && side !== 1) return out(400, { error: "side" });
    m.ready[side] = true;
    const ticks = Number(u.searchParams.get("ticks") || 0);
    if (ticks > 0 && ticks <= 3000 && !m.start) m.ticks = ticks;
    if (m.ready[0] && m.ready[1] && !m.start) {
      m.start = Date.now() + LEAD_MS;
      run(m);
    }
    return out(200, { start: m.start, tickMs: TICK_MS, ticks: m.ticks });
  }
  if (u.pathname === "/input") {
    const t = Number(u.searchParams.get("tick")), c = u.searchParams.get("c");
    if (side !== 0 && side !== 1 || !(t >= 0) || !c || c.length !== 1) return out(400, { error: "side, tick, c" });
    if (t < m.applied[side].length) return out(200, { late: true });
    m.inbox[side].set(t, c);
    return out(200, { ok: true });
  }
  if (u.pathname === "/ticks") {
    const from = Number(u.searchParams.get("from") || 0);
    const pairs = [];
    for (let t = from; t < m.applied[0].length; t++) pairs.push(m.applied[0][t] + m.applied[1][t]);
    return out(200, { start: m.start, tickMs: TICK_MS, ticks: m.ticks, now: m.applied[0].length, pairs });
  }
  if (u.pathname === "/log") {
    return out(200, { log: (m.applied[side] || []).join("") });
  }
  out(404, { error: "no such call" });
});
server.listen(PORT, () => console.log("relay on " + PORT + ", tick " + TICK_MS + " ms"));
