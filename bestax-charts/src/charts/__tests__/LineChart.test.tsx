import { createRef, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { ReferenceArea } from 'recharts';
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
      expect(table).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows).toHaveLength(4);
      expect(rows[0]).toHaveTextContent('monthDesktopMobile');
      expect(rows[1]).toHaveTextContent('Jan12090');
      expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent('Jan');
    });

    it('is shown with showTable, headed by the category axis title', () => {
      renderChart({ showTable: true, xAxisLabel: 'Month' });
      const table = screen.getByRole('table', { name: 'Monthly visitors' });
      expect(table).not.toHaveClass('is-sr-only');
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
      expect(screen.getByRole('table')).toHaveClass(
        'bestax-table',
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
