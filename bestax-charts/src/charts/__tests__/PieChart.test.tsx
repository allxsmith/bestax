import { createRef, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { PieChart, type ChartSlice, type PieChartProps } from '../PieChart';
import { labelWidth } from '../../internal/slices';

const data: ChartSlice[] = [
  { name: 'Online', value: 540, color: 'primary' },
  { name: 'Retail', value: 320, color: 'info' },
  { name: 'Phone', value: 140, color: 'success' },
];

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<PieChartProps> = {}) =>
  render(
    <PieChart
      label="Sales by channel"
      data={data}
      width={600}
      height={300}
      {...props}
    />
  );

const sectors = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('.recharts-pie-sector path')
  );

/** A sector's path, its whitespace collapsed. */
const path = (sector: SVGPathElement) =>
  sector.getAttribute('d')!.replace(/\s+/g, ' ');

/** Where a sector's outline starts. */
const start = (sector: SVGPathElement) =>
  path(sector)
    .match(/^M ([\d.-]+),([\d.-]+)/)!
    .slice(1)
    .map(Number);

const labelTexts = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGTextElement>('.recharts-pie-label-text')
  );

/** Moves the keyboard into the chart, then presses each key in turn. */
const press = async (container: HTMLElement, ...keys: string[]) => {
  const surface = container.querySelector<SVGSVGElement>(
    'svg.recharts-surface'
  );
  act(() => surface!.focus());
  for (const key of keys) fireEvent.keyDown(surface!, { key });
  await act(async () => {});
};

const tooltip = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.chart-tooltip');

describe('PieChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing named the same', () => {
      const { container } = renderChart();
      expect(
        screen.getByRole('figure', { name: 'Sales by channel' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('application', { name: 'Sales by channel' })
      ).toBeInTheDocument();
      // The name comes from the caption, not a <title>, which a browser
      // would show as a tooltip over the whole drawing.
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container, rerender } = renderChart();
      expect(container.querySelector('figcaption')).toHaveClass('is-sr-only');
      rerender(
        <PieChart
          label="Sales by channel"
          data={data}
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
      renderChart({ description: 'Online makes up over half of sales.' });
      expect(
        screen.getByRole('figure', { name: 'Sales by channel' })
      ).toHaveAccessibleDescription('Online makes up over half of sales.');
      expect(
        screen.getByRole('application', { name: 'Sales by channel' })
      ).toHaveAccessibleDescription('Online makes up over half of sales.');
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
    it('lists every slice with its value and share, hidden on screen', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Sales by channel' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows[0]).toHaveTextContent('NameValueShare');
      expect(rows[1]).toHaveTextContent('Online54054%');
      expect(rows[3]).toHaveTextContent('Phone14014%');
      expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent(
        'Online'
      );
    });

    it('is shown with showTable, headed by labels', () => {
      renderChart({
        showTable: true,
        labels: { name: 'Channel', value: 'Sales', share: 'Part' },
      });
      const table = screen.getByRole('table', { name: 'Sales by channel' });
      expect(table.parentElement).toHaveClass('table-container');
      expect(table.closest('.is-sr-only')).toBeNull();
      expect(within(table).getAllByRole('row')[0]).toHaveTextContent(
        'ChannelSalesPart'
      );
    });

    it('writes values with valueFormatter and unit', () => {
      renderChart({ valueFormatter: value => `$${value}`, unit: 'k' });
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Online$540k54%');
    });

    it('writes values as the LocaleProvider locale writes numbers', () => {
      render(
        <LocaleProvider locale="de-DE">
          <PieChart
            label="Sales"
            data={[{ name: 'Online', value: 1234.5 }]}
            width={600}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('cell')[0]).toHaveTextContent('1.234,5');
    });

    it('writes a value that is not a number as text, and its share as none', () => {
      renderChart({
        data: [
          { name: 'Online', value: 'n/a' as never },
          { name: 'Retail', value: 10 },
        ],
      });
      const cells = screen.getAllByRole('cell');
      expect(cells[0]).toHaveTextContent('n/a');
      expect(cells[1]).toHaveTextContent('0%');
      expect(cells[3]).toHaveTextContent('100%');
    });

    it('gives no share of a total of nothing', () => {
      renderChart({ data: [{ name: 'Online', value: 0 }] });
      expect(screen.getAllByRole('cell')[1]).toHaveTextContent('0%');
    });
  });

  describe('slices and colors', () => {
    it('draws a sector per slice in its color, edged with the stroke token', () => {
      const { container } = renderChart();
      const paths = sectors(container);
      expect(paths).toHaveLength(3);
      expect(paths[0]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(paths[1]).toHaveAttribute('fill', 'var(--bulma-info)');
      expect(paths[0].getAttribute('stroke')).toContain(
        '--bulma-chart-stroke-color'
      );
      expect(paths[0]).toHaveAttribute('stroke-width', '1');
    });

    it('takes shades and CSS colors, and the palette when none is named', () => {
      const { container } = renderChart({
        data: [
          { name: 'Online', value: 1, color: 'danger-60' },
          { name: 'Retail', value: 1, color: '#123456' },
          { name: 'Phone', value: 1 },
        ],
      });
      const fills = sectors(container).map(sector =>
        sector.getAttribute('fill')
      );
      // The third slice names no color, so it takes the palette's third.
      expect(fills).toEqual([
        'var(--bulma-danger-60)',
        '#123456',
        'var(--bulma-info)',
      ]);
    });

    it('draws thicker borders with strokeWidth, or none with 0', () => {
      const { container, rerender } = renderChart({ strokeWidth: 3 });
      expect(sectors(container)[0]).toHaveAttribute('stroke-width', '3');
      rerender(
        <PieChart
          label="Sales by channel"
          data={data}
          width={600}
          height={300}
          strokeWidth={0}
        />
      );
      expect(sectors(container)[0]).toHaveAttribute('stroke-width', '0');
    });
  });

  describe('shape', () => {
    // The plot is 590 by 290 inside Recharts' margin, so the pie has a
    // radius of 145 to fill, and fills 95% of it: 137.75.
    it('fills nearly all its room, from the top', () => {
      const { container } = renderChart();
      const first = sectors(container)[0];
      expect(path(first)).toContain('A 137.75,137.75');
      expect(start(first)).toEqual([300, 12.25]);
      // A full pie has no hole: each sector runs back to the middle.
      expect(path(first)).toContain('L 300,150');
    });

    it('runs the slices clockwise by default', () => {
      const { container, rerender } = renderChart();
      // The first slice is over half the pie, so the second starts on the
      // left half going clockwise.
      expect(start(sectors(container)[1])[0]).toBeLessThan(300);
      rerender(
        <PieChart
          label="Sales by channel"
          data={data}
          width={600}
          height={300}
          endAngle={450}
        />
      );
      expect(start(sectors(container)[1])[0]).toBeGreaterThan(300);
    });

    it('draws a half pie from startAngle to endAngle', () => {
      const { container } = renderChart({ startAngle: 180, endAngle: 0 });
      expect(start(sectors(container)[0])).toEqual([162.25, 150]);
    });

    it('leaves gaps between slices with paddingAngle', () => {
      const { container, rerender } = renderChart();
      const [first, second] = sectors(container);
      expect(path(first)).toContain(start(second).join(','));
      rerender(
        <PieChart
          label="Sales by channel"
          data={data}
          width={600}
          height={300}
          paddingAngle={10}
        />
      );
      const [gapped, next] = sectors(container);
      expect(path(gapped)).not.toContain(start(next).join(','));
    });

    it('draws a ring thickness pixels wide with isDonut', () => {
      const { container, rerender } = renderChart({ isDonut: true });
      expect(path(sectors(container)[0])).toContain('A 97.75,97.75');
      rerender(
        <PieChart
          label="Sales by channel"
          data={data}
          width={600}
          height={300}
          isDonut
          thickness={20}
        />
      );
      expect(path(sectors(container)[0])).toContain('A 117.75,117.75');
    });

    it('draws a full pie when the ring is thicker than the pie', () => {
      const { container } = renderChart({ isDonut: true, thickness: 500 });
      expect(path(sectors(container)[0])).toContain('L 300,150');
    });

    it('ignores thickness without isDonut', () => {
      const { container } = renderChart({ thickness: 20 });
      expect(path(sectors(container)[0])).toContain('L 300,150');
    });

    it('writes centerLabel in the middle of a donut only', () => {
      const { container, rerender } = renderChart({
        isDonut: true,
        centerLabel: '1,000 sales',
      });
      const center = container.querySelector('.recharts-label')!;
      expect(center).toHaveTextContent('1,000 sales');
      expect(center).toHaveAttribute('x', '300');
      expect(center).toHaveAttribute('y', '150');
      expect(center.getAttribute('fill')).toContain(
        '--bulma-chart-label-color'
      );
      // A third of the hole's radius, at most 24 pixels.
      expect(center).toHaveAttribute('font-size', '24');
      rerender(
        <PieChart
          label="Sales by channel"
          data={data}
          width={600}
          height={300}
          centerLabel="1,000 sales"
        />
      );
      expect(container.querySelector('.recharts-label')).toBeNull();
    });

    it('sizes the center label to the hole, at least 12 pixels', () => {
      const { container } = renderChart({
        isDonut: true,
        thickness: 120,
        centerLabel: 'Total',
      });
      expect(container.querySelector('.recharts-label')).toHaveAttribute(
        'font-size',
        '12'
      );
    });
  });

  describe('labels', () => {
    it('writes no labels by default', () => {
      const { container } = renderChart();
      expect(labelTexts(container)).toHaveLength(0);
    });

    it('writes each value beside its slice, with a line to it', () => {
      const { container } = renderChart({ showLabels: true });
      const texts = labelTexts(container);
      expect(texts.map(text => text.textContent)).toEqual([
        '540',
        '320',
        '140',
      ]);
      expect(texts[0].getAttribute('fill')).toContain(
        '--bulma-chart-text-color'
      );
      expect(
        container.querySelectorAll('.recharts-pie-label-line')
      ).toHaveLength(3);
      // The pie leaves room beside it for the labels: 80% of its room.
      expect(path(sectors(container)[0])).toContain('A 116,116');
    });

    it('writes each share with labelsType percent', () => {
      const { container } = renderChart({
        showLabels: true,
        labelsType: 'percent',
      });
      expect(labelTexts(container).map(text => text.textContent)).toEqual([
        '54%',
        '32%',
        '14%',
      ]);
    });

    it('writes the labels on the slices in their invert colors', () => {
      const { container } = renderChart({
        showLabels: true,
        labelsPosition: 'inside',
        data: [...data, { name: 'Mail', value: 100, color: '#123456' }],
      });
      const texts = labelTexts(container);
      expect(texts[0]).toHaveAttribute('fill', 'var(--bulma-primary-invert)');
      expect(texts[0]).toHaveAttribute('text-anchor', 'middle');
      // A CSS color has no invert, so its label takes the text token.
      expect(texts[3].getAttribute('fill')).toContain(
        '--bulma-chart-text-color'
      );
      expect(container.querySelector('.recharts-pie-label-line')).toBeNull();
      expect(path(sectors(container)[0])).toContain('A 137.75,137.75');
      // Halfway across the first slice, which runs from the top clockwise
      // past six o'clock, so its middle is right of center.
      expect(Number(texts[0].getAttribute('x'))).toBeGreaterThan(300);
    });

    it('writes the labels with valueFormatter', () => {
      const { container } = renderChart({
        showLabels: true,
        valueFormatter: value => `$${value}`,
      });
      expect(labelTexts(container)[0]).toHaveTextContent('$540');
    });
  });

  describe('labels beside a narrow chart', () => {
    // Shares of a made-up portfolio, whose largest slice's label is near
    // three o'clock and whose others sit all round the pie.
    const holdings: ChartSlice[] = [
      { name: 'Stocks', value: 56.4 },
      { name: 'Bonds', value: 21.3 },
      { name: 'Cash', value: 4.1 },
      { name: 'Property', value: 9.7 },
      { name: 'Gold', value: 8.5 },
    ];

    /**
     * Each label's box, from where Recharts anchors it: running right from
     * its start, left from its end, or both ways from its middle, as wide as
     * the chart reckons its text and a little over half its size each way
     * up and down. jsdom draws no text, so this checks the layout against
     * the chart's own estimate of each label's width; the
     * NarrowWithLabelsOutside story measures the drawn text in a browser.
     */
    const labelBoxes = (container: HTMLElement) =>
      labelTexts(container).map(text => {
        const x = Number(text.getAttribute('x'));
        const y = Number(text.getAttribute('y'));
        const width = labelWidth(text.textContent!, 12);
        const anchor = text.getAttribute('text-anchor');
        const left =
          anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2;
        return { left, right: left + width, top: y - 7, bottom: y + 7 };
      });

    const expectInside = (
      container: HTMLElement,
      width: number,
      height: number
    ) => {
      const boxes = labelBoxes(container);
      expect(boxes).toHaveLength(labelTexts(container).length);
      for (const box of boxes) {
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(width);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(height);
      }
    };

    it('keeps each label inside the chart, the pie shrinking to make room', () => {
      for (const width of [390, 320, 260]) {
        const { container, unmount } = renderChart({
          data: holdings,
          showLabels: true,
          labelsType: 'percent',
          isDonut: true,
          width,
          height: 300,
        });
        expect(labelTexts(container)).toHaveLength(5);
        expectInside(container, width, 300);
        unmount();
      }
    });

    it('keeps labels inside a short chart too, above and below the pie', () => {
      // A half pie over the top puts its labels above it, the middle one
      // straight up, and one under the bottom puts them below.
      for (const [startAngle, endAngle] of [
        [180, 0],
        [0, -180],
      ]) {
        const { container, unmount } = renderChart({
          data: [
            { name: 'One', value: 1 },
            { name: 'Two', value: 1 },
            { name: 'Three', value: 1 },
          ],
          showLabels: true,
          startAngle,
          endAngle,
          width: 600,
          height: 160,
        });
        expect(labelTexts(container)).toHaveLength(3);
        expectInside(container, 600, 160);
        unmount();
      }
    });

    it('follows the angles the slices take, gaps and empty slices included', () => {
      for (const props of [
        { paddingAngle: 8 },
        { startAngle: 180, endAngle: 0 },
        { startAngle: 0, endAngle: 360, paddingAngle: 4 },
      ]) {
        const { container, unmount } = renderChart({
          data: [
            { name: 'None', value: 0 },
            ...holdings,
            // Not a number, which Recharts counts as nothing.
            { name: 'Unknown', value: Number.NaN },
          ],
          showLabels: true,
          valueFormatter: value => `${value}k`,
          width: 280,
          height: 260,
          ...props,
        });
        expectInside(container, 280, 260);
        unmount();
      }
    });

    it('keeps the radius of a chart whose labels already fit', () => {
      const { container } = renderChart({
        data: holdings,
        showLabels: true,
        labelsType: 'percent',
      });
      expect(path(sectors(container)[0])).toContain('A 116,116');
    });

    it('shrinks for a label it can bring inside, down to a quarter of its room', () => {
      // At 180 pixels a side, the plot is 170 square and the room 85, so
      // the pie fills 68 and draws no smaller than 21.25. This label, on
      // the left at nine o'clock, fits once the pie is about 26.
      const { container } = renderChart({
        data: [{ name: 'Only', value: 1 }],
        showLabels: true,
        valueFormatter: () => '12,345',
        startAngle: 0,
        endAngle: 360,
        width: 180,
        height: 180,
      });
      const radius = Number(
        path(sectors(container)[0]).match(/A ([\d.]+),/)![1]
      );
      expect(radius).toBeGreaterThanOrEqual(21.25);
      expect(radius).toBeLessThan(68);
      expectInside(container, 180, 180);
    });

    it('leaves the pie its size for a label too wide to fit at any size', () => {
      const { container } = renderChart({
        data: [{ name: 'Only', value: 1 }],
        showLabels: true,
        valueFormatter: () => 'A label far wider than the chart',
        startAngle: 0,
        endAngle: 360,
        width: 200,
        height: 200,
      });
      // The plot is 190 pixels square, so the room is 95, and the pie
      // fills 80% of it, as it would with nothing to fit.
      expect(path(sectors(container)[0])).toContain('A 76,76');
    });

    it('leaves a donut its ring when pieProps sets the outer radius', () => {
      const { container } = renderChart({
        data: holdings,
        showLabels: true,
        labelsType: 'percent',
        isDonut: true,
        width: 260,
        pieProps: { outerRadius: 90 },
      });
      const [outer, inner] = path(sectors(container)[0])
        .match(/A ([\d.]+),/g)!
        .map(arc => Number(arc.slice(2, -1)));
      // The caller's radius, and the hole the full radius of 100 less the
      // 40-pixel ring gives, as before the fit.
      expect(outer).toBeCloseTo(90);
      expect(inner).toBeCloseTo(60);
    });

    it('keeps a donut its ring’s share of the radius when it draws smaller', () => {
      const { container } = renderChart({
        data: holdings,
        showLabels: true,
        labelsType: 'percent',
        isDonut: true,
        centerLabel: 'Total',
        width: 260,
      });
      const [outer, inner] = path(sectors(container)[0])
        .match(/A ([\d.]+),/g)!
        .map(arc => Number(arc.slice(2, -1)));
      // The plot is 250 pixels wide, so the pie would fill 100 and its
      // 40-pixel ring 40% of that. Drawn smaller, the ring keeps 40%.
      expect(outer).toBeLessThan(100);
      expect(inner / outer).toBeCloseTo(0.6);
      // And the radius the width estimate gives today, so a change to it
      // shows here: the story's play function measures the drawn text.
      expect(outer).toBeCloseTo(71.65, 1);
    });

    it('leaves the radius to pieProps that move the pie or its labels, or draw other data', () => {
      for (const pieProps of [
        { cx: '50%' },
        { cy: '50%' },
        { minAngle: 5 },
        { label: false },
        { dataKey: 'value' },
        { data: holdings },
      ] as PieChartProps['pieProps'][]) {
        const { container, unmount } = renderChart({
          data: holdings,
          showLabels: true,
          labelsType: 'percent',
          width: 260,
          pieProps,
        });
        // 80% of the room of a plot 250 pixels wide.
        expect(path(sectors(container)[0])).toContain('A 100,100');
        unmount();
      }
    });

    it('fits nothing when every value is zero', () => {
      const { container } = renderChart({
        data: [
          { name: 'A', value: 0 },
          { name: 'B', value: 0 },
        ],
        showLabels: true,
        width: 260,
      });
      expect(labelTexts(container)).toHaveLength(0);
    });
  });

  describe('the tooltip and the keyboard', () => {
    it('is the drawing alone that takes focus', () => {
      const { container } = renderChart();
      const stops = container.querySelectorAll('[tabindex="0"]');
      expect(stops).toHaveLength(1);
      expect(stops[0]).toHaveClass('recharts-surface');
    });

    it('shows the first slice on focus, its value and share', async () => {
      const { container } = renderChart({ unit: ' units' });
      await press(container);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('Online540 units');
      expect(box).toHaveTextContent('Share54%');
    });

    it('moves through the slices with the arrow keys', async () => {
      const { container } = renderChart();
      await press(container, 'ArrowRight', 'ArrowRight');
      expect(tooltip(container)).toHaveTextContent('Phone140');
      await press(container, 'ArrowLeft');
      expect(tooltip(container)).toHaveTextContent('Retail320');
    });

    it('hides and shows the tooltip with Enter', async () => {
      const { container } = renderChart();
      await press(container, 'ArrowRight', 'Enter');
      expect(tooltip(container)).toBeNull();
      await press(container, 'Enter');
      expect(tooltip(container)).toHaveTextContent('Retail320');
    });

    it('names the share with labels', async () => {
      const { container } = renderChart({ labels: { share: 'Part' } });
      await press(container);
      expect(tooltip(container)).toHaveTextContent('Part54%');
    });

    it('leaves out a hidden slice, giving shares of the slices shown', async () => {
      const { container } = renderChart({ defaultHiddenSeries: ['Online'] });
      await press(container);
      expect(tooltip(container)).toHaveTextContent('Retail320');
      expect(tooltip(container)).toHaveTextContent('Share69.6%');
      await press(container, 'ArrowRight', 'ArrowRight');
      expect(tooltip(container)).toHaveTextContent('Phone140');
    });

    it('is not drawn with hasTooltip false', async () => {
      const { container } = renderChart({ hasTooltip: false });
      await press(container, 'ArrowRight');
      expect(tooltip(container)).toBeNull();
    });

    it('passes tooltipProps through', async () => {
      const { container } = renderChart({
        tooltipProps: { content: () => <p className="custom-tip">mine</p> },
      });
      await press(container);
      expect(container.querySelector('.custom-tip')).toHaveTextContent('mine');
    });
  });

  describe('the legend', () => {
    it('is drawn below with hasLegend, a toggle per slice', () => {
      const { container } = renderChart({ hasLegend: true });
      const legend = container.querySelector('.chart-legend')!;
      expect(legend.previousElementSibling).toHaveClass('chart-plot');
      const buttons = within(legend as HTMLElement).getAllByRole('button');
      expect(buttons.map(button => button.textContent)).toEqual([
        'Online',
        'Retail',
        'Phone',
      ]);
      expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');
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

    it('is not drawn without hasLegend', () => {
      const { container } = renderChart();
      expect(container.querySelector('.chart-legend')).toBeNull();
    });

    it('hides and shows a slice, the rest sharing the whole, and reports it', async () => {
      const user = userEvent.setup();
      const onHiddenSeriesChange = vi.fn();
      const { container } = renderChart({
        hasLegend: true,
        onHiddenSeriesChange,
      });
      const online = screen.getByRole('button', { name: 'Online' });
      await user.click(online);
      expect(online).toHaveAttribute('aria-pressed', 'false');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith(['Online']);
      const paths = sectors(container);
      expect(paths).toHaveLength(2);
      // Retail keeps its color, and starts the pie at the top.
      expect(paths[0]).toHaveAttribute('fill', 'var(--bulma-info)');
      expect(start(paths[0])).toEqual([300, 12.25]);
      // The hidden slice stays in the data table.
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Online54054%');
      await user.click(online);
      expect(online).toHaveAttribute('aria-pressed', 'true');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith([]);
      expect(sectors(container)).toHaveLength(3);
    });

    it('starts from defaultHiddenSeries', () => {
      const { container } = renderChart({
        hasLegend: true,
        defaultHiddenSeries: ['Retail'],
      });
      expect(screen.getByRole('button', { name: 'Retail' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      expect(sectors(container)).toHaveLength(2);
    });

    it('follows hiddenSeries when the caller holds it', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [hidden, setHidden] = useState<string[]>(['Online']);
        return (
          <>
            <PieChart
              label="Sales by channel"
              data={data}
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
      expect(screen.getByRole('button', { name: 'Online' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      await user.click(screen.getByRole('button', { name: 'Retail' }));
      expect(screen.getByRole('status')).toHaveTextContent('Online,Retail');
    });

    it('draws nothing but the frame with every slice hidden', () => {
      const { container } = renderChart({
        hiddenSeries: ['Online', 'Retail', 'Phone'],
      });
      expect(sectors(container)).toHaveLength(0);
      expect(screen.getAllByRole('row')).toHaveLength(4);
    });
  });

  describe('pass-through props', () => {
    it('passes pieProps and chartProps through, and draws its children', () => {
      const { container } = renderChart({
        pieProps: { className: 'my-pie', innerRadius: 30 },
        chartProps: { className: 'my-chart' },
        children: (
          <defs>
            <pattern id="my-pattern" />
          </defs>
        ),
      });
      expect(container.querySelector('.recharts-pie.my-pie')).not.toBeNull();
      expect(path(sectors(container)[0])).toContain('A 30,30');
      expect(container.querySelector('.my-chart')).not.toBeNull();
      expect(container.querySelector('#my-pattern')).not.toBeNull();
    });
  });

  describe('sizing and rendering', () => {
    it('follows its container with a percentage width', () => {
      const { container } = render(<PieChart label="Sales" data={data} />);
      // No ResizeObserver in jsdom, so there's no size to draw at yet; the
      // figure and the table are there all the same.
      expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
      expect(screen.getByRole('table', { name: 'Sales' })).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <PieChart label="Sales" data={data} width={600} height={300} />
      );
      expect(html).toContain('<figure');
      expect(html).toContain('<table');
    });

    it('prefixes its classes under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <PieChart
            label="Sales"
            data={data}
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
      expect(screen.getByRole('button', { name: 'Online' })).toHaveClass(
        'bestax-button',
        'bestax-is-ghost'
      );
      expect(container.querySelector('.chart')).toBeNull();
    });
  });
});
