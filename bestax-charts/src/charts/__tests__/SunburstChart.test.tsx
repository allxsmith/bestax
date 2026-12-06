import { createRef } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { SunburstChart, type SunburstChartProps } from '../SunburstChart';
import type { ChartNode } from '../Treemap';

const data: ChartNode[] = [
  {
    name: 'Fruit',
    children: [
      { name: 'Apples', value: 120 },
      { name: 'Pears', value: 60 },
    ],
  },
  {
    name: 'Vegetables',
    color: 'success',
    children: [{ name: 'Carrots', value: 80 }],
  },
  { name: 'Bread', value: 40 },
];

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<SunburstChartProps> = {}) =>
  render(
    <SunburstChart
      label="Spending"
      data={data}
      width={600}
      height={400}
      {...props}
    />
  );

/** Each node's sector, depth first, the order Recharts draws them in. */
const sectors = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<SVGPathElement>('.recharts-sector'));

const labelTexts = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGTextElement>('svg.recharts-surface text')
  );

const tooltip = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.chart-tooltip');

const hover = async (element: Element) => {
  fireEvent.mouseEnter(element);
  await act(async () => {});
};

describe('SunburstChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing a picture named the same', () => {
      const { container } = renderChart({
        description: 'Fruit is the most of it.',
      });
      const figure = screen.getByRole('figure', { name: 'Spending' });
      expect(figure).toHaveAccessibleDescription('Fruit is the most of it.');
      // Recharts' SunburstChart passes nothing to its <svg>, so the picture
      // is the element around it.
      const drawing = screen.getByRole('img', { name: 'Spending' });
      expect(drawing).toHaveAccessibleDescription('Fruit is the most of it.');
      expect(drawing.firstElementChild).toHaveClass('recharts-wrapper');
      expect(drawing).not.toHaveAttribute('tabindex');
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container } = renderChart({ showLabel: true });
      expect(container.querySelector('figcaption')).not.toHaveClass(
        'is-sr-only'
      );
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'spend', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'spend');
    });
  });

  describe('the data table', () => {
    it('lists every node depth first, headed by its path', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Spending' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows[0]).toHaveTextContent('NameValueShare');
      expect(rows[1]).toHaveTextContent('Fruit18060%');
      expect(rows[5]).toHaveTextContent('Vegetables / Carrots8026.7%');
    });

    it('is shown with showTable, with headers from labels', () => {
      renderChart({
        showTable: true,
        labels: { name: 'Category', value: 'Amount', share: 'Part' },
      });
      expect(screen.getByRole('table').parentElement).toHaveClass(
        'table-container'
      );
      expect(screen.getByRole('table').closest('.is-sr-only')).toBeNull();
      expect(
        screen.getAllByRole('columnheader').map(cell => cell.textContent)
      ).toEqual(['Category', 'Amount', 'Part']);
    });

    it('writes values with valueFormatter and unit', () => {
      renderChart({ valueFormatter: value => `$${value}`, unit: 'k' });
      expect(screen.getAllByRole('row')[2]).toHaveTextContent(
        'Fruit / Apples$120k40%'
      );
    });

    it('writes values as the LocaleProvider locale writes numbers', () => {
      render(
        <LocaleProvider locale="de-DE">
          <SunburstChart
            label="Spending"
            data={[{ name: 'A', value: 1234.5 }]}
            width={400}
            height={400}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('A1.234,5100 %');
    });
  });

  describe('sectors and colors', () => {
    it('draws a sector per node, a branch in its top node’s color', () => {
      const { container } = renderChart();
      expect(
        sectors(container).map(sector => sector.getAttribute('fill'))
      ).toEqual([
        'var(--bulma-primary)',
        'var(--bulma-primary)',
        'var(--bulma-primary)',
        'var(--bulma-success)',
        'var(--bulma-success)',
        'var(--bulma-info)',
      ]);
      expect(sectors(container)[0].getAttribute('stroke')).toContain(
        '--bulma-chart-stroke-color'
      );
    });

    it('takes a child’s own color, shades and CSS colors', () => {
      const { container } = renderChart({
        data: [
          {
            name: 'A',
            color: 'link-30',
            children: [
              { name: 'A1', value: 1, color: 'hsl(10, 50%, 50%)' },
              { name: 'A2', value: 1 },
            ],
          },
        ],
      });
      expect(
        sectors(container).map(sector => sector.getAttribute('fill'))
      ).toEqual([
        'var(--bulma-link-30)',
        'hsl(10, 50%, 50%)',
        'var(--bulma-link-30)',
      ]);
    });

    it('draws nothing when there is nothing to share out', () => {
      const { container } = renderChart({ data: [{ name: 'None', value: 0 }] });
      expect(sectors(container)).toHaveLength(0);
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('None00%');
    });
  });

  describe('angles and radii', () => {
    const halves = [
      { name: 'East', value: 1 },
      { name: 'West', value: 1 },
    ];
    const position = (container: HTMLElement) => {
      const text = labelTexts(container)[0];
      return [Number(text.getAttribute('x')), Number(text.getAttribute('y'))];
    };

    it('starts at twelve o’clock and runs clockwise', () => {
      const { container } = renderChart({
        data: halves,
        innerRadius: 20,
        outerRadius: 100,
      });
      // The first half's middle is at three o'clock, halfway out the ring.
      const [x, y] = position(container);
      expect(x).toBeCloseTo(300 + 60);
      expect(y).toBeCloseTo(200);
    });

    it('puts the outer ring’s edge at outerRadius, past the ring padding', () => {
      const { container } = renderChart({
        data: [
          { name: 'A', children: [{ name: 'B', value: 1 }] },
          { name: 'C', value: 1 },
        ],
        innerRadius: 20,
        outerRadius: 100,
      });
      // Two rings 39 wide with 2 between them: B's ring runs 61 to 100.
      const b = labelTexts(container).find(text => text.textContent === 'B')!;
      expect(Number(b.getAttribute('x'))).toBeCloseTo(300 + 80.5);
      const padded = renderChart({
        data: [
          { name: 'A', children: [{ name: 'B', value: 1 }] },
          { name: 'C', value: 1 },
        ],
        innerRadius: 20,
        outerRadius: 100,
        chartProps: { ringPadding: 10 },
      });
      // Now 35 wide with 10 between: B's ring runs 65 to 100.
      const paddedB = labelTexts(padded.container).find(
        text => text.textContent === 'B'
      )!;
      expect(Number(paddedB.getAttribute('x'))).toBeCloseTo(300 + 82.5);
    });

    it('fills the smaller of its width and height by default', () => {
      const { container } = renderChart({
        data: [{ name: 'All', value: 1 }],
        innerRadius: 0,
        width: 600,
        height: 400,
      });
      // One ring from 0 to 200: the label sits at half that, below the
      // middle, where the full circle's middle angle points.
      const text = labelTexts(container)[0];
      expect(Number(text.getAttribute('y'))).toBeCloseTo(200 + 100);
    });

    it('fills a pixel width with no height, at the default height', () => {
      const { container } = renderChart({
        data: [{ name: 'All', value: 1 }],
        innerRadius: 0,
        width: 400,
        height: undefined,
      });
      // At 400 by the default 300, one ring from 0 to 150: the label sits at
      // half that, below the middle.
      const text = labelTexts(container)[0];
      expect(Number(text.getAttribute('y'))).toBeCloseTo(150 + 75);
    });

    it('takes startAngle and endAngle', () => {
      const { container } = renderChart({
        data: halves,
        innerRadius: 20,
        outerRadius: 100,
        startAngle: 0,
        endAngle: 360,
      });
      // Counterclockwise from three o'clock: the first half is the top one.
      const [x, y] = position(container);
      expect(x).toBeCloseTo(300);
      expect(y).toBeCloseTo(200 - 60);
    });
  });

  describe('labels', () => {
    it('names the sectors that hold their name, in a readable color', () => {
      const { container } = renderChart();
      const texts = labelTexts(container);
      expect(texts.map(text => text.textContent)).toEqual([
        'Fruit',
        'Apples',
        'Pears',
        'Vegetables',
        'Carrots',
        'Bread',
      ]);
      expect(texts[0]).toHaveAttribute('fill', 'var(--bulma-primary-invert)');
      expect(texts[3]).toHaveAttribute('fill', 'var(--bulma-success-invert)');
      expect(texts[5]).toHaveAttribute('fill', 'var(--bulma-info-invert)');
    });

    it('leaves out a name too long for its sector', () => {
      const { container } = renderChart({
        data: [
          { name: 'Big', value: 1000 },
          { name: 'A name far too long for a sliver', value: 1 },
        ],
      });
      expect(labelTexts(container).map(text => text.textContent)).toEqual([
        'Big',
      ]);
    });

    it('names a lone node that fills the ring', () => {
      const { container } = renderChart({ data: [{ name: 'All', value: 3 }] });
      expect(labelTexts(container).map(text => text.textContent)).toEqual([
        'All',
      ]);
    });

    it('writes no names without showLabels', () => {
      const { container } = renderChart({ showLabels: false });
      expect(labelTexts(container)).toHaveLength(0);
    });
  });

  describe('the tooltip', () => {
    it('shows the hovered node’s path, value and share', async () => {
      const { container } = renderChart({ unit: ' €' });
      await hover(sectors(container)[1]);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('Fruit / Apples');
      expect(box).toHaveTextContent('Value120 €');
      expect(box).toHaveTextContent('Share40%');
    });

    it('is not drawn with hasTooltip false', async () => {
      const { container } = renderChart({ hasTooltip: false });
      await hover(sectors(container)[1]);
      expect(tooltip(container)).toBeNull();
    });

    it('passes tooltipProps through', async () => {
      const { container } = renderChart({
        tooltipProps: { content: () => <p className="custom-tip">mine</p> },
      });
      await hover(sectors(container)[1]);
      expect(container.querySelector('.custom-tip')).toHaveTextContent('mine');
    });
  });

  describe('pass-through and rendering', () => {
    it('passes chartProps through, and draws its children', () => {
      const { container } = renderChart({
        chartProps: { className: 'my-chart' },
        children: <circle className="my-mark" cx={1} cy={1} r={1} />,
      });
      expect(container.querySelector('.my-chart')).not.toBeNull();
      expect(
        container.querySelector('svg.recharts-surface .my-mark')
      ).not.toBeNull();
    });

    it('names nothing and shows no tooltip for data chartProps replaces', async () => {
      const { container } = renderChart({
        chartProps: {
          data: { name: 'root', value: 2, children: [{ name: 'X', value: 2 }] },
        },
      });
      expect(labelTexts(container)).toHaveLength(0);
      await hover(sectors(container)[0]);
      expect(tooltip(container)).toBeNull();
    });

    it('follows its container with a percentage width', () => {
      const { container } = render(
        <SunburstChart label="Spending" data={data} />
      );
      // No ResizeObserver in jsdom, so there's no size to draw at yet.
      expect(
        container.querySelector('.recharts-responsive-container')
      ).not.toBeNull();
      expect(sectors(container)).toHaveLength(0);
      expect(
        screen.getByRole('table', { name: 'Spending' })
      ).toBeInTheDocument();
    });

    it('fills the size its container measures', async () => {
      const original = globalThis.ResizeObserver;
      const measure = HTMLElement.prototype.getBoundingClientRect;
      globalThis.ResizeObserver = class {
        constructor(private callback: ResizeObserverCallback) {}
        observe() {
          this.callback(
            [{ contentRect: { width: 500, height: 300 } } as never],
            this as never
          );
        }
        unobserve() {}
        disconnect() {}
      } as never;
      HTMLElement.prototype.getBoundingClientRect = () =>
        ({ width: 500, height: 300 }) as DOMRect;
      // recharts measures a container's content box from clientWidth and
      // clientHeight, which jsdom leaves at 0.
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
        configurable: true,
        get: () => 500,
      });
      Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
        configurable: true,
        get: () => 300,
      });
      try {
        const { container } = render(
          <SunburstChart
            label="Spending"
            data={[{ name: 'All', value: 1 }]}
            innerRadius={0}
          />
        );
        await act(async () => {});
        expect(container.querySelector('svg.recharts-surface')).toHaveAttribute(
          'width',
          '500'
        );
        // One ring from 0 to 150, half the height.
        const text = labelTexts(container)[0];
        expect(Number(text.getAttribute('y'))).toBeCloseTo(150 + 75);
      } finally {
        globalThis.ResizeObserver = original;
        HTMLElement.prototype.getBoundingClientRect = measure;
        // jsdom defines both on Element.prototype, which these shadowed.
        Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
        Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
      }
    });

    it('renders the figure and its data table on the server', () => {
      const html = renderToStaticMarkup(
        <SunburstChart label="Spending" data={data} width={400} height={400} />
      );
      expect(html).toContain('<figure');
      expect(html).toContain('<table');
      // Recharts' SunburstChart reads its size once it's in the page, so on
      // the server its drawing has none.
      expect(html).toContain(
        '<svg class="recharts-surface" width="0" height="0"'
      );
    });

    it('prefixes its classes under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <SunburstChart
            label="Spending"
            data={data}
            width={400}
            height={400}
            mb="2"
          />
        </ConfigProvider>
      );
      expect(screen.getByRole('figure')).toHaveClass(
        'bestax-chart',
        'bestax-mb-2'
      );
      expect(screen.getByRole('table')).toHaveClass('bestax-table');
      expect(container.querySelector('.chart')).toBeNull();
    });
  });
});
