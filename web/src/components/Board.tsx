import type { Frame } from "@/lib/types";

// The 9x9 board as SVG. Bots glide between squares (CSS transitions on the
// transform), coins pop in and out, and fights flash.

const CELL = 40;

export function Board({ frame, size = 9, names }: { frame: Frame; size?: number; names: [string, string] }) {
  const px = size * CELL;
  const fought = frame.stole[0] || frame.stole[1] || frame.parried[0] || frame.parried[1];
  return (
    <svg
      viewBox={`-4 -4 ${px + 8} ${px + 8}`}
      className="w-full h-auto select-none"
      role="img"
      aria-label={`Board after turn ${frame.turn}: ${names[0]} has ${frame.gold[0]} gold, ${names[1]} has ${frame.gold[1]} gold`}
    >
      <rect x={-4} y={-4} width={px + 8} height={px + 8} rx={14} fill="#100d0a" />
      {Array.from({ length: size * size }, (_, i) => {
        const x = i % size;
        const y = Math.floor(i / size);
        return (
          <rect
            key={i}
            x={x * CELL + 2}
            y={y * CELL + 2}
            width={CELL - 4}
            height={CELL - 4}
            rx={6}
            fill={(x + y) % 2 === 0 ? "#1d1813" : "#19150f"}
          />
        );
      })}
      {frame.coins.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x * CELL + CELL / 2} ${y * CELL + CELL / 2})`}>
          <circle r={9} fill="var(--gold)" />
          <circle r={5.5} fill="none" stroke="#b9861f" strokeWidth={1.5} />
        </g>
      ))}
      {[0, 1].map((side) => {
        const [x, y] = frame.pos[side];
        const color = side === 0 ? "var(--a)" : "var(--b)";
        const hit = frame.stole[1 - side];
        const parry = frame.parried[side];
        return (
          <g
            key={side}
            style={{
              transform: `translate(${x * CELL + CELL / 2}px, ${y * CELL + CELL / 2}px)`,
              transition: "transform 0.22s ease",
            }}
          >
            {parry && <circle r={19} fill="none" stroke="var(--gold)" strokeWidth={2.5} opacity={0.9} />}
            <rect x={-14} y={-14} width={28} height={28} rx={8} fill={color} opacity={hit ? 0.55 : 1} />
            <text textAnchor="middle" dy="0.35em" fontSize={14} fontWeight={800} fill="#13100c">
              {side === 0 ? "A" : "B"}
            </text>
          </g>
        );
      })}
      {fought && (
        <rect x={-4} y={-4} width={px + 8} height={px + 8} rx={14} fill="none" stroke="var(--gold)" strokeOpacity={0.35} strokeWidth={3} />
      )}
    </svg>
  );
}
