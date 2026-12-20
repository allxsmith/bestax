import { createRef, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { RadialBarChart, type RadialBarChartProps } from '../RadialBarChart';
import type { ChartSlice } from '../PieChart';

const data: ChartSlice[] = [
  { name: 'Move', value: 300, color: 'danger' },
  { name: 'Exercise', value: 600, color: 'success' },
  { name: 'Stand', value: 100, color: 'info' },
];

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<RadialBarChartProps> = {}) =>
  render(
    <RadialBarChart
      label="Daily goals"
      data={data}
      width={600}
      height={300}
      {...props}
    />
  );

const bars = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>(
      'path.recharts-radial-bar-sector'
    )
  );

const tracks = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>(
      'path.recharts-radial-bar-background-sector'
    )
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

/** The radii of a sector's two arcs: its outer edge, then its inner one. */
const radii = (sector: SVGPathElement) =>
  Array.from(path(sector).matchAll(/A ([\d.]+),/g), match => Number(match[1]));

/** Where a sector's outer arc ends. */
const end = (sector: SVGPathElement) =>
  path(sector)
    .match(/A [\d.]+,[\d.]+,0, \d,\d, ([\d.-]+),([\d.-]+)/)!
    .slice(1)
    .map(Number);

const labelTexts = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGTextElement>('.recharts-label-list text')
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

describe('RadialBarChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing named the same', () => {
      const { container } = renderChart();
      expect(
        screen.getByRole('figure', { name: 'Daily goals' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('application', { name: 'Daily goals' })
      ).toBeInTheDocument();
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container, rerender } = renderChart();
      expect(container.querySelector('figcaption')).toHaveClass('is-sr-only');
      rerender(
        <RadialBarChart
          label="Daily goals"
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
      renderChart({ description: 'Exercise is the furthest along.' });
      expect(
        screen.getByRole('figure', { name: 'Daily goals' })
      ).toHaveAccessibleDescription('Exercise is the furthest along.');
      expect(
        screen.getByRole('application', { name: 'Daily goals' })
      ).toHaveAccessibleDescription('Exercise is the furthest along.');
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'goals', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'goals');
    });
  });

  describe('the data table', () => {
    it('lists every bar with its value and share of max, hidden on screen', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Daily goals' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows[0]).toHaveTextContent('NameValueOf maximum');
      // With no max, the largest value is the full ring.
      expect(rows[1]).toHaveTextContent('Move30050%');
      expect(rows[2]).toHaveTextContent('Exercise600100%');
      expect(within(rows[2]).getByRole('rowheader')).toHaveTextContent(
        'Exercise'
      );
    });

    it('is shown with showTable, headed by labels', () => {
      renderChart({
        showTable: true,
        labels: { name: 'Goal', value: 'Done', share: 'Part' },
      });
      const table = screen.getByRole('table', { name: 'Daily goals' });
      expect(table.parentElement).toHaveClass('table-container');
      expect(table.closest('.is-sr-only')).toBeNull();
      expect(within(table).getAllByRole('row')[0]).toHaveTextContent(
        'GoalDonePart'
      );
    });

    it('writes values with valueFormatter and unit', () => {
      renderChart({ valueFormatter: value => `~${value}`, unit: ' kcal' });
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Move~300 kcal');
    });

    it('writes values as the LocaleProvider locale writes numbers', () => {
      render(
        <LocaleProvider locale="de-DE">
          <RadialBarChart
            label="Goals"
            data={[{ name: 'Move', value: 1234.5 }]}
            width={600}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('cell')[0]).toHaveTextContent('1.234,5');
    });
  });

  describe('bars and colors', () => {
    it('draws a ring per slice in its color, from the inside out', () => {
      const { container } = renderChart();
      const paths = bars(container);
      expect(paths).toHaveLength(3);
      expect(paths[0]).toHaveAttribute('fill', 'var(--bulma-danger)');
      expect(paths[1]).toHaveAttribute('fill', 'var(--bulma-success)');
      expect(radii(paths[0])[0]).toBeLessThan(radii(paths[2])[0]);
    });

    it('takes shades and CSS colors, and the palette when none is named', () => {
      const { container } = renderChart({
        data: [
          { name: 'Move', value: 1, color: 'danger-60' },
          { name: 'Exercise', value: 1, color: '#123456' },
          { name: 'Stand', value: 1 },
        ],
      });
      expect(bars(container).map(bar => bar.getAttribute('fill'))).toEqual([
        'var(--bulma-danger-60)',
        '#123456',
        'var(--bulma-info)',
      ]);
    });

    it('draws a track behind each bar by default, and none without hasBackground', () => {
      const { container, rerender } = renderChart();
      expect(tracks(container)).toHaveLength(3);
      expect(tracks(container)[0].getAttribute('fill')).toContain(
        '--bulma-chart-track-color'
      );
      rerender(
        <RadialBarChart
          label="Daily goals"
          data={data}
          width={600}
          height={300}
          hasBackground={false}
        />
      );
      expect(tracks(container)).toHaveLength(0);
    });

    it('draws no axis of its own', () => {
      const { container } = renderChart();
      expect(container.querySelector('.recharts-polar-angle-axis-line')).toBe(
        null
      );
      expect(
        container.querySelector('.recharts-polar-angle-axis-tick-value')
      ).toBe(null);
    });
  });

  describe('scale and shape', () => {
    it('makes the largest value a full ring by default, from the top', () => {
      const { container } = renderChart();
      const [move, exercise] = bars(container);
      expect(start(exercise)[0]).toBe(300);
      // A full ring ends a hair short of where it starts.
      expect(end(exercise)[0]).toBeCloseTo(300, 1);
      // Half of the largest runs clockwise to six o'clock.
      expect(end(move)[0]).toBeCloseTo(300, 1);
      expect(end(move)[1]).toBeGreaterThan(150);
    });

    it('measures every bar against max', () => {
      const { container } = renderChart({ max: 1200 });
      const exercise = bars(container)[1];
      // Half of 1200 runs to six o'clock.
      expect(end(exercise)[0]).toBeCloseTo(300, 1);
      expect(end(exercise)[1]).toBeGreaterThan(150);
    });

    it('keeps to max when a value is past it, drawing that bar a full ring', () => {
      const { container } = renderChart({ max: 300 });
      const [move, exercise] = bars(container);
      // Move is max itself, a full ring: the scale didn't stretch to 600.
      expect(end(move)[0]).toBeCloseTo(300, 1);
      expect(end(move)[1]).toBeLessThan(150);
      expect(end(exercise)[0]).toBeCloseTo(300, 1);
      expect(end(exercise)[1]).toBeLessThan(150);
    });

    it('keeps the scale when the largest bar is hidden', () => {
      const { container } = renderChart({ hiddenSeries: ['Exercise'] });
      const [move] = bars(container);
      expect(bars(container)).toHaveLength(2);
      expect(end(move)[1]).toBeGreaterThan(150);
    });

    it('draws empty bars for a chart of zeros, and of values that are not numbers', () => {
      const { container } = renderChart({
        data: [
          { name: 'Move', value: 0 },
          { name: 'Stand', value: 'n/a' as never },
        ],
      });
      expect(tracks(container)).toHaveLength(2);
      expect(screen.getAllByRole('cell')[2]).toHaveTextContent('n/a');
    });

    it('starts the bars at startAngle', () => {
      const { container } = renderChart({ startAngle: 0, endAngle: 360 });
      const [x, y] = start(bars(container)[0]);
      expect(x).toBeGreaterThan(300);
      expect(y).toBeCloseTo(150);
    });

    it('draws each ring barSize pixels wide', () => {
      const { container } = renderChart({ barSize: 10 });
      const [outer, inner] = radii(bars(container)[0]);
      expect(outer - inner).toBeCloseTo(10);
    });
  });

  describe('labels', () => {
    it('writes no labels by default', () => {
      const { container } = renderChart();
      expect(labelTexts(container)).toHaveLength(0);
    });

    it('writes a label too long for its bar in the strong text color, on the track', () => {
      // A goal not started yet, and one barely started: neither bar has
      // room for its value, so the invert would sit on the light track.
      const { container } = renderChart({
        showLabels: true,
        data: [
          { name: 'Move', value: 0, color: 'danger' },
          { name: 'Exercise', value: 600, color: 'success' },
          { name: 'Stand', value: 10, color: 'info' },
        ],
      });
      const fills = labelTexts(container).map(text =>
        text.getAttribute('fill')
      );
      expect(fills[0]).toContain('--bulma-chart-label-color');
      expect(fills[1]).toBe('var(--bulma-success-invert)');
      expect(fills[2]).toContain('--bulma-chart-label-color');
    });

    it('writes each value at the start of its bar in its invert color', () => {
      const { container } = renderChart({
        showLabels: true,
        valueFormatter: value => `${value} kcal`,
        data: [...data, { name: 'Sleep', value: 50, color: '#123456' }],
      });
      const texts = labelTexts(container);
      expect(texts.map(text => text.textContent)).toEqual([
        '300 kcal',
        '600 kcal',
        '100 kcal',
        '50 kcal',
      ]);
      expect(texts[0]).toHaveAttribute('fill', 'var(--bulma-danger-invert)');
      expect(texts[3].getAttribute('fill')).toContain(
        '--bulma-chart-text-color'
      );
    });
  });

  describe('the tooltip and the keyboard', () => {
    it('shows the first bar on focus, its value and share', async () => {
      const { container } = renderChart({ unit: ' kcal' });
      await press(container);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('Move300 kcal');
      expect(box).toHaveTextContent('Of maximum50%');
    });

    it('moves through the bars with the arrow keys, marking no cursor', async () => {
      const { container } = renderChart();
      await press(container, 'ArrowRight', 'ArrowRight');
      expect(tooltip(container)).toHaveTextContent('Stand100');
      await press(container, 'ArrowLeft');
      expect(tooltip(container)).toHaveTextContent('Exercise600');
      expect(container.querySelector('.recharts-tooltip-cursor')).toBeNull();
    });

    it('leaves out a hidden bar, still reading shares against max', async () => {
      const { container } = renderChart({
        defaultHiddenSeries: ['Move'],
        max: 800,
      });
      await press(container);
      expect(tooltip(container)).toHaveTextContent('Exercise600');
      expect(tooltip(container)).toHaveTextContent('Of maximum75%');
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
    it('is drawn below with hasLegend, a toggle per bar', () => {
      const { container } = renderChart({ hasLegend: true });
      const legend = container.querySelector('.chart-legend')!;
      expect(legend.previousElementSibling).toHaveClass('chart-plot');
      expect(
        within(legend as HTMLElement)
          .getAllByRole('button')
          .map(button => button.textContent)
      ).toEqual(['Move', 'Exercise', 'Stand']);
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

    it('hides and shows a bar, and reports it', async () => {
      const user = userEvent.setup();
      const onHiddenSeriesChange = vi.fn();
      const { container } = renderChart({
        hasLegend: true,
        onHiddenSeriesChange,
      });
      const move = screen.getByRole('button', { name: 'Move' });
      await user.click(move);
      expect(move).toHaveAttribute('aria-pressed', 'false');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith(['Move']);
      expect(bars(container)).toHaveLength(2);
      expect(bars(container)[0]).toHaveAttribute(
        'fill',
        'var(--bulma-success)'
      );
      expect(screen.getAllByRole('row')).toHaveLength(4);
      await user.click(move);
      expect(bars(container)).toHaveLength(3);
    });

    it('starts from defaultHiddenSeries', () => {
      renderChart({ hasLegend: true, defaultHiddenSeries: ['Stand'] });
      expect(screen.getByRole('button', { name: 'Stand' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
    });

    it('follows hiddenSeries when the caller holds it', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [hidden, setHidden] = useState<string[]>(['Stand']);
        return (
          <>
            <RadialBarChart
              label="Daily goals"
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
      const { container } = render(<Controlled />);
      expect(bars(container)).toHaveLength(2);
      await user.click(screen.getByRole('button', { name: 'Move' }));
      expect(screen.getByRole('status')).toHaveTextContent('Stand,Move');
    });
  });

  describe('pass-through props', () => {
    it('passes radialBarProps and chartProps through, and draws its children', () => {
      const { container } = renderChart({
        radialBarProps: { className: 'my-bars' },
        chartProps: { className: 'my-chart', innerRadius: 20 },
        children: (
          <defs>
            <pattern id="my-pattern" />
          </defs>
        ),
      });
      expect(container.querySelector('.my-bars')).not.toBeNull();
      expect(container.querySelector('.my-chart')).not.toBeNull();
      expect(container.querySelector('#my-pattern')).not.toBeNull();
      // The innermost ring starts from the hole chartProps asks for.
      expect(radii(bars(container)[0])[1]).toBeLessThan(30);
    });
  });

  describe('sizing and rendering', () => {
    it('follows its container with a percentage width', () => {
      const { container } = render(
        <RadialBarChart label="Goals" data={data} />
      );
      expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
      expect(screen.getByRole('table', { name: 'Goals' })).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <RadialBarChart label="Goals" data={data} width={600} height={300} />
      );
      expect(html).toContain('<figure');
      expect(html).toContain('<table');
    });

    it('prefixes its classes under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <RadialBarChart
            label="Goals"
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
      expect(screen.getByRole('button', { name: 'Move' })).toHaveClass(
        'bestax-button'
      );
      expect(container.querySelector('.chart')).toBeNull();
    });
  });
  describe('max that measures nothing', () => {
    it('ignores a max that is not more than 0, and draws below zero as empty', () => {
      for (const max of [0, -5]) {
        const { unmount } = renderChart({
          max,
          data: [
            { name: 'Move', value: 300 },
            { name: 'Debt', value: -50 },
          ],
        });
        // The largest value stands for the full ring instead.
        const rows = screen.getAllByRole('row');
        expect(rows[1]).toHaveTextContent('Move300100%');
        expect(rows[2]).toHaveTextContent('Debt-50');
        unmount();
      }
    });
  });
});
