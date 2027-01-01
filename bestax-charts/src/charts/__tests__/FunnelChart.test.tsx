import { createRef, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { FunnelChart, type FunnelChartProps } from '../FunnelChart';
import type { ChartSlice } from '../PieChart';

const data: ChartSlice[] = [
  { name: 'Visited', value: 5000, color: 'primary' },
  { name: 'Signed up', value: 1800, color: 'info' },
  { name: 'Paid', value: 420, color: 'success' },
];

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<FunnelChartProps> = {}) =>
  render(
    <FunnelChart
      label="Sign-up funnel"
      data={data}
      width={600}
      height={300}
      {...props}
    />
  );

const stages = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>(
      '.recharts-funnel-trapezoid path'
    )
  );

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

describe('FunnelChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing named the same', () => {
      const { container } = renderChart();
      expect(
        screen.getByRole('figure', { name: 'Sign-up funnel' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('application', { name: 'Sign-up funnel' })
      ).toBeInTheDocument();
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container, rerender } = renderChart();
      expect(container.querySelector('figcaption')).toHaveClass('is-sr-only');
      rerender(
        <FunnelChart
          label="Sign-up funnel"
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
      renderChart({ description: 'One visitor in twelve pays.' });
      expect(
        screen.getByRole('figure', { name: 'Sign-up funnel' })
      ).toHaveAccessibleDescription('One visitor in twelve pays.');
      expect(
        screen.getByRole('application', { name: 'Sign-up funnel' })
      ).toHaveAccessibleDescription('One visitor in twelve pays.');
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'funnel', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'funnel');
    });
  });

  describe('the data table', () => {
    it('lists every stage with its value and share of the first, hidden on screen', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Sign-up funnel' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows[0]).toHaveTextContent('NameValueOf first stage');
      expect(rows[1]).toHaveTextContent('Visited5,000100%');
      expect(rows[2]).toHaveTextContent('Signed up1,80036%');
      expect(rows[3]).toHaveTextContent('Paid4208.4%');
      expect(within(rows[3]).getByRole('rowheader')).toHaveTextContent('Paid');
    });

    it('is shown with showTable, headed by labels', () => {
      renderChart({
        showTable: true,
        labels: { name: 'Stage', value: 'People', share: 'Part' },
      });
      const table = screen.getByRole('table', { name: 'Sign-up funnel' });
      expect(table.parentElement).toHaveClass('table-container');
      expect(table.closest('.is-sr-only')).toBeNull();
      expect(within(table).getAllByRole('row')[0]).toHaveTextContent(
        'StagePeoplePart'
      );
    });

    it('writes values with valueFormatter and unit', () => {
      renderChart({ valueFormatter: value => `#${value}`, unit: ' people' });
      expect(screen.getAllByRole('row')[3]).toHaveTextContent(
        'Paid#420 people'
      );
    });

    it('writes values as the LocaleProvider locale writes numbers', () => {
      render(
        <LocaleProvider locale="de-DE">
          <FunnelChart
            label="Funnel"
            data={[{ name: 'Visited', value: 1234.5 }]}
            width={600}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('cell')[0]).toHaveTextContent('1.234,5');
    });
  });

  describe('stages and colors', () => {
    it('draws a stage per slice in its color, each as wide as its value', () => {
      const { container } = renderChart();
      const paths = stages(container);
      expect(paths).toHaveLength(3);
      expect(paths[0]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(paths[1]).toHaveAttribute('fill', 'var(--bulma-info)');
      expect(paths[0].getAttribute('stroke')).toContain(
        '--bulma-chart-stroke-color'
      );
      // The widest stage fills the plot, 590 pixels inside the margin.
      expect(paths[0]).toHaveAttribute('width', '590');
      expect(Number(paths[1].getAttribute('width'))).toBeCloseTo(212.4);
    });

    it('takes shades and CSS colors, and the palette when none is named', () => {
      const { container } = renderChart({
        data: [
          { name: 'Visited', value: 3, color: 'danger-60' },
          { name: 'Signed up', value: 2, color: '#123456' },
          { name: 'Paid', value: 1 },
        ],
      });
      expect(stages(container).map(path => path.getAttribute('fill'))).toEqual([
        'var(--bulma-danger-60)',
        '#123456',
        'var(--bulma-info)',
      ]);
    });

    it('draws the first stage at the bottom with isReversed', () => {
      const { container, rerender } = renderChart();
      const top = (path: SVGPathElement) => Number(path.getAttribute('y'));
      expect(top(stages(container)[0])).toBe(5);
      rerender(
        <FunnelChart
          label="Sign-up funnel"
          data={data}
          width={600}
          height={300}
          isReversed
        />
      );
      expect(top(stages(container)[0])).toBeGreaterThan(
        top(stages(container)[2])
      );
    });
  });

  describe('labels', () => {
    it('writes each value on its stage in its invert color by default', () => {
      const { container } = renderChart({
        data: [...data, { name: 'Renewed', value: 300, color: '#123456' }],
      });
      const texts = labelTexts(container);
      expect(texts.map(text => text.textContent)).toEqual([
        '5,000',
        '1,800',
        '420',
        '300',
      ]);
      expect(texts[0]).toHaveAttribute('fill', 'var(--bulma-primary-invert)');
      expect(texts[0]).toHaveAttribute('text-anchor', 'middle');
      expect(texts[0]).toHaveAttribute('font-size', '12');
      // A CSS color has no invert, so its label takes the text token.
      expect(texts[3].getAttribute('fill')).toContain(
        '--bulma-chart-text-color'
      );
    });

    it('writes the labels with valueFormatter', () => {
      const { container } = renderChart({ valueFormatter: v => `#${v}` });
      expect(labelTexts(container)[2]).toHaveTextContent('#420');
    });

    it('writes no labels with showLabels false', () => {
      const { container } = renderChart({ showLabels: false });
      expect(labelTexts(container)).toHaveLength(0);
    });

    it('writes the labels on the right, leaving them room', () => {
      const { container } = renderChart({ labelsPosition: 'right' });
      const texts = labelTexts(container);
      expect(texts[0]).toHaveAttribute('text-anchor', 'start');
      expect(texts[0].getAttribute('fill')).toContain(
        '--bulma-chart-text-color'
      );
      const [first] = stages(container);
      expect(first).toHaveAttribute('x', '5');
      expect(first).toHaveAttribute('width', '515');
      expect(Number(texts[0].getAttribute('x'))).toBeGreaterThan(520);
    });

    it('writes the labels on the left, leaving them room', () => {
      const { container } = renderChart({ labelsPosition: 'left' });
      const texts = labelTexts(container);
      expect(texts[0]).toHaveAttribute('text-anchor', 'end');
      const [first] = stages(container);
      expect(first).toHaveAttribute('x', '80');
      expect(first).toHaveAttribute('width', '515');
      expect(Number(texts[0].getAttribute('x'))).toBeLessThan(80);
    });

    it('keeps side labels clear of the wider edge when reversed', () => {
      const { container } = renderChart({
        labelsPosition: 'right',
        isReversed: true,
      });
      const texts = labelTexts(container);
      expect(texts[0]).toHaveAttribute('text-anchor', 'start');
      expect(Number(texts[0].getAttribute('x'))).toBeGreaterThan(520);
    });

    it('leaves no room beside the funnel when it writes no labels there', () => {
      const { container } = renderChart({
        labelsPosition: 'right',
        showLabels: false,
      });
      expect(stages(container)[0]).toHaveAttribute('width', '590');
    });
  });

  describe('the tooltip and the keyboard', () => {
    it('shows the first stage on focus, its value and share', async () => {
      const { container } = renderChart({ unit: ' people' });
      await press(container);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('Visited5,000 people');
      expect(box).toHaveTextContent('Of first stage100%');
    });

    it('moves through the stages with the arrow keys', async () => {
      const { container } = renderChart();
      await press(container, 'ArrowRight', 'ArrowRight');
      expect(tooltip(container)).toHaveTextContent('Paid420');
      await press(container, 'ArrowLeft');
      expect(tooltip(container)).toHaveTextContent('Signed up1,800');
    });

    it('marks no cursor', async () => {
      const { container } = renderChart();
      await press(container, 'ArrowRight');
      expect(container.querySelector('.recharts-tooltip-cursor')).toBeNull();
    });

    it('leaves out a hidden stage, still reading shares against the first', async () => {
      const { container } = renderChart({ defaultHiddenSeries: ['Visited'] });
      await press(container);
      expect(tooltip(container)).toHaveTextContent('Signed up1,800');
      expect(tooltip(container)).toHaveTextContent('Of first stage36%');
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
    it('is drawn below with hasLegend, a toggle per stage', () => {
      const { container } = renderChart({ hasLegend: true });
      const legend = container.querySelector('.chart-legend')!;
      expect(legend.previousElementSibling).toHaveClass('chart-plot');
      expect(
        within(legend as HTMLElement)
          .getAllByRole('button')
          .map(button => button.textContent)
      ).toEqual(['Visited', 'Signed up', 'Paid']);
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

    it('hides and shows a stage, and reports it', async () => {
      const user = userEvent.setup();
      const onHiddenSeriesChange = vi.fn();
      const { container } = renderChart({
        hasLegend: true,
        onHiddenSeriesChange,
      });
      const visited = screen.getByRole('button', { name: 'Visited' });
      await user.click(visited);
      expect(visited).toHaveAttribute('aria-pressed', 'false');
      expect(onHiddenSeriesChange).toHaveBeenLastCalledWith(['Visited']);
      const paths = stages(container);
      expect(paths).toHaveLength(2);
      // Signed up keeps its color, and is the widest stage now.
      expect(paths[0]).toHaveAttribute('fill', 'var(--bulma-info)');
      expect(paths[0]).toHaveAttribute('width', '590');
      expect(screen.getAllByRole('row')).toHaveLength(4);
      await user.click(visited);
      expect(stages(container)).toHaveLength(3);
    });

    it('starts from defaultHiddenSeries', () => {
      renderChart({ hasLegend: true, defaultHiddenSeries: ['Paid'] });
      expect(screen.getByRole('button', { name: 'Paid' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
    });

    it('follows hiddenSeries when the caller holds it', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [hidden, setHidden] = useState<string[]>(['Paid']);
        return (
          <>
            <FunnelChart
              label="Sign-up funnel"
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
      expect(stages(container)).toHaveLength(2);
      await user.click(screen.getByRole('button', { name: 'Visited' }));
      expect(screen.getByRole('status')).toHaveTextContent('Paid,Visited');
      expect(stages(container)).toHaveLength(1);
    });
  });

  describe('pass-through props', () => {
    it('passes funnelProps and chartProps through, and draws its children', () => {
      const { container } = renderChart({
        funnelProps: { className: 'my-funnel', lastShapeType: 'rectangle' },
        chartProps: { className: 'my-chart' },
        children: (
          <defs>
            <pattern id="my-pattern" />
          </defs>
        ),
      });
      expect(container.querySelector('.my-funnel')).not.toBeNull();
      expect(container.querySelector('.my-chart')).not.toBeNull();
      expect(container.querySelector('#my-pattern')).not.toBeNull();
      // A rectangle keeps the last stage at its own width all the way down.
      const last = stages(container)[2].getAttribute('d')!;
      expect(last).not.toContain('L 300,295');
    });
  });

  describe('sizing and rendering', () => {
    it('follows its container with a percentage width', () => {
      const { container } = render(<FunnelChart label="Funnel" data={data} />);
      expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
      expect(screen.getByRole('table', { name: 'Funnel' })).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <FunnelChart label="Funnel" data={data} width={600} height={300} />
      );
      expect(html).toContain('<figure');
      expect(html).toContain('<table');
    });

    it('prefixes its classes under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <FunnelChart
            label="Funnel"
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
      expect(screen.getByRole('button', { name: 'Visited' })).toHaveClass(
        'bestax-button'
      );
      expect(container.querySelector('.chart')).toBeNull();
    });
  });
});
