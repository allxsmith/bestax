import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  Button,
  Buttons,
  ConfigProvider,
  LocaleProvider,
} from '@allxsmith/bestax-bulma';
import { RadialBarChart } from './RadialBarChart';

const goals = [
  { name: 'Move', value: 420, color: 'danger' },
  { name: 'Exercise', value: 310, color: 'success' },
  { name: 'Stand', value: 240, color: 'info' },
];

const spending = [
  { name: 'Marketing', value: 18250.5, color: 'primary' },
  { name: 'Engineering', value: 46100, color: 'link' },
  { name: 'Support', value: 9800.25, color: 'warning' },
];

const meta: Meta<typeof RadialBarChart> = {
  title: 'Charts/RadialBarChart',
  component: RadialBarChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Values drawn as bars bent into rings, one ring per value, each filled as far as its value goes toward a full ring. A figure named by its label, with a track behind each bar, a legend of toggle buttons, a tooltip in a Bulma box and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Daily goals',
    data: goals,
    max: 500,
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
      description: 'The bars, innermost first, each with a name and a value',
    },
    labels: {
      control: false,
      description: 'The table’s column headers and the tooltip’s share name',
    },
    barSize: {
      control: 'number',
      description: 'The width of each ring, in pixels',
    },
    startAngle: {
      control: 'number',
      description: 'Where each bar starts, in degrees',
    },
    endAngle: {
      control: 'number',
      description: 'Where a bar of value max ends, in degrees',
    },
    hasBackground: {
      control: 'boolean',
      description: 'Draws the track behind each bar',
    },
    max: {
      control: 'number',
      description: 'The value a full ring stands for',
    },
    showLabels: {
      control: 'boolean',
      description: 'Writes each bar’s value at its start',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the bar under the pointer or keyboard focus',
    },
    hasLegend: {
      control: 'boolean',
      description: 'Shows a legend whose entries hide and show bars',
    },
    legendPosition: {
      control: 'inline-radio',
      options: ['top', 'bottom'],
      description: 'Where the legend sits',
    },
    hiddenSeries: {
      control: false,
      description: 'The hidden bars’ names, when you hold that state',
    },
    defaultHiddenSeries: {
      control: false,
      description: 'The bars hidden to begin with',
    },
    onHiddenSeriesChange: {
      control: false,
      description: 'Called with the hidden bars’ names when they change',
    },
    valueFormatter: {
      control: false,
      description: 'Writes each value in the tooltip, labels and table',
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
    radialBarProps: {
      control: false,
      description: 'Props passed to Recharts’ RadialBar',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ RadialBarChart',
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
type Story = StoryObj<typeof RadialBarChart>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Daily goals' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Daily goals' });
    await expect(within(table).getAllByRole('row')).toHaveLength(4);
    const move = canvas.getByRole('button', { name: 'Move' });
    await userEvent.click(move);
    await expect(move).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(move);
    await expect(move).toHaveAttribute('aria-pressed', 'true');
  },
};

export const LargestIsFull: Story = { args: { max: undefined } };

export const PastMax: Story = {
  args: {
    data: [{ name: 'Move', value: 620, color: 'danger' }, ...goals.slice(1)],
    description: 'Move went past its goal of 500, so its ring is full.',
  },
};

export const BarSize: Story = { args: { barSize: 14 } };

export const WithoutBackground: Story = { args: { hasBackground: false } };

export const WithLabels: Story = { args: { showLabels: true, unit: ' kcal' } };

export const HalfCircle: Story = {
  args: { startAngle: 180, endAngle: 0, showLabels: true },
};

export const LegendTop: Story = { args: { legendPosition: 'top' } };

export const WithoutLegend: Story = { args: { hasLegend: false } };

export const DefaultHiddenSeries: Story = {
  args: { defaultHiddenSeries: ['Stand'] },
};

export const ControlledHiddenSeries: Story = {
  render: function ControlledExample(args) {
    const [hidden, setHidden] = useState<string[]>(['Exercise']);
    return (
      <>
        <Buttons mb="3">
          <Button size="small" onClick={() => setHidden([])}>
            Show all
          </Button>
          <Button size="small" onClick={() => setHidden(['Move', 'Stand'])}>
            Exercise only
          </Button>
        </Buttons>
        <RadialBarChart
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
    label: 'Budget spent by team',
    data: spending,
    max: 50000,
    showLabels: true,
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(value),
  },
};

export const Unit: Story = { args: { unit: ' kcal' } };

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <RadialBarChart
        {...args}
        label="Ausgaben"
        data={spending}
        max={50000}
        showLabels
      />
    </LocaleProvider>
  ),
};

export const VisibleTable: Story = { args: { showTable: true } };

export const TranslatedLabels: Story = {
  args: {
    label: 'Objectifs du jour',
    showTable: true,
    labels: { name: 'Objectif', value: 'Fait', share: 'Part' },
  },
};

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'Move is closest to its goal of 500, and stand is furthest from it.',
  },
};

export const BulmaShades: Story = {
  args: {
    showLabels: true,
    data: [
      { name: 'Move', value: 420, color: 'danger-40' },
      { name: 'Exercise', value: 310, color: 'danger-55' },
      { name: 'Stand', value: 240, color: 'danger-70' },
    ],
  },
};

export const CssColors: Story = {
  args: {
    data: [
      { name: 'Move', value: 420, color: '#2a9d8f' },
      { name: 'Exercise', value: 310, color: 'hsl(12, 76%, 61%)' },
      { name: 'Stand', value: 240, color: 'grey-dark' },
    ],
  },
};

export const DefaultPalette: Story = {
  args: {
    max: undefined,
    data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
      (name, index) => ({ name, value: 3000 + index * 900 })
    ),
  },
};

export const PatternFill: Story = {
  args: {
    data: [
      { name: 'Move', value: 420, color: 'url(#bestax-radial-stripes)' },
      ...goals.slice(1),
    ],
    children: (
      <defs>
        <pattern
          id="bestax-radial-stripes"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="8" height="8" fill="var(--bulma-danger)" />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="8"
            stroke="var(--bulma-scheme-main)"
            strokeWidth="4"
          />
        </pattern>
      </defs>
    ),
  },
};

export const RechartsProps: Story = {
  args: {
    barSize: 18,
    radialBarProps: { cornerRadius: 9 },
    chartProps: { innerRadius: '45%' },
  },
};

export const FixedSize: Story = { args: { width: 280, height: 220 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <RadialBarChart {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
