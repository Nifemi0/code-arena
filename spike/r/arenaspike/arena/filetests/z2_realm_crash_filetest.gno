// PKGPATH: gno.land/r/arenaspike/player2

package player2

import (
	"gno.land/p/arenaspike/pbots"
	"gno.land/r/arenaspike/arena"
	_ "gno.land/r/arenaspike/rbadbot"
)

func main(cur realm) {
	arena.RegisterStrategy(cross(cur), "gold", pbots.Gold)
	println(arena.Fight(cross(cur), "gold", "realm-sore-loser"))
}

// Error:
// realm bot refuses to lose
