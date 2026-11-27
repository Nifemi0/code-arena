// Package starter registers the starter bots, so the arena has opponents from
// day one. Their code is in gno.land/p/codearena/strategies.
package starter

import (
	"gno.land/p/codearena/strategies"
	"gno.land/r/codearena/arena"
)

func init(cur realm) {
	arena.RegisterStrategy(cross(cur), "hunter", strategies.Hunter)
	arena.RegisterStrategy(cross(cur), "brawler", strategies.Brawler)
	arena.RegisterStrategy(cross(cur), "coward", strategies.Coward)
	arena.RegisterStrategy(cross(cur), "trickster", strategies.Trickster)
}

func Render(path string) string {
	return "# Starter bots\n\nhunter, brawler, coward and trickster: see [their code](/p/codearena/strategies) and [their records](/r/codearena/arena).\n"
}
