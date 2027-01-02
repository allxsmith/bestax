/** Runs of 100 as twenty marks, five runs to each. The figure is beside it. */
export function Marks({ count }: { count: number }) {
  const filled = Math.round(count / 5);
  return (
    <span className="marks" aria-hidden="true">
      {Array.from({ length: 20 }, (_, index) => (
        <span key={index} className={index < filled ? 'is-made' : undefined} />
      ))}
    </span>
  );
}

/** "80 of 100", the first figure large. */
export const Of = ({ count }: { count: number }) => (
  <span className="of">
    <strong>{count}</strong> of 100
  </span>
);
