package sim

import (
	"testing"

	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot"
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/game"
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/strategies"
	"gno.land/p/nt/ufmt/v0"
)

// TestBalance plays every starter bot against every other on 40 boards and
// prints how the matches went. Run with -v to read the report.
func TestBalance(t *testing.T) {
	names := []string{"hunter", "brawler", "coward", "trickster"}
	fns := []bot.Strategy{strategies.Hunter, strategies.Brawler, strategies.Coward, strategies.Trickster}
	games, draws, steals, parries, gold, lateScoring := 0, 0, 0, 0, 0, 0
	for i := range fns {
		for j := range fns {
			if i >= j {
				continue
			}
			w, l, d := 0, 0, 0
			for seed := 0; seed < 40; seed++ {
				// alternate corners so neither bot always starts top-left
				a, b := fns[i], fns[j]
				swap := seed%2 == 1
				if swap {
					a, b = b, a
				}
				g := game.New(seed)
				for !g.Over() {
					before := g.GoldA + g.GoldB
					ev := g.Step(a(g.View(0, 0)), b(g.View(0, 1)))
					if ev.Stole[0] || ev.Stole[1] {
						steals++
					}
					if ev.Parried[0] || ev.Parried[1] {
						parries++
					}
					if g.GoldA+g.GoldB > before && g.Turn > 40 {
						lateScoring++
					}
				}
				games++
				gold += g.GoldA + g.GoldB
				winner := g.Winner()
				if swap && winner >= 0 {
					winner = 1 - winner
				}
				switch winner {
				case 0:
					w++
				case 1:
					l++
				default:
					d++
					draws++
				}
			}
			println(ufmt.Sprintf("%s vs %s: %d-%d, %d draws", names[i], names[j], w, l, d))
		}
	}
	println(ufmt.Sprintf("%d games, %d draws, avg gold per game %d, steals %d, parries %d, coins picked up after turn 40: %d",
		games, draws, gold/games, steals, parries, lateScoring))
}
