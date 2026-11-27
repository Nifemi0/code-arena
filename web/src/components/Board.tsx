import type { Frame } from "@/lib/types";
import { BotAvatar } from "./BotAvatar";

// The 9x9 arena as SVG: neon grid, glowing coins, and each bot drawn as its
// own robot face with a teal (side A) or pink (side B) glow. Bots glide
// between squares; steals and parries flash.

const CELL = 44;

export function Board({ frame, size = 9, names }: { frame: Frame; size?: number; names: [string, string] }) {
  const px = size * CELL;
  const fought = frame.stole[0] || frame.stole[1] || frame.parried[0] || frame.parried[1];
  return (
    <svg
      viewBox={`-6 -6 ${px + 12} ${px + 12}`}
      className="h-auto w-full select-none"
      role="img"
      aria-label={`Board after turn ${frame.turn}: ${names[0]} has ${frame.gold[0]} gold, ${names[1]} has ${frame.gold[1]} gold`}
    >
      <defs>
        <radialGradient id="coin" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fff6c9" />
          <stop offset="55%" stopColor="#ffc53d" />
          <stop offset="100%" stopColor="#c98a07" />
        </radialGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x={-6} y={-6} width={px + 12} height={px + 12} rx={18} fill="#0a0820" stroke={fought ? "#ffc53d" : "#2e2870"} strokeWidth={fought ? 3 : 2} />
      {Array.from({ length: size * size }, (_, i) => {
        const x = i % size;
        const y = Math.floor(i / size);
        return (
          <rect
            key={i}
            x={x * CELL + 3}
            y={y * CELL + 3}
            width={CELL - 6}
            height={CELL - 6}
            rx={8}
            fill={(x + y) % 2 === 0 ? "#151236" : "#110e2c"}
            stroke="#231e57"
            strokeWidth={1}
          />
        );
      })}
      {frame.coins.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x * CELL + CELL / 2} ${y * CELL + CELL / 2})`} filter="url(#glow)">
          <circle r={10} fill="url(#coin)" />
          <text textAnchor="middle" dy="0.36em" fontSize={11} fontWeight={900} fill="#7a4a00">
            $
          </text>
        </g>
      ))}
      {[0, 1].map((side) => {
        const [x, y] = frame.pos[side];
        const color = side === 0 ? "#2ee6d6" : "#ff4fa3";
        const robbed = frame.stole[1 - side];
        const parry = frame.parried[side];
        const attacked = frame.stole[side];
        return (
          <g
            key={side}
            style={{
              transform: `translate(${x * CELL + CELL / 2}px, ${y * CELL + CELL / 2}px)`,
              transition: "transform 0.22s ease",
            }}
          >
            <circle r={21} fill={color} opacity={0.18} />
            <circle r={20} fill="none" stroke={color} strokeWidth={2.5} filter="url(#glow)" />
            {parry && <circle r={25} fill="none" stroke="#ffc53d" strokeWidth={3} strokeDasharray="5 4" />}
            {attacked && <circle r={25} fill="none" stroke="#fff" strokeWidth={2} opacity={0.8} />}
            <g opacity={robbed ? 0.5 : 1}>
              <svg x={-17} y={-17} width={34} height={34} viewBox="0 0 64 64" overflow="visible">
                <BotAvatar name={names[side]} size={64} />
              </svg>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
