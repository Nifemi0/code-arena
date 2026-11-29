// PKGPATH: gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/z3

// After a top run, weaker ones are only counted: no replay, nothing stored.
package z3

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
	brawl.Submit(cross(cur), 1, rules.Reader, "Tester", run(0), 4, 26)
	println(brawl.Submit(cross(cur), 1, rules.Coward, "Tester", still, 0, 0))
	println(brawl.Submit(cross(cur), 2, rules.Coward, "Tester", run(3), 3, 0))
	println(brawl.RunCount(), brawl.Top())
}

// Output:
// 0
// 0
// 3 [{"id":4,"player":"g1rlwtj72r2qqm2gke0lps0af0ermmdl9wnwyt3q","name":"Tester","class":4,"seed":0,"arena":"Tavern","vs":1,"gold":4,"ghostGold":26,"height":123}]
