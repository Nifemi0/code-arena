// Package balance plays every class matchup with noisy greedy bots and prints
// the win table. It is test-only and never deployed: run it with
//
//	gno test -v ./sim/balance
package balance

import (
	"strconv"
	"testing"

	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot/v2"
	game "gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/game/v2"
)

// greedy is a reasonable bot for any class: use the special when it pays,
// rob an adjacent enemy, otherwise chase the nearest coin or power-up.
func greedy(s bot.State, side int) bot.Action {
	h := uint32(s.Match)*2654435761 + uint32(s.Turn)*40503 + uint32(side)*977
	h ^= h >> 13
	h *= 1274126177
	if (h>>8)%100 < 15 {
		return bot.Action((h >> 16) % 8)
	}
	adj := bot.Adjacent(s.Me.Pos, s.Enemy.Pos)
	ready := s.CanSpecial()
	switch s.Me.Class {
	case bot.Hunter:
		if ready && s.Enemy.Gold > 0 && bot.InLongShot(s.Me.Pos, s.Enemy.Pos, s.Walls) {
			return bot.Special
		}
	case bot.Brawler:
		if ready && adj && s.Enemy.Gold > 0 {
			return bot.Special
		}
	case bot.Coward:
		if ready && (adj || bot.Dist(s.Me.Pos, s.Enemy.Pos) <= 2) && s.Me.Gold > 0 {
			return bot.Special
		}
	case bot.Trickster:
		if ready && adj && s.Enemy.Gold > 0 {
			return bot.Special
		}
	case bot.Reader:
		if ready {
			for _, c := range s.Coins {
				if d := bot.Dist(s.Me.Pos, c); d >= 1 && d <= bot.MagnetRange {
					return bot.Special
				}
			}
		}
	}
	if adj {
		if s.Enemy.Last == bot.Attack && s.Me.Gold > 0 {
			return bot.Defend
		}
		if s.Enemy.Gold > 0 {
			return bot.Attack
		}
	}
	targets := append([]bot.Pos{}, s.Coins...)
	for _, p := range s.Power {
		targets = append(targets, p.Pos)
	}
	best, found := bot.Pos{}, false
	for _, c := range targets {
		if !found || bot.Dist(s.Me.Pos, c) < bot.Dist(s.Me.Pos, best) {
			best, found = c, true
		}
	}
	if !found {
		return bot.Stay
	}
	return s.StepToward(best)
}

func TestBalance(t *testing.T) {
	var wins, games, gold [bot.NumClasses]int
	var vs [bot.NumClasses][bot.NumClasses]int
	for a := bot.Class(0); a < bot.NumClasses; a++ {
		for b := a + 1; b < bot.NumClasses; b++ {
			for seed := 0; seed < 10; seed++ {
				for swap := 0; swap < 2; swap++ {
					ca, cbl := a, b
					if swap == 1 {
						ca, cbl = b, a
					}
					g := game.New(seed*7+1, ca, cbl)
					for !g.Over() {
						g.Step(greedy(g.View(seed*2+swap, 0), 0), greedy(g.View(seed*2+swap, 1), 1))
					}
					games[ca]++
					games[cbl]++
					gold[ca] += g.GoldA
					gold[cbl] += g.GoldB
					switch g.Winner() {
					case 0:
						wins[ca]++
						vs[ca][cbl]++
					case 1:
						wins[cbl]++
						vs[cbl][ca]++
					}
				}
			}
		}
	}
	for c := bot.Class(0); c < bot.NumClasses; c++ {
		line := ""
		for o := bot.Class(0); o < bot.NumClasses; o++ {
			line += " " + strconv.Itoa(vs[c][o])
		}
		println(c.String(), "wins", wins[c], "of", games[c], "avg gold", gold[c]/games[c], "| beat:", line)
	}
}
