import { createRef, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { Brush, ReferenceArea } from 'recharts';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { BarChart, type BarChartProps } from '../BarChart';
import { barGapIn } from '../../internal/barLabels';

const data = [
  { month: 'Jan', online: 120, retail: 90 },
  { month: 'Feb', online: 150, retail: 60 },
  { month: 'Mar', online: 90, retail: 110 },
];

const series: BarChartProps['series'] = [
  { name: 'online', label: 'Online', color: 'primary' },
  { name: 'retail', label: 'Retail', color: 'info' },
];

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<BarChartProps> = {}) =>
  render(
    <BarChart
      label="Monthly sales"
      data={data}
      dataKey="month"
      series={series}
      width={600}
      height={300}
      {...props}
    />
  );

const bars = (container: HTMLElement, name?: string) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>(
      `${name ? `[data-series="${name}"] ` : ''}.recharts-bar-rectangle path`
    )
  );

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

describe('BarChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the chart named the same', () => {
      renderChart();
      expect(
        screen.getByRole('figure', { name: 'Monthly sales' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('application', { name: 'Monthly sales' })
      ).toBeInTheDocument();
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container, rerender } = renderChart();
      expect(container.querySelector('figcaption')).toHaveClass('is-sr-only');
      rerender(
        <BarChart
          label="Monthly sales"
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
        description: 'Online sales passed retail in February.',
      });
      expect(
        screen.getByRole('figure', { name: 'Monthly sales' })
      ).toHaveAccessibleDescription('Online sales passed retail in February.');
      expect(
        screen.getByRole('application', { name: 'Monthly sales' })
      ).toHaveAccessibleDescription('Online sales passed retail in February.');
      // The name comes from the caption, not a <title>, which a browser
      // would show as a tooltip over the whole drawing.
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
    it('lists every category and series, hidden on screen', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Monthly sales' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows[0]).toHaveTextContent('monthOnlineRetail');
      expect(rows[1]).toHaveTextContent('Jan12090');
      expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent('Jan');
    });

    it('is shown with showTable, headed by the category axis title', () => {
      renderChart({ showTable: true, xAxisLabel: 'Month' });
      const table = screen.getByRole('table', { name: 'Monthly sales' });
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
          <BarChart
            label="Sales"
            data={[{ month: 'Jan', online: 1234.5 }]}
            dataKey="month"
            series={[{ name: 'online' }]}
            width={600}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Jan1.234,5');
    });

    it('writes a gap in the data as an empty cell, and text as text', () => {
      renderChart({
        data: [{ month: 'Jan', online: null, retail: 'n/a' }, { online: 1 }],
      });
      const cells = screen.getAllByRole('cell');
      expect(cells[0]).toHaveTextContent('');
      expect(cells[1]).toHaveTextContent('n/a');
      expect(screen.getAllByRole('rowheader')[1]).toHaveTextContent('');
    });

    it('writes a range pair as "low – high" with formatter and unit', () => {
      renderChart({
        data: [{ week: '1', systolic: [118, 134] }],
        dataKey: 'week',
        unit: ' mmHg',
        series: [{ name: 'systolic' }],
      });
      expect(screen.getAllByRole('cell')[0]).toHaveTextContent(
        '118 mmHg – 134 mmHg'
      );
    });
  });

  describe('series and colors', () => {
    it('draws a bar per category for each series in its color', () => {
      const { container } = renderChart();
      const paths = bars(container);
      expect(paths).toHaveLength(6);
      expect(paths[0]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(paths[3]).toHaveAttribute('fill', 'var(--bulma-info)');
    });

    it('takes shades and CSS colors, and the palette when none is named', () => {
      const { container } = renderChart({
        series: [
          { name: 'online', color: 'danger-60' },
          { name: 'retail', color: '#123456' },
          { name: 'online' },
        ],
      });
      const fills = bars(container).map(path => path.getAttribute('fill'));
      expect(fills).toContain('var(--bulma-danger-60)');
      expect(fills).toContain('#123456');
      // The third series names no color, so it takes the palette's third.
      expect(fills).toContain('var(--bulma-info)');
    });

    it('calls a series by its name when it has no label', () => {
      renderChart({ series: [{ name: 'online' }] });
      expect(screen.getAllByRole('columnheader')[1]).toHaveTextContent(
        'online'
      );
    });
  });

  describe('types', () => {
    it('stacks the series with stacked, and some of them by stackId', () => {
      const { container, rerender } = renderChart({ type: 'stacked' });
      const stacked = bars(container);
      // Stacked bars of one category share an x position.
      expect(stacked[0].getAttribute('x')).toBe(stacked[3].getAttribute('x'));

      rerender(
        <BarChart
          label="Monthly sales"
          data={data}
          dataKey="month"
          series={[
            { name: 'online', stackId: 'a' },
            { name: 'retail', stackId: 'a' },
          ]}
          width={600}
          height={300}
        />
      );
      const byId = bars(container);
      expect(byId[0].getAttribute('x')).toBe(byId[3].getAttribute('x'));
    });

    it('draws each bar as a share of its category with percent', () => {
      const { container } = renderChart({ type: 'percent' });
      const ticks = Array.from(
        container.querySelectorAll(
          '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
        )
      ).map(tick => tick.textContent);
      expect(ticks).toContain('100%');
      expect(ticks).toContain('50%');
    });

    it('draws the first series as steps with waterfall', () => {
      const { container } = renderChart({
        type: 'waterfall',
        data: [
          { item: 'Start', amount: 100, standalone: true },
          { item: 'Sales', amount: 50 },
          { item: 'Costs', amount: -30, color: 'danger' },
          { item: 'Unknown', amount: 'n/a' },
          { item: 'End', amount: 120, standalone: true, color: 'success' },
        ],
        dataKey: 'item',
        series: [{ name: 'amount', label: 'Amount' }, { name: 'other' }],
      });
      const paths = bars(container);
      // A step that isn't a number spans nothing, so draws no bar.
      expect(paths).toHaveLength(4);
      expect(paths[2]).toHaveAttribute('fill', 'var(--bulma-danger)');
      expect(paths[3]).toHaveAttribute('fill', 'var(--bulma-success)');
      expect(paths[1]).toHaveAttribute('fill', 'var(--bulma-primary)');
      // The table reads the steps the data holds, for the first series only,
      // then the running total each bar reaches.
      expect(
        screen.getAllByRole('columnheader').map(cell => cell.textContent)
      ).toEqual(['item', 'Amount', 'Total']);
      expect(screen.getAllByRole('row')[3]).toHaveTextContent('Costs-30120');
      expect(screen.getAllByRole('row')[5]).toHaveTextContent('End120120');
    });

    it('gives each waterfall step its running total in the tooltip, in its own words', async () => {
      const { container, rerender } = renderChart({
        type: 'waterfall',
        data: [
          { item: 'Start', amount: 100, standalone: true },
          { item: 'Costs', amount: -30 },
        ],
        dataKey: 'item',
        series: [{ name: 'amount', label: 'Amount' }],
        labels: { total: 'Summe' },
      });
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('CostsAmount-30Summe70');
      expect(screen.getAllByRole('columnheader')[2]).toHaveTextContent('Summe');
      // A hidden step draws no bar, so there's nothing for a tooltip.
      rerender(
        <BarChart
          label="Monthly sales"
          type="waterfall"
          data={[
            { item: 'Start', amount: 100, standalone: true },
            { item: 'Costs', amount: -30 },
          ]}
          dataKey="item"
          series={[{ name: 'amount', label: 'Amount' }]}
          hiddenSeries={['amount']}
          width={600}
          height={300}
        />
      );
      expect(tooltip(container)).toBeNull();
    });

    it('gives a waterfall step’s tooltip swatch the color its bar takes', async () => {
      const { container } = renderChart({
        type: 'waterfall',
        data: [
          { item: 'Start', amount: 100, standalone: true },
          { item: 'Payroll', amount: -40, color: 'danger' },
          { item: 'Refund', amount: 10, color: '#2a9d8f' },
        ],
        dataKey: 'item',
        series: [{ name: 'amount', label: 'Amount', color: 'info' }],
      });
      const swatch = () => tooltip(container)!.querySelector('rect');
      const fills = bars(container).map(bar => bar.getAttribute('fill'));
      expect(fills).toEqual([
        'var(--bulma-info)',
        'var(--bulma-danger)',
        '#2a9d8f',
      ]);
      // A row with no color of its own, a Bulma name, and any CSS color.
      for (const [steps, item] of ['Start', 'Payroll', 'Refund'].entries()) {
        await focusCategory(container, steps);
        expect(tooltip(container)).toHaveTextContent(item);
        expect(swatch()).toHaveAttribute('fill', fills[steps]);
        act(() =>
          container.querySelector<SVGSVGElement>('svg.recharts-surface')!.blur()
        );
      }
    });

    it('leaves a waterfall step with no value out of its tooltip, which still gives the total', async () => {
      const { container } = renderChart({
        type: 'waterfall',
        data: [
          { item: 'Start', amount: 100, standalone: true },
          { item: 'Pending', amount: null },
          { item: 'Costs', amount: -30 },
        ],
        dataKey: 'item',
        series: [{ name: 'amount', label: 'Amount' }],
      });
      await focusCategory(container, 1);
      const rows = Array.from(
        tooltip(container)!.querySelectorAll('.chart-tooltip-row')
      ).map(row => row.textContent);
      expect(tooltip(container)).toHaveTextContent('Pending');
      expect(rows).toEqual(['Total100']);
      // The table keeps the step's empty cell.
      expect(
        within(screen.getAllByRole('row')[2])
          .getAllByRole('cell')
          .map(cell => cell.textContent)
      ).toEqual(['', '100']);
    });

    it('shows no waterfall tooltip while nothing is hovered', () => {
      const { container } = renderChart({
        type: 'waterfall',
        data: [{ item: 'Start', amount: 100 }],
        dataKey: 'item',
        series: [{ name: 'amount' }],
      });
      expect(tooltip(container)).toBeNull();
    });

    it('draws nothing but the frame for a waterfall with no series', () => {
      const { container } = renderChart({ type: 'waterfall', series: [] });
      expect(bars(container)).toHaveLength(0);
    });

    it('lays the categories down the side when vertical', () => {
      const { container } = renderChart({ orientation: 'vertical' });
      const labels = Array.from(
        container.querySelectorAll(
          '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
        )
      ).map(tick => tick.textContent);
      expect(labels).toEqual(['Jan', 'Feb', 'Mar']);
    });
  });

  describe('a diverging stack', () => {
    const answers = [
      { statement: 'Easy to use', sd: 10, d: 20, n: 15, a: 35, sa: 20 },
      { statement: 'Worth the price', sd: 25, d: 30, n: 20, a: 15, sa: 10 },
    ];
    // Five answers in scale order, each in a color of its own.
    const scale: BarChartProps['series'] = [
      { name: 'sd', label: 'Strongly disagree', color: 'danger' },
      { name: 'd', label: 'Disagree', color: 'danger-light' },
      { name: 'n', label: 'Neutral', color: 'grey-lighter' },
      { name: 'a', label: 'Agree', color: 'success-light' },
      { name: 'sa', label: 'Strongly agree', color: 'success' },
    ];
    const fills: Record<string, string> = {
      sd: 'var(--bulma-danger)',
      d: 'var(--bulma-danger-light)',
      n: 'var(--bulma-grey-lighter)',
      a: 'var(--bulma-success-light)',
      sa: 'var(--bulma-success)',
    };
    const likert = (props: Partial<BarChartProps> = {}) =>
      renderChart({
        label: 'Answers',
        type: 'diverging',
        orientation: 'vertical',
        data: answers,
        dataKey: 'statement',
        series: scale,
        ...props,
      });

    /**
     * Where each bar of the series `name` lies along the value axis, one per
     * category it's drawn in: its low and high ends, in pixels.
     */
    const spans = (container: HTMLElement, name: string, vertical = true) =>
      Array.from(
        container.querySelectorAll<SVGPathElement>(
          `.recharts-bar-rectangle path[fill="${fills[name]}"]`
        )
      ).map(path => {
        const start = Number(path.getAttribute(vertical ? 'x' : 'y'));
        const end =
          start + Number(path.getAttribute(vertical ? 'width' : 'height'));
        return [Math.min(start, end), Math.max(start, end)] as const;
      });

    /** The value axis' tick text, in the order it's drawn. */
    const valueTicks = (container: HTMLElement, vertical = true) =>
      Array.from(
        container.querySelectorAll(
          `.recharts-${vertical ? 'x' : 'y'}Axis-tick-labels .recharts-cartesian-axis-tick-value`
        )
      );

    /** Where zero lies along the value axis, in pixels, from its tick. */
    const zeroAt = (container: HTMLElement, vertical = true) => {
      const tick = valueTicks(container, vertical).find(
        text => text.textContent === '0'
      );
      return Number(tick?.getAttribute(vertical ? 'x' : 'y'));
    };

    const length = ([low, high]: readonly [number, number]) => high - low;

    it('stacks the first half left of zero and the second half right, each from the middle out', () => {
      const { container } = likert({
        series: scale.filter(item => item.name !== 'n'),
      });
      const zero = zeroAt(container);
      const [sd, d, a, sa] = ['sd', 'd', 'a', 'sa'].map(
        name => spans(container, name)[0]
      );
      // Disagree lies against zero, Strongly disagree outside it.
      expect(d[1]).toBeCloseTo(zero, 3);
      expect(sd[1]).toBeCloseTo(d[0], 3);
      expect(a[0]).toBeCloseTo(zero, 3);
      expect(sa[0]).toBeCloseTo(a[1], 3);
      // Each bar is as long as its value, on the one scale.
      expect(length(d) / length(sd)).toBeCloseTo(2, 3);
      expect(length(a) / length(sa)).toBeCloseTo(35 / 20, 3);
      // One bar to a category: every series' bars share its place.
      const places = Array.from(
        container.querySelectorAll('.recharts-bar-rectangle path')
      ).map(path => path.getAttribute('y'));
      expect(new Set(places).size).toBe(answers.length);
    });

    it('lays an odd middle series across zero, half on each side, as one bar', () => {
      const { container } = likert();
      const zero = zeroAt(container);
      const neutral = spans(container, 'n');
      expect(neutral).toHaveLength(answers.length);
      const [n] = neutral;
      expect((n[0] + n[1]) / 2).toBeCloseTo(zero, 3);
      const [d] = spans(container, 'd');
      const [a] = spans(container, 'a');
      expect(d[1]).toBeCloseTo(n[0], 3);
      expect(a[0]).toBeCloseTo(n[1], 3);
      expect(length(n) / length(d)).toBeCloseTo(15 / 20, 3);
    });

    it('runs the first half below zero and the second half above it when horizontal', () => {
      const { container } = likert({ orientation: 'horizontal' });
      const zero = zeroAt(container, false);
      const [n] = spans(container, 'n', false);
      const [d] = spans(container, 'd', false);
      const [sa] = spans(container, 'sa', false);
      expect((n[0] + n[1]) / 2).toBeCloseTo(zero, 3);
      // Down the page is below zero.
      expect(d[0]).toBeCloseTo(n[1], 3);
      expect(sa[1]).toBeLessThan(n[0]);
    });

    it('keeps the series’ order and the data’s own values in the legend, the tooltip and the table', async () => {
      const { container } = likert({ hasLegend: true });
      expect(
        screen.getAllByRole('button').map(button => button.textContent)
      ).toEqual(scale.map(item => item.label));
      expect(
        screen.getAllByRole('columnheader').map(cell => cell.textContent)
      ).toEqual(['statement', ...scale.map(item => item.label)]);
      expect(
        within(screen.getAllByRole('row')[2])
          .getAllByRole('cell')
          .map(cell => cell.textContent)
      ).toEqual(['25', '30', '20', '15', '10']);
      // The arrow keys step down the statements, and the tooltip reads each.
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent(
        'Worth the priceStrongly disagree25Disagree30Neutral20Agree15Strongly agree10'
      );
    });

    it('writes the value axis as each tick’s distance from zero', () => {
      const { container } = likert({ unit: '%' });
      const ticks = valueTicks(container).map(text => text.textContent);
      expect(ticks).toEqual(['70%', '35%', '0%', '35%', '70%']);
    });

    it('draws a reference line with a negative y on the first half’s side', () => {
      const { container } = likert({
        referenceLines: [
          { y: -20, label: 'Below' },
          { y: 20, label: 'Above' },
        ],
      });
      const zero = zeroAt(container);
      const [below, above] = Array.from(
        container.querySelectorAll('.recharts-reference-line line')
      ).map(line => Number(line.getAttribute('x1')));
      expect(below).toBeLessThan(zero);
      expect(above).toBeGreaterThan(zero);
      expect(zero - below).toBeCloseTo(above - zero, 3);
    });

    it('draws a value by its size, so its place in the scale alone sets its side', () => {
      const { container } = likert({
        data: answers.map(row => ({ ...row, sd: -row.sd, d: -row.d })),
      });
      const zero = zeroAt(container);
      const [sd] = spans(container, 'sd');
      const [d] = spans(container, 'd');
      const [n] = spans(container, 'n');
      expect(d[1]).toBeCloseTo(n[0], 3);
      expect(sd[1]).toBeCloseTo(d[0], 3);
      expect(sd[0]).toBeLessThan(zero);
      expect(length(d) / length(sd)).toBeCloseTo(2, 3);
      // The table writes the values as the data holds them.
      expect(
        within(screen.getAllByRole('row')[1])
          .getAllByRole('cell')
          .map(cell => cell.textContent)
      ).toEqual(['-10', '-20', '15', '35', '20']);
    });

    it('leaves a gap for a series a row holds no value for', () => {
      const { container } = likert({
        data: [{ ...answers[0], d: null }],
      });
      expect(spans(container, 'd')).toHaveLength(0);
      const [sd] = spans(container, 'sd');
      const [n] = spans(container, 'n');
      expect(sd[1]).toBeCloseTo(n[0], 3);
      expect(
        within(screen.getAllByRole('row')[1])
          .getAllByRole('cell')
          .map(cell => cell.textContent)
      ).toEqual(['10', '', '15', '35', '20']);
    });

    it('gives a value that isn’t a finite number no room, as it gives a missing one', () => {
      const { container } = likert({
        type: 'diverging-percent',
        data: [{ ...answers[0], sa: Infinity }, answers[1]],
      });
      // The other answers still share their bar, and every bar is whole.
      expect(spans(container, 'sa')).toHaveLength(1);
      const whole = (index: number) =>
        ['sd', 'd', 'n', 'a']
          .map(name => length(spans(container, name)[index]))
          .reduce((sum, size) => sum + size, 0);
      const [sa] = spans(container, 'sa');
      expect(whole(0)).toBeCloseTo(whole(1) + length(sa), 3);
    });

    it('keeps each series on its side while the legend hides another, closing the rest up toward zero', async () => {
      const user = userEvent.setup();
      const { container } = likert({ hasLegend: true });
      await user.click(screen.getByRole('button', { name: 'Neutral' }));
      const zero = zeroAt(container);
      expect(spans(container, 'n')).toHaveLength(0);
      expect(spans(container, 'd')[0][1]).toBeCloseTo(zero, 3);
      expect(spans(container, 'a')[0][0]).toBeCloseTo(zero, 3);

      await user.click(screen.getByRole('button', { name: 'Neutral' }));
      await user.click(
        screen.getByRole('button', { name: 'Strongly disagree' })
      );
      await user.click(screen.getByRole('button', { name: 'Disagree' }));
      // Neutral still straddles zero with the left side hidden.
      const [n] = spans(container, 'n');
      expect((n[0] + n[1]) / 2).toBeCloseTo(zeroAt(container), 3);
    });

    it('draws each bar as a share of its category’s total with diverging-percent', async () => {
      const { container } = likert({
        type: 'diverging-percent',
        data: [answers[0], { ...answers[1], sd: 5, d: 6, n: 4, a: 3, sa: 2 }],
      });
      const whole = (index: number) =>
        ['sd', 'd', 'n', 'a', 'sa']
          .map(name => length(spans(container, name)[index]))
          .reduce((sum, size) => sum + size, 0);
      expect(whole(0)).toBeCloseTo(whole(1), 3);
      const ticks = valueTicks(container).map(text => text.textContent);
      expect(ticks).toContain('0%');
      expect(ticks.every(tick => /^\d+%$/.test(tick ?? ''))).toBe(true);
      // The tooltip and the table read the counts the data holds.
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Strongly disagree5');
      expect(
        within(screen.getAllByRole('row')[2])
          .getAllByRole('cell')
          .map(cell => cell.textContent)
      ).toEqual(['5', '6', '4', '3', '2']);
    });

    it('takes a share of the shown series alone, once the legend hides one', async () => {
      const user = userEvent.setup();
      const { container } = likert({
        type: 'diverging-percent',
        hasLegend: true,
      });
      // Strongly agree is a different share of each statement's answers, so
      // the bars would differ in length were it still counted.
      const whole = (index: number) =>
        ['sd', 'd', 'n', 'a']
          .map(name => length(spans(container, name)[index]))
          .reduce((sum, size) => sum + size, 0);
      await user.click(screen.getByRole('button', { name: 'Strongly agree' }));
      expect(spans(container, 'sa')).toHaveLength(0);
      expect(whole(0)).toBeCloseTo(whole(1), 3);
    });

    it('writes each value inside its own bar with showLabels, the middle one once across zero', () => {
      const { container } = likert({
        data: [answers[0]],
        showLabels: true,
        width: 800,
      });
      const labels = Array.from(
        container.querySelectorAll<SVGTextElement>('.recharts-label-list text')
      );
      expect(labels.map(text => text.textContent)).toEqual([
        '10',
        '20',
        '15',
        '35',
        '20',
      ]);
      expect(Number(labels[2].getAttribute('x'))).toBeCloseTo(
        zeroAt(container),
        3
      );
      // Each label sits in the middle of its own bar.
      const [d] = spans(container, 'd');
      expect(Number(labels[1].getAttribute('x'))).toBeCloseTo(
        (d[0] + d[1]) / 2,
        3
      );
    });

    it.each(['diverging', 'diverging-percent'] as const)(
      'writes a %s bar’s labels in a color readable on each answer’s',
      type => {
        const { container } = likert({
          type,
          data: [answers[0]],
          showLabels: true,
          width: 800,
        });
        expect(
          Array.from(
            container.querySelectorAll('.recharts-label-list text')
          ).map(text => text.getAttribute('fill'))
        ).toEqual([
          'var(--bulma-danger-invert)',
          'var(--bulma-danger-light-invert)',
          'var(--bulma-black)',
          'var(--bulma-success-light-invert)',
          'var(--bulma-success-invert)',
        ]);
      }
    );

    it('draws every series in its one bar and against one axis, whatever its stackId or yAxisId', () => {
      const { container } = likert({
        series: scale.map((item, index) => ({
          ...item,
          stackId: `own-${index}`,
          yAxisId: index === 4 ? 'right' : 'left',
        })),
        hasRightYAxis: true,
        orientation: 'horizontal',
        rightValueFormatter: value => `R${String(value)}`,
      });
      expect(container.querySelectorAll('.recharts-yAxis')).toHaveLength(1);
      const places = Array.from(
        container.querySelectorAll('.recharts-bar-rectangle path')
      ).map(path => path.getAttribute('x'));
      expect(new Set(places).size).toBe(answers.length);
      const [a] = spans(container, 'a', false);
      const [sa] = spans(container, 'sa', false);
      expect(sa[1]).toBeCloseTo(a[0], 3);
      expect(container).not.toHaveTextContent('R10');
    });
  });

  describe('axes, grid and marks', () => {
    it('draws horizontal grid lines by default, and the others on request', () => {
      const { container, rerender } = renderChart();
      const has = (selector: string) =>
        container.querySelector(selector) !== null;
      expect(has('.recharts-cartesian-grid-horizontal')).toBe(true);
      expect(has('.recharts-cartesian-grid-vertical')).toBe(false);
      for (const grid of ['vertical', 'both', 'none'] as const) {
        rerender(
          <BarChart
            label="Monthly sales"
            data={data}
            dataKey="month"
            series={series}
            width={600}
            height={300}
            grid={grid}
          />
        );
        expect(has('.recharts-cartesian-grid-vertical')).toBe(grid !== 'none');
        expect(has('.recharts-cartesian-grid-horizontal')).toBe(
          grid === 'both'
        );
      }
    });

    it('titles the axes and hides them on request', () => {
      const { container, rerender } = renderChart({
        xAxisLabel: 'Month',
        yAxisLabel: 'Sales',
      });
      const labels = Array.from(
        container.querySelectorAll('.recharts-label')
      ).map(label => label.textContent);
      expect(labels).toEqual(expect.arrayContaining(['Month', 'Sales']));
      rerender(
        <BarChart
          label="Monthly sales"
          data={data}
          dataKey="month"
          series={series}
          width={600}
          height={300}
          hasXAxis={false}
          hasYAxis={false}
        />
      );
      expect(container.querySelector('.recharts-xAxis')).toBeNull();
      expect(container.querySelector('.recharts-yAxis')).toBeNull();
    });

    it('draws a right axis for the series that name it', () => {
      const { container } = renderChart({
        hasRightYAxis: true,
        rightYAxisLabel: 'Retail',
        series: [series[0], { ...series[1], yAxisId: 'right' }],
      });
      expect(container.querySelectorAll('.recharts-yAxis')).toHaveLength(2);
      expect(
        container.querySelector('.recharts-yAxis.yAxis[orientation]')
      ).toBeDefined();
    });

    it('draws no right axis when vertical', () => {
      const { container } = renderChart({
        hasRightYAxis: true,
        orientation: 'vertical',
      });
      expect(container.querySelectorAll('.recharts-yAxis')).toHaveLength(1);
    });

    it('draws a right-axis series on the left axis when no right axis is drawn', () => {
      const rightSeries = [
        series[0],
        { ...series[1], yAxisId: 'right' as const },
      ];
      for (const props of [
        { hasRightYAxis: true, orientation: 'vertical' as const },
        { hasRightYAxis: false },
      ]) {
        const { container, unmount } = renderChart({
          series: rightSeries,
          ...props,
        });
        // Every bar of both series is drawn, the right-axis one included.
        expect(bars(container)).toHaveLength(6);
        unmount();
      }
    });

    it('passes the axis props through after its own', () => {
      const { container } = renderChart({
        xAxisProps: { hide: true },
        yAxisProps: { hide: true },
        hasRightYAxis: true,
        rightYAxisProps: { hide: true },
      });
      expect(container.querySelector('.recharts-cartesian-axis')).toBeNull();
    });

    it('draws reference lines with their labels and colors', () => {
      const { container } = renderChart({
        referenceLines: [
          { y: 100, label: 'Target', color: 'danger' },
          { x: 'Feb', label: 'Launch' },
          { y: 50 },
        ],
      });
      const lines = container.querySelectorAll('.recharts-reference-line-line');
      expect(lines).toHaveLength(3);
      expect(lines[0]).toHaveAttribute('stroke', 'var(--bulma-danger)');
      expect(lines[1].getAttribute('stroke')).toContain(
        '--bulma-chart-reference-color'
      );
      expect(container).toHaveTextContent('Target');
      expect(container).toHaveTextContent('Launch');
    });

    it('draws reference lines on the right axes when vertical', () => {
      const { container } = renderChart({
        orientation: 'vertical',
        referenceLines: [
          { y: 100, label: 'Target' },
          { x: 'Feb', label: 'Launch' },
        ],
      });
      // The value line crosses the value axis, now across the bottom, so it
      // runs up and down; the category line runs across.
      const [target, launch] = Array.from(
        container.querySelectorAll('.recharts-reference-line-line')
      );
      expect(target.getAttribute('x1')).toBe(target.getAttribute('x2'));
      expect(launch.getAttribute('y1')).toBe(launch.getAttribute('y2'));
      expect(container).toHaveTextContent('Target');
      expect(container).toHaveTextContent('Launch');
    });

    it('writes each value beside its bar with showLabels', () => {
      const { container, rerender } = renderChart({ showLabels: true });
      const values = () =>
        Array.from(container.querySelectorAll('.recharts-label-list text')).map(
          text => text.textContent
        );
      expect(values()).toEqual(expect.arrayContaining(['120', '90']));
      rerender(
        <BarChart
          label="Monthly sales"
          data={data}
          dataKey="month"
          series={series}
          width={600}
          height={300}
          showLabels
          type="stacked"
        />
      );
      expect(values()).toHaveLength(6);
      rerender(
        <BarChart
          label="Monthly sales"
          data={data}
          dataKey="month"
          series={series}
          width={600}
          height={300}
          showLabels
          orientation="vertical"
        />
      );
      expect(values()).toHaveLength(6);
    });

    it('passes gridProps through to the grid', () => {
      const { container } = renderChart({
        gridProps: { strokeDasharray: '1 9' },
      });
      expect(
        container.querySelector('.recharts-cartesian-grid-horizontal line')
      ).toHaveAttribute('stroke-dasharray', '1 9');
    });

    it('passes barProps and chartProps through, and draws its children', () => {
      const { container } = renderChart({
        barProps: { className: 'my-bar' },
        chartProps: { className: 'my-chart' },
        children: <ReferenceArea y1={0} y2={50} className="my-area" />,
      });
      expect(container.querySelector('.my-bar')).not.toBeNull();
      expect(container.querySelector('.my-chart')).not.toBeNull();
      expect(container.querySelector('.my-area')).not.toBeNull();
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
    const oneSeries: BarChartProps['series'] = [
      { name: 'value', label: 'Value' },
    ];

    it('leaves out a value wider than its share of a narrow chart, and keeps the rest', () => {
      const { container, rerender } = renderChart({
        data: alternating,
        dataKey: 'step',
        series: oneSeries,
        showLabels: true,
        width: 260,
      });
      expect(labelTexts(container)).toEqual(['5', '5', '5']);
      rerender(
        <BarChart
          label="Steps"
          data={alternating}
          dataKey="step"
          series={oneSeries}
          showLabels
          width={1000}
          height={300}
        />
      );
      expect(labelTexts(container)).toEqual([
        '5',
        '123,456',
        '5',
        '123,456',
        '5',
        '123,456',
      ]);
    });

    it('leaves out a narrow waterfall’s long steps, while the table keeps them', () => {
      const { container } = renderChart({
        type: 'waterfall',
        data: alternating,
        dataKey: 'step',
        series: oneSeries,
        showLabels: true,
        width: 260,
      });
      expect(labelTexts(container)).toEqual(['5', '5', '5']);
      expect(screen.getAllByRole('row')[2]).toHaveTextContent('123,456');
    });

    it('measures side-by-side bars by the bar, not the whole category', () => {
      const { container } = renderChart({
        data: [
          { month: 'Jan', online: 12000, retail: 90 },
          { month: 'Feb', online: 15000, retail: 60 },
          { month: 'Mar', online: 9000, retail: 110 },
        ],
        showLabels: true,
        width: 320,
      });
      expect(labelTexts(container)).toEqual(['90', '60', '110']);
    });

    it('measures the bands a Brush shows, not every row', () => {
      const many = Array.from({ length: 60 }, (_, index) => ({
        step: `Step ${index + 1}`,
        value: index % 2 ? 123456 : 5,
      }));
      const brushed = (startIndex: number, endIndex: number) => (
        <BarChart
          label="Steps"
          data={many}
          dataKey="step"
          series={oneSeries}
          showLabels
          width={600}
          height={300}
        >
          <Brush dataKey="step" startIndex={startIndex} endIndex={endIndex} />
        </BarChart>
      );
      const { container, rerender } = render(brushed(0, 3));
      expect(labelTexts(container)).toEqual(['5', '123,456', '5', '123,456']);
      // Scrolled on, and narrower bands: the long values drop out.
      rerender(brushed(20, 39));
      expect(labelTexts(container)).toEqual(Array(10).fill('5'));
    });

    it('measures a number axis’ labels against the whole axis', () => {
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

    it('writes a series stacked by its own stackId inside its slice, as type="stacked" does', () => {
      const positions = (container: HTMLElement) =>
        Array.from(container.querySelectorAll('.recharts-label-list text')).map(
          text => [
            text.textContent,
            text.getAttribute('x'),
            text.getAttribute('y'),
          ]
        );
      const months = [
        { month: 'Jan', online: 1000, retail: 1 },
        { month: 'Feb', online: 600, retail: 400 },
      ];
      const chart = (props: Partial<BarChartProps>) => (
        <BarChart
          label="Monthly sales"
          data={months}
          dataKey="month"
          series={series}
          showLabels
          width={600}
          height={300}
          {...props}
        />
      );
      const { container, rerender } = render(chart({ type: 'stacked' }));
      const stacked = positions(container);
      // The tiny slice has no room for its label inside it.
      expect(labelTexts(container)).toEqual(['1,000', '600', '400']);
      rerender(
        chart({ series: series.map(item => ({ ...item, stackId: 'shop' })) })
      );
      expect(positions(container)).toEqual(stacked);
      rerender(chart({ barProps: { stackId: 'all' } }));
      expect(positions(container)).toEqual(stacked);
    });

    it('keeps a label wider than its bar that fits before the next bar’s', () => {
      // Two categories of two series at 300 px: 44 px bars with a 4 px gap.
      const { container } = renderChart({
        data: [
          { month: 'Jan', online: 12345, retail: 12345 },
          { month: 'Feb', online: 12345, retail: 123456 },
        ],
        showLabels: true,
        width: 300,
      });
      expect(labelTexts(container)).toEqual(['12,345', '12,345', '12,345']);
    });

    it('reads barGap and barSize from the chart’s own props', () => {
      // Each value is written as that many letters, 7.2 px apiece.
      const letters = (value: number) => 'abcdefghij'.slice(0, value);
      const labelled = (length: number, props: Partial<BarChartProps>) => {
        const { container, unmount } = renderChart({
          data: [
            { month: 'Jan', online: length, retail: length },
            { month: 'Feb', online: length, retail: length },
          ],
          valueFormatter: letters,
          showLabels: true,
          width: 340,
          ...props,
        });
        const drawn = labelTexts(container).length;
        unmount();
        return drawn;
      };
      // 52 px bars 4 px apart hold 7 letters and not 8; 39 px bars 30 px
      // apart, with 27 px to the next category, hold 8.
      expect(labelled(8, {})).toBe(0);
      expect(labelled(8, { chartProps: { barGap: 30 } })).toBe(4);
      // 30 px bars whose 80 px gap Recharts drops hold 3 letters, not 4.
      const dropped = { barProps: { barSize: 30 }, chartProps: { barGap: 80 } };
      expect(labelled(3, dropped)).toBe(4);
      expect(labelled(4, dropped)).toBe(0);
      // 10 px bars keep a 110 px gap, which would leave bars of no set size
      // no room: the 5 px to the next category holds 1 letter beside them.
      const kept = { barProps: { barSize: 10 }, chartProps: { barGap: 110 } };
      expect(labelled(1, kept)).toBe(4);
    });

    it('counts the gap Recharts draws between side-by-side bars', () => {
      // Each case's gap as Recharts draws it, measured from the bars.
      const measured = (props: Partial<BarChartProps>) => {
        const { container, unmount } = renderChart({
          data: [
            { month: 'Jan', online: 5, retail: 6 },
            { month: 'Feb', online: 5, retail: 6 },
          ],
          width: 300,
          ...props,
        });
        // Each series' bars in turn: online's two, then retail's.
        const [online, nextOnline, retail] = bars(container).map(bar => ({
          x: Number(bar.getAttribute('x')),
          width: Number(bar.getAttribute('width')),
        }));
        unmount();
        return {
          band: nextOnline.x - online.x,
          gap: retail.x - (online.x + online.width),
        };
      };
      const cases: Partial<BarChartProps>[] = [
        {},
        { chartProps: { barGap: '20%' } },
        { chartProps: { barGap: 120 } },
        { chartProps: { barGap: 10, barCategoryGap: '40%' } },
        { chartProps: { barGap: 30, barCategoryGap: 0 } },
        { barProps: { barSize: 30 } },
        { barProps: { barSize: 30 }, chartProps: { barGap: 60 } },
      ];
      for (const props of cases) {
        const { band, gap } = measured(props);
        expect(
          barGapIn(
            {
              format: String,
              axisId: 0,
              slots: 2,
              vertical: false,
              inside: false,
              barGap: props.chartProps?.barGap,
              barCategoryGap: props.chartProps?.barCategoryGap,
              barSize: props.barProps?.barSize,
            },
            band
          )
        ).toBeCloseTo(gap, 0);
      }
    });

    it('stacks any stackId, 0 included, and follows barProps where it names one', () => {
      const centers = (props: Partial<BarChartProps>) => {
        const { container, unmount } = renderChart({
          data: [{ month: 'Jan', online: 600, retail: 400 }],
          showLabels: true,
          ...props,
        });
        const ys = Array.from(
          container.querySelectorAll('.recharts-label-list text')
        ).map(text => text.getAttribute('y'));
        unmount();
        return ys;
      };
      const stacked = centers({ type: 'stacked' });
      expect(centers({ barProps: { stackId: 0 } })).toEqual(stacked);
      expect(
        centers({ series: series.map(item => ({ ...item, stackId: '' })) })
      ).toEqual(stacked);
      // barProps naming no stack draws the series side by side, labels above.
      expect(
        centers({
          series: series.map(item => ({ ...item, stackId: 'shop' })),
          barProps: { stackId: undefined },
        })
      ).toEqual(centers({}));
    });

    it('measures a series beside a stack by its own bar, the stack one bar', () => {
      // Two series stacked and one beside them, at 300 px: two 44 px bars to
      // a category, 4 px apart. Seven letters (50.4 px) don't fit beside the
      // stack; six (43.2 px) do, as they wouldn't beside three bars.
      const letters = (value: number) => 'abcdefghij'.slice(0, value);
      const { container } = renderChart({
        data: [
          { month: 'Jan', online: 2, retail: 2, wholesale: 6 },
          { month: 'Feb', online: 2, retail: 2, wholesale: 7 },
        ],
        series: [
          { name: 'online', stackId: 'shop' },
          { name: 'retail', stackId: 'shop' },
          { name: 'wholesale' },
        ],
        valueFormatter: letters,
        showLabels: true,
        width: 300,
      });
      expect(labelTexts(container)).toContain('abcdef');
      expect(labelTexts(container)).not.toContain('abcdefg');
    });

    it('leaves out a stacked value too big for its slice of the bar', () => {
      const { container } = renderChart({
        data: [{ month: 'Jan', online: 1000, retail: 1 }],
        showLabels: true,
        type: 'stacked',
      });
      expect(labelTexts(container)).toEqual(['1,000']);
    });

    it('leaves out a vertical chart’s labels when its bars sit closer than a line of text', () => {
      const many = Array.from({ length: 30 }, (_, index) => ({
        step: `Step ${index + 1}`,
        value: index + 1,
      }));
      const { container, rerender } = renderChart({
        data: many,
        dataKey: 'step',
        series: oneSeries,
        showLabels: true,
        orientation: 'vertical',
      });
      expect(labelTexts(container)).toEqual([]);
      rerender(
        <BarChart
          label="Steps"
          data={many.slice(0, 3)}
          dataKey="step"
          series={oneSeries}
          showLabels
          orientation="vertical"
          width={600}
          height={300}
        />
      );
      expect(labelTexts(container)).toEqual(['1', '2', '3']);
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
    const quarters = [
      { q: 'Q1', dark: 30, light: 30, danger: 30, none: 30 },
      { q: 'Q2', dark: 25, light: 25, danger: 25, none: 25 },
    ];
    // A dark grey, a light grey, a palette color, and one that names none
    // and so takes the fourth default, success.
    const tones: BarChartProps['series'] = [
      { name: 'dark', label: 'Dark', color: 'grey-dark' },
      { name: 'light', label: 'Light', color: 'grey-light' },
      { name: 'danger', label: 'Danger', color: 'danger' },
      { name: 'none', label: 'None' },
    ];
    const readable = [
      'var(--bulma-white)',
      'var(--bulma-black)',
      'var(--bulma-danger-invert)',
      'var(--bulma-success-invert)',
    ];
    const toneChart = (props: Partial<BarChartProps> = {}) =>
      renderChart({
        data: quarters,
        dataKey: 'q',
        series: tones,
        showLabels: true,
        ...props,
      });

    it.each([
      ['stacked', 'horizontal'],
      ['percent', 'horizontal'],
      ['stacked', 'vertical'],
      ['percent', 'vertical'],
    ] as const)(
      'writes a %s bar’s labels, laid out %s, in a color readable on each series’ own',
      (type, orientation) => {
        const { container } = toneChart({ type, orientation });
        // A dark fill takes light text, a light fill dark text, and a
        // palette color its own invert.
        expect(labelFills(container)).toEqual(
          readable.map(fill => [fill, fill])
        );
      }
    );

    it('writes the labels beside unstacked bars in the chart’s text color', () => {
      const { container, rerender } = toneChart();
      const beside = tones.map(() => [textColor, textColor]);
      expect(labelFills(container)).toEqual(beside);
      rerender(
        <BarChart
          label="Quarters"
          data={quarters}
          dataKey="q"
          series={tones}
          showLabels
          orientation="vertical"
          width={600}
          height={300}
        />
      );
      expect(labelFills(container)).toEqual(beside);
    });

    it('colors the labels inside the series a stackId stacks, and leaves the rest beside', () => {
      const { container } = toneChart({
        series: tones.map((item, index) =>
          index < 2 ? { ...item, stackId: 'greys' } : item
        ),
        width: 800,
      });
      expect(labelFills(container)).toEqual([
        [readable[0], readable[0]],
        [readable[1], readable[1]],
        [textColor, textColor],
        [textColor, textColor],
      ]);
    });

    it('colors them by the stack barProps names, and leaves them beside when it names none', () => {
      const { container, rerender } = toneChart({
        barProps: { stackId: 'all' },
      });
      expect(labelFills(container)).toEqual(readable.map(fill => [fill, fill]));
      rerender(
        <BarChart
          label="Quarters"
          data={quarters}
          dataKey="q"
          series={tones}
          showLabels
          type="stacked"
          barProps={{ stackId: undefined }}
          width={600}
          height={300}
        />
      );
      expect(labelFills(container)).toEqual(
        tones.map(() => [textColor, textColor])
      );
    });

    it('keeps the chart’s text color inside a bar of a CSS color', () => {
      const { container } = toneChart({
        type: 'stacked',
        series: [
          { name: 'dark', label: 'Dark', color: '#363636' },
          { name: 'light', label: 'Light', color: 'var(--bulma-grey-light)' },
        ],
      });
      expect(labelFills(container)).toEqual([
        [textColor, textColor],
        [textColor, textColor],
      ]);
    });

    it.each([
      ['a fill', { fill: '#ffdd57' }],
      ['a fill that’s also a Bulma name', { fill: 'light' }],
      ['an undefined fill', { fill: undefined }],
      [
        'a Recharts fill object',
        {
          fill: {
            color: '#ffdd57',
            definition: ({ id }: { id: string }) => <linearGradient id={id} />,
          },
        },
      ],
      ['a fillOpacity', { fillOpacity: 0.3 }],
      ['an opacity', { opacity: 0.5 }],
    ] as const)(
      'keeps the chart’s text color inside a bar barProps paints with %s',
      (_, paint) => {
        const { container } = toneChart({
          type: 'stacked',
          barProps: paint as BarChartProps['barProps'],
        });
        expect(labelFills(container)).toEqual(
          tones.map(() => [textColor, textColor])
        );
      }
    );

    it('picks the readable color under barProps that leave the bars’ paint alone', () => {
      const { container } = toneChart({
        type: 'stacked',
        barProps: { radius: 2, className: 'my-bar' },
      });
      expect(labelFills(container)).toEqual(readable.map(fill => [fill, fill]));
    });

    it('writes a waterfall’s labels, beside its steps, in the chart’s text color', () => {
      const { container } = renderChart({
        type: 'waterfall',
        data: [
          { step: 'Open', amount: 100, standalone: true },
          { step: 'In', amount: 40, color: 'grey-dark' },
          { step: 'Out', amount: -30 },
        ],
        dataKey: 'step',
        series: [{ name: 'amount', label: 'Amount', color: 'grey-light' }],
        showLabels: true,
      });
      expect(labelFills(container)).toEqual([
        [textColor, textColor, textColor],
      ]);
    });
  });

  describe('the tooltip', () => {
    it('shows the category and each series value under the keyboard focus', async () => {
      const { container } = renderChart({ unit: ' units' });
      await focusCategory(container, 1);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('Feb');
      expect(box).toHaveTextContent('Online150 units');
      expect(box).toHaveTextContent('Retail60 units');
    });

    it('shows the values the data holds, even stacked as shares', async () => {
      const { container } = renderChart({ type: 'percent' });
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Online150');
    });

    it('leaves out a hidden series', async () => {
      const { container } = renderChart({ defaultHiddenSeries: ['retail'] });
      await focusCategory(container, 1);
      expect(tooltip(container)).not.toHaveTextContent('Retail');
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
        'Online',
        'Retail',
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
      const online = screen.getByRole('button', { name: 'Online' });
      await user.click(online);
      expect(online).toHaveAttribute('aria-pressed', 'false');
      expect(online).toHaveClass('has-text-grey');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith(['online']);
      expect(bars(container)).toHaveLength(3);
      await user.click(online);
      expect(online).toHaveAttribute('aria-pressed', 'true');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith([]);
      expect(bars(container)).toHaveLength(6);
    });

    it('starts from defaultHiddenSeries', () => {
      renderChart({ hasLegend: true, defaultHiddenSeries: ['retail'] });
      expect(screen.getByRole('button', { name: 'Retail' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
    });

    it('follows hiddenSeries when the caller holds it', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [hidden, setHidden] = useState<string[]>(['online']);
        return (
          <>
            <BarChart
              label="Monthly sales"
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
      expect(screen.getByRole('button', { name: 'Online' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      await user.click(screen.getByRole('button', { name: 'Retail' }));
      expect(screen.getByRole('status')).toHaveTextContent('online,retail');
    });

    it('ignores a click when hiddenSeries is held without a handler', async () => {
      const user = userEvent.setup();
      renderChart({ hasLegend: true, hiddenSeries: [] });
      const online = screen.getByRole('button', { name: 'Online' });
      await user.click(online);
      expect(online).toHaveAttribute('aria-pressed', 'true');
    });
  });

  describe('the right axis’ format', () => {
    // Retail is drawn against the right axis and written as a share.
    const rightSeries: BarChartProps['series'] = [
      series[0],
      { ...series[1], yAxisId: 'right' },
    ];
    const formats: Partial<BarChartProps> = {
      hasRightYAxis: true,
      series: rightSeries,
      unit: ' sold',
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
      expect(firstRow()).toEqual(['120 sold', '90.0%']);
    });

    it('writes them so in the tooltip', async () => {
      const { container } = renderChart(formats);
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('Online150 sold');
      expect(tooltip(container)).toHaveTextContent('Retail60.0%');
    });

    it('writes them so on the labels', () => {
      const { container } = renderChart({ ...formats, showLabels: true });
      expect(
        Array.from(container.querySelectorAll('.recharts-label-list text')).map(
          text => text.textContent
        )
      ).toEqual([
        '120 sold',
        '150 sold',
        '90 sold',
        '90.0%',
        '60.0%',
        '110.0%',
      ]);
    });

    it('measures a right-axis label as it’s written, to tell whether it fits', () => {
      const { container } = renderChart({
        ...formats,
        rightUnit: ' per cent of sales',
        showLabels: true,
      });
      // The right's labels, much wider than the left's, have no room above
      // their bars, while the table keeps them.
      expect(
        Array.from(container.querySelectorAll('.recharts-label-list text')).map(
          text => text.textContent
        )
      ).toEqual(['120 sold', '150 sold', '90 sold']);
      expect(firstRow()).toEqual(['120 sold', '90.0 per cent of sales']);
    });

    it('writes the right axis’ ticks with them, and the left’s with the chart’s own', () => {
      const { container } = renderChart(formats);
      expect(ticks(container, 'right')).not.toHaveLength(0);
      expect(ticks(container, 'left')).not.toHaveLength(0);
      for (const tick of ticks(container, 'right')) {
        expect(tick).toMatch(/^\d+\.\d%$/);
      }
      for (const tick of ticks(container, 'left')) {
        expect(tick).toMatch(/^\d+ sold$/);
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
      expect(firstRow()).toEqual(['$120k', '$90k']);
    });

    it('writes no unit on the right with an empty rightUnit', () => {
      renderChart({
        ...formats,
        rightValueFormatter: undefined,
        rightUnit: '',
      });
      expect(firstRow()).toEqual(['120 sold', '90']);
    });

    it('is not used while no right axis is drawn', () => {
      for (const props of [
        { hasRightYAxis: false },
        { orientation: 'vertical' as const },
      ]) {
        const { unmount } = renderChart({ ...formats, ...props });
        expect(firstRow()).toEqual(['120 sold', '90 sold']);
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
      expect(firstRow()).toEqual(['120 sold', '90.0%']);
    });

    it('writes a waterfall drawn against the right axis, its running total too, with them', async () => {
      const { container } = renderChart({
        ...formats,
        type: 'waterfall',
        data: [
          { item: 'Start', amount: 100, standalone: true },
          { item: 'Costs', amount: -30 },
        ],
        dataKey: 'item',
        series: [{ name: 'amount', label: 'Amount', yAxisId: 'right' }],
      });
      expect(firstRow()).toEqual(['100.0%', '100.0%']);
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent(
        'CostsAmount-30.0%Total70.0%'
      );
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

    it('step the other way along a reversed category axis', async () => {
      const { container } = renderChart({
        orientation: 'vertical',
        yAxisProps: { reversed: true },
      });
      // Jan is drawn at the bottom, so ArrowDown has nowhere to go.
      expect(
        await titlesFor(container, ['ArrowDown', 'ArrowUp', 'ArrowRight'])
      ).toEqual(['Jan', 'Jan', 'Feb', 'Jan']);
    });

    it('leave a horizontal chart’s keys as they were', async () => {
      const { container } = renderChart();
      expect(
        await titlesFor(container, [
          'ArrowDown',
          'ArrowRight',
          'ArrowUp',
          'ArrowLeft',
        ])
      ).toEqual(['Jan', 'Jan', 'Feb', 'Feb', 'Jan']);
    });
  });

  describe('a reference line on the right axis', () => {
    // The two axes scaled apart, so a line drawn against the wrong one lies
    // elsewhere: 100 is a quarter of the way up the left and halfway up the
    // right.
    const axes: Partial<BarChartProps> = {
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

  describe('keys with dots', () => {
    const nested = [
      { period: { month: 'Jan' }, sales: { online: 120, retail: 90 } },
      { period: { month: 'Feb' }, sales: { online: 150, retail: 60 } },
    ];
    const nestedSeries: BarChartProps['series'] = [
      { name: 'sales.online', label: 'Online' },
      { name: 'sales.retail', label: 'Retail' },
    ];
    const labelTexts = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('.recharts-label-list text')).map(
        text => text.textContent
      );

    it('reads nested values in the table, the tooltip and the labels, as the bars do', async () => {
      const { container } = renderChart({
        data: nested,
        dataKey: 'period.month',
        series: nestedSeries,
        showLabels: true,
      });
      expect(bars(container)).toHaveLength(4);
      expect(labelTexts(container)).toEqual(['120', '150', '90', '60']);
      const rows = screen.getAllByRole('row');
      expect(rows[0]).toHaveTextContent('period.monthOnlineRetail');
      expect(rows[1]).toHaveTextContent('Jan12090');
      expect(rows[2]).toHaveTextContent('Feb15060');
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('FebOnline150Retail60');
    });

    it('reads a row’s own key with dots before the nested value', async () => {
      const { container } = renderChart({
        data: [
          {
            'period.month': 'Jan',
            'sales.online': 5,
            period: { month: 'Feb' },
            sales: { online: 120, retail: 90 },
          },
        ],
        dataKey: 'period.month',
        series: nestedSeries,
        showLabels: true,
      });
      expect(labelTexts(container)).toEqual(['5', '90']);
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Jan590');
      await focusCategory(container, 0);
      expect(tooltip(container)).toHaveTextContent('JanOnline5Retail90');
    });

    it('draws a waterfall from a step named with dots', async () => {
      const { container } = renderChart({
        type: 'waterfall',
        data: [
          { item: 'Start', change: { amount: 100 }, standalone: true },
          { item: 'Costs', change: { amount: -30 } },
          { item: 'Fees', 'change.amount': -10, change: { amount: -99 } },
        ],
        dataKey: 'item',
        series: [{ name: 'change.amount', label: 'Amount' }],
      });
      expect(bars(container)).toHaveLength(3);
      const rows = screen.getAllByRole('row');
      expect(rows[2]).toHaveTextContent('Costs-3070');
      expect(rows[3]).toHaveTextContent('Fees-1060');
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('CostsAmount-30Total70');
    });
  });

  describe('sizing and rendering', () => {
    it('follows its container with a percentage width', () => {
      const { container } = render(
        <BarChart label="Sales" data={data} dataKey="month" series={series} />
      );
      // No ResizeObserver in jsdom, so there's no size to draw at yet; the
      // figure, legend and table are there all the same.
      expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
      expect(screen.getByRole('table', { name: 'Sales' })).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <BarChart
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
          <BarChart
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
      expect(container.querySelector('figcaption')).toHaveClass(
        'bestax-is-sr-only'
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
