import type { Power } from '../data/figures';
import { percent } from '../data/write';

/** The colors the three sources and the spare power keep on every page. */
export const COLORS = {
  sun: 'var(--daylarder-sun)',
  battery: 'var(--daylarder-battery)',
  grid: 'var(--daylarder-grid)',
  stored: 'var(--daylarder-stored)',
  sold: 'var(--daylarder-sold)',
} as const;

export type Source = keyof typeof COLORS;

export const NAMES: Record<Source, string> = {
  sun: 'Straight from the roof',
  battery: 'From the battery',
  grid: 'Bought from the grid',
  stored: 'Into the battery',
  sold: 'Sold to the grid',
};

/** The square of a color beside its name. */
export const Swatch = ({ source }: { source: Source }) => (
  <span
    className="swatch"
    style={{ background: COLORS[source] }}
    aria-hidden="true"
  />
);

const MIX = ['sun', 'battery', 'grid'] as const;

/**
 * Where a row's power came from, as one bar in three colors and in words for
 * a screen reader. `most` is the longest bar's, so the rows compare.
 */
export function SourceMix({ power, most }: { power: Power; most?: number }) {
  if (power.use === 0)
    return (
      <>
        <span aria-hidden="true">–</span>
        <span className="is-sr-only">No power</span>
      </>
    );
  return (
    <>
      <span
        className="source-mix"
        style={{
          width: `${Math.max(1.5, (power.use / (most ?? power.use)) * 100)}%`,
        }}
        aria-hidden="true"
      >
        {MIX.filter(source => power[source] > 0).map(source => (
          <span
            key={source}
            style={{ flexGrow: power[source], background: COLORS[source] }}
          />
        ))}
      </span>
      <span className="is-sr-only">
        {`${percent(power.sun, power.use)} roof, ${percent(power.battery, power.use)} battery, ${percent(power.grid, power.use)} grid`}
      </span>
    </>
  );
}
