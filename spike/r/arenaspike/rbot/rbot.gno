// Package rbot is a bot that lives in its own realm and keeps its own state.
package rbot

import (
	"gno.land/p/arenaspike/bot"
	"gno.land/p/arenaspike/pbots"
	"gno.land/r/arenaspike/arena"
)

type hunter struct {
	movesMade int // bot-owned state, written while the arena is calling us
}

func (h *hunter) Move(s bot.State) bot.Action {
	h.movesMade++
	return pbots.Gold(s)
}

var me = &hunter{}

func init(cur realm) {
	arena.RegisterBot(cross(cur), "realm-hunter", me)
}

func MovesMade() int { return me.movesMade }
