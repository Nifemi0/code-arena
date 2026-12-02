// Code Arena brawl rules: an exact copy of gno.land/p/<ns>/brawl, so a match
// played here gives the same result when the chain replays the inputs.
// Whole numbers only: (a / b) | 0 is Go's integer division, and the random
// numbers use 32-bit unsigned maths like Go's uint32.
(function (root) {
  "use strict";
  const U = 1000, Size = 15, SizeU = Size * U, Cells = Size * Size, Mid = (Size / 2) | 0;
  const TPS = 10, Ticks = 60 * TPS, RushTicks = 10 * TPS;
  const Speed = 420, Rad = 380, Melee = 1450, Long = 5000, Magnet = 5;
  const StartCoins = 15, MaxCoins = 22, CoinEvery = 30, RushEvery = 9, PowerEvery = 120, FirstPower = 80;
  const AttackCD = 8, BlockCD = 9, BlockT = 5, FeintT = 6, DodgeCD = 13;
  const ComboGap = 20, ComboHits = 3, ComboStun = 6, Bounty = 15;
  const Decay = 500, KnockMul = 66, SubStep = 400;
  const Hunter = 0, Brawler = 1, Coward = 2, Trickster = 3, Reader = 4;
  const None = 0, Attack = 1, Block = 2, Special = 3, Dodge = 4;
  const Still = 16;
  const SpecialCD = [46, 60, 30, 84, 24];
  const Empty = 0, Wall = 1, Pad = 2, Trap = 3;
  const Shield = 0, Double = 1, Recharge = 2;
  const arenaNames = ["Tavern", "Rooftop", "Scrapyard"];
  const layouts = [
    [[7, 2, 4, 3, 10, 3, 2, 6, 5, 6, 9, 5, 12, 2], [1, 9, 7, 4], []],
    [[7, 3, 3, 7, 4, 10], [2, 5, 5, 2, 12, 3, 5, 5, 9, 1], []],
    [[7, 2, 2, 7, 10, 5, 5, 4], [7, 4], [5, 1, 1, 5, 9, 7, 12, 3]],
  ];
  const dirX = [1000, 924, 707, 383, 0, -383, -707, -924, -1000, -924, -707, -383, 0, 383, 707, 924, 0];
  const dirY = [0, 383, 707, 924, 1000, 924, 707, 383, 0, -383, -707, -924, -1000, -924, -707, -383, 0];
  const runX = dirX.map((v) => (v * Speed / 1000) | 0), runY = dirY.map((v) => (v * Speed / 1000) | 0);
  const q = (a, b) => (a / b) | 0; // Go integer division
  const abs = Math.abs, imax = Math.max;
  const jackCell = Mid * Size + Mid;

  function isqrt(n) {
    if (n <= 0) return 0;
    let r = 0, b = 1 << 30;
    while (b > n) b >>= 2;
    while (b !== 0) {
      if (n >= r + b) { n -= r + b; r = (r >> 1) + b; } else r >>= 1;
      b >>= 2;
    }
    return r;
  }

  function fighter(cls, x, y, face) {
    return { Class: cls, X: x, Y: y, VX: 0, VY: 0, Gold: 0, Shield: false, Double: false,
      CD: 0, AtkCD: 0, BlockCD: 0, BlockT: 0, FeintT: 0, InvT: 0, DashT: 0, DashX: 0, DashY: 0,
      StunT: 0, TrapT: 0, BoostT: 0, PadT: 0, SwingT: 0, DodgeCD: 0, Face: face, Cell: -1, Combo: 0, ComboT: 0 };
  }

  class Game {
    constructor(seed, classA, classB) {
      seed = seed >>> 0;
      this.Seed = seed; this.Arena = seed % 3; this.T = 0; this.End = Ticks;
      this.Floor = new Uint8Array(Cells); this.Coin = new Uint8Array(Cells); this.Power = new Uint8Array(Cells);
      this.nearWall = new Uint8Array(Cells);
      this.NCoins = 0; this.NPower = 0; this.jackpot = false; this.rushOn = false;
      this.rng = (Math.imul(seed, 7919) + 17) >>> 0;
      this.events = []; // for the page's effects only; never read by the rules
      layouts[this.Arena].forEach((list, k) => {
        for (let i = 0; i + 1 < list.length; i += 2) {
          const c = list[i + 1] * Size + list[i];
          this.Floor[c] = k + 1; this.Floor[Cells - 1 - c] = k + 1;
        }
      });
      for (let c = 0; c < Cells; c++) {
        if (this.Floor[c] !== Wall) continue;
        const x = c % Size, y = q(c, Size);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
          if (x + dx >= 0 && y + dy >= 0 && x + dx < Size && y + dy < Size) this.nearWall[(y + dy) * Size + x + dx] = 1;
      }
      this.F = [fighter(classA, 1200, 1200, 1), fighter(classB, SizeU - 1200, SizeU - 1200, -1)];
      this.Move = [null, null]; // a recipe used in place of the class special, or null
      this.Coin[jackCell] = 1; this.NCoins = 1;
      for (let i = 0; i < 200 && this.NCoins < StartCoins; i++) {
        const c = this.randCell(), x = c % Size, y = q(c, Size);
        if (abs(x - Mid) <= 1 && abs(y - Mid) <= 1) continue;
        this.spawnAt(c, false, 1);
      }
      this.F[0].Cell = -1; this.F[1].Cell = -1;
      this.nextCoin = CoinEvery; this.nextPower = FirstPower; this.powerKind = seed % 3;
    }
    rand() { this.rng = (Math.imul(this.rng, 1103515245) + 12345) >>> 0; return this.rng >>> 8; }
    randCell() { return Math.floor(this.rand() * Cells / 16777216); }
    floor(x, y) { return x < 0 || y < 0 || x >= Size || y >= Size ? Empty : this.Floor[y * Size + x]; }
    get over() { return this.T >= this.End; }
    winner() { const a = this.F[0].Gold, b = this.F[1].Gold; return a > b ? 0 : b > a ? 1 : -1; }
    emit(e) { this.events.push(e); }

    free(c) {
      if (this.Floor[c] !== Empty || this.Coin[c] !== 0 || this.Power[c] !== 0) return false;
      const x = c % Size, y = q(c, Size);
      if (x === 0 || y === 0 || x === Size - 1 || y === Size - 1) return false;
      for (let i = 0; i < 2; i++) if (q(this.F[i].X, U) === x && q(this.F[i].Y, U) === y) return false;
      return true;
    }
    spawnAt(c, power, val) { return this.place(c, Cells - 1 - c, power, val); }
    place(c, m, power, val) {
      if (c === m || !this.free(c) || !this.free(m)) return false;
      if (power) { this.Power[c] = this.Power[m] = val + 1; this.NPower += 2; }
      else { this.Coin[c] = this.Coin[m] = val; this.NCoins += 2; }
      this.emit({ type: power ? "powerSpawn" : "coinSpawn", cells: [c, m], val });
      return true;
    }
    // a mirrored pair; while a fighter trails by Bounty, coins land in its half
    spawnPair(power, val) {
      const half = power ? -1 : this.trailingHalf();
      for (let i = 0; i < 40; i++) {
        const c = this.randCell();
        if (half < 0) { if (this.spawnAt(c, power, val)) return; continue; }
        let x = c % Size, y = q(c, Size);
        if (x + y !== Size - 1 && (x + y < Size - 1) !== (half === 0)) { x = Size - 1 - x; y = Size - 1 - y; }
        if (this.place(y * Size + x, x * Size + y, power, val)) return;
      }
    }
    trailingHalf() {
      const a = this.F[0], b = this.F[1];
      let tr = a;
      if (a.Gold - b.Gold >= Bounty) tr = b; else if (b.Gold - a.Gold < Bounty) return -1;
      return q(tr.X, U) + q(tr.Y, U) < Size - 1 ? 0 : 1;
    }

    step(move0, act0, move1, act1) {
      let t = this.T;
      if (t >= this.End) return;
      if (act0 !== None || act1 !== None) {
        if (t % 2 === 0) { this.act(0, move0, act0); this.act(1, move1, act1); }
        else { this.act(1, move1, act1); this.act(0, move0, act0); }
      }
      const a = this.F[0], b = this.F[1];
      this.move(a, move0, t); this.move(b, move1, t);
      const dx = b.X - a.X, dy = b.Y - a.Y;
      if (dx < 2 * Rad && dx > -2 * Rad && dy < 2 * Rad && dy > -2 * Rad) {
        const dd = dx * dx + dy * dy;
        if (dd < 4 * Rad * Rad && dd > 0) {
          const d = isqrt(dd), push = q(2 * Rad - d, 2), nx = q(dx * push, d), ny = q(dy * push, d);
          a.X -= nx; a.Y -= ny; b.X += nx; b.Y += ny;
          this.collide(a); this.collide(b);
        }
      }
      t++; this.T = t;
      for (let s = 0; s < 2; s++) {
        const f = this.F[s], c = q(f.Y, U) * Size + q(f.X, U);
        if (c !== f.Cell) { f.Cell = c; this.land(s, t); }
      }
      if (t === (this.End / 2 | 0) && !this.jackpot) {
        this.jackpot = true;
        if (this.Coin[jackCell] === 0) this.NCoins++;
        this.Coin[jackCell] = 3;
        if (a.Cell === jackCell) a.Cell = -1;
        if (b.Cell === jackCell) b.Cell = -1;
        this.emit({ type: "jackpot", cell: jackCell });
      }
      if (t === this.End - RushTicks && !this.rushOn) { this.rushOn = true; this.nextCoin = t; this.emit({ type: "rush" }); }
      if (t >= this.nextCoin) {
        this.nextCoin = t + CoinEvery;
        let limit = MaxCoins;
        if (this.rushOn) { this.nextCoin = t + RushEvery; limit += 8; }
        if (this.NCoins + 2 <= limit) this.spawnPair(false, 1);
      }
      if (t >= this.nextPower) {
        this.nextPower = t + PowerEvery;
        if (this.NPower === 0) { const kind = this.powerKind; this.powerKind = (this.powerKind + 1) % 3; this.spawnPair(true, kind); }
      }
    }

    move(me, dir, t) {
      if (dir === Still && me.VX === 0 && me.VY === 0 && t >= me.DashT) return;
      let vx, vy;
      if (t < me.DashT) { vx = me.DashX; vy = me.DashY; }
      else {
        if (t < me.BoostT || t < me.StunT || t < me.BlockT) {
          let sp = Speed;
          if (t < me.BoostT) sp = q(Speed * 18, 10);
          if (t < me.StunT) sp = q(sp, 4);
          if (t < me.BlockT) sp = q(sp, 2);
          vx = q(dirX[dir] * sp, 1000); vy = q(dirY[dir] * sp, 1000);
        } else { vx = runX[dir]; vy = runY[dir]; }
        if (me.VX !== 0 || me.VY !== 0) {
          vx += me.VX; vy += me.VY;
          me.VX = q(me.VX * Decay, 1000); me.VY = q(me.VY * Decay, 1000);
        }
      }
      if (vx === 0 && vy === 0) return;
      if (vx > -SubStep && vx < SubStep && vy > -SubStep && vy < SubStep) {
        me.X += vx; me.Y += vy; this.collide(me);
      } else {
        const n = q(imax(abs(vx), abs(vy)) + SubStep - 1, SubStep);
        for (let i = 0; i < n; i++) {
          me.X += q(vx * (i + 1), n) - q(vx * i, n);
          me.Y += q(vy * (i + 1), n) - q(vy * i, n);
          this.collide(me);
        }
      }
      if (vx > 30) me.Face = 1; else if (vx < -30) me.Face = -1;
    }

    collide(me) {
      if (me.X < Rad) me.X = Rad; else if (me.X > SizeU - Rad) me.X = SizeU - Rad;
      if (me.Y < Rad) me.Y = Rad; else if (me.Y > SizeU - Rad) me.Y = SizeU - Rad;
      if (!this.nearWall[q(me.Y, U) * Size + q(me.X, U)]) return;
      const x0c = q(me.X - Rad, U), x1c = q(me.X + Rad, U), y0c = q(me.Y - Rad, U), y1c = q(me.Y + Rad, U);
      for (let wy = y0c; wy <= y1c; wy++) for (let wx = x0c; wx <= x1c; wx++) {
        if (wx >= Size || wy >= Size || this.Floor[wy * Size + wx] !== Wall) continue;
        const x0 = wx * U + 80, x1 = wx * U + 920, y0 = wy * U + 80, y1 = wy * U + 920;
        let px = me.X, py = me.Y;
        if (px < x0) px = x0; else if (px > x1) px = x1;
        if (py < y0) py = y0; else if (py > y1) py = y1;
        const dx = me.X - px, dy = me.Y - py, dd = dx * dx + dy * dy;
        if (dd >= Rad * Rad) continue;
        const d = isqrt(dd);
        if (d > 0) { me.X = px + q(dx * Rad, d); me.Y = py + q(dy * Rad, d); }
        else me.X = x0 - Rad;
      }
    }

    land(s, t) {
      const me = this.F[s], c = me.Cell;
      const v = this.Coin[c];
      if (v !== 0) { this.Coin[c] = 0; this.NCoins--; this.collect(s, v, c, false); }
      const p = this.Power[c];
      if (p !== 0) {
        this.Power[c] = 0; this.NPower--;
        if (p - 1 === Shield) me.Shield = true; else if (p - 1 === Double) me.Double = true; else me.CD = 0;
        this.emit({ type: "power", s, cell: c, kind: p - 1 });
      }
      const k = this.Floor[c];
      if (k === Trap) {
        if (t >= me.TrapT && t >= me.DashT) {
          me.TrapT = t + 12; me.StunT = imax(me.StunT, t + 3);
          if (me.Gold > 0) me.Gold--;
          this.emit({ type: "trap", s, cell: c });
        }
      } else if (k === Pad) {
        if (t >= me.PadT) { me.BoostT = t + 9; me.PadT = t + 10; this.emit({ type: "pad", s, cell: c }); }
      }
    }

    collect(s, val, cell, pulled) {
      const me = this.F[s];
      if (me.Double) { val *= 2; me.Double = false; }
      me.Gold += val;
      this.emit({ type: "coin", s, cell, n: val, pulled });
    }

    // hit: a landed blow knocks gold out of the rival onto the floor and counts towards a combo
    hit(s, n) {
      const t = this.T, me = this.F[s], o = this.F[1 - s];
      o.Combo = 0;
      if (t < me.ComboT) me.Combo++; else me.Combo = 1;
      me.ComboT = t + ComboGap;
      if (me.Combo >= ComboHits) { me.Combo = 0; o.StunT = imax(o.StunT, t + ComboStun); this.emit({ type: "combo", s }); }
      const bounty = o.Gold - me.Gold >= Bounty;
      if (bounty) n *= 2;
      if (n > 0 && o.Shield) { n--; o.Shield = false; this.emit({ type: "shieldBreak", s: 1 - s }); }
      if (n > o.Gold) n = o.Gold;
      if (n <= 0) return;
      o.Gold -= n;
      const cells = this.drop(o, me, n);
      this.emit({ type: "knockout", s, n, cells, bounty });
    }
    // drop scatters n coins round the victim, each on the free inner-ring square nearest the hitter
    drop(victim, hitter, n) {
      const cx = q(victim.X, U), cy = q(victim.Y, U), cells = [];
      for (; n > 0; n--) {
        let best = -1, bd = 0;
        for (let k = 0; k < 24; k++) {
          if (k === 8 && best >= 0) break;
          const x = cx + ringX[k], y = cy + ringY[k];
          if (x < 1 || y < 1 || x >= Size - 1 || y >= Size - 1 || !this.free(y * Size + x)) continue;
          const dx = x * U + U / 2 - hitter.X, dy = y * U + U / 2 - hitter.Y, d = dx * dx + dy * dy;
          if (best < 0 || d < bd) { best = y * Size + x; bd = d; }
        }
        if (best < 0) { hitter.Gold += n; break; }
        this.Coin[best] = 1; this.NCoins++; cells.push(best);
      }
      return cells;
    }

    steal(s, n) {
      const thief = this.F[s], victim = this.F[1 - s];
      if (n > 0 && victim.Shield) { n--; victim.Shield = false; this.emit({ type: "shieldBreak", s: 1 - s }); }
      if (n > victim.Gold) n = victim.Gold;
      if (n <= 0) return;
      victim.Gold -= n; thief.Gold += n;
      this.emit({ type: "steal", s, n });
    }

    act(s, dir, action) {
      if (action === None) return;
      const t = this.T, me = this.F[s], o = this.F[1 - s];
      const mx = dirX[dir], my = dirY[dir];
      if (action === Dodge) {
        if (t < me.DodgeCD) return;
        me.DodgeCD = t + DodgeCD; me.StunT = 0;
        let dx = mx, dy = my;
        if (dx === 0 && dy === 0) { dx = me.X - o.X; dy = me.Y - o.Y; }
        dash(me, dx, dy, 2400, 2, t);
        me.InvT = imax(me.InvT, t + 4);
        this.emit({ type: "dodge", s });
        return;
      }
      if (t < me.StunT) return;
      const ex = me.X - o.X, ey = me.Y - o.Y, dd = ex * ex + ey * ey;
      const oBlocks = t < o.BlockT || t < o.FeintT, oSafe = t < o.InvT;
      if (action === Attack) {
        if (t < me.AtkCD) return;
        me.AtkCD = t + AttackCD; me.SwingT = t + 3;
        const inReach = dd <= Melee * Melee && !oSafe;
        this.emit({ type: "swing", s, hit: inReach });
        if (!inReach) return;
        if (oBlocks) {
          this.emit({ type: "parry", s: 1 - s });
          me.Combo = 0; this.steal(1 - s, ParryGold); me.StunT = t + 5; me.AtkCD = t + 9;
        } else { this.hit(s, 1); knock(o, me, 3); }
      } else if (action === Block) {
        if (t < me.BlockCD) return;
        me.BlockCD = t + BlockCD; me.BlockT = t + BlockT;
        this.emit({ type: "block", s });
      } else if (action === Special) {
        if (t < me.CD) return;
        const r = this.Move[s];
        if (r) { me.CD = t + r.CD; this.recipe(s, r, mx, my, dd, oBlocks, oSafe); return; }
        me.CD = t + SpecialCD[me.Class];
        this.special(s, mx, my, dd, oBlocks, oSafe);
      }
    }

    special(s, mx, my, dd, oBlocks, oSafe) {
      const t = this.T, me = this.F[s], o = this.F[1 - s];
      this.emit({ type: "special", s, cls: me.Class });
      switch (me.Class) {
        case Hunter: {
          const hit = dd <= Long * Long && !oSafe && this.clear(me, o);
          this.emit({ type: "beam", s, hit, x: o.X, y: o.Y });
          if (hit) { this.hit(s, 1); knock(o, me, 2); o.StunT = imax(o.StunT, t + 5); }
          break;
        }
        case Brawler:
          if (dd <= (Melee + 150) * (Melee + 150) && !oSafe) {
            this.hit(s, oBlocks ? 1 : 2); knock(o, me, 9); o.StunT = imax(o.StunT, t + 4);
            this.emit({ type: "haymaker", s, hit: true });
          } else {
            dash(me, o.X - me.X, o.Y - me.Y, 1400, 2, t);
            this.emit({ type: "haymaker", s, hit: false });
          }
          break;
        case Coward: {
          let dx = mx, dy = my;
          if (dx === 0 && dy === 0) {
            const c = this.nearestCoin(me, Size);
            if (c >= 0) { dx = (c % Size) * U + U / 2 - me.X; dy = q(c, Size) * U + U / 2 - me.Y; }
            else { dx = me.X - o.X; dy = me.Y - o.Y; }
          }
          dash(me, dx, dy, 4000, 3, t); me.InvT = t + 7; me.Shield = true;
          break;
        }
        case Trickster:
          me.FeintT = t + FeintT;
          if (dd <= Melee * Melee && t >= o.SwingT && !oSafe) this.hit(s, 1);
          break;
        case Reader: {
          let n = 0;
          for (let k = 0; k < 2; k++) {
            const c = this.nearestCoin(me, Magnet);
            if (c < 0) break;
            const v = this.Coin[c]; this.Coin[c] = 0; this.NCoins--; this.collect(s, v, c, true); n++;
          }
          this.emit({ type: "magnet", s, n });
          break;
        }
      }
    }

    equip(s, r) { this.Move[s] = r || null; }
    hits(me, o, r, dd, oSafe) { const d = reach[r]; return !oSafe && dd <= d * d && (r === 1 || this.clear(me, o)); }

    // recipe runs side s's move recipe (see the move recipes section below).
    recipe(s, rec, mx, my, dd, oBlocks, oSafe) {
      const t = this.T, me = this.F[s], o = this.F[1 - s];
      this.emit({ type: "special", s, cls: me.Class, move: rec.Name });
      for (const e of rec.Fx) {
        switch (e.Kind) {
          case "D": {
            let dx = me.X - o.X, dy = me.Y - o.Y;
            if (e.B === DashSteer) { if (mx !== 0 || my !== 0) { dx = mx; dy = my; } }
            else if (e.B === DashRival) { dx = -dx; dy = -dy; }
            else if (e.B === DashCoin) {
              const c = this.nearestCoin(me, Size);
              if (c >= 0) { dx = (c % Size) * U + U / 2 - me.X; dy = q(c, Size) * U + U / 2 - me.Y; }
            }
            dash(me, dx, dy, e.A * 500, q(e.A + 2, 3), t);
            this.emit({ type: "dodge", s });
            break;
          }
          case "S": {
            const hit = this.hits(me, o, e.B, dd, oSafe);
            if (e.B > 1) this.emit({ type: "beam", s, hit, x: o.X, y: o.Y });
            if (hit) this.hit(s, oBlocks ? e.A - 1 : e.A);
            break;
          }
          case "P": {
            let n = 0;
            for (let k = 0; k < e.A; k++) {
              const c = this.nearestCoin(me, e.B);
              if (c < 0) break;
              const v = this.Coin[c]; this.Coin[c] = 0; this.NCoins--; this.collect(s, v, c, true); n++;
            }
            this.emit({ type: "magnet", s, n });
            break;
          }
          case "H": me.Shield = true; break;
          case "T": if (!oBlocks && this.hits(me, o, e.B, dd, oSafe)) o.StunT = imax(o.StunT, t + e.A); break;
          case "I": me.InvT = imax(me.InvT, t + e.A); break;
          case "K": {
            const hit = this.hits(me, o, e.B, dd, oSafe);
            if (hit) knock(o, me, e.A);
            this.emit({ type: "haymaker", s, hit });
            break;
          }
        }
      }
    }

    nearestCoin(me, r) {
      const cx = q(me.X, U), cy = q(me.Y, U);
      let best = -1, bd = 0;
      const lim = (r * U + U / 2) * (r * U + U / 2);
      for (let y = cy - r; y <= cy + r; y++) {
        if (y < 0 || y >= Size) continue;
        for (let x = cx - r; x <= cx + r; x++) {
          if (x < 0 || x >= Size || this.Coin[y * Size + x] === 0) continue;
          const dx = x * U + U / 2 - me.X, dy = y * U + U / 2 - me.Y, d = dx * dx + dy * dy;
          if (d <= lim && (best < 0 || d < bd)) { best = y * Size + x; bd = d; }
        }
      }
      return best;
    }

    clear(a, b) {
      const dx = b.X - a.X, dy = b.Y - a.Y, steps = q(isqrt(dx * dx + dy * dy) + 199, 200);
      for (let i = 1; i < steps; i++) {
        const x = a.X + q(dx * i, steps), y = a.Y + q(dy * i, steps), cx = q(x, U), cy = q(y, U);
        if (this.Floor[cy * Size + cx] === Wall) {
          const lx = x - cx * U, ly = y - cy * U;
          if (lx > 100 && lx < 900 && ly > 100 && ly < 900) return false;
        }
      }
      return true;
    }
  }

  const ringX = [1, 1, 0, -1, -1, -1, 0, 1, 2, 2, 2, 2, 2, 1, 0, -1, -2, -2, -2, -2, -2, -1, 0, 1];
  const ringY = [0, 1, 1, 1, 0, -1, -1, -1, -2, -1, 0, 1, 2, 2, 2, 2, 2, 1, 0, -1, -2, -2, -2, -2];
  function knock(t, from, power) {
    const dx = t.X - from.X, dy = t.Y - from.Y;
    let l = isqrt(dx * dx + dy * dy); if (l === 0) l = 1;
    t.VX += q(dx * power * KnockMul, l); t.VY += q(dy * power * KnockMul, l);
  }
  function dash(me, dx, dy, length, ticks, t) {
    let l = isqrt(dx * dx + dy * dy); if (l === 0) l = 1;
    me.DashT = t + ticks; me.DashX = q(q(dx * length, l), ticks); me.DashY = q(q(dy * length, l), ticks);
  }

  // inputs: one character per tick, value = move + 17*action
  const alphabet = "#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_`abcdefghijklmnopqrstuvwxyz{|}~!";
  const decMove = {}, decAct = {};
  for (let i = 0; i < 17 * 5; i++) { decMove[alphabet[i]] = i % 17; decAct[alphabet[i]] = (i / 17) | 0; }
  const encode = (move, act) => alphabet[move + 17 * act];
  const decode = (c) => [decMove[c], decAct[c]];

  // duel replays a run (A) against a ghost (B, turned round), like brawl.Duel.
  function duel(seed, classA, classB, inA, inB) {
    const g = new Game(seed, classA, classB);
    for (let t = 0; t < Ticks; t++) {
      let m0 = Still, a0 = None, m1 = Still, a1 = None;
      if (t < inA.length) [m0, a0] = decode(inA[t]);
      if (t < inB.length) { [m1, a1] = decode(inB[t]); if (m1 !== Still) m1 = (m1 + 8) % 16; }
      g.step(m0, a0, m1, a1);
    }
    return [g.F[0].Gold, g.F[1].Gold];
  }

  // ---------- house bots (brawl/bot.gno) ----------
  const Easy = 0, Normal = 1, Hard = 2;
  const botLevels = [
    { think: 4, idle: 30, fight: 600, reach: 8, guard: 0 },
    { think: 3, idle: 80, fight: 900, reach: 8, guard: 150 },
    { think: 2, idle: 0, fight: 200, reach: 8, guard: 250 },
  ];
  const BotClass = [[Coward, Trickster, Reader], [Hunter, Brawler, Reader], [Brawler, Hunter, Trickster]];
  function toward(dx, dy) {
    if (dx === 0 && dy === 0) return Still;
    const ax = abs(dx), ay = abs(dy);
    let j = 4;
    if (ay * 1000 < ax * 199) j = 0;
    else if (ay * 1000 < ax * 668) j = 1;
    else if (ay * 1000 < ax * 1497) j = 2;
    else if (ay * 1000 < ax * 5027) j = 3;
    if (dx >= 0 && dy >= 0) return j;
    if (dx < 0 && dy >= 0) return 8 - j;
    if (dx < 0) return 8 + j;
    return (16 - j) % 16;
  }
  function ringCoin(g, me, r) {
    const cx = q(me.X, U), cy = q(me.Y, U);
    let best = -1, bd = 0, found = -1;
    for (let k = 0; k <= r; k++) {
      if (found >= 0 && k > found + 1) break;
      for (let y = cy - k; y <= cy + k; y++) {
        if (y < 0 || y >= Size) continue;
        const step = (y === cy - k || y === cy + k || k === 0) ? 1 : 2 * k;
        for (let x = cx - k; x <= cx + k; x += step) {
          if (x < 0 || x >= Size || g.Coin[y * Size + x] === 0) continue;
          const dx = x * U + U / 2 - me.X, dy = y * U + U / 2 - me.Y, d = dx * dx + dy * dy;
          if (best < 0 || d < bd) { best = y * Size + x; bd = d; if (found < 0) found = k; }
        }
      }
    }
    return best;
  }
  // gold on the fighter's square or one of the 8 round it, or -1
  function looseCoin(g, me) {
    const cx = q(me.X, U), cy = q(me.Y, U);
    if (g.Coin[cy * Size + cx] !== 0) return cy * Size + cx;
    for (let k = 0; k < 8; k++) {
      const x = cx + ringX[k], y = cy + ringY[k];
      if (x >= 0 && y >= 0 && x < Size && y < Size && g.Coin[y * Size + x] !== 0) return y * Size + x;
    }
    return -1;
  }
  class Bot {
    constructor(level, seed) {
      this.Level = level; this.rng = (Math.imul(seed >>> 0, 2654435761 | 0) + 1) >>> 0;
      this.wait = 0; this.dir = Still; this.target = -1; this.rescan = 0; this.stuck = 0; this.lastX = 0; this.lastY = 0; this.turn = 0;
    }
    rand(n) { this.rng = (Math.imul(this.rng, 1103515245) + 12345) >>> 0; return (this.rng >>> 8) % n; }
    act(g, s) {
      const lv = botLevels[this.Level], me = g.F[s], o = g.F[1 - s];
      const think = this.wait === 0;
      if (!think) this.wait--;
      else {
        this.wait = lv.think - 1;
        if (this.rand(1000) < lv.idle) this.dir = Still;
        else {
          let tx = o.X, ty = o.Y;
          const ex = o.X - me.X, ey = o.Y - me.Y, od = ex * ex + ey * ey;
          const loose = looseCoin(g, me); // gold right next to it comes first
          const chase = loose < 0 && o.Gold > 0 && od < 2500 * 2500 && (o.Gold >= me.Gold || od < 1600 * 1600) && this.rand(1000) < lv.fight;
          if (!chase) {
            if (loose >= 0) this.target = loose;
            else if (g.Coin[jackCell] === 3) this.target = jackCell;
            else if (this.target < 0 || g.Coin[this.target] === 0 || this.rescan <= 0) { this.target = ringCoin(g, me, lv.reach); this.rescan = 10; }
            this.rescan--;
            if (this.target >= 0) { tx = (this.target % Size) * U + U / 2; ty = q(this.target, Size) * U + U / 2; }
          }
          this.dir = toward(tx - me.X, ty - me.Y);
          if (this.stuck > 2) {
            this.dir = this.turn === 0 ? (this.dir + 4) % 16 : (this.dir + 12) % 16;
            this.turn = 1 - this.turn; this.stuck = 0; this.wait = 3;
          }
        }
      }
      if (this.dir !== Still && abs(me.X - this.lastX) + abs(me.Y - this.lastY) < 60) this.stuck++; else this.stuck = 0;
      this.lastX = me.X; this.lastY = me.Y;
      let act = None;
      if (lv.fight > 0) {
        const t = g.T, ex = me.X - o.X, ey = me.Y - o.Y, dd = ex * ex + ey * ey;
        if (think && t >= me.CD && this.pays(g, me, o, dd)) act = Special;
        else if (dd <= Melee * Melee && o.Gold > 0 && t >= me.AtkCD) act = Attack;
        else if (lv.guard > 0 && dd <= Melee * Melee && t >= o.AtkCD && t >= me.BlockCD && me.Gold > 0 && this.rand(1000) < lv.guard) act = Block;
      }
      return [this.dir, act];
    }
    pays(g, me, o, dd) { return specialPays(g, me, o, dd, this.dir, this.target); }
  }
  function specialPays(g, me, o, dd, dir, target) {
    switch (me.Class) {
      case Hunter: return dd <= Long * Long && o.Gold > 0 && g.clear(me, o);
      case Brawler: case Trickster: return dd <= Melee * Melee && o.Gold > 0;
      case Coward: return dd < 2000 * 2000 && me.Gold > 0 && dir !== Still;
      case Reader: return target >= 0 && g.Coin[target] !== 0 &&
        abs((target % Size) * U + U / 2 - me.X) <= Magnet * U && abs(q(target, Size) * U + U / 2 - me.Y) <= Magnet * U;
    }
    return false;
  }

  // ---------- bot profiles (brawl/profile.gno) ----------
  // A bot as 11 letter-digit traits, e.g. "c1t3i1f6j8r6a7b2s5d4k0".
  const ProfileLen = 22, profileKeys = "ctifjrabsdk";
  const profileFields = ["Class", "Think", "Idle", "Chase", "Jackpot", "Reach", "Attack", "Block", "Special", "Dodge", "Keep"];
  const profileLo = [0, 3, 0, 0, 0, 1, 0, 0, 0, 0, 0], profileHi = [4, 9, 9, 9, 9, 8, 9, 9, 9, 9, 5];
  // parseProfile returns { p } or { err }: the same profiles the chain accepts.
  function parseProfile(s) {
    if (typeof s !== "string" || s.length !== ProfileLen) return { err: "profile: 11 letter-digit pairs, like c1t3i1f6j8r6a7b2s5d4k0" };
    const p = {};
    for (let i = 0; i < 11; i++) {
      if (s[2 * i] !== profileKeys[i]) return { err: "profile: expected " + profileKeys[i] + " at " + (2 * i + 1) };
      const v = s.charCodeAt(2 * i + 1) - 48;
      if (!(v >= profileLo[i] && v <= profileHi[i])) return { err: "profile: " + profileKeys[i] + " is " + profileLo[i] + " to " + profileHi[i] };
      p[profileFields[i]] = v;
    }
    return { p };
  }
  function mustProfile(s) {
    const { p, err } = parseProfile(s);
    if (err) throw new Error(err);
    return p;
  }
  const profileString = (p) => profileFields.map((f, i) => profileKeys[i] + p[f]).join("");
  class ProfileBot {
    constructor(p, seed) {
      this.P = Object.assign({}, p); this.rng = (Math.imul(seed >>> 0, 2654435761 | 0) + 7) >>> 0;
      this.wait = 0; this.dir = Still; this.target = -1; this.rescan = 0; this.stuck = 0; this.lastX = 0; this.lastY = 0; this.turn = 0; this.gold = 0;
    }
    rand(n) { this.rng = (Math.imul(this.rng, 1103515245) + 12345) >>> 0; return (this.rng >>> 8) % n; }
    act(g, s) {
      const p = this.P, me = g.F[s], o = g.F[1 - s];
      const ex = o.X - me.X, ey = o.Y - me.Y, od = ex * ex + ey * ey;
      const think = this.wait === 0;
      if (!think) this.wait--;
      else {
        this.wait = p.Think - 1;
        if (this.rand(1000) < p.Idle * 50) this.dir = Still;
        else {
          const kr = p.Keep * U;
          if (me.Gold > o.Gold && od < kr * kr) this.dir = toward(-ex, -ey);
          else {
            let tx = o.X, ty = o.Y;
            if (!(o.Gold > 0 && od < 3000 * 3000 && this.rand(1000) < p.Chase * 111)) {
              if (g.Coin[jackCell] === 3 && this.rand(1000) < p.Jackpot * 111) this.target = jackCell;
              else if (this.rescan <= 0 || this.target >= 0 && (g.Coin[this.target] === 0 || this.target === jackCell)) {
                this.target = ringCoin(g, me, p.Reach); this.rescan = this.target < 0 ? 3 : 10;
              }
              this.rescan--;
              if (this.target >= 0) { tx = (this.target % Size) * U + U / 2; ty = q(this.target, Size) * U + U / 2; }
            }
            this.dir = toward(tx - me.X, ty - me.Y);
          }
          if (this.stuck > 2) {
            this.dir = this.turn === 0 ? (this.dir + 4) % 16 : (this.dir + 12) % 16;
            this.turn = 1 - this.turn; this.stuck = 0; this.wait = 3;
          }
        }
      }
      if (this.dir !== Still && abs(me.X - this.lastX) + abs(me.Y - this.lastY) < 60) this.stuck++; else this.stuck = 0;
      this.lastX = me.X; this.lastY = me.Y;
      const lost = me.Gold < this.gold;
      this.gold = me.Gold;
      const t = g.T, near = od <= Melee * Melee;
      let act = None;
      if (lost && t >= me.DodgeCD && this.rand(1000) < p.Dodge * 111) act = Dodge;
      else if (think && t >= me.CD && specialPays(g, me, o, od, this.dir, this.target) && this.rand(1000) < p.Special * 111) act = Special;
      else if (near && o.Gold > 0 && t >= me.AtkCD && this.rand(1000) < p.Attack * 111) act = Attack;
      else if (near && t >= me.BlockCD && this.rand(1000) < p.Block * 111) act = Block;
      return [this.dir, act];
    }
  }
  // versusProfile is brawl.VersusProfile: a run against a profile bot.
  function versusProfile(seed, classA, profile, inA) {
    const p = mustProfile(profile), g = new Game(seed, classA, p.Class), b = new ProfileBot(p, seed);
    for (let t = 0; t < Ticks; t++) {
      let m0 = Still, a0 = None;
      if (t < inA.length) [m0, a0] = decode(inA[t]);
      const [m1, a1] = b.act(g, 1);
      g.step(m0, a0, m1, a1);
    }
    return [g.F[0].Gold, g.F[1].Gold];
  }
  function versus(seed, classA, level, inA) {
    const g = new Game(seed, classA, BotClass[level][(seed >>> 0) % 3]), b = new Bot(level, seed);
    for (let t = 0; t < Ticks; t++) {
      let m0 = Still, a0 = None;
      if (t < inA.length) [m0, a0] = decode(inA[t]);
      const [m1, a1] = b.act(g, 1);
      g.step(m0, a0, m1, a1);
    }
    return [g.F[0].Gold, g.F[1].Gold];
  }

  // nearest of the 16 directions to a stick vector (board units, y down); Still if tiny
  function dirOf(x, y) {
    if (x * x + y * y < 0.04) return Still;
    let best = 0, bv = -Infinity;
    for (let d = 0; d < 16; d++) { const v = dirX[d] * x + dirY[d] * y; if (v > bv) { bv = v; best = d; } }
    return best;
  }

  // ---------- move recipes (brawl/recipe.gno) ----------
  // A special move written as data: "name/cooldown/effects", e.g.
  // "Blink Thief/60/D82S11". See recipe.gno for the format and the budget.
  const MinCD = 20, MaxCD = 200, MaxEffects = 3, MaxName = 16;
  const DashSteer = 0, DashRival = 1, DashCoin = 2, DashAway = 3;
  const reach = [0, Melee, 2400, 3300, 4200, Long];
  // per effect letter: [aLo, aHi, bLo, bHi]
  const fxLimits = { D: [1, 8, 0, 3], S: [1, 3, 1, 5], P: [1, 3, 1, 5], H: [0, 0, 0, 0], T: [1, 9, 1, 5], I: [1, 9, 0, 0], K: [1, 9, 1, 5] };
  function fxCost(e) {
    const a = e.A, b = e.B;
    switch (e.Kind) {
      case "D": return q(a * (a + 1), 2);
      case "S": return q(a * (a + 1), 2) * (28 + 4 * b);
      case "P": return a * (4 * b + 4);
      case "H": return 80;
      case "T": return a * (2 * b + 4);
      case "I": return 5 * a;
      case "K": return q(a * (b + 1) + 2, 3);
    }
    return 0;
  }
  function recipeCost(r) {
    let c = 0, top = 0;
    for (const e of r.Fx) { const v = fxCost(e); c += v; if (v > top) top = v; }
    c += q(c - top, 2);
    return c < MinCD ? MinCD : c;
  }
  const nameOk = (c) => /^[A-Za-z0-9 '-]$/.test(c);
  // parseRecipe returns { r } or { err }: the same recipes the chain accepts.
  function parseRecipe(s) {
    const fail = (err) => ({ err });
    const parts = s.split("/");
    if (parts.length !== 3) return fail("recipe: name/cooldown/effects");
    const [name, cds, fx] = parts;
    if (name.length === 0 || name.length > MaxName || name[0] === " " || name[name.length - 1] === " ")
      return fail("recipe: name is 1 to 16 characters, no space at either end");
    for (const c of name) if (!nameOk(c)) return fail("recipe: name uses letters, digits, spaces, - and ' only");
    if (!/^[1-9][0-9]{0,2}$/.test(cds)) return fail("recipe: bad cooldown");
    const cd = +cds;
    if (cd < MinCD || cd > MaxCD) return fail(`recipe: cooldown is ${MinCD} to ${MaxCD} ticks`);
    if (fx.length === 0 || fx.length % 3 !== 0 || fx.length > 3 * MaxEffects) return fail("recipe: 1 to 3 effects of 3 characters");
    const r = { Name: name, CD: cd, Fx: [] };
    for (let i = 0; i < fx.length; i += 3) {
      const k = fx[i], x = fx.charCodeAt(i + 1) - 48, y = fx.charCodeAt(i + 2) - 48, lim = fxLimits[k];
      if (!Object.prototype.hasOwnProperty.call(fxLimits, k)) return fail("recipe: unknown effect " + k);
      if (x < lim[0] || x > lim[1] || y < lim[2] || y > lim[3]) return fail("recipe: effect " + fx.slice(i, i + 3) + " out of range");
      if (r.Fx.some((e) => e.Kind === k)) return fail("recipe: effect " + k + " twice");
      r.Fx.push({ Kind: k, A: x, B: y });
    }
    const c = recipeCost(r);
    if (cd < c) return fail("recipe: these effects need a cooldown of at least " + c);
    return { r };
  }
  function mustRecipe(s) {
    if (!s) return null;
    const { r, err } = parseRecipe(s);
    if (err) throw new Error(err);
    return r;
  }
  const recipeString = (r) => r.Name + "/" + r.CD + "/" + r.Fx.map((e) => e.Kind + e.A + e.B).join("");
  // versusMove is brawl.VersusMove: a run with a recipe for side A against a house bot.
  function versusMove(seed, classA, level, inA, moveA) {
    const g = new Game(seed, classA, BotClass[level][(seed >>> 0) % 3]), b = new Bot(level, seed);
    g.equip(0, mustRecipe(moveA));
    for (let t = 0; t < Ticks; t++) {
      let m0 = Still, a0 = None;
      if (t < inA.length) [m0, a0] = decode(inA[t]);
      const [m1, a1] = b.act(g, 1);
      g.step(m0, a0, m1, a1);
    }
    return [g.F[0].Gold, g.F[1].Gold];
  }

  // ---------- smart plans (brawl/plan.gno) ----------
  // A side's moves as plain text, run tick by tick against the live match.
  // See plan.gno for the words. parsePlan returns { plan } or { error }.
  const MaxPlan = 500, PlanTicks = 300, GotoTicks = 60, GuardReach = 1500, AutoTicks = 60, ParryGold = 3, StanceSlow = 3;
  const stepRun = 0, stepWait = 1, stepButton = 2, stepGoto = 3, stepCollect = 4, stepChase = 5, stepFlee = 6, stepIfNear = 7, stepAuto = 8, stepGuard = 9, stepStrike = 10;
  const planDirs = { E: 0, SE: 2, S: 4, SW: 6, W: 8, NW: 10, N: 12, NE: 14 };
  const planButtons = { attack: Attack, block: Block, special: Special, dodge: Dodge };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const planSpace = (c) => c === " " || c === "\t" || c === "\r" || c === "," || c === "(" || c === ")";
  function planFields(s) {
    const f = [];
    let w = -1;
    for (let i = 0; i <= s.length; i++) {
      if (i < s.length && !planSpace(s[i]) && s[i] !== ":") { if (w < 0) w = i; continue; }
      if (w >= 0) { f.push(s.slice(w, i)); w = -1; }
      if (i < s.length && s[i] === ":") f.push(":");
    }
    return f;
  }
  function planTrim(s) {
    let a = 0, b = s.length;
    const sp = (c) => c === " " || c === "\t" || c === "\r";
    while (a < b && sp(s[a])) a++;
    while (b > a && sp(s[b - 1])) b--;
    return s.slice(a, b);
  }
  function planNum(s) {
    if (s.length === 0 || s.length > 3) return -1;
    let v = 0;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c < 48 || c > 57) return -1; v = v * 10 + c - 48; }
    return v;
  }
  function planTicks(s) { const n = planNum(s); return n < 1 || n > PlanTicks ? [0, "ticks must be 1 to " + PlanTicks] : [n, ""]; }
  function planNear(s) {
    const dot = s.lastIndexOf(".");
    let whole = s, tenth = "";
    if (dot >= 0) { whole = s.slice(0, dot); tenth = s.slice(dot + 1); if (tenth.length !== 1 && tenth.length !== 2) return -1; }
    const w = planNum(whole);
    if (w < 0 || whole.length > 2) return -1;
    let d = w * U;
    if (tenth !== "") { let v = planNum(tenth); if (v < 0) return -1; if (tenth.length === 1) v *= 10; d += v * 10; }
    return d < 100 || d > Size * U ? -1 : d;
  }
  function parseStep(f) {
    const word = f[0].toLowerCase();
    if (own(planButtons, word)) {
      if (f.length !== 1) return [null, "a button takes no number"];
      return [{ kind: stepButton, n: 1, act: planButtons[word] }, ""];
    }
    let st, err = "", n;
    switch (word) {
      case "run": {
        if (f.length !== 3) return [null, "use run <dir> <ticks>"];
        const up = f[1].toUpperCase();
        const d = own(planDirs, up) ? planDirs[up] : planNum(f[1]);
        if (!own(planDirs, up) && (d < 0 || d > 15)) return [null, "direction is N, NE, E, SE, S, SW, W, NW or 0-15"];
        [n, err] = planTicks(f[2]);
        st = { kind: stepRun, dir: d, n };
        break;
      }
      case "wait": case "collect": case "chase": case "flee": case "auto":
        if (f.length !== 2) return [null, "use " + word + " <ticks>"];
        [n, err] = planTicks(f[1]);
        st = { kind: { wait: stepWait, collect: stepCollect, chase: stepChase, flee: stepFlee, auto: stepAuto }[word], n };
        break;
      case "goto": {
        if (f.length !== 3 && f.length !== 4) return [null, "use goto <x>,<y> [ticks]"];
        const x = planNum(f[1]), y = planNum(f[2]);
        if (x < 0 || x >= Size || y < 0 || y >= Size) return [null, "squares are 0 to 14"];
        st = { kind: stepGoto, x, y, n: GotoTicks };
        if (f.length === 4) { [n, err] = planTicks(f[3]); st.n = n; }
        break;
      }
      case "guard": {
        const w = f.length === 2 ? f[1].toLowerCase() : "";
        if (w !== "on" && w !== "off") return [null, "use guard on or guard off"];
        st = { kind: stepGuard, n: w === "on" ? 1 : 0 };
        break;
      }
      case "strike": {
        const w = f.length === 2 ? f[1].toLowerCase() : "";
        if (w !== "on" && w !== "off") return [null, "use strike on or strike off"];
        st = { kind: stepStrike, n: w === "on" ? 1 : 0 };
        break;
      }
      case "ahead": case "behind": {
        if (f.length < 4 || f[2] !== ":") return [null, "use " + word + " <gold>: <step>"];
        const gap = planNum(f[1]);
        if (gap < 1 || gap > 99) return [null, "gold gap is 1 to 99"];
        const w2 = f[3].toLowerCase();
        if (w2 === "ahead" || w2 === "behind") return [null, "one condition per step"];
        const [inner, ierr] = parseStep(f.slice(3));
        if (ierr) return [null, ierr];
        inner.cond = { ahead: word === "ahead", gap };
        return [inner, ""];
      }
      case "if": {
        if (f.length === 5 && f[3] === ":") f = [f[0], f[1], f[2], f[4]];
        if (f.length !== 4 || f[1].toLowerCase() !== "near") return [null, "use if near <squares>: <button>"];
        const d = planNear(f[2]);
        if (d < 0) return [null, "distance is 0.1 to 15 squares"];
        const b = f[3].toLowerCase();
        if (!own(planButtons, b)) return [null, "button is attack, block, special or dodge"];
        st = { kind: stepIfNear, n: 1, near: d, act: planButtons[b] };
        break;
      }
      default: return [null, "unknown word \"" + f[0] + "\""];
    }
    return [st, err];
  }
  class Plan {
    constructor(steps) {
      this.steps = steps; this.i = 0; this.on = false; this.left = 0; this.dir = Still; this.target = -1; this.look = 0;
      this.stuck = 0; this.lastX = 0; this.lastY = 0; this.turn = 0; this.hold = 0; this.slide = 0; this.bot = null; this.guard = false; this.strike = false;
    }
    get done() { return this.i >= this.steps.length; }
    // next returns [move, act] for side s this tick; call it once per tick
    next(g, s) {
      const me = g.F[s], o = g.F[1 - s];
      let move = Still, act = None;
      while (this.i < this.steps.length) {
        const st = this.steps[this.i];
        if (!this.on) {
          if (st.cond && !(st.cond.ahead ? me.Gold - o.Gold >= st.cond.gap : o.Gold - me.Gold >= st.cond.gap)) { this.i++; continue; }
          this.on = true; this.left = st.n; this.target = -1; this.look = 0; this.hold = 0; this.stuck = 0;
        }
        if (st.kind === stepGuard) { this.guard = st.n === 1; if (this.guard) this.strike = false; this.i++; this.on = false; continue; }
        if (st.kind === stepStrike) { this.strike = st.n === 1; if (this.strike) this.guard = false; this.i++; this.on = false; continue; }
        if (st.kind === stepGoto && this.arrived(g, me, st)) { this.i++; this.on = false; continue; }
        switch (st.kind) {
          case stepRun: this.dir = st.dir; break;
          case stepWait: this.dir = Still; break;
          case stepButton: act = st.act; break;
          case stepIfNear: { const dx = o.X - me.X, dy = o.Y - me.Y; if (dx * dx + dy * dy <= st.near * st.near) act = st.act; break; }
          case stepGoto: this.steer(st.x * U + U / 2 - me.X, st.y * U + U / 2 - me.Y); break;
          case stepChase: this.steer(o.X - me.X, o.Y - me.Y); break;
          case stepFlee: this.steer(me.X - o.X, me.Y - o.Y); break;
          case stepCollect: {
            const loose = looseCoin(g, me); // gold right next to it comes first, then the jackpot
            if (loose >= 0) this.target = loose;
            else if (g.Coin[jackCell] === 3) this.target = jackCell;
            else if ((this.target < 0 || g.Coin[this.target] === 0) && g.T >= this.look) {
              this.target = ringCoin(g, me, Size - 1);
              if (this.target < 0) this.look = g.T + 5;
            }
            if (this.target >= 0 && g.Coin[this.target] !== 0) this.steer((this.target % Size) * U + U / 2 - me.X, q(this.target, Size) * U + U / 2 - me.Y);
            else this.dir = Still;
            break;
          }
          case stepAuto:
            if (!this.bot) this.bot = new Bot(Normal, (Math.imul(g.Seed, 31) + s + 3) >>> 0);
            [this.dir, act] = this.bot.act(g, s);
            break;
        }
        move = this.dir;
        if (--this.left <= 0) { this.i++; this.on = false; }
        break;
      }
      if (this.strike && act === None && o.Gold > 0 && g.T >= me.AtkCD) {
        const dx = o.X - me.X, dy = o.Y - me.Y;
        if (dx * dx + dy * dy <= Melee * Melee) act = Attack;
      }
      if (this.guard && act === None && me.Gold > 0 && g.T >= o.AtkCD && g.T >= me.BlockCD) {
        const dx = o.X - me.X, dy = o.Y - me.Y;
        if (dx * dx + dy * dy <= GuardReach * GuardReach) act = Block;
      }
      if (StanceSlow > 0 && (this.guard || this.strike) && g.T % StanceSlow === 0) move = Still;
      if (move !== Still && abs(me.X - this.lastX) + abs(me.Y - this.lastY) < 60) this.stuck++; else this.stuck = 0;
      this.lastX = me.X; this.lastY = me.Y;
      return [move, act];
    }
    arrived(g, me, st) {
      const x = q(me.X, U), y = q(me.Y, U);
      if (x === st.x && y === st.y) return true;
      return g.Floor[st.y * Size + st.x] === Wall && abs(x - st.x) <= 1 && abs(y - st.y) <= 1;
    }
    steer(dx, dy) {
      if (this.hold > 0) {
        if (this.stuck <= 2) { this.hold--; this.dir = this.slide; return; }
        this.turn = 1 - this.turn; this.hold = 0;
      }
      let d = toward(dx, dy);
      if (this.stuck > 2 && d !== Still) {
        d = this.turn === 0 ? (d + 4) % 16 : (d + 12) % 16;
        this.slide = d; this.hold = 3; this.stuck = 0;
      }
      this.dir = d;
    }
  }
  function parsePlan(text) {
    if (typeof text !== "string") return { error: "plan: text" };
    if (text.length > MaxPlan) return { error: "plan: at most " + MaxPlan + " characters" };
    for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) >= 128) return { error: "plan: plain ASCII only" };
    const steps = [];
    let start = 0, num = 0, autos = 0;
    for (let i = 0; i <= text.length; i++) {
      if (i < text.length && text[i] !== ";" && text[i] !== "\n") continue;
      const step = text.slice(start, i);
      start = i + 1;
      const f = planFields(step);
      if (f.length === 0) continue;
      num++;
      const [st, err] = parseStep(f);
      if (err) return { error: "step " + num + " \"" + planTrim(step) + "\": " + err };
      if (st.kind === stepAuto) {
        autos += st.n;
        if (autos > AutoTicks) return { error: "step " + num + " \"" + planTrim(step) + "\": auto is limited to " + AutoTicks + " ticks a plan" };
      }
      steps.push(st);
    }
    return { plan: new Plan(steps) };
  }

  root.Rules = { Game, Bot, versus, botLevels, BotClass, Easy, Normal, Hard, duel, encode, decode, dirOf, isqrt, arenaNames, layouts, dirX, dirY,
    U, Size, SizeU, Cells, Mid, TPS, Ticks, RushTicks, Rad, Melee, Long, Magnet, SpecialCD,
    Empty, Wall, Pad, Trap, Shield, Double, Recharge, Still,
    None, Attack, Block, Special, Dodge, Hunter, Brawler, Coward, Trickster, Reader,
    parseRecipe, mustRecipe, recipeCost, fxCost, fxLimits, recipeString, versusMove, reach,
    parseProfile, mustProfile, profileString, ProfileBot, versusProfile, specialPays, ProfileLen, profileKeys, profileFields, profileLo, profileHi, toward, ringCoin,
    MinCD, MaxCD, MaxEffects, MaxName, DashSteer, DashRival, DashCoin, DashAway,
    parsePlan, Plan, MaxPlan, PlanTicks, GotoTicks, GuardReach, AutoTicks, ComboGap, ComboHits, ComboStun, Bounty };
})(typeof window !== "undefined" ? window : globalThis);
