// PKGPATH: gno.land/r/arenaspike/player

package player

import (
	"gno.land/p/arenaspike/pbots"
	"gno.land/r/arenaspike/arena"
	"gno.land/r/arenaspike/rbot"
)

func main(cur realm) {
	arena.RegisterStrategy(cross(cur), "gold", pbots.Gold)
	arena.RegisterStrategy(cross(cur), "panicky", pbots.Panicky)
	arena.RegisterStrategy(cross(cur), "tamper", pbots.Tamper)

	println(arena.Fight(cross(cur), "realm-hunter", "gold"))
	println("realm bot moves recorded in its own realm:", rbot.MovesMade())
	println(arena.Fight(cross(cur), "tamper", "gold"))
	println(arena.Fight(cross(cur), "gold", "panicky"))
	println(arena.Render(""))
}

// Output:
// realm-hunter 8 - 1 gold
// realm bot moves recorded in its own realm: 50
// tamper 0 - 9 gold
// panicky crashed on turn 8: gold wins by forfeit
// # Arena spike
//
// 1. realm-hunter 8 - 1 gold
// 2. tamper 0 - 9 gold
// 3. panicky crashed on turn 8: gold wins by forfeit
