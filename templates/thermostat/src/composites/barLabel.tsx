import type { LabelProps } from 'recharts';

/**
 * A bar's own figure, over it or past its end. The chart's labels give every
 * bar the axis's words, and a step of a waterfall wants its sign as well.
 */
export const barLabel =
  <T,>(
    rows: readonly T[],
    words: (row: T) => string,
    side: 'top' | 'end' = 'top'
  ) =>
  ({ x, y, width, height, index, value }: LabelProps) => {
    const row = rows[Number(index)];
    if (!row || value === undefined || value === null) return <g />;
    const [left, top, across, tall] = [x, y, width, height].map(Number);
    return (
      <text
        x={side === 'top' ? left + across / 2 : left + across + 8}
        y={side === 'top' ? Math.min(top, top + tall) - 8 : top + tall / 2}
        textAnchor={side === 'top' ? 'middle' : 'start'}
        dominantBaseline={side === 'top' ? undefined : 'central'}
        className="bar-label"
      >
        {words(row)}
      </text>
    );
  };
