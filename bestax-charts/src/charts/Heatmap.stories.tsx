import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { Heatmap } from './Heatmap';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = [
  '0:00',
  '3:00',
  '6:00',
  '9:00',
  '12:00',
  '15:00',
  '18:00',
  '21:00',
];

/** A few lines of seeded noise, so the made-up data is the same each time. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// Made-up on-call pages, busiest in working hours on weekdays.
const random = seeded(7);
const pages = DAYS.flatMap((day, dayIndex) =>
  HOURS.map((hour, hourIndex) => {
    const working = dayIndex < 5 && hourIndex >= 3 && hourIndex <= 6;
    return {
      day,
      hour,
      pages: Math.round(random() * 3 + (working ? 6 : 0)),
    };
  })
);

// Made-up correlations between asset classes, symmetric about the diagonal.
const ASSETS = ['Stocks', 'Bonds', 'Gold', 'Real estate', 'Cash'];
const PAIRS: Record<string, number> = {
  'Stocks Bonds': -0.3,
  'Stocks Gold': 0.1,
  'Stocks Real estate': 0.7,
  'Stocks Cash': 0,
  'Bonds Gold': 0.3,
  'Bonds Real estate': -0.1,
  'Bonds Cash': 0.2,
  'Gold Real estate': 0.05,
  'Gold Cash': -0.05,
  'Real estate Cash': -0.15,
};
const correlations = ASSETS.flatMap(row =>
  ASSETS.map(column => ({
    row,
    column,
    r:
      row === column
        ? 1
        : (PAIRS[`${row} ${column}`] ?? PAIRS[`${column} ${row}`]),
  }))
);

const meta: Meta<typeof Heatmap> = {
  title: 'Charts/Heatmap',
  component: Heatmap,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A grid of cells colored by value, a column per x category and a row per y category, on a sequential or diverging scale mixed from Bulma colors. A figure named by its label, with a legend of the scale, a tooltip in a Bulma box, arrow keys that move through the cells, and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'On-call pages by hour',
    data: pages,
    dataKey: { x: 'hour', y: 'day', value: 'pages' },
    valueLabel: 'Pages',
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
      description: 'The cells: one row each, with its x, y and value',
    },
    dataKey: {
      control: false,
      description: 'The keys of each row that hold its x, y and value',
    },
    xCategories: {
      control: false,
      description: 'The columns, in order, before any others the data has',
    },
    yCategories: {
      control: false,
      description: 'The rows, in order, before any others the data has',
    },
    colorScale: {
      control: 'inline-radio',
      options: ['sequential', 'diverging'],
      description: 'Colors that run one way, or out from a middle',
    },
    highColor: {
      control: 'text',
      description: 'The color of the scale’s high end',
    },
    lowColor: {
      control: 'text',
      description: 'The color of the scale’s low end',
    },
    domain: {
      control: false,
      description: 'The values at the scale’s ends, and its middle',
    },
    showLabels: {
      control: 'boolean',
      description: 'Writes each cell’s value inside it where it fits',
    },
    hasLegend: {
      control: 'boolean',
      description: 'Shows the legend of the color scale',
    },
    legendPosition: {
      control: 'inline-radio',
      options: ['top', 'bottom'],
      description: 'Where the legend sits',
    },
    hasXAxis: { control: 'boolean', description: 'Draws the x axis' },
    hasYAxis: { control: 'boolean', description: 'Draws the y axis' },
    xAxisLabel: {
      control: 'text',
      description: 'A title for the x axis, and its tooltip line',
    },
    yAxisLabel: {
      control: 'text',
      description: 'A title for the y axis, its tooltip line and table column',
    },
    valueLabel: {
      control: 'text',
      description: 'What the values are: titles the legend, heads the tooltip',
    },
    labels: {
      control: false,
      description: 'The text the chart writes itself, to translate',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the cell’s categories and value under the pointer',
    },
    valueFormatter: {
      control: false,
      description: 'Writes each value in the tooltip, table, legend and cells',
    },
    unit: { control: 'text', description: 'Written after every value' },
    width: {
      control: 'text',
      description: 'Width in pixels, or a percentage of the container',
    },
    height: {
      control: 'number',
      description: 'Height in pixels, or a percentage of the container',
    },
    xAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ XAxis',
    },
    yAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ YAxis',
    },
    tooltipProps: {
      control: false,
      description: 'Props passed to Recharts’ Tooltip',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ ScatterChart, which holds it',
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
type Story = StoryObj<typeof Heatmap>;

/** The cells, once the chart has measured its container and drawn them. */
const drawnCells = (canvasElement: HTMLElement) =>
  waitFor(() => {
    const cells = canvasElement.querySelectorAll('rect.chart-cell');
    expect(cells.length).toBeGreaterThan(0);
    return cells;
  });

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'On-call pages by hour' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'On-call pages by hour' });
    await expect(within(table).getAllByRole('row')).toHaveLength(8);
    const cells = await drawnCells(canvasElement);
    await expect(cells).toHaveLength(56);
    // The chart finds the cell under the pointer by where it is, so the
    // pointer moves to the cell's middle.
    const box = cells[12].getBoundingClientRect();
    await userEvent.pointer({
      target: cells[12],
      coords: {
        clientX: box.left + box.width / 2,
        clientY: box.top + box.height / 2,
      },
    });
    await waitFor(() =>
      expect(canvasElement.querySelector('.chart-tooltip')).toHaveTextContent(
        'hour12:00dayTuePages'
      )
    );
  },
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    await drawnCells(canvasElement);
    const surface = canvasElement.querySelector<SVGSVGElement>(
      'svg.recharts-surface'
    )!;
    surface.focus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    await waitFor(() =>
      expect(canvasElement.querySelector('.chart-tooltip')).toHaveTextContent(
        'hour3:00dayTue'
      )
    );
  },
};

export const Correlations: Story = {
  args: {
    label: 'Asset correlations',
    data: correlations,
    dataKey: { x: 'column', y: 'row', value: 'r' },
    colorScale: 'diverging',
    domain: [-1, 1],
    valueLabel: 'Correlation',
    valueFormatter: value => value.toFixed(2),
    showLabels: true,
    height: 340,
  },
};

export const SparseGrid: Story = {
  args: {
    label: 'Builds that failed, by team and week',
    data: [
      { team: 'Web', week: 'W1', failed: 3 },
      { team: 'Web', week: 'W2', failed: 1 },
      { team: 'Web', week: 'W4', failed: 6 },
      { team: 'API', week: 'W1', failed: 2 },
      { team: 'API', week: 'W3', failed: 4 },
      { team: 'Data', week: 'W2', failed: 0 },
      { team: 'Data', week: 'W4', failed: 5 },
    ],
    dataKey: { x: 'week', y: 'team', value: 'failed' },
    // The data names week 4 before week 3.
    xCategories: ['W1', 'W2', 'W3', 'W4'],
    valueLabel: 'Failed builds',
    showLabels: true,
    showTable: true,
    height: 220,
  },
};

// Pages by the quarter hour: a column for each, so the data table is far
// wider than the page, even on a wide screen.
const QUARTER_HOURS = Array.from(
  { length: 96 },
  (_, index) =>
    `${Math.floor(index / 4)}:${String((index % 4) * 15).padStart(2, '0')}`
);
const quarterHourly = DAYS.flatMap((day, dayIndex) =>
  QUARTER_HOURS.map((hour, hourIndex) => ({
    day,
    hour,
    pages: (dayIndex * 7 + hourIndex * 3) % 5,
  }))
);

/** Whether the page the story renders in scrolls sideways. */
const pageScrollsSideways = (canvasElement: HTMLElement) => {
  const page = canvasElement.ownerDocument.documentElement;
  return page.scrollWidth > page.clientWidth;
};

export const WideGrid: Story = {
  args: {
    label: 'On-call pages by quarter hour',
    data: quarterHourly,
    dataKey: { x: 'hour', y: 'day', value: 'pages' },
    valueLabel: 'Pages',
  },
  play: async ({ canvasElement }) => {
    await drawnCells(canvasElement);
    // The hidden data table has a column per quarter hour, far wider than the
    // page, and must not widen it.
    const table = within(canvasElement).getByRole('table', {
      name: 'On-call pages by quarter hour',
    });
    await expect(table.getBoundingClientRect().width).toBeGreaterThan(
      canvasElement.ownerDocument.documentElement.clientWidth
    );
    await expect(pageScrollsSideways(canvasElement)).toBe(false);
  },
};

export const WideGridWithTable: Story = {
  args: { ...WideGrid.args, showTable: true },
  play: async ({ canvasElement }) => {
    await drawnCells(canvasElement);
    // Shown, the wide table scrolls sideways inside its container, not the
    // page.
    const table = within(canvasElement).getByRole('table', {
      name: 'On-call pages by quarter hour',
    });
    const container = table.parentElement!;
    await expect(container).toHaveClass('table-container');
    await expect(container.scrollWidth).toBeGreaterThan(container.clientWidth);
    await expect(pageScrollsSideways(canvasElement)).toBe(false);
  },
};

export const CategoryOrder: Story = {
  args: {
    xCategories: ['21:00', '18:00', '15:00', '12:00', '9:00'],
    yCategories: ['Sun', 'Sat'],
  },
};

export const DivergingThreeStops: Story = {
  args: {
    label: 'Change in signups from target',
    data: DAYS.slice(0, 5).flatMap((day, dayIndex) =>
      ['Web', 'iOS', 'Android'].map((app, appIndex) => ({
        day,
        app,
        change: ((dayIndex * 3 + appIndex * 7) % 11) * 10 - 40,
      }))
    ),
    dataKey: { x: 'day', y: 'app', value: 'change' },
    colorScale: 'diverging',
    domain: [-40, 0, 60],
    valueLabel: 'Change',
    unit: '%',
    showLabels: true,
    height: 220,
  },
};

export const BulmaColors: Story = {
  args: { highColor: 'danger', lowColor: 'warning' },
};

export const CustomDivergingColors: Story = {
  args: {
    ...Correlations.args,
    highColor: 'success',
    lowColor: 'link',
  },
};

export const DomainSet: Story = {
  args: { domain: [0, 20] },
};

export const LegendOnTop: Story = { args: { legendPosition: 'top' } };

export const WithoutLegend: Story = { args: { hasLegend: false } };

export const WithoutTooltip: Story = { args: { hasTooltip: false } };

export const WithoutAxes: Story = {
  args: { hasXAxis: false, hasYAxis: false },
};

export const AxisTitles: Story = {
  args: { xAxisLabel: 'Hour', yAxisLabel: 'Day' },
};

export const EveryTick: Story = {
  args: {
    ...Correlations.args,
    xAxisProps: { interval: 0 },
    yAxisProps: { interval: 0 },
  },
  play: async ({ canvasElement }) => {
    await drawnCells(canvasElement);
    const names = (axis: 'xAxis' | 'yAxis') =>
      Array.from(
        canvasElement.querySelectorAll(
          `.recharts-${axis}-tick-labels .recharts-cartesian-axis-tick-value`
        )
      ).map(tick => tick.textContent);
    // Each name once, under its column and beside its row, once the axes
    // have settled: an interval of 0 draws every tick.
    await waitFor(() => {
      expect(names('xAxis')).toEqual(ASSETS);
      expect(names('yAxis')).toEqual(ASSETS);
    });
  },
};

export const XAxisOnTop: Story = {
  args: { xAxisProps: { orientation: 'top' } },
};

export const XAxisOnTopWithTitle: Story = {
  args: { xAxisLabel: 'Hour', xAxisProps: { orientation: 'top' } },
};

export const Unit: Story = {
  args: { unit: ' pages', showLabels: true, showTable: true },
};

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <Heatmap {...args} />
    </LocaleProvider>
  ),
  args: {
    ...Correlations.args,
    label: 'Korrelationen',
    valueLabel: 'Korrelation',
    valueFormatter: undefined,
    labels: { empty: 'Keine Daten' },
    showTable: true,
  },
};

export const VisibleTable: Story = { args: { showTable: true } };

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'Pages cluster in working hours on weekdays, and weekends are quiet.',
  },
};

export const ChartProps: Story = {
  args: { chartProps: { margin: { top: 20, right: 20, bottom: 0, left: 0 } } },
};

export const FixedSize: Story = { args: { width: 480, height: 240 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <Heatmap {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
