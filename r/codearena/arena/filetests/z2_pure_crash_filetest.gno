// PKGPATH: gno.land/r/codearena/z2

// A function bot from a /p/ package that crashes is caught by the arena and
// loses by forfeit in the same transaction.
package z2

import (
	"gno.land/p/codearena/testbots"
	"gno.land/r/codearena/arena"
	_ "gno.land/r/codearena/bots/starter"
)

func main(cur realm) {
	arena.RegisterStrategy(cross(cur), "crasher", testbots.Crasher)
	println(arena.Fight(cross(cur), "brawler", "crasher"))
	info, _ := arena.GetBot("crasher")
	println("losses:", info.Losses, "forfeits:", info.Forfeits)
}

// Output:
// #1 brawler wins by forfeit: crasher crashed on turn 10
// losses: 1 forfeits: 1
