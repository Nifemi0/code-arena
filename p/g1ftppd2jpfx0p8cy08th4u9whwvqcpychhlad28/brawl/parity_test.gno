package brawl

import (
	"strconv"
	"testing"
)

// gen makes a match of inputs the same way the browser's parity check does.
func gen(seed uint32) string {
	b := make([]byte, Ticks)
	s := seed
	dir, hold := 0, 0
	for t := 0; t < Ticks; t++ {
		s = s*1103515245 + 12345
		r := int(s >> 8)
		if hold == 0 {
			dir = r % 17
			hold = 5 + r%12
		}
		hold--
		act := 0
		if r%7 == 0 {
			act = 1 + (r>>4)%4
		}
		b[t] = Encode(dir, act)
	}
	return string(b)
}

// fingerprint plays a match and folds both fighters' state into a number
// every tick, so any difference between two copies of the rules shows up.
func fingerprint(seed uint32, ca, cb int, inA, inB string, mirror bool) string {
	g := New(seed, ca, cb)
	var h uint32
	for t := 0; t < Ticks; t++ {
		m0, a0 := in(inA, t)
		m1, a1 := in(inB, t)
		if mirror && m1 != Still {
			m1 = (m1 + 8) % 16
		}
		g.Step(m0, a0, m1, a1)
		for s := 0; s < 2; s++ {
			f := g.F[s]
			h = h*31 + uint32(f.X+7*f.Y+13*f.Gold)
		}
		h = h*31 + uint32(g.NCoins+5*g.NPower)
	}
	return strconv.Itoa(g.F[0].Gold) + "-" + strconv.Itoa(g.F[1].Gold) + ":" + strconv.FormatUint(uint64(h), 10)
}

func TestParity(t *testing.T) {
	out := ""
	for i := 0; i < 30; i++ {
		seed := uint32(i * 7)
		out += fingerprint(seed, i%5, (i*3+1)%5, gen(uint32(2*i+1)), gen(uint32(2*i+2)), i%2 == 1) + " "
	}
	t.Logf("PARITY %s", out)
}

func botFingerprint(seed uint32, ca, level int, inA string) string {
	g := New(seed, ca, BotClass[level][seed%3])
	b := NewBot(level, seed)
	var h uint32
	for t := 0; t < Ticks; t++ {
		m0, a0 := in(inA, t)
		m1, a1 := b.Act(g, 1)
		g.Step(m0, a0, m1, a1)
		for s := 0; s < 2; s++ {
			f := g.F[s]
			h = h*31 + uint32(f.X+7*f.Y+13*f.Gold)
		}
	}
	return strconv.Itoa(g.F[0].Gold) + "-" + strconv.Itoa(g.F[1].Gold) + ":" + strconv.FormatUint(uint64(h), 10)
}

func TestBotParity(t *testing.T) {
	out := ""
	for i := 0; i < 18; i++ {
		out += botFingerprint(uint32(i*5+1), i%5, i%3, gen(uint32(100+i))) + " "
	}
	t.Logf("BOTPARITY %s", out)
}
