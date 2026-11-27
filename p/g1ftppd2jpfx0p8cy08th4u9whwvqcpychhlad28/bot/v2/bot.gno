// Package bot is everything a Code Arena bot author needs: what a fighter
// sees each turn, the moves it can make, its class and special, and helpers
// for finding its way around the arena. The full rules are in docs/RULES.md.
//
// A bot is either a type with a Move method (it can live in its own realm and
// keep memory between turns) or a plain Strategy function.
package bot

const (
	Size  = 9  // the board is Size x Size
	Turns = 50 // turns per match
)

// Pos is a square on the board. X grows to the right, Y grows downwards.
type Pos struct{ X, Y int }

// Action is what a fighter does on one turn.
type Action int

const (
	Stay    Action = iota // do nothing
	Up                    // move one square up
	Down                  // move one square down
	Left                  // move one square left
	Right                 // move one square right
	Attack                // steal one coin from an adjacent enemy
	Defend                // parry an adjacent attack and take a coin back
	Special               // use the class special (see Class)
)

var actionNames = []string{"stay", "up", "down", "left", "right", "attack", "defend", "special"}

// Valid reports whether a is one of the defined actions.
func (a Action) Valid() bool { return a >= Stay && a <= Special }

func (a Action) String() string {
	if !a.Valid() {
		return "invalid"
	}
	return actionNames[a]
}

// IsMove reports whether a is one of the four steps.
func (a Action) IsMove() bool { return a >= Up && a <= Right }

// Class is a fighter's class. It decides what Special does.
type Class int

const (
	Hunter    Class = iota // Long Shot: steal 1 from 1-3 squares away in a straight line
	Brawler                // Haymaker: adjacent attack that steals 2
	Coward                 // Jetpack Dash: up to 2 squares toward a coin, can't be robbed
	Trickster              // Feint: parry an attack, or steal if the enemy didn't attack
	Reader                 // Coin Magnet: pull the nearest coin within 2 squares
	NumClasses
)

var classNames = []string{"hunter", "brawler", "coward", "trickster", "reader"}
var specialNames = []string{"long shot", "haymaker", "jetpack dash", "feint", "coin magnet"}
var cooldowns = []int{4, 7, 4, 7, 4}

// Special tuning.
const (
	LongShotRange = 3 // Long Shot reach in squares
	DashSteps     = 3 // Jetpack Dash squares
	MagnetRange   = 3 // Coin Magnet reach in squares
	MagnetPulls   = 2 // coins one Coin Magnet pulls
)

func (c Class) Valid() bool { return c >= Hunter && c < NumClasses }

func (c Class) String() string {
	if !c.Valid() {
		return "unknown"
	}
	return classNames[c]
}

// SpecialName is the name of the class's special move.
func (c Class) SpecialName() string {
	if !c.Valid() {
		return ""
	}
	return specialNames[c]
}

// Cooldown is how many turns the special needs to recharge after use.
func (c Class) Cooldown() int {
	if !c.Valid() {
		return 0
	}
	return cooldowns[c]
}

// ParseClass turns a class name into a Class.
func ParseClass(name string) (Class, bool) {
	for i, n := range classNames {
		if n == name {
			return Class(i), true
		}
	}
	return 0, false
}

// Arena is the battlefield a match is played on.
type Arena int

const (
	Tavern  Arena = iota // tables (walls)
	Rooftop              // speed pads
	Scrapyard            // traps and a few walls
	NumArenas
)

var arenaNames = []string{"tavern", "rooftop", "scrapyard"}

func (a Arena) String() string {
	if a < 0 || a >= NumArenas {
		return "unknown"
	}
	return arenaNames[a]
}

// PowerKind is a kind of power-up.
type PowerKind int

const (
	Shield    PowerKind = iota // blocks one stolen coin
	Double                     // next coin pickup counts twice
	Overclock                  // special ready again
	NumPowers
)

var powerNames = []string{"shield", "double", "overclock"}

func (k PowerKind) String() string {
	if k < 0 || k >= NumPowers {
		return "unknown"
	}
	return powerNames[k]
}

// PowerUp is a power-up lying on the board.
type PowerUp struct {
	Pos  Pos
	Kind PowerKind
}

// Fighter is one side's state as a bot sees it.
type Fighter struct {
	Name     string
	Class    Class
	Pos      Pos
	Gold     int
	Cooldown int    // turns until the special is ready (0 = ready)
	Shield   bool   // holding a shield
	Double   bool   // next coin pickup counts twice
	Last     Action // what it did last turn (Stay on turn 0)
}

// State is what a bot sees on its turn. It is a fresh copy every turn, so
// changing it has no effect on the real match.
type State struct {
	Match int // match id, so bots with memory can tell matches apart
	Turn  int // 0 .. Turns-1
	Arena Arena
	Me    Fighter
	Enemy Fighter
	Coins []Pos
	Power []PowerUp
	Walls []Pos
	Pads  []Pos
	Traps []Pos
}

// Bot is a bot with a Move method. Implement it on a type in your own realm
// to keep memory between turns.
type Bot interface {
	Move(s State) Action
}

// Strategy is a bot written as a plain function.
type Strategy func(s State) Action

func abs(n int) int {
	if n < 0 {
		return -n
	}
	return n
}

// Dist is the number of steps between a and b, ignoring walls.
func Dist(a, b Pos) int { return abs(a.X-b.X) + abs(a.Y-b.Y) }

// Adjacent reports whether a and b are one step apart, which is attack range.
func Adjacent(a, b Pos) bool { return Dist(a, b) == 1 }

// OnBoard reports whether p is inside the board.
func OnBoard(p Pos) bool { return p.X >= 0 && p.Y >= 0 && p.X < Size && p.Y < Size }

// Step returns the square one step from p in direction a (or p itself for
// actions that don't move). It doesn't check walls or the board edge.
func Step(p Pos, a Action) Pos {
	switch a {
	case Up:
		p.Y--
	case Down:
		p.Y++
	case Left:
		p.X--
	case Right:
		p.X++
	}
	return p
}

func contains(ps []Pos, p Pos) bool {
	for _, q := range ps {
		if q == p {
			return true
		}
	}
	return false
}

// Blocked reports whether p can't be entered: off the board or a wall.
func (s State) Blocked(p Pos) bool { return !OnBoard(p) || contains(s.Walls, p) }

// IsTrap reports whether p is a trap.
func (s State) IsTrap(p Pos) bool { return contains(s.Traps, p) }

// CanSpecial reports whether this fighter's special is ready.
func (s State) CanSpecial() bool { return s.Me.Cooldown == 0 }

// Winning reports whether this fighter has more gold.
func (s State) Winning() bool { return s.Me.Gold > s.Enemy.Gold }

// TurnsLeft is how many turns remain after this one.
func (s State) TurnsLeft() int { return Turns - 1 - s.Turn }

// NearestCoin returns the closest coin by straight-line steps, if any.
func (s State) NearestCoin() (Pos, bool) { return nearest(s.Me.Pos, s.Coins) }

func nearest(from Pos, ps []Pos) (Pos, bool) {
	best, found := Pos{}, false
	for _, c := range ps {
		if !found || Dist(from, c) < Dist(from, best) {
			best, found = c, true
		}
	}
	return best, found
}

// InLongShot reports whether target is in Long Shot range of from: same row
// or column, 1 to 3 squares away, with no wall between.
func InLongShot(from, target Pos, walls []Pos) bool {
	if from.X != target.X && from.Y != target.Y {
		return false
	}
	d := Dist(from, target)
	if d < 1 || d > LongShotRange {
		return false
	}
	dx, dy := sign(target.X-from.X), sign(target.Y-from.Y)
	for p := (Pos{from.X + dx, from.Y + dy}); p != target; p = (Pos{p.X + dx, p.Y + dy}) {
		if contains(walls, p) {
			return false
		}
	}
	return true
}

func sign(n int) int {
	switch {
	case n > 0:
		return 1
	case n < 0:
		return -1
	}
	return 0
}

// StepToward returns the first step of a shortest walk from the fighter to
// target that goes around walls (and avoids traps when it can), or Stay if
// target can't be reached or is where the fighter stands.
func (s State) StepToward(target Pos) Action {
	if a := s.path(target, true); a != Stay {
		return a
	}
	return s.path(target, false)
}

func (s State) path(target Pos, avoidTraps bool) Action {
	from := s.Me.Pos
	if from == target {
		return Stay
	}
	// breadth-first search from target back to us, so the first step is easy
	var dist [Size][Size]int
	for x := 0; x < Size; x++ {
		for y := 0; y < Size; y++ {
			dist[x][y] = -1
		}
	}
	queue := []Pos{target}
	dist[target.X][target.Y] = 0
	for len(queue) > 0 {
		p := queue[0]
		queue = queue[1:]
		for _, a := range []Action{Up, Down, Left, Right} {
			n := Step(p, a)
			if s.Blocked(n) || dist[n.X][n.Y] >= 0 {
				continue
			}
			if avoidTraps && n != from && s.IsTrap(n) {
				continue
			}
			dist[n.X][n.Y] = dist[p.X][p.Y] + 1
			queue = append(queue, n)
		}
	}
	if dist[from.X][from.Y] < 0 {
		return Stay
	}
	best, bestD := Stay, dist[from.X][from.Y]
	for _, a := range []Action{Right, Left, Down, Up} {
		n := Step(from, a)
		if s.Blocked(n) || dist[n.X][n.Y] < 0 {
			continue
		}
		if dist[n.X][n.Y] < bestD {
			best, bestD = a, dist[n.X][n.Y]
		}
	}
	return best
}

// StepAway returns a step that increases the distance from danger, or Stay.
func (s State) StepAway(danger Pos) Action {
	best, bestD := Stay, Dist(s.Me.Pos, danger)
	for _, a := range []Action{Up, Down, Left, Right} {
		n := Step(s.Me.Pos, a)
		if s.Blocked(n) {
			continue
		}
		if d := Dist(n, danger); d > bestD {
			best, bestD = a, d
		}
	}
	return best
}
