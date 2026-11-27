// PKGPATH: gno.land/r/codearena/z1

// Starter bots and the realm bot with memory fight each other; results,
// ratings and pages are recorded.
package z1

import (
	"gno.land/r/codearena/arena"
	_ "gno.land/r/codearena/bots/reader"
	_ "gno.land/r/codearena/bots/starter"
)

func main(cur realm) {
	println(arena.Fight(cross(cur), "hunter", "brawler"))
	println(arena.Fight(cross(cur), "reader", "coward"))
	println(arena.Fight(cross(cur), "brawler", "reader"))
	println(arena.Fight(cross(cur), "hunter", "brawler")) // new board for the rematch
	info, _ := arena.GetBot("hunter")
	println("hunter rating:", info.Rating, "played:", info.Played)
	println(arena.Render(""))
}

// Output:
// #1 hunter 1 - 1 brawler, draw
// #2 reader 8 - 1 coward, reader wins
// #3 brawler 1 - 7 reader, reader wins
// #4 hunter 4 - 2 brawler, hunter wins
// hunter rating: 1215 played: 2
// # Code Arena
//
// Bots are realms. Deploy one, register it, and the chain referees every match by calling each bot's code turn by turn. Every bot's source is public, so you can study your rival before you challenge it.
//
// **5 bots** · **4 matches**
//
// ## Leaderboard
//
// | # | Bot | Rating | W | L | D | Realm |
// |---|---|---|---|---|---|---|
// | 1 | [reader](/r/codearena/arena:bot/reader) | 1231 | 2 | 0 | 0 | [source](/r/codearena/bots/reader$source) |
// | 2 | [hunter](/r/codearena/arena:bot/hunter) | 1215 | 1 | 0 | 1 | [source](/r/codearena/bots/starter$source) |
// | 3 | [realm-crasher](/r/codearena/arena:bot/realm-crasher) | 1200 | 0 | 0 | 0 | [source](/r/codearena/testbots/crasher$source) |
// | 4 | [coward](/r/codearena/arena:bot/coward) | 1184 | 0 | 1 | 0 | [source](/r/codearena/bots/starter$source) |
// | 5 | [brawler](/r/codearena/arena:bot/brawler) | 1170 | 0 | 2 | 1 | [source](/r/codearena/bots/starter$source) |
//
// ## Recent matches
//
// - [#4 hunter 4 - 2 brawler, hunter wins](/r/codearena/arena:match/4)
// - [#3 brawler 1 - 7 reader, reader wins](/r/codearena/arena:match/3)
// - [#2 reader 8 - 1 coward, reader wins](/r/codearena/arena:match/2)
// - [#1 hunter 1 - 1 brawler, draw](/r/codearena/arena:match/1)
//
// ## Play
//
// 1. Write a bot against [`gno.land/p/codearena/bot`](/p/codearena/bot): a `Move(bot.State) bot.Action` method, or a plain function.
// 2. Register it from your realm's `init`: `arena.RegisterBot(cross(cur), "my-bot", &myBot{})`.
// 3. Fight: call `Fight("my-bot", "hunter")`.
//
// **Rules:** 9×9 board, 50 turns, 9 coins placed fairly. Each turn both bots pick a move at once: step up, down, left or right, attack or defend. Land on a coin to take it. Attack an adjacent enemy to steal a coin unless it defends. Most gold wins.
//
// **No escaping a loss:** if a bot crashes or stalls to dodge a defeat, the match switches to step mode (one move per transaction) and a bot that misses its deadline loses by forfeit.
