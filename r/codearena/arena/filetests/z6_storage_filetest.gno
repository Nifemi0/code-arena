// PKGPATH: gno.land/r/codearena/z6

// One match on its own, to keep an eye on storage per match.
package z6

import (
	"gno.land/r/codearena/arena"
	_ "gno.land/r/codearena/bots/starter"
)

func main(cur realm) {
	println(arena.Fight(cross(cur), "hunter", "coward"))
}

// Output:
// #1 hunter 13 - 12 coward, hunter wins
