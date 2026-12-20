import { createRef } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { Treemap, type ChartNode, type TreemapProps } from '../Treemap';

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
const renderChart = (props: Partial<TreemapProps> = {}) =>
  render(
    <Treemap label="Spending" data={data} width={600} height={300} {...props} />
  );

/** Each node's tile, depth first, the order Recharts draws them in. */
const tiles = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGRectElement>(
      'svg.recharts-surface rect:not([fill="none"])'
    )
  );

const names = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('svg.recharts-surface text')).map(
    text => text.textContent
  );

const hover = async (element: Element) => {
  fireEvent.mouseEnter(element);
  await act(async () => {});
};

const tooltip = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.chart-tooltip');

describe('Treemap', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing a picture named the same', () => {
      const { container } = renderChart();
      expect(
        screen.getByRole('figure', { name: 'Spending' })
      ).toBeInTheDocument();
      const drawing = screen.getByRole('img', { name: 'Spending' });
      expect(drawing).toBe(container.querySelector('svg.recharts-surface'));
      // Nothing to reach from the keyboard in a flat treemap.
      expect(drawing).not.toHaveAttribute('tabindex');
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container, rerender } = renderChart();
      expect(container.querySelector('figcaption')).toHaveClass('is-sr-only');
      rerender(
        <Treemap
          label="Spending"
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
      const { container } = renderChart({
        description: 'Fruit is the most of it.',
      });
      expect(
        screen.getByRole('figure', { name: 'Spending' })
      ).toHaveAccessibleDescription('Fruit is the most of it.');
      expect(
        screen.getByRole('img', { name: 'Spending' })
      ).toHaveAccessibleDescription('Fruit is the most of it.');
      // The name comes from the caption, not a <title>, which a browser
      // would show as a tooltip over the whole drawing.
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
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
    it('lists every node depth first, headed by its path, hidden on screen', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Spending' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows[0]).toHaveTextContent('NameValueShare');
      expect(
        within(table)
          .getAllByRole('rowheader')
          .map(cell => cell.textContent)
      ).toEqual([
        'Fruit',
        'Fruit / Apples',
        'Fruit / Pears',
        'Vegetables',
        'Vegetables / Carrots',
        'Bread',
      ]);
      // A group's value is the sum of its children's; shares are of the
      // whole, 300.
      expect(rows[1]).toHaveTextContent('Fruit18060%');
      expect(rows[2]).toHaveTextContent('Fruit / Apples12040%');
      expect(rows[6]).toHaveTextContent('Bread4013.3%');
    });

    it('is shown with showTable', () => {
      renderChart({ showTable: true });
      expect(
        screen.getByRole('table', { name: 'Spending' }).parentElement
      ).toHaveClass('table-container');
      expect(
        screen.getByRole('table', { name: 'Spending' }).closest('.is-sr-only')
      ).toBeNull();
    });

    it('takes its headers from labels', () => {
      renderChart({
        labels: { name: 'Category', value: 'Amount', share: 'Part' },
      });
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
          <Treemap
            label="Spending"
            data={[
              { name: 'A', value: 1234.5 },
              { name: 'B', value: 1234.5 },
            ]}
            width={600}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('A1.234,550 %');
    });

    it('counts a group by its children, and a missing or negative value as zero', () => {
      renderChart({
        data: [
          { name: 'Group', value: 999, children: [{ name: 'Leaf', value: 5 }] },
          { name: 'Missing' },
          { name: 'Negative', value: -3 },
          { name: 'Not a number', value: Number.NaN },
        ],
      });
      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Group5100%');
      expect(rows[3]).toHaveTextContent('Missing00%');
      expect(rows[4]).toHaveTextContent('Negative00%');
      expect(rows[5]).toHaveTextContent('Not a number00%');
    });

    it('gives every share as nothing of nothing when the values are all zero', () => {
      renderChart({ data: [{ name: 'Empty', value: 0 }] });
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('Empty00%');
    });
  });

  describe('tiles and colors', () => {
    it('draws a tile per node, a branch in its top node’s color', () => {
      const { container } = renderChart();
      const fills = tiles(container).map(tile => tile.getAttribute('fill'));
      expect(fills).toEqual([
        'var(--bulma-primary)',
        'var(--bulma-primary)',
        'var(--bulma-primary)',
        'var(--bulma-success)',
        'var(--bulma-success)',
        // The third top-level node takes the palette's third color.
        'var(--bulma-info)',
      ]);
      expect(tiles(container)[0].getAttribute('stroke')).toContain(
        '--bulma-chart-stroke-color'
      );
    });

    it('takes a child’s own color, shades and CSS colors', () => {
      const { container } = renderChart({
        data: [
          {
            name: 'A',
            color: 'danger-60',
            children: [
              { name: 'A1', value: 10, color: '#123456' },
              { name: 'A2', value: 10 },
            ],
          },
        ],
      });
      expect(tiles(container).map(tile => tile.getAttribute('fill'))).toEqual([
        'var(--bulma-danger-60)',
        '#123456',
        'var(--bulma-danger-60)',
      ]);
    });

    it('lays the tiles out to tileAspectRatio', () => {
      const flat = (ratio?: number) => {
        const { container, unmount } = renderChart({
          data: [1, 1, 1, 1].map((value, index) => ({
            name: `N${index}`,
            value,
          })),
          tileAspectRatio: ratio,
        });
        const widths = tiles(container).map(tile => tile.getAttribute('width'));
        unmount();
        return widths;
      };
      expect(flat(0.25)).not.toEqual(flat());
    });
  });

  describe('labels', () => {
    it('names the innermost tiles that hold their name, in a readable color', () => {
      const { container } = renderChart();
      expect(names(container)).toEqual(['Apples', 'Pears', 'Carrots', 'Bread']);
      const apples = container.querySelector('svg.recharts-surface text');
      expect(apples).toHaveAttribute('fill', 'var(--bulma-primary-invert)');
    });

    it('writes on a CSS color in the chart’s text color', () => {
      const { container } = renderChart({
        data: [{ name: 'Only', value: 1, color: 'rebeccapurple' }],
      });
      expect(
        container.querySelector('svg.recharts-surface text')
      ).toHaveAttribute('fill', expect.stringContaining('--bulma-chart-text'));
    });

    it('leaves out a name too long for its tile', () => {
      const { container } = renderChart({
        data: [
          { name: 'Big', value: 1000 },
          { name: 'A name far too long for a sliver', value: 1 },
        ],
      });
      expect(names(container)).toEqual(['Big']);
    });

    it('writes no names without showLabels', () => {
      const { container } = renderChart({ showLabels: false });
      expect(names(container)).toEqual([]);
    });
  });

  describe('the tooltip', () => {
    it('shows the hovered node’s path, value and share', async () => {
      const { container } = renderChart({ unit: ' €' });
      await hover(tiles(container)[1]);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('Fruit / Apples');
      expect(box).toHaveTextContent('Value120 €');
      expect(box).toHaveTextContent('Share40%');
      expect(box.querySelector('svg rect')).toHaveAttribute(
        'fill',
        'var(--bulma-primary)'
      );
    });

    it('shows the node under a finger as it moves', async () => {
      const { container } = renderChart();
      const pears = tiles(container)[2];
      const original = document.elementFromPoint;
      document.elementFromPoint = () => pears;
      try {
        fireEvent.touchMove(container.querySelector('svg.recharts-surface')!, {
          touches: [{ clientX: 1, clientY: 1 }],
        });
        await act(async () => {});
        expect(tooltip(container)).toHaveTextContent('Fruit / Pears');
      } finally {
        document.elementFromPoint = original;
      }
    });

    it('takes its words from labels', async () => {
      const { container } = renderChart({
        labels: { value: 'Amount', share: 'Part' },
      });
      await hover(tiles(container)[5]);
      expect(tooltip(container)).toHaveTextContent('BreadAmount40Part13.3%');
    });

    it('is not drawn with hasTooltip false', async () => {
      const { container } = renderChart({ hasTooltip: false });
      await hover(tiles(container)[1]);
      expect(tooltip(container)).toBeNull();
    });

    it('passes tooltipProps through', async () => {
      const { container } = renderChart({
        tooltipProps: { content: () => <p className="custom-tip">mine</p> },
      });
      await hover(tiles(container)[1]);
      expect(container.querySelector('.custom-tip')).toHaveTextContent('mine');
    });
  });

  describe('nest', () => {
    const renderNest = (props: Partial<TreemapProps> = {}) =>
      renderChart({ type: 'nest', ...props });

    it('draws the top level, each group a button, under a breadcrumb', () => {
      const { container } = renderNest();
      // A group's name says it opens.
      expect(names(container)).toEqual(['Fruit ›', 'Vegetables ›', 'Bread']);
      // It holds buttons, so it's a group rather than a picture.
      const drawing = screen.getByRole('group', { name: 'Spending' });
      expect(
        within(drawing)
          .getAllByRole('button')
          .map(button => button.getAttribute('aria-label'))
      ).toEqual(['Fruit', 'Vegetables']);
      const crumb = container.querySelector('.chart-breadcrumb')!;
      // A navigation landmark named by the chart, as Bulma's breadcrumb is.
      expect(screen.getByRole('navigation', { name: 'Spending' })).toBe(crumb);
      expect(crumb).toHaveClass('breadcrumb', 'is-small');
      expect(crumb.nextElementSibling).toHaveClass('recharts-wrapper');
      expect(
        within(crumb as HTMLElement).getByText('Spending')
      ).toHaveAttribute('aria-current', 'location');
    });

    it('opens a group on click, and goes back from the breadcrumb', async () => {
      const user = userEvent.setup();
      const { container } = renderNest();
      await user.click(screen.getByRole('button', { name: 'Fruit' }));
      expect(names(container)).toEqual(['Apples', 'Pears']);
      const current = screen.getByText('Fruit', { selector: 'span' });
      expect(current).toHaveAttribute('aria-current', 'location');
      // The tile that had the focus is gone, so the breadcrumb takes it.
      expect(current).toHaveFocus();
      await user.click(screen.getByRole('button', { name: 'Spending' }));
      expect(names(container)).toEqual(['Fruit ›', 'Vegetables ›', 'Bread']);
      expect(screen.getByText('Spending', { selector: 'span' })).toHaveFocus();
    });

    it('opens a group with Enter or Space once Tab reaches it', async () => {
      const user = userEvent.setup();
      const { container } = renderNest();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Fruit' })).toHaveFocus();
      await user.keyboard('{Enter}');
      expect(names(container)).toEqual(['Apples', 'Pears']);
      await user.click(screen.getByRole('button', { name: 'Spending' }));
      await user.tab();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Vegetables' })).toHaveFocus();
      await user.keyboard('{a}');
      expect(names(container)).toEqual(['Fruit ›', 'Vegetables ›', 'Bread']);
      await user.keyboard(' ');
      expect(names(container)).toEqual(['Carrots']);
    });

    it('rings the focused group in a color readable on it', () => {
      const { container } = renderNest();
      const fruit = screen.getByRole('button', { name: 'Fruit' });
      const rings = () => container.querySelectorAll('rect[fill="none"]');
      expect(rings()).toHaveLength(0);
      act(() => fruit.focus());
      expect(rings()).toHaveLength(1);
      expect(rings()[0]).toHaveAttribute(
        'stroke',
        'var(--bulma-primary-invert)'
      );
      act(() => fruit.blur());
      expect(rings()).toHaveLength(0);
    });

    it('opens no level the data no longer has', async () => {
      const user = userEvent.setup();
      const { container, rerender } = renderNest();
      await user.click(screen.getByRole('button', { name: 'Vegetables' }));
      expect(names(container)).toEqual(['Carrots']);
      rerender(
        <Treemap
          label="Spending"
          type="nest"
          data={[{ name: 'Fruit', value: 1 }]}
          width={600}
          height={300}
        />
      );
      expect(names(container)).toEqual(['Fruit']);
      expect(
        screen.getByText('Spending', { selector: 'span' })
      ).toBeInTheDocument();
    });

    it('lists every node in the data table at any level', async () => {
      const user = userEvent.setup();
      renderNest();
      await user.click(screen.getByRole('button', { name: 'Fruit' }));
      expect(screen.getAllByRole('rowheader')).toHaveLength(6);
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

    it('follows its container with a percentage size', async () => {
      const { container } = render(<Treemap label="Spending" data={data} />);
      // No ResizeObserver in jsdom, so there's no size to draw at yet; the
      // figure and table are there all the same.
      expect(
        container.querySelector('.recharts-responsive-container')
      ).not.toBeNull();
      expect(container.querySelector('svg.recharts-surface')).toBeNull();
      expect(
        screen.getByRole('table', { name: 'Spending' })
      ).toBeInTheDocument();
    });

    it('draws at the size its container measures', async () => {
      const original = globalThis.ResizeObserver;
      const measure = HTMLElement.prototype.getBoundingClientRect;
      globalThis.ResizeObserver = class {
        constructor(private callback: ResizeObserverCallback) {}
        observe() {
          this.callback(
            [{ contentRect: { width: 500, height: 200 } } as never],
            this as never
          );
        }
        unobserve() {}
        disconnect() {}
      } as never;
      HTMLElement.prototype.getBoundingClientRect = () =>
        ({ width: 500, height: 200 }) as DOMRect;
      // recharts measures a container's content box from clientWidth and
      // clientHeight, which jsdom leaves at 0.
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
        configurable: true,
        get: () => 500,
      });
      Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
        configurable: true,
        get: () => 200,
      });
      try {
        const { container } = render(
          <Treemap label="Spending" data={data} height="100%" width={500} />
        );
        await act(async () => {});
        expect(container.querySelector('svg.recharts-surface')).toHaveAttribute(
          'width',
          '500'
        );
      } finally {
        globalThis.ResizeObserver = original;
        HTMLElement.prototype.getBoundingClientRect = measure;
        // jsdom defines both on Element.prototype, which these shadowed.
        Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
        Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
      }
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <Treemap label="Spending" data={data} width={600} height={300} />
      );
      expect(html).toContain('<figure');
      expect(html).toContain('<table');
      expect(html).toContain('Apples');
    });

    it('prefixes its classes under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <Treemap
            label="Spending"
            type="nest"
            data={data}
            width={600}
            height={300}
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
      expect(container.querySelector('.bestax-chart-breadcrumb')).toHaveClass(
        'bestax-breadcrumb',
        'bestax-is-small'
      );
      expect(screen.getByText('Spending', { selector: 'span' })).toHaveClass(
        'bestax-px-3'
      );
      expect(container.querySelector('.bestax-is-active')).not.toBeNull();
      expect(container.querySelector('.chart')).toBeNull();
      expect(container.querySelector('.breadcrumb')).toBeNull();
    });
  });
});
