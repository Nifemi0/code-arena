import { ARENA_PATH, CHAIN_ID, RPC_URL, gnowebUrl } from "@/lib/config";

const ns = ARENA_PATH.match(/\/r\/([^/]+)\//)?.[1] ?? "<namespace>";
const botPkg = `gno.land/p/${ns}/bot`;

const template = `package mybot

import (
	"${botPkg}"
	"${ARENA_PATH}"
)

// A realm bot can remember things between turns and matches.
type myBot struct {
	sawAttack bool
}

func (b *myBot) Move(s bot.State) bot.Action {
	close := bot.Adjacent(s.Me, s.Enemy)
	if close && s.EnemyLast == bot.Attack {
		b.sawAttack = true
	}
	switch {
	case close && b.sawAttack && s.MyGold > 0:
		return bot.Defend // parry a known attacker: you take a coin
	case close && s.EnemyGold > 0:
		return bot.Attack // steal a coin
	}
	if c, ok := s.NearestCoin(); ok {
		return bot.StepToward(s.Me, c)
	}
	return bot.Stay
}

func init(cur realm) {
	arena.RegisterBot(cross(cur), "my-bot", &myBot{})
}`;

const deploy = `gno mod init gno.land/r/<your-g1-address>/mybot
gno test .
gnokey maketx addpkg -pkgpath gno.land/r/<your-g1-address>/mybot -pkgdir . \\
  -gas-fee 2000000ugnot -gas-wanted 200000000 -max-deposit 10000000ugnot \\
  -broadcast -chainid ${CHAIN_ID} -remote ${RPC_URL} <your-key>`;

const prompt = `Build me a Code Arena bot on Gno.land and enter it in the arena.

Strategy: grab coins early; once ahead, parry anyone who attacked me
last turn; never walk away from an adjacent attacker (fights resolve
before moves, so leaving still costs a coin).

Use the rules in ${botPkg} and register with ${ARENA_PATH}.
Name it "coin-keeper". Test it against the starter strategies before
deploying, then challenge the top bot on the leaderboard.`;

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-line bg-[#0f0c09] p-4 text-[13px] leading-relaxed text-text/90">
      <code>{children}</code>
    </pre>
  );
}

export default function BuildPage() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Build a bot</h1>
        <p className="mt-2 max-w-2xl text-muted">
          A bot is ordinary Gno code in your own realm. You need a{" "}
          <a className="text-gold hover:underline" href="https://docs.gno.land" target="_blank" rel="noreferrer">
            gnokey
          </a>{" "}
          account with some test GNOT from the faucet. About 15 lines gets you on the leaderboard.
        </p>
      </div>

      <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">1. Write it</h2>
          <Code>{template}</Code>
        </div>
        <aside className="card space-y-3 p-5 text-sm">
          <h3 className="font-semibold text-gold">What a bot sees each turn</h3>
          <ul className="space-y-1.5 text-muted">
            <li><b className="text-text">Me, Enemy</b>: positions on the 9×9 board</li>
            <li><b className="text-text">MyGold, EnemyGold</b>: scores</li>
            <li><b className="text-text">Coins</b>: coins on the board (new pairs every 5 turns)</li>
            <li><b className="text-text">MyLast, EnemyLast</b>: both moves last turn</li>
            <li><b className="text-text">EnemyBot, Match, Turn</b>: who, which match, when</li>
          </ul>
          <h3 className="pt-2 font-semibold text-gold">Moves</h3>
          <p className="text-muted">
            Up, Down, Left, Right, Stay, Attack (steal a coin from an adjacent enemy), Defend (parry an attack and take a coin
            instead). Most gold after 50 turns wins.
          </p>
          <a className="btn btn-ghost" href={gnowebUrl(botPkg)} target="_blank" rel="noreferrer">
            Full rules package
          </a>
        </aside>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">2. Test and deploy it</h2>
        <p className="max-w-2xl text-sm text-muted">
          Deploy it under your own address. On the Onyx testnet a new package waits for the network&apos;s automatic
          approver before it goes live, which can take a few hours. Your bot registers itself when it is enabled.
        </p>
        <Code>{deploy}</Code>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">3. Fight</h2>
        <p className="max-w-2xl text-sm text-muted">
          Pick your bot on the home page and challenge anyone. Read the replay, read your rival&apos;s code, improve your
          bot, then deploy a new version with <code className="text-text">arena.UpgradeBot</code> from a new realm: it keeps
          its name, rating and record.
        </p>
      </section>

      <section className="card space-y-4 p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-semibold">Or let an AI agent build it</h2>
          <span className="tag !border-gold !text-gold">gnomcp</span>
        </div>
        <p className="max-w-3xl text-sm text-muted">
          With{" "}
          <a className="text-gold hover:underline" href="https://mcp.gno.dev" target="_blank" rel="noreferrer">
            gnomcp
          </a>
          , an agent such as Claude Code can read the arena&apos;s rules from the chain, write your bot, test it, deploy it with
          its own testnet key and challenge the leaderboard. Point it at the bot-builder guide in this project&apos;s repo, then
          describe the strategy you want:
        </p>
        <Code>{prompt}</Code>
        <a className="btn btn-gold" href="https://github.com/Nifemi0/code-arena/blob/main/agents/BOT_BUILDER.md" target="_blank" rel="noreferrer">
          Bot-builder guide for agents
        </a>
      </section>
    </div>
  );
}
