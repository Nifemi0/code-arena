// A robot face generated from the bot's name: the same name always gets the
// same face, and different names look different.

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const BODIES = ["#2ee6d6", "#ff4fa3", "#ffc53d", "#8b5cf6", "#5eead4", "#fb923c", "#60a5fa", "#a3e635", "#f472b6", "#38bdf8"];

export function botColor(name: string): string {
  return BODIES[hash(name) % BODIES.length];
}

export function BotAvatar({ name, size = 56, ring }: { name: string; size?: number; ring?: string }) {
  const h = hash(name);
  const body = BODIES[h % BODIES.length];
  const eye = (h >> 4) % 4; // eye style
  const antenna = (h >> 7) % 3;
  const mouth = (h >> 10) % 4;
  const visor = ((h >> 13) % 2) === 0;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={`${name} avatar`} className="shrink-0">
      <defs>
        <radialGradient id={`g-${h}`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="60%" stopColor={body} stopOpacity="1" />
          <stop offset="100%" stopColor={body} stopOpacity="0.75" />
        </radialGradient>
      </defs>
      {ring && <circle cx="32" cy="32" r="31" fill="none" stroke={ring} strokeWidth="2" />}
      {/* antenna */}
      {antenna === 0 && (
        <>
          <line x1="32" y1="14" x2="32" y2="6" stroke={body} strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="5" r="3.5" fill="#fff" />
        </>
      )}
      {antenna === 1 && (
        <>
          <line x1="22" y1="15" x2="17" y2="7" stroke={body} strokeWidth="3" strokeLinecap="round" />
          <line x1="42" y1="15" x2="47" y2="7" stroke={body} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {antenna === 2 && <rect x="27" y="7" width="10" height="7" rx="2" fill={body} />}
      {/* head */}
      <rect x="10" y="14" width="44" height="40" rx="13" fill={`url(#g-${h})`} />
      <rect x="6" y="28" width="5" height="12" rx="2" fill={body} opacity="0.8" />
      <rect x="53" y="28" width="5" height="12" rx="2" fill={body} opacity="0.8" />
      {/* face plate */}
      {visor ? (
        <rect x="16" y="22" width="32" height="15" rx="7.5" fill="#0b0a1a" />
      ) : (
        <rect x="16" y="21" width="32" height="24" rx="9" fill="#0b0a1a" />
      )}
      {/* eyes */}
      {eye === 0 && (
        <>
          <circle cx="25" cy="29.5" r="3.5" fill="#fff" />
          <circle cx="39" cy="29.5" r="3.5" fill="#fff" />
        </>
      )}
      {eye === 1 && (
        <>
          <rect x="20" y="27" width="9" height="5" rx="2.5" fill={body} />
          <rect x="35" y="27" width="9" height="5" rx="2.5" fill={body} />
        </>
      )}
      {eye === 2 && (
        <>
          <path d="M20 31 l5 -4 l5 4" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M34 31 l5 -4 l5 4" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </>
      )}
      {eye === 3 && <rect x="20" y="27.5" width="24" height="4.5" rx="2.2" fill="#ff4f6d" />}
      {/* mouth */}
      {!visor && mouth === 0 && <rect x="26" y="38" width="12" height="3" rx="1.5" fill={body} />}
      {!visor && mouth === 1 && <path d="M25 37 q7 6 14 0" stroke={body} strokeWidth="2.6" fill="none" strokeLinecap="round" />}
      {!visor && mouth === 2 && (
        <g fill={body}>
          <rect x="24" y="38" width="3" height="3" />
          <rect x="29" y="38" width="3" height="3" />
          <rect x="34" y="38" width="3" height="3" />
        </g>
      )}
      {!visor && mouth === 3 && <circle cx="32" cy="39.5" r="2.4" fill={body} />}
      {visor && <rect x="24" y="43" width="16" height="3" rx="1.5" fill="#0b0a1a" opacity="0.6" />}
    </svg>
  );
}
