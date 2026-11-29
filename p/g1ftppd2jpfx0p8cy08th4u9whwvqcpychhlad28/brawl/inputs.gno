package brawl

// A fighter's inputs for a whole match are one character per tick. Each
// character holds a move (a direction 0..15, or Still) and an action:
// value = move + 17*action, written with the alphabet below.
const alphabet = "#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_`abcdefghijklmnopqrstuvwxyz{|}~!"

// per character: move and action, or -1 if the character isn't used
var decMove, decAct [128]int

func init() {
	for i := range decMove {
		decMove[i], decAct[i] = -1, -1
	}
	for i := 0; i < 17*5; i++ {
		decMove[alphabet[i]], decAct[alphabet[i]] = i%17, i/17
	}
}

// Encode writes one tick's input as a character.
func Encode(move, act int) byte { return alphabet[move+17*act] }

// Play replays a whole match from both fighters' inputs and returns the gold
// each one ended with. Short inputs mean standing still for the rest; a bad
// character panics.
func Play(seed uint32, classA, classB int, inA, inB string) (int, int) {
	g := New(seed, classA, classB)
	if len(inA) > Ticks || len(inB) > Ticks {
		panic("brawl: inputs longer than a match")
	}
	for t := 0; t < Ticks; t++ {
		m0, a0, m1, a1 := Still, None, Still, None
		if t < len(inA) {
			c := inA[t]
			if c >= 128 || decMove[c] < 0 {
				panic("brawl: bad input character")
			}
			m0, a0 = decMove[c], decAct[c]
		}
		if t < len(inB) {
			c := inB[t]
			if c >= 128 || decMove[c] < 0 {
				panic("brawl: bad input character")
			}
			m1, a1 = decMove[c], decAct[c]
		}
		g.Step(m0, a0, m1, a1)
	}
	return g.F[0].Gold, g.F[1].Gold
}

func in(s string, t int) (int, int) {
	if t >= len(s) {
		return Still, None
	}
	c := s[t]
	if c >= 128 || decMove[c] < 0 {
		panic("brawl: bad input character")
	}
	return decMove[c], decAct[c]
}
