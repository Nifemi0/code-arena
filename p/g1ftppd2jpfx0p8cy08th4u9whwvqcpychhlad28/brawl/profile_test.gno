package brawl

import "testing"

func TestProfileRoundTrip(t *testing.T) {
	for _, s := range []string{"c1t3i1f6j8r6a7b2s5d4k0", "c0t3i0f9j9r8a9b9s9d9k5", "c4t9i9f0j0r1a0b0s0d0k0"} {
		if got := MustProfile(s).String(); got != s {
			t.Errorf("%s came back as %s", s, got)
		}
	}
}

func TestProfileRefused(t *testing.T) {
	for _, s := range []string{"", "c5t3i1f6j8r6a7b2s5d4k0", "c1t1i1f6j8r6a7b2s5d4k0", "c1t2i1f6j8r6a7b2s5d4k0", "c1t3i1f6j8r9a7b2s5d4k0", "c1t3i1f6j8r6a7b2s5d4k6", "t3c1i1f6j8r6a7b2s5d4k0"} {
		if _, err := ParseProfile(s); err == nil {
			t.Errorf("%q should be refused", s)
		}
	}
}

// the busiest profile allowed: re-plans every 2 ticks, looks 8 squares out
func TestGasVersusProfileBusy(t *testing.T) {
	VersusProfile(3, Hunter, "c0t3i0f9j9r8a9b9s9d9k5", gen(77))
}
func TestGasVersusProfileCollector(t *testing.T) {
	VersusProfile(3, Hunter, "c4t3i0f0j9r8a0b0s9d0k0", gen(77))
}
func TestGasVersusProfileTypical(t *testing.T) {
	VersusProfile(3, Hunter, "c1t3i1f6j8r6a7b2s5d4k0", gen(77))
}
