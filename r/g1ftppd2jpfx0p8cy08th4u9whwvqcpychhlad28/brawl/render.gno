package brawl

import (
	"strconv"
	"strings"

	rules "gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl"
	"gno.land/p/nt/ufmt/v0"
)

var classNames = [5]string{"Hunter", "Brawler", "Coward", "Trickster", "Reader"}

func who(g *Ghost) string {
	if g.Name != "" {
		return g.Name
	}
	s := g.Player.String()
	if len(s) < 12 {
		return "house"
	}
	return s[:6] + "…" + s[len(s)-4:]
}

// Render shows the leaderboard, or one ghost at "ghost/<id>".
func Render(path string) string {
	if strings.HasPrefix(path, "ghost/") {
		id, err := strconv.Atoi(path[6:])
		if err != nil {
			return "Bad ghost number."
		}
		g := findGhost(id)
		if g == nil {
			return "No such ghost: it may have dropped off the top 10."
		}
		if g.Vs == 0 {
			return ufmt.Sprintf("# %s\n\nA house ghost (%s) in the %s.\n", g.Name, classNames[g.Class], rules.ArenaName(g.Seed))
		}
		return ufmt.Sprintf("# Ghost #%d\n\n**%s** (%s) scored **%d - %d** against [ghost #%d](:ghost/%d) in the %s, block %d. The chain replayed the run before accepting it.\n",
			g.ID, who(g), classNames[g.Class], g.Gold, g.GhostGold, g.Vs, g.Vs, rules.ArenaName(g.Seed), int(g.Height))
	}
	var b strings.Builder
	b.WriteString("# Code Arena brawl\n\n")
	b.WriteString("Fight a ghost (an earlier player's run) in the browser. Every score on this board was replayed by the chain before it counted.\n\n")
	b.WriteString("## Top 10\n\n")
	if board[0] == "" {
		b.WriteString("Nobody yet. Beat a house ghost to get on the board.\n")
	} else {
		b.WriteString("| # | Player | Class | Gold | Arena | Ghost |\n|---|---|---|---|---|---|\n")
		for i, enc := range board {
			if enc == "" {
				break
			}
			g := decode(enc)
			b.WriteString(ufmt.Sprintf("| %d | %s | %s | %d | %s | [#%d](:ghost/%d) |\n", i+1, who(g), classNames[g.Class], g.Gold, rules.ArenaName(g.Seed), g.ID, g.ID))
		}
	}
	b.WriteString(ufmt.Sprintf("\n%d runs so far.\n", runs))
	return b.String()
}
