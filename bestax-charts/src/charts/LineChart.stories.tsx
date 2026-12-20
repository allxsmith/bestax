import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ReferenceArea } from 'recharts';
import {
  Button,
  Buttons,
  ConfigProvider,
  LocaleProvider,
} from '@allxsmith/bestax-bulma';
import { LineChart } from './LineChart';

const visitors = [
  { month: 'Jan', desktop: 1860, mobile: 800, tablet: 420 },
  { month: 'Feb', desktop: 3050, mobile: 2000, tablet: 610 },
  { month: 'Mar', desktop: 2370, mobile: 1200, tablet: 580 },
  { month: 'Apr', desktop: 730, mobile: 1900, tablet: 690 },
  { month: 'May', desktop: 2090, mobile: 1300, tablet: 820 },
  { month: 'Jun', desktop: 2140, mobile: 1400, tablet: 900 },
];

const series = [
  { name: 'desktop', label: 'Desktop', color: 'primary' },
  { name: 'mobile', label: 'Mobile', color: 'info' },
  { name: 'tablet', label: 'Tablet', color: 'warning' },
];

const revenue = [
  { month: 'Jul', actual: 4200, forecast: null },
  { month: 'Aug', actual: 4600, forecast: null },
  { month: 'Sep', actual: 5100, forecast: 5100 },
  { month: 'Oct', actual: null, forecast: 5500 },
  { month: 'Nov', actual: null, forecast: 5800 },
  { month: 'Dec', actual: null, forecast: 6400 },
];

// A forecast fanning out from the last actual month, with a likely (50%) and
// a wide (90%) range around it.
const forecastRanges = [
  { month: 'Jul', actual: 4200, forecast: null },
  { month: 'Aug', actual: 4600, forecast: null },
  {
    month: 'Sep',
    actual: 5100,
    forecast: 5100,
    low50: 5100,
    high50: 5100,
    low90: 5100,
    high90: 5100,
  },
  {
    month: 'Oct',
    actual: null,
    forecast: 5500,
    low50: 5250,
    high50: 5750,
    low90: 4900,
    high90: 6100,
  },
  {
    month: 'Nov',
    actual: null,
    forecast: 5800,
    low50: 5400,
    high50: 6250,
    low90: 4800,
    high90: 6800,
  },
  {
    month: 'Dec',
    actual: null,
    forecast: 6400,
    low50: 5800,
    high50: 7000,
    low90: 5300,
    high90: 7600,
  },
];

const readings = [
  { hour: '08:00', temperature: 14 },
  { hour: '09:00', temperature: 16 },
  { hour: '10:00', temperature: null },
  { hour: '11:00', temperature: 21 },
  { hour: '12:00', temperature: 23 },
  { hour: '13:00', temperature: 22 },
];

const COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

const meta: Meta<typeof LineChart> = {
  title: 'Charts/LineChart',
  component: LineChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Values drawn as lines across the categories, one line per series, to show how they change. A figure named by its label, with a legend of toggle buttons, a tooltip in a Bulma box and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Monthly visitors',
    data: visitors,
    dataKey: 'month',
    series,
    hasLegend: true,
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
      description: 'The rows to draw: one per category, a key per series',
    },
    dataKey: {
      control: 'text',
      description: 'The key of data that holds each row’s category',
    },
    series: {
      control: false,
      description:
        'The series to draw, each with a name, label, color, and an optional curveType and strokeDasharray',
    },
    curveType: {
      control: 'select',
      options: [
        'linear',
        'monotone',
        'natural',
        'step',
        'stepBefore',
        'stepAfter',
        'bump',
      ],
      description: 'How the lines run between their points',
    },
    hasDots: {
      control: 'boolean',
      description: 'Draws a dot on each point',
    },
    connectNulls: {
      control: 'boolean',
      description: 'Draws a line across a gap in the data',
    },
    strokeWidth: {
      control: 'number',
      description: 'How thick each line is, in pixels',
    },
    orientation: {
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
      description: 'Which way the chart runs',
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
    hasRightYAxis: {
      control: 'boolean',
      description: 'Draws a right axis for series with yAxisId right',
    },
    rightYAxisLabel: {
      control: 'text',
      description: 'A title for the right axis',
    },
    rightValueFormatter: {
      control: false,
      description: 'Writes the right axis’ values, and its series’',
    },
    rightUnit: {
      control: 'text',
      description: 'Written after every value of the right axis',
    },
    referenceLines: {
      control: false,
      description: 'Lines across the chart at given values',
    },
    showLabels: {
      control: 'boolean',
      description: 'Writes each value above its point',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the values under the pointer or keyboard focus',
    },
    hasLegend: {
      control: 'boolean',
      description: 'Shows a legend whose entries hide and show series',
    },
    legendPosition: {
      control: 'inline-radio',
      options: ['top', 'bottom'],
      description: 'Where the legend sits',
    },
    hiddenSeries: {
      control: false,
      description: 'The hidden series’ names, when you hold that state',
    },
    defaultHiddenSeries: {
      control: false,
      description: 'The series hidden to begin with',
    },
    onHiddenSeriesChange: {
      control: false,
      description: 'Called with the hidden series’ names when they change',
    },
    valueFormatter: {
      control: false,
      description: 'Writes each value on the axes, tooltip, labels and table',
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
    bands: {
      control: false,
      description:
        'Shaded ranges around series, each with its series, lower and upper keys and a label',
    },
    lineProps: {
      control: false,
      description: 'Props passed to every Recharts Line',
    },
    bandProps: {
      control: false,
      description: 'Props passed to the Recharts Area each band is drawn with',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ LineChart',
    },
    xAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ XAxis',
    },
    yAxisProps: {
      control: false,
      description: 'Props passed to Recharts’ YAxis',
    },
    rightYAxisProps: {
      control: false,
      description: 'Props passed to the right YAxis',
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
type Story = StoryObj<typeof LineChart>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Monthly visitors' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Monthly visitors' });
    await expect(within(table).getAllByRole('row')).toHaveLength(7);
    const desktop = canvas.getByRole('button', { name: 'Desktop' });
    await userEvent.click(desktop);
    await expect(desktop).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(desktop);
    await expect(desktop).toHaveAttribute('aria-pressed', 'true');
  },
};

export const SingleSeries: Story = {
  args: {
    series: [{ name: 'desktop', label: 'Desktop', color: 'primary' }],
    hasLegend: false,
  },
};

export const Linear: Story = { args: { curveType: 'linear' } };

export const Natural: Story = { args: { curveType: 'natural' } };

export const Step: Story = { args: { curveType: 'step' } };

export const StepBefore: Story = { args: { curveType: 'stepBefore' } };

export const StepAfter: Story = { args: { curveType: 'stepAfter' } };

export const Bump: Story = { args: { curveType: 'bump' } };

export const CurvePerSeries: Story = {
  args: {
    series: [
      { name: 'desktop', label: 'Desktop', color: 'primary' },
      { name: 'mobile', label: 'Mobile', color: 'info', curveType: 'linear' },
      { name: 'tablet', label: 'Tablet', color: 'warning', curveType: 'step' },
    ],
  },
};

export const DashedForecast: Story = {
  args: {
    label: 'Revenue and forecast',
    data: revenue,
    series: [
      { name: 'actual', label: 'Actual', color: 'primary' },
      {
        name: 'forecast',
        label: 'Forecast',
        color: 'primary',
        strokeDasharray: '6 4',
      },
    ],
    connectNulls: false,
  },
};

export const RangeBands: Story = {
  args: {
    label: 'Revenue and forecast',
    data: forecastRanges,
    series: [
      { name: 'actual', label: 'Actual', color: 'primary' },
      {
        name: 'forecast',
        label: 'Forecast',
        color: 'link',
        strokeDasharray: '6 4',
      },
    ],
    bands: [
      {
        series: 'forecast',
        lower: 'low90',
        upper: 'high90',
        label: '90% range',
        lowerLabel: '90% low',
        upperLabel: '90% high',
      },
      {
        series: 'forecast',
        lower: 'low50',
        upper: 'high50',
        label: '50% range',
        lowerLabel: '50% low',
        upperLabel: '50% high',
      },
    ],
    connectNulls: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = canvas.getByRole('table', { name: 'Revenue and forecast' });
    await expect(
      within(table)
        .getAllByRole('columnheader')
        .map(header => header.textContent)
    ).toEqual([
      'month',
      'Actual',
      'Forecast',
      '90% low',
      '90% high',
      '50% low',
      '50% high',
    ]);
    const bands = () => canvasElement.querySelectorAll('.recharts-area');
    await expect(bands()).toHaveLength(2);
    const forecast = canvas.getByRole('button', { name: 'Forecast' });
    await userEvent.click(forecast);
    await expect(bands()).toHaveLength(0);
    await userEvent.click(forecast);
    await expect(bands()).toHaveLength(2);
  },
};

export const NarrowChartWideTooltip: Story = {
  args: {
    label: 'Revenue and forecast',
    data: forecastRanges,
    series: [
      { name: 'actual', label: 'Actual revenue', color: 'primary' },
      {
        name: 'forecast',
        label: 'Forecast revenue',
        color: 'link',
        strokeDasharray: '6 4',
      },
    ],
    bands: [
      {
        series: 'forecast',
        lower: 'low90',
        upper: 'high90',
        label: '90% of a thousand simulated outcomes',
      },
      {
        series: 'forecast',
        lower: 'low50',
        upper: 'high50',
        label: '50% of a thousand simulated outcomes',
      },
    ],
    connectNulls: false,
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      }).format(value),
    width: 300,
  },
  play: async ({ canvasElement }) => {
    // Dec has the forecast and both ranges, the widest tooltip, which is
    // wider than the room the chart has and wraps to stay inside it.
    const surface = within(canvasElement).getByRole('application', {
      name: 'Revenue and forecast',
    });
    surface.focus();
    await userEvent.keyboard(
      '{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}'
    );
    const box = await waitFor(() => {
      const found = canvasElement.querySelector<HTMLElement>('.chart-tooltip');
      expect(found).toHaveTextContent('Dec');
      return found!;
    });
    const chart = canvasElement
      .querySelector('.recharts-wrapper')!
      .getBoundingClientRect();
    await waitFor(() => {
      const tip = box.getBoundingClientRect();
      // The tooltip needs the cap: it fills the room it's given.
      expect(tip.width).toBeCloseTo(parseFloat(box.style.maxWidth), 0);
      expect(tip.left).toBeGreaterThanOrEqual(chart.left);
      expect(tip.right).toBeLessThanOrEqual(chart.right);
      // And its lines wrap inside it rather than running out of it.
      expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
    });
  },
};

export const WithoutDots: Story = { args: { hasDots: false } };

export const ThickLines: Story = {
  args: { strokeWidth: 4, hasDots: false },
};

export const ConnectedGap: Story = {
  args: {
    label: 'Temperature',
    data: readings,
    dataKey: 'hour',
    series: [{ name: 'temperature', label: 'Temperature', color: 'danger' }],
    unit: ' °C',
    hasLegend: false,
  },
};

export const BrokenAtGap: Story = {
  args: { ...ConnectedGap.args, connectNulls: false },
};

export const Vertical: Story = {
  args: { orientation: 'vertical', grid: 'vertical' },
};

export const WithLabels: Story = {
  args: {
    series: [{ name: 'desktop', label: 'Desktop', color: 'primary' }],
    showLabels: true,
  },
};

export const VerticalWithLabels: Story = {
  args: {
    series: [{ name: 'desktop', label: 'Desktop', color: 'primary' }],
    orientation: 'vertical',
    showLabels: true,
  },
};

export const GridBoth: Story = { args: { grid: 'both' } };

export const GridVertical: Story = { args: { grid: 'vertical' } };

export const NoGrid: Story = { args: { grid: 'none' } };

export const AxisLabels: Story = {
  args: { xAxisLabel: 'Month', yAxisLabel: 'Visitors' },
};

export const WithoutAxes: Story = {
  args: { hasXAxis: false, hasYAxis: false, grid: 'none' },
};

export const RightYAxis: Story = {
  args: {
    label: 'Visitors and conversion',
    data: visitors.map((row, index) => ({
      ...row,
      conversion: [2.1, 2.6, 2.4, 1.8, 3.1, 3.4][index],
    })),
    series: [
      { name: 'desktop', label: 'Visitors', color: 'primary' },
      {
        name: 'conversion',
        label: 'Conversion',
        color: 'success',
        yAxisId: 'right',
      },
    ],
    hasRightYAxis: true,
    yAxisLabel: 'Visitors',
    rightYAxisLabel: 'Conversion (%)',
  },
};

export const RightYAxisFormat: Story = {
  args: {
    ...RightYAxis.args,
    rightYAxisLabel: 'Conversion',
    rightValueFormatter: value => value.toFixed(1),
    rightUnit: '%',
    showTable: true,
  },
  play: async ({ canvasElement }) => {
    const table = within(canvasElement).getByRole('table', {
      name: 'Visitors and conversion',
    });
    await expect(within(table).getAllByRole('row')[1]).toHaveTextContent(
      'Jan1,8602.1%'
    );
  },
};

export const ReferenceLines: Story = {
  args: {
    referenceLines: [
      { y: 2500, label: 'Goal', color: 'success' },
      { x: 'Apr', label: 'Redesign' },
    ],
  },
};

export const ReferenceLineAboveData: Story = {
  args: {
    referenceLines: [
      // Above every value, so the axis would stop short of it and the line
      // would be dropped. extendDomain grows the axis to reach it.
      {
        y: 4000,
        label: 'Stretch goal',
        color: 'success',
        ifOverflow: 'extendDomain',
      },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText('Stretch goal')
    ).toBeInTheDocument();
  },
};

export const ReferenceLineLabelPositions: Story = {
  args: {
    referenceLines: [
      {
        y: 2500,
        label: 'Goal',
        color: 'success',
        labelPosition: 'insideBottomLeft',
      },
      { y: 1000, label: 'Floor', color: 'danger', labelPosition: 'insideTop' },
      { x: 'Apr', label: 'Redesign', labelPosition: 'insideBottomRight' },
    ],
  },
};

export const LegendTop: Story = { args: { legendPosition: 'top' } };

export const DefaultHiddenSeries: Story = {
  args: { defaultHiddenSeries: ['tablet'] },
};

export const ControlledHiddenSeries: Story = {
  render: function ControlledExample(args) {
    const [hidden, setHidden] = useState<string[]>(['mobile']);
    return (
      <>
        <Buttons mb="3">
          <Button size="small" onClick={() => setHidden([])}>
            Show all
          </Button>
          <Button
            size="small"
            onClick={() => setHidden(['desktop', 'mobile', 'tablet'])}
          >
            Hide all
          </Button>
        </Buttons>
        <LineChart
          {...args}
          hiddenSeries={hidden}
          onHiddenSeriesChange={setHidden}
        />
      </>
    );
  },
};

export const WithoutTooltip: Story = { args: { hasTooltip: false } };

export const CurrencyFormat: Story = {
  args: {
    label: 'Revenue and forecast',
    data: revenue,
    series: [
      { name: 'actual', label: 'Actual', color: 'primary' },
      {
        name: 'forecast',
        label: 'Forecast',
        color: 'primary',
        strokeDasharray: '6 4',
      },
    ],
    connectNulls: false,
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(value),
  },
};

export const Unit: Story = { args: { unit: ' visits' } };

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <LineChart
        {...args}
        data={visitors.map(row => ({ ...row, desktop: row.desktop + 0.5 }))}
      />
    </LocaleProvider>
  ),
};

export const VisibleTable: Story = { args: { showTable: true } };

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'Desktop visits peaked in February; mobile passed desktop in April.',
  },
};

export const BulmaShades: Story = {
  args: {
    series: [
      { name: 'desktop', label: 'Desktop', color: 'link-30' },
      { name: 'mobile', label: 'Mobile', color: 'link-50' },
      { name: 'tablet', label: 'Tablet', color: 'link-70' },
    ],
  },
};

export const CssColors: Story = {
  args: {
    series: [
      { name: 'desktop', label: 'Desktop', color: '#2a9d8f' },
      { name: 'mobile', label: 'Mobile', color: 'hsl(12, 76%, 61%)' },
      { name: 'tablet', label: 'Tablet', color: 'grey-dark' },
    ],
  },
};

export const DefaultPalette: Story = {
  args: {
    data: visitors.map((row, index) => ({
      ...row,
      tv: 300 + index * 120,
      watch: 200 + index * 60,
      console: 500 - index * 40,
      other: 150 + index * 20,
    })),
    series: [
      { name: 'desktop' },
      { name: 'mobile' },
      { name: 'tablet' },
      { name: 'tv' },
      { name: 'watch' },
      { name: 'console' },
      { name: 'other' },
    ],
  },
};

export const EveryBulmaColor: Story = {
  args: {
    data: visitors.map((row, rowIndex) =>
      Object.fromEntries([
        ['month', row.month],
        ...COLORS.map((color, index) => [
          color,
          400 + index * 250 + rowIndex * 60,
        ]),
      ])
    ),
    series: COLORS.map(color => ({ name: color, color })),
  },
};

export const PassThroughProps: Story = {
  args: {
    lineProps: { strokeLinecap: 'round', strokeOpacity: 0.85 },
    chartProps: { margin: { top: 24, right: 24, bottom: 8, left: 8 } },
    tooltipProps: { offset: 24 },
  },
};

export const WithChildren: Story = {
  args: {
    children: (
      <ReferenceArea
        x1="Feb"
        x2="Apr"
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
      <LineChart {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
