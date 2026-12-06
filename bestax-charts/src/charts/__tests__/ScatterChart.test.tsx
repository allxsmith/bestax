import { createRef, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { ReferenceArea, Scatter } from 'recharts';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { ScatterChart, type ScatterChartProps } from '../ScatterChart';

const groupA = [
  { height: 160, weight: 55, age: 30, person: 'Ana' },
  { height: 172, weight: 68, age: 42, person: 'Ben' },
  { height: 181, weight: 77, age: 25, person: 'Cy' },
];
const groupB = [
  { height: 165, weight: 72, age: 51, person: 'Dee' },
  { height: 190, weight: 92, age: 38, person: 'Eli' },
];

const series: ScatterChartProps['series'] = [
  { name: 'a', label: 'Group A', color: 'primary', data: groupA },
  { name: 'b', label: 'Group B', color: 'info', data: groupB },
];

const dataKey = { x: 'height', y: 'weight' };

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<ScatterChartProps> = {}) =>
  render(
    <ScatterChart
      label="Height and weight"
      series={series}
      dataKey={dataKey}
      width={600}
      height={300}
      {...props}
    />
  );

/** The points drawn, every series in order, not the legend's swatches. */
const points = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>(
      'svg.recharts-surface .recharts-symbols'
    )
  );

/** Moves the keyboard into the chart and on by `steps` points. */
const focusPoint = async (container: HTMLElement, steps: number) => {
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

describe('ScatterChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing named the same', () => {
      const { container } = renderChart();
      expect(
        screen.getByRole('figure', { name: 'Height and weight' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('application', { name: 'Height and weight' })
      ).toBeInTheDocument();
      // The name comes from the caption, not a <title>, which a browser
      // would show as a tooltip over the whole drawing.
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container, rerender } = renderChart();
      expect(container.querySelector('figcaption')).toHaveClass('is-sr-only');
      rerender(
        <ScatterChart
          label="Height and weight"
          series={series}
          dataKey={dataKey}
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
      renderChart({ description: 'Weight rises with height.' });
      expect(
        screen.getByRole('figure', { name: 'Height and weight' })
      ).toHaveAccessibleDescription('Weight rises with height.');
      expect(
        screen.getByRole('application', { name: 'Height and weight' })
      ).toHaveAccessibleDescription('Weight rises with height.');
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'people', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'people');
    });
  });

  describe('the data table', () => {
    it('lists every point of every series, hidden on screen', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Height and weight' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows).toHaveLength(6);
      expect(
        within(rows[0])
          .getAllByRole('columnheader')
          .map(cell => cell.textContent)
      ).toEqual(['Name', 'height', 'weight', 'Series']);
      expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent(
        'Group A 1'
      );
      expect(rows[1]).toHaveTextContent('Group A 116055Group A');
      expect(rows[5]).toHaveTextContent('Group B 219092Group B');
    });

    it('names each point by nameKey, falling back for a point without one', () => {
      renderChart({
        nameKey: 'person',
        series: [
          {
            name: 'a',
            label: 'Group A',
            data: [...groupA, { height: 150, weight: 50 }],
          },
        ],
      });
      const headers = screen
        .getAllByRole('rowheader')
        .map(cell => cell.textContent);
      expect(headers).toEqual(['Ana', 'Ben', 'Cy', 'Group A 4']);
    });

    it('reads keys with dots from nested values, as the points are placed', async () => {
      const { container } = renderChart({
        series: [
          {
            name: 'a',
            label: 'Group A',
            data: [
              { who: { name: 'Ana' }, size: { h: 160, w: 55, age: 30 } },
              // A point with a dotted key itself is read by it.
              {
                'who.name': 'Ben',
                'size.h': 172,
                who: { name: 'Nope' },
                size: { h: 999, w: 68, age: 42 },
              },
            ],
          },
        ],
        dataKey: { x: 'size.h', y: 'size.w', z: 'size.age' },
        nameKey: 'who.name',
      });
      expect(points(container)).toHaveLength(2);
      expect(
        screen
          .getAllByRole('row')
          .slice(1)
          .map(row =>
            Array.from(row.querySelectorAll('th, td'), cell => cell.textContent)
          )
      ).toEqual([
        ['Ana', '160', '55', '30'],
        ['Ben', '172', '68', '42'],
      ]);
      await focusPoint(container, 1);
      const box = tooltip(container)!;
      expect(box.querySelector('.chart-tooltip-title')).toHaveTextContent(
        /^Ben$/
      );
      expect(box).toHaveTextContent('size.h172size.w68size.age42');
    });

    it('leaves out the series column for a single series', () => {
      renderChart({ series: [series[0]] });
      expect(
        screen.getAllByRole('columnheader').map(cell => cell.textContent)
      ).toEqual(['Name', 'height', 'weight']);
    });

    it('heads the values with the axis titles and zAxisLabel', () => {
      renderChart({
        dataKey: { x: 'height', y: 'weight', z: 'age' },
        xAxisLabel: 'Height',
        yAxisLabel: 'Weight',
        zAxisLabel: 'Age',
      });
      expect(
        screen.getAllByRole('columnheader').map(cell => cell.textContent)
      ).toEqual(['Name', 'Height', 'Weight', 'Age', 'Series']);
      expect(
        Array.from(
          screen.getAllByRole('row')[1].querySelectorAll('th, td'),
          cell => cell.textContent
        )
      ).toEqual(['Group A 1', '160', '55', '30', 'Group A']);
    });

    it('heads the sizes with their key without zAxisLabel', () => {
      renderChart({ dataKey: { x: 'height', y: 'weight', z: 'age' } });
      expect(screen.getAllByRole('columnheader')[3]).toHaveTextContent('age');
    });

    it('translates its own headings with labels', () => {
      renderChart({ labels: { name: 'Nom', series: 'Groupe' } });
      const headers = screen
        .getAllByRole('columnheader')
        .map(cell => cell.textContent);
      expect(headers[0]).toBe('Nom');
      expect(headers[3]).toBe('Groupe');
    });

    it('is shown with showTable', () => {
      renderChart({ showTable: true });
      expect(
        screen.getByRole('table', { name: 'Height and weight' }).parentElement
      ).toHaveClass('table-container');
      expect(
        screen
          .getByRole('table', { name: 'Height and weight' })
          .closest('.is-sr-only')
      ).toBeNull();
    });

    it('writes y with valueFormatter and unit, and x and z each with their own', () => {
      const { rerender } = renderChart({
        dataKey: { x: 'height', y: 'weight', z: 'age' },
        series: [series[0]],
        valueFormatter: value => `~${value}`,
        unit: ' kg',
        xValueFormatter: value => `${value / 100}`,
        xUnit: ' m',
        zValueFormatter: value => `${value}+`,
        zUnit: ' yrs',
      });
      expect(screen.getAllByRole('row')[1]).toHaveTextContent(
        'Group A 11.6 m~55 kg30+ yrs'
      );
      // z takes neither y's formatter nor its unit without its own.
      rerender(
        <ScatterChart
          label="Height and weight"
          series={[series[0]]}
          dataKey={{ x: 'height', y: 'weight', z: 'age' }}
          valueFormatter={value => `~${value}`}
          unit=" kg"
          width={600}
          height={300}
        />
      );
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('~55 kg30');
      expect(screen.getAllByRole('row')[1]).not.toHaveTextContent('30 kg');
    });

    it('writes values as the LocaleProvider locale writes numbers', () => {
      render(
        <LocaleProvider locale="de-DE">
          <ScatterChart
            label="Sizes"
            series={[{ name: 'a', data: [{ height: 1234.5, weight: 2345.5 }] }]}
            dataKey={dataKey}
            width={600}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('row')[1]).toHaveTextContent(
        'a 11.234,52.345,5'
      );
    });

    it('writes a gap in the data as an empty cell', () => {
      renderChart({
        series: [{ name: 'a', data: [{ height: 160, weight: null }] }],
      });
      expect(screen.getAllByRole('cell')[1]).toHaveTextContent('');
    });
  });

  describe('series, colors and shapes', () => {
    it('draws a point per row of each series in its color', () => {
      const { container } = renderChart();
      const drawn = points(container);
      expect(drawn).toHaveLength(5);
      expect(drawn[0]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(drawn[3]).toHaveAttribute('fill', 'var(--bulma-info)');
    });

    it('takes shades and CSS colors, and the palette when none is named', () => {
      const { container } = renderChart({
        series: [
          { name: 'a', color: 'danger-60', data: groupA.slice(0, 1) },
          { name: 'b', color: '#123456', data: groupA.slice(1, 2) },
          { name: 'c', data: groupA.slice(2, 3) },
        ],
      });
      const fills = points(container).map(path => path.getAttribute('fill'));
      expect(fills).toEqual([
        'var(--bulma-danger-60)',
        '#123456',
        // The third series names no color, so it takes the palette's third.
        'var(--bulma-info)',
      ]);
    });

    it('calls a series by its name when it has no label', () => {
      renderChart({ series: [{ name: 'group', data: groupA }] });
      expect(screen.getAllByRole('rowheader')[0]).toHaveTextContent('group 1');
    });

    it('draws each series in its shape, circles by default', () => {
      const { container } = renderChart({
        series: [series[0], { ...series[1], shape: 'star' }],
      });
      const drawn = points(container);
      // A circle is drawn with arcs; a star with straight lines.
      expect(drawn[0].getAttribute('d')).toContain('A');
      expect(drawn[3].getAttribute('d')).not.toContain('A');
    });
  });

  describe('point sizes', () => {
    const widths = (container: HTMLElement) =>
      points(container).map(path => Number(path.getAttribute('width')));

    it('draws every point the same size without dataKey.z', () => {
      const { container } = renderChart({ pointSizeRange: [10, 1000] });
      expect(new Set(widths(container)).size).toBe(1);
    });

    it('sizes the points by dataKey.z, across pointSizeRange', () => {
      const { container, rerender } = renderChart({
        dataKey: { x: 'height', y: 'weight', z: 'age' },
      });
      const sized = widths(container);
      // Eli is older than Cy, so his point is bigger.
      expect(sized[4]).toBeGreaterThan(sized[2]);
      rerender(
        <ScatterChart
          label="Height and weight"
          series={series}
          dataKey={{ x: 'height', y: 'weight', z: 'age' }}
          pointSizeRange={[100, 100]}
          width={600}
          height={300}
        />
      );
      const even = widths(container);
      expect(new Set(even).size).toBe(1);
      expect(even[0]).not.toBe(sized[0]);
    });

    it('keeps the largest point of any shape inside the plot, on the edge of the data', () => {
      // Points at the ends of the axes' ranges, which nice ticks end on, drawn
      // as stars, the shape that reaches farthest for its area: about 0.94 of
      // the area's square root from the centre (19 pixels at 400, 28 at 900).
      const ends = [
        {
          name: 'ends',
          shape: 'star' as const,
          data: [
            { x: 0, y: 0, z: 1 },
            { x: 100, y: 100, z: 1 },
          ],
        },
      ];
      for (const [sizing, reach] of [
        [{ pointSizeRange: [400, 400] as [number, number] }, 19],
        // A range passed through zAxisProps is the one the points take.
        [{ zAxisProps: { range: [900, 900] } }, 28],
      ] as const) {
        const { container, unmount } = renderChart({
          series: ends,
          dataKey: { x: 'x', y: 'y', z: 'z' },
          ...sizing,
        });
        const plot = container.querySelector('clipPath rect')!;
        const left = Number(plot.getAttribute('x'));
        const right = left + Number(plot.getAttribute('width'));
        const plotTop = Number(plot.getAttribute('y'));
        const bottom = plotTop + Number(plot.getAttribute('height'));
        expect(points(container)).toHaveLength(2);
        for (const point of points(container)) {
          const x = Number(point.getAttribute('cx'));
          const y = Number(point.getAttribute('cy'));
          expect(x - reach).toBeGreaterThanOrEqual(left);
          expect(x + reach).toBeLessThanOrEqual(right);
          expect(y - reach).toBeGreaterThanOrEqual(plotTop);
          expect(y + reach).toBeLessThanOrEqual(bottom);
        }
        unmount();
      }
    });
  });

  describe('axes, grid and marks', () => {
    it('passes gridProps to the grid and zAxisProps to the size axis', () => {
      const { container } = renderChart({
        gridProps: { strokeDasharray: '1 9' },
        dataKey: { x: 'height', y: 'weight', z: 'age' },
        zAxisProps: { range: [400, 400] },
      });
      expect(
        container.querySelector('.recharts-cartesian-grid line')
      ).toHaveAttribute('stroke-dasharray', '1 9');
      // The z axis' range, passed after the chart's own, sizes every point.
      const sizes = points(container).map(point => point.getAttribute('width'));
      expect(new Set(sizes).size).toBe(1);
    });

    it('draws both grid lines by default, and fewer on request', () => {
      const { container, rerender } = renderChart();
      const has = (selector: string) =>
        container.querySelector(selector) !== null;
      expect(has('.recharts-cartesian-grid-horizontal')).toBe(true);
      expect(has('.recharts-cartesian-grid-vertical')).toBe(true);
      for (const grid of ['horizontal', 'vertical', 'none'] as const) {
        rerender(
          <ScatterChart
            label="Height and weight"
            series={series}
            dataKey={dataKey}
            width={600}
            height={300}
            grid={grid}
          />
        );
        expect(has('.recharts-cartesian-grid-horizontal')).toBe(
          grid === 'horizontal'
        );
        expect(has('.recharts-cartesian-grid-vertical')).toBe(
          grid === 'vertical'
        );
      }
    });

    it('writes the ticks of both axes with their formatters', () => {
      const { container } = renderChart({
        xValueFormatter: value => `${value}x`,
        valueFormatter: value => `${value}y`,
      });
      const ticks = (axis: string) =>
        Array.from(
          container.querySelectorAll(
            `.recharts-${axis}-tick-labels .recharts-cartesian-axis-tick-value`
          )
        ).map(tick => tick.textContent);
      for (const [axis, suffix] of [
        ['xAxis', 'x'],
        ['yAxis', 'y'],
      ]) {
        expect(ticks(axis).length).toBeGreaterThan(0);
        expect(ticks(axis).every(tick => tick!.endsWith(suffix))).toBe(true);
      }
    });

    it('titles the axes and hides them on request', () => {
      const { container, rerender } = renderChart({
        xAxisLabel: 'Height',
        yAxisLabel: 'Weight',
      });
      const labels = Array.from(
        container.querySelectorAll('.recharts-label')
      ).map(label => label.textContent);
      expect(labels).toEqual(expect.arrayContaining(['Height', 'Weight']));
      rerender(
        <ScatterChart
          label="Height and weight"
          series={series}
          dataKey={dataKey}
          width={600}
          height={300}
          hasXAxis={false}
          hasYAxis={false}
        />
      );
      expect(container.querySelector('.recharts-xAxis')).toBeNull();
      expect(container.querySelector('.recharts-yAxis')).toBeNull();
    });

    it('passes the axis props through after its own', () => {
      const { container } = renderChart({
        xAxisProps: { hide: true },
        yAxisProps: { hide: true },
      });
      expect(container.querySelector('.recharts-cartesian-axis')).toBeNull();
    });

    it('draws reference lines with their labels and colors', () => {
      const { container } = renderChart({
        referenceLines: [
          { y: 70, label: 'Average', color: 'danger' },
          { x: 175, label: 'Tall' },
        ],
      });
      const lines = container.querySelectorAll('.recharts-reference-line-line');
      expect(lines).toHaveLength(2);
      expect(lines[0]).toHaveAttribute('stroke', 'var(--bulma-danger)');
      expect(lines[1].getAttribute('stroke')).toContain(
        '--bulma-chart-reference-color'
      );
      expect(container).toHaveTextContent('Average');
      expect(container).toHaveTextContent('Tall');
    });

    it('draws a reference line with yAxisId right against its one y axis', () => {
      const lineAt = (yAxisId?: 'right') => {
        const { container, unmount } = renderChart({
          referenceLines: [{ y: 70, yAxisId }],
        });
        const line = container.querySelector('.recharts-reference-line-line');
        const y = line?.getAttribute('y1');
        unmount();
        return y;
      };
      expect(Number(lineAt('right'))).toBeGreaterThan(0);
      expect(lineAt('right')).toBe(lineAt());
    });

    it('draws no points for an empty series, and every other series its own', () => {
      // Recharts reads the chart's data for a Scatter given none, so a
      // Scatter per series would draw Group B's points for an empty Group A.
      const { container } = renderChart({
        series: [{ ...series[0], data: [] }, series[1]],
      });
      expect(
        points(container).map(point => point.getAttribute('fill'))
      ).toEqual(['var(--bulma-info)', 'var(--bulma-info)']);
    });

    it('passes scatterProps and chartProps through, and draws its children', () => {
      const { container } = renderChart({
        scatterProps: { className: 'my-scatter' },
        chartProps: { className: 'my-chart' },
        children: <ReferenceArea x1={160} x2={170} className="my-area" />,
      });
      // One Scatter draws every point.
      expect(container.querySelectorAll('.my-scatter')).toHaveLength(1);
      expect(container.querySelector('.my-chart')).not.toBeNull();
      expect(container.querySelector('.my-area')).not.toBeNull();
    });
  });

  describe('the tooltip', () => {
    it('shows the point under the keyboard focus, named by its series and place', async () => {
      const { container } = renderChart({
        dataKey: { x: 'height', y: 'weight', z: 'age' },
        xAxisLabel: 'Height',
        zAxisLabel: 'Age',
        xUnit: ' cm',
        unit: ' kg',
        zUnit: ' yrs',
      });
      await focusPoint(container, 0);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box.querySelector('.chart-tooltip-title')).toHaveTextContent(
        /^Group A 1$/
      );
      expect(box).toHaveTextContent('Height160 cm');
      expect(box).toHaveTextContent('weight55 kg');
      expect(box).toHaveTextContent('Age30 yrs');
      expect(box).not.toHaveTextContent('Series');
    });

    it('steps through the points of every series in turn', async () => {
      const { container } = renderChart({ nameKey: 'person' });
      const seen: string[] = [];
      for (let step = 0; step < 6; step += 1) {
        await focusPoint(container, step === 0 ? 0 : 1);
        seen.push(
          tooltip(container)!.querySelector('.chart-tooltip-title')!
            .textContent!
        );
      }
      // It stops on the last point.
      expect(seen).toEqual(['Ana', 'Ben', 'Cy', 'Dee', 'Eli', 'Eli']);
    });

    it('still steps through every series after the pointer leaves a point', async () => {
      // Recharts' keys go on reading the Scatter a pointer last left, so with
      // a Scatter per series they'd stop at the end of Group A.
      const { container } = renderChart({ nameKey: 'person' });
      const first = points(container)[0];
      fireEvent.mouseEnter(first);
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('Ana');
      fireEvent.mouseLeave(first);
      fireEvent.mouseLeave(container.querySelector('.recharts-wrapper')!);
      await focusPoint(container, 4);
      expect(
        tooltip(container)!.querySelector('.chart-tooltip-title')
      ).toHaveTextContent('Eli');
    });

    it('leaves out a value the point has none for, such as its size, which the table keeps', async () => {
      const { container } = renderChart({
        series: [
          {
            name: 'a',
            label: 'Group A',
            data: [
              { height: 160, weight: 55, age: 0, person: 'Ana' },
              { height: 172, weight: 68, age: null, person: 'Ben' },
              { height: 181, weight: 77, person: 'Cy' },
              // Not drawn, with no y, so the keys pass it by.
              { height: 190, weight: null, age: 30, person: 'Dee' },
            ],
          },
        ],
        dataKey: { x: 'height', y: 'weight', z: 'age' },
        nameKey: 'person',
      });
      const lines = () =>
        Array.from(
          tooltip(container)!.querySelectorAll('.chart-tooltip-row')
        ).map(row => row.textContent);
      await focusPoint(container, 0);
      // A size of 0 is a value.
      expect(lines()).toEqual(['height160', 'weight55', 'age0']);
      await focusPoint(container, 1);
      expect(lines()).toEqual(['height172', 'weight68']);
      await focusPoint(container, 1);
      expect(lines()).toEqual(['height181', 'weight77']);
      // Dee isn't drawn, so the keys stay on Cy, and the table keeps Dee.
      await focusPoint(container, 1);
      expect(lines()).toEqual(['height181', 'weight77']);
      expect(screen.getAllByRole('row')[2]).toHaveTextContent(/^Ben17268$/);
      expect(screen.getAllByRole('row')[4]).toHaveTextContent(/^Dee19030$/);
    });

    it('titles a named point by its name, with its series as a line', async () => {
      const { container } = renderChart({
        nameKey: 'person',
        series: [series[0], { ...series[1], shape: 'star' }],
      });
      await focusPoint(container, 3);
      const box = tooltip(container)!;
      expect(box.querySelector('.chart-tooltip-title')).toHaveTextContent(
        'Dee'
      );
      expect(box).toHaveTextContent('SeriesGroup B');
      // The series line's swatch draws the series' shape.
      expect(box.querySelector('svg .recharts-symbols')).not.toBeNull();
    });

    it('leaves out the series line for a single series', async () => {
      const { container } = renderChart({
        nameKey: 'person',
        series: [series[0]],
      });
      await focusPoint(container, 0);
      expect(tooltip(container)).toHaveTextContent('Ana');
      expect(tooltip(container)).not.toHaveTextContent('Series');
    });

    it('skips a hidden series', async () => {
      const { container } = renderChart({
        nameKey: 'person',
        defaultHiddenSeries: ['a'],
      });
      await focusPoint(container, 0);
      expect(tooltip(container)).toHaveTextContent('Dee');
    });

    it.each([
      ['no x', { height: null, weight: 70 }],
      ['no y', { height: 170, weight: null }],
      ['an x that is no number', { height: 'n/a', weight: 70 }],
    ])(
      'steps past a point with %s to every drawn point after it',
      async (_, gap) => {
        const { container } = renderChart({
          nameKey: 'person',
          series: [
            {
              ...series[0],
              data: [groupA[0], { ...gap, person: 'Gap' }, groupA[1]],
            },
            series[1],
          ],
        });
        const surface = container.querySelector<SVGSVGElement>(
          'svg.recharts-surface'
        )!;
        act(() => surface.focus());
        await act(async () => {});
        const titles = [];
        for (let step = 0; step < 5; step += 1) {
          titles.push(
            tooltip(container)?.querySelector('.chart-tooltip-title')
              ?.textContent
          );
          fireEvent.keyDown(surface, { key: 'ArrowRight' });
          await act(async () => {});
        }
        // The undrawn point is no stop, and the keys reach the last group.
        expect(titles).toEqual(['Ana', 'Ben', 'Dee', 'Eli', 'Eli']);
        expect(points(container)).toHaveLength(4);
        // The data table still lists it.
        expect(screen.getAllByRole('row')).toHaveLength(6);
        expect(screen.getByRole('rowheader', { name: 'Gap' })).toBeDefined();
      }
    );

    /** The tooltip titles from focusing the chart, then each ArrowRight. */
    const keyTitles = async (container: HTMLElement, presses: number) => {
      const surface = container.querySelector<SVGSVGElement>(
        'svg.recharts-surface'
      )!;
      act(() => surface.focus());
      await act(async () => {});
      const titles = [];
      for (let step = 0; step <= presses; step += 1) {
        if (step) {
          fireEvent.keyDown(surface, { key: 'ArrowRight' });
          await act(async () => {});
        }
        titles.push(
          tooltip(container)?.querySelector('.chart-tooltip-title')?.textContent
        );
      }
      return titles;
    };

    it('reads each axis as its props set it: a category axis, and another key', async () => {
      const days = [
        { day: 'Mon', weight: 60, person: 'Ana' },
        { day: null, weight: 65, person: 'Gap' },
        { day: 'Wed', weight: 70, person: 'Ben' },
        { day: 'Thu', weight: 75, person: 'Cy' },
      ];
      const category = renderChart({
        nameKey: 'person',
        series: [{ ...series[0], data: days }],
        dataKey: { x: 'day', y: 'weight' },
        xAxisProps: { type: 'category' },
      });
      // Every point with a day is drawn and reached, and the one without is
      // no stop.
      expect(points(category.container)).toHaveLength(3);
      expect(await keyTitles(category.container, 3)).toEqual([
        'Ana',
        'Ben',
        'Cy',
        'Cy',
      ]);
      category.unmount();
      // An x axis that reads another key places the points by it.
      const { container } = renderChart({
        nameKey: 'person',
        series: [
          {
            ...series[0],
            data: [
              { ...groupA[0], cm: 160 },
              { ...groupA[1], height: null, cm: 172 },
            ],
          },
        ],
        xAxisProps: { dataKey: 'cm' },
      });
      expect(points(container)).toHaveLength(2);
      expect(await keyTitles(container, 1)).toEqual(['Ana', 'Ben']);
    });

    it('places a category only when Recharts can, and reads scatterProps’ key on the y axis', async () => {
      // A category axis takes strings, dates and numbers, not a boolean.
      const category = renderChart({
        nameKey: 'person',
        series: [
          {
            ...series[0],
            data: [
              { day: 'Mon', weight: 60, person: 'Ana' },
              { day: true, weight: 65, person: 'Gap' },
              { day: 'Wed', weight: 70, person: 'Ben' },
            ],
          },
        ],
        dataKey: { x: 'day', y: 'weight' },
        xAxisProps: { type: 'category' },
      });
      expect(await keyTitles(category.container, 2)).toEqual([
        'Ana',
        'Ben',
        'Ben',
      ]);
      category.unmount();
      // The y axis reads the Scatter's own key before its own, as Recharts does.
      const { container } = renderChart({
        nameKey: 'person',
        series: [
          {
            ...series[0],
            data: [
              { ...groupA[0], kg: 55 },
              { ...groupA[1], weight: null, kg: 68 },
            ],
          },
        ],
        scatterProps: { dataKey: 'kg' },
      });
      expect(points(container)).toHaveLength(2);
      expect(await keyTitles(container, 1)).toEqual(['Ana', 'Ben']);
    });

    it('reads an auto axis as Recharts does: a category across, a number up', async () => {
      const { container } = renderChart({
        nameKey: 'person',
        series: [
          {
            ...series[0],
            data: [
              { day: 'Mon', weight: 60, person: 'Ana' },
              { day: 'Tue', weight: 'n/a', person: 'Gap' },
              { day: 'Wed', weight: 70, person: 'Ben' },
            ],
          },
        ],
        dataKey: { x: 'day', y: 'weight' },
        xAxisProps: { type: 'auto' },
        yAxisProps: { type: 'auto' },
      });
      // The days are categories across, and a weight that is no number has
      // no place up the chart, so its point is no stop.
      expect(points(container)).toHaveLength(2);
      expect(await keyTitles(container, 2)).toEqual(['Ana', 'Ben', 'Ben']);
    });

    it('shows nothing for a point the chart did not draw', async () => {
      const { container } = renderChart({
        children: (
          <Scatter
            data={[{ height: 150, weight: 50 }]}
            className="extra"
            isAnimationActive={false}
          />
        ),
      });
      const extra = container.querySelector('.extra .recharts-scatter-symbol');
      fireEvent.mouseEnter(extra!);
      await act(async () => {});
      expect(tooltip(container)).toBeNull();
      // The keyboard can step past the chart's own points onto the extra
      // series' place, where there's nothing to show.
      await focusPoint(container, 6);
      expect(tooltip(container)).toBeNull();
    });

    it('is not drawn with hasTooltip false', async () => {
      const { container } = renderChart({ hasTooltip: false });
      await focusPoint(container, 1);
      expect(tooltip(container)).toBeNull();
    });

    it('passes tooltipProps through', async () => {
      const { container } = renderChart({
        tooltipProps: { content: () => <p className="custom-tip">mine</p> },
      });
      await focusPoint(container, 1);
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
        'Group A',
        'Group B',
      ]);
      expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');
    });

    it('draws each series’ shape as its swatch', () => {
      renderChart({
        hasLegend: true,
        series: [series[0], { ...series[1], shape: 'star' }],
      });
      const swatch = (name: string) =>
        screen
          .getByRole('button', { name })
          .querySelector<SVGPathElement>('.recharts-symbols')!;
      expect(swatch('Group A').getAttribute('d')).toContain('A');
      expect(swatch('Group B').getAttribute('d')).not.toContain('A');
      expect(swatch('Group B')).toHaveAttribute('fill', 'var(--bulma-info)');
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

    it('hides and shows a series, and reports it, keeping it in the table', async () => {
      const user = userEvent.setup();
      const onHiddenSeriesChange = vi.fn();
      const { container } = renderChart({
        hasLegend: true,
        onHiddenSeriesChange,
      });
      const groupAButton = screen.getByRole('button', { name: 'Group A' });
      await user.click(groupAButton);
      expect(groupAButton).toHaveAttribute('aria-pressed', 'false');
      expect(groupAButton).toHaveClass('has-text-grey');
      expect(groupAButton.querySelector('.recharts-symbols')).toHaveAttribute(
        'fill',
        'none'
      );
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith(['a']);
      expect(points(container)).toHaveLength(2);
      expect(screen.getAllByRole('row')).toHaveLength(6);
      await user.click(groupAButton);
      expect(groupAButton).toHaveAttribute('aria-pressed', 'true');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith([]);
      expect(points(container)).toHaveLength(5);
    });

    it('starts from defaultHiddenSeries', () => {
      const { container } = renderChart({
        hasLegend: true,
        defaultHiddenSeries: ['b'],
      });
      expect(screen.getByRole('button', { name: 'Group B' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      expect(points(container)).toHaveLength(3);
    });

    it('follows hiddenSeries when the caller holds it', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [hidden, setHidden] = useState<string[]>(['a']);
        return (
          <>
            <ScatterChart
              label="Height and weight"
              series={series}
              dataKey={dataKey}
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
      expect(screen.getByRole('button', { name: 'Group A' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      await user.click(screen.getByRole('button', { name: 'Group B' }));
      expect(screen.getByRole('status')).toHaveTextContent('a,b');
    });
  });

  describe('sizing and rendering', () => {
    it('follows its container with a percentage width', () => {
      const { container } = render(
        <ScatterChart label="People" series={series} dataKey={dataKey} />
      );
      // No ResizeObserver in jsdom, so there's no size to draw at yet; the
      // figure and table are there all the same.
      expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
      expect(screen.getByRole('table', { name: 'People' })).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <ScatterChart
          label="People"
          series={series}
          dataKey={dataKey}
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
          <ScatterChart
            label="People"
            series={series}
            dataKey={dataKey}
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
      expect(screen.getByRole('button', { name: 'Group A' })).toHaveClass(
        'bestax-button',
        'bestax-is-ghost'
      );
      expect(container.querySelector('.chart')).toBeNull();
    });
  });
});
