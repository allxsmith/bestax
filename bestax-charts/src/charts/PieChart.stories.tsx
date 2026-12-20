import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  Button,
  Buttons,
  ConfigProvider,
  LocaleProvider,
} from '@allxsmith/bestax-bulma';
import { PieChart } from './PieChart';

const traffic = [
  { name: 'Search', value: 4200, color: 'primary' },
  { name: 'Direct', value: 2600, color: 'info' },
  { name: 'Social', value: 1500, color: 'success' },
  { name: 'Email', value: 900, color: 'warning' },
  { name: 'Referral', value: 600, color: 'danger' },
];

const budget = [
  { name: 'Payroll', value: 48250.5 },
  { name: 'Rent', value: 12000 },
  { name: 'Software', value: 6400.25 },
  { name: 'Travel', value: 3100 },
];

// Shares of a made-up portfolio.
const holdings = [
  { name: 'Stocks', value: 56.4 },
  { name: 'Bonds', value: 21.3 },
  { name: 'Cash', value: 4.1 },
  { name: 'Property', value: 9.7 },
  { name: 'Gold', value: 8.5 },
];

const meta: Meta<typeof PieChart> = {
  title: 'Charts/PieChart',
  component: PieChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Parts of a whole drawn as the slices of a pie or a donut. A figure named by its label, with a legend of toggle buttons that hide and show slices, a tooltip in a Bulma box with each slice’s share, and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Visits by source',
    data: traffic,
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
      description: 'The slices, each with a name, a value and a color',
    },
    labels: {
      control: false,
      description: 'The table’s column headers and the tooltip’s share name',
    },
    isDonut: {
      control: 'boolean',
      description: 'Draws the pie as a ring with a hole in the middle',
    },
    thickness: {
      control: 'number',
      description: 'The ring’s width in pixels, with isDonut',
    },
    centerLabel: {
      control: 'text',
      description: 'Text in the middle of a donut, such as a total',
    },
    paddingAngle: {
      control: 'number',
      description: 'The gap between slices, in degrees',
    },
    startAngle: {
      control: 'number',
      description: 'Where the first slice starts, in degrees',
    },
    endAngle: {
      control: 'number',
      description: 'Where the last slice ends, in degrees',
    },
    showLabels: {
      control: 'boolean',
      description: 'Writes each slice’s value or share on or beside it',
    },
    labelsType: {
      control: 'inline-radio',
      options: ['value', 'percent'],
      description: 'Whether the labels write values or shares',
    },
    labelsPosition: {
      control: 'inline-radio',
      options: ['inside', 'outside'],
      description: 'Whether the labels sit on the slices or beside them',
    },
    strokeWidth: {
      control: 'number',
      description: 'The width of the border around each slice',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the slice under the pointer or keyboard focus',
    },
    hasLegend: {
      control: 'boolean',
      description: 'Shows a legend whose entries hide and show slices',
    },
    legendPosition: {
      control: 'inline-radio',
      options: ['top', 'bottom'],
      description: 'Where the legend sits',
    },
    hiddenSeries: {
      control: false,
      description: 'The hidden slices’ names, when you hold that state',
    },
    defaultHiddenSeries: {
      control: false,
      description: 'The slices hidden to begin with',
    },
    onHiddenSeriesChange: {
      control: false,
      description: 'Called with the hidden slices’ names when they change',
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
    pieProps: {
      control: false,
      description: 'Props passed to Recharts’ Pie',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ PieChart',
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
type Story = StoryObj<typeof PieChart>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Visits by source' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Visits by source' });
    await expect(within(table).getAllByRole('row')).toHaveLength(6);
    const search = canvas.getByRole('button', { name: 'Search' });
    await userEvent.click(search);
    await expect(search).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(search);
    await expect(search).toHaveAttribute('aria-pressed', 'true');
  },
};

export const Donut: Story = { args: { isDonut: true } };

export const DonutWithCenterLabel: Story = {
  args: {
    isDonut: true,
    centerLabel: '9,800 visits',
    description: 'Search brought 9,800 visits in all, the most of any source.',
  },
};

export const ThinDonut: Story = {
  args: { isDonut: true, thickness: 16, paddingAngle: 2 },
};

export const HalfPie: Story = { args: { startAngle: 180, endAngle: 0 } };

export const HalfDonut: Story = {
  args: {
    isDonut: true,
    startAngle: 180,
    endAngle: 0,
    centerLabel: '9,800',
  },
};

export const PaddingAngle: Story = {
  args: { isDonut: true, paddingAngle: 4 },
};

export const LabelsOutside: Story = { args: { showLabels: true } };

export const LabelsInside: Story = {
  args: { showLabels: true, labelsPosition: 'inside' },
};

export const PercentLabels: Story = {
  args: { showLabels: true, labelsType: 'percent' },
};

// As narrow as a phone: the pie shrinks so each label beside it stays inside
// the chart, which the play function checks against the drawn text.
export const NarrowWithLabelsOutside: Story = {
  args: {
    label: 'A made-up portfolio',
    data: holdings,
    isDonut: true,
    showLabels: true,
    labelsType: 'percent',
    width: 320,
  },
  play: async ({ canvasElement }) => {
    const labels = () =>
      Array.from(
        canvasElement.querySelectorAll<SVGTextElement>(
          '.recharts-pie-label-text'
        )
      );
    // Recharts writes the labels once its marks have grown in.
    await waitFor(() => expect(labels()).toHaveLength(5), {
      timeout: 5000,
    });
    const chart = canvasElement
      .querySelector('svg.recharts-surface')!
      .getBoundingClientRect();
    for (const label of labels()) {
      const box = label.getBoundingClientRect();
      await expect(box.left).toBeGreaterThanOrEqual(chart.left);
      await expect(box.right).toBeLessThanOrEqual(chart.right);
      await expect(box.top).toBeGreaterThanOrEqual(chart.top);
      await expect(box.bottom).toBeLessThanOrEqual(chart.bottom);
    }
  },
};

export const DonutWithLabels: Story = {
  args: {
    isDonut: true,
    showLabels: true,
    labelsPosition: 'inside',
    labelsType: 'percent',
  },
};

export const ThickBorders: Story = { args: { strokeWidth: 4 } };

export const NoBorders: Story = { args: { strokeWidth: 0 } };

export const LegendTop: Story = { args: { legendPosition: 'top' } };

export const WithoutLegend: Story = { args: { hasLegend: false } };

export const DefaultHiddenSeries: Story = {
  args: { defaultHiddenSeries: ['Search'], showLabels: true },
};

export const ControlledHiddenSeries: Story = {
  render: function ControlledExample(args) {
    const [hidden, setHidden] = useState<string[]>(['Referral']);
    return (
      <>
        <Buttons mb="3">
          <Button size="small" onClick={() => setHidden([])}>
            Show all
          </Button>
          <Button size="small" onClick={() => setHidden(['Search'])}>
            Hide search
          </Button>
        </Buttons>
        <PieChart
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
    label: 'Spending by category',
    data: budget,
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(value),
    showLabels: true,
  },
};

export const Unit: Story = { args: { unit: ' visits', showLabels: true } };

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <PieChart {...args} label="Ausgaben" data={budget} showLabels />
    </LocaleProvider>
  ),
};

export const VisibleTable: Story = { args: { showTable: true } };

export const TranslatedLabels: Story = {
  args: {
    label: 'Visites par source',
    showTable: true,
    labels: { name: 'Source', value: 'Visites', share: 'Part' },
  },
};

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'Search brings over two in five visits, and direct visits a quarter.',
  },
};

export const BulmaShades: Story = {
  args: {
    isDonut: true,
    showLabels: true,
    labelsPosition: 'inside',
    data: [
      { name: 'Search', value: 4200, color: 'primary-30' },
      { name: 'Direct', value: 2600, color: 'primary-45' },
      { name: 'Social', value: 1500, color: 'primary-60' },
      { name: 'Email', value: 900, color: 'primary-75' },
    ],
  },
};

export const CssColors: Story = {
  args: {
    data: [
      { name: 'Search', value: 4200, color: '#2a9d8f' },
      { name: 'Direct', value: 2600, color: 'hsl(12, 76%, 61%)' },
      { name: 'Social', value: 1500, color: 'grey-dark' },
    ],
  },
};

export const DefaultPalette: Story = {
  args: {
    data: [
      'Search',
      'Direct',
      'Social',
      'Email',
      'Referral',
      'Ads',
      'Partners',
      'Other',
    ].map((name, index) => ({ name, value: 1600 - index * 150 })),
  },
};

export const PatternFill: Story = {
  args: {
    data: [
      { name: 'Search', value: 4200, color: 'url(#bestax-pie-stripes)' },
      { name: 'Direct', value: 2600, color: 'info' },
      { name: 'Social', value: 1500, color: 'success' },
    ],
    children: (
      <defs>
        <pattern
          id="bestax-pie-stripes"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="8" height="8" fill="var(--bulma-primary)" />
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
    isDonut: true,
    paddingAngle: 3,
    pieProps: { cornerRadius: 6 },
    chartProps: { margin: { top: 20, bottom: 20, left: 20, right: 20 } },
  },
};

export const FixedSize: Story = { args: { width: 320, height: 220 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <PieChart {...args} />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
