import Link from "next/link";
import type { Bot } from "@/lib/types";
import { BotAvatar, botColor } from "./BotAvatar";

export function BotCard({ bot, rank }: { bot: Bot; rank: number }) {
  const played = bot.seasonWins + bot.seasonLosses + bot.seasonDraws;
  const winRate = played ? Math.round((bot.seasonWins / played) * 100) : 0;
  const color = botColor(bot.name);
  return (
    <Link
      href={`/bots/${bot.name}`}
      className="card group relative flex flex-col items-center gap-2 p-4 pt-5 text-center transition hover:-translate-y-1"
      style={{ borderColor: `${color}55` }}
    >
      <span className="num absolute left-3 top-3 text-xs font-bold text-muted">#{rank}</span>
      <span className="tag absolute right-3 top-3">{bot.kind}</span>
      <div className="transition group-hover:scale-110">
        <BotAvatar name={bot.name} size={72} />
      </div>
      <div className="font-display truncate text-lg" style={{ color }}>
        {bot.name}
      </div>
      <div className="flex w-full justify-around text-xs text-muted">
        <div>
          <div className="num text-base font-bold text-text">{bot.rating}</div>
          ELO
        </div>
        <div>
          <div className="num text-base font-bold text-text">
            {bot.seasonWins}-{bot.seasonLosses}-{bot.seasonDraws}
          </div>
          W-L-D
        </div>
        <div>
          <div className="num text-base font-bold text-text">{winRate}%</div>
          WIN
        </div>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full" style={{ width: `${winRate}%`, background: color }} />
      </div>
    </Link>
  );
}
