import { createRef, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { RadarChart, type RadarChartProps } from '../RadarChart';

const data = [
  { skill: 'Speed', ana: 80, ben: 60, cam: 70 },
  { skill: 'Power', ana: 50, ben: 90, cam: 60 },
  { skill: 'Range', ana: 70, ben: 40, cam: 85 },
  { skill: 'Stamina', ana: 65, ben: 75, cam: 55 },
];

const series: RadarChartProps['series'] = [
  { name: 'ana', label: 'Ana', color: 'primary' },
  { name: 'ben', label: 'Ben', color: 'info' },
];

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<RadarChartProps> = {}) =>
  render(
    <RadarChart
      label="Player skills"
      data={data}
      dataKey="skill"
      series={series}
      width={500}
      height={300}
      {...props}
    />
  );

/** The shapes drawn, one per shown series. */
const shapes = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('.recharts-radar-polygon path')
  );

/** Moves the keyboard into the chart and on by `steps` categories. */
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

describe('RadarChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing named the same', () => {
      const { container } = renderChart();
      expect(
        screen.getByRole('figure', { name: 'Player skills' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('application', { name: 'Player skills' })
      ).toBeInTheDocument();
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container, rerender } = renderChart();
      expect(container.querySelector('figcaption')).toHaveClass('is-sr-only');
      rerender(
        <RadarChart
          label="Player skills"
          data={data}
          dataKey="skill"
          series={series}
          width={500}
          height={300}
          showLabel
        />
      );
      expect(container.querySelector('figcaption')).not.toHaveClass(
        'is-sr-only'
      );
    });

    it('describes the figure and the drawing with description', () => {
      renderChart({ description: 'Ana is faster, Ben stronger.' });
      expect(
        screen.getByRole('figure', { name: 'Player skills' })
      ).toHaveAccessibleDescription('Ana is faster, Ben stronger.');
      expect(
        screen.getByRole('application', { name: 'Player skills' })
      ).toHaveAccessibleDescription('Ana is faster, Ben stronger.');
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'skills', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'skills');
    });
  });

  describe('the data table', () => {
    it('lists every category and series, hidden on screen', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Player skills' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows).toHaveLength(5);
      expect(rows[0]).toHaveTextContent('skillAnaBen');
      expect(rows[1]).toHaveTextContent('Speed8060');
      expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent('Speed');
    });

    it('is shown with showTable, headed by angleAxisLabel', () => {
      renderChart({ showTable: true, angleAxisLabel: 'Skill' });
      const table = screen.getByRole('table', { name: 'Player skills' });
      expect(table.parentElement).toHaveClass('table-container');
      expect(table.closest('.is-sr-only')).toBeNull();
      expect(within(table).getAllByRole('columnheader')[0]).toHaveTextContent(
        'Skill'
      );
    });

    it('writes values with valueFormatter and unit', () => {
      renderChart({ valueFormatter: value => `~${value}`, unit: ' pts' });
      expect(screen.getAllByRole('row')[1]).toHaveTextContent(
        'Speed~80 pts~60 pts'
      );
    });

    it('writes values as the LocaleProvider locale writes numbers', () => {
      render(
        <LocaleProvider locale="de-DE">
          <RadarChart
            label="Skills"
            data={[{ skill: 'Speed', ana: 1234.5 }]}
            dataKey="skill"
            series={[{ name: 'ana' }]}
            width={500}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Speed1.234,5');
    });
  });

  describe('series and colors', () => {
    it('draws a shape per series in its color, a quarter opaque', () => {
      const { container } = renderChart();
      const drawn = shapes(container);
      expect(drawn).toHaveLength(2);
      expect(drawn[0]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(drawn[0]).toHaveAttribute('stroke', 'var(--bulma-primary)');
      expect(drawn[0]).toHaveAttribute('fill-opacity', '0.25');
      expect(drawn[1]).toHaveAttribute('fill', 'var(--bulma-info)');
    });

    it('takes shades and CSS colors, and the palette when none is named', () => {
      const { container } = renderChart({
        series: [
          { name: 'ana', color: 'danger-60' },
          { name: 'ben', color: '#123456' },
          { name: 'cam' },
        ],
      });
      expect(shapes(container).map(path => path.getAttribute('fill'))).toEqual([
        'var(--bulma-danger-60)',
        '#123456',
        // The third series names no color, so it takes the palette's third.
        'var(--bulma-info)',
      ]);
    });

    it('calls a series by its name when it has no label', () => {
      renderChart({ series: [{ name: 'ana' }] });
      expect(screen.getAllByRole('columnheader')[1]).toHaveTextContent('ana');
    });

    it('takes fillOpacity for every series, and a series’ own over it', () => {
      const { container } = renderChart({
        fillOpacity: 0.6,
        series: [series[0], { ...series[1], fillOpacity: 0 }],
      });
      const drawn = shapes(container);
      expect(drawn[0]).toHaveAttribute('fill-opacity', '0.6');
      expect(drawn[1]).toHaveAttribute('fill-opacity', '0');
    });

    it('dashes a series with strokeDasharray', () => {
      const { container } = renderChart({
        series: [series[0], { ...series[1], strokeDasharray: '4 4' }],
      });
      const drawn = shapes(container);
      expect(drawn[0]).not.toHaveAttribute('stroke-dasharray');
      expect(drawn[1]).toHaveAttribute('stroke-dasharray', '4 4');
    });
  });

  describe('grid, axes and marks', () => {
    it('passes gridProps to the grid', () => {
      const { container } = renderChart({
        gridProps: { className: 'my-grid' },
      });
      expect(container.querySelector('.my-grid')).not.toBeNull();
    });

    it('draws a polygon grid by default, round rings or none on request', () => {
      const { container, rerender } = renderChart();
      const has = (selector: string) =>
        container.querySelector(selector) !== null;
      expect(has('.recharts-polar-grid-concentric-polygon')).toBe(true);
      expect(has('.recharts-polar-grid-concentric-circle')).toBe(false);
      rerender(
        <RadarChart
          label="Player skills"
          data={data}
          dataKey="skill"
          series={series}
          width={500}
          height={300}
          grid="circle"
        />
      );
      expect(has('.recharts-polar-grid-concentric-circle')).toBe(true);
      // The outer edge follows the grid's shape.
      expect(has('.recharts-polar-angle-axis-line')).toBe(true);
      expect(
        container.querySelector('.recharts-polar-angle-axis-line')!.tagName
      ).toBe('circle');
      rerender(
        <RadarChart
          label="Player skills"
          data={data}
          dataKey="skill"
          series={series}
          width={500}
          height={300}
          grid="none"
        />
      );
      expect(has('.recharts-polar-grid')).toBe(false);
    });

    it('writes the categories around it, and hides them on request', () => {
      const { container, rerender } = renderChart();
      const categories = () =>
        Array.from(
          container.querySelectorAll('.recharts-polar-angle-axis-tick-value')
        ).map(tick => tick.textContent);
      expect(categories()).toEqual(['Speed', 'Power', 'Range', 'Stamina']);
      expect(
        container.querySelector('.recharts-polar-angle-axis-line')
      ).not.toBeNull();
      rerender(
        <RadarChart
          label="Player skills"
          data={data}
          dataKey="skill"
          series={series}
          width={500}
          height={300}
          hasAngleAxis={false}
        />
      );
      expect(categories()).toEqual([]);
      expect(
        container.querySelector('.recharts-polar-angle-axis-line')
      ).toBeNull();
    });

    it('draws the value scale with hasRadiusAxis, written with the formatter', () => {
      const { container, rerender } = renderChart();
      const scale = () =>
        Array.from(
          container.querySelectorAll('.recharts-polar-radius-axis-tick-value')
        ).map(tick => tick.textContent);
      expect(scale()).toEqual([]);
      expect(
        container.querySelector('.recharts-polar-radius-axis-line')
      ).toBeNull();
      rerender(
        <RadarChart
          label="Player skills"
          data={data}
          dataKey="skill"
          series={series}
          width={500}
          height={300}
          hasRadiusAxis
          unit="%"
        />
      );
      expect(scale().length).toBeGreaterThan(1);
      expect(
        container.querySelector('.recharts-polar-radius-axis-line')
      ).not.toBeNull();
      expect(scale().every(tick => tick!.endsWith('%'))).toBe(true);
    });

    it('passes the axis props through after its own', () => {
      const { container } = renderChart({
        hasRadiusAxis: true,
        angleAxisProps: { className: 'my-angle' },
        radiusAxisProps: { domain: [0, 200] },
      });
      expect(container.querySelector('.my-angle')).not.toBeNull();
      const scale = Array.from(
        container.querySelectorAll('.recharts-polar-radius-axis-tick-value')
      ).map(tick => tick.textContent);
      expect(scale).toContain('200');
    });

    it('draws a dot at each value with hasDots', () => {
      const { container, rerender } = renderChart();
      const dots = () => container.querySelectorAll('.recharts-radar-dot');
      expect(dots()).toHaveLength(0);
      rerender(
        <RadarChart
          label="Player skills"
          data={data}
          dataKey="skill"
          series={series}
          width={500}
          height={300}
          hasDots
        />
      );
      expect(dots()).toHaveLength(8);
      expect(dots()[0]).toHaveAttribute('fill', 'var(--bulma-primary)');
    });

    it('writes each value beside its point with showLabels', () => {
      const { container } = renderChart({ showLabels: true, unit: '%' });
      const values = Array.from(
        container.querySelectorAll('.recharts-label-list text')
      ).map(text => text.textContent);
      expect(values).toHaveLength(8);
      expect(values).toEqual(expect.arrayContaining(['80%', '90%']));
    });

    it('passes radarProps and chartProps through, and draws its children', () => {
      const { container } = renderChart({
        radarProps: { className: 'my-radar' },
        chartProps: { className: 'my-chart' },
        children: (
          <text className="my-extra" x={10} y={10}>
            Note
          </text>
        ),
      });
      expect(container.querySelector('.my-radar')).not.toBeNull();
      expect(container.querySelector('.my-chart')).not.toBeNull();
      expect(container.querySelector('.my-extra')).not.toBeNull();
    });
  });

  describe('the tooltip', () => {
    it('shows the category and each series value under the keyboard focus', async () => {
      const { container } = renderChart({ unit: ' pts' });
      await focusCategory(container, 1);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('Power');
      expect(box).toHaveTextContent('Ana50 pts');
      expect(box).toHaveTextContent('Ben90 pts');
      // The focused points are ringed in the page's own color.
      expect(
        container.querySelector('.recharts-active-dot circle')
      ).toHaveAttribute(
        'stroke',
        expect.stringContaining('--bulma-chart-stroke-color')
      );
    });

    it('moves around every category', async () => {
      const { container } = renderChart();
      const seen: string[] = [];
      for (let step = 0; step < 5; step += 1) {
        await focusCategory(container, step === 0 ? 0 : 1);
        seen.push(
          tooltip(container)!.querySelector('.chart-tooltip-title')!
            .textContent!
        );
      }
      expect(seen).toEqual(['Speed', 'Power', 'Range', 'Stamina', 'Stamina']);
    });

    it('leaves out a hidden series', async () => {
      const { container } = renderChart({ defaultHiddenSeries: ['ben'] });
      await focusCategory(container, 1);
      expect(tooltip(container)).not.toHaveTextContent('Ben');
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
      expect(buttons.map(button => button.textContent)).toEqual(['Ana', 'Ben']);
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

    it('hides and shows a series, and reports it, keeping it in the table', async () => {
      const user = userEvent.setup();
      const onHiddenSeriesChange = vi.fn();
      const { container } = renderChart({
        hasLegend: true,
        onHiddenSeriesChange,
      });
      const ana = screen.getByRole('button', { name: 'Ana' });
      await user.click(ana);
      expect(ana).toHaveAttribute('aria-pressed', 'false');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith(['ana']);
      expect(shapes(container)).toHaveLength(1);
      expect(screen.getAllByRole('columnheader')).toHaveLength(3);
      await user.click(ana);
      expect(ana).toHaveAttribute('aria-pressed', 'true');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith([]);
      expect(shapes(container)).toHaveLength(2);
    });

    it('starts from defaultHiddenSeries', () => {
      renderChart({ hasLegend: true, defaultHiddenSeries: ['ben'] });
      expect(screen.getByRole('button', { name: 'Ben' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
    });

    it('follows hiddenSeries when the caller holds it', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [hidden, setHidden] = useState<string[]>(['ana']);
        return (
          <>
            <RadarChart
              label="Player skills"
              data={data}
              dataKey="skill"
              series={series}
              width={500}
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
      expect(screen.getByRole('button', { name: 'Ana' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      await user.click(screen.getByRole('button', { name: 'Ben' }));
      expect(screen.getByRole('status')).toHaveTextContent('ana,ben');
    });
  });

  describe('keys with dots', () => {
    it('reads nested values in the table, the tooltip and the labels, as the shapes do', async () => {
      const { container } = renderChart({
        data: [
          { skill: { name: 'Speed' }, scores: { ana: 80 } },
          { skill: { name: 'Power' }, scores: { ana: 50 } },
          // A row with the dotted keys itself is read by them.
          { 'skill.name': 'Range', 'scores.ana': 70, scores: { ana: 1 } },
        ],
        dataKey: 'skill.name',
        series: [{ name: 'scores.ana', label: 'Ana' }],
        showLabels: true,
      });
      expect(
        Array.from(
          container.querySelectorAll('.recharts-label-list text'),
          text => text.textContent
        )
      ).toEqual(['80', '50', '70']);
      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Speed80');
      expect(rows[3]).toHaveTextContent('Range70');
      await focusCategory(container, 1);
      expect(tooltip(container)).toHaveTextContent('PowerAna50');
    });
  });

  describe('sizing and rendering', () => {
    it('follows its container with a percentage width', () => {
      const { container } = render(
        <RadarChart
          label="Skills"
          data={data}
          dataKey="skill"
          series={series}
        />
      );
      expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
      expect(screen.getByRole('table', { name: 'Skills' })).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <RadarChart
          label="Skills"
          data={data}
          dataKey="skill"
          series={series}
          width={500}
          height={300}
        />
      );
      expect(html).toContain('<figure');
      expect(html).toContain('<table');
    });

    it('prefixes its classes under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <RadarChart
            label="Skills"
            data={data}
            dataKey="skill"
            series={series}
            width={500}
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
      expect(screen.getByRole('button', { name: 'Ana' })).toHaveClass(
        'bestax-button',
        'bestax-is-ghost'
      );
      expect(container.querySelector('.chart')).toBeNull();
    });
  });
});
