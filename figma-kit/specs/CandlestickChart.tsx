import { CandlestickChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { chart, hovered, open, prep, same, H, W } from '../specs/_charts';
// made-up prices
const days = [
  ['1 Jun', 48.2, 49.1, 47.6, 48.8, 720],
  ['2 Jun', 48.9, 50.4, 48.5, 50.1, 940],
  ['3 Jun', 50, 50.6, 48.9, 49.2, 610],
  ['4 Jun', 49.3, 49.8, 47.8, 48.1, 880],
  ['5 Jun', 48.2, 49.9, 48, 49.7, 790],
  ['8 Jun', 49.8, 51.6, 49.5, 51.3, 1120],
  ['9 Jun', 51.2, 52.3, 50.7, 51.9, 980],
  ['10 Jun', 51.8, 52, 50.1, 50.4, 830],
  ['11 Jun', 50.5, 52.6, 50.3, 52.4, 1050],
  ['12 Jun', 52.3, 53.1, 51.7, 52.8, 900],
].map(([date, open, high, low, close, k]) => ({
  date,
  open,
  high,
  low,
  close,
  volume: (k as number) * 1000,
}));
const prices = {
  x: 'date',
  open: 'open',
  high: 'high',
  low: 'low',
  close: 'close',
};
const whole = (v: unknown) => Number(v).toFixed(0);
const base = {
  label: 'Share price, first half of June',
  showLabel: true,
  data: days,
  dataKey: prices,
  valueFormatter: (v: unknown) => `$${Number(v).toFixed(2)}`,
  height: H,
};
const own = {
  ...chart,
  show: { showLabel: chart.show!.showLabel },
  slots: undefined,
};
export default kit({
  name: 'CandlestickChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/CandlestickChart',
      of: CandlestickChart,
      ...own,
      when: same(days),
      axes: {
        type: ['candle', 'ohlc'],
        volume: ['false', 'true'],
        state: ['default', 'hovered'],
      },
      toVariant: p => ({
        type: p.type ?? 'candle',
        volume: String(!!p.dataKey?.volume),
        ...hovered(p),
      }),
      render: v => (
        <CandlestickChart
          {...base}
          type={v.type as 'ohlc'}
          dataKey={
            v.volume === 'true' ? { ...prices, volume: 'volume' } : prices
          }
          {...open(v.state === 'hovered', 5)}
        />
      ),
    },
    {
      name: 'Charts/CandlestickChart/Features',
      ...own,
      description: 'Other looks, each named by the prop that makes it.',
      axes: { feature: ['upColor', 'volumeHeight', 'referenceLines'] },
      render: v => (
        <CandlestickChart
          {...base}
          {...(v.feature === 'upColor'
            ? { upColor: 'info', downColor: 'warning' }
            : v.feature === 'volumeHeight'
              ? {
                  dataKey: { ...prices, volume: 'volume' },
                  volumeHeight: '40%' as const,
                }
              : {
                  referenceLines: [
                    {
                      y: 52,
                      label: 'Target',
                      color: 'link',
                      labelPosition: 'insideTopLeft' as const,
                    },
                  ],
                })}
        />
      ),
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'The volume pane sits under the prices and shares their periods.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Share price
            </Title>
            <CandlestickChart
              {...base}
              dataKey={{ ...prices, volume: 'volume' }}
              showLabel={false}
            />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'Bars for a longer run',
      note: 'OHLC bars stay readable when the periods are many. The Frame part holds the drawing.',
      render: () => (
        <div style={{ width: W }}>
          <CandlestickChart
            label="Coffee price by week"
            showLabel
            type="ohlc"
            height={240}
            dataKey={{ x: 'week', open: 'o', high: 'h', low: 'l', close: 'c' }}
            data={Array.from({ length: 20 }, (_, i) => {
              const o = 180 + Math.round(18 * Math.sin(i / 3) + i),
                c = o + [6, -4, 3, 7, -6][i % 5];
              return {
                week: `W${i + 1}`,
                o,
                c,
                h: Math.max(o, c) + 4,
                l: Math.min(o, c) - 5,
              };
            })}
            valueFormatter={whole}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Shows how a price moved in each period: where it opened, closed, peaked and bottomed out.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      [
        'candle',
        'The body runs from open to close. The thin line runs from low to high. Hollow means the price went up, filled means it went down.',
      ],
      [
        'ohlc bar',
        'A line from low to high. The left tick is the open and the right tick is the close.',
      ],
      ['volume', 'An optional pane of bars under the prices.'],
      ['ticks', 'The prices and periods on the axes, each an AxisTick part.'],
      [
        'tooltip',
        'Shown in the hovered variant, with every price of the period.',
      ],
    ],
    usage: [
      'Use candles for up to a few weeks of periods. Use OHLC bars when there are many.',
      'Show volume when how much was traded matters to the story.',
      'For the closing price alone, use a LineChart.',
    ],
    dos: [
      'Say which currency the prices are in.',
      'Keep the hollow and filled candles. They carry the direction without color.',
    ],
    donts: [
      "Don't use it for readers who don't know the form. A line says more to most people.",
      "Don't change which color means up within one product.",
    ],
    states: [
      'hovered shows the tooltip and a band behind the period. The arrow keys show the same.',
    ],
    a11y: [
      'The chart is a figure named by its label, and `description` is read with the name.',
      'Every chart carries a data table for screen readers, with the open, high, low and close of each period.',
      'The drawing is one tab stop. The left and right arrow keys step through the periods.',
      'Direction is not told by color alone. A candle that went up is hollow, and one that went down is filled.',
    ],
    props: [
      'data',
      'dataKey',
      'type',
      'upColor',
      'downColor',
      'volumeHeight',
      'referenceLines',
      'unit',
      'volumeUnit',
    ],
  },
});
