const TURNS = [14, 19, 24, 29, 34];
/** The hours that fill it. */
const FULL = 24;

/** A spool as fat as a team's hours. */
export function Spool({ hours, size = 46 }: { hours: number; size?: number }) {
  const half = 7 + Math.min(1, hours / FULL) * 14;
  return (
    <svg
      className="spool"
      width={size}
      height={size * 1.05}
      viewBox="0 0 44 46"
      aria-hidden="true"
    >
      <rect x="9" y="2" width="26" height="6" rx="2" fill="#b98a4e" />
      <rect x="9" y="38" width="26" height="6" rx="2" fill="#a3763e" />
      <rect x="17" y="8" width="10" height="30" fill="#d9b27a" />
      <rect
        x={22 - half}
        y="9"
        width={half * 2}
        height="28"
        rx="3.5"
        fill="var(--darnwick-thread)"
      />
      {TURNS.map(y => (
        <path
          key={y}
          d={`M${23 - half} ${y}q${half - 1} 3.5 ${half * 2 - 2} -2`}
          stroke="var(--darnwick-on-thread)"
          strokeWidth="1.2"
          fill="none"
          opacity=".45"
        />
      ))}
    </svg>
  );
}
