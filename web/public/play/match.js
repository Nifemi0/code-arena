// Match wraps the chain rules (rules.js) for the 3D page: it runs ticks,
// records the player's inputs, smooths positions between ticks and turns the
// rules' events into the shapes the page's effects use. It never changes the
// rules' state, so the recorded inputs replay to the same score on chain.
(function (root) {
  "use strict";
  const R = root.Rules;
  const ACT = { attack: R.Attack, block: R.Block, special: R.Special, dodge: R.Dodge };
  const DT = 1 / R.TPS;

  // opp: { kind: "bot", level }, { kind: "profile", profile } (a player's own
  // bot), { kind: "ghost", cls, inputs } or { kind: "inputs", cls, inputs }
  // a: { kind: "player" }, { kind: "bot", level } or { kind: "inputs", inputs }
  // "inputs" replays a recorded side as it was played (an agent room); a
  // ghost is a run recorded from A's corner, turned round to play from B's.
  class Match {
    constructor(seed, classA, a, opp, ticks) {
      const prof = opp.kind === "profile" ? R.mustProfile(opp.profile) : null;
      const classB = opp.kind === "bot" ? R.BotClass[opp.level][seed % 3] : prof ? prof.Class : opp.cls;
      this.seed = seed; this.opp = opp; this.a = a;
      this.g = new R.Game(seed, classA, classB);
      if (ticks) this.g.End = ticks;
      this.bots = [a.kind === "bot" ? new R.Bot(a.level, seed + 7) : null, opp.kind === "bot" ? new R.Bot(opp.level, seed) : prof ? new R.ProfileBot(prof, seed) : null];
      this.ghost = opp.kind === "ghost" || opp.kind === "inputs" ? opp.inputs : null;
      this.rec = "";
      this.pending = [R.None, R.None];
      this.lastMove = [R.Still, R.Still];
      this.prev = this.g.F.map((f) => ({ X: f.X, Y: f.Y }));
      this.alpha = 0;
      this.events = [];
      this.arena = this.g.Arena; this.size = R.Size;
      this.walls = []; this.pads = []; this.traps = [];
      for (let c = 0; c < R.Cells; c++) {
        const k = this.g.Floor[c], p = { x: c % R.Size, y: (c / R.Size) | 0 };
        if (k === R.Wall) this.walls.push(p); else if (k === R.Pad) this.pads.push(p); else if (k === R.Trap) this.traps.push(p);
      }
      this.nextId = 1;
      this.coinAt = new Map(); this.powerAt = new Map();
      for (let c = 0; c < R.Cells; c++) if (this.g.Coin[c]) this.coinAt.set(c, this.item(c, { value: this.g.Coin[c] > 1 ? 3 : 0 }));
      this.g.events.length = 0;
      this.f = [0, 1].map((s) => ({ side: s, cls: this.g.F[s].Class }));
      this.update(0);
    }
    item(c, extra) { return Object.assign({ id: this.nextId++, cell: c, x: (c % R.Size) + .5, y: ((c / R.Size) | 0) + .5 }, extra); }
    get coins() { return [...this.coinAt.values()]; }
    get over() { return this.g.over; }
    get left() { return Math.max(0, (this.g.End - this.g.T) / R.TPS - this.alpha * DT); }
    get rush() { return this.g.End - this.g.T <= R.RushTicks; }
    winner() { return this.g.winner(); }
    clear() { return this.g.clear(this.g.F[0], this.g.F[1]); }
    act(s, name) { if (ACT[name]) this.pending[s] = ACT[name]; }

    // tick runs one tick of the rules. dir is the player's direction (0..15 or Still).
    tick(dir) {
      const g = this.g, t = g.T;
      let m0, a0, m1, a1;
      if (this.bots[0]) [m0, a0] = this.bots[0].act(g, 0);
      else if (this.a.kind === "inputs") [m0, a0] = t < this.a.inputs.length ? R.decode(this.a.inputs[t]) : [R.Still, R.None];
      else { m0 = dir == null ? R.Still : dir; a0 = this.pending[0]; this.rec += R.encode(m0, a0); }
      if (this.bots[1]) [m1, a1] = this.bots[1].act(g, 1);
      else if (this.ghost) {
        [m1, a1] = t < this.ghost.length ? R.decode(this.ghost[t]) : [R.Still, R.None];
        if (m1 !== R.Still && this.opp.kind === "ghost") m1 = (m1 + 8) % 16;
      } else { m1 = R.Still; a1 = this.pending[1]; }
      this.pending = [R.None, R.None];
      this.lastMove = [m0, m1];
      this.prev = g.F.map((f) => ({ X: f.X, Y: f.Y }));
      g.step(m0, a0, m1, a1);
      for (const e of g.events) this.translate(e);
      g.events.length = 0;
    }

    translate(e) {
      const out = (o) => this.events.push(o);
      switch (e.type) {
        case "coin": {
          const it = this.coinAt.get(e.cell);
          this.coinAt.delete(e.cell);
          out({ type: "coin", s: e.s, id: it ? it.id : -1, n: e.n, pulled: e.pulled, jackpot: !!(it && it.value) });
          break;
        }
        case "coinSpawn": out({ type: "coinSpawn", items: e.cells.map((c) => { const it = this.item(c, {}); this.coinAt.set(c, it); return it; }) }); break;
        case "jackpot": {
          const old = this.coinAt.get(e.cell);
          if (old) out({ type: "coinRemove", id: old.id });
          const it = this.item(e.cell, { value: 3 }); this.coinAt.set(e.cell, it);
          out({ type: "jackpot", item: it });
          break;
        }
        case "powerSpawn": out({ type: "powerSpawn", items: e.cells.map((c) => { const it = this.item(c, { kind: e.val }); this.powerAt.set(c, it); return it; }) }); break;
        case "power": { const it = this.powerAt.get(e.cell); this.powerAt.delete(e.cell); out({ type: "power", s: e.s, id: it ? it.id : -1, kind: e.kind }); break; }
        case "beam": out({ type: "beam", s: e.s, hit: e.hit, x: e.x / R.U, y: e.y / R.U }); break;
        // a hit knocks coins loose onto the floor round the victim
        case "knockout": out({ type: "knockout", s: e.s, n: e.n, bounty: e.bounty, items: e.cells.map((c) => { const it = this.item(c, {}); this.coinAt.set(c, it); return it; }) }); break;
        default: out(e);
      }
    }

    // update fills the page's fighter views, alpha (0..1) of the way to the next tick.
    update(alpha) {
      this.alpha = alpha;
      const t = this.g.T, secs = (v) => Math.max(0, v - t) / R.TPS;
      for (let s = 0; s < 2; s++) {
        const F = this.g.F[s], p = this.prev[s], v = this.f[s], m = this.lastMove[s];
        v.x = (p.X + (F.X - p.X) * alpha) / R.U; v.y = (p.Y + (F.Y - p.Y) * alpha) / R.U;
        v.gold = F.Gold; v.cls = F.Class; v.shield = F.Shield; v.double = F.Double;
        const mv = this.g.Move[s];
        v.cdMax = (mv ? mv.CD : R.SpecialCD[F.Class]) / R.TPS; v.cd = secs(F.CD);
        v.dodgeCd = secs(F.DodgeCD); v.stunT = secs(F.StunT); v.blockT = secs(F.BlockT); v.feintT = secs(F.FeintT);
        v.invT = secs(F.InvT); v.dashT = secs(F.DashT);
        v.dashX = F.DashX / R.U * R.TPS; v.dashY = F.DashY / R.U * R.TPS;
        v.moveX = R.dirX[m] / 1000; v.moveY = R.dirY[m] / 1000;
      }
    }
  }

  root.Match = Match;
  root.Match.DT = DT;
})(window);
