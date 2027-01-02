import { createRef, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { Area, ReferenceArea } from 'recharts';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { LineChart, type LineChartProps } from '../LineChart';

const data = [
  { month: 'Jan', desktop: 120, mobile: 90 },
  { month: 'Feb', desktop: 150, mobile: 60 },
  { month: 'Mar', desktop: 90, mobile: 110 },
];

const series: LineChartProps['series'] = [
  { name: 'desktop', label: 'Desktop', color: 'primary' },
  { name: 'mobile', label: 'Mobile', color: 'info' },
];

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<LineChartProps> = {}) =>
  render(
    <LineChart
      label="Monthly visitors"
      data={data}
      dataKey="month"
      series={series}
      width={600}
      height={300}
      {...props}
    />
  );

const lines = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('path.recharts-line-curve')
  );

const dots = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGCircleElement>('.recharts-line-dot')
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

describe('LineChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing named the same', () => {
      renderChart();
      expect(
        screen.getByRole('figure', { name: 'Monthly visitors' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('application', { name: 'Monthly visitors' })
      ).toBeInTheDocument();
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container, rerender } = renderChart();
      expect(container.querySelector('figcaption')).toHaveClass('is-sr-only');
      rerender(
        <LineChart
          label="Monthly visitors"
          data={data}
          dataKey="month"
          series={series}
          width={600}
          height={300}
          showLabel
        />
      );
      expect(container.querySelector('figcaption')).not.toHaveClass(
        'is-sr-only'
      );
    });

    it('describes the figure and the drawing with description', () => {
      const { container } = renderChart({
        description: 'Mobile passed desktop in March.',
      });
      expect(
        screen.getByRole('figure', { name: 'Monthly visitors' })
      ).toHaveAccessibleDescription('Mobile passed desktop in March.');
      expect(
        screen.getByRole('application', { name: 'Monthly visitors' })
      ).toHaveAccessibleDescription('Mobile passed desktop in March.');
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'visits', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'visits');
    });
  });

  describe('the data table', () => {
    it('lists every category and series, hidden on screen', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Monthly visitors' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows).toHaveLength(4);
      expect(rows[0]).toHaveTextContent('monthDesktopMobile');
      expect(rows[1]).toHaveTextContent('Jan12090');
      expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent('Jan');
    });

    it('is shown with showTable, headed by the category axis title', () => {
      renderChart({ showTable: true, xAxisLabel: 'Month' });
      const table = screen.getByRole('table', { name: 'Monthly visitors' });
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
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Jan$120k$90k');
    });

    it('writes values as the LocaleProvider locale writes numbers', () => {
      render(
        <LocaleProvider locale="de-DE">
          <LineChart
            label="Visitors"
            data={[{ month: 'Jan', desktop: 1234.5 }]}
            dataKey="month"
            series={[{ name: 'desktop' }]}
            width={600}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Jan1.234,5');
    });

    it('writes a gap in the data as an empty cell', () => {
      renderChart({
        data: [{ month: 'Jan', desktop: null, mobile: 'n/a' }],
      });
      const cells = screen.getAllByRole('cell');
      expect(cells[0]).toHaveTextContent('');
      expect(cells[1]).toHaveTextContent('n/a');
    });
  });

  describe('series and colors', () => {
    it('draws a line per series in its color, two pixels thick', () => {
      const { container } = renderChart();
      const paths = lines(container);
      expect(paths).toHaveLength(2);
      expect(paths[0]).toHaveAttribute('stroke', 'var(--bulma-primary)');
      expect(paths[0]).toHaveAttribute('stroke-width', '2');
      expect(paths[1]).toHaveAttribute('stroke', 'var(--bulma-info)');
    });

    it('takes shades and CSS colors, and the palette when none is named', () => {
      const { container } = renderChart({
        series: [
          { name: 'desktop', color: 'danger-60' },
          { name: 'mobile', color: '#123456' },
          { name: 'desktop' },
        ],
      });
      expect(lines(container).map(path => path.getAttribute('stroke'))).toEqual(
        ['var(--bulma-danger-60)', '#123456', 'var(--bulma-info)']
      );
    });

    it('calls a series by its name when it has no label', () => {
      renderChart({ series: [{ name: 'desktop' }] });
      expect(screen.getAllByRole('columnheader')[1]).toHaveTextContent(
        'desktop'
      );
    });

    it('draws thicker lines with strokeWidth', () => {
      const { container } = renderChart({ strokeWidth: 4 });
      expect(lines(container)[0]).toHaveAttribute('stroke-width', '4');
    });

    it('dashes a series with strokeDasharray, its dots drawn solid', () => {
      const { container } = renderChart({
        series: [{ ...series[0], strokeDasharray: '5 5' }, series[1]],
      });
      const paths = lines(container);
      expect(paths[0]).toHaveAttribute('stroke-dasharray', '5 5');
      expect(paths[1]).not.toHaveAttribute('stroke-dasharray');
      expect(dots(container)[0]).toHaveAttribute('stroke-dasharray', 'none');
    });
  });

  describe('curves', () => {
    it('curves the lines with monotone by default', () => {
      const { container } = renderChart();
      expect(lines(container)[0].getAttribute('d')).toContain('C');
    });

    it('draws straight lines with curveType linear', () => {
      const { container } = renderChart({ curveType: 'linear' });
      const d = lines(container)[0].getAttribute('d')!;
      expect(d).not.toContain('C');
      expect(d.match(/L/g)).toHaveLength(2);
    });

    it('takes a series own curveType over the chart’s', () => {
      const { container } = renderChart({
        curveType: 'linear',
        series: [{ ...series[0], curveType: 'step' }, series[1]],
      });
      const [step, straight] = lines(container).map(
        path => path.getAttribute('d')!.match(/L/g)!.length
      );
      // A step adds a corner between each pair of points.
      expect(step).toBeGreaterThan(straight);
    });
  });

  describe('dots and gaps', () => {
    it('draws a dot on every point, in its series color', () => {
      const { container } = renderChart();
      const all = dots(container);
      expect(all).toHaveLength(6);
      expect(all[0]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(all[0].getAttribute('stroke')).toContain(
        '--bulma-chart-stroke-color'
      );
    });

    it('draws no dots with hasDots false, but still marks the focused point', async () => {
      const { container } = renderChart({ hasDots: false });
      expect(dots(container)).toHaveLength(0);
      await focusCategory(container, 1);
      const active = container.querySelectorAll('.recharts-active-dot circle');
      expect(active).toHaveLength(2);
      expect(active[0]).toHaveAttribute('r', '5');
    });

    it('draws across a gap by default, and breaks there without connectNulls', () => {
      const gappy = [
        { month: 'Jan', desktop: 120 },
        { month: 'Feb', desktop: null },
        { month: 'Mar', desktop: 90 },
        { month: 'Apr', desktop: 100 },
      ];
      const { container, rerender } = renderChart({
        data: gappy,
        series: [{ name: 'desktop' }],
      });
      expect(runs(lines(container)[0])).toBe(1);
      rerender(
        <LineChart
          label="Monthly visitors"
          data={gappy}
          dataKey="month"
          series={[{ name: 'desktop' }]}
          width={600}
          height={300}
          connectNulls={false}
        />
      );
      expect(runs(lines(container)[0])).toBe(2);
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
    });

    it('draws both sets of grid lines with grid both', () => {
      const { container } = renderChart({ grid: 'both' });
      expect(
        container.querySelector('.recharts-cartesian-grid-vertical')
      ).not.toBeNull();
      expect(
        container.querySelector('.recharts-cartesian-grid-horizontal')
      ).not.toBeNull();
    });

    it('draws a right axis for the series that name it', () => {
      const { container } = renderChart({
        hasRightYAxis: true,
        rightYAxisLabel: 'Mobile',
        series: [series[0], { ...series[1], yAxisId: 'right' }],
      });
      expect(container.querySelectorAll('.recharts-yAxis')).toHaveLength(2);
      expect(lines(container)).toHaveLength(2);
      expect(container).toHaveTextContent('Mobile');
    });

    it('draws reference lines', () => {
      const { container } = renderChart({
        referenceLines: [{ y: 100, label: 'Target', color: 'danger' }],
      });
      expect(
        container.querySelector('.recharts-reference-line-line')
      ).toHaveAttribute('stroke', 'var(--bulma-danger)');
      expect(container).toHaveTextContent('Target');
    });

    it('drops a reference line outside the axis unless its ifOverflow says otherwise', () => {
      const referenceLines = (
        ifOverflow?: NonNullable<
          LineChartProps['referenceLines']
        >[number]['ifOverflow']
      ) => [{ y: 400, label: 'Goal', ifOverflow }];
      const yTicks = (container: HTMLElement) =>
        Array.from(
          container.querySelectorAll(
            '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
          )
        ).map(tick => Number(tick.textContent));
      const drawn = (props: Partial<LineChartProps>) => {
        const { container, unmount } = renderChart(props);
        const result = {
          lines: container.querySelectorAll('.recharts-reference-line-line')
            .length,
          top: Math.max(...yTicks(container)),
        };
        unmount();
        return result;
      };
      // The values reach 150, so the axis stops short of 400.
      const plain = drawn({ referenceLines: referenceLines() });
      expect(plain.lines).toBe(0);
      expect(plain.top).toBeLessThan(400);
      expect(drawn({ referenceLines: referenceLines('discard') })).toEqual(
        plain
      );
      // The axis grows to reach the line.
      const extended = drawn({
        referenceLines: referenceLines('extendDomain'),
      });
      expect(extended.lines).toBe(1);
      expect(extended.top).toBeGreaterThanOrEqual(400);
      // The line is drawn where it falls, and the axis stays as it was.
      expect(drawn({ referenceLines: referenceLines('visible') })).toEqual({
        lines: 1,
        top: plain.top,
      });
    });

    it('writes a reference line’s label at its labelPosition', () => {
      const labelOf = (props: Partial<LineChartProps>) => {
        const { container, unmount } = renderChart(props);
        const line = container.querySelector('.recharts-reference-line-line')!;
        // Recharts draws the label in a layer of its own, above the marks.
        const text = Array.from(
          container.querySelectorAll('.recharts-label')
        ).find(label => label.textContent === 'Target')!;
        const at = {
          lineY: Number(line.getAttribute('y1')),
          textY: Number(text.getAttribute('y')),
          anchor: text.getAttribute('text-anchor'),
        };
        unmount();
        return at;
      };
      // Without one, it hangs under the line at its right end.
      const end = labelOf({ referenceLines: [{ y: 100, label: 'Target' }] });
      expect(end.anchor).toBe('end');
      expect(end.textY).toBeGreaterThan(end.lineY);
      // insideBottomLeft stands it on the line at its left end.
      const start = labelOf({
        referenceLines: [
          { y: 100, label: 'Target', labelPosition: 'insideBottomLeft' },
        ],
      });
      expect(start.anchor).toBe('start');
      expect(start.textY).toBeLessThan(start.lineY);
    });

    it('writes each value above its point with showLabels', () => {
      const { container } = renderChart({ showLabels: true });
      const texts = labelTexts(container);
      expect(texts.map(text => text.textContent)).toEqual([
        '120',
        '150',
        '90',
        '90',
        '60',
        '110',
      ]);
      expect(texts[0]).toHaveAttribute('text-anchor', 'middle');
    });

    it('writes each value right of its point when vertical', () => {
      const { container } = renderChart({
        showLabels: true,
        orientation: 'vertical',
        valueFormatter: value => `${value} visits`,
      });
      const texts = labelTexts(container);
      expect(texts).toHaveLength(6);
      expect(texts[0]).toHaveAttribute('text-anchor', 'start');
      expect(texts[0]).toHaveTextContent('120 visits');
    });

    it('writes no values without showLabels', () => {
      const { container } = renderChart();
      expect(labelTexts(container)).toHaveLength(0);
    });

    it('passes lineProps and chartProps through, and draws its children', () => {
      const { container } = renderChart({
        lineProps: { className: 'my-line' },
        chartProps: { className: 'my-chart' },
        children: <ReferenceArea y1={0} y2={50} className="my-area" />,
      });
      expect(container.querySelectorAll('.my-line')).not.toHaveLength(0);
      expect(container.querySelector('.my-chart')).not.toBeNull();
      expect(container.querySelector('.my-area')).not.toBeNull();
    });

    it('lets lineProps override the chart’s own', () => {
      const { container } = renderChart({ lineProps: { dot: false } });
      expect(dots(container)).toHaveLength(0);
    });
  });

  describe('the tooltip', () => {
    it('shows the category and each series value under the keyboard focus', async () => {
      const { container } = renderChart({ unit: ' visits' });
      await focusCategory(container, 1);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('Feb');
      expect(box).toHaveTextContent('Desktop150 visits');
      expect(box).toHaveTextContent('Mobile60 visits');
    });

    it('formats the tooltip heading with tooltipProps.labelFormatter', async () => {
      const { container } = renderChart({
        data: [
          { recall: 0, desktop: 120, mobile: 90 },
          { recall: 0.5, desktop: 150, mobile: 60 },
          { recall: 1, desktop: 90, mobile: 110 },
        ],
        dataKey: 'recall',
        xAxisProps: {
          type: 'number',
          tickFormatter: v => `${Number(v) * 100}%`,
        },
        tooltipProps: {
          labelFormatter: v => `Recall ${Number(v) * 100}%`,
        },
      });
      await focusCategory(container, 1);
      expect(
        tooltip(container)!.querySelector('.chart-tooltip-title')
      ).toHaveTextContent('Recall 50%');
    });

    it('marks the focused category with a line, not a band', async () => {
      const { container } = renderChart();
      await focusCategory(container, 1);
      const cursor = container.querySelector('.recharts-tooltip-cursor')!;
      expect(cursor.tagName.toLowerCase()).toBe('path');
      expect(cursor.getAttribute('stroke')).toContain(
        '--bulma-chart-axis-color'
      );
    });

    it('leaves out a hidden series', async () => {
      const { container } = renderChart({ defaultHiddenSeries: ['mobile'] });
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Desktop');
      expect(tooltip(container)).not.toHaveTextContent('Mobile');
    });

    it('is no wider than the room from the plot’s left edge to the chart’s right one', async () => {
      const { container } = renderChart({ width: 300 });
      await focusCategory(container, 1);
      // Recharts starts a box too wide for the plot at the plot's left edge.
      const plotLeft = Number(
        container.querySelector('clipPath rect')!.getAttribute('x')
      );
      expect(plotLeft).toBeGreaterThan(0);
      const box = tooltip(container)!;
      expect(box.style.maxWidth).toBe(`${300 - plotLeft}px`);
      // A word too long for a line breaks rather than running out of the box.
      expect(box.style.overflowWrap).toBe('anywhere');
    });

    it('keeps its own width where tooltipProps take its place across from Recharts', async () => {
      const width = async (tooltipProps: LineChartProps['tooltipProps']) => {
        const { container, unmount } = renderChart({
          width: 300,
          tooltipProps,
        });
        await focusCategory(container, 1);
        const maxWidth = tooltip(container)!.style.maxWidth;
        unmount();
        return maxWidth;
      };
      expect(await width({ allowEscapeViewBox: { x: true } })).toBe('');
      expect(await width({ position: { x: 10 } })).toBe('');
      // Escaping down, or a place down alone, leaves it kept inside across.
      expect(await width({ allowEscapeViewBox: { y: true } })).not.toBe('');
      expect(await width({ position: { y: 10 } })).not.toBe('');
    });

    it('keeps its own width when tooltipProps draw it elsewhere', async () => {
      const panel = document.createElement('div');
      document.body.append(panel);
      const { container, unmount } = renderChart({
        width: 300,
        tooltipProps: { portal: panel },
      });
      await focusCategory(container, 1);
      const box = panel.querySelector<HTMLElement>('.chart-tooltip')!;
      expect(box).toHaveTextContent('Feb');
      expect(box.style.maxWidth).toBe('');
      unmount();
      panel.remove();
    });

    it('is no wider than the plot when it runs the other way from the pointer', async () => {
      const { container } = renderChart({
        width: 300,
        tooltipProps: { reverseDirection: { x: true } },
      });
      await focusCategory(container, 1);
      // Recharts starts it at the pointer, so only the plot's width keeps it
      // inside.
      const plot = container.querySelector('clipPath rect')!;
      expect(tooltip(container)!.style.maxWidth).toBe(
        `${plot.getAttribute('width')}px`
      );
    });

    it('leaves out a series with no value at the category, which the table keeps', async () => {
      const { container } = renderChart({
        data: [
          { month: 'Jan', desktop: 120, mobile: 90 },
          { month: 'Feb', desktop: 150, mobile: null },
          { month: 'Mar', desktop: 0 },
        ],
        connectNulls: false,
      });
      const tooltipRows = () =>
        Array.from(
          tooltip(container)!.querySelectorAll('.chart-tooltip-row')
        ).map(row => row.textContent);
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Feb');
      expect(tooltipRows()).toEqual(['Desktop150']);
      // A row with no key for the series has no value either, and 0 is one.
      fireEvent.keyDown(container.querySelector('svg.recharts-surface')!, {
        key: 'ArrowRight',
      });
      await act(async () => {});
      expect(tooltipRows()).toEqual(['Desktop0']);
      // A table row lists every column, so the gaps stay as empty cells.
      expect(
        screen
          .getAllByRole('row')
          .slice(2)
          .map(row =>
            within(row)
              .getAllByRole('cell')
              .map(cell => cell.textContent)
          )
      ).toEqual([
        ['150', ''],
        ['0', ''],
      ]);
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
        'Desktop',
        'Mobile',
      ]);
      expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');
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

    it('is not drawn without hasLegend', () => {
      const { container } = renderChart();
      expect(container.querySelector('.chart-legend')).toBeNull();
    });

    it('hides and shows a series, and reports it', async () => {
      const user = userEvent.setup();
      const onHiddenSeriesChange = vi.fn();
      const { container } = renderChart({
        hasLegend: true,
        onHiddenSeriesChange,
      });
      const desktop = screen.getByRole('button', { name: 'Desktop' });
      await user.click(desktop);
      expect(desktop).toHaveAttribute('aria-pressed', 'false');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith(['desktop']);
      expect(lines(container)).toHaveLength(1);
      // A hidden series stays in the data table: it's the data.
      expect(screen.getAllByRole('columnheader')).toHaveLength(3);
      await user.click(desktop);
      expect(desktop).toHaveAttribute('aria-pressed', 'true');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith([]);
      expect(lines(container)).toHaveLength(2);
    });

    it('starts from defaultHiddenSeries', () => {
      const { container } = renderChart({
        hasLegend: true,
        defaultHiddenSeries: ['mobile'],
      });
      expect(screen.getByRole('button', { name: 'Mobile' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      expect(lines(container)).toHaveLength(1);
    });

    it('follows hiddenSeries when the caller holds it', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [hidden, setHidden] = useState<string[]>(['desktop']);
        return (
          <>
            <LineChart
              label="Monthly visitors"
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
      expect(screen.getByRole('button', { name: 'Desktop' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      await user.click(screen.getByRole('button', { name: 'Mobile' }));
      expect(screen.getByRole('status')).toHaveTextContent('desktop,mobile');
    });
  });

  describe('bands', () => {
    const forecast = [
      {
        month: 'Jan',
        desktop: 120,
        low: 100,
        high: 140,
        low50: 110,
        high50: 130,
        mobile: 90,
        mlow: 80,
        mhigh: 95,
      },
      {
        month: 'Feb',
        desktop: 150,
        low: 120,
        high: 190,
        low50: 135,
        high50: 170,
        mobile: 60,
        mlow: 50,
        mhigh: 75,
      },
      {
        month: 'Mar',
        desktop: 90,
        low: 60,
        high: 130,
        low50: 75,
        high50: 110,
        mobile: 110,
        mlow: 95,
        mhigh: 130,
      },
    ];

    const range: NonNullable<LineChartProps['bands']>[number] = {
      series: 'desktop',
      lower: 'low',
      upper: 'high',
      label: 'Range',
    };

    const fills = (container: HTMLElement) =>
      Array.from(
        container.querySelectorAll<SVGPathElement>('path.recharts-area-area')
      );

    const edges = (container: HTMLElement) =>
      Array.from(
        container.querySelectorAll<SVGPathElement>('path.recharts-area-curve')
      );

    const tooltipRows = (container: HTMLElement) =>
      Array.from(
        tooltip(container)!.querySelectorAll('.chart-tooltip-row')
      ).map(row => row.textContent);

    it('draws a band around its series in its color, faint, with an edge along each bound', () => {
      const { container } = renderChart({ data: forecast, bands: [range] });
      expect(lines(container)).toHaveLength(2);
      expect(fills(container)).toHaveLength(1);
      expect(fills(container)[0]).toHaveAttribute(
        'fill',
        'var(--bulma-primary)'
      );
      expect(fills(container)[0]).toHaveAttribute('fill-opacity', '0.2');
      expect(edges(container)).toHaveLength(2);
      for (const edge of edges(container)) {
        expect(edge).toHaveAttribute('stroke', 'var(--bulma-primary)');
        expect(edge).toHaveAttribute('stroke-width', '1');
      }
    });

    it.each<[string, Partial<LineChartProps>]>([
      ['by default', {}],
      ['when vertical', { orientation: 'vertical' }],
      ['on its series’ curve', { curveType: 'step' }],
      [
        'against the right axis its series is drawn on',
        {
          hasRightYAxis: true,
          series: [{ ...series[0], yAxisId: 'right' }, series[1]],
          // A left axis scaled apart from the right, so a band drawn against
          // the wrong one would lie elsewhere.
          yAxisProps: { domain: [0, 1000] },
        },
      ],
    ])('runs its edges along its bounds %s', (_, props) => {
      // The same chart with lines drawn at the bounds has the same values, so
      // the same axes, and the band's edges lie where those lines do.
      const banded = renderChart({ data: forecast, ...props, bands: [range] });
      const edgePaths = edges(banded.container)
        .map(edge => edge.getAttribute('d'))
        .sort();
      banded.unmount();
      const drawnSeries = props.series ?? series;
      const { container } = renderChart({
        data: forecast,
        ...props,
        series: [
          ...drawnSeries,
          { ...drawnSeries[0], name: 'low' },
          { ...drawnSeries[0], name: 'high' },
        ],
      });
      const boundPaths = lines(container)
        .slice(2)
        .map(line => line.getAttribute('d'))
        .sort();
      expect(edgePaths).toEqual(boundPaths);
      expect(edgePaths[0]).not.toEqual(edgePaths[1]);
    });

    it('draws several bands around a series, and bands around each series, in their colors', () => {
      const { container } = renderChart({
        data: forecast,
        bands: [
          range,
          { series: 'desktop', lower: 'low50', upper: 'high50' },
          { series: 'mobile', lower: 'mlow', upper: 'mhigh' },
        ],
      });
      expect(fills(container).map(fill => fill.getAttribute('fill'))).toEqual([
        'var(--bulma-primary)',
        'var(--bulma-primary)',
        'var(--bulma-info)',
      ]);
      expect(lines(container)).toHaveLength(2);
    });

    it('draws no band, and lists none, for a series the chart doesn’t have', () => {
      const { container } = renderChart({
        data: forecast,
        bands: [{ ...range, series: 'tablet' }],
      });
      expect(fills(container)).toHaveLength(0);
      expect(lines(container)).toHaveLength(2);
      expect(screen.getAllByRole('columnheader')).toHaveLength(3);
    });

    it('draws with Recharts’ own LineChart unless a band surrounds a drawn series', () => {
      // Recharts' LineChart draws no Area and its ComposedChart does, so an
      // Area among the children shows which of the two the chart draws with.
      const child = <Area dataKey="mobile" className="child-area" />;
      const { container, rerender } = renderChart({
        data: forecast,
        bands: [{ ...range, series: 'tablet' }],
        children: child,
      });
      expect(container.querySelector('.child-area')).toBeNull();
      rerender(
        <LineChart
          label="Monthly visitors"
          data={forecast}
          dataKey="month"
          series={series}
          width={600}
          height={300}
          bands={[range]}
        >
          {child}
        </LineChart>
      );
      expect(container.querySelector('.child-area')).not.toBeNull();
    });

    it('lists each band’s bounds in the data table, after its series', () => {
      renderChart({
        data: forecast,
        bands: [
          { ...range, lowerLabel: 'Low', upperLabel: 'High' },
          { series: 'mobile', lower: 'mlow', upper: 'mhigh' },
        ],
        valueFormatter: value => `$${value}`,
      });
      expect(
        screen.getAllByRole('columnheader').map(header => header.textContent)
      ).toEqual(['month', 'Desktop', 'Low', 'High', 'Mobile', 'mlow', 'mhigh']);
      expect(
        within(screen.getAllByRole('row')[1])
          .getAllByRole('cell')
          .map(cell => cell.textContent)
      ).toEqual(['$120', '$100', '$140', '$90', '$80', '$95']);
    });

    it('writes each band’s range in the tooltip, after its series', async () => {
      const { container } = renderChart({
        data: forecast,
        bands: [range, { series: 'mobile', lower: 'mlow', upper: 'mhigh' }],
        unit: ' visits',
      });
      await focusCategory(container, 1);
      expect(tooltipRows(container)).toEqual([
        'Desktop150 visits',
        'Range120 visits – 190 visits',
        'Mobile60 visits',
        'mlow–mhigh50 visits – 75 visits',
      ]);
      // A band's swatch is its series' color, faint, as the band is drawn.
      const swatch = tooltip(container)!
        .querySelectorAll('.chart-tooltip-row')[1]
        .querySelector('rect');
      expect(swatch).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(swatch).toHaveAttribute('fill-opacity', '0.2');
    });

    it('leaves a band out of the tooltip, and breaks it, where a bound is missing', async () => {
      const gappy = forecast.map((row, index) =>
        index === 1 ? { ...row, low: null } : row
      );
      const { container, rerender } = renderChart({
        data: gappy,
        bands: [range],
      });
      expect(runs(fills(container)[0])).toBe(1);
      await focusCategory(container, 1);
      expect(tooltipRows(container)).toEqual(['Desktop150', 'Mobile60']);
      rerender(
        <LineChart
          label="Monthly visitors"
          data={gappy}
          dataKey="month"
          series={series}
          width={600}
          height={300}
          bands={[range]}
          connectNulls={false}
        />
      );
      expect(runs(fills(container)[0])).toBe(2);
      expect(screen.getAllByRole('row')[2]).toHaveTextContent('Feb150190');
    });

    it('hides and shows with its series, and stays in the data table', async () => {
      const user = userEvent.setup();
      const { container } = renderChart({
        data: forecast,
        bands: [range],
        hasLegend: true,
      });
      const desktop = screen.getByRole('button', { name: 'Desktop' });
      await user.click(desktop);
      expect(fills(container)).toHaveLength(0);
      expect(screen.getAllByRole('columnheader')).toHaveLength(5);
      await focusCategory(container, 1);
      expect(tooltipRows(container)).toEqual(['Mobile60']);
      await user.click(desktop);
      expect(fills(container)).toHaveLength(1);
    });

    it('reads a bound named with dots as a nested value', () => {
      const { container } = renderChart({
        data: forecast.map(({ low, high, ...row }) => ({
          ...row,
          spread: { low, high },
        })),
        bands: [{ ...range, lower: 'spread.low', upper: 'spread.high' }],
      });
      expect(fills(container)).toHaveLength(1);
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Jan12010014090');
    });

    it('passes bandProps through, after the chart’s own', () => {
      const { container } = renderChart({
        data: forecast,
        bands: [range],
        bandProps: { fillOpacity: 0.5, className: 'my-band' },
        lineProps: { className: 'my-line' },
      });
      expect(fills(container)[0]).toHaveAttribute('fill-opacity', '0.5');
      expect(container.querySelectorAll('.my-band')).toHaveLength(1);
      expect(container.querySelector('.my-band .recharts-line')).toBeNull();
    });
  });

  describe('the right axis’ format', () => {
    // Mobile is drawn against the right axis and written as a share.
    const rightSeries: LineChartProps['series'] = [
      series[0],
      { ...series[1], yAxisId: 'right' },
    ];
    const formats: Partial<LineChartProps> = {
      hasRightYAxis: true,
      series: rightSeries,
      unit: ' visits',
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
      expect(firstRow()).toEqual(['120 visits', '90.0%']);
    });

    it('writes them so in the tooltip', async () => {
      const { container } = renderChart(formats);
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Desktop150 visits');
      expect(tooltip(container)).toHaveTextContent('Mobile60.0%');
    });

    it('leaves either axis’ series out of the tooltip where it has no value, and writes the other in its own format', async () => {
      const { container } = renderChart({
        ...formats,
        data: [
          { month: 'Jan', desktop: 120, mobile: null },
          { month: 'Feb', desktop: null, mobile: 0 },
        ],
        connectNulls: false,
      });
      const lines = () =>
        Array.from(
          tooltip(container)!.querySelectorAll('.chart-tooltip-row')
        ).map(row => row.textContent);
      await focusCategory(container, 0);
      expect(lines()).toEqual(['Desktop120 visits']);
      // A share of 0 on the right is a value, written as the right writes it.
      await focusCategory(container, 1);
      expect(lines()).toEqual(['Mobile0.0%']);
      // The table keeps both gaps as empty cells.
      expect(
        screen
          .getAllByRole('row')
          .slice(1)
          .map(row =>
            within(row)
              .getAllByRole('cell')
              .map(cell => cell.textContent)
          )
      ).toEqual([
        ['120 visits', ''],
        ['', '0.0%'],
      ]);
    });

    it('writes them so on the labels', () => {
      const { container } = renderChart({ ...formats, showLabels: true });
      expect(labelTexts(container).map(text => text.textContent)).toEqual([
        '120 visits',
        '150 visits',
        '90 visits',
        '90.0%',
        '60.0%',
        '110.0%',
      ]);
    });

    it('measures a right-axis label as it’s written, to tell whether it fits', () => {
      const { container } = renderChart({
        ...formats,
        rightUnit: ' per cent of all visits',
        showLabels: true,
        width: 400,
      });
      // The right's labels, much wider than the left's, have no room between
      // their points, while the table keeps them.
      expect(labelTexts(container).map(text => text.textContent)).toEqual([
        '120 visits',
        '150 visits',
        '90 visits',
      ]);
      expect(firstRow()).toEqual(['120 visits', '90.0 per cent of all visits']);
    });

    it('writes the right axis’ ticks with them, and the left’s with the chart’s own', () => {
      const { container } = renderChart(formats);
      expect(ticks(container, 'right')).not.toHaveLength(0);
      expect(ticks(container, 'left')).not.toHaveLength(0);
      for (const tick of ticks(container, 'right')) {
        expect(tick).toMatch(/^\d+\.\d%$/);
      }
      for (const tick of ticks(container, 'left')) {
        expect(tick).toMatch(/^\d+ visits$/);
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

    it('writes a band around a right-axis series as it writes the series', async () => {
      const { container } = renderChart({
        ...formats,
        data: data.map(row => ({
          ...row,
          mlow: row.mobile - 10,
          mhigh: row.mobile + 10,
        })),
        bands: [
          { series: 'mobile', lower: 'mlow', upper: 'mhigh', label: 'Range' },
        ],
      });
      expect(firstRow()).toEqual(['120 visits', '90.0%', '80.0%', '100.0%']);
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Range50.0% – 70.0%');
    });

    it('falls back to valueFormatter and unit', () => {
      renderChart({
        hasRightYAxis: true,
        series: rightSeries,
        valueFormatter: value => `$${value}`,
        unit: 'k',
      });
      expect(firstRow()).toEqual(['$120k', '$90k']);
    });

    it('writes no unit on the right with an empty rightUnit', () => {
      renderChart({
        ...formats,
        rightValueFormatter: undefined,
        rightUnit: '',
      });
      expect(firstRow()).toEqual(['120 visits', '90']);
    });

    it('is not used while no right axis is drawn', () => {
      for (const props of [
        { hasRightYAxis: false },
        { orientation: 'vertical' as const },
      ]) {
        const { unmount } = renderChart({ ...formats, ...props });
        expect(firstRow()).toEqual(['120 visits', '90 visits']);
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

    it('keep the key passed on to Recharts from the figure and the page', async () => {
      const heard: string[] = [];
      const onDocument = (event: KeyboardEvent) =>
        heard.push(`page ${event.key}`);
      document.addEventListener('keydown', onDocument);
      try {
        const { container } = renderChart({
          orientation: 'vertical',
          onKeyDown: event => heard.push(`figure ${event.key}`),
        });
        const surface = container.querySelector<SVGSVGElement>(
          'svg.recharts-surface'
        )!;
        act(() => surface.focus());
        await act(async () => {});
        for (const key of ['ArrowDown', 'ArrowRight', 'ArrowUp']) {
          fireEvent.keyDown(surface, { key });
          await act(async () => {});
        }
        expect(tooltip(container)).toHaveTextContent('Feb');
        expect(heard).toEqual([]);
      } finally {
        document.removeEventListener('keydown', onDocument);
      }
    });

    it('keep the page from scrolling, and leave other keys to Recharts', async () => {
      const { container } = renderChart({ orientation: 'vertical' });
      const surface = container.querySelector<SVGSVGElement>(
        'svg.recharts-surface'
      )!;
      act(() => surface.focus());
      await act(async () => {});
      // A step's key is consumed, so it doesn't scroll the page as well.
      expect(fireEvent.keyDown(surface, { key: 'ArrowDown' })).toBe(false);
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('Feb');
      // A modified arrow is a browser shortcut, another key isn't a step,
      // and a key aimed past the drawing isn't the chart's.
      fireEvent.keyDown(surface, { key: 'ArrowDown', altKey: true });
      fireEvent.keyDown(surface, { key: 'Home' });
      fireEvent.keyDown(container.querySelector('.recharts-wrapper')!, {
        key: 'ArrowDown',
      });
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('Feb');
    });
  });

  describe('a reference line on the right axis', () => {
    // The two axes scaled apart, so a line drawn against the wrong one lies
    // elsewhere: 100 is a quarter of the way up the left and halfway up the
    // right.
    const axes: Partial<LineChartProps> = {
      hasRightYAxis: true,
      series: [series[0], { ...series[1], yAxisId: 'right' }],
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

    it('stretches the right axis, not the left, to reach a right-axis line that asks for it', () => {
      // The right axis' automatic range stops short of 400; the left's
      // reaches it already.
      const { container } = renderChart({
        hasRightYAxis: true,
        series: [series[0], { ...series[1], yAxisId: 'right' }],
        yAxisProps: { domain: [0, 400] },
        referenceLines: [
          {
            y: 400,
            label: 'Goal',
            yAxisId: 'right',
            ifOverflow: 'extendDomain',
          },
        ],
      });
      const right = Array.from(
        container.querySelectorAll(
          '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
        )
      )
        .filter(tick => tick.getAttribute('text-anchor') === 'start')
        .map(tick => Number(tick.textContent));
      expect(Math.max(...right)).toBeGreaterThanOrEqual(400);
      expect(lineY(container)).toBeCloseTo(tickY(container, 'right', '400'));
    });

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
    it('reads nested values in the table, the tooltip and the labels, as the lines do', async () => {
      const { container } = renderChart({
        data: [
          { period: { month: 'Jan' }, visits: { desktop: 120 } },
          // A row with the dotted keys itself is read by them.
          {
            'period.month': 'Feb',
            'visits.desktop': 150,
            visits: { desktop: 1 },
          },
        ],
        dataKey: 'period.month',
        series: [{ name: 'visits.desktop', label: 'Desktop' }],
        showLabels: true,
      });
      expect(labelTexts(container).map(text => text.textContent)).toEqual([
        '120',
        '150',
      ]);
      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Jan120');
      expect(rows[2]).toHaveTextContent('Feb150');
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('FebDesktop150');
    });
  });

  describe('value labels with no room', () => {
    const labelTexts = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.recharts-label-list text')).map(
        text => text.textContent
      );
    // Six categories of one series: a short value and a long one by turns.
    const alternating = Array.from({ length: 6 }, (_, index) => ({
      step: `Step ${index + 1}`,
      value: index % 2 ? 123456 : 5,
    }));
    const oneSeries: LineChartProps['series'] = [
      { name: 'value', label: 'Value' },
    ];

    it('leaves out a point’s value wider than its category, and keeps the rest', () => {
      const chart = (width: number) => (
        <LineChart
          label="Steps"
          data={alternating}
          dataKey="step"
          series={oneSeries}
          showLabels
          width={width}
          height={300}
        />
      );
      const { container, rerender } = render(chart(260));
      expect(labelTexts(container)).toEqual(['5', '5', '5']);
      rerender(chart(1000));
      expect(labelTexts(container)).toEqual([
        '5',
        '123,456',
        '5',
        '123,456',
        '5',
        '123,456',
      ]);
    });

    it('leaves out a vertical chart’s point labels closer than a line of text', () => {
      const many = Array.from({ length: 30 }, (_, index) => ({
        step: `Step ${index + 1}`,
        value: index + 1,
      }));
      const { container } = renderChart({
        data: many,
        dataKey: 'step',
        series: oneSeries,
        showLabels: true,
        orientation: 'vertical',
      });
      expect(labelTexts(container)).toEqual([]);
    });

    it('draws a lone point’s label, which has no neighbor to run into', () => {
      const { container } = renderChart({
        data: [{ step: 'Only', value: 123456 }],
        dataKey: 'step',
        series: oneSeries,
        showLabels: true,
        width: 120,
      });
      expect(labelTexts(container)).toEqual(['123,456']);
    });

    it('measures a number axis’ point labels against the whole axis', () => {
      const { container } = renderChart({
        data: alternating.map((row, index) => ({ ...row, at: index })),
        dataKey: 'at',
        series: oneSeries,
        showLabels: true,
        width: 260,
        xAxisProps: { type: 'number' },
      });
      expect(labelTexts(container)).toHaveLength(6);
    });
  });

  describe('sizing and rendering', () => {
    it('follows its container with a percentage width', () => {
      const { container } = render(
        <LineChart
          label="Visitors"
          data={data}
          dataKey="month"
          series={series}
        />
      );
      // No ResizeObserver in jsdom, so there's no size to draw at yet; the
      // figure and table are there all the same.
      expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
      expect(
        screen.getByRole('table', { name: 'Visitors' })
      ).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <LineChart
          label="Visitors"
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
          <LineChart
            label="Visitors"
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
      expect(screen.getByRole('button', { name: 'Desktop' })).toHaveClass(
        'bestax-button',
        'bestax-is-ghost'
      );
      expect(container.querySelector('.chart')).toBeNull();
    });
  });
});
