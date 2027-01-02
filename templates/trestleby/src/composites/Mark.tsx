/** Trestleby's mark: a table, five chairs, and a yellow one. */
export function Mark() {
  return (
    <svg viewBox="0 0 40 40" className="mark" aria-hidden="true">
      <rect x={2} y={14} width={36} height={12} rx={4} className="mark-wood" />
      {[6, 27].map(x => (
        <rect key={x} x={x} y={4} width={8} height={7} rx={2} />
      ))}
      <rect x={16.5} y={2} width={8} height={7} rx={2} className="mark-empty" />
      {[6, 16.5, 27].map(x => (
        <rect key={x} x={x} y={29} width={8} height={7} rx={2} />
      ))}
    </svg>
  );
}
