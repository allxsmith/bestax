import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ReferenceArea } from 'recharts';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { CandlestickChart } from './CandlestickChart';

// Every price here is made up, by a seeded walk, to show the chart.

/** A day of trading in a made-up stock. */
interface Day {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const cents = (value: number) => Math.round(value * 100) / 100;

/**
 * `count` weekdays of prices from a seeded random walk, from Monday 1 June
 * 2026, so each story draws the same ones every time.
 */
function tradingDays(count: number, seed = 42): Day[] {
  let state = seed;
  // The Park and Miller generator: the next of a fixed sequence, from 0 to 1.
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const days: Day[] = [];
  const date = new Date(Date.UTC(2026, 5, 1));
  let close = 48;
  while (days.length < count) {
    const weekday = date.getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      const open = cents(close * (1 + (random() - 0.5) * 0.01));
      close = cents(open * (1 + (random() - 0.48) * 0.05));
      days.push({
        date: date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }),
        open,
        high: cents(Math.max(open, close) * (1 + random() * 0.015)),
        low: cents(Math.min(open, close) * (1 - random() * 0.015)),
        close,
        volume: Math.round(400_000 + random() * 900_000),
      });
    }
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return days;
}

const twoWeeks = tradingDays(10);
const threeMonths = tradingDays(63);

const prices = {
  x: 'date',
  open: 'open',
  high: 'high',
  low: 'low',
  close: 'close',
};

const withVolume = { ...prices, volume: 'volume' };

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const meta: Meta<typeof CandlestickChart> = {
  title: 'Charts/CandlestickChart',
  component: CandlestickChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Each period’s open, high, low and close, drawn as a candle or an OHLC bar, with an optional pane of volume bars under them. A period that went up is hollow and one that went down is filled, in Bulma’s success and danger colors. A figure named by its label, with a tooltip in a Bulma box and a data table screen readers read. The prices are made up.',
      },
    },
  },
  args: {
    label: 'Daily prices',
    data: twoWeeks,
    dataKey: prices,
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'What the chart shows; names it and captions its table',
    },
    description: {
      control: 'text',
      description: 'A sentence on what the chart says, read with its name',
    },
    showLabel: {
      control: 'boolean',
      description: 'Shows the label above the chart',
    },
    showTable: {
      control: 'boolean',
      description: 'Shows the data table below the chart',
    },
    data: {
      control: false,
      description: 'The rows to draw: one per period',
    },
    dataKey: {
      control: false,
      description:
        'The keys of each row that hold its period, its prices and its volume',
    },
    type: {
      control: 'inline-radio',
      options: ['candle', 'ohlc'],
      description: 'Draws each period as a candle or an OHLC bar',
    },
    upColor: {
      control: 'text',
      description: 'The color of a period that closes at or above its open',
    },
    downColor: {
      control: 'text',
      description: 'The color of a period that closes below its open',
    },
    volumeHeight: {
      control: 'text',
      description: 'How much of the plot the volume pane takes, in percent',
    },
    grid: {
      control: 'inline-radio',
      options: ['horizontal', 'vertical', 'both', 'none'],
      description: 'Which grid lines to draw',
    },
    hasXAxis: { control: 'boolean', description: 'Draws the x axis' },
    hasYAxis: { control: 'boolean', description: 'Draws the y axis' },
    xAxisLabel: { control: 'text', description: 'A title for the x axis' },
    yAxisLabel: { control: 'text', description: 'A title for the y axis' },
    referenceLines: {
      control: false,
      description: 'Lines across the chart at given prices or periods',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the prices under the pointer or keyboard focus',
    },
    valueFormatter: {
      control: false,
      description: 'Writes each price on the axis, tooltip and table',
    },
    unit: { control: 'text', description: 'Written after every price' },
    volumeValueFormatter: {
      control: false,
      description: 'Writes each volume in the tooltip and table',
    },
    volumeUnit: { control: 'text', description: 'Written after every volume' },
    labels: {
      control: false,
      description: 'The table’s and tooltip’s headings, to translate them',
    },
    width: {
      control: 'text',
      description: 'Width in pixels, or a percentage of the container',
    },
    height: {
      control: 'number',
      description: 'Height in pixels, or a percentage of the container',
    },
    gridProps: {
      control: false,
      description: 'Props passed to Recharts’ CartesianGrid',
    },
    barProps: {
      control: false,
      description: 'Props passed to the Recharts Bar that draws the prices',
    },
    volumeBarProps: {
      control: false,
      description: 'Props passed to the Recharts Bar that draws the volume',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ BarChart',
    },
    xAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ XAxis',
    },
    yAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ YAxis for the prices',
    },
    tooltipProps: {
      control: false,
      description: 'Props passed to Recharts’ Tooltip',
    },
    children: {
      control: false,
      description: 'More Recharts elements to draw inside the chart',
    },
    className: {
      control: 'text',
      description: 'Additional CSS classes to apply',
    },
  },
};

export default meta;
type Story = StoryObj<typeof CandlestickChart>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Daily prices' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Daily prices' });
    await expect(within(table).getAllByRole('row')).toHaveLength(11);
    // The arrow keys step the tooltip through the days.
    const surface = canvas.getByRole('application', { name: 'Daily prices' });
    surface.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() =>
      expect(canvasElement.querySelector('.chart-tooltip')).toHaveTextContent(
        `${twoWeeks[1].date}Open`
      )
    );
  },
};

export const Ohlc: Story = { args: { type: 'ohlc' } };

export const WithVolume: Story = {
  args: {
    dataKey: withVolume,
    volumeValueFormatter: value => compact.format(value),
  },
};

export const ThreeMonthsWithVolume: Story = {
  args: {
    label: 'Three months of daily prices',
    data: threeMonths,
    dataKey: withVolume,
    valueFormatter: value => dollars.format(value),
    volumeValueFormatter: value => compact.format(value),
    xAxisProps: { minTickGap: 24 },
    height: 360,
  },
};

export const OhlcWithVolume: Story = {
  args: {
    ...ThreeMonthsWithVolume.args,
    type: 'ohlc',
  },
};

export const TallVolumePane: Story = {
  args: { dataKey: withVolume, volumeHeight: '40%' },
};

export const BulmaColors: Story = {
  args: { upColor: 'info', downColor: 'warning-dark', dataKey: withVolume },
};

export const CssColors: Story = {
  args: { upColor: '#2a9d8f', downColor: 'hsl(12, 76%, 51%)' },
};

export const AxisLabels: Story = {
  args: { xAxisLabel: 'Day', yAxisLabel: 'Price' },
};

export const GridBoth: Story = { args: { grid: 'both' } };

export const NoGrid: Story = { args: { grid: 'none' } };

export const WithoutAxes: Story = {
  args: { hasXAxis: false, hasYAxis: false, grid: 'none' },
};

export const PriceAxisOnTheRight: Story = {
  args: { yAxisProps: { orientation: 'right' }, dataKey: withVolume },
};

export const ReferenceLines: Story = {
  args: {
    referenceLines: [
      { y: 50, label: 'Target', color: 'info' },
      { x: twoWeeks[5].date, label: 'Earnings' },
    ],
  },
};

export const WithoutTooltip: Story = { args: { hasTooltip: false } };

export const CurrencyFormat: Story = {
  args: {
    dataKey: withVolume,
    valueFormatter: value => dollars.format(value),
    volumeUnit: ' shares',
    showTable: true,
  },
};

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <CandlestickChart {...args} unit=" €" showTable />
    </LocaleProvider>
  ),
  args: { dataKey: withVolume },
};

export const TranslatedHeadings: Story = {
  args: {
    label: 'Cours quotidiens',
    dataKey: withVolume,
    xAxisLabel: 'Jour',
    labels: {
      open: 'Ouverture',
      high: 'Plus haut',
      low: 'Plus bas',
      close: 'Clôture',
      volume: 'Volume',
    },
    showTable: true,
  },
};

export const VisibleTable: Story = { args: { showTable: true } };

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'The price rose through the first week and slipped back in the second.',
  },
};

export const ThinCandles: Story = {
  args: { barProps: { maxBarSize: 6 }, dataKey: withVolume },
};

export const WithChildren: Story = {
  args: {
    children: (
      <ReferenceArea
        x1={twoWeeks[2].date}
        x2={twoWeeks[4].date}
        fill="var(--bulma-warning)"
        fillOpacity={0.15}
      />
    ),
  },
};

export const FixedSize: Story = { args: { width: 480, height: 240 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <CandlestickChart {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
