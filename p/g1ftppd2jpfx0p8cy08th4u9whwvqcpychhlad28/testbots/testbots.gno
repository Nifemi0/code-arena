// Package testbots holds deliberately broken bots used by the arena tests.
// It is not meant to be deployed.
package testbots

import (
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot"
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/strategies"
)

// Crasher plays like Hunter but crashes on turn 10, the way a bot would
// crash on purpose to cancel a match it is losing.
func Crasher(s bot.State) bot.Action {
	if s.Turn == 9 {
		panic("crashes on purpose")
	}
	return strategies.Hunter(s)
}

// Tamper rewrites its copy of the board, which must change nothing.
func Tamper(s bot.State) bot.Action {
	for i := range s.Coins {
		s.Coins[i] = s.Me
	}
	return bot.Stay
}

// Idle never moves.
func Idle(s bot.State) bot.Action { return bot.Stay }

// Garbage returns an action that doesn't exist.
func Garbage(s bot.State) bot.Action { return bot.Action(1000) }
