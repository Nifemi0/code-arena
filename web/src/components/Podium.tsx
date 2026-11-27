import Link from "next/link";
import type { Bot } from "@/lib/types";
import { BotAvatar } from "./BotAvatar";

const PLACES = [
  { order: "order-2", height: "h-28", medal: "1", color: "#ffc53d", size: 84 },
  { order: "order-1", height: "h-20", medal: "2", color: "#cbd5f5", size: 68 },
  { order: "order-3", height: "h-14", medal: "3", color: "#f59e5b", size: 60 },
];

export function Podium({ bots }: { bots: Bot[] }) {
  const top = bots.slice(0, 3);
  if (top.length === 0) return null;
  return (
    <div className="flex items-end justify-center gap-3 sm:gap-6">
      {top.map((b, i) => {
        const p = PLACES[i];
        return (
          <Link key={b.name} href={`/bots/${b.name}`} className={`${p.order} flex w-28 flex-col items-center sm:w-36`}>
            <div className={i === 0 ? "float" : ""}>
              <BotAvatar name={b.name} size={p.size} ring={p.color} />
            </div>
            <div className="font-display mt-1 max-w-full truncate text-sm">{b.name}</div>
            <div className="num text-xs text-muted">{b.rating} Elo</div>
            <div
              className={`${p.height} mt-2 grid w-full place-items-center rounded-t-xl border border-b-0 font-display text-3xl`}
              style={{
                borderColor: `${p.color}88`,
                background: `linear-gradient(180deg, ${p.color}40, ${p.color}10)`,
                color: p.color,
              }}
            >
              {p.medal}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
