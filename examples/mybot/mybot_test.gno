package mybot

import (
	"testing"

	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot"
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/game"
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/strategies"
)

// play runs boards seeds of our bot against an opponent, alternating corners,
// and returns wins, losses and draws. It uses the same engine as the arena.
func play(t *testing.T, opp bot.Strategy, boards int) (w, l, d int) {
	for seed := 0; seed < boards; seed++ {
		us := &myBot{}
		g := game.New(seed)
		side := seed % 2
		for !g.Over() {
			var a, b bot.Action
			mine := us.Move(g.View(seed+1, side))
			theirs := opp(g.View(seed+1, 1-side))
			if side == 0 {
				a, b = mine, theirs
			} else {
				a, b = theirs, mine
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
	return
}

// TestAgainstStarters reports how the bot does against every starter bot.
// Run with: gno test -v .
func TestAgainstStarters(t *testing.T) {
	opps := map[string]bot.Strategy{
		"hunter": strategies.Hunter, "brawler": strategies.Brawler,
		"coward": strategies.Coward, "trickster": strategies.Trickster,
	}
	for _, name := range []string{"hunter", "brawler", "coward", "trickster"} {
		w, l, d := play(t, opps[name], 20)
		t.Logf("vs %-9s %2d wins %2d losses %2d draws", name, w, l, d)
	}
}

// TestNeverCrashes makes sure Move doesn't panic on odd boards: a crash in a
// real match costs a forfeit.
func TestNeverCrashes(t *testing.T) {
	b := &myBot{}
	b.Move(bot.State{})
	b.Move(bot.State{Me: bot.Pos{8, 8}, Enemy: bot.Pos{8, 7}, EnemyLast: bot.Attack, MyGold: 3})
}
