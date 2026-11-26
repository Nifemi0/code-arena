// PKGPATH: gno.land/r/arenaspike/player3

package player3

import (
	"gno.land/p/arenaspike/pbots"
	"gno.land/r/arenaspike/arena"
	_ "gno.land/r/arenaspike/rbot"
)

func init(cur realm) {
	arena.RegisterStrategy(cross(cur), "gold", pbots.Gold)
}

func main(cur realm) {
	println(arena.Fight(cross(cur), "realm-hunter", "gold"))
}

// Output:
// realm-hunter 8 - 1 gold
