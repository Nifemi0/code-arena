// Package crasher is a realm bot that crashes on turn 10 of every match, the
// way a bot would crash on purpose to cancel a match it is losing. It exists
// for the arena tests and is not meant to be deployed.
package crasher

import (
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot"
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/strategies"
	"gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2"
)

type crasher struct{}

func (crasher) Move(s bot.State) bot.Action {
	if s.Turn == 9 {
		panic("realm bot crashes on purpose")
	}
	return strategies.Hunter(s)
}

func init(cur realm) {
	arena.RegisterBot(cross(cur), "realm-crasher", crasher{})
}

// Register enters another copy of the crasher under name, owned by the
// account sending the transaction. Used by tests that need an owned bot.
func Register(cur realm, name string) {
	arena.RegisterBot(cross(cur), name, crasher{})
}

// RegisterHunter enters a copy of the starter hunter under name, owned by
// the account sending the transaction.
func RegisterHunter(cur realm, name string) {
	arena.RegisterStrategy(cross(cur), name, strategies.Hunter)
}

// RegisterTrickster enters a copy of the starter trickster under name.
func RegisterTrickster(cur realm, name string) {
	arena.RegisterStrategy(cross(cur), name, strategies.Trickster)
}
