import { Stat, Stats } from '@allxsmith/bestax-bulma';
import type { Tally } from '../data/figures';
import { dollars, percent, tenths, whole } from '../data/write';
import { NAMES, Swatch, type Source } from './sources';

/** The range's power in figures: what was used, its sources, and the spare. */
export function Ledger({
  tally,
  usual,
  hasSpare,
}: {
  tally: Tally;
  /** What the same half hours usually draw, where that's known. */
  usual: number | null;
  hasSpare: boolean;
}) {
  const made = tally.sun + tally.stored + tally.sold;
  const ofUse = (source: 'sun' | 'battery' | 'grid') =>
    `kWh, ${percent(tally[source], tally.use)} of use`;
  const than =
    usual === null
      ? ''
      : tally.use >= usual
        ? `, ${whole(tally.use - usual)} more than usual`
        : `, ${whole(usual - tally.use)} less than usual`;
  const rows: [Source, string][] = [
    ['sun', ofUse('sun')],
    ['battery', ofUse('battery')],
    ['grid', `${ofUse('grid')}, ${dollars(tally.paid)}`],
    ...(hasSpare
      ? ([
          ['stored', `kWh, ${percent(tally.stored, made)} of the roof’s power`],
          ['sold', `kWh, for ${dollars(tally.earned)}`],
        ] satisfies [Source, string][])
      : []),
  ];
  return (
    <Stats className="ledger" minCol={6}>
      <Stat
        size="small"
        label="Used"
        value={tenths(tally.use)}
        description={`kWh${than}`}
      />
      {rows.map(([source, note]) => (
        <Stat
          key={source}
          size="small"
          label={
            <>
              <Swatch source={source} />
              {NAMES[source]}
            </>
          }
          value={tenths(tally[source])}
          description={note}
        />
      ))}
    </Stats>
  );
}
