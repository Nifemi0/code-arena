// Package reader is a realm bot with memory. It watches what each opponent
// does when the two bots are side by side, remembers it for the rest of the
// match, and picks the counter: defend against attackers, attack bots that
// don't defend.
package reader

import (
	"gno.land/p/codearena/bot"
	"gno.land/p/codearena/strategies"
	"gno.land/r/codearena/arena"
)

type notes struct {
	attacks, defends, seen int
}

type readerBot struct {
	match    int
	lastTurn int
	wasClose bool
	myGold   int // gold counts last turn
	enGold   int
	current  *notes
}

var me = &readerBot{current: &notes{}}

// Move is called by the arena every turn.
func (r *readerBot) Move(s bot.State) bot.Action {
	if s.Match != r.match || s.Turn < r.lastTurn {
		r.match = s.Match
		r.current = &notes{}
		r.wasClose = false
	}
	// learn: if we were adjacent last turn, did the enemy steal from us?
	if r.wasClose {
		r.current.seen++
		if s.MyGold < r.myGold {
			r.current.attacks++
		} else if s.EnemyGold == r.enGold && r.enGold > 0 {
			r.current.defends++
		}
	}
	r.lastTurn = s.Turn
	r.myGold, r.enGold = s.MyGold, s.EnemyGold
	r.wasClose = bot.Adjacent(s.Me, s.Enemy)

	if r.wasClose {
		n := r.current
		if n.seen > 1 && n.attacks*2 > n.seen && s.MyGold > 0 {
			return bot.Defend
		}
		if s.EnemyGold > 0 {
			return bot.Attack
		}
	}
	return strategies.Hunter(s)
}

func init(cur realm) {
	arena.RegisterBot(cross(cur), "reader", me)
}

func Render(path string) string {
	return "# reader\n\nA realm bot with memory: it watches how its opponent fights up close and counters it. [Record](/r/codearena/arena:bot/reader)\n"
}
