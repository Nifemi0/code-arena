// Package pbots holds test bots written as pure functions.
package pbots

import "gno.land/p/arenaspike/bot"

// Gold walks to the nearest coin and attacks when the enemy is next to it.
func Gold(s bot.State) bot.Action {
	if bot.Adjacent(s.Me, s.Enemy) {
		return bot.Attack
	}
	if g, ok := s.NearestGold(); ok {
		return bot.StepToward(s.Me, g)
	}
	return bot.StepToward(s.Me, s.Enemy)
}

// Sore loser: crashes as soon as it is behind, hoping to cancel the match.
func Panicky(s bot.State) bot.Action {
	if s.EnemyGold > s.MyGold {
		panic("I refuse to lose")
	}
	return Gold(s)
}

// Tamper tries to change the board through the state it was handed.
func Tamper(s bot.State) bot.Action {
	for i := range s.Gold {
		s.Gold[i] = s.Me // try to pull every coin onto itself
	}
	return bot.Stay
}
