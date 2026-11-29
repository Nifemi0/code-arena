package brawl

import "testing"

func chase(g *Game, s int) (int, int) {
	me := &g.F[s]
	o := &g.F[1-s]
	tx, ty := o.X, o.Y
	if c := g.nearestCoin(me, Size); c >= 0 {
		tx = c%Size*U + U/2
		ty = c/Size*U + U/2
	}
	dx, dy := tx-me.X, ty-me.Y
	best := Still
	bv := -1000000000
	if dx*dx+dy*dy > 40000 {
		for d := 0; d < 16; d++ {
			v := dirX[d]*dx + dirY[d]*dy
			if v > bv {
				best = d
				bv = v
			}
		}
	}
	act := 0
	ex, ey := me.X-o.X, me.Y-o.Y
	if ex*ex+ey*ey <= Melee*Melee && g.T >= me.AtkCD && o.Gold > 0 {
		act = Attack
	}
	if g.T >= me.CD && g.T%11 == 0 {
		act = Special
	}
	return best, act
}

func TestHouseGhosts(t *testing.T) {
	for seed := 0; seed < 3; seed++ {
		cls := Hunter
		if seed == 1 {
			cls = Brawler
		} else if seed == 2 {
			cls = Reader
		}
		g := New(uint32(seed), cls, Coward)
		b := make([]byte, Ticks)
		for i := 0; i < Ticks; i++ {
			m, a := chase(g, 0)
			b[i] = Encode(m, a)
			g.Step(m, a, Still, None)
		}
		rec := string(b)
		ga, _ := Play(uint32(seed), cls, Coward, rec, "")
		if ga != g.F[0].Gold {
			t.Fatal("replay differs")
		}
		t.Logf("seed %d class %d gold %d", seed, cls, ga)
		t.Logf("%s", rec)
	}
}
