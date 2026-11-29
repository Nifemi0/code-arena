// PKGPATH: gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/z1

// A run good enough for the top 10 is replayed, then saved with its inputs.
package z1

import (
	"strings"

	rules "gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl"
	"gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl"
)

var _ = strings.Repeat

func run(c int) string {
	a := strings.Repeat(string(rules.Encode(1, rules.None)), 9) + string(rules.Encode(1, rules.Attack))
	b := strings.Repeat(string(rules.Encode(c, rules.None)), 9) + string(rules.Encode(4, rules.Special))
	return strings.Repeat(a+b, 30)
}

var still = strings.Repeat(string(rules.Encode(rules.Still, rules.None)), 600)

func main(cur realm) {
	id := brawl.Submit(cross(cur), 1, rules.Reader, "Tester", run(0), 4, 26)
	println(brawl.GhostJSON(id))
	println(brawl.Render(""))
}

// Output:
// {"id":4,"player":"g1uaj9za4jkmc4e49h2a2n0cru7jfv60lgcxcjf4","name":"Tester","class":4,"seed":0,"arena":"Tavern","vs":1,"gold":4,"ghostGold":26,"height":123}
// # Code Arena brawl
//
// Fight a ghost (an earlier player's run) in the browser. Every score on this board was replayed by the chain before it counted.
//
// ## Top 10
//
// | # | Player | Class | Gold | Arena | Ghost |
// |---|---|---|---|---|---|
// | 1 | Tester | Reader | 4 | Tavern | [#4](:ghost/4) |
//
// 1 runs so far.
