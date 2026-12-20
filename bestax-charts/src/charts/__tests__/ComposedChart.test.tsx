import { createRef, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { ReferenceArea } from 'recharts';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { ComposedChart, type ComposedChartProps } from '../ComposedChart';

const data = [
  { month: 'Jan', sales: 120, returns: 30, target: 100 },
  { month: 'Feb', sales: 150, returns: 20, target: 110 },
  { month: 'Mar', sales: 90, returns: 40, target: 120 },
];

const series: ComposedChartProps['series'] = [
  { name: 'sales', label: 'Sales', color: 'primary', type: 'bar' },
  { name: 'returns', label: 'Returns', color: 'warning', type: 'area' },
  { name: 'target', label: 'Target', color: 'danger', type: 'line' },
];

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<ComposedChartProps> = {}) =>
  render(
    <ComposedChart
      label="Sales against target"
      data={data}
      dataKey="month"
      series={series}
      width={600}
      height={300}
      {...props}
    />
  );

const bars = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('.recharts-bar-rectangle path')
  );

const areas = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('path.recharts-area-area')
  );

const areaEdges = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('path.recharts-area-curve')
  );

const lines = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('path.recharts-line-curve')
  );

const dots = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll('.recharts-line-dot, .recharts-area-dot')
  );

/** How many separate runs a path draws: one per `M` command. */
const runs = (path: SVGPathElement) =>
  (path.getAttribute('d') ?? '').split('M').length - 1;

/** Moves the keyboard into the chart and onto the category at `steps`. */
const focusCategory = async (container: HTMLElement, steps: number) => {
  const surface = container.querySelector<SVGSVGElement>(
    'svg.recharts-surface'
  );
  act(() => surface!.focus());
  for (let i = 0; i < steps; i += 1) {
    fireEvent.keyDown(surface!, { key: 'ArrowRight' });
  }
  await act(async () => {});
};

const tooltip = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.chart-tooltip');

const labelTexts = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.recharts-label-list text'));

describe('ComposedChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing named the same', () => {
      renderChart();
      expect(
        screen.getByRole('figure', { name: 'Sales against target' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('application', { name: 'Sales against target' })
      ).toBeInTheDocument();
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container } = renderChart({ showLabel: true });
      expect(container.querySelector('figcaption')).not.toHaveClass(
        'is-sr-only'
      );
    });

    it('describes the figure and the drawing with description', () => {
      const { container } = renderChart({
        description: 'Sales beat the target in January and February.',
      });
      const description = 'Sales beat the target in January and February.';
      expect(
        screen.getByRole('figure', { name: 'Sales against target' })
      ).toHaveAccessibleDescription(description);
      expect(
        screen.getByRole('application', { name: 'Sales against target' })
      ).toHaveAccessibleDescription(description);
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'sales', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'sales');
    });
  });

  describe('the data table', () => {
    it('lists every category and series, whatever it is drawn as', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Sales against target' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows).toHaveLength(4);
      expect(rows[0]).toHaveTextContent('monthSalesReturnsTarget');
      expect(rows[1]).toHaveTextContent('Jan12030100');
      expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent('Jan');
    });

    it('is shown with showTable, headed by the category axis title', () => {
      renderChart({ showTable: true, xAxisLabel: 'Month' });
      const table = screen.getByRole('table', { name: 'Sales against target' });
      expect(table.parentElement).toHaveClass('table-container');
      expect(table.closest('.is-sr-only')).toBeNull();
      expect(within(table).getAllByRole('columnheader')[0]).toHaveTextContent(
        'Month'
      );
    });

    it('heads the categories with the y axis title when vertical', () => {
      renderChart({ orientation: 'vertical', yAxisLabel: 'Month' });
      expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent('Month');
    });

    it('writes values with valueFormatter and unit', () => {
      renderChart({ valueFormatter: value => `$${value}`, unit: 'k' });
      expect(screen.getAllByRole('row')[1]).toHaveTextContent(
        'Jan$120k$30k$100k'
      );
    });

    it('writes values as the LocaleProvider locale writes numbers', () => {
      render(
        <LocaleProvider locale="de-DE">
          <ComposedChart
            label="Sales"
            data={[{ month: 'Jan', sales: 1234.5 }]}
            dataKey="month"
            series={[{ name: 'sales', type: 'bar' }]}
            width={600}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Jan1.234,5');
    });
  });

  describe('series types and colors', () => {
    it('draws each series as bars, an area or a line, in its color', () => {
      const { container } = renderChart();
      expect(bars(container)).toHaveLength(3);
      expect(bars(container)[0]).toHaveAttribute(
        'fill',
        'var(--bulma-primary)'
      );
      const [area] = areas(container);
      expect(area).toHaveAttribute('fill', 'var(--bulma-warning)');
      expect(area).toHaveAttribute('fill-opacity', '0.2');
      expect(areaEdges(container)[0]).toHaveAttribute(
        'stroke',
        'var(--bulma-warning)'
      );
      const [line] = lines(container);
      expect(line).toHaveAttribute('stroke', 'var(--bulma-danger)');
      expect(line).toHaveAttribute('stroke-width', '2');
    });

    it('draws a series as a line when it names no type', () => {
      const { container } = renderChart({
        series: [{ name: 'sales' }, { name: 'target' }],
      });
      expect(lines(container)).toHaveLength(2);
      expect(bars(container)).toHaveLength(0);
      expect(areas(container)).toHaveLength(0);
    });

    it('takes shades and CSS colors, and the palette when none is named', () => {
      const { container } = renderChart({
        series: [
          { name: 'sales', type: 'bar', color: 'danger-60' },
          { name: 'returns', type: 'area', color: '#123456' },
          { name: 'target' },
        ],
      });
      expect(bars(container)[0]).toHaveAttribute(
        'fill',
        'var(--bulma-danger-60)'
      );
      expect(areas(container)[0]).toHaveAttribute('fill', '#123456');
      // The third series names no color, so it takes the palette's third.
      expect(lines(container)[0]).toHaveAttribute(
        'stroke',
        'var(--bulma-info)'
      );
    });

    it('calls a series by its name when it has no label', () => {
      renderChart({ series: [{ name: 'sales' }] });
      expect(screen.getAllByRole('columnheader')[1]).toHaveTextContent('sales');
    });

    it('sets the areas’ opacity with fillOpacity and the strokes’ width with strokeWidth', () => {
      const { container } = renderChart({ fillOpacity: 0.5, strokeWidth: 3 });
      expect(areas(container)[0]).toHaveAttribute('fill-opacity', '0.5');
      expect(areaEdges(container)[0]).toHaveAttribute('stroke-width', '3');
      expect(lines(container)[0]).toHaveAttribute('stroke-width', '3');
    });

    it('dashes the lines and areas that ask for it', () => {
      const { container } = renderChart({
        series: [
          { name: 'sales', type: 'bar', strokeDasharray: '5 5' },
          { name: 'returns', type: 'area', strokeDasharray: '4 2' },
          { name: 'target', strokeDasharray: '5 5' },
        ],
      });
      expect(areaEdges(container)[0]).toHaveAttribute(
        'stroke-dasharray',
        '4 2'
      );
      expect(lines(container)[0]).toHaveAttribute('stroke-dasharray', '5 5');
      expect(bars(container)[0]).not.toHaveAttribute('stroke-dasharray');
    });

    it('stacks bars that share a stackId', () => {
      const { container } = renderChart({
        series: [
          { name: 'sales', type: 'bar', stackId: 'a' },
          { name: 'returns', type: 'bar', stackId: 'a' },
        ],
      });
      const all = bars(container);
      // Stacked bars of one category share an x position.
      expect(all[0].getAttribute('x')).toBe(all[3].getAttribute('x'));
    });

    it('stacks areas that share a stackId', () => {
      const { container, rerender } = renderChart({
        series: [
          { name: 'sales', type: 'area' },
          { name: 'returns', type: 'area' },
        ],
      });
      const top = () => areaEdges(container)[1].getAttribute('d');
      const apart = top();
      rerender(
        <ComposedChart
          label="Sales against target"
          data={data}
          dataKey="month"
          series={[
            { name: 'sales', type: 'area', stackId: 'a' },
            { name: 'returns', type: 'area', stackId: 'a' },
          ]}
          width={600}
          height={300}
        />
      );
      expect(top()).not.toBe(apart);
    });
  });

  describe('curves, dots and gaps', () => {
    it('curves lines and areas with monotone, unless a series names its own', () => {
      const { container } = renderChart({
        series: [
          { name: 'returns', type: 'area' },
          { name: 'target', curveType: 'linear' },
        ],
      });
      expect(areaEdges(container)[0].getAttribute('d')).toContain('C');
      expect(lines(container)[0].getAttribute('d')).not.toContain('C');
    });

    it('takes the chart’s curveType', () => {
      const { container } = renderChart({ curveType: 'linear' });
      expect(areaEdges(container)[0].getAttribute('d')).not.toContain('C');
      expect(lines(container)[0].getAttribute('d')).not.toContain('C');
    });

    it('draws dots on the lines only, and none with hasDots false', () => {
      const { container, rerender } = renderChart();
      const all = dots(container);
      expect(all).toHaveLength(3);
      expect(all[0]).toHaveClass('recharts-line-dot');
      expect(all[0]).toHaveAttribute('fill', 'var(--bulma-danger)');
      rerender(
        <ComposedChart
          label="Sales against target"
          data={data}
          dataKey="month"
          series={series}
          width={600}
          height={300}
          hasDots={false}
        />
      );
      expect(dots(container)).toHaveLength(0);
    });

    it('marks the focused point of each line and area', async () => {
      const { container } = renderChart();
      await focusCategory(container, 1);
      const fills = Array.from(
        container.querySelectorAll('.recharts-active-dot circle')
      ).map(circle => circle.getAttribute('fill'));
      expect(fills).toEqual(
        expect.arrayContaining(['var(--bulma-warning)', 'var(--bulma-danger)'])
      );
    });

    it('draws across a gap by default, and breaks there without connectNulls', () => {
      const gappy = [
        { month: 'Jan', target: 100, returns: 30 },
        { month: 'Feb', target: null, returns: null },
        { month: 'Mar', target: 120, returns: 40 },
        { month: 'Apr', target: 130, returns: 35 },
      ];
      const gappySeries: ComposedChartProps['series'] = [
        { name: 'returns', type: 'area' },
        { name: 'target' },
      ];
      const { container, rerender } = renderChart({
        data: gappy,
        series: gappySeries,
      });
      expect(runs(lines(container)[0])).toBe(1);
      expect(runs(areaEdges(container)[0])).toBe(1);
      rerender(
        <ComposedChart
          label="Sales against target"
          data={gappy}
          dataKey="month"
          series={gappySeries}
          width={600}
          height={300}
          connectNulls={false}
        />
      );
      expect(runs(lines(container)[0])).toBe(2);
      expect(runs(areaEdges(container)[0])).toBe(2);
    });
  });

  describe('layout, axes and marks', () => {
    it('lays the categories down the side when vertical', () => {
      const { container } = renderChart({ orientation: 'vertical' });
      const labels = Array.from(
        container.querySelectorAll(
          '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
        )
      ).map(tick => tick.textContent);
      expect(labels).toEqual(['Jan', 'Feb', 'Mar']);
      expect(bars(container)).toHaveLength(3);
    });

    it('draws a right axis for the series that name it', () => {
      const { container } = renderChart({
        hasRightYAxis: true,
        series: [series[0], { ...series[2], yAxisId: 'right' }],
      });
      expect(container.querySelectorAll('.recharts-yAxis')).toHaveLength(2);
      expect(lines(container)).toHaveLength(1);
    });

    it('draws reference lines and grid lines', () => {
      const { container } = renderChart({
        grid: 'none',
        referenceLines: [{ y: 100, label: 'Goal' }],
      });
      expect(container.querySelector('.recharts-cartesian-grid')).toBeNull();
      expect(container).toHaveTextContent('Goal');
    });

    it('writes each value beside its mark with showLabels', () => {
      const { container } = renderChart({ showLabels: true });
      const texts = labelTexts(container);
      expect(texts).toHaveLength(9);
      expect(texts.map(text => text.textContent)).toEqual(
        expect.arrayContaining(['120', '30', '100'])
      );
    });

    it('writes a stacked bar’s value inside it', () => {
      const { container } = renderChart({
        showLabels: true,
        series: [{ name: 'sales', type: 'bar', stackId: 'a' }],
      });
      const [first] = labelTexts(container);
      const [bar] = bars(container);
      const top = Number(bar.getAttribute('y'));
      const bottom = top + Number(bar.getAttribute('height'));
      const y = Number(first.getAttribute('y'));
      expect(y).toBeGreaterThan(top);
      expect(y).toBeLessThan(bottom);
    });

    it('writes each value right of its mark when vertical', () => {
      const { container } = renderChart({
        showLabels: true,
        orientation: 'vertical',
      });
      const anchors = labelTexts(container).map(text =>
        text.getAttribute('text-anchor')
      );
      expect(anchors).toHaveLength(9);
      expect(new Set(anchors)).toEqual(new Set(['start']));
    });

    it('passes the part props and chartProps through, and draws its children', () => {
      const { container } = renderChart({
        barProps: { className: 'my-bar' },
        lineProps: { className: 'my-line' },
        areaProps: { className: 'my-area' },
        chartProps: { className: 'my-chart' },
        children: <ReferenceArea y1={0} y2={50} className="my-band" />,
      });
      for (const name of ['my-bar', 'my-line', 'my-area', 'my-chart']) {
        expect(container.querySelector(`.${name}`)).not.toBeNull();
      }
      expect(container.querySelector('.my-band')).not.toBeNull();
    });
  });

  describe('the tooltip', () => {
    it('shows the category and each series value under the keyboard focus', async () => {
      const { container } = renderChart({ unit: ' units' });
      await focusCategory(container, 1);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('Feb');
      expect(box).toHaveTextContent('Sales150 units');
      expect(box).toHaveTextContent('Returns20 units');
      expect(box).toHaveTextContent('Target110 units');
    });

    it('marks the focused category with a line', async () => {
      const { container } = renderChart();
      await focusCategory(container, 1);
      expect(
        container
          .querySelector('.recharts-tooltip-cursor')!
          .getAttribute('stroke')
      ).toContain('--bulma-chart-axis-color');
    });

    it('leaves out a hidden series', async () => {
      const { container } = renderChart({ defaultHiddenSeries: ['returns'] });
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Sales');
      expect(tooltip(container)).not.toHaveTextContent('Returns');
    });

    it('is not drawn with hasTooltip false', async () => {
      const { container } = renderChart({ hasTooltip: false });
      await focusCategory(container, 1);
      expect(tooltip(container)).toBeNull();
    });

    it('passes tooltipProps through', async () => {
      const { container } = renderChart({
        tooltipProps: { content: () => <p className="custom-tip">mine</p> },
      });
      await focusCategory(container, 1);
      expect(container.querySelector('.custom-tip')).toHaveTextContent('mine');
    });
  });

  describe('the legend', () => {
    it('is drawn below with hasLegend, a toggle per series', () => {
      const { container } = renderChart({ hasLegend: true });
      const legend = container.querySelector('.chart-legend')!;
      expect(legend.previousElementSibling).toHaveClass('chart-plot');
      const buttons = within(legend as HTMLElement).getAllByRole('button');
      expect(buttons.map(button => button.textContent)).toEqual([
        'Sales',
        'Returns',
        'Target',
      ]);
    });

    it('is drawn above with legendPosition top', () => {
      const { container } = renderChart({
        hasLegend: true,
        legendPosition: 'top',
      });
      expect(
        container.querySelector('.chart-legend')!.nextElementSibling
      ).toHaveClass('chart-plot');
    });

    it('hides and shows bars, areas and lines, and reports it', async () => {
      const user = userEvent.setup();
      const onHiddenSeriesChange = vi.fn();
      const { container } = renderChart({
        hasLegend: true,
        onHiddenSeriesChange,
      });
      for (const name of ['Sales', 'Returns', 'Target']) {
        await user.click(screen.getByRole('button', { name }));
      }
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith([
        'sales',
        'returns',
        'target',
      ]);
      expect(bars(container)).toHaveLength(0);
      expect(areas(container)).toHaveLength(0);
      expect(lines(container)).toHaveLength(0);
      // Hidden series stay in the data table: it's the data.
      expect(screen.getAllByRole('columnheader')).toHaveLength(4);
      await user.click(screen.getByRole('button', { name: 'Sales' }));
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith([
        'returns',
        'target',
      ]);
      expect(bars(container)).toHaveLength(3);
    });

    it('starts from defaultHiddenSeries', () => {
      const { container } = renderChart({
        hasLegend: true,
        defaultHiddenSeries: ['target'],
      });
      expect(screen.getByRole('button', { name: 'Target' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      expect(lines(container)).toHaveLength(0);
    });

    it('follows hiddenSeries when the caller holds it', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [hidden, setHidden] = useState<string[]>(['sales']);
        return (
          <>
            <ComposedChart
              label="Sales against target"
              data={data}
              dataKey="month"
              series={series}
              width={600}
              height={300}
              hasLegend
              hiddenSeries={hidden}
              onHiddenSeriesChange={setHidden}
            />
            <output>{hidden.join(',')}</output>
          </>
        );
      }
      render(<Controlled />);
      await user.click(screen.getByRole('button', { name: 'Target' }));
      expect(screen.getByRole('status')).toHaveTextContent('sales,target');
    });
  });

  describe('the right axis’ format', () => {
    // The bars and the line are drawn against the right axis, written as a
    // share; the area keeps the left.
    const rightSeries: ComposedChartProps['series'] = [
      { ...series[0], yAxisId: 'right' },
      series[1],
      { ...series[2], yAxisId: 'right' },
    ];
    const formats: Partial<ComposedChartProps> = {
      hasRightYAxis: true,
      series: rightSeries,
      unit: ' units',
      rightValueFormatter: value => value.toFixed(1),
      rightUnit: '%',
    };

    /** One value axis' tick text: Recharts anchors the right's at its start. */
    const ticks = (container: HTMLElement, side: 'left' | 'right') =>
      Array.from(
        container.querySelectorAll(
          '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
        )
      )
        .filter(
          tick =>
            (tick.getAttribute('text-anchor') === 'start') ===
            (side === 'right')
        )
        .map(tick => tick.textContent);

    const firstRow = () =>
      within(screen.getAllByRole('row')[1])
        .getAllByRole('cell')
        .map(cell => cell.textContent);

    it('writes the right-axis series with rightValueFormatter and rightUnit in the data table', () => {
      renderChart(formats);
      expect(firstRow()).toEqual(['120.0%', '30 units', '100.0%']);
    });

    it('writes them so in the tooltip', async () => {
      const { container } = renderChart(formats);
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Sales150.0%');
      expect(tooltip(container)).toHaveTextContent('Returns20 units');
      expect(tooltip(container)).toHaveTextContent('Target110.0%');
    });

    it('writes them so on the labels of bars, areas and lines', () => {
      const { container } = renderChart({ ...formats, showLabels: true });
      expect(labelTexts(container).map(text => text.textContent)).toEqual([
        '120.0%',
        '150.0%',
        '90.0%',
        '30 units',
        '20 units',
        '40 units',
        '100.0%',
        '110.0%',
        '120.0%',
      ]);
    });

    it('measures a right-axis label as it’s written, to tell whether it fits', () => {
      const { container } = renderChart({
        ...formats,
        rightUnit: ' per cent of all sales',
        showLabels: true,
      });
      // The bars' and the line's labels, on the right and much wider than the
      // area's, have no room in their categories, while the table keeps them.
      expect(labelTexts(container).map(text => text.textContent)).toEqual([
        '30 units',
        '20 units',
        '40 units',
      ]);
      expect(firstRow()).toEqual([
        '120.0 per cent of all sales',
        '30 units',
        '100.0 per cent of all sales',
      ]);
    });

    it('writes the right axis’ ticks with them, and the left’s with the chart’s own', () => {
      const { container } = renderChart(formats);
      expect(ticks(container, 'right')).not.toHaveLength(0);
      expect(ticks(container, 'left')).not.toHaveLength(0);
      for (const tick of ticks(container, 'right')) {
        expect(tick).toMatch(/^\d+\.\d%$/);
      }
      for (const tick of ticks(container, 'left')) {
        expect(tick).toMatch(/^\d+ units$/);
      }
    });

    it('lets a tickFormatter in rightYAxisProps write the right axis’ ticks', () => {
      const { container } = renderChart({
        ...formats,
        rightYAxisProps: { tickFormatter: value => `r${value}` },
      });
      expect(ticks(container, 'right')).not.toHaveLength(0);
      for (const tick of ticks(container, 'right')) {
        expect(tick).toMatch(/^r\d+$/);
      }
    });

    it('falls back to valueFormatter and unit', () => {
      renderChart({
        hasRightYAxis: true,
        series: rightSeries,
        valueFormatter: value => `$${value}`,
        unit: 'k',
      });
      expect(firstRow()).toEqual(['$120k', '$30k', '$100k']);
    });

    it('writes no unit on the right with an empty rightUnit', () => {
      renderChart({
        ...formats,
        rightValueFormatter: undefined,
        rightUnit: '',
      });
      expect(firstRow()).toEqual(['120', '30 units', '100']);
    });

    it('is not used while no right axis is drawn', () => {
      for (const props of [
        { hasRightYAxis: false },
        { orientation: 'vertical' as const },
      ]) {
        const { unmount } = renderChart({ ...formats, ...props });
        expect(firstRow()).toEqual(['120 units', '30 units', '100 units']);
        unmount();
      }
    });
  });

  describe('the arrow keys in a vertical chart', () => {
    /** The category the tooltip shows on focus, then after each key. */
    const titlesFor = async (container: HTMLElement, keys: string[]) => {
      const surface = container.querySelector<SVGSVGElement>(
        'svg.recharts-surface'
      )!;
      act(() => surface.focus());
      await act(async () => {});
      const title = () =>
        tooltip(container)?.querySelector('.chart-tooltip-title')?.textContent;
      const titles = [title()];
      for (const key of keys) {
        fireEvent.keyDown(surface, { key });
        await act(async () => {});
        titles.push(title());
      }
      return titles;
    };

    it('step down the categories on ArrowDown and ArrowRight, and up on ArrowUp and ArrowLeft', async () => {
      const { container } = renderChart({ orientation: 'vertical' });
      expect(
        await titlesFor(container, [
          'ArrowDown',
          'ArrowRight',
          'ArrowUp',
          'ArrowLeft',
        ])
      ).toEqual(['Jan', 'Feb', 'Mar', 'Feb', 'Jan']);
    });
  });

  describe('a reference line on the right axis', () => {
    // The two axes scaled apart, so a line drawn against the wrong one lies
    // elsewhere: 100 is a quarter of the way up the left and halfway up the
    // right.
    const axes: Partial<ComposedChartProps> = {
      hasRightYAxis: true,
      series: [series[0], series[1], { ...series[2], yAxisId: 'right' }],
      yAxisProps: { domain: [0, 400] },
      rightYAxisProps: { domain: [0, 200] },
    };

    /** Where one value axis' tick for `text` sits: the right's anchor at their start. */
    const tickY = (
      container: HTMLElement,
      side: 'left' | 'right',
      text: string
    ) =>
      Number(
        Array.from(
          container.querySelectorAll(
            '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
          )
        )
          .find(
            tick =>
              tick.textContent === text &&
              (tick.getAttribute('text-anchor') === 'start') ===
                (side === 'right')
          )!
          .getAttribute('y')
      );

    const lineY = (container: HTMLElement) =>
      Number(
        container
          .querySelector('.recharts-reference-line-line')!
          .getAttribute('y1')
      );

    it('draws a line with yAxisId right against the right axis', () => {
      const { container } = renderChart({
        ...axes,
        referenceLines: [{ y: 100, label: 'Goal', yAxisId: 'right' }],
      });
      expect(lineY(container)).toBeCloseTo(tickY(container, 'right', '100'));
      expect(lineY(container)).not.toBeCloseTo(tickY(container, 'left', '100'));
      expect(container).toHaveTextContent('Goal');
    });

    it.each([undefined, 'left' as const])(
      'draws a line with yAxisId %s against the left axis',
      yAxisId => {
        const { container } = renderChart({
          ...axes,
          referenceLines: [{ y: 100, yAxisId }],
        });
        expect(lineY(container)).toBeCloseTo(tickY(container, 'left', '100'));
      }
    );

    it('draws it against the left axis while no right axis is drawn', () => {
      const { container } = renderChart({
        ...axes,
        hasRightYAxis: false,
        referenceLines: [{ y: 100, yAxisId: 'right' }],
      });
      expect(lineY(container)).toBeCloseTo(tickY(container, 'left', '100'));
    });

    it('draws it at its y on the bottom value axis of a vertical chart', () => {
      const { container } = renderChart({
        ...axes,
        orientation: 'vertical',
        yAxisProps: undefined,
        rightYAxisProps: undefined,
        xAxisProps: { domain: [0, 400] },
        referenceLines: [{ y: 100, yAxisId: 'right' }],
      });
      const tick = Array.from(
        container.querySelectorAll(
          '.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value'
        )
      ).find(text => text.textContent === '100')!;
      expect(
        Number(
          container
            .querySelector('.recharts-reference-line-line')!
            .getAttribute('x1')
        )
      ).toBeCloseTo(Number(tick.getAttribute('x')));
    });
  });

  describe('keys with dots', () => {
    it('reads nested values in the table, the tooltip and the labels, as the marks do', async () => {
      const { container } = renderChart({
        data: [
          { period: { month: 'Jan' }, sales: { total: 120, target: 100 } },
          // A row with the dotted keys itself is read by them.
          {
            'period.month': 'Feb',
            'sales.total': 150,
            sales: { total: 1, target: 110 },
          },
        ],
        dataKey: 'period.month',
        series: [
          { name: 'sales.total', label: 'Sales', type: 'bar' },
          { name: 'sales.target', label: 'Target', type: 'line' },
        ],
        showLabels: true,
      });
      expect(labelTexts(container).map(text => text.textContent)).toEqual([
        '120',
        '150',
        '100',
        '110',
      ]);
      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Jan120100');
      expect(rows[2]).toHaveTextContent('Feb150110');
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('FebSales150Target110');
    });
  });

  describe('value labels with no room', () => {
    const labelTexts = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.recharts-label-list text')).map(
        text => text.textContent
      );
    // Six categories: a short value and a long one by turns, in each series.
    const alternating = Array.from({ length: 6 }, (_, index) => ({
      step: `Step ${index + 1}`,
      sales: index % 2 ? 123456 : 5,
      target: index % 2 ? 654321 : 7,
    }));
    const barAndLine: ComposedChartProps['series'] = [
      { name: 'sales', label: 'Sales', type: 'bar' },
      { name: 'target', label: 'Target', type: 'line' },
    ];

    it('leaves out a bar’s or a point’s value wider than its category, and keeps the rest', () => {
      const chart = (width: number) => (
        <ComposedChart
          label="Steps"
          data={alternating}
          dataKey="step"
          series={barAndLine}
          showLabels
          width={width}
          height={300}
        />
      );
      const { container, rerender } = render(chart(260));
      expect(labelTexts(container)).toEqual(['5', '5', '5', '7', '7', '7']);
      rerender(chart(1000));
      expect(labelTexts(container)).toHaveLength(12);
    });

    it('writes a stacked bar’s label inside its slice, where it fits, whatever stacks it', () => {
      const positions = (container: HTMLElement) =>
        Array.from(container.querySelectorAll('.recharts-label-list text')).map(
          text => [
            text.textContent,
            text.getAttribute('x'),
            text.getAttribute('y'),
          ]
        );
      const twoBars: ComposedChartProps['series'] = [
        { name: 'sales', label: 'Sales', type: 'bar', stackId: 'all' },
        { name: 'returns', label: 'Returns', type: 'bar', stackId: 'all' },
      ];
      const months = [
        { month: 'Jan', sales: 1000, returns: 1 },
        { month: 'Feb', sales: 600, returns: 400 },
      ];
      const chart = (props: Partial<ComposedChartProps>) => (
        <ComposedChart
          label="Sales and returns"
          data={months}
          dataKey="month"
          series={twoBars}
          showLabels
          width={600}
          height={300}
          {...props}
        />
      );
      const { container, rerender } = render(chart({}));
      const byOwnId = positions(container);
      // The slice too thin for its "1" leaves it out.
      expect(labelTexts(container)).toEqual(['1,000', '600', '400']);
      rerender(
        chart({
          series: twoBars.map(({ stackId: _stackId, ...item }) => item),
          barProps: { stackId: 0 },
        })
      );
      expect(positions(container)).toEqual(byOwnId);
    });
  });

  describe('value label colors', () => {
    /** The chart's text color, which the axis ticks take. */
    const textColor = 'var(--bulma-chart-text-color, var(--bulma-text-weak))';
    /** Each series' labels' colors, a list per series, in order. */
    const labelFills = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.recharts-label-list')).map(list =>
        Array.from(list.querySelectorAll('text')).map(text =>
          text.getAttribute('fill')
        )
      );
    const months = [
      { month: 'Jan', dark: 30, light: 30, danger: 30, trend: 80 },
      { month: 'Feb', dark: 25, light: 25, danger: 25, trend: 70 },
    ];
    // A dark grey and a light grey stacked, a palette color in no stack, and
    // a line.
    const mixed: ComposedChartProps['series'] = [
      {
        name: 'dark',
        label: 'Dark',
        color: 'grey-dark',
        type: 'bar',
        stackId: 'greys',
      },
      {
        name: 'light',
        label: 'Light',
        color: 'grey-light',
        type: 'bar',
        stackId: 'greys',
      },
      { name: 'danger', label: 'Danger', color: 'danger', type: 'bar' },
      { name: 'trend', label: 'Trend', color: 'link', type: 'line' },
    ];
    const chart = (props: Partial<ComposedChartProps> = {}) => (
      <ComposedChart
        label="Months"
        data={months}
        dataKey="month"
        series={mixed}
        showLabels
        width={800}
        height={300}
        {...props}
      />
    );

    it.each(['horizontal', 'vertical'] as const)(
      'writes a stacked bar’s labels, laid out %s, in a color readable on its series’, and the rest in the text color',
      orientation => {
        const { container } = render(chart({ orientation }));
        // A dark fill takes light text and a light fill dark text. A bar in
        // no stack and a line write beside their marks.
        expect(labelFills(container)).toEqual([
          ['var(--bulma-white)', 'var(--bulma-white)'],
          ['var(--bulma-black)', 'var(--bulma-black)'],
          [textColor, textColor],
          [textColor, textColor],
        ]);
      }
    );

    it('colors them by the stack barProps names, a palette color by its invert and a default by its own', () => {
      const { container } = render(
        chart({
          series: [
            { name: 'danger', label: 'Danger', color: 'danger', type: 'bar' },
            { name: 'dark', label: 'No color', type: 'bar' },
          ],
          barProps: { stackId: 'all' },
        })
      );
      // The second series names no color, so it takes the second default,
      // link.
      expect(labelFills(container)).toEqual([
        ['var(--bulma-danger-invert)', 'var(--bulma-danger-invert)'],
        ['var(--bulma-link-invert)', 'var(--bulma-link-invert)'],
      ]);
    });

    it('keeps the chart’s text color inside a bar of a CSS color, or one barProps paints', () => {
      const { container, rerender } = render(
        chart({
          series: [
            {
              name: 'dark',
              label: 'Dark',
              color: '#363636',
              type: 'bar',
              stackId: 'all',
            },
            {
              name: 'light',
              label: 'Light',
              color: 'var(--bulma-grey-light)',
              type: 'bar',
              stackId: 'all',
            },
          ],
        })
      );
      expect(labelFills(container)).toEqual([
        [textColor, textColor],
        [textColor, textColor],
      ]);
      for (const paint of [{ fill: '#ffdd57' }, { fillOpacity: 0.3 }]) {
        rerender(chart({ barProps: paint }));
        expect(labelFills(container)).toEqual(
          mixed.map(() => [textColor, textColor])
        );
      }
    });
  });

  describe('sizing and rendering', () => {
    it('follows its container with a percentage width', () => {
      const { container } = render(
        <ComposedChart
          label="Sales"
          data={data}
          dataKey="month"
          series={series}
        />
      );
      expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
      expect(screen.getByRole('table', { name: 'Sales' })).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <ComposedChart
          label="Sales"
          data={data}
          dataKey="month"
          series={series}
          width={600}
          height={300}
        />
      );
      expect(html).toContain('<figure');
      expect(html).toContain('<table');
    });

    it('prefixes its classes under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <ComposedChart
            label="Sales"
            data={data}
            dataKey="month"
            series={series}
            width={600}
            height={300}
            hasLegend
            mb="2"
          />
        </ConfigProvider>
      );
      expect(screen.getByRole('figure')).toHaveClass(
        'bestax-chart',
        'bestax-mb-2'
      );
      expect(screen.getByRole('table')).toHaveClass('bestax-table');
      expect(screen.getByRole('table').parentElement).toHaveClass(
        'bestax-is-sr-only'
      );
      expect(screen.getByRole('button', { name: 'Sales' })).toHaveClass(
        'bestax-button',
        'bestax-is-ghost'
      );
      expect(container.querySelector('.chart')).toBeNull();
    });
  });
});
