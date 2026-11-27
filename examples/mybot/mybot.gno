// Package mybot is a template bot. Copy this folder, change the module path
// in gnomod.toml to your own namespace, rename the bot, and edit Move.
package mybot

import (
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot"
	"gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2"
)

// Name is the name the bot registers under. Must be unique in the arena.
const Name = "my-bot"

// myBot can remember things between turns and matches.
type myBot struct {
	sawAttack bool // the current opponent attacked us up close
	match     int
}

func (b *myBot) Move(s bot.State) bot.Action {
	if s.Match != b.match { // new match: forget the last opponent
		b.match, b.sawAttack = s.Match, false
	}
	close := bot.Adjacent(s.Me, s.Enemy)
	if close && s.EnemyLast == bot.Attack {
		b.sawAttack = true
	}
	switch {
	case close && b.sawAttack && s.MyGold > 0:
		return bot.Defend // parry a known attacker: we take a coin
	case close && s.EnemyGold > 0:
		return bot.Attack // steal a coin
	}
	if c, ok := s.NearestCoin(); ok {
		return bot.StepToward(s.Me, c)
	}
	return bot.Stay
}

var me = &myBot{}

func init(cur realm) {
	arena.RegisterBot(cross(cur), Name, me)
}
