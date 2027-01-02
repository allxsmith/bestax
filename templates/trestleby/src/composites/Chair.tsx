/** A chair from above, facing the table below it. */
export function ChairShape({
  look = 'in',
}: {
  look?: 'in' | 'empty' | 'away';
}) {
  return (
    <g className={`chair is-${look}`}>
      <path d="M-27 -14q27 -13 54 0v8h-54z" />
      <rect x={-24} y={-4} width={48} height={34} rx={9} />
    </g>
  );
}

/** An empty one, on its own. */
export function ChairIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="-30 -24 60 58"
      className={`chair-icon ${className}`}
      aria-hidden="true"
    >
      <ChairShape look="empty" />
    </svg>
  );
}
