package sim

import (
	"testing"

	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot"
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/game"
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/strategies"
	"gno.land/p/nt/ufmt/v0"
)

// counter remembers what the enemy did the last time they were side by side
// and plays the answer: parry an attacker, attack anyone else.
type counter struct {
	wasClose    bool
	enemyAttack bool
}

func (c *counter) Move(s bot.State) bot.Action {
	if c.wasClose {
		c.enemyAttack = s.EnemyLast == bot.Attack
	}
	c.wasClose = bot.Adjacent(s.Me, s.Enemy)
	if c.wasClose {
		if c.enemyAttack && s.MyGold > 0 {
			return bot.Defend
		}
		if s.EnemyGold > 0 {
			return bot.Attack
		}
	}
	return strategies.Hunter(s)
}

// TestReadingPays checks that a bot which reads its opponent beats Hunter,
// the strongest simple bot, from either corner.
func TestReadingPays(t *testing.T) {
	w, l, d := 0, 0, 0
	for seed := 0; seed < 40; seed++ {
		c := &counter{}
		g := game.New(seed)
		side := seed % 2
		for !g.Over() {
			var a, b bot.Action
			if side == 0 {
				a, b = c.Move(g.View(0, 0)), strategies.Hunter(g.View(0, 1))
			} else {
				a, b = strategies.Hunter(g.View(0, 0)), c.Move(g.View(0, 1))
			}
			g.Step(a, b)
		}
		switch g.Winner() {
		case side:
			w++
		case -1:
			d++
		default:
			l++
		}
	}
	println(ufmt.Sprintf("counter vs hunter: %d-%d, %d draws", w, l, d))
	if w <= l {
		t.Error("a bot that reads its opponent should beat hunter")
	}
}
