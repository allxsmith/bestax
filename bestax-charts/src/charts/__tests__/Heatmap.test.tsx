import { createRef } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ReferenceArea } from 'recharts';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { Heatmap, type HeatmapProps } from '../Heatmap';

// Hours of on-call pages by day: three days, three hours, one hour of one
// day never logged.
const pages = [
  { day: 'Mon', hour: '9:00', count: 4 },
  { day: 'Mon', hour: '12:00', count: 1 },
  { day: 'Mon', hour: '15:00', count: 0 },
  { day: 'Tue', hour: '9:00', count: 2 },
  { day: 'Tue', hour: '12:00', count: 8 },
  { day: 'Tue', hour: '15:00', count: 3 },
  { day: 'Wed', hour: '9:00', count: 6 },
  { day: 'Wed', hour: '15:00', count: 5 },
];

const dataKey = { x: 'hour', y: 'day', value: 'count' };

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<HeatmapProps> = {}) =>
  render(
    <Heatmap
      label="Pages by hour"
      data={pages}
      dataKey={dataKey}
      width={600}
      height={300}
      {...props}
    />
  );

const surfaceOf = (container: HTMLElement) =>
  container.querySelector<SVGSVGElement>('svg.recharts-surface')!;

/** The cells drawn, row by row. */
const cells = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<SVGRectElement>('rect.chart-cell'));

/** The ring the keyboard draws: its outer rectangle, or none. */
const ringOf = (container: HTMLElement) =>
  container.querySelector<SVGRectElement>(
    'svg.recharts-surface g[pointer-events="none"] rect'
  );

const tooltip = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.chart-tooltip');

/**
 * Moves the pointer to the middle of a cell, over `target` (the cell itself
 * unless something is drawn over it). jsdom puts every element at the
 * viewport's top left, so a point in the drawing is the same client point.
 */
const pointAt = async (cell: SVGRectElement, target: Element = cell) => {
  const at = (name: string) => Number(cell.getAttribute(name));
  fireEvent.mouseMove(target, {
    clientX: at('x') + at('width') / 2,
    clientY: at('y') + at('height') / 2,
  });
  await act(async () => {});
};

/** Moves the pointer off the plot. */
const leave = async (container: HTMLElement) => {
  fireEvent.mouseLeave(container.querySelector('.chart-plot')!);
  await act(async () => {});
};

/** Focuses the drawing as Tab does, then presses `keys` in turn. */
const press = async (
  container: HTMLElement,
  ...keys: (string | { key: string; ctrlKey?: boolean; altKey?: boolean })[]
) => {
  const surface = surfaceOf(container);
  if (document.activeElement !== surface) act(() => surface.focus());
  for (const key of keys) {
    fireEvent.keyDown(surface, typeof key === 'string' ? { key } : key);
  }
  await act(async () => {});
};

describe('Heatmap', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing named the same', () => {
      const { container } = renderChart();
      expect(
        screen.getByRole('figure', { name: 'Pages by hour' })
      ).toBeInTheDocument();
      const surface = screen.getByRole('application', {
        name: 'Pages by hour',
      });
      expect(surface).toHaveAttribute('tabindex', '0');
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
    });

    it('describes the figure and the drawing with description', () => {
      renderChart({ description: 'Tuesday noon pages most.' });
      expect(
        screen.getByRole('figure', { name: 'Pages by hour' })
      ).toHaveAccessibleDescription('Tuesday noon pages most.');
      expect(
        screen.getByRole('application', { name: 'Pages by hour' })
      ).toHaveAccessibleDescription('Tuesday noon pages most.');
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'pages', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'pages');
    });

    it('draws its caption with showLabel', () => {
      const { container } = renderChart({ showLabel: true });
      expect(container.querySelector('figcaption')).not.toHaveClass(
        'is-sr-only'
      );
    });
  });

  describe('the data table', () => {
    it('lays the grid out as a table, a row per y and a column per x', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Pages by hour' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows).toHaveLength(4);
      expect(
        within(rows[0])
          .getAllByRole('columnheader')
          .map(cell => cell.textContent)
      ).toEqual(['day / hour', '9:00', '12:00', '15:00']);
      expect(
        rows.slice(1).map(row => within(row).getByRole('rowheader').textContent)
      ).toEqual(['Mon', 'Tue', 'Wed']);
      expect(
        within(rows[2])
          .getAllByRole('cell')
          .map(cell => cell.textContent)
      ).toEqual(['2', '8', '3']);
    });

    it('lists a cell the data leaves out as empty', () => {
      renderChart();
      const rows = within(screen.getByRole('table')).getAllByRole('row');
      expect(
        within(rows[3])
          .getAllByRole('cell')
          .map(cell => cell.textContent)
      ).toEqual(['6', 'No data', '5']);
    });

    it('heads the first column with the axis titles, and translates empty', () => {
      renderChart({
        xAxisLabel: 'Hour',
        yAxisLabel: 'Day',
        labels: { empty: 'Keine Daten' },
      });
      const rows = within(screen.getByRole('table')).getAllByRole('row');
      expect(within(rows[0]).getAllByRole('columnheader')[0]).toHaveTextContent(
        'Day / Hour'
      );
      expect(rows[3]).toHaveTextContent('Keine Daten');
    });

    it('shows the table on screen with showTable', () => {
      renderChart({ showTable: true });
      expect(screen.getByRole('table').parentElement).toHaveClass(
        'table-container'
      );
      expect(screen.getByRole('table').closest('.is-sr-only')).toBeNull();
    });

    it('writes values with valueFormatter and unit', () => {
      renderChart({
        valueFormatter: value => value.toFixed(1),
        unit: ' pages',
      });
      const rows = within(screen.getByRole('table')).getAllByRole('row');
      expect(within(rows[1]).getAllByRole('cell')[0]).toHaveTextContent(
        '4.0 pages'
      );
    });

    it("writes values in the LocaleProvider's locale", () => {
      render(
        <LocaleProvider locale="de-DE">
          <Heatmap
            label="Korrelation"
            data={[{ a: 'x', b: 'y', r: 0.25 }]}
            dataKey={{ x: 'a', y: 'b', value: 'r' }}
            width={300}
            height={200}
          />
        </LocaleProvider>
      );
      expect(screen.getByRole('table')).toHaveTextContent('0,25');
    });
  });

  describe('the categories', () => {
    it('orders each axis by first appearance', () => {
      const { container } = renderChart({
        data: [
          { day: 'Tue', hour: 'b', count: 1 },
          { day: 'Mon', hour: 'a', count: 2 },
          { day: 'Tue', hour: 'a', count: 3 },
        ],
      });
      const ticks = Array.from(
        container.querySelectorAll('.recharts-cartesian-axis-tick-value')
      ).map(tick => tick.textContent);
      expect(ticks).toEqual(['b', 'a', 'Tue', 'Mon']);
      const rows = within(screen.getByRole('table')).getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Tue13');
      expect(rows[2]).toHaveTextContent('MonNo data2');
    });

    it('takes the order xCategories and yCategories give, then the rest', () => {
      renderChart({
        xCategories: ['15:00', '9:00'],
        yCategories: ['Wed', 'Thu'],
      });
      const rows = within(screen.getByRole('table')).getAllByRole('row');
      expect(
        within(rows[0])
          .getAllByRole('columnheader')
          .map(cell => cell.textContent)
      ).toEqual(['day / hour', '15:00', '9:00', '12:00']);
      expect(
        rows.slice(1).map(row => within(row).getByRole('rowheader').textContent)
      ).toEqual(['Wed', 'Thu', 'Mon', 'Tue']);
      // A listed category no row has is a row of empty cells.
      expect(rows[2]).toHaveTextContent('ThuNo dataNo dataNo data');
    });

    it('reads nested keys, takes number categories, and draws the first of two rows for a cell', () => {
      renderChart({
        data: [
          { at: { year: 2024, team: 'Ops' }, n: 3 },
          { at: { year: 2024, team: 'Ops' }, n: 9 },
          { at: { year: 2025, team: 'Ops' }, n: 4 },
          { at: { year: null, team: 'Ops' }, n: 5 },
          { at: { year: 2026, team: { name: 'Dev' } }, n: 6 },
        ],
        dataKey: { x: 'at.year', y: 'at.team', value: 'n' },
      });
      const rows = within(screen.getByRole('table')).getAllByRole('row');
      expect(rows).toHaveLength(2);
      expect(rows[0]).toHaveTextContent('at.team / at.year20242025');
      expect(rows[1]).toHaveTextContent('Ops34');
    });

    it('lists a value that is not a number as empty', () => {
      renderChart({
        data: [
          { day: 'Mon', hour: 'a', count: '7' },
          { day: 'Mon', hour: 'b', count: Number.NaN },
          { day: 'Mon', hour: 'c', count: null },
        ],
      });
      expect(screen.getByRole('table')).toHaveTextContent(
        'MonNo dataNo dataNo data'
      );
    });
  });

  describe('the cells', () => {
    it('draws a cell for each pair of categories, filling the plot', () => {
      const { container } = renderChart();
      const drawn = cells(container);
      expect(drawn).toHaveLength(9);
      const sizes = (name: string) =>
        new Set(drawn.map(cell => Number(cell.getAttribute(name)).toFixed(3)));
      expect(sizes('width').size).toBe(1);
      expect(sizes('height').size).toBe(1);
      // The first row is drawn at the top, as a table reads.
      const ys = drawn.map(cell => Number(cell.getAttribute('y')));
      expect(ys[0]).toBeLessThan(ys[3]);
      expect(ys[3]).toBeLessThan(ys[6]);
    });

    it('colors a sequential scale from a tint of primary to primary', () => {
      const { container } = renderChart();
      const drawn = cells(container);
      // Tue 12:00 holds the highest value, 8; Mon 15:00 the lowest, 0.
      expect(drawn[4]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(drawn[2]).toHaveAttribute(
        'fill',
        'color-mix(in oklab, var(--bulma-primary) 15%, var(--bulma-scheme-main))'
      );
      // 4 is halfway.
      expect(drawn[0]).toHaveAttribute(
        'fill',
        'color-mix(in oklab, var(--bulma-primary) 57.5%, var(--bulma-scheme-main))'
      );
    });

    it('hatches an empty cell', () => {
      const { container } = renderChart();
      const empty = cells(container)[7];
      const fill = empty.getAttribute('fill')!;
      expect(fill).toMatch(/^url\(#bestax-heatmap-empty-[\w-]+\)$/);
      const id = fill.slice(5, -1);
      expect(container.querySelector(`pattern#${id}`)).not.toBeNull();
    });

    it('runs from lowColor to highColor when given both', () => {
      const { container } = renderChart({
        lowColor: 'warning',
        highColor: 'danger',
      });
      const drawn = cells(container);
      expect(drawn[2]).toHaveAttribute('fill', 'var(--bulma-warning)');
      expect(drawn[4]).toHaveAttribute('fill', 'var(--bulma-danger)');
      expect(drawn[0]).toHaveAttribute(
        'fill',
        'color-mix(in oklab, var(--bulma-danger) 50%, var(--bulma-warning))'
      );
    });

    it('colors a diverging scale from danger through the background to info', () => {
      const { container } = renderChart({
        data: [
          { a: 'x', b: 'p', r: -1 },
          { a: 'y', b: 'p', r: 0 },
          { a: 'z', b: 'p', r: 0.5 },
          { a: 'w', b: 'p', r: 1 },
        ],
        dataKey: { x: 'a', y: 'b', value: 'r' },
        colorScale: 'diverging',
      });
      expect(cells(container).map(cell => cell.getAttribute('fill'))).toEqual([
        'var(--bulma-danger)',
        'var(--bulma-scheme-main)',
        'color-mix(in oklab, var(--bulma-info) 50%, var(--bulma-scheme-main))',
        'var(--bulma-info)',
      ]);
    });

    it('spans the domain it is given, past whose ends a value takes the end color', () => {
      const { container } = renderChart({ domain: [2, 6] });
      const drawn = cells(container);
      expect(drawn[4]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(drawn[6]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(drawn[1]).toHaveAttribute(
        'fill',
        'color-mix(in oklab, var(--bulma-primary) 15%, var(--bulma-scheme-main))'
      );
    });

    it('writes each value in its cell with showLabels, where it fits', () => {
      const { container, rerender } = renderChart();
      const labelsOf = () =>
        Array.from(
          container.querySelectorAll('svg.recharts-surface text[paint-order]')
        ).map(text => text.textContent);
      expect(labelsOf()).toEqual([]);
      rerender(
        <Heatmap
          label="Pages by hour"
          data={pages}
          dataKey={dataKey}
          width={600}
          height={300}
          showLabels
        />
      );
      expect(labelsOf()).toEqual(['4', '1', '0', '2', '8', '3', '6', '5']);
      rerender(
        <Heatmap
          label="Pages by hour"
          data={pages}
          dataKey={dataKey}
          width={600}
          height={300}
          showLabels
          unit=" pages a day, on average, this quarter"
        />
      );
      expect(labelsOf()).toEqual([]);
    });

    it('prefixes its classes with ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bx-">
          <Heatmap
            label="Pages by hour"
            data={pages}
            dataKey={dataKey}
            width={600}
            height={300}
          />
        </ConfigProvider>
      );
      expect(container.querySelectorAll('rect.bx-chart-cell')).toHaveLength(9);
      expect(container.querySelector('.bx-chart-scale')).not.toBeNull();
    });
  });

  describe('the legend', () => {
    const legendOf = (container: HTMLElement) =>
      container.querySelector<HTMLElement>('.chart-scale');

    it('shows the scale below the chart, hidden from screen readers', () => {
      const { container } = renderChart();
      const legend = legendOf(container)!;
      expect(legend).toHaveAttribute('aria-hidden', 'true');
      expect(legend.previousElementSibling).toHaveClass('chart-plot');
      const strip = legend.querySelectorAll('svg')[0];
      const pieces = strip.querySelectorAll('rect');
      expect(pieces).toHaveLength(40);
      // Each piece shows the value at its middle.
      expect(pieces[0]).toHaveAttribute(
        'fill',
        'color-mix(in oklab, var(--bulma-primary) 16.1%, var(--bulma-scheme-main))'
      );
      expect(pieces[39]).toHaveAttribute(
        'fill',
        'color-mix(in oklab, var(--bulma-primary) 98.9%, var(--bulma-scheme-main))'
      );
      expect(
        Array.from(strip.querySelectorAll('text')).map(text => text.textContent)
      ).toEqual(['0', '8']);
      // The grid has an empty cell, so the legend says what one looks like.
      expect(legend).toHaveTextContent('No data');
    });

    it('leaves the empty swatch off when labels.empty is blank', () => {
      const { container, rerender } = renderChart({ labels: { empty: '' } });
      // The strip, and no swatch beside it.
      expect(legendOf(container)!.querySelectorAll('svg')).toHaveLength(1);
      // A grid with no values has nothing else to show, so no legend.
      rerender(
        <Heatmap
          label="Pages by hour"
          data={[{ day: 'Mon', hour: '9:00', count: null }]}
          dataKey={dataKey}
          labels={{ empty: '' }}
          width={600}
          height={300}
        />
      );
      expect(legendOf(container)).toBeNull();
    });

    it('titles the legend with valueLabel, and puts it on top', () => {
      const { container } = renderChart({
        valueLabel: 'Pages',
        legendPosition: 'top',
      });
      const legend = legendOf(container)!;
      expect(legend.firstElementChild).toHaveTextContent('Pages');
      expect(legend.nextElementSibling).toHaveClass('chart-plot');
    });

    it('marks the middle of a diverging scale', () => {
      const { container } = renderChart({
        data: [
          { a: 'x', b: 'p', r: -0.4 },
          { a: 'y', b: 'p', r: 0.8 },
        ],
        dataKey: { x: 'a', y: 'b', value: 'r' },
        colorScale: 'diverging',
      });
      const legend = legendOf(container)!;
      expect(
        Array.from(legend.querySelectorAll('text')).map(
          text => text.textContent
        )
      ).toEqual(['-0.8', '0', '0.8']);
      // Every cell has a value, so there's no empty swatch.
      expect(legend).not.toHaveTextContent('No data');
      const pieces = legend.querySelectorAll('svg rect');
      expect(pieces[0]).toHaveAttribute(
        'fill',
        expect.stringContaining('danger')
      );
      expect(pieces[39]).toHaveAttribute(
        'fill',
        expect.stringContaining('info')
      );
    });

    it('marks the middle a domain of three gives', () => {
      const { container } = renderChart({
        colorScale: 'diverging',
        domain: [0, 2, 8],
      });
      expect(
        Array.from(legendOf(container)!.querySelectorAll('text')).map(
          text => text.textContent
        )
      ).toEqual(['0', '2', '8']);
      // 2 is the middle, the background.
      expect(cells(container)[3]).toHaveAttribute(
        'fill',
        'var(--bulma-scheme-main)'
      );
    });

    it('shows only the empty swatch for a grid with no values, and nothing for no grid', () => {
      const { container, rerender } = renderChart({
        data: [],
        xCategories: ['a'],
        yCategories: ['b'],
        valueLabel: 'Pages',
      });
      const legend = legendOf(container)!;
      expect(legend.querySelectorAll('text')).toHaveLength(0);
      expect(legend).toHaveTextContent('No data');
      expect(legend).not.toHaveTextContent('Pages');
      rerender(
        <Heatmap
          label="Pages by hour"
          data={[]}
          dataKey={dataKey}
          width={600}
          height={300}
        />
      );
      expect(legendOf(container)).toBeNull();
    });

    it('draws none with hasLegend false', () => {
      const { container } = renderChart({ hasLegend: false });
      expect(legendOf(container)).toBeNull();
    });
  });

  describe('the axes', () => {
    /** The text of each tick an axis draws, in order. */
    const tickTexts = (container: HTMLElement, axis: 'xAxis' | 'yAxis') =>
      Array.from(
        container.querySelectorAll(
          `.recharts-${axis}-tick-labels .recharts-cartesian-axis-tick-value`
        )
      ).map(tick => tick.textContent);

    it('draws each category once on an axis that shows every tick', async () => {
      const { container } = renderChart({
        xAxisProps: { interval: 0 },
        yAxisProps: { interval: 0 },
      });
      // The axes lay out over a few renders, as the y axis measures its
      // ticks, and a tick left from an earlier one would show here.
      await act(async () => {});
      expect(tickTexts(container, 'xAxis')).toEqual(['9:00', '12:00', '15:00']);
      expect(tickTexts(container, 'yAxis')).toEqual(['Mon', 'Tue', 'Wed']);
    });

    it('takes the ticks xAxisProps and yAxisProps give', async () => {
      const { container } = renderChart({
        xAxisProps: { ticks: ['12:00'] },
        yAxisProps: { ticks: ['Tue', 'Wed'] },
      });
      await act(async () => {});
      expect(tickTexts(container, 'xAxis')).toEqual(['12:00']);
      expect(tickTexts(container, 'yAxis')).toEqual(['Tue', 'Wed']);
    });

    it('keeps a tick per category when the axis props leave ticks undefined', async () => {
      const { container } = renderChart({
        xAxisProps: { ticks: undefined, interval: 0 },
        yAxisProps: { ticks: undefined, interval: 0 },
      });
      await act(async () => {});
      expect(tickTexts(container, 'xAxis')).toEqual(['9:00', '12:00', '15:00']);
      expect(tickTexts(container, 'yAxis')).toEqual(['Mon', 'Tue', 'Wed']);
    });

    it('titles the axes and hides them on request', () => {
      const { container, rerender } = renderChart({
        xAxisLabel: 'Hour',
        yAxisLabel: 'Day',
      });
      const text = container.querySelector('svg.recharts-surface')!.textContent;
      expect(text).toContain('Hour');
      expect(text).toContain('Day');
      rerender(
        <Heatmap
          label="Pages by hour"
          data={pages}
          dataKey={dataKey}
          width={600}
          height={300}
          hasXAxis={false}
          hasYAxis={false}
        />
      );
      expect(
        container.querySelectorAll('.recharts-cartesian-axis-tick-value')
      ).toHaveLength(0);
    });

    it('passes xAxisProps, yAxisProps and chartProps to Recharts, after its own', () => {
      const { container } = renderChart({
        xAxisProps: { orientation: 'top' },
        yAxisProps: { reversed: false },
        chartProps: { margin: { top: 40 } },
      });
      expect(
        container.querySelector('.recharts-xAxis.xAxis')
      ).toBeInTheDocument();
      const drawn = cells(container);
      // The first row is at the bottom now.
      expect(Number(drawn[0].getAttribute('y'))).toBeGreaterThan(
        Number(drawn[6].getAttribute('y'))
      );
      expect(
        Math.min(...drawn.map(cell => Number(cell.getAttribute('y'))))
      ).toBe(70);
    });

    it('draws against the axes xAxisProps and yAxisProps name', async () => {
      const { container } = renderChart({
        xAxisProps: { xAxisId: 'hours' },
        yAxisProps: { yAxisId: 'days' },
      });
      expect(cells(container)).toHaveLength(9);
      await pointAt(cells(container)[4]);
      expect(tooltip(container)).toHaveTextContent('12:00dayTue');
    });

    it("draws no cell in a column the x axis doesn't have", () => {
      // An x axis made to read another key has none of the grid's columns.
      const { container } = renderChart({
        xAxisProps: { dataKey: 'elsewhere' },
      });
      expect(cells(container)).toHaveLength(0);
      // The table still lists every cell.
      expect(
        within(screen.getByRole('table')).getAllByRole('row')
      ).toHaveLength(4);
    });

    it('draws its children inside the chart', () => {
      const { container } = renderChart({
        children: <ReferenceArea x1="9:00" x2="12:00" fill="red" />,
      });
      expect(
        container.querySelector('.recharts-reference-area')
      ).toBeInTheDocument();
    });
  });

  describe('the keyboard', () => {
    it('starts on the first cell when Tab reaches the drawing', async () => {
      const { container } = renderChart();
      await press(container);
      expect(tooltip(container)).toHaveTextContent('hour9:00dayMoncount4');
      const ring = ringOf(container)!;
      const first = cells(container)[0];
      expect(Number(ring.getAttribute('x'))).toBe(
        Number(first.getAttribute('x')) + 2
      );
      expect(Number(ring.getAttribute('y'))).toBe(
        Number(first.getAttribute('y')) + 2
      );
    });

    it('moves a column or a row with the arrow keys, and stops at the edges', async () => {
      const { container } = renderChart();
      await press(container, 'ArrowRight', 'ArrowRight', 'ArrowRight');
      expect(tooltip(container)).toHaveTextContent('15:00dayMoncount0');
      await press(container, 'ArrowDown', 'ArrowDown', 'ArrowDown');
      expect(tooltip(container)).toHaveTextContent('15:00dayWedcount5');
      await press(container, 'ArrowLeft');
      expect(tooltip(container)).toHaveTextContent('12:00dayWedcountNo data');
      await press(container, 'ArrowUp');
      expect(tooltip(container)).toHaveTextContent('12:00dayTuecount8');
    });

    it('goes to the ends of a row with Home and End, and of the grid with Ctrl', async () => {
      const { container } = renderChart();
      await press(container, 'ArrowDown', 'End');
      expect(tooltip(container)).toHaveTextContent('15:00dayTue');
      await press(container, 'Home');
      expect(tooltip(container)).toHaveTextContent('9:00dayTue');
      await press(container, { key: 'End', ctrlKey: true });
      expect(tooltip(container)).toHaveTextContent('15:00dayWed');
      await press(container, { key: 'Home', ctrlKey: true });
      expect(tooltip(container)).toHaveTextContent('9:00dayMon');
    });

    it('leaves other keys, and keys with Alt or Ctrl, to the browser', async () => {
      const { container } = renderChart();
      await press(container);
      const surface = surfaceOf(container);
      const keys = [
        { key: 'ArrowRight', altKey: true },
        { key: 'ArrowRight', metaKey: true },
        { key: 'ArrowRight', ctrlKey: true },
        { key: 'a' },
      ];
      for (const key of keys) {
        expect(fireEvent.keyDown(surface, key)).toBe(true);
      }
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('9:00dayMon');
      expect(fireEvent.keyDown(surface, { key: 'ArrowRight' })).toBe(false);
    });

    it('reads a reversed of undefined as the default, drawing and moving alike', async () => {
      const { container } = renderChart({
        yAxisProps: { reversed: undefined },
      });
      const drawn = cells(container);
      expect(Number(drawn[0].getAttribute('y'))).toBeLessThan(
        Number(drawn[6].getAttribute('y'))
      );
      await press(container, 'ArrowDown');
      expect(tooltip(container)).toHaveTextContent('9:00dayTue');
    });

    it('sends Home and End to the left and right, and with Ctrl to the top left and bottom right, on reversed axes', async () => {
      const { container } = renderChart({
        xAxisProps: { reversed: true },
        yAxisProps: { reversed: false },
      });
      // Column 0 is drawn on the right, and row 0 at the bottom.
      await press(container, 'Home');
      expect(tooltip(container)).toHaveTextContent('15:00dayMon');
      await press(container, 'End');
      expect(tooltip(container)).toHaveTextContent('9:00dayMon');
      await press(container, { key: 'Home', ctrlKey: true });
      expect(tooltip(container)).toHaveTextContent('15:00dayWed');
      await press(container, { key: 'End', ctrlKey: true });
      expect(tooltip(container)).toHaveTextContent('9:00dayMon');
    });

    it('moves the way the arrows point when an axis is reversed', async () => {
      const { container } = renderChart({
        xAxisProps: { reversed: true },
        yAxisProps: { reversed: false },
      });
      await press(container, 'ArrowLeft', 'ArrowUp');
      expect(tooltip(container)).toHaveTextContent('12:00dayTue');
    });

    it('hides the ring and the tooltip when the drawing loses focus, and comes back where it was', async () => {
      const { container } = renderChart();
      await press(container, 'ArrowRight');
      act(() => surfaceOf(container).blur());
      await act(async () => {});
      expect(ringOf(container)).toBeNull();
      expect(tooltip(container)).toBeNull();
      await press(container);
      expect(tooltip(container)).toHaveTextContent('12:00dayMon');
    });

    it('shows no ring when a click focuses the drawing, until a key is pressed', async () => {
      const { container } = renderChart();
      const surface = surfaceOf(container);
      fireEvent.mouseDown(surface);
      act(() => surface.focus());
      fireEvent.mouseUp(surface);
      await act(async () => {});
      expect(ringOf(container)).toBeNull();
      expect(tooltip(container)).toBeNull();
      await press(container, 'ArrowDown');
      expect(tooltip(container)).toHaveTextContent('9:00dayTue');
    });

    it('goes on from the cell under the pointer', async () => {
      const { container } = renderChart();
      const surface = surfaceOf(container);
      await pointAt(cells(container)[4]);
      fireEvent.mouseDown(surface);
      act(() => surface.focus());
      fireEvent.mouseUp(surface);
      await press(container, 'ArrowRight');
      expect(tooltip(container)).toHaveTextContent('15:00dayTue');
      expect(ringOf(container)).not.toBeNull();
    });

    it('hides the tooltip with Escape until the keyboard moves again', async () => {
      const { container } = renderChart();
      const wrapper = () =>
        container.querySelector<HTMLElement>('.recharts-tooltip-wrapper')!;
      await press(container, 'ArrowRight');
      expect(wrapper().style.visibility).toBe('visible');
      await press(container, 'Escape');
      expect(wrapper().style.visibility).toBe('hidden');
      await press(container, 'ArrowRight');
      expect(wrapper().style.visibility).toBe('visible');
      expect(tooltip(container)).toHaveTextContent('15:00dayMon');
    });

    it('hands the cells to the keyboard when Tab reaches the drawing under a resting pointer', async () => {
      const { container } = renderChart();
      await pointAt(cells(container)[5]);
      expect(tooltip(container)).toHaveTextContent('15:00dayTue');
      await press(container);
      expect(tooltip(container)).toHaveTextContent('9:00dayMon');
      expect(ringOf(container)).not.toBeNull();
      await press(container, 'ArrowRight');
      expect(tooltip(container)).toHaveTextContent('12:00dayMon');
    });

    it('takes a press beside the drawing for no click on it', async () => {
      const { container } = renderChart();
      // Pressed on the plot around the drawing, and released off the plot.
      fireEvent.mouseDown(container.querySelector('.chart-plot')!);
      await press(container);
      expect(ringOf(container)).not.toBeNull();
    });

    it('shows the ring when Tab comes back after a press released off the plot', async () => {
      const { container } = renderChart();
      const surface = surfaceOf(container);
      await press(container);
      // A press on the focused drawing, released elsewhere: no focus event
      // and no mouseup on the plot.
      fireEvent.mouseDown(surface);
      act(() => surface.blur());
      await press(container);
      expect(ringOf(container)).not.toBeNull();
      expect(tooltip(container)).toHaveTextContent('9:00dayMon');
    });

    it('ignores keys and focus aimed at something else in the plot', async () => {
      const { container } = renderChart({
        children: (
          <foreignObject>
            <button type="button">Inside</button>
          </foreignObject>
        ),
      });
      const button = screen.getByRole('button', { name: 'Inside' });
      act(() => button.focus());
      expect(fireEvent.keyDown(button, { key: 'ArrowRight' })).toBe(true);
      act(() => button.blur());
      await act(async () => {});
      expect(ringOf(container)).toBeNull();
    });

    it('does nothing in an empty grid', async () => {
      const { container } = renderChart({ data: [] });
      await press(container, 'ArrowRight');
      expect(ringOf(container)).toBeNull();
      expect(tooltip(container)).toBeNull();
    });
  });

  describe('the pointer', () => {
    it('shows the tooltip for the cell under the pointer, over the keyboard', async () => {
      const { container } = renderChart({
        xAxisLabel: 'Hour',
        yAxisLabel: 'Day',
        valueLabel: 'Pages',
      });
      await press(container);
      await pointAt(cells(container)[4]);
      const box = tooltip(container)!;
      expect(box).toHaveTextContent('Hour12:00DayTuePages8');
      // The value's swatch is the cell's color.
      expect(box.querySelector('svg rect')).toHaveAttribute(
        'fill',
        'var(--bulma-primary)'
      );
      // The pointer took over from the keyboard, whose ring goes.
      expect(ringOf(container)).toBeNull();
      await leave(container);
      expect(tooltip(container)).toBeNull();
    });

    it('finds the cell under the pointer through what is drawn over it, and rings the keyboard cell above it', async () => {
      const { container } = renderChart({
        children: (
          <ReferenceArea x1="9:00" x2="12:00" y1="Mon" y2="Tue" fill="red" />
        ),
      });
      const area = container.querySelector('.recharts-reference-area path')!;
      await pointAt(cells(container)[4], area);
      expect(tooltip(container)).toHaveTextContent('12:00dayTue');
      // Off the cells, on the axis: no cell.
      fireEvent.mouseMove(area, { clientX: 1, clientY: 1 });
      await act(async () => {});
      expect(tooltip(container)).toBeNull();
      await press(container, 'ArrowRight');
      expect(
        area.compareDocumentPosition(ringOf(container)!) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });

    it('measures the pointer from the drawing, wherever it sits and however it is scaled', async () => {
      const { container } = renderChart();
      const surface = surfaceOf(container);
      // Drawn at the plot's right, as in a right-to-left page, and at twice
      // its size.
      surface.getBoundingClientRect = () =>
        ({ left: 500, top: 20, width: 1200, height: 600 }) as DOMRect;
      const cell = cells(container)[4];
      const at = (name: string) => Number(cell.getAttribute(name));
      fireEvent.mouseMove(cell, {
        clientX: 500 + (at('x') + at('width') / 2) * 2,
        clientY: 20 + (at('y') + at('height') / 2) * 2,
      });
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('12:00dayTue');
    });

    it('finds no cell before the drawing has been drawn', async () => {
      // Recharts draws nothing at a width of 0, as before a percentage
      // width is measured.
      const { container } = renderChart({ width: 0 });
      expect(cells(container)).toHaveLength(0);
      fireEvent.mouseMove(container.querySelector('.chart-plot')!, {
        clientX: 100,
        clientY: 50,
      });
      await act(async () => {});
      expect(tooltip(container)).toBeNull();
    });

    it('says an empty cell has no data, with no swatch', async () => {
      const { container } = renderChart();
      await pointAt(cells(container)[7]);
      const box = tooltip(container)!;
      expect(box).toHaveTextContent('countNo data');
      expect(box.querySelector('svg')).toBeNull();
    });

    it('shows no tooltip with hasTooltip false, and passes tooltipProps', async () => {
      const { container, rerender } = renderChart({ hasTooltip: false });
      await pointAt(cells(container)[0]);
      expect(tooltip(container)).toBeNull();
      rerender(
        <Heatmap
          label="Pages by hour"
          data={pages}
          dataKey={dataKey}
          width={600}
          height={300}
          tooltipProps={{
            content: () => <p className="custom-tip">mine</p>,
          }}
        />
      );
      await pointAt(cells(container)[0]);
      expect(container.querySelector('.custom-tip')).toHaveTextContent('mine');
    });
  });

  it('renders on the server: the figure, the legend and the table', () => {
    const html = renderToStaticMarkup(
      <Heatmap label="Pages by hour" data={pages} dataKey={dataKey} />
    );
    expect(html).toContain('<figure');
    expect(html).toContain('chart-scale');
    expect(html).toContain('<table');
    expect(html).toContain('No data');
  });
});
