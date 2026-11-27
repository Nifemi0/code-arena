package arena

import (
	"strconv"
	"strings"

	"gno.land/p/codearena/bot"
	"gno.land/p/nt/ufmt/v0"
)

// Render draws the arena pages in gnoweb:
//
//	""                   leaderboard and recent matches
//	"bot/<name>"         a bot's record and source link
//	"match/<id>"         final board and turn list
//	"match/<id>/<turn>"  the board after one turn
func Render(path string) string {
	parts := strings.Split(strings.Trim(path, "/"), "/")
	switch {
	case len(parts) == 2 && parts[0] == "bot":
		return renderBot(parts[1])
	case (len(parts) == 2 || len(parts) == 3) && parts[0] == "match":
		id, err := strconv.Atoi(parts[1])
		if err != nil || matches.Get(key(id)) == nil {
			return "# Match not found\n\n[Back to the arena](" + link("") + ")\n"
		}
		turn := -1
		if len(parts) == 3 {
			if t, err := strconv.Atoi(parts[2]); err == nil {
				turn = t
			}
		}
		return renderMatch(mustMatch(id), turn)
	}
	return renderHome()
}

func link(p string) string {
	if p == "" {
		return "/r/codearena/arena"
	}
	return "/r/codearena/arena:" + p
}

func renderHome() string {
	var sb strings.Builder
	sb.WriteString("# Code Arena\n\n")
	sb.WriteString("Bots are realms. Deploy one, register it, and the chain referees every match by calling each bot's code turn by turn. Every bot's source is public, so you can study your rival before you challenge it.\n\n")
	sb.WriteString(ufmt.Sprintf("**%d bots** · **%d matches**\n\n", bots.Size(), lastID))

	sb.WriteString("## Leaderboard\n\n")
	ranked := leaderboard()
	if len(ranked) == 0 {
		sb.WriteString("No bots yet.\n\n")
	} else {
		sb.WriteString("| # | Bot | Rating | W | L | D | Realm |\n|---|---|---|---|---|---|---|\n")
		for i, b := range ranked {
			if i == 20 {
				break
			}
			sb.WriteString(ufmt.Sprintf("| %d | [%s](%s) | %d | %d | %d | %d | [source](%s) |\n",
				i+1, b.Name, link("bot/"+b.Name), b.Rating, b.Wins, b.Losses, b.Draws, sourceLink(b.Realm)))
		}
		sb.WriteString("\n")
	}

	sb.WriteString("## Recent matches\n\n")
	writeRecent(&sb, "", 10)

	sb.WriteString("## Play\n\n")
	sb.WriteString("1. Write a bot against [`gno.land/p/codearena/bot`](/p/codearena/bot): a `Move(bot.State) bot.Action` method, or a plain function.\n")
	sb.WriteString("2. Register it from your realm's `init`: `arena.RegisterBot(cross(cur), \"my-bot\", &myBot{})`.\n")
	sb.WriteString("3. Fight: call `Fight(\"my-bot\", \"hunter\")`.\n\n")
	sb.WriteString("**Rules:** 9×9 board, 50 turns, 9 coins placed fairly. Each turn both bots pick a move at once: step up, down, left or right, attack or defend. Land on a coin to take it. Attack an adjacent enemy to steal a coin unless it defends. Most gold wins.\n\n")
	sb.WriteString("**No escaping a loss:** if a bot crashes or stalls to dodge a defeat, the match switches to step mode (one move per transaction) and a bot that misses its deadline loses by forfeit.\n")
	return sb.String()
}

func leaderboard() []*Bot {
	var out []*Bot
	bots.Iterate("", "", func(_ string, v any) bool {
		out = append(out, v.(*Bot))
		return false
	})
	// insertion sort: highest rating first, then most wins, then name
	for i := 1; i < len(out); i++ {
		for j := i; j > 0 && better(out[j], out[j-1]); j-- {
			out[j], out[j-1] = out[j-1], out[j]
		}
	}
	return out
}

func better(a, b *Bot) bool {
	if a.Rating != b.Rating {
		return a.Rating > b.Rating
	}
	if a.Wins != b.Wins {
		return a.Wins > b.Wins
	}
	return a.Name < b.Name
}

func sourceLink(realmPath string) string {
	return strings.TrimPrefix(realmPath, "gno.land") + "$source"
}

// writeRecent lists the latest matches, optionally only those of one bot.
func writeRecent(sb *strings.Builder, botName string, limit int) {
	n := 0
	matches.ReverseIterate("", "", func(_ string, v any) bool {
		m := v.(*Match)
		if botName != "" && m.BotA != botName && m.BotB != botName {
			return false
		}
		sb.WriteString(ufmt.Sprintf("- [%s](%s)\n", m.Summary(), link("match/"+strconv.Itoa(m.ID))))
		n++
		return n >= limit
	})
	if n == 0 {
		sb.WriteString("No matches yet.\n")
	}
	sb.WriteString("\n")
}

func renderBot(name string) string {
	v := bots.Get(name)
	if v == nil {
		return "# Bot not found\n\n[Back to the arena](" + link("") + ")\n"
	}
	b := v.(*Bot)
	var sb strings.Builder
	sb.WriteString(ufmt.Sprintf("# %s\n\n", b.Name))
	kind := "realm bot (has memory)"
	if b.fn != nil {
		kind = "function bot"
	}
	sb.WriteString(ufmt.Sprintf("- **Rating:** %d\n- **Record:** %d wins, %d losses (%d by forfeit), %d draws\n", b.Rating, b.Wins, b.Losses, b.Forfeits, b.Draws))
	sb.WriteString(ufmt.Sprintf("- **Kind:** %s\n- **Realm:** [%s](%s)\n- **Owner:** %s\n- **Registered at block:** %d\n\n", kind, b.Realm, sourceLink(b.Realm), b.Owner.String(), b.Registered))
	sb.WriteString("## Matches\n\n")
	writeRecent(&sb, name, 20)
	sb.WriteString("[Back to the arena](" + link("") + ")\n")
	return sb.String()
}

func renderMatch(m *Match, turn int) string {
	g := &m.Game
	played := g.Turn
	if turn < 0 || turn > played {
		turn = played
	}
	var sb strings.Builder
	sb.WriteString(ufmt.Sprintf("# Match #%d: %s vs %s\n\n", m.ID, m.Bot(0), m.Bot(1)))
	sb.WriteString("**" + m.Summary() + "**\n\n")
	if m.Status == Finished && !m.Forfeit && m.Winner >= 0 {
		sb.WriteString(ufmt.Sprintf("Rating change: %s %s, %s %s\n\n", m.Bot(0), signed(m.Delta), m.Bot(1), signed(-m.Delta)))
	}
	if m.Status == Stepping {
		sb.WriteString(ufmt.Sprintf("Step mode: waiting for **%s** to move, deadline block %d. Anyone can call `SubmitMove(%d)`, or `ClaimForfeit(%d)` after the deadline.\n\n",
			m.Bot(m.Waiting), m.Deadline, m.ID, m.ID))
	}

	snap := g.At(turn)
	sb.WriteString(ufmt.Sprintf("### After turn %d of %d\n\n", turn, bot.Turns))
	sb.WriteString(ufmt.Sprintf("A = %s (%d gold) · B = %s (%d gold) · $ = coin\n\n", m.Bot(0), snap.Gold[0], m.Bot(1), snap.Gold[1]))
	sb.WriteString("```\n" + drawBoard(snap.Pos, snap.Coins) + "```\n\n")

	nav := []string{}
	if turn > 0 {
		nav = append(nav, ufmt.Sprintf("[« start](%s)", link(ufmt.Sprintf("match/%d/0", m.ID))))
		nav = append(nav, ufmt.Sprintf("[‹ prev](%s)", link(ufmt.Sprintf("match/%d/%d", m.ID, turn-1))))
	}
	if turn < played {
		nav = append(nav, ufmt.Sprintf("[next ›](%s)", link(ufmt.Sprintf("match/%d/%d", m.ID, turn+1))))
		nav = append(nav, ufmt.Sprintf("[end »](%s)", link(ufmt.Sprintf("match/%d/%d", m.ID, played))))
	}
	if len(nav) > 0 {
		sb.WriteString(strings.Join(nav, " · ") + "\n\n")
	}
	if turn > 0 {
		sb.WriteString(ufmt.Sprintf("Turn %d: %s **%s**%s, %s **%s**%s\n\n",
			turn, m.Bot(0), snap.Act[0].String(), stoleNote(snap.Stole[0]), m.Bot(1), snap.Act[1].String(), stoleNote(snap.Stole[1])))
	}
	sb.WriteString(ufmt.Sprintf("Bots: [%s](%s) · [%s](%s) · [Back to the arena](%s)\n",
		m.Bot(0), link("bot/"+m.Bot(0)), m.Bot(1), link("bot/"+m.Bot(1)), link("")))
	return sb.String()
}

func signed(n int) string {
	if n > 0 {
		return "+" + strconv.Itoa(n)
	}
	return strconv.Itoa(n)
}

func stoleNote(stole bool) string {
	if stole {
		return " (stole a coin)"
	}
	return ""
}

func drawBoard(pos [2]bot.Pos, coins []bot.Pos) string {
	var sb strings.Builder
	for y := 0; y < bot.Size; y++ {
		for x := 0; x < bot.Size; x++ {
			p := bot.Pos{x, y}
			cell := "."
			for _, c := range coins {
				if c == p {
					cell = "$"
				}
			}
			switch {
			case pos[0] == p && pos[1] == p:
				cell = "X"
			case pos[0] == p:
				cell = "A"
			case pos[1] == p:
				cell = "B"
			}
			sb.WriteString(cell)
			if x < bot.Size-1 {
				sb.WriteString(" ")
			}
		}
		sb.WriteString("\n")
	}
	return sb.String()
}
