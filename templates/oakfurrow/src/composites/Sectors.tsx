// Each sector's move, day by day: what the stocks page and a stock's own
// page end with.
import type { ComponentProps } from 'react';
import { Block } from '@allxsmith/bestax-bulma';
import { Heatmap } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { useLive } from '../blocks/live-data';
import { candlesAt } from '../blocks/market-data';
import { onMarketDays } from '../data/days';
import { STOCKS } from '../data/stocks';

// The figures are written over the cells in the page's own text color, so the
// deepest cell stays near enough the background for them to read, light or dark.
const soft = (color: string) =>
  `color-mix(in srgb, var(--bulma-${color}) 40%, var(--bulma-scheme-main))`;

const TWO_WEEKS = { count: 10, minutes: 1440 };

function Moves({ days }: { days: number }) {
  const { tick } = useLive();
  const cells = STOCKS.flatMap(stock =>
    onMarketDays(candlesAt(stock, tick, TWO_WEEKS))
      .slice(-days)
      .map(({ time, open, close }) => ({
        sector: stock.sector,
        time,
        move: Math.round(((close - open) / open) * 1000) / 10,
      }))
  );
  return (
    <Heatmap
      label="Each sector's move by day, in percent"
      data={cells}
      dataKey={{ x: 'time', y: 'sector', value: 'move' }}
      colorScale="diverging"
      lowColor={soft('danger')}
      highColor={soft('success')}
      domain={[-6, 0, 6]}
      showLabels
      valueLabel="Move"
      valueFormatter={value => `${value > 0 ? '+' : ''}${value.toFixed(1)}`}
      height={280}
    />
  );
}

/** Ten trading days, or on a phone the last four, where ten leave no room for the figures. */
export function Sectors(
  box: Pick<ComponentProps<typeof ChartPanel>, 'mt' | 'mb'>
) {
  return (
    <ChartPanel
      icon="table-cells"
      title="Sectors, day by day"
      note="Each trading day's move, in percent, by invented sector"
      {...box}
    >
      <Block mb="0" displayMobile="none">
        <Moves days={10} />
      </Block>
      <Block mb="0" displayTablet="none">
        <Moves days={4} />
      </Block>
    </ChartPanel>
  );
}
