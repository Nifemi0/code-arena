// Teach a bot by playing. The page keeps your last few runs on this device;
// teach.js replays them with the chain's rules (rules.js), measures your
// habits and turns them into a bot profile (brawl/profile.gno): eleven
// whole numbers in one short string that the chain can store in the mybots
// realm and replay with brawl.VersusProfile. It draws the "Your bot" panel in
// the menu (#mybot) and a card for the end screen.
(function (root) {
  "use strict";
  const R = root.Rules;
  const RUNS = "ca-runs", MAX_RUNS = 6, NEED = 2;
  const CLASSES = ["Hunter", "Brawler", "Coward", "Trickster", "Reader"];
  const JACK = R.Mid * R.Size + R.Mid;

  let runs = [];
  try { runs = JSON.parse(localStorage.getItem(RUNS) || "[]").filter((r) => r && typeof r.rec === "string" && r.opp); } catch (e) { runs = []; }
  let cache = null;

  // record keeps a finished run from the page's Match (full runs only).
  function record(game) {
    if (!game || game.rec.length < R.Ticks) return;
    const o = game.opp;
    let opp;
    if (o.kind === "bot") opp = { kind: "bot", level: o.level };
    else if (o.kind === "profile") opp = { kind: "profile", profile: o.profile };
    else if (o.kind === "ghost") opp = { kind: "ghost", cls: o.cls, inputs: o.inputs };
    else return;
    runs.push({ seed: game.seed, cls: game.f[0].cls, move: game.move || "", opp, rec: game.rec });
    runs = runs.slice(-MAX_RUNS);
    try { localStorage.setItem(RUNS, JSON.stringify(runs)); } catch (e) {}
    cache = null;
    render();
  }

  // ---------- measuring ----------
  const turnDiff = (a, b) => { const d = Math.abs(a - b) % 16; return Math.min(d, 16 - d); };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const digit = (frac) => clamp(Math.round(frac * 9), 0, 9);
  const ratio = (n, d) => (d > 0 ? n / d : -1); // -1: it never came up
  const cellX = (c) => (c % R.Size) * R.U + R.U / 2, cellY = (c) => ((c / R.Size) | 0) * R.U + R.U / 2;
  const heading = (mv, me, c) => turnDiff(mv, R.toward(cellX(c) - me.X, cellY(c) - me.Y));

  // A window is a stretch of ticks where a choice was open (rival in reach,
  // special ready...). It counts as taken if you pressed the button in it.
  function windows() {
    let open = false, took = false;
    const w = { n: 0, hit: 0 };
    w.tick = (on, pressed) => {
      if (on && !open) { open = true; took = false; w.n++; }
      if (on && pressed && !took) { took = true; w.hit++; }
      if (!on) open = false;
    };
    return w;
  }

  function classB(run) {
    if (run.opp.kind === "bot") return R.BotClass[run.opp.level][run.seed % 3];
    if (run.opp.kind === "profile") return R.mustProfile(run.opp.profile).Class;
    return run.opp.cls;
  }
  function opponent(run, g) {
    if (run.opp.kind === "bot") { const b = new R.Bot(run.opp.level, run.seed); return () => b.act(g, 1); }
    if (run.opp.kind === "profile") { const b = new R.ProfileBot(R.mustProfile(run.opp.profile), run.seed); return () => b.act(g, 1); }
    const inp = run.opp.inputs; // a ghost: an earlier run, turned round
    return (t) => {
      let [m, a] = t < inp.length ? R.decode(inp[t]) : [R.Still, R.None];
      if (m !== R.Still) m = (m + 8) % 16;
      return [m, a];
    };
  }

  // measure replays every stored run and counts your habits.
  function measure(list) {
    const m = { ticks: 0, still: 0, turns: 0, chase: 0, collect: 0, jackSeen: 0, jackGo: 0, coinDist: 0, coinN: 0,
      atk: windows(), blk: windows(), spc: windows(), hurt: 0, dodged: 0, aheadNear: 0, away: 0, classes: [0, 0, 0, 0, 0] };
    for (const run of list) {
      const g = new R.Game(run.seed, run.cls, classB(run));
      if (run.move) g.equip(0, R.mustRecipe(run.move));
      const opp = opponent(run, g);
      m.classes[run.cls]++;
      let prev = -1, gold = 0, dodgeWin = 0;
      for (let t = 0; t < R.Ticks; t++) {
        const me = g.F[0], o = g.F[1];
        const [mv, act] = t < run.rec.length ? R.decode(run.rec[t]) : [R.Still, R.None];
        const ex = o.X - me.X, ey = o.Y - me.Y, od = ex * ex + ey * ey;
        m.ticks++;
        if (mv === R.Still) m.still++;
        // a change of plan: starting, stopping or turning 45 degrees or more
        if (prev >= 0 && ((mv === R.Still) !== (prev === R.Still) || (mv !== R.Still && turnDiff(mv, prev) >= 2))) m.turns++;
        prev = mv;
        if (mv !== R.Still) {
          const c = R.ringCoin(g, me, 8);
          if (o.Gold > 0 && od < 3000 * 3000) { // rival close with gold: did you go for them or the coin?
            const dR = turnDiff(mv, R.toward(ex, ey)), dC = c >= 0 ? heading(mv, me, c) : 99;
            if (dR <= 1 && dR < dC) m.chase++; else if (dC <= 1) m.collect++;
          }
          if (c >= 0 && heading(mv, me, c) <= 1) {
            m.coinDist += Math.max(Math.abs(cellX(c) - me.X), Math.abs(cellY(c) - me.Y)) / R.U; m.coinN++;
          }
          if (g.Coin[JACK] === 3) { m.jackSeen++; if (heading(mv, me, JACK) <= 1) m.jackGo++; }
          if (me.Gold > o.Gold && od < 3000 * 3000) { m.aheadNear++; if (turnDiff(mv, R.toward(-ex, -ey)) <= 2) m.away++; }
        }
        const near = od <= R.Melee * R.Melee;
        m.atk.tick(near && o.Gold > 0 && t >= me.AtkCD, act === R.Attack);
        m.blk.tick(near, act === R.Block);
        m.spc.tick(t >= me.CD && R.specialPays(g, me, o, od, mv, R.ringCoin(g, me, R.Magnet)), act === R.Special);
        if (me.Gold < gold) { m.hurt++; dodgeWin = 6; }
        else if (dodgeWin > 0) { if (act === R.Dodge) { m.dodged++; dodgeWin = 0; } else dodgeWin--; }
        gold = me.Gold;
        const [m1, a1] = opp(t);
        g.step(mv, act, m1, a1);
        g.events.length = 0;
      }
    }
    return m;
  }

  // ---------- habits to traits ----------
  function learn(list) {
    const m = measure(list);
    const fr = {
      idle: m.still / m.ticks,
      chase: ratio(m.chase, m.chase + m.collect),
      jackpot: ratio(m.jackGo, m.jackSeen),
      attack: ratio(m.atk.hit, m.atk.n),
      block: ratio(m.blk.hit, m.blk.n),
      special: ratio(m.spc.hit, m.spc.n),
      dodge: ratio(m.dodged, m.hurt),
      away: ratio(m.away, m.aheadNear),
    };
    const or = (v, d) => (v < 0 ? d : v); // a habit that never came up: middle of the road
    const p = {
      Class: m.classes.indexOf(Math.max(...m.classes)),
      Think: clamp(Math.round(m.ticks / Math.max(1, m.turns)), 3, 9),
      Idle: clamp(Math.round(fr.idle * 20), 0, 9),
      Chase: digit(or(fr.chase, .5)),
      Jackpot: digit(or(fr.jackpot, .5)),
      Reach: clamp(Math.round(m.coinN ? m.coinDist / m.coinN + 2 : 6), 1, 8),
      Attack: digit(or(fr.attack, .5)),
      Block: digit(or(fr.block, .2)),
      Special: digit(or(fr.special, .5)),
      Dodge: digit(or(fr.dodge, .3)),
      Keep: fr.away < 0 ? 0 : clamp(Math.round(fr.away * 5), 0, 5),
    };
    return { profile: R.profileString(p), p, fr, runs: list.length };
  }

  function current() {
    if (runs.length < NEED) return null;
    if (!cache) {
      try { cache = learn(runs); } catch (e) { runs = []; cache = null; return null; } // a stored run the rules refuse
    }
    return cache;
  }

  // ---------- words ----------
  const pc = (v) => Math.round(v * 100) + "%";
  function lines(t) {
    const { p, fr } = t, out = [];
    out.push(`plays ${CLASSES[p.Class]}, your most played class`);
    if (fr.chase >= 0) out.push(`chases rivals ${pc(fr.chase)} of the time, goes for coins the rest`);
    if (fr.attack >= 0) out.push(`swings in ${pc(fr.attack)} of close calls`);
    if (fr.special >= 0) out.push(`uses its special in ${pc(fr.special)} of good chances`);
    if (fr.dodge >= 0) out.push(`dodges after being robbed ${pc(fr.dodge)} of the time`);
    if (fr.jackpot >= 0) out.push(`runs for the jackpot ${pc(fr.jackpot)} of the time it is out`);
    if (fr.block > 0) out.push(`blocks in ${pc(fr.block)} of close calls`);
    out.push(`changes plan every ${(p.Think / R.TPS).toFixed(1)}s`);
    out.push(p.Keep ? `when ahead, runs from rivals closer than ${p.Keep} squares` : "never runs away when ahead");
    if (fr.idle >= .1) out.push(`stands still ${pc(fr.idle)} of the time`);
    return out;
  }

  // ---------- menu panel and end-screen card ----------
  const css = `
#mybot { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 10px 14px; }
#mybot summary { cursor: pointer; font-family: var(--display); font-size: 14px; letter-spacing: .04em; }
#mybot summary span { font-family: var(--body); font-size: 12px; color: var(--gold); margin-left: 8px; }
#mybot .mb-body { display: grid; gap: 8px; margin-top: 10px; font-size: 13px; }
#mybot ul, .mb-card ul { margin: 0; padding-left: 18px; display: grid; gap: 3px; }
#mybot code, .mb-card code { font-size: 12px; color: var(--gold); word-break: break-all; -webkit-user-select: text; user-select: text; }
.mb-note { color: var(--muted); font-size: 11px; line-height: 1.4; }
#mybot .mb-go { display: flex; gap: 8px; flex-wrap: wrap; }
#mybot .mb-go button { flex: 1; }
.mb-card { display: grid; gap: 8px; margin: 4px auto 0; width: min(420px, 90vw); box-sizing: border-box; text-align: left; font-size: 13px;
  background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 10px 14px; }
.mb-card b { font-family: var(--display); font-size: 14px; letter-spacing: .04em; font-weight: 400; }`;

  let el = null, fight = null;
  function render() {
    if (!el) return;
    const t = current(), open = el.open;
    if (!t) {
      const left = NEED - runs.length;
      el.innerHTML = `<summary>Your bot<span>${runs.length}/${NEED} runs</span></summary>
        <div class="mb-body"><div class="mb-note">Play ${left} more full run${left > 1 ? "s" : ""} and the game turns your style into your own bot: how you chase, grab, swing and dodge.</div></div>`;
    } else {
      el.innerHTML = `<summary>Your bot<span>learned from ${t.runs} runs</span></summary>
        <div class="mb-body">
          <ul>${lines(t).map((l) => `<li>${l}</li>`).join("")}</ul>
          <div>Profile: <code>${t.profile}</code></div>
          <div class="mb-go"><button class="btn" data-w="fight">Fight your bot</button><button class="btn" data-w="forget">Forget my runs</button></div>
          <div class="mb-note">It learns from your last ${MAX_RUNS} runs. Put it on chain for others to fight with <code>mybots.Save("name", "${t.profile}")</code>. Agent rooms can use it as your fallback.</div>
        </div>`;
    }
    el.open = open;
  }
  function mount() {
    el = document.getElementById("mybot");
    if (!el) return;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.w === "fight" && fight) fight();
      if (b.dataset.w === "forget") { runs = []; cache = null; try { localStorage.removeItem(RUNS); } catch (er) {} render(); }
    });
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();

  function card() {
    const t = current();
    if (!t) {
      const left = NEED - runs.length;
      return `<div class="mb-card"><b>YOUR BOT</b><div class="mb-note">${runs.length}/${NEED} runs played. ${left} more and the game turns your style into a bot you can fight.</div></div>`;
    }
    return `<div class="mb-card"><b>YOUR BOT</b><ul>${lines(t).slice(1, 5).map((l) => `<li>${l}</li>`).join("")}</ul>
      <button class="btn" id="fightMine">Fight your bot</button></div>`;
  }

  root.Teach = {
    record, learn, measure, card, render, current, lines,
    profile: () => { const t = current(); return t ? t.profile : ""; },
    runs: () => runs.length,
    onFight: (f) => { fight = f; },
  };
})(typeof window !== "undefined" ? window : globalThis);
