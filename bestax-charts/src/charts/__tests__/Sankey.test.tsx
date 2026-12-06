import { createRef } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { Sankey, type SankeyChartData, type SankeyProps } from '../Sankey';

const data: SankeyChartData = {
  nodes: [
    { name: 'Coal' },
    { name: 'Gas', color: 'warning' },
    { name: 'Power' },
    { name: 'Homes' },
    { name: 'Losses' },
  ],
  links: [
    { source: 0, target: 2, value: 40 },
    { source: 1, target: 2, value: 30 },
    { source: 2, target: 3, value: 50 },
    { source: 2, target: 4, value: 20 },
  ],
};

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<SankeyProps> = {}) =>
  render(
    <Sankey label="Energy" data={data} width={600} height={300} {...props} />
  );

const links = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('.recharts-sankey-link')
  );

const nodes = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGPathElement>('.recharts-sankey-node')
  );

const nodeNames = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<SVGTextElement>('svg.recharts-surface text')
  );

const tooltip = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.chart-tooltip');

const hover = async (element: Element) => {
  fireEvent.mouseEnter(element);
  await act(async () => {});
};

describe('Sankey', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the drawing a picture named the same', () => {
      const { container } = renderChart({
        description: 'Most of the power reaches homes.',
      });
      expect(
        screen.getByRole('figure', { name: 'Energy' })
      ).toHaveAccessibleDescription('Most of the power reaches homes.');
      const drawing = screen.getByRole('img', { name: 'Energy' });
      expect(drawing).toBe(container.querySelector('svg.recharts-surface'));
      expect(drawing).toHaveAccessibleDescription(
        'Most of the power reaches homes.'
      );
      expect(container.querySelector('svg title')).toBeEmptyDOMElement();
    });

    it('is no tab stop, since Recharts’ arrow keys can’t reach its nodes or links', async () => {
      const { container } = renderChart();
      expect(screen.getByRole('img', { name: 'Energy' })).not.toHaveAttribute(
        'tabindex'
      );
      // With Recharts' keyboard layer turned back on, the drawing takes the
      // focus, but the arrow keys show nothing.
      const { container: layered } = renderChart({
        chartProps: { accessibilityLayer: true, role: 'application' },
      });
      const surface = layered.querySelector<SVGSVGElement>(
        'svg.recharts-surface'
      )!;
      expect(surface).toHaveAttribute('tabindex', '0');
      act(() => surface.focus());
      fireEvent.keyDown(surface, { key: 'ArrowRight' });
      await act(async () => {});
      expect(tooltip(layered)).toBeNull();
      expect(tooltip(container)).toBeNull();
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container } = renderChart({ showLabel: true });
      expect(container.querySelector('figcaption')).not.toHaveClass(
        'is-sr-only'
      );
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'energy', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'energy');
    });
  });

  describe('the data table', () => {
    it('lists every flow, headed by the node it runs from', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Energy' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(rows[0]).toHaveTextContent('FromToValue');
      expect(rows).toHaveLength(5);
      expect(rows[1]).toHaveTextContent('CoalPower40');
      expect(within(rows[3]).getByRole('rowheader')).toHaveTextContent('Power');
      expect(rows[3]).toHaveTextContent('PowerHomes50');
    });

    it('leaves out a link to or from no node', () => {
      const { container } = renderChart({
        data: {
          nodes: data.nodes,
          links: [
            ...data.links,
            { source: 0, target: 9, value: 5 },
            { source: -1, target: 2, value: 5 },
            { source: 1.5, target: 2, value: 5 },
          ],
        },
      });
      expect(screen.getAllByRole('row')).toHaveLength(5);
      expect(links(container)).toHaveLength(4);
    });

    it('keeps every link of flows that split and meet again', () => {
      // Two routes from A meet at D, and E feeds A: no loop anywhere.
      renderChart({
        data: {
          nodes: ['A', 'B', 'C', 'D', 'E'].map(name => ({ name })),
          links: [
            { source: 0, target: 1, value: 5 },
            { source: 0, target: 2, value: 5 },
            { source: 1, target: 3, value: 5 },
            { source: 2, target: 3, value: 5 },
            { source: 4, target: 0, value: 10 },
          ],
        },
      });
      expect(screen.getAllByRole('row')).toHaveLength(6);
    });

    it('leaves out a link that would close a loop, and keeps the drawing whole', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { container } = renderChart({
        data: {
          nodes: data.nodes,
          links: [
            ...data.links,
            // Back to a node the flow came from, and from a node to itself.
            { source: 3, target: 0, value: 5 },
            { source: 2, target: 2, value: 5 },
          ],
        },
      });
      expect(screen.getAllByRole('row')).toHaveLength(5);
      expect(links(container)).toHaveLength(4);
      // A loop left Recharts nowhere to put the nodes: NaN coordinates.
      expect(error).not.toHaveBeenCalled();
      error.mockRestore();
    });

    it('is shown with showTable, with headers from labels', () => {
      renderChart({
        showTable: true,
        labels: { source: 'Source', target: 'Target', value: 'TWh' },
      });
      expect(screen.getByRole('table').parentElement).toHaveClass(
        'table-container'
      );
      expect(screen.getByRole('table').closest('.is-sr-only')).toBeNull();
      expect(
        screen.getAllByRole('columnheader').map(cell => cell.textContent)
      ).toEqual(['Source', 'Target', 'TWh']);
    });

    it('writes values with valueFormatter and unit', () => {
      renderChart({ valueFormatter: value => `~${value}`, unit: ' TWh' });
      expect(screen.getAllByRole('row')[1]).toHaveTextContent(
        'CoalPower~40 TWh'
      );
    });

    it('writes values as the LocaleProvider locale writes numbers', () => {
      render(
        <LocaleProvider locale="de-DE">
          <Sankey
            label="Energy"
            data={{
              nodes: [{ name: 'A' }, { name: 'B' }],
              links: [{ source: 0, target: 1, value: 1234.5 }],
            }}
            width={600}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('row')[1]).toHaveTextContent('AB1.234,5');
    });
  });

  describe('nodes, links and colors', () => {
    it('draws each node in its color, the palette’s when it names none', () => {
      const { container } = renderChart();
      expect(nodes(container).map(node => node.getAttribute('fill'))).toEqual([
        'var(--bulma-primary)',
        'var(--bulma-warning)',
        'var(--bulma-info)',
        'var(--bulma-success)',
        'var(--bulma-warning)',
      ]);
      expect(nodes(container)[0]).toHaveAttribute('fill-opacity', '1');
    });

    it('draws each link in its source node’s color, see-through', () => {
      const { container, rerender } = renderChart();
      expect(links(container).map(link => link.getAttribute('stroke'))).toEqual(
        [
          'var(--bulma-primary)',
          'var(--bulma-warning)',
          'var(--bulma-info)',
          'var(--bulma-info)',
        ]
      );
      expect(links(container)[0]).toHaveAttribute('stroke-opacity', '0.4');
      rerender(
        <Sankey
          label="Energy"
          data={data}
          width={600}
          height={300}
          linkOpacity={0.7}
        />
      );
      expect(links(container)[0]).toHaveAttribute('stroke-opacity', '0.7');
    });

    it('takes nodeWidth, nodePadding and linkCurvature', () => {
      const shape = (props: Partial<SankeyProps>) => {
        const { container, unmount } = renderChart(props);
        const result = {
          width: nodes(container)[0].getAttribute('width'),
          heights: nodes(container).map(node => node.getAttribute('height')),
          path: links(container)[0].getAttribute('d'),
        };
        unmount();
        return result;
      };
      const plain = shape({});
      expect(plain.width).toBe('10');
      expect(shape({ nodeWidth: 24 }).width).toBe('24');
      expect(shape({ nodePadding: 40 }).heights).not.toEqual(plain.heights);
      expect(shape({ linkCurvature: 0 }).path).not.toBe(plain.path);
    });
  });

  describe('labels', () => {
    it('names each node beside it, on the left of a node the flows end at', () => {
      const { container } = renderChart();
      const names = nodeNames(container);
      expect(names.map(name => name.textContent)).toEqual([
        'Coal',
        'Gas',
        'Power',
        'Homes',
        'Losses',
      ]);
      expect(names[0]).toHaveAttribute('text-anchor', 'start');
      expect(names[2]).toHaveAttribute('text-anchor', 'start');
      expect(names[3]).toHaveAttribute('text-anchor', 'end');
      // Strong text in a halo of the page's background, readable over links.
      expect(names[0].getAttribute('fill')).toContain(
        '--bulma-chart-label-color'
      );
      expect(names[0].getAttribute('stroke')).toContain(
        '--bulma-chart-stroke-color'
      );
      expect(names[0]).toHaveAttribute('paint-order', 'stroke');
    });

    it('writes no names without showLabels', () => {
      const { container } = renderChart({ showLabels: false });
      expect(nodeNames(container)).toHaveLength(0);
    });
  });

  describe('the tooltip', () => {
    it('shows a link’s source, target and value', async () => {
      const { container } = renderChart({ unit: ' TWh' });
      await hover(links(container)[0]);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('FromCoalToPowerValue40 TWh');
      const swatches = box.querySelectorAll('svg rect');
      expect(swatches[0]).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(swatches[1]).toHaveAttribute('fill', 'var(--bulma-info)');
    });

    it('shows a node’s name and the total through it', async () => {
      const { container } = renderChart();
      await hover(nodes(container)[2]);
      expect(tooltip(container)).toHaveTextContent('PowerTotal70');
    });

    it('takes its words from labels', async () => {
      const { container } = renderChart({
        labels: {
          source: 'Source',
          target: 'Target',
          value: 'Flow',
          total: 'Sum',
        },
      });
      await hover(links(container)[2]);
      expect(tooltip(container)).toHaveTextContent(
        'SourcePowerTargetHomesFlow50'
      );
      fireEvent.mouseLeave(links(container)[2]);
      await hover(nodes(container)[0]);
      expect(tooltip(container)).toHaveTextContent('CoalSum40');
    });

    it('is not drawn with hasTooltip false', async () => {
      const { container } = renderChart({ hasTooltip: false });
      await hover(links(container)[0]);
      expect(tooltip(container)).toBeNull();
    });

    it('passes tooltipProps through', async () => {
      const { container } = renderChart({
        tooltipProps: { content: () => <p className="custom-tip">mine</p> },
      });
      await hover(links(container)[0]);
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

    it('names only its own nodes, and shows no tooltip, for data chartProps replaces', async () => {
      const { container } = renderChart({
        chartProps: {
          data: {
            nodes: [...data.nodes, { name: 'Extra' }].map(({ name }) => ({
              name,
            })),
            links: [{ source: 0, target: 5, value: 1 }],
          },
        },
      });
      expect(nodeNames(container).map(name => name.textContent)).toEqual([
        'Coal',
        'Gas',
        'Power',
        'Homes',
        'Losses',
      ]);
      await hover(nodes(container)[0]);
      expect(tooltip(container)).toBeNull();
      await hover(links(container)[0]);
      expect(tooltip(container)).toBeNull();
    });

    it('follows its container with a percentage size', () => {
      const { container } = render(<Sankey label="Energy" data={data} />);
      expect(
        container.querySelector('.recharts-responsive-container')
      ).not.toBeNull();
      expect(screen.getByRole('table', { name: 'Energy' })).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <Sankey label="Energy" data={data} width={600} height={300} />
      );
      expect(html).toContain('<figure');
      expect(html).toContain('<table');
    });

    it('prefixes its classes under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <Sankey label="Energy" data={data} width={600} height={300} mb="2" />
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
