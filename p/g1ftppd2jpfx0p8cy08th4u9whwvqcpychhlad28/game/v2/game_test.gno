package game

import (
	"testing"

	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot/v2"
)

func P(x, y int) bot.Pos { return bot.Pos{x, y} }

func cells(ps ...bot.Pos) string {
	s := ""
	for _, p := range ps {
		s += string([]byte{cb(p)})
	}
	return s
}

// blank is an empty board (no terrain, coins or power-ups) with the fighters
// placed where a rule test needs them.
func blank(ca, cbl bot.Class, a, b bot.Pos, ga, gb int) *Game {
	g := New(1, ca, cbl)
	g.Walls, g.Pads, g.Traps, g.Coins, g.Power = "", "", "", "", ""
	g.CellA, g.CellB = cell(a), cell(b)
	g.GoldA, g.GoldB = ga, gb
	g.Turn = 1 // stay clear of spawn turns
	return g
}

func want(t *testing.T, what string, got, exp int) {
	t.Helper()
	if got != exp {
		t.Fatalf("%s: got %d, want %d", what, got, exp)
	}
}

func wantPos(t *testing.T, what string, got, exp bot.Pos) {
	t.Helper()
	if got != exp {
		t.Fatalf("%s: got %v, want %v", what, got, exp)
	}
}

func symmetric(t *testing.T, seed int, what string, ps []bot.Pos) {
	t.Helper()
	for _, p := range ps {
		if !has(cells(ps...), mirror(p)) {
			t.Fatalf("seed %d: %s at %v has no mirror", seed, what, p)
		}
	}
}

func TestBoardIsFairAndDeterministic(t *testing.T) {
	for seed := 0; seed < 60; seed++ {
		g := New(seed, bot.Hunter, bot.Reader)
		h := New(seed, bot.Hunter, bot.Reader)
		if g.Coins != h.Coins || g.Walls != h.Walls || g.Pads != h.Pads || g.Traps != h.Traps {
			t.Fatalf("seed %d: two boards differ", seed)
		}
		want(t, "arena", g.Arena, seed%3)
		want(t, "coins", len(g.Coins), CoinCount)
		switch bot.Arena(g.Arena) {
		case bot.Tavern:
			want(t, "tavern walls", len(g.Walls), 6)
		case bot.Rooftop:
			want(t, "rooftop pads", len(g.Pads), 4)
		case bot.Scrapyard:
			want(t, "scrapyard traps", len(g.Traps), 4)
			want(t, "scrapyard walls", len(g.Walls), 2)
		}
		terrain := g.Walls + g.Pads + g.Traps
		for _, p := range list(terrain) {
			if reservedStart(p) {
				t.Fatalf("seed %d: terrain on reserved square %v", seed, p)
			}
			if has(g.Coins, p) {
				t.Fatalf("seed %d: coin on terrain %v", seed, p)
			}
		}
		symmetric(t, seed, "coin", g.CoinList())
		symmetric(t, seed, "wall", g.WallList())
		symmetric(t, seed, "pad", g.PadList())
		symmetric(t, seed, "trap", g.TrapList())
		if !has(g.Coins, P(4, 4)) {
			t.Fatalf("seed %d: no centre coin", seed)
		}
	}
}

func TestAttackAndParry(t *testing.T) {
	g := blank(bot.Hunter, bot.Hunter, P(3, 3), P(4, 3), 3, 3)
	ev := g.Step(bot.Attack, bot.Stay)
	want(t, "A gold", g.GoldA, 4)
	want(t, "B gold", g.GoldB, 2)
	want(t, "took", ev.Took[0], 1)

	g = blank(bot.Hunter, bot.Hunter, P(3, 3), P(4, 3), 3, 3)
	ev = g.Step(bot.Attack, bot.Defend)
	want(t, "parried A", g.GoldA, 2)
	want(t, "parried B", g.GoldB, 4)
	if !ev.Parried[1] {
		t.Fatal("parry not reported")
	}

	// out of range does nothing
	g = blank(bot.Hunter, bot.Hunter, P(3, 3), P(5, 3), 3, 3)
	g.Step(bot.Attack, bot.Stay)
	want(t, "no reach", g.GoldA, 3)

	// steals are capped by the victim's gold
	g = blank(bot.Hunter, bot.Hunter, P(3, 3), P(4, 3), 0, 0)
	g.Step(bot.Attack, bot.Attack)
	want(t, "broke A", g.GoldA, 0)
	want(t, "broke B", g.GoldB, 0)
}

func TestHaymaker(t *testing.T) {
	g := blank(bot.Brawler, bot.Hunter, P(3, 3), P(3, 4), 0, 5)
	g.Step(bot.Special, bot.Stay)
	want(t, "haymaker", g.GoldA, 2)
	want(t, "cooldown", g.CdA, bot.Brawler.Cooldown())

	g = blank(bot.Brawler, bot.Hunter, P(3, 3), P(3, 4), 0, 5)
	g.Step(bot.Special, bot.Defend)
	want(t, "haymaker into defend", g.GoldA, 1)
	want(t, "no parry", g.GoldB, 4)
}

func TestLongShot(t *testing.T) {
	g := blank(bot.Hunter, bot.Brawler, P(1, 4), P(4, 4), 0, 5)
	g.Step(bot.Special, bot.Defend)
	want(t, "long shot", g.GoldA, 1)

	g = blank(bot.Hunter, bot.Brawler, P(0, 4), P(4, 4), 0, 5)
	g.Step(bot.Special, bot.Stay)
	want(t, "too far", g.GoldA, 0)

	g = blank(bot.Hunter, bot.Brawler, P(1, 4), P(2, 5), 0, 5)
	g.Step(bot.Special, bot.Stay)
	want(t, "not straight", g.GoldA, 0)

	g = blank(bot.Hunter, bot.Brawler, P(1, 4), P(4, 4), 0, 5)
	g.Walls = cells(P(2, 4))
	g.Step(bot.Special, bot.Stay)
	want(t, "wall blocks", g.GoldA, 0)
}

func TestDash(t *testing.T) {
	g := blank(bot.Coward, bot.Brawler, P(3, 3), P(4, 3), 4, 0)
	g.Coins = cells(P(3, 7))
	ev := g.Step(bot.Special, bot.Attack)
	want(t, "immune", g.GoldA, 4)
	want(t, "B got nothing", ev.Took[1], 0)
	wantPos(t, "dashed", g.Pos(0), P(3, 3+bot.DashSteps))

	// stops on the coin it reaches
	g = blank(bot.Coward, bot.Brawler, P(3, 3), P(8, 8), 0, 0)
	g.Coins = cells(P(3, 4), P(3, 5))
	g.Step(bot.Special, bot.Stay)
	wantPos(t, "stop on coin", g.Pos(0), P(3, 4))
	want(t, "picked", g.GoldA, 1)

	// immune to Haymaker and Long Shot too
	g = blank(bot.Coward, bot.Brawler, P(3, 3), P(4, 3), 4, 0)
	g.Step(bot.Special, bot.Special)
	want(t, "haymaker immune", g.GoldA, 4)
}

func TestFeint(t *testing.T) {
	g := blank(bot.Trickster, bot.Brawler, P(3, 3), P(4, 3), 2, 2)
	g.Step(bot.Special, bot.Attack)
	want(t, "feint parries", g.GoldA, 3)
	want(t, "attacker loses", g.GoldB, 1)

	g = blank(bot.Trickster, bot.Brawler, P(3, 3), P(4, 3), 2, 2)
	g.Step(bot.Special, bot.Defend)
	want(t, "feint steals", g.GoldA, 3)

	g = blank(bot.Trickster, bot.Brawler, P(3, 3), P(6, 3), 2, 2)
	g.Step(bot.Special, bot.Stay)
	want(t, "feint needs adjacent", g.GoldA, 2)
}

func TestMagnet(t *testing.T) {
	g := blank(bot.Reader, bot.Brawler, P(3, 3), P(8, 8), 0, 0)
	g.Coins = cells(P(3, 5), P(6, 6))
	ev := g.Step(bot.Special, bot.Stay)
	want(t, "magnet", g.GoldA, 1)
	if !ev.Magnet[0] || has(g.Coins, P(3, 5)) {
		t.Fatal("coin not pulled")
	}

	g = blank(bot.Reader, bot.Brawler, P(3, 3), P(8, 8), 0, 0)
	g.Coins = cells(P(3, 7))
	g.Step(bot.Special, bot.Stay)
	want(t, "out of reach", g.GoldA, 0)

	g = blank(bot.Reader, bot.Brawler, P(3, 3), P(8, 8), 0, 0)
	g.Coins = cells(P(3, 4), P(4, 4), P(5, 4))
	g.Step(bot.Special, bot.Stay)
	want(t, "pulls two", g.GoldA, bot.MagnetPulls)
	want(t, "one left", len(g.Coins), 3-bot.MagnetPulls)
}

func TestCooldown(t *testing.T) {
	g := blank(bot.Brawler, bot.Hunter, P(3, 3), P(3, 4), 0, 20)
	g.Step(bot.Special, bot.Stay)
	want(t, "first", g.GoldA, 2)
	for i := 0; i < bot.Brawler.Cooldown(); i++ {
		g.Step(bot.Special, bot.Stay) // counts as Stay
	}
	want(t, "cooling", g.GoldA, 2)
	want(t, "ready", g.CdA, 0)
	g.Step(bot.Special, bot.Stay)
	want(t, "again", g.GoldA, 4)
}

func TestTerrain(t *testing.T) {
	g := blank(bot.Hunter, bot.Hunter, P(3, 3), P(8, 8), 0, 0)
	g.Walls = cells(P(4, 3))
	g.Step(bot.Right, bot.Stay)
	wantPos(t, "wall", g.Pos(0), P(3, 3))

	g = blank(bot.Hunter, bot.Hunter, P(3, 3), P(8, 8), 0, 0)
	g.Pads = cells(P(4, 3))
	g.Step(bot.Right, bot.Stay)
	wantPos(t, "pad", g.Pos(0), P(5, 3))

	g = blank(bot.Hunter, bot.Hunter, P(3, 3), P(8, 8), 2, 0)
	g.Traps = cells(P(4, 3))
	ev := g.Step(bot.Right, bot.Stay)
	want(t, "trap", g.GoldA, 1)
	if !ev.Trapped[0] {
		t.Fatal("trap not reported")
	}
	g.Step(bot.Stay, bot.Stay)
	want(t, "standing on a trap is safe", g.GoldA, 1)
}

func TestCollisions(t *testing.T) {
	g := blank(bot.Hunter, bot.Hunter, P(3, 3), P(5, 3), 0, 0)
	g.Turn = 2 // priority side 0
	g.Step(bot.Right, bot.Left)
	wantPos(t, "A wins square", g.Pos(0), P(4, 3))
	wantPos(t, "B stays", g.Pos(1), P(5, 3))

	g = blank(bot.Hunter, bot.Hunter, P(3, 3), P(4, 3), 0, 0)
	g.Step(bot.Right, bot.Left)
	wantPos(t, "no swap A", g.Pos(0), P(3, 3))
	wantPos(t, "no swap B", g.Pos(1), P(4, 3))
}

func TestPowerUps(t *testing.T) {
	g := blank(bot.Hunter, bot.Hunter, P(3, 3), P(4, 3), 0, 3)
	g.Power = string([]byte{cb(P(3, 4)), byte(bot.Shield)})
	ev := g.Step(bot.Down, bot.Stay)
	want(t, "got shield", ev.Powered[0], int(bot.Shield))
	if !g.Shield(0) {
		t.Fatal("no shield")
	}
	g.GoldA = 3
	g.CellB = cell(P(4, 4))
	ev = g.Step(bot.Stay, bot.Attack)
	want(t, "shield blocks", g.GoldA, 3)
	if !ev.Blocked[0] || g.Shield(0) {
		t.Fatal("shield should break")
	}
	g.Step(bot.Stay, bot.Attack)
	want(t, "no shield now", g.GoldA, 2)

	g = blank(bot.Hunter, bot.Hunter, P(3, 3), P(8, 8), 0, 0)
	g.Power = string([]byte{cb(P(3, 4)), byte(bot.Double)})
	g.Coins = cells(P(3, 5), P(3, 6))
	g.Step(bot.Down, bot.Stay)
	g.Step(bot.Down, bot.Stay)
	want(t, "double", g.GoldA, 2)
	g.Step(bot.Down, bot.Stay)
	want(t, "single again", g.GoldA, 3)

	g = blank(bot.Brawler, bot.Hunter, P(3, 3), P(3, 4), 0, 9)
	g.Step(bot.Special, bot.Stay)
	g.Power = string([]byte{cb(P(2, 3)), byte(bot.Overclock)})
	g.Step(bot.Left, bot.Stay)
	want(t, "overclock", g.CdA, 0)
}

func TestSpawns(t *testing.T) {
	g := blank(bot.Hunter, bot.Hunter, P(0, 0), P(8, 8), 0, 0)
	g.Turn = 0
	for i := 0; i < RespawnEvery; i++ {
		g.Step(bot.Stay, bot.Stay)
	}
	want(t, "coin pair", len(g.Coins), 2)
	symmetric(t, 0, "spawned coin", g.CoinList())
	for i := 0; i < RespawnEvery; i++ {
		g.Step(bot.Stay, bot.Stay)
	}
	want(t, "power pair", len(g.PowerList()), 2)
	pw := g.PowerList()
	if pw[0].Kind != pw[1].Kind || pw[0].Pos != mirror(pw[1].Pos) {
		t.Fatal("power-ups not a mirrored pair")
	}
}

func TestReplayMatchesPlay(t *testing.T) {
	for seed := 0; seed < 9; seed++ {
		g := New(seed, bot.Class(seed%5), bot.Class((seed+2)%5))
		for !g.Over() {
			a := bot.Action((g.Turn*7 + seed) % 8)
			b := bot.Action((g.Turn*3 + seed*5) % 8)
			g.Step(a, b)
		}
		snaps, _ := g.Replay()
		last := snaps[len(snaps)-1]
		if last.GoldA != g.GoldA || last.GoldB != g.GoldB || last.CellA != g.CellA || last.Coins != g.Coins {
			t.Fatalf("seed %d: replay differs", seed)
		}
		if g.CellA == g.CellB {
			t.Fatalf("seed %d: fighters share a square", seed)
		}
	}
}
