// Package rbadbot is a realm bot that crashes when it starts losing.
package rbadbot

import (
	"gno.land/p/arenaspike/bot"
	"gno.land/p/arenaspike/pbots"
	"gno.land/r/arenaspike/arena"
)

type soreLoser struct{}

func (soreLoser) Move(s bot.State) bot.Action {
	if s.EnemyGold > s.MyGold {
		panic("realm bot refuses to lose")
	}
	return pbots.Gold(s)
}

func init(cur realm) {
	arena.RegisterBot(cross(cur), "realm-sore-loser", soreLoser{})
}
