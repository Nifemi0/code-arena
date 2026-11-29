// Package brawl keeps the scores of the Code Arena brawler.
//
// You play in the browser against a ghost: an earlier player's run, replayed
// from its recorded inputs. When the match ends, the browser sends your
// inputs and the score it saw.
//
//   - An ordinary score stores nothing. It goes out as a "Run" event, which
//     is part of the chain's history and free to keep.
//   - A score good enough for the top 10 is replayed by the chain in full
//     before it is accepted, and the call fails if the replay disagrees. So
//     the leaderboard only ever holds scores the chain has checked itself.
//
// Built to be cheap: the house ghosts live in the code, and the only stored
// state is the top 10 itself. Each top run keeps its inputs so others can
// fight it; when it drops off the board it is deleted, so once the board is
// full a new top run takes no extra storage.
package brawl

import (
	"chain"
	"chain/runtime"
	"strconv"
	"strings"

	rules "gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl"
	"gno.land/p/nt/ufmt/v0"
)

// TopSize is how many players the leaderboard holds.
const TopSize = 10

// A Ghost is a run you can fight: a house ghost (ids 1-3) or a top-10 run.
type Ghost struct {
	ID        int
	Player    address
	Name      string
	Class     int
	Seed      uint32
	Vs        int // the ghost this run was played against; 0 for house ghosts
	Gold      int
	GhostGold int
	Height    int64
	Inputs    string
}

var (
	board  [TopSize]string // top runs, best first, encoded; "" is an empty place
	nextID = len(house) + 1
	runs   int // runs submitted
)

// encode writes a ghost as "id|player|name|class|seed|vs|gold|ghostGold|height|inputs".
// Inputs go last because their alphabet includes '|'; names can't.
func encode(g *Ghost) string {
	return strconv.Itoa(g.ID) + "|" + g.Player.String() + "|" + g.Name + "|" + strconv.Itoa(g.Class) + "|" +
		strconv.Itoa(int(g.Seed)) + "|" + strconv.Itoa(g.Vs) + "|" + strconv.Itoa(g.Gold) + "|" +
		strconv.Itoa(g.GhostGold) + "|" + strconv.Itoa(int(g.Height)) + "|" + g.Inputs
}

func decode(s string) *Ghost {
	f := strings.SplitN(s, "|", 10)
	n := func(i int) int {
		v, _ := strconv.Atoi(f[i])
		return v
	}
	return &Ghost{ID: n(0), Player: address(f[1]), Name: f[2], Class: n(3), Seed: uint32(n(4)), Vs: n(5),
		Gold: n(6), GhostGold: n(7), Height: int64(n(8)), Inputs: f[9]}
}

// gold reads only the gold of an encoded run.
func gold(s string) int {
	k := 0
	for i := 0; i < len(s); i++ {
		if s[i] != '|' {
			continue
		}
		k++
		if k == 6 {
			j := i + 1
			for j < len(s) && s[j] != '|' {
				j++
			}
			v, _ := strconv.Atoi(s[i+1 : j])
			return v
		}
	}
	return 0
}

func player(s string) string {
	a := strings.IndexByte(s, '|')
	b := strings.IndexByte(s[a+1:], '|')
	return s[a+1 : a+1+b]
}

func houseGhost(id int) *Ghost {
	h := house[id-1]
	return &Ghost{ID: id, Name: h.Name, Class: h.Class, Seed: h.Seed, Inputs: h.In}
}

func findGhost(id int) *Ghost {
	if id >= 1 && id <= len(house) {
		return houseGhost(id)
	}
	prefix := strconv.Itoa(id) + "|"
	for _, s := range board {
		if strings.HasPrefix(s, prefix) {
			return decode(s)
		}
	}
	return nil
}

func mustGhost(id int) *Ghost {
	g := findGhost(id)
	if g == nil {
		panic("no ghost #" + strconv.Itoa(id) + " (only the house ghosts and the top 10 can be fought)")
	}
	return g
}

func cleanName(name string) string {
	name = strings.TrimSpace(name)
	if len(name) > 20 {
		panic("name: 20 characters at most")
	}
	for _, c := range name {
		if c < ' ' || c == '|' || c == '[' || c == ']' || c == '<' || c == '>' || c == '"' || c == '\\' {
			panic("name: letters, numbers and spaces only")
		}
	}
	return name
}

// place returns where a score from this player would go on the board, or -1.
// A player holds one place; a new score must beat their old one.
func place(addr string, g int) int {
	if g <= 0 {
		return -1
	}
	for _, s := range board {
		if s != "" && player(s) == addr && g <= gold(s) {
			return -1
		}
	}
	for i, s := range board {
		if s == "" || g > gold(s) {
			return i
		}
	}
	return -1
}

func insert(s, addr string) {
	kept := []string{}
	for _, old := range board {
		if old != "" && player(old) != addr {
			kept = append(kept, old)
		}
	}
	g := gold(s)
	i := 0
	for i < len(kept) && gold(kept[i]) >= g {
		i++
	}
	kept = append(kept, "")
	copy(kept[i+1:], kept[i:])
	kept[i] = s
	var nb [TopSize]string
	for j := 0; j < TopSize && j < len(kept); j++ {
		nb[j] = kept[j]
	}
	board = nb
}

// Submit records a run against ghost #ghost. inputs are your inputs, one
// character per tick (see the brawl package); gold and ghostGold are the
// final score the browser showed. A score good enough for the top 10 is
// replayed first, and the call fails if the replay disagrees. It returns
// your new ghost's id if the run made the top 10, or 0.
func Submit(cur realm, ghost, class int, name, inputs string, gold, ghostGold int) int {
	addr := cur.Previous().Address()
	vs := mustGhost(ghost)
	if class < rules.Hunter || class > rules.Reader {
		panic("class: 0 hunter, 1 brawler, 2 coward, 3 trickster, 4 reader")
	}
	if !rules.Valid(inputs) {
		panic("inputs: one character per tick, at most " + strconv.Itoa(rules.Ticks))
	}
	if gold < 0 || ghostGold < 0 {
		panic("gold can't be negative")
	}
	name = cleanName(name)
	runs++
	id := 0
	if place(addr.String(), gold) >= 0 {
		a, b := rules.Duel(vs.Seed, class, vs.Class, inputs, vs.Inputs)
		if a != gold || b != ghostGold {
			panic(ufmt.Sprintf("the chain replayed this run and got %d-%d, not %d-%d", a, b, gold, ghostGold))
		}
		id = nextID
		nextID++
		insert(encode(&Ghost{ID: id, Player: addr, Name: name, Class: class, Seed: vs.Seed, Vs: ghost,
			Gold: gold, GhostGold: ghostGold, Height: runtime.ChainHeight(), Inputs: inputs}), addr.String())
	}
	chain.Emit("Run",
		"player", addr.String(),
		"name", name,
		"ghost", strconv.Itoa(ghost),
		"class", strconv.Itoa(class),
		"gold", strconv.Itoa(gold),
		"ghostGold", strconv.Itoa(ghostGold),
		"top", strconv.Itoa(id),
	)
	return id
}

// Reads for the browser.

// GhostInputs returns a ghost's recorded inputs.
func GhostInputs(id int) string { return mustGhost(id).Inputs }

// Ghosts lists the ghosts you can fight, as JSON: the house ghosts, then the top 10.
func Ghosts() string {
	parts := []string{}
	for id := 1; id <= len(house); id++ {
		parts = append(parts, ghostJSON(houseGhost(id)))
	}
	for _, s := range board {
		if s != "" {
			parts = append(parts, ghostJSON(decode(s)))
		}
	}
	return "[" + strings.Join(parts, ",") + "]"
}

// Top lists the leaderboard as JSON, best first.
func Top() string {
	parts := []string{}
	for _, s := range board {
		if s != "" {
			parts = append(parts, ghostJSON(decode(s)))
		}
	}
	return "[" + strings.Join(parts, ",") + "]"
}

// GhostJSON describes one ghost as JSON.
func GhostJSON(id int) string { return ghostJSON(mustGhost(id)) }

func ghostJSON(g *Ghost) string {
	return ufmt.Sprintf(`{"id":%d,"player":"%s","name":%s,"class":%d,"seed":%d,"arena":"%s","vs":%d,"gold":%d,"ghostGold":%d,"height":%d}`,
		g.ID, g.Player.String(), strconv.Quote(g.Name), g.Class, int(g.Seed), rules.ArenaName(g.Seed), g.Vs, g.Gold, g.GhostGold, int(g.Height))
}

// RunCount is the number of runs submitted.
func RunCount() int { return runs }
