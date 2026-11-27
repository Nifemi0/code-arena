// Package game is the Code Arena match engine (rules v2, see docs/RULES.md):
// arenas with terrain, five fighter classes with specials, and power-ups.
// It has no idea where moves come from, so the arena realm, bot authors and
// tests can all drive it.
//
// A game is stored compactly: seed, classes, small counters and one byte per
// move. Terrain is rebuilt from the seed and replays from the moves.
package game

import (
	"strings"

	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot/v2"
)

const (
	CoinCount    = 9  // coins at the start
	RespawnEvery = 5  // turns between new coin pairs
	MaxCoins     = 12 // most coins on the board at once
	PowerEvery   = 10 // turns between new power-up pairs
	MaxPower     = 2  // most power-ups on the board at once
)

// Events is what happened in one turn besides the moves themselves.
type Events struct {
	Took     [2]int  // coins each side took from the other this turn
	Parried  [2]bool // side parried an attack
	Special  [2]bool // side used its special
	Blocked  [2]bool // a steal against side was stopped by its shield
	Trapped  [2]bool // side stepped on a trap and dropped a coin
	Magnet   [2]bool // Coin Magnet pulled a coin
	Picked   [2]int  // coins picked up from the board
	Powered  [2]int  // power-up collected (bot.PowerKind), or -1
	Spawned  int     // coins that appeared
	PowerNew int     // power-ups that appeared
}

// Game is one match in progress. Side 0 starts top-left, side 1 bottom-right.
type Game struct {
	Seed   int
	Arena  int
	ClassA int
	ClassB int
	Turn   int
	CellA  int // squares as X*Size+Y
	CellB  int
	GoldA  int
	GoldB  int
	CdA    int // special cooldowns
	CdB    int
	Flags  int    // bit 0 shield A, 1 double A, 2 shield B, 3 double B
	Coins  string // one byte per coin (cell)
	Power  string // two bytes per power-up: cell, kind
	Walls  string // terrain, one byte per square, rebuilt from the seed
	Pads   string
	Traps  string
	Moves  string // two bytes per turn: side 0's action, side 1's action
}

func cell(p bot.Pos) int { return p.X*bot.Size + p.Y }
func pos(c int) bot.Pos  { return bot.Pos{c / bot.Size, c % bot.Size} }
func cb(p bot.Pos) byte  { return byte(cell(p)) }

func mirror(p bot.Pos) bot.Pos { return bot.Pos{bot.Size - 1 - p.X, bot.Size - 1 - p.Y} }

func has(s string, p bot.Pos) bool { return strings.IndexByte(s, cb(p)) >= 0 }

func list(s string) []bot.Pos {
	out := make([]bot.Pos, 0, len(s))
	for i := 0; i < len(s); i++ {
		out = append(out, pos(int(s[i])))
	}
	return out
}

func remove(s string, p bot.Pos) (string, bool) {
	if i := strings.IndexByte(s, cb(p)); i >= 0 {
		return s[:i] + s[i+1:], true
	}
	return s, false
}

// rng is a small deterministic generator.
type rng struct{ s uint32 }

func (r *rng) next() int {
	r.s = r.s*1103515245 + 12345
	return int((r.s >> 8) % bot.Size)
}

func reservedStart(p bot.Pos) bool {
	a, b := bot.Pos{0, 0}, bot.Pos{bot.Size - 1, bot.Size - 1}
	mid := bot.Size / 2
	return bot.Dist(p, a) <= 1 || bot.Dist(p, b) <= 1 || p == (bot.Pos{mid, mid})
}

// New makes a board for the given seed and fighter classes.
func New(seed int, classA, classB bot.Class) *Game {
	g := &Game{
		Seed:   seed,
		Arena:  seed % int(bot.NumArenas),
		ClassA: int(classA),
		ClassB: int(classB),
		CellA:  cell(bot.Pos{0, 0}),
		CellB:  cell(bot.Pos{bot.Size - 1, bot.Size - 1}),
	}
	if g.Arena < 0 {
		g.Arena = -g.Arena
	}
	r := &rng{s: uint32(seed)*2654435761 + 977}
	used := ""
	place := func(pairs int) string {
		out := ""
		for len(out) < 2*pairs {
			p := bot.Pos{r.next(), r.next()}
			m := mirror(p)
			if p == m || reservedStart(p) || has(used, p) || has(used, m) {
				continue
			}
			out += string([]byte{cb(p), cb(m)})
			used += string([]byte{cb(p), cb(m)})
		}
		return out
	}
	switch bot.Arena(g.Arena) {
	case bot.Tavern:
		g.Walls = place(3)
	case bot.Rooftop:
		g.Pads = place(2)
	case bot.Scrapyard:
		g.Traps = place(2)
		g.Walls = place(1)
	}
	mid := bot.Size / 2
	coins := string([]byte{cb(bot.Pos{mid, mid})})
	for len(coins) < CoinCount {
		p := bot.Pos{r.next(), r.next()}
		m := mirror(p)
		if p == m || p == (bot.Pos{0, 0}) || m == (bot.Pos{0, 0}) || has(used, p) || has(used, m) || has(coins, p) {
			continue
		}
		coins += string([]byte{cb(p), cb(m)})
	}
	g.Coins = coins
	return g
}

// Accessors.

func (g *Game) Pos(side int) bot.Pos {
	if side == 0 {
		return pos(g.CellA)
	}
	return pos(g.CellB)
}

func (g *Game) Gold(side int) int {
	if side == 0 {
		return g.GoldA
	}
	return g.GoldB
}

func (g *Game) Class(side int) bot.Class {
	if side == 0 {
		return bot.Class(g.ClassA)
	}
	return bot.Class(g.ClassB)
}

func (g *Game) Cooldown(side int) int {
	if side == 0 {
		return g.CdA
	}
	return g.CdB
}

func (g *Game) Shield(side int) bool { return g.Flags&(1<<(2*side)) != 0 }
func (g *Game) Double(side int) bool { return g.Flags&(2<<(2*side)) != 0 }

func (g *Game) setFlag(side, bit int, on bool) {
	mask := bit << (2 * side)
	if on {
		g.Flags |= mask
	} else {
		g.Flags &^= mask
	}
}

func (g *Game) CoinList() []bot.Pos { return list(g.Coins) }

func (g *Game) PowerList() []bot.PowerUp {
	out := make([]bot.PowerUp, 0, len(g.Power)/2)
	for i := 0; i+1 < len(g.Power); i += 2 {
		out = append(out, bot.PowerUp{Pos: pos(int(g.Power[i])), Kind: bot.PowerKind(g.Power[i+1])})
	}
	return out
}

func (g *Game) WallList() []bot.Pos { return list(g.Walls) }
func (g *Game) PadList() []bot.Pos  { return list(g.Pads) }
func (g *Game) TrapList() []bot.Pos { return list(g.Traps) }

// Over reports whether all turns have been played.
func (g *Game) Over() bool { return g.Turn >= bot.Turns }

func (g *Game) last() [2]bot.Action {
	if n := len(g.Moves); n >= 2 {
		return [2]bot.Action{bot.Action(g.Moves[n-2]), bot.Action(g.Moves[n-1])}
	}
	return [2]bot.Action{}
}

func (g *Game) fighter(side int, last bot.Action) bot.Fighter {
	return bot.Fighter{
		Class: g.Class(side), Pos: g.Pos(side), Gold: g.Gold(side),
		Cooldown: g.Cooldown(side), Shield: g.Shield(side), Double: g.Double(side), Last: last,
	}
}

// View is what side sees: a fresh copy of the board from its point of view.
func (g *Game) View(matchID, side int) bot.State {
	last := g.last()
	return bot.State{
		Match: matchID,
		Turn:  g.Turn,
		Arena: bot.Arena(g.Arena),
		Me:    g.fighter(side, last[side]),
		Enemy: g.fighter(1-side, last[1-side]),
		Coins: g.CoinList(),
		Power: g.PowerList(),
		Walls: g.WallList(),
		Pads:  g.PadList(),
		Traps: g.TrapList(),
	}
}

func (g *Game) blocked(p bot.Pos) bool { return !bot.OnBoard(p) || has(g.Walls, p) }

// PriorityAt is the side that wins a contested square on turn t.
func PriorityAt(t int) int { return t % 2 }

// Step plays one turn and reports what happened (rules in docs/RULES.md).
func (g *Game) Step(a, b bot.Action) (ev Events) {
	if g.Over() {
		panic("game is over")
	}
	ev.Powered = [2]int{-1, -1}
	act := [2]bot.Action{a, b}
	cd := [2]int{g.CdA, g.CdB}
	cls := [2]bot.Class{g.Class(0), g.Class(1)}
	special := [2]bool{}
	for i := range act {
		if !act[i].Valid() || (act[i] == bot.Special && cd[i] > 0) {
			act[i] = bot.Stay
		}
		special[i] = act[i] == bot.Special
	}
	ev.Special = special
	p := [2]bot.Pos{g.Pos(0), g.Pos(1)}
	gold := [2]int{g.GoldA, g.GoldB}
	walls := g.WallList()

	// 1. fights
	adjacent := bot.Adjacent(p[0], p[1])
	dashing := [2]bool{special[0] && cls[0] == bot.Coward, special[1] && cls[1] == bot.Coward}
	defends := func(s int) bool {
		return act[s] == bot.Defend || (special[s] && cls[s] == bot.Trickster)
	}
	attacks := func(s int) bool { return adjacent && act[s] == bot.Attack }
	var take [2]int // coins side s takes from the other
	for s := 0; s < 2; s++ {
		o := 1 - s
		if dashing[o] {
			continue
		}
		switch {
		case attacks(s):
			if defends(o) {
				if gold[s] > 0 {
					take[o]++
					ev.Parried[o] = true
				}
			} else {
				take[s]++
			}
		case special[s] && cls[s] == bot.Brawler && adjacent:
			if defends(o) {
				take[s]++
			} else {
				take[s] += 2
			}
		case special[s] && cls[s] == bot.Hunter && bot.InLongShot(p[s], p[o], walls):
			take[s]++
		case special[s] && cls[s] == bot.Trickster && adjacent && !attacks(o):
			take[s]++
		}
	}
	var lost [2]int // coins taken from side s
	for s := 0; s < 2; s++ {
		o := 1 - s
		l := take[o]
		if l > 0 && g.Shield(s) {
			l--
			g.setFlag(s, 1, false)
			ev.Blocked[s] = true
		}
		if l > gold[s] {
			l = gold[s]
		}
		lost[s] = l
	}
	for s := 0; s < 2; s++ {
		ev.Took[s] = lost[1-s]
		gold[s] += lost[1-s] - lost[s]
	}

	// 2. cooldowns: a special used now starts its cooldown
	for s := 0; s < 2; s++ {
		if special[s] {
			cd[s] = cls[s].Cooldown()
		} else if cd[s] > 0 {
			cd[s]--
		}
	}

	// 3. moves
	var t [2]bot.Pos
	for s := 0; s < 2; s++ {
		t[s] = p[s]
		switch {
		case act[s].IsMove():
			n := bot.Step(p[s], act[s])
			if !g.blocked(n) {
				t[s] = n
				if has(g.Pads, n) {
					if n2 := bot.Step(n, act[s]); !g.blocked(n2) {
						t[s] = n2
					}
				}
			}
		case dashing[s]:
			view := g.View(0, s)
			for i := 0; i < bot.DashSteps; i++ {
				c, ok := bot.State{Me: bot.Fighter{Pos: view.Me.Pos}, Coins: view.Coins}.NearestCoin()
				if !ok {
					break
				}
				step := view.StepToward(c)
				n := bot.Step(view.Me.Pos, step)
				if step == bot.Stay || g.blocked(n) {
					break
				}
				view.Me.Pos = n
				t[s] = n
				if has(g.Coins, n) {
					break // landed on a coin: stop to collect it
				}
			}
		}
	}
	t = resolve(p, t, g.Turn)

	// 4. traps
	for s := 0; s < 2; s++ {
		if t[s] != p[s] && has(g.Traps, t[s]) {
			ev.Trapped[s] = true
			if gold[s] > 0 {
				gold[s]--
			}
		}
	}

	// 5. pickups
	coins := g.Coins
	collect := func(s int) {
		n := 1
		if g.Double(s) {
			n = 2
			g.setFlag(s, 2, false)
		}
		gold[s] += n
		ev.Picked[s] += n
	}
	for s := 0; s < 2; s++ {
		if !special[s] || cls[s] != bot.Reader {
			continue
		}
		for pull := 0; pull < bot.MagnetPulls; pull++ {
			best, found := bot.Pos{}, false
			for _, c := range list(coins) {
				if d := bot.Dist(t[s], c); d <= bot.MagnetRange && (!found || d < bot.Dist(t[s], best)) {
					best, found = c, true
				}
			}
			if !found {
				break
			}
			coins, _ = remove(coins, best)
			collect(s)
			ev.Magnet[s] = true
		}
	}
	for s := 0; s < 2; s++ {
		var got bool
		if coins, got = remove(coins, t[s]); got {
			collect(s)
		}
	}
	power := g.Power
	for s := 0; s < 2; s++ {
		for i := 0; i+1 < len(power); i += 2 {
			if int(power[i]) == cell(t[s]) {
				kind := bot.PowerKind(power[i+1])
				ev.Powered[s] = int(kind)
				switch kind {
				case bot.Shield:
					g.setFlag(s, 1, true)
				case bot.Double:
					g.setFlag(s, 2, true)
				case bot.Overclock:
					cd[s] = 0
				}
				power = power[:i] + power[i+2:]
				break
			}
		}
	}

	// commit
	g.CellA, g.CellB = cell(t[0]), cell(t[1])
	g.GoldA, g.GoldB = gold[0], gold[1]
	g.CdA, g.CdB = cd[0], cd[1]
	g.Moves += string([]byte{byte(act[0]), byte(act[1])})
	g.Turn++

	// 6. spawns
	if g.Turn < bot.Turns && g.Turn%RespawnEvery == 0 && len(coins)+2 <= MaxCoins {
		if p1, p2, ok := g.free(coins, power, t, 7); ok {
			coins += string([]byte{cb(p1), cb(p2)})
			ev.Spawned = 2
		}
	}
	if g.Turn < bot.Turns && g.Turn%PowerEvery == 0 && len(power) == 0 {
		if p1, p2, ok := g.free(coins, power, t, 13); ok {
			kind := byte((g.Seed + g.Turn/PowerEvery) % int(bot.NumPowers))
			power += string([]byte{cb(p1), kind, cb(p2), kind})
			ev.PowerNew = 2
		}
	}
	g.Coins, g.Power = coins, power
	return ev
}

// free finds a mirrored pair of empty squares, chosen from the seed and turn
// so replays are exact.
func (g *Game) free(coins, power string, bots [2]bot.Pos, salt int) (bot.Pos, bot.Pos, bool) {
	r := &rng{s: uint32(g.Seed)*2654435761 + uint32(g.Turn)*40503 + uint32(salt)}
	taken := func(q bot.Pos) bool {
		if q == bots[0] || q == bots[1] || has(g.Walls, q) || has(g.Pads, q) || has(g.Traps, q) || has(coins, q) {
			return true
		}
		for i := 0; i < len(power); i += 2 {
			if int(power[i]) == cell(q) {
				return true
			}
		}
		return false
	}
	for tries := 0; tries < 40; tries++ {
		q := bot.Pos{r.next(), r.next()}
		m := mirror(q)
		if q == m || taken(q) || taken(m) {
			continue
		}
		return q, m, true
	}
	return bot.Pos{}, bot.Pos{}, false
}

// resolve makes sure the fighters never share a square.
func resolve(p, t [2]bot.Pos, turn int) [2]bot.Pos {
	if t[0] == p[1] && t[1] == p[0] {
		return p // swapping places: both blocked
	}
	if t[0] == t[1] {
		mover0, mover1 := t[0] != p[0], t[1] != p[1]
		switch {
		case mover0 && mover1:
			loser := 1 - PriorityAt(turn)
			t[loser] = p[loser]
		case mover0:
			t[0] = p[0]
		default:
			t[1] = p[1]
		}
	}
	if t[0] == t[1] {
		if t[0] != p[0] {
			t[0] = p[0]
		} else {
			t[1] = p[1]
		}
	}
	return t
}

// Winner returns 0 or 1 for the side with more gold, or -1 for a draw.
func (g *Game) Winner() int {
	switch {
	case g.GoldA > g.GoldB:
		return 0
	case g.GoldB > g.GoldA:
		return 1
	}
	return -1
}

// Replay rebuilds the match from its seed and moves and returns the board
// after every turn (index 0 is the start) with that turn's events.
func (g *Game) Replay() ([]*Game, []Events) {
	r := New(g.Seed, g.Class(0), g.Class(1))
	snaps := []*Game{r.clone()}
	evs := []Events{{Powered: [2]int{-1, -1}}}
	for i := 0; i < g.Turn; i++ {
		ev := r.Step(bot.Action(g.Moves[2*i]), bot.Action(g.Moves[2*i+1]))
		snaps = append(snaps, r.clone())
		evs = append(evs, ev)
	}
	return snaps, evs
}

func (g *Game) clone() *Game {
	c := *g
	return &c
}
