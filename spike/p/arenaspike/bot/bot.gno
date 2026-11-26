// Package bot holds the shared rules every arena bot is written against.
package bot

const (
	Size  = 9  // the board is Size x Size
	Turns = 50 // turns per match
)

type Pos struct{ X, Y int }

type Action int

const (
	Stay Action = iota
	Up
	Down
	Left
	Right
	Attack
	Defend
)

// State is what a bot sees each turn. It is always a fresh copy, so a bot
// can't change the real board through it.
type State struct {
	Turn      int
	Me, Enemy Pos
	MyGold    int
	EnemyGold int
	Gold      []Pos
}

// Bot is implemented by bots that live in their own realm.
type Bot interface {
	Move(s State) Action
}

// Strategy is a bot written as a plain function in a /p/ package.
type Strategy func(s State) Action

func abs(n int) int {
	if n < 0 {
		return -n
	}
	return n
}

func Dist(a, b Pos) int { return abs(a.X-b.X) + abs(a.Y-b.Y) }

func Adjacent(a, b Pos) bool { return Dist(a, b) == 1 }

// NearestGold returns the closest coin to the bot, if any are left.
func (s State) NearestGold() (Pos, bool) {
	best, found := Pos{}, false
	for _, g := range s.Gold {
		if !found || Dist(s.Me, g) < Dist(s.Me, best) {
			best, found = g, true
		}
	}
	return best, found
}

// StepToward returns the move that brings from one step closer to to.
func StepToward(from, to Pos) Action {
	switch {
	case to.X > from.X:
		return Right
	case to.X < from.X:
		return Left
	case to.Y > from.Y:
		return Down
	case to.Y < from.Y:
		return Up
	}
	return Stay
}

// Apply moves p by a and keeps it on the board.
func Apply(p Pos, a Action) Pos {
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
	if p.X < 0 {
		p.X = 0
	}
	if p.Y < 0 {
		p.Y = 0
	}
	if p.X >= Size {
		p.X = Size - 1
	}
	if p.Y >= Size {
		p.Y = Size - 1
	}
	return p
}
