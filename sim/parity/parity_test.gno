// Package parity prints a fingerprint of scripted matches so other
// implementations of the rules (the web practice mode) can be checked
// against the chain engine: gno test -v ./sim/parity
package parity

import (
	"strconv"
	"testing"

	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot/v2"
	game "gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/game/v2"
)

func TestFingerprint(t *testing.T) {
	for i := 0; i < 15; i++ {
		seed := i*37 + 5
		g := game.New(seed, bot.Class(i%5), bot.Class((i+2)%5))
		out := "seed " + strconv.Itoa(seed)
		for !g.Over() {
			a := bot.Action((g.Turn*7 + i) % 8)
			b := bot.Action((g.Turn*3 + i*5) % 8)
			g.Step(a, b)
			out += " " + strconv.Itoa(g.GoldA) + "/" + strconv.Itoa(g.GoldB) + "@" + strconv.Itoa(g.CellA) + "," + strconv.Itoa(g.CellB)
		}
		coins := ""
		for _, c := range g.CoinList() {
			coins += strconv.Itoa(c.X*bot.Size+c.Y) + "."
		}
		println(out + " coins " + coins + " cd " + strconv.Itoa(g.CdA) + "," + strconv.Itoa(g.CdB) + " flags " + strconv.Itoa(g.Flags))
	}
}
