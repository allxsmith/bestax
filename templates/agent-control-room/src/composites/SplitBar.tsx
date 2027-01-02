import type { CSSProperties } from 'react';

/** A bar in a row of figures, split into parts. The row says the figures. */
export const SplitBar = ({
  parts,
  most,
}: {
  parts: { color: string; value: number }[];
  /** What the longest bar of the list stands for. */
  most: number;
}) => {
  const all = parts.reduce((sum, { value }) => sum + value, 0);
  return (
    <span
      className="split-bar"
      aria-hidden="true"
      style={{ '--split-share': all / most } as CSSProperties}
    >
      {parts
        .filter(({ value }) => value > 0)
        .map(({ color, value }) => (
          <span key={color} style={{ flex: value, background: color }} />
        ))}
    </span>
  );
};
