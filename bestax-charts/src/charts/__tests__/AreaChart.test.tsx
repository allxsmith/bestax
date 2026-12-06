import { createRef, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { Line, ReferenceArea } from 'recharts';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { AreaChart, type AreaChartProps } from '../AreaChart';

const data = [
  { month: 'Jan', desktop: 120, mobile: 90 },
  { month: 'Feb', desktop: 150, mobile: 60 },
  { month: 'Mar', desktop: 90, mobile: 110 },
];

const series: AreaChartProps['series'] = [
  { name: 'desktop', label: 'Desktop', color: 'primary' },
  { name: 'mobile', label: 'Mobile', color: 'info' },
];

const balance = [
  { month: 'Jan', balance: 120 },
  { month: 'Feb', balance: -40 },
  { month: 'Mar', balance: null },
  { month: 'Apr', balance: 'n/a' },
  { month: 'May', balance: 80 },
];

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<AreaChartProps> = {}) =>
  render(
    <AreaChart
      label="Monthly visitors"
      data={data}
      dataKey="month"
      series={series}
      width={600}
      height={300}
      {...props}
    />
  );

/** The filled areas, one per drawn series. */
const fills = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('path.recharts-area-area')
  );

/** The areas' edges, one per drawn series. */
const edges = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('path.recharts-area-curve')
  );

const dots = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGCircleElement>('.recharts-area-dot')
  );

/** The element a `url(#id)` paint names. */
const paintServer = (container: HTMLElement, paint: string | null) => {
  const id = /^url\(#(.+)\)$/.exec(paint ?? '')?.[1];
  return id ? container.querySelector(`[id="${id}"]`) : null;
};

const stops = (gradient: Element | null) =>
  Array.from(gradient?.querySelectorAll('stop') ?? []).map(stop => ({
    offset: stop.getAttribute('offset'),
    color: stop.getAttribute('stop-color'),
    opacity: stop.getAttribute('stop-opacity'),
  }));

/** The plot area, from the clip Recharts draws its marks in. */
const plotArea = (container: HTMLElement) => {
  const rect = container.querySelector('clipPath rect')!;
  const [x, y, width, height] = ['x', 'y', 'width', 'height'].map(name =>
    Number(rect.getAttribute(name))
  );
  return { x, y, width, height };
};

/** Where an axis' tick for `value` sits, from its label. */
const tickAt = (container: HTMLElement, axis: 'x' | 'y', value: string) => {
  const label = Array.from(
    container.querySelectorAll(
      `.recharts-${axis}Axis-tick-labels .recharts-cartesian-axis-tick-value`
    )
  ).find(tick => tick.textContent === value)!;
  return Number(label.getAttribute(axis));
};

const valueTicks = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll(
      '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
    )
  ).map(tick => tick.textContent);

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

describe('AreaChart', () => {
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
      const { container } = renderChart({ showLabel: true });
      expect(container.querySelector('figcaption')).not.toHaveClass(
        'is-sr-only'
      );
    });

    it('describes the figure and the drawing with description', () => {
      const { container } = renderChart({
        description: 'Desktop led until March.',
      });
      expect(
        screen.getByRole('figure', { name: 'Monthly visitors' })
      ).toHaveAccessibleDescription('Desktop led until March.');
      expect(
        screen.getByRole('application', { name: 'Monthly visitors' })
      ).toHaveAccessibleDescription('Desktop led until March.');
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
          <AreaChart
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
  });

  describe('series, colors and fills', () => {
    it('fades each area from its edge toward the axis by default', () => {
      const { container } = renderChart();
      const [desktop, mobile] = fills(container);
      expect(desktop).toHaveAttribute('fill-opacity', '1');
      const gradient = paintServer(container, desktop.getAttribute('fill'));
      expect(gradient?.tagName.toLowerCase()).toBe('lineargradient');
      // Down the chart: from the top (the edge) to the bottom (the axis).
      expect(gradient).toHaveAttribute('y2', '1');
      expect(gradient).toHaveAttribute('x2', '0');
      expect(stops(gradient)).toEqual([
        { offset: '0', color: 'var(--bulma-primary)', opacity: '0.2' },
        { offset: '1', color: 'var(--bulma-primary)', opacity: '0' },
      ]);
      expect(
        stops(paintServer(container, mobile.getAttribute('fill')))[0].color
      ).toBe('var(--bulma-info)');
    });

    it('draws each edge in its series color, two pixels thick', () => {
      const { container } = renderChart();
      const [desktop, mobile] = edges(container);
      expect(desktop).toHaveAttribute('stroke', 'var(--bulma-primary)');
      expect(desktop).toHaveAttribute('stroke-width', '2');
      expect(mobile).toHaveAttribute('stroke', 'var(--bulma-info)');
    });

    it('fades across the chart, toward the axis, when vertical', () => {
      const { container } = renderChart({ orientation: 'vertical' });
      const gradient = paintServer(
        container,
        fills(container)[0].getAttribute('fill')
      );
      expect(gradient).toHaveAttribute('x1', '1');
      expect(gradient).toHaveAttribute('x2', '0');
      expect(gradient).toHaveAttribute('y2', '0');
    });

    it('gives each chart its own gradients', () => {
      const { container } = render(
        <>
          <AreaChart
            label="One"
            data={data}
            dataKey="month"
            series={series}
            width={600}
            height={300}
          />
          <AreaChart
            label="Two"
            data={data}
            dataKey="month"
            series={series}
            width={600}
            height={300}
          />
        </>
      );
      const ids = Array.from(container.querySelectorAll('linearGradient')).map(
        gradient => gradient.id
      );
      expect(ids).toHaveLength(4);
      expect(new Set(ids).size).toBe(4);
    });

    it('fills flat with hasGradient false, at fillOpacity', () => {
      const { container } = renderChart({
        hasGradient: false,
        fillOpacity: 0.5,
      });
      const [desktop] = fills(container);
      expect(desktop).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(desktop).toHaveAttribute('fill-opacity', '0.5');
      expect(container.querySelector('linearGradient')).toBeNull();
    });

    it('sets the gradient’s opacity at the edge with fillOpacity', () => {
      const { container } = renderChart({ fillOpacity: 0.6 });
      const gradient = paintServer(
        container,
        fills(container)[0].getAttribute('fill')
      );
      expect(stops(gradient)[0].opacity).toBe('0.6');
    });

    it('takes shades and CSS colors, and the palette when none is named', () => {
      const { container } = renderChart({
        series: [
          { name: 'desktop', color: 'danger-60' },
          { name: 'mobile', color: '#123456' },
          { name: 'desktop' },
        ],
      });
      expect(edges(container).map(path => path.getAttribute('stroke'))).toEqual(
        ['var(--bulma-danger-60)', '#123456', 'var(--bulma-info)']
      );
    });

    it('calls a series by its name when it has no label', () => {
      renderChart({ series: [{ name: 'desktop' }] });
      expect(screen.getAllByRole('columnheader')[1]).toHaveTextContent(
        'desktop'
      );
    });

    it('draws thicker edges with strokeWidth, and dashed ones by series', () => {
      const { container } = renderChart({
        strokeWidth: 3,
        series: [{ ...series[0], strokeDasharray: '4 2' }, series[1]],
      });
      const [desktop, mobile] = edges(container);
      expect(desktop).toHaveAttribute('stroke-width', '3');
      expect(desktop).toHaveAttribute('stroke-dasharray', '4 2');
      expect(mobile).not.toHaveAttribute('stroke-dasharray');
    });
  });

  describe('curves, dots and gaps', () => {
    it('curves the edges with monotone, unless a series names its own', () => {
      const { container } = renderChart({
        series: [series[0], { ...series[1], curveType: 'linear' }],
      });
      const [desktop, mobile] = edges(container);
      expect(desktop.getAttribute('d')).toContain('C');
      expect(mobile.getAttribute('d')).not.toContain('C');
    });

    it('takes the chart’s curveType', () => {
      const { container } = renderChart({ curveType: 'linear' });
      expect(edges(container)[0].getAttribute('d')).not.toContain('C');
    });

    it('draws no dots by default, and one per point with hasDots', () => {
      const { container, rerender } = renderChart();
      expect(dots(container)).toHaveLength(0);
      rerender(
        <AreaChart
          label="Monthly visitors"
          data={data}
          dataKey="month"
          series={series}
          width={600}
          height={300}
          hasDots
        />
      );
      const all = dots(container);
      expect(all).toHaveLength(6);
      expect(all[0]).toHaveAttribute('fill', 'var(--bulma-primary)');
    });

    it('marks the focused point with a dot in its series color', async () => {
      const { container } = renderChart();
      await focusCategory(container, 1);
      const active = container.querySelectorAll('.recharts-active-dot circle');
      expect(active).toHaveLength(2);
      expect(
        Array.from(active).map(circle => circle.getAttribute('fill'))
      ).toEqual(
        expect.arrayContaining(['var(--bulma-primary)', 'var(--bulma-info)'])
      );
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
      expect(runs(edges(container)[0])).toBe(1);
      rerender(
        <AreaChart
          label="Monthly visitors"
          data={gappy}
          dataKey="month"
          series={[{ name: 'desktop' }]}
          width={600}
          height={300}
          connectNulls={false}
        />
      );
      expect(runs(edges(container)[0])).toBe(2);
    });
  });

  describe('types', () => {
    it('draws each area from the axis by default', () => {
      const { container } = renderChart();
      // Unstacked, the scale tops out near the largest single value.
      expect(valueTicks(container)).toContain('160');
    });

    it('stacks the series with stacked', () => {
      const { container } = renderChart({ type: 'stacked' });
      // Stacked, it tops out near the largest category total, 210.
      expect(valueTicks(container)).toContain('220');
    });

    it('stacks some series by stackId in a default chart', () => {
      const { container } = renderChart({
        series: [
          { ...series[0], stackId: 'a' },
          { ...series[1], stackId: 'a' },
        ],
      });
      expect(valueTicks(container)).toContain('220');
    });

    it('draws each area as a share of its category with percent', () => {
      const { container } = renderChart({ type: 'percent' });
      expect(valueTicks(container)).toEqual(
        expect.arrayContaining(['0%', '50%', '100%'])
      );
    });

    it('lays the categories down the side when vertical', () => {
      const { container } = renderChart({ orientation: 'vertical' });
      expect(valueTicks(container)).toEqual(['Jan', 'Feb', 'Mar']);
    });

    describe('split', () => {
      const renderSplit = (props: Partial<AreaChartProps> = {}) =>
        renderChart({
          type: 'split',
          data: balance,
          series: [
            { name: 'balance', label: 'Balance', color: 'primary' },
            { name: 'other', label: 'Other' },
          ],
          ...props,
        });

      it('draws the first series alone, in two colors that meet at zero', () => {
        const { container } = renderSplit();
        const [area] = fills(container);
        expect(fills(container)).toHaveLength(1);
        expect(area).toHaveAttribute('fill-opacity', '0.2');
        expect(edges(container)[0].getAttribute('stroke')).toBe(
          area.getAttribute('fill')
        );
        const gradient = paintServer(container, area.getAttribute('fill'))!;
        // The gradient lies down the plot area, in its pixels, and the
        // colors meet where the y axis puts zero.
        const plot = plotArea(container);
        expect(gradient).toHaveAttribute('gradientUnits', 'userSpaceOnUse');
        expect(Number(gradient.getAttribute('y1'))).toBe(plot.y);
        expect(Number(gradient.getAttribute('y2'))).toBe(plot.y + plot.height);
        const [first, second] = stops(gradient);
        expect(first.color).toBe('var(--bulma-success)');
        expect(second.color).toBe('var(--bulma-danger)');
        expect(second.offset).toBe(first.offset);
        expect(plot.y + Number(first.offset) * plot.height).toBeCloseTo(
          tickAt(container, 'y', '0'),
          3
        );
        // The table lists the series drawn.
        expect(screen.getAllByRole('columnheader')).toHaveLength(2);
      });

      it('takes its two colors from splitColors', () => {
        const { container } = renderSplit({
          splitColors: ['info', '#ff0000'],
        });
        const gradient = paintServer(
          container,
          fills(container)[0].getAttribute('fill')
        );
        expect(stops(gradient).map(stop => stop.color)).toEqual([
          'var(--bulma-info)',
          '#ff0000',
        ]);
      });

      it('draws all in one color when the values keep to one side of zero', () => {
        const { container, rerender } = renderSplit({
          data: [
            { month: 'Jan', balance: 10 },
            { month: 'Feb', balance: 20 },
          ],
        });
        const offsets = () =>
          stops(
            paintServer(container, fills(container)[0].getAttribute('fill'))
          ).map(stop => stop.offset);
        expect(offsets()).toEqual(['1', '1']);
        rerender(
          <AreaChart
            label="Monthly visitors"
            type="split"
            data={[
              { month: 'Jan', balance: -10 },
              { month: 'Feb', balance: -20 },
            ]}
            dataKey="month"
            series={[{ name: 'balance' }]}
            width={600}
            height={300}
          />
        );
        expect(offsets()).toEqual(['0', '0']);
      });

      it('meets at zero even where the curve runs past its points', () => {
        // A natural curve overshoots the data's extremes, so its own box
        // is taller than the values' range; the colors still meet at zero.
        const { container } = renderSplit({
          curveType: 'natural',
          data: [
            { month: 'Jan', balance: -40 },
            { month: 'Feb', balance: 100 },
            { month: 'Mar', balance: -10 },
            { month: 'Apr', balance: 80 },
          ],
        });
        const gradient = paintServer(
          container,
          fills(container)[0].getAttribute('fill')
        );
        const plot = plotArea(container);
        expect(
          plot.y + Number(stops(gradient)[0].offset) * plot.height
        ).toBeCloseTo(tickAt(container, 'y', '0'), 3);
      });

      it('meets at zero on the right axis for a series drawn against it', () => {
        const { container } = renderSplit({
          hasRightYAxis: true,
          series: [{ name: 'balance', label: 'Balance', yAxisId: 'right' }],
        });
        const gradient = paintServer(
          container,
          fills(container)[0].getAttribute('fill')
        );
        const plot = plotArea(container);
        // The left axis draws no series, so the ticks are the right axis'.
        expect(
          plot.y + Number(stops(gradient)[0].offset) * plot.height
        ).toBeCloseTo(tickAt(container, 'y', '0'), 3);
      });

      it('splits across the chart when vertical', () => {
        const { container } = renderSplit({ orientation: 'vertical' });
        const gradient = paintServer(
          container,
          fills(container)[0].getAttribute('fill')
        )!;
        // Larger values lie to the right, so the gradient runs leftward
        // across the plot, meeting where the x axis puts zero.
        const plot = plotArea(container);
        expect(Number(gradient.getAttribute('x1'))).toBe(plot.x + plot.width);
        expect(Number(gradient.getAttribute('x2'))).toBe(plot.x);
        expect(
          plot.x + plot.width - Number(stops(gradient)[0].offset) * plot.width
        ).toBeCloseTo(tickAt(container, 'x', '0'), 3);
      });

      it('shows both colors in its legend swatch', () => {
        renderSplit({ hasLegend: true });
        // An svg of its own, so two plain halves, which need nothing the
        // chart's svg defines and so show before the chart has drawn.
        const halves = Array.from(
          screen
            .getByRole('button', { name: 'Balance' })
            .querySelectorAll('rect')
        ).map(rect => rect.getAttribute('fill'));
        expect(halves).toEqual(['var(--bulma-success)', 'var(--bulma-danger)']);
      });

      it('colors the tooltip, the dots and the focused dot by the sign', async () => {
        const { container } = renderSplit({ hasDots: true });
        expect(dots(container).map(dot => dot.getAttribute('fill'))).toEqual([
          'var(--bulma-success)',
          'var(--bulma-danger)',
          'var(--bulma-success)',
        ]);
        await focusCategory(container, 1);
        const box = tooltip(container)!;
        expect(box).toHaveTextContent('Balance-40');
        expect(box.querySelector('rect')).toHaveAttribute(
          'fill',
          'var(--bulma-danger)'
        );
        expect(
          container.querySelector('.recharts-active-dot circle')
        ).toHaveAttribute('fill', 'var(--bulma-danger)');
        fireEvent.keyDown(container.querySelector('svg.recharts-surface')!, {
          key: 'ArrowLeft',
        });
        await act(async () => {});
        expect(box.querySelector('rect')).toHaveAttribute(
          'fill',
          'var(--bulma-success)'
        );
      });

      it('colors by the sign of a nested value for a series named with dots', async () => {
        const { container } = renderSplit({
          hasDots: true,
          data: [
            { month: 'Jan', account: { balance: 120 } },
            { month: 'Feb', account: { balance: -40 } },
            // A row with the dotted key itself is read by it.
            { month: 'Mar', 'account.balance': 30, account: { balance: -5 } },
          ],
          series: [{ name: 'account.balance', label: 'Balance' }],
        });
        expect(dots(container).map(dot => dot.getAttribute('fill'))).toEqual([
          'var(--bulma-success)',
          'var(--bulma-danger)',
          'var(--bulma-success)',
        ]);
        expect(screen.getAllByRole('row')[3]).toHaveTextContent('Mar30');
        await focusCategory(container, 1);
        const box = tooltip(container)!;
        expect(box).toHaveTextContent('FebBalance-40');
        expect(box.querySelector('rect')).toHaveAttribute(
          'fill',
          'var(--bulma-danger)'
        );
        expect(
          container.querySelector('.recharts-active-dot circle')
        ).toHaveAttribute('fill', 'var(--bulma-danger)');
      });

      it('draws nothing but the frame with no series', () => {
        const { container } = renderSplit({ series: [] });
        expect(fills(container)).toHaveLength(0);
        expect(screen.getAllByRole('columnheader')).toHaveLength(1);
      });

      it('heads its tooltip with the category alone with no series, as the other types do', async () => {
        // The children draw a mark of their own, so there are categories to
        // hover and reach with no series of the chart's to show in them.
        const { container } = renderSplit({
          data: [
            { month: 'Jan', balance: 120 },
            { month: 'Feb', balance: -40 },
            { month: 'Mar', balance: 30 },
          ],
          series: [],
          children: <Line dataKey="balance" />,
        });
        // The first category, by the keyboard alone.
        await focusCategory(container, 0);
        expect(tooltip(container)).toHaveTextContent(/^Jan$/);
        expect(container.querySelector('.chart-tooltip-row')).toBeNull();
        // The middle one, by the pointer. Recharts reads a move on the next
        // animation frame.
        const plot = plotArea(container);
        fireEvent.mouseMove(container.querySelector('.recharts-wrapper')!, {
          clientX: plot.x + plot.width / 2,
          clientY: plot.y + plot.height / 2,
        });
        await act(async () => {
          await new Promise(resolve => requestAnimationFrame(resolve));
        });
        expect(tooltip(container)).toHaveTextContent(/^Feb$/);
        expect(container.querySelector('.chart-tooltip-row')).toBeNull();
      });
    });
  });

  describe('axes and marks', () => {
    it('draws a right axis for the series that name it', () => {
      const { container } = renderChart({
        hasRightYAxis: true,
        series: [series[0], { ...series[1], yAxisId: 'right' }],
      });
      expect(container.querySelectorAll('.recharts-yAxis')).toHaveLength(2);
      expect(edges(container)).toHaveLength(2);
    });

    it('draws reference lines and grid lines', () => {
      const { container } = renderChart({
        grid: 'vertical',
        referenceLines: [{ y: 100, label: 'Target' }],
      });
      expect(
        container.querySelector('.recharts-reference-line-line')
      ).not.toBeNull();
      expect(
        container.querySelector('.recharts-cartesian-grid-vertical')
      ).not.toBeNull();
      expect(
        container.querySelector('.recharts-cartesian-grid-horizontal')
      ).toBeNull();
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

    it('writes the values the data holds on a percent chart', () => {
      const { container } = renderChart({ showLabels: true, type: 'percent' });
      expect(labelTexts(container)[0]).toHaveTextContent('120');
    });

    it('writes each value right of its point when vertical', () => {
      const { container } = renderChart({
        showLabels: true,
        orientation: 'vertical',
      });
      expect(labelTexts(container)[0]).toHaveAttribute('text-anchor', 'start');
    });

    it('passes areaProps and chartProps through, and draws its children', () => {
      const { container } = renderChart({
        areaProps: { className: 'my-area' },
        chartProps: { className: 'my-chart' },
        children: <ReferenceArea y1={0} y2={50} className="my-band" />,
      });
      expect(container.querySelectorAll('.my-area')).not.toHaveLength(0);
      expect(container.querySelector('.my-chart')).not.toBeNull();
      expect(container.querySelector('.my-band')).not.toBeNull();
    });

    it('lets areaProps override the chart’s own', () => {
      const { container } = renderChart({ areaProps: { stroke: 'red' } });
      expect(edges(container)[0]).toHaveAttribute('stroke', 'red');
    });
  });

  describe('bands', () => {
    const forecast = [
      { month: 'Jan', desktop: 120, low: 100, high: 140, mobile: 90 },
      { month: 'Feb', desktop: 150, low: 120, high: 190, mobile: 60 },
      { month: 'Mar', desktop: 90, low: 60, high: 130, mobile: 110 },
    ];

    const range: NonNullable<AreaChartProps['bands']>[number] = {
      series: 'desktop',
      lower: 'low',
      upper: 'high',
      label: 'Range',
    };

    /** The faint, flat fills: the bands, not the series' gradients. */
    const bandFills = (container: HTMLElement) =>
      fills(container).filter(
        fill => fill.getAttribute('fill-opacity') === '0.2'
      );

    const tooltipRows = (container: HTMLElement) =>
      Array.from(
        tooltip(container)!.querySelectorAll('.chart-tooltip-row')
      ).map(row => row.textContent);

    it('draws a band behind its series in its color, faint, with an edge along each bound', () => {
      const { container } = renderChart({ data: forecast, bands: [range] });
      const all = fills(container);
      expect(all).toHaveLength(3);
      expect(all[0]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(all[0]).toHaveAttribute('fill-opacity', '0.2');
      // Two edges for the band, then one for each series.
      const bandEdges = edges(container).slice(0, 2);
      expect(edges(container)).toHaveLength(4);
      for (const edge of bandEdges) {
        expect(edge).toHaveAttribute('stroke', 'var(--bulma-primary)');
        expect(edge).toHaveAttribute('stroke-width', '1');
      }
    });

    it('lists its bounds in the data table and its range in the tooltip', async () => {
      const { container } = renderChart({ data: forecast, bands: [range] });
      expect(
        screen.getAllByRole('columnheader').map(header => header.textContent)
      ).toEqual(['month', 'Desktop', 'low', 'high', 'Mobile']);
      await focusCategory(container, 1);
      expect(tooltipRows(container)).toEqual([
        'Desktop150',
        'Range120 – 190',
        'Mobile60',
      ]);
    });

    it.each<[string, Partial<AreaChartProps>]>([
      ['a stacked chart', { type: 'stacked' }],
      ['a percent chart', { type: 'percent' }],
      [
        'a series with a stackId',
        { series: [{ ...series[0], stackId: 'a' }, series[1]] },
      ],
      ['a chart stacked through areaProps', { areaProps: { stackId: 'a' } }],
    ])('draws and lists no band around a stacked series, in %s', (_, props) => {
      const { container } = renderChart({
        data: forecast,
        bands: [range],
        ...props,
      });
      expect(bandFills(container)).toHaveLength(0);
      expect(fills(container)).toHaveLength(2);
      expect(screen.getAllByRole('columnheader')).toHaveLength(3);
    });

    it('splits a split series’ band in the same two colors, and signs its swatch', async () => {
      const { container } = renderChart({
        type: 'split',
        data: [
          { month: 'Jan', balance: 120, low: 80, high: 150 },
          { month: 'Feb', balance: -40, low: -90, high: 10 },
          { month: 'Mar', balance: 30, low: -10, high: 70 },
        ],
        series: [{ name: 'balance', label: 'Balance' }],
        bands: [{ series: 'balance', lower: 'low', upper: 'high' }],
      });
      const [band, area] = fills(container);
      expect(band.getAttribute('fill')).toMatch(/^url\(#.+-split\)$/);
      expect(band).toHaveAttribute('fill', area.getAttribute('fill'));
      expect(band).toHaveAttribute('fill-opacity', '0.2');
      await focusCategory(container, 1);
      const swatches = tooltip(container)!.querySelectorAll('rect');
      expect(tooltipRows(container)).toEqual([
        'Balance-40',
        'low–high-90 – 10',
      ]);
      for (const swatch of Array.from(swatches)) {
        expect(swatch).toHaveAttribute('fill', 'var(--bulma-danger)');
      }
    });

    it('leaves a split series out of the tooltip where it has no value, and keeps its band', async () => {
      const { container } = renderChart({
        type: 'split',
        data: [
          { month: 'Jan', balance: 120, low: 80, high: 150 },
          { month: 'Feb', balance: null, low: -20, high: 30 },
          { month: 'Mar', balance: 30, low: -10, high: 70 },
        ],
        series: [{ name: 'balance', label: 'Balance' }],
        bands: [{ series: 'balance', lower: 'low', upper: 'high' }],
      });
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Feb');
      expect(tooltipRows(container)).toEqual(['low–high-20 – 30']);
      expect(screen.getAllByRole('row')[2]).toHaveTextContent('Feb-2030');
    });

    it('draws no band around a series a split chart leaves out', () => {
      const { container } = renderChart({
        type: 'split',
        data: forecast,
        bands: [{ ...range, series: 'mobile' }],
      });
      // The split series' own area, and nothing more.
      expect(fills(container)).toHaveLength(1);
      expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    });

    it('hides and shows with its series', async () => {
      const user = userEvent.setup();
      const { container } = renderChart({
        data: forecast,
        bands: [range],
        hasLegend: true,
      });
      await user.click(screen.getByRole('button', { name: 'Desktop' }));
      expect(fills(container)).toHaveLength(1);
      expect(screen.getAllByRole('columnheader')).toHaveLength(5);
      await user.click(screen.getByRole('button', { name: 'Desktop' }));
      expect(fills(container)).toHaveLength(3);
    });

    it('passes bandProps through, after the chart’s own, and areaProps to the series alone', () => {
      const { container } = renderChart({
        data: forecast,
        bands: [range],
        bandProps: { fillOpacity: 0.5, className: 'my-band' },
        areaProps: { className: 'my-area' },
      });
      expect(fills(container)[0]).toHaveAttribute('fill-opacity', '0.5');
      expect(container.querySelectorAll('.my-band')).toHaveLength(1);
      expect(container.querySelectorAll('.my-area')).toHaveLength(2);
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

    it('shows the values the data holds, even stacked as shares', async () => {
      const { container } = renderChart({ type: 'percent' });
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Desktop150');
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
      const { container } = renderChart({ defaultHiddenSeries: ['mobile'] });
      await focusCategory(container, 1);
      expect(tooltip(container)).not.toHaveTextContent('Mobile');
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
    it('is drawn below with hasLegend, a toggle per series in its color', () => {
      const { container } = renderChart({ hasLegend: true });
      const legend = container.querySelector('.chart-legend')!;
      expect(legend.previousElementSibling).toHaveClass('chart-plot');
      const buttons = within(legend as HTMLElement).getAllByRole('button');
      expect(buttons.map(button => button.textContent)).toEqual([
        'Desktop',
        'Mobile',
      ]);
      expect(buttons[0].querySelector('rect')).toHaveAttribute(
        'fill',
        'var(--bulma-primary)'
      );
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
      expect(fills(container)).toHaveLength(1);
      expect(screen.getAllByRole('columnheader')).toHaveLength(3);
      await user.click(desktop);
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith([]);
      expect(fills(container)).toHaveLength(2);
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
      expect(fills(container)).toHaveLength(1);
    });

    it('follows hiddenSeries when the caller holds it', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [hidden, setHidden] = useState<string[]>(['desktop']);
        return (
          <>
            <AreaChart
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
      await user.click(screen.getByRole('button', { name: 'Mobile' }));
      expect(screen.getByRole('status')).toHaveTextContent('desktop,mobile');
    });
  });

  describe('the right axis’ format', () => {
    // Mobile is drawn against the right axis and written as a share.
    const rightSeries: AreaChartProps['series'] = [
      series[0],
      { ...series[1], yAxisId: 'right' },
    ];
    const formats: Partial<AreaChartProps> = {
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

    it('writes a percent chart’s right axis as shares, as it writes the left', () => {
      const { container } = renderChart({ ...formats, type: 'percent' });
      expect(ticks(container, 'right')).not.toHaveLength(0);
      expect(ticks(container, 'right')).toEqual(ticks(container, 'left'));
      for (const tick of ticks(container, 'right')) {
        expect(tick).toMatch(/^\d+%$/);
      }
      expect(firstRow()).toEqual(['120 visits', '90.0%']);
    });

    it('writes a split series drawn against the right axis with them', async () => {
      const { container } = renderChart({
        ...formats,
        type: 'split',
        series: [{ ...series[0], yAxisId: 'right' }],
      });
      expect(firstRow()).toEqual(['120.0%']);
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Desktop150.0%');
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
    const oneSeries: AreaChartProps['series'] = [
      { name: 'value', label: 'Value' },
    ];

    it('leaves out a point’s value wider than its category, and keeps the rest', () => {
      const chart = (width: number) => (
        <AreaChart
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

  describe('a reference line on the right axis', () => {
    // The two axes scaled apart, so a line drawn against the wrong one lies
    // elsewhere: 100 is a quarter of the way up the left and halfway up the
    // right.
    const axes: Partial<AreaChartProps> = {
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

  describe('sizing and rendering', () => {
    it('follows its container with a percentage width', () => {
      const { container } = render(
        <AreaChart
          label="Visitors"
          data={data}
          dataKey="month"
          series={series}
        />
      );
      expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
      expect(
        screen.getByRole('table', { name: 'Visitors' })
      ).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <AreaChart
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
          <AreaChart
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
