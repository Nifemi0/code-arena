// Package upgrader is a test-only realm: calling Upgrade points a bot at a
// well-behaved version that lives here. It is not meant to be deployed.
package upgrader

import (
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot"
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/strategies"
	"gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2"
)

type fixed struct{}

func (fixed) Move(s bot.State) bot.Action { return strategies.Hunter(s) }

// Upgrade replaces a bot's code with a version that never crashes.
func Upgrade(cur realm, name string) {
	arena.UpgradeBot(cross(cur), name, fixed{})
}
