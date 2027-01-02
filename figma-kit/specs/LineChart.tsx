import { LineChart } from '@allxsmith/bestax-charts';
import { Card, Title } from '@allxsmith/bestax-bulma';
import { ChartLegend } from '../../bestax-charts/src/internal/ChartLegend';
import { ChartTooltip } from '../../bestax-charts/src/internal/ChartTooltip';
import { ScaleLegend } from '../../bestax-charts/src/internal/ScaleLegend';
import { ChartFrame } from '../../bestax-charts/src/internal/ChartFrame';
import { colorScale } from '../../bestax-charts/src/internal/grid';
import { kit, val, COLORS } from 'kit';
import {
  AxisTick,
  chart,
  colorName,
  hovered,
  open,
  prep,
  same,
  scales,
  spread,
  tooltips,
  H,
  W,
} from '../specs/_charts';
const PALETTE = [...COLORS, 'grey'] as const;
const SHAPES = [
  'circle',
  'square',
  'diamond',
  'triangle',
  'star',
  'cross',
  'wye',
] as const;
const v$ = (c: string) => `var(--bulma-${c})`;
const item = (p: any, el: Element) =>
  p.items[[...(el.parentElement?.children ?? [])].indexOf(el)] ?? p.items[0];
const row = (p: any, el: Element) =>
  p.rows[
    [
      ...(el.parentElement?.querySelectorAll(':scope > .chart-tooltip-row') ??
        []),
    ].indexOf(el)
  ] ?? p.rows[0];
const legendOf = (i: any, v: Record<string, string>) => (
  <ChartLegend
    items={[{ name: 'a', label: 'Series', color: '', ...i }]}
    hidden={v.isHidden === 'true' ? ['a'] : []}
    onToggle={() => {}}
  />
);
const pressed = (el: Element) => ({
  isHidden: String(el.getAttribute('aria-pressed') === 'false'),
  state: 'default',
});
const scale = (type: 'sequential' | 'diverging', high: string) =>
  colorScale({
    type,
    values: type === 'sequential' ? [0, 100] : [-40, 40],
    highColor: high,
  });
const empties: Record<string, any> = {
  Heatmap: { label: 'No data' },
  ChoroplethChart: {
    label: 'No data',
    fill: 'var(--bulma-chart-grid-color, var(--bulma-border))',
  },
};

const visitors = [
  ['Jan', 1860, 1120],
  ['Feb', 2350, 1400],
  ['Mar', 2210, 1630],
  ['Apr', 2740, 1900],
  ['May', 2600, 2180],
  ['Jun', 3120, 2450],
].map(([month, desktop, mobile]) => ({ month, desktop, mobile }));
const base = {
  label: 'Visitors by month',
  showLabel: true,
  data: visitors,
  dataKey: 'month',
  series: [
    { name: 'desktop', label: 'Desktop' },
    { name: 'mobile', label: 'Mobile' },
  ],
  hasLegend: true,
  height: H,
};
const ranks = [
  ['R1', 1, 3, 2],
  ['R2', 2, 1, 3],
  ['R3', 1, 2, 3],
  ['R4', 3, 1, 2],
  ['R5', 2, 1, 3],
  ['R6', 1, 2, 3],
].map(([round, a, b, c]) => ({ round, a, b, c }));
const revenue = [
  ['Jul', 4200],
  ['Aug', 4600],
  ['Sep', 5100, 5100, 5100, 5100],
  ['Oct', null, 5500, 5000, 6000],
  ['Nov', null, 5800, 4900, 6700],
  ['Dec', null, 6400, 5200, 7600],
].map(([month, actual, forecast, low, high]) => ({
  month,
  actual,
  forecast,
  low,
  high,
}));
const FEATURES: Record<string, object> = {
  bands: {
    label: 'Revenue and forecast',
    data: revenue,
    series: [
      { name: 'actual', label: 'Actual' },
      {
        name: 'forecast',
        label: 'Forecast',
        color: 'info',
        strokeDasharray: '6 4',
      },
    ],
    bands: [
      { series: 'forecast', lower: 'low', upper: 'high', label: 'Range' },
    ],
  },
  strokeDasharray: {
    series: [
      { name: 'desktop', label: 'Desktop' },
      { name: 'mobile', label: 'Mobile', strokeDasharray: '6 4' },
    ],
  },
  referenceLines: {
    referenceLines: [
      {
        y: 2500,
        label: 'Target',
        color: 'danger',
        labelPosition: 'insideBottomLeft',
      },
    ],
  },
  showLabels: {
    series: [base.series[0]],
    showLabels: true,
    yAxisProps: { domain: [0, 4000] },
    xAxisProps: { padding: { left: 20, right: 20 } },
  },
  hasRightYAxis: {
    label: 'Visitors and sign-up rate',
    data: visitors.map((d, i) => ({
      ...d,
      rate: [2.1, 2.4, 2.9, 3.1, 3.8, 4.2][i],
    })),
    series: [
      base.series[0],
      {
        name: 'rate',
        label: 'Sign-up rate',
        color: 'success',
        yAxisId: 'right',
      },
    ],
    hasRightYAxis: true,
    rightUnit: '%',
  },
  noAxes: {
    series: [base.series[0]],
    hasXAxis: false,
    hasYAxis: false,
    grid: 'none',
    hasDots: false,
  },
};
export default kit({
  name: 'LineChart',
  group: 'Charts',
  sets: [
    {
      name: 'Charts/Parts/AxisTick',
      code: 'A chart draws it. `xAxisProps`, `yAxisProps` and `valueFormatter` change it.',
      of: AxisTick,
      description:
        'One value or category on an axis. `x` sits centered under its point, `y` ends at the left of the plot, `right` starts at its right.',
      axes: { axis: ['x', 'y', 'right'] },
      render: v => <AxisTick axis={v.axis}>Tick</AxisTick>,
      text: { children: '.text' },
    },
    {
      name: 'Charts/Parts/LegendItem',
      code: 'A chart draws it from `series` or `data`.',
      of: ChartLegend,
      at: '.chart-legend-item',
      description:
        'One series in a legend: a button that hides or shows it. A hidden series has a hollow swatch and a grey label.',
      axes: {
        color: [...PALETTE, 'split'],
        isHidden: ['false', 'true'],
        state: ['default', 'hovered', 'focused'],
      },
      when: (p, el) => {
        const i = item(p, el);
        return (
          !i.shape &&
          (!!i.split ||
            (PALETTE as readonly string[]).includes(colorName(i.color)))
        );
      },
      toVariant: (p, el) => {
        const i = item(p, el);
        return {
          color: i.split ? 'split' : colorName(i.color),
          ...pressed(el),
        };
      },
      render: v =>
        legendOf(
          v.color === 'split'
            ? { color: v$('success'), split: [v$('success'), v$('danger')] }
            : { color: v$(v.color) },
          v
        ),
      root: h => h.querySelector('button'),
      act: (h, v) => {
        if (v?.state === 'hovered')
          h.querySelector<HTMLElement>(
            'button > span:last-child'
          )!.style.textDecoration = 'underline';
      },
      force: v =>
        v.state === 'hovered'
          ? { button: ['hover'] }
          : v.state === 'focused'
            ? { button: ['focus', 'focus-visible'] }
            : undefined,
      text: { label: 'span:last-child' },
    },
    {
      name: 'Charts/Parts/LegendItem/Shape',
      code: 'A chart draws it from `series`.',
      of: ChartLegend,
      at: '.chart-legend-item',
      description:
        'A legend item that shows the shape of its points, for scatter charts.',
      axes: { color: [...COLORS], shape: SHAPES, isHidden: ['false', 'true'] },
      cols: 'shape',
      when: (p, el) => {
        const i = item(p, el);
        return (
          !!i.shape &&
          (COLORS as readonly string[]).includes(colorName(i.color))
        );
      },
      toVariant: (p, el) => {
        const i = item(p, el);
        return {
          color: colorName(i.color),
          shape: i.shape,
          isHidden: pressed(el).isHidden,
        };
      },
      render: v => legendOf({ color: v$(v.color), shape: v.shape }, v),
      root: h => h.querySelector('button'),
      text: { label: 'span:last-child' },
    },
    {
      name: 'Charts/Parts/TooltipRow',
      code: 'A chart draws it. `valueFormatter` changes the number.',
      of: ChartTooltip,
      at: '.chart-tooltip-row',
      description:
        'One value in a tooltip: a swatch, what it is and how much. `color=none` leaves the swatch out.',
      axes: { color: [...PALETTE, 'none'] },
      when: (p, el) => {
        const r = row(p, el);
        return (
          !r.shape &&
          r.fillOpacity === undefined &&
          (!r.color ||
            (PALETTE as readonly string[]).includes(colorName(r.color)))
        );
      },
      toVariant: (p, el) => ({ color: colorName(row(p, el).color) }),
      render: v => (
        <ChartTooltip
          rows={[
            {
              key: 'a',
              name: 'Series',
              value: '1,234',
              color: v.color === 'none' ? undefined : v$(v.color),
            },
          ]}
        />
      ),
      act: h => {
        const r = h.querySelector<HTMLElement>('.chart-tooltip-row')!;
        spread(r);
        r.parentElement!.style.cssText += ';background:none;box-shadow:none';
      },
      root: h => h.querySelector('.chart-tooltip-row'),
      text: {
        name: el => el.querySelector(':scope > span:first-child > span'),
        value: ':scope > span:last-child',
      },
    },
    {
      name: 'Charts/Parts/Tooltip',
      code: 'A chart draws it. `tooltipProps` changes it, and `hasTooltip={false}` turns it off.',
      of: ChartTooltip,
      description:
        'The box that shows the values under the pointer or the keyboard focus. Put a TooltipRow in it for each value.',
      render: () => (
        <ChartTooltip
          title="March"
          rows={[
            { key: 'a', name: 'Desktop', value: '2,210', color: v$('primary') },
            { key: 'b', name: 'Mobile', value: '1,630', color: v$('link') },
          ]}
        />
      ),
      act: h => tooltips(h),
      text: { title: '.chart-tooltip-title' },
      show: { hasTitle: '.chart-tooltip-title' },
      slots: { rows: '.chart-tooltip-rows' },
    },
    {
      name: 'Charts/Parts/ScaleLegend/Sequential',
      code: 'Heatmap and ChoroplethChart draw it.',
      of: ScaleLegend,
      when: p => p.scale.type === 'sequential' && p.scale.isKnown,
      description:
        'The key to a color scale that runs from a faint tint to a full color, in Heatmap and ChoroplethChart.',
      axes: { highColor: [...COLORS], chart: ['Heatmap', 'ChoroplethChart'] },
      width: 360,
      render: v => (
        <ScaleLegend
          scale={scale('sequential', v.highColor)}
          format={String}
          title="Orders"
          empty={empties[v.chart]}
          position="bottom"
        />
      ),
      act: h => scales(h),
      toVariant: p => ({
        highColor: colorName(p.scale.colorOf(p.scale.stops.at(-1))),
        chart: p.empty?.fill ? 'ChoroplethChart' : 'Heatmap',
      }),
      text: {
        title: '.chart-scale-title > span',
        min: '.min',
        max: '.max',
        empty: '.chart-scale-empty > span',
      },
      show: {
        hasTitle: '.chart-scale-title',
        hasEmpty: { sel: '.chart-scale-empty', def: false },
      },
    },
    {
      name: 'Charts/Parts/ScaleLegend/Diverging',
      code: 'Heatmap and ChoroplethChart draw it.',
      of: ScaleLegend,
      when: p => p.scale.type === 'diverging' && p.scale.isKnown,
      description:
        'The key to a color scale with a middle, which runs from one color through the page background to another.',
      axes: {
        highColor: ['info', 'primary', 'link', 'success'],
        chart: ['Heatmap', 'ChoroplethChart'],
      },
      width: 360,
      render: v => (
        <ScaleLegend
          scale={scale('diverging', v.highColor)}
          format={String}
          title="Change"
          empty={empties[v.chart]}
          position="bottom"
        />
      ),
      act: h => scales(h),
      toVariant: p => ({
        highColor: colorName(p.scale.colorOf(p.scale.stops.at(-1))),
        chart: p.empty?.fill ? 'ChoroplethChart' : 'Heatmap',
      }),
      text: {
        title: '.chart-scale-title > span',
        min: '.min',
        mid: '.mid',
        max: '.max',
        empty: '.chart-scale-empty > span',
      },
      show: {
        hasTitle: '.chart-scale-title',
        hasEmpty: { sel: '.chart-scale-empty', def: false },
      },
    },
    {
      name: 'Charts/Parts/Frame',
      code: 'Every chart draws it around itself.',
      of: ChartFrame,
      description:
        'What every chart sits in: a caption, the drawing, the legend and the data table. Put any drawing in the `children` slot.',
      axes: { legendPosition: ['bottom', 'top'] },
      width: W,
      act: prep,
      toVariant: p => ({ legendPosition: p.legend?.position ?? 'bottom' }),
      render: v => (
        <ChartFrame
          label="Visits per month"
          showLabel
          showTable
          table={{
            columns: ['Month', 'Desktop', 'Mobile'],
            rows: [
              { header: 'Jan', cells: ['1,860', '1,120'] },
              { header: 'Feb', cells: ['2,350', '1,400'] },
              { header: 'Mar', cells: ['2,210', '1,630'] },
            ],
          }}
          legend={{
            items: [
              { name: 'a', label: 'Desktop', color: v$('primary') },
              { name: 'b', label: 'Mobile', color: v$('link') },
            ],
            hidden: [],
            onToggle: () => {},
            position: v.legendPosition as 'top',
          }}
        >
          {() => (
            <div
              data-kit-name="drawing"
              style={{ height: 220, background: 'var(--bulma-background)' }}
            />
          )}
        </ChartFrame>
      ),
      text: { label: '.chart-label' },
      show: {
        showLabel: '.chart-label',
        hasLegend: '.chart-legend, .chart-legend-box',
        showTable: { sel: '.table-container', def: false },
      },
      slots: {
        children: '.chart-plot',
        legend: '.chart-legend, .chart-legend-box',
        table: '.table-container',
      },
    },
    {
      name: 'Charts/LineChart',
      of: LineChart,
      ...chart,
      when: same(visitors),
      toVariant: hovered,
      axes: {
        orientation: ['horizontal', 'vertical'],
        hasDots: ['true', 'false'],
        state: ['default', 'hovered'],
      },
      render: v => (
        <LineChart
          {...base}
          orientation={v.orientation as 'vertical'}
          grid={v.orientation as 'vertical'}
          yAxisProps={
            v.orientation === 'vertical' ? { interval: 0 } : undefined
          }
          hasDots={v.hasDots === 'true'}
          {...open(v.state === 'hovered')}
        />
      ),
    },
    {
      name: 'Charts/LineChart/Curves',
      ...chart,
      description:
        'How a line runs between its points: `curveType`. `bump` suits ranks over time.',
      axes: {
        curveType: [
          'linear',
          'monotone',
          'natural',
          'step',
          'stepBefore',
          'stepAfter',
          'bump',
        ],
      },
      render: v => (
        <LineChart
          {...base}
          {...(v.curveType === 'bump'
            ? {
                label: 'Place after each round',
                data: ranks,
                dataKey: 'round',
                yAxisProps: {
                  reversed: true,
                  domain: [1, 3],
                  ticks: [1, 2, 3],
                  interval: 0,
                },
                series: [
                  { name: 'a', label: 'Red team', color: 'danger' },
                  { name: 'b', label: 'Blue team', color: 'info' },
                  { name: 'c', label: 'Green team', color: 'success' },
                ],
              }
            : {})}
          curveType={v.curveType as 'step'}
        />
      ),
    },
    {
      name: 'Charts/LineChart/Features',
      ...chart,
      description:
        'The optional parts of a line chart, each named by the prop that adds it. `noAxes` is a sparkline: no axes, no grid, no dots.',
      axes: { feature: Object.keys(FEATURES) },
      render: v => <LineChart {...base} {...FEATURES[v.feature]} />,
    },
  ],
  examples: [
    {
      title: 'In a card',
      place: 'center',
      note: 'The chart as an instance. Turn on `showLabel` when nothing else on the page names it.',
      render: () => (
        <div style={{ width: W + 48 }}>
          <Card>
            <Title as="p" size="5">
              Website visitors
            </Title>
            <LineChart {...base} showLabel={false} />
          </Card>
        </div>
      ),
      act: prep,
    },
    {
      title: 'With its data table',
      note: 'A chart of your own goes in the Frame part: the drawing in `children`, the legend items in `legend`. `showTable` puts the numbers under it.',
      render: () => (
        <div style={{ width: W }}>
          <LineChart
            label="Response time, this week"
            showLabel
            showTable
            hasLegend
            unit=" ms"
            height={240}
            data={[
              ['Mon', 182, 240],
              ['Tue', 176, 231],
              ['Wed', 190, 262],
              ['Thu', 171, 228],
              ['Fri', 168, 219],
            ].map(([Day, p50, p95]) => ({ Day, p50, p95 }))}
            dataKey="Day"
            series={[
              { name: 'p50', label: 'Median', color: 'info' },
              { name: 'p95', label: 'Slowest 5%', color: 'warning' },
            ]}
          />
        </div>
      ),
      act: prep,
    },
  ],
  docs: {
    summary:
      'Shows how values change, usually over time. One line for each series.',
    anatomy: [
      [
        'label',
        'The chart name. Always read to screen readers; shown above the chart with `showLabel`.',
      ],
      [
        'plot',
        'The drawing: grid lines, axis lines, the lines and their dots. It is vector art with named layers and stretches when you resize the chart.',
      ],
      [
        'ticks',
        'The values and categories on the axes. Each one is an AxisTick part with a text property.',
      ],
      [
        'legend',
        'A LegendItem for each series. Add, remove or recolor items in the `legend` slot.',
      ],
      [
        'tooltip',
        'Shown in the hovered variant. A Tooltip part with a TooltipRow for each series.',
      ],
    ],
    usage: [
      'The lines stand for data. To draw other values, edit the vector points or ask for a render of the real chart.',
      'Series take the Bulma colors in this order unless you choose: primary, link, info, success, warning, danger.',
      'The parts on this page (AxisTick, LegendItem, TooltipRow, Tooltip, ScaleLegend, Frame) are shared by every chart.',
      'To draw a chart the kit does not have, use the Frame part and put the drawing in its `children` slot.',
    ],
    dos: [
      'Keep it to about four lines. Split more into several small charts.',
      'Name the unit, in the label or on the axis.',
      'Dash a forecast or a comparison so it reads apart from real values.',
    ],
    donts: [
      "Don't use a line for categories with no order. Use a bar chart.",
      "Don't tell lines apart by color alone when the difference matters. Dash one or write its values.",
    ],
    states: [
      'hovered shows the tooltip, the cursor line and a larger dot on each line. The arrow keys show the same.',
      'A hidden series has `isHidden` on its legend item, and its line is gone from the plot.',
    ],
    a11y: [
      'The chart is a figure named by its label. Write the trend in `description`, which is read with the name.',
      'Every chart carries a data table for screen readers. `showTable` shows it on screen too.',
      'The drawing is one tab stop. The left and right arrow keys move through the categories.',
      'Each legend item is a toggle button. A hidden series has a hollow swatch and a grey label, so its state is not told by color alone.',
    ],
    props: [
      'series',
      'curveType',
      'hasDots',
      'connectNulls',
      'strokeWidth',
      'bands',
    ],
  },
});
