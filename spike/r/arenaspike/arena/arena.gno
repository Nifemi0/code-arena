// Package arena is a throwaway prototype: it registers bots from other
// realms and runs matches by calling their code every turn.
package arena

import (
	"gno.land/p/arenaspike/bot"
	"gno.land/p/nt/ufmt/v0"
)

type entry struct {
	name   string
	owner  address
	iface  bot.Bot      // realm bot (method call into another realm)
	fn     bot.Strategy // pure-function bot
	wins   int
	losses int
}

var (
	bots    = map[string]*entry{}
	history []string
)

func register(cur realm, name string, e *entry) {
	if _, taken := bots[name]; taken {
		panic("bot name taken: " + name)
	}
	e.name = name
	e.owner = cur.Previous().Address()
	bots[name] = e
}

// RegisterBot enters a bot that lives in its own realm.
func RegisterBot(cur realm, name string, b bot.Bot) {
	register(cur, name, &entry{iface: b})
}

// RegisterStrategy enters a bot written as a /p/ function.
func RegisterStrategy(cur realm, name string, s bot.Strategy) {
	register(cur, name, &entry{fn: s})
}

// ask gets one move from a bot. For function bots a crash is caught and
// counted as a forfeit.
func ask(e *entry, s bot.State) (a bot.Action, crashed bool) {
	if e.iface != nil {
		return e.iface.Move(s), false
	}
	defer func() {
		if r := recover(); r != nil {
			crashed = true
		}
	}()
	return e.fn(s), false
}

func view(turn int, me, enemy bot.Pos, myGold, enemyGold int, gold []bot.Pos) bot.State {
	cp := make([]bot.Pos, len(gold))
	copy(cp, gold)
	return bot.State{Turn: turn, Me: me, Enemy: enemy, MyGold: myGold, EnemyGold: enemyGold, Gold: cp}
}

func takeGold(p bot.Pos, gold []bot.Pos) ([]bot.Pos, bool) {
	for i, g := range gold {
		if g == p {
			return append(gold[:i:i], gold[i+1:]...), true
		}
	}
	return gold, false
}

// Fight runs a full match between two registered bots and records it.
func Fight(cur realm, nameA, nameB string) string {
	a, okA := bots[nameA]
	b, okB := bots[nameB]
	if !okA || !okB {
		panic("unknown bot")
	}
	pa, pb := bot.Pos{0, 0}, bot.Pos{bot.Size - 1, bot.Size - 1}
	ga, gb := 0, 0
	gold := []bot.Pos{{4, 4}, {1, 7}, {7, 1}, {2, 2}, {6, 6}, {4, 0}, {4, 8}, {0, 4}, {8, 4}}
	result := ""
	for t := 0; t < bot.Turns && result == ""; t++ {
		actA, crashA := ask(a, view(t, pa, pb, ga, gb, gold))
		actB, crashB := ask(b, view(t, pb, pa, gb, ga, gold))
		if crashA || crashB {
			switch {
			case crashA && crashB:
				result = "both crashed"
			case crashA:
				result = ufmt.Sprintf("%s crashed on turn %d: %s wins by forfeit", nameA, t, nameB)
			default:
				result = ufmt.Sprintf("%s crashed on turn %d: %s wins by forfeit", nameB, t, nameA)
			}
			break
		}
		// attacks steal one coin unless the target defends
		if actA == bot.Attack && bot.Adjacent(pa, pb) && actB != bot.Defend && gb > 0 {
			gb--
			ga++
		}
		if actB == bot.Attack && bot.Adjacent(pa, pb) && actA != bot.Defend && ga > 0 {
			ga--
			gb++
		}
		pa, pb = bot.Apply(pa, actA), bot.Apply(pb, actB)
		var got bool
		if gold, got = takeGold(pa, gold); got {
			ga++
		}
		if gold, got = takeGold(pb, gold); got {
			gb++
		}
	}
	if result == "" {
		result = ufmt.Sprintf("%s %d - %d %s", nameA, ga, gb, nameB)
	}
	history = append(history, result)
	return result
}

func Render(path string) string {
	out := "# Arena spike\n\n"
	for i, h := range history {
		out += ufmt.Sprintf("%d. %s\n", i+1, h)
	}
	return out
}
