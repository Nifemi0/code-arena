package game

import (
	"testing"

	"gno.land/p/codearena/bot"
)

// set places both bots, their gold and the coins, for rule tests.
func set(g *Game, a, b bot.Pos, ga, gb int, coins ...bot.Pos) {
	g.CellA, g.CellB = cell(a), cell(b)
	g.GoldA, g.GoldB = ga, gb
	g.Coins = ""
	for _, c := range coins {
		g.Coins += string([]byte{coinByte(c)})
	}
}

func TestNewBoardIsFairAndDeterministic(t *testing.T) {
	for seed := 0; seed < 20; seed++ {
		g := New(seed)
		coins := g.CoinList()
		if len(coins) != CoinCount {
			t.Fatalf("seed %d: %d coins", seed, len(coins))
		}
		for _, c := range coins {
			mirror := bot.Pos{bot.Size - 1 - c.X, bot.Size - 1 - c.Y}
			if !containsPos(coins, mirror) {
				t.Fatalf("seed %d: coin %v has no mirror", seed, c)
			}
			if isCorner(c) {
				t.Fatalf("seed %d: coin on a corner", seed)
			}
		}
		if New(seed).Coins != g.Coins {
			t.Fatalf("seed %d: board not deterministic", seed)
		}
	}
	if New(1).Coins == New(2).Coins {
		t.Error("different seeds should give different boards")
	}
}

func TestPickupAndInvalidActions(t *testing.T) {
	g := New(1)
	set(g, bot.Pos{0, 0}, bot.Pos{8, 8}, 0, 0, bot.Pos{1, 0})
	g.Step(bot.Right, bot.Action(99))
	if g.GoldA != 1 || g.Coins != "" {
		t.Fatalf("pickup failed: gold %d coins %q", g.GoldA, g.Coins)
	}
	if g.Pos(1) != (bot.Pos{8, 8}) || bot.Action(g.Moves[1]) != bot.Stay {
		t.Fatal("invalid action should be recorded as stay")
	}
}

func TestAttackDefendAndSteal(t *testing.T) {
	g := New(1)
	set(g, bot.Pos{4, 4}, bot.Pos{4, 5}, 2, 3)

	g.Step(bot.Attack, bot.Defend)
	if g.GoldA != 2 || g.GoldB != 3 {
		t.Fatal("defend should block")
	}
	if stole := g.Step(bot.Attack, bot.Stay); !stole[0] || g.GoldA != 3 || g.GoldB != 2 {
		t.Fatal("attack should steal")
	}
	g.Step(bot.Attack, bot.Attack)
	if g.GoldA != 3 || g.GoldB != 2 {
		t.Fatal("mutual attacks cancel out")
	}
	set(g, bot.Pos{0, 0}, bot.Pos{5, 5}, 3, 2)
	g.Step(bot.Attack, bot.Stay)
	if g.GoldA != 3 || g.GoldB != 2 {
		t.Fatal("attack out of range must do nothing")
	}
	set(g, bot.Pos{4, 4}, bot.Pos{4, 5}, 0, 0)
	if stole := g.Step(bot.Attack, bot.Stay); stole[0] {
		t.Fatal("nothing to steal from an empty enemy")
	}
}

func TestSameSquareKnocksCoinAway(t *testing.T) {
	g := New(1)
	set(g, bot.Pos{3, 4}, bot.Pos{5, 4}, 0, 0, bot.Pos{4, 4})
	g.Step(bot.Right, bot.Left)
	if g.GoldA != 0 || g.GoldB != 0 || g.Coins != "" {
		t.Fatalf("got gold %d-%d coins %q", g.GoldA, g.GoldB, g.Coins)
	}
}

func TestGameEndsAndWinner(t *testing.T) {
	g := New(3)
	for !g.Over() {
		g.Step(bot.Stay, bot.Stay)
	}
	if g.Turn != bot.Turns || len(g.Moves) != 2*bot.Turns || g.Winner() != -1 {
		t.Fatal("50 idle turns should be a draw")
	}
	defer func() {
		if recover() == nil {
			t.Error("stepping a finished game should panic")
		}
	}()
	g.Step(bot.Stay, bot.Stay)
}

func TestReplayMatchesLiveGame(t *testing.T) {
	g := New(9)
	script := []bot.Action{bot.Right, bot.Down, bot.Attack, bot.Defend, bot.Left, bot.Up}
	var live []Snapshot
	for i := 0; !g.Over(); i++ {
		a, b := script[i%len(script)], script[(i+2)%len(script)]
		g.Step(a, b)
		live = append(live, Snapshot{Turn: g.Turn, Pos: [2]bot.Pos{g.Pos(0), g.Pos(1)}, Gold: [2]int{g.GoldA, g.GoldB}})
	}
	for _, want := range live {
		got := g.At(want.Turn)
		if got.Pos != want.Pos || got.Gold != want.Gold {
			t.Fatalf("turn %d: replay %v %v, live %v %v", want.Turn, got.Pos, got.Gold, want.Pos, want.Gold)
		}
	}
	if start := g.At(0); len(start.Coins) != CoinCount || start.Pos[1] != (bot.Pos{8, 8}) {
		t.Fatal("turn 0 should be the starting board")
	}
}

func TestViewIsACopy(t *testing.T) {
	g := New(5)
	v := g.View(7, 1)
	before := g.Coins
	v.Coins[0] = bot.Pos{0, 0}
	if g.Coins != before {
		t.Fatal("view must not alias the board")
	}
	if v.Me != g.Pos(1) || v.Enemy != g.Pos(0) || v.Match != 7 {
		t.Fatal("view from side 1 is wrong")
	}
}
