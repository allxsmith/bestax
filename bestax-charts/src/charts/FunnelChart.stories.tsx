import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  Button,
  Buttons,
  ConfigProvider,
  LocaleProvider,
} from '@allxsmith/bestax-bulma';
import { FunnelChart } from './FunnelChart';

const signups = [
  { name: 'Visited', value: 12400, color: 'primary' },
  { name: 'Viewed pricing', value: 5300, color: 'link' },
  { name: 'Started trial', value: 2100, color: 'info' },
  { name: 'Subscribed', value: 640, color: 'success' },
];

const pipeline = [
  { name: 'Leads', value: 482000 },
  { name: 'Qualified', value: 265500.5 },
  { name: 'Proposal', value: 141000 },
  { name: 'Won', value: 61250 },
];

const meta: Meta<typeof FunnelChart> = {
  title: 'Charts/FunnelChart',
  component: FunnelChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'The stages of a process drawn as a funnel, each stage as wide as its value. A figure named by its label, with labels that stay readable on each stage, a legend of toggle buttons, a tooltip in a Bulma box and a data table screen readers read.',
      },
    },
  },
  args: {
    label: 'Sign-up funnel',
    data: signups,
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
      description: 'The stages, top to bottom, each with a name and a value',
    },
    labels: {
      control: false,
      description: 'The table’s column headers and the tooltip’s share name',
    },
    showLabels: {
      control: 'boolean',
      description: 'Writes each stage’s value on or beside it',
    },
    labelsPosition: {
      control: 'inline-radio',
      options: ['inside', 'right', 'left'],
      description: 'Where the labels sit',
    },
    isReversed: {
      control: 'boolean',
      description: 'Draws the funnel upside down, narrowing upward',
    },
    hasTooltip: {
      control: 'boolean',
      description: 'Shows the stage under the pointer or keyboard focus',
    },
    hasLegend: {
      control: 'boolean',
      description: 'Shows a legend whose entries hide and show stages',
    },
    legendPosition: {
      control: 'inline-radio',
      options: ['top', 'bottom'],
      description: 'Where the legend sits',
    },
    hiddenSeries: {
      control: false,
      description: 'The hidden stages’ names, when you hold that state',
    },
    defaultHiddenSeries: {
      control: false,
      description: 'The stages hidden to begin with',
    },
    onHiddenSeriesChange: {
      control: false,
      description: 'Called with the hidden stages’ names when they change',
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
    funnelProps: {
      control: false,
      description: 'Props passed to Recharts’ Funnel',
    },
    chartProps: {
      control: false,
      description: 'Props passed to Recharts’ FunnelChart',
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
type Story = StoryObj<typeof FunnelChart>;

export const Default: Story = {
  args: { hasLegend: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('figure', { name: 'Sign-up funnel' })
    ).toBeInTheDocument();
    const table = canvas.getByRole('table', { name: 'Sign-up funnel' });
    await expect(within(table).getAllByRole('row')).toHaveLength(5);
    const visited = canvas.getByRole('button', { name: 'Visited' });
    await userEvent.click(visited);
    await expect(visited).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(visited);
    await expect(visited).toHaveAttribute('aria-pressed', 'true');
  },
};

export const Reversed: Story = { args: { isReversed: true } };

export const LabelsRight: Story = { args: { labelsPosition: 'right' } };

export const LabelsLeft: Story = { args: { labelsPosition: 'left' } };

export const WithoutLabels: Story = { args: { showLabels: false } };

export const RectangleLastStage: Story = {
  args: { funnelProps: { lastShapeType: 'rectangle' } },
};

export const WithLegend: Story = { args: { hasLegend: true } };

export const LegendTop: Story = {
  args: { hasLegend: true, legendPosition: 'top' },
};

export const DefaultHiddenSeries: Story = {
  args: { hasLegend: true, defaultHiddenSeries: ['Visited'] },
};

export const ControlledHiddenSeries: Story = {
  render: function ControlledExample(args) {
    const [hidden, setHidden] = useState<string[]>(['Viewed pricing']);
    return (
      <>
        <Buttons mb="3">
          <Button size="small" onClick={() => setHidden([])}>
            Show all
          </Button>
          <Button size="small" onClick={() => setHidden(['Visited'])}>
            Hide visits
          </Button>
        </Buttons>
        <FunnelChart
          {...args}
          hasLegend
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
    label: 'Sales pipeline',
    data: pipeline,
    valueFormatter: value =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        notation: 'compact',
      }).format(value),
  },
};

export const Unit: Story = {
  args: { unit: ' people', labelsPosition: 'right' },
};

export const Locale: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <FunnelChart {...args} label="Vertrieb" data={pipeline} />
    </LocaleProvider>
  ),
};

export const VisibleTable: Story = { args: { showTable: true } };

export const TranslatedLabels: Story = {
  args: {
    label: 'Entonnoir d’inscription',
    showTable: true,
    labels: { name: 'Étape', value: 'Personnes', share: 'Part' },
  },
};

export const CaptionAndDescription: Story = {
  args: {
    showLabel: true,
    description:
      'About one visitor in twenty subscribes, and most leave before the pricing page.',
  },
};

export const BulmaShades: Story = {
  args: {
    data: [
      { name: 'Visited', value: 12400, color: 'info-30' },
      { name: 'Viewed pricing', value: 5300, color: 'info-45' },
      { name: 'Started trial', value: 2100, color: 'info-60' },
      { name: 'Subscribed', value: 640, color: 'info-75' },
    ],
  },
};

export const CssColors: Story = {
  args: {
    labelsPosition: 'right',
    data: [
      { name: 'Visited', value: 12400, color: '#2a9d8f' },
      { name: 'Viewed pricing', value: 5300, color: 'hsl(12, 76%, 61%)' },
      { name: 'Subscribed', value: 640, color: 'grey-dark' },
    ],
  },
};

export const DefaultPalette: Story = {
  args: {
    data: [
      'Impressions',
      'Clicks',
      'Visits',
      'Sign-ups',
      'Trials',
      'Subscriptions',
      'Renewals',
    ].map((name, index) => ({ name, value: 7000 - index * 900 })),
  },
};

export const PatternFill: Story = {
  args: {
    data: [
      { name: 'Visited', value: 12400, color: 'url(#bestax-funnel-stripes)' },
      ...signups.slice(1),
    ],
    children: (
      <defs>
        <pattern
          id="bestax-funnel-stripes"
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
    labelsPosition: 'right',
  },
};

export const RechartsProps: Story = {
  args: {
    funnelProps: { lastShapeType: 'rectangle' },
    chartProps: { margin: { top: 20, bottom: 20, left: 60, right: 60 } },
  },
};

export const FixedSize: Story = { args: { width: 360, height: 240 } };

export const PrefixedClasses: Story = {
  render: args => (
    <ConfigProvider classPrefix="bestax-">
      <FunnelChart {...args} hasLegend />
    </ConfigProvider>
  ),
};

export const HelperProps: Story = {
  args: { p: '4', mb: '5', backgroundColor: 'light' },
};
