import { createRef } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import {
  ChoroplethChart,
  type ChoroplethChartProps,
  type GeoFeature,
  type GeoFeatureCollection,
} from '../ChoroplethChart';

/**
 * A made-up square region, a degree a side, with its corner at `x`, `y`,
 * wound clockwise as d3-geo reads an outline.
 */
const square = (
  x: number,
  y: number,
  rest: Omit<GeoFeature, 'geometry'>
): GeoFeature => ({
  type: 'Feature',
  ...rest,
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [x, y],
        [x, y + 1],
        [x + 1, y + 1],
        [x + 1, y],
        [x, y],
      ],
    ],
  },
});

// Four made-up districts in a row, and an island of the north one's.
const districts: GeoFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    square(0, 0, { id: 'N', properties: { name: 'North' } }),
    square(1, 0, { id: 'E', properties: { name: 'East' } }),
    square(2, 0, { id: 'S', properties: { name: 'South' } }),
    square(3, 0, { id: 'W', properties: { name: 'West' } }),
    square(0, 2, { id: 'N', properties: { name: 'North' } }),
  ],
};

// Riders by district: none counted in the west.
const riders = [
  { district: 'N', riders: 40 },
  { district: 'E', riders: 10 },
  { district: 'S', riders: 25 },
];

const dataKey = { region: 'district', value: 'riders' };

const renderChart = (props: Partial<ChoroplethChartProps> = {}) =>
  render(
    <ChoroplethChart
      label="Riders by district"
      shapes={districts}
      data={riders}
      dataKey={dataKey}
      shapeKey={{ name: 'properties.name' }}
      {...props}
    />
  );

/** The regions drawn, in the keyboard's order. */
const regions = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<SVGPathElement>('path.chart-region'));

/** The first ring drawn around a region: its outer path, or none. */
const ringOf = (container: HTMLElement) =>
  container.querySelector<SVGPathElement>('svg g[pointer-events="none"] path');

/** Each ring drawn, in the order drawn, as the outline it's around. */
const ringsOf = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll(
      'svg g[pointer-events="none"] > path:first-child'
    )
  ).map(ring => ring.getAttribute('d'));

const legendOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.chart-scale');

const tooltip = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.chart-tooltip');

/** Each row of the data table, as its cells' text. */
const tableRows = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .map(row =>
      Array.from(row.querySelectorAll('th, td')).map(cell => cell.textContent)
    );

/** Focuses a region as Tab does, then presses `keys` on what has focus. */
const press = async (
  region: SVGPathElement,
  ...keys: (
    | string
    | { key: string; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean }
  )[]
) => {
  act(() => region.focus());
  for (const key of keys) {
    fireEvent.keyDown(
      document.activeElement!,
      typeof key === 'string' ? { key } : key
    );
  }
  await act(async () => {});
};

describe('ChoroplethChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the map named the same', () => {
      const { container } = renderChart();
      expect(
        screen.getByRole('figure', { name: 'Riders by district' })
      ).toBeInTheDocument();
      const map = screen.getByRole('group', { name: 'Riders by district' });
      expect(map.tagName).toBe('svg');
      expect(map).toHaveAttribute('preserveAspectRatio', 'xMidYMid meet');
      expect(container.querySelector('svg title')).toBeNull();
    });

    it('describes the figure and the map with description', () => {
      renderChart({ description: 'The north rides most.' });
      expect(screen.getByRole('figure')).toHaveAccessibleDescription(
        'The north rides most.'
      );
      expect(screen.getByRole('group')).toHaveAccessibleDescription(
        'The north rides most.'
      );
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'riders', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'riders');
    });

    it('draws its caption with showLabel', () => {
      const { container } = renderChart({ showLabel: true });
      expect(container.querySelector('figcaption')).not.toHaveClass(
        'is-sr-only'
      );
    });

    it('fills its container width, as tall as the map needs up to its height', () => {
      const { container, rerender } = renderChart();
      const box = container.querySelector<HTMLElement>('.chart-map')!;
      expect(box).toHaveClass('is-relative');
      expect(box.style.width).toBe('100%');
      // The map's own proportions, from the shapes laid out (identity, a
      // thousand units across) or, here, equalEarth's.
      expect(box.style.aspectRatio).toMatch(/^1000\.?\d* \/ \d+(\.\d+)?$/);
      expect(box.style.maxHeight).toBe('300px');
      expect(box.style.height).toBe('');
      // The map fills the box, as a style, which outranks Bulma's `auto`
      // for every svg where the attributes don't.
      const map = screen.getByRole('group');
      expect(map.style.width).toBe('100%');
      expect(map.style.height).toBe('100%');
      rerender(
        <ChoroplethChart
          label="Riders by district"
          shapes={districts}
          data={riders}
          dataKey={dataKey}
          projection="identity"
          width={420}
          height={200}
        />
      );
      expect(box.style.width).toBe('420px');
      expect(box.style.aspectRatio).toBe('1000 / 750');
      expect(box.style.maxHeight).toBe('200px');
      // A map whose shapes haven't come yet holds a place twice as wide as
      // it's tall.
      rerender(
        <ChoroplethChart
          label="Riders by district"
          shapes={{ features: [] }}
          data={riders}
          dataKey={dataKey}
        />
      );
      expect(box.style.aspectRatio).toBe('1000 / 500');
    });

    it('prefixes its classes with ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bx-">
          <ChoroplethChart
            label="Riders by district"
            shapes={districts}
            data={riders}
            dataKey={dataKey}
          />
        </ConfigProvider>
      );
      expect(container.querySelectorAll('path.bx-chart-region')).toHaveLength(
        4
      );
      expect(container.querySelector('.bx-chart-map.bx-is-relative')).not.toBe(
        null
      );
      expect(container.querySelector('svg.bx-is-block')).not.toBeNull();
      expect(container.querySelector('.bx-chart-scale')).not.toBeNull();
    });

    it('draws on the server, with its table and its legend', () => {
      const html = renderToStaticMarkup(
        <ChoroplethChart
          label="Riders by district"
          shapes={districts}
          data={riders}
          dataKey={dataKey}
          shapeKey={{ name: 'properties.name' }}
        />
      );
      expect(html).toContain('class="chart-region"');
      expect(html).toContain('aria-label="North: 40"');
      expect(html).toContain('<table');
      expect(html).toContain('chart-scale');
    });
  });

  describe('the regions', () => {
    it('draws a region per shape the data names, each named by its name and value', () => {
      const { container } = renderChart();
      const drawn = regions(container);
      expect(drawn.map(region => region.getAttribute('aria-label'))).toEqual([
        'North: 40',
        'East: 10',
        'South: 25',
        'West: No data',
      ]);
      for (const region of drawn) {
        expect(region).toHaveAttribute('role', 'img');
        expect(region).toHaveAttribute(
          'stroke',
          'var(--bulma-chart-stroke-color, var(--bulma-scheme-main))'
        );
        expect(region).toHaveAttribute('vector-effect', 'non-scaling-stroke');
      }
      expect(
        screen
          .getAllByRole('img')
          .map(region => region.getAttribute('aria-label'))
      ).toHaveLength(4);
    });

    it('draws the shapes of one region as one path', () => {
      const { container } = renderChart();
      // North is two squares: two subpaths, each a moveto.
      expect(regions(container)[0].getAttribute('d')!.match(/M/g)).toHaveLength(
        2
      );
      expect(regions(container)[1].getAttribute('d')!.match(/M/g)).toHaveLength(
        1
      );
    });

    it('fits the map to a box a thousand units wide, kept in proportion', () => {
      const { container } = renderChart({ projection: 'identity' });
      // Four degrees across and three down, flat.
      const [x, y, width, height] = screen
        .getByRole('group')
        .getAttribute('viewBox')!
        .split(' ')
        .map(Number);
      expect(x).toBeCloseTo(0, 0);
      expect(y).toBeCloseTo(0, 0);
      expect(width).toBeCloseTo(1000, 0);
      expect(height).toBeCloseTo(750, 0);
      // Flat y runs up, so the island, at y 2, is drawn above the row.
      const north = regions(container)[0].getAttribute('d')!;
      expect(north).toMatch(/^M0,750/);
      expect(north).toContain('M0,250');
    });

    it('fills a region with no value with the neutral fill', () => {
      const { container } = renderChart();
      expect(regions(container)[3]).toHaveAttribute(
        'fill',
        'var(--bulma-chart-grid-color, var(--bulma-border))'
      );
    });

    it('names a region by its region without a name key', () => {
      const { container } = renderChart({ shapeKey: undefined });
      expect(regions(container)[0]).toHaveAttribute('aria-label', 'N: 40');
    });

    it('matches a region by the key shapeKey.region names, read as text', () => {
      const { container } = render(
        <ChoroplethChart
          label="Codes"
          shapes={{
            features: [
              square(0, 0, { properties: { code: 39, label: 'Ohio' } }),
              square(1, 0, { properties: { code: 19, label: 'Iowa' } }),
            ],
          }}
          data={[
            { fips: '39', value: 11.8 },
            { fips: 19, value: 3.2 },
          ]}
          dataKey={{ region: 'fips', value: 'value' }}
          shapeKey={{ region: 'properties.code', name: 'properties.label' }}
        />
      );
      expect(
        regions(container).map(region => region.getAttribute('aria-label'))
      ).toEqual(['Ohio: 11.8', 'Iowa: 3.2']);
    });

    it('draws a shape with no region as part of the map, with no name', () => {
      const { container } = render(
        <ChoroplethChart
          label="With a lake"
          shapes={{
            features: [
              square(0, 0, { id: 'A' }),
              square(1, 0, { properties: { name: 'Lake' } }),
              { properties: { name: 'Nowhere' }, geometry: null },
            ],
          }}
          data={[{ r: 'A', v: 1 }]}
          dataKey={{ region: 'r', value: 'v' }}
        />
      );
      expect(regions(container)).toHaveLength(1);
      const lake = container.querySelector('svg > path[aria-hidden="true"]')!;
      expect(lake).toHaveAttribute(
        'fill',
        'var(--bulma-chart-grid-color, var(--bulma-border))'
      );
      expect(lake).not.toHaveAttribute('tabindex');
      expect(tableRows()).toEqual([
        ['r', 'v'],
        ['A', '1'],
      ]);
    });

    it('takes a blank region as none, on a shape or a row', () => {
      const { container } = render(
        <ChoroplethChart
          label="Blank codes"
          shapes={{
            features: [
              square(0, 0, { properties: { code: 'A' } }),
              square(1, 0, { properties: { code: '' } }),
              square(2, 0, { properties: { code: '  ' } }),
            ],
          }}
          data={[
            { r: 'A', v: 1 },
            { r: ' ', v: 2 },
          ]}
          dataKey={{ region: 'r', value: 'v' }}
          shapeKey={{ region: 'properties.code' }}
        />
      );
      expect(regions(container)).toHaveLength(1);
      expect(
        container.querySelector('svg > path[aria-hidden="true"]')
      ).not.toBeNull();
      expect(tableRows()).toEqual([
        ['r', 'v'],
        ['A', '1'],
      ]);
    });

    it('takes the first row for a region, and reads nested keys', () => {
      const { container } = renderChart({
        data: [
          { at: { district: 'E' }, n: { riders: 5 } },
          { at: { district: 'E' }, n: { riders: 50 } },
          { at: { district: null }, n: { riders: 7 } },
        ],
        dataKey: { region: 'at.district', value: 'n.riders' },
      });
      expect(regions(container)[0]).toHaveAttribute('aria-label', 'East: 5');
      expect(regions(container)).toHaveLength(4);
    });

    it('calls a value that is not a number empty', () => {
      const { container } = renderChart({
        data: [
          { district: 'N', riders: '40' },
          { district: 'E', riders: Number.NaN },
          { district: 'S', riders: null },
        ],
      });
      expect(
        regions(container).map(region => region.getAttribute('aria-label'))
      ).toEqual([
        'North: No data',
        'East: No data',
        'South: No data',
        'West: No data',
      ]);
    });

    it('lists a row whose region no shape has in the table, without drawing it', () => {
      const { container } = renderChart({
        data: [...riders, { district: 'Z', riders: 99 }],
      });
      expect(regions(container)).toHaveLength(4);
      expect(tableRows()).toContainEqual(['Z', '99']);
    });

    it('draws nothing of a shape the projection leaves off, and lists its row', () => {
      const { container, rerender } = render(
        <ChoroplethChart
          label="Two states and an island"
          shapes={{
            features: [
              square(-83, 39, { id: 'OH' }),
              square(-94, 41, { id: 'IA' }),
              // Off albersUsa, which draws the fifty states.
              square(-67, 18, { id: 'PR' }),
            ],
          }}
          data={[
            { s: 'OH', v: 3 },
            { s: 'IA', v: 1 },
            { s: 'PR', v: 2 },
          ]}
          dataKey={{ region: 's', value: 'v' }}
          projection="albersUsa"
        />
      );
      expect(
        regions(container).map(region => region.getAttribute('aria-label'))
      ).toEqual(['OH: 3', 'IA: 1']);
      expect(tableRows()).toContainEqual(['PR', '2']);
      // Without a row, a region the map leaves off isn't listed.
      rerender(
        <ChoroplethChart
          label="Two states and an island"
          shapes={{
            features: [
              square(-83, 39, { id: 'OH' }),
              square(-67, 18, { id: 'PR' }),
            ],
          }}
          data={[{ s: 'OH', v: 3 }]}
          dataKey={{ region: 's', value: 'v' }}
          projection="albersUsa"
        />
      );
      expect(tableRows()).toEqual([
        ['s', 'v'],
        ['OH', '3'],
      ]);
    });

    it('draws a map with no shapes as an empty drawing', () => {
      const { container } = renderChart({
        shapes: { type: 'FeatureCollection', features: [] },
      });
      expect(regions(container)).toHaveLength(0);
      expect(screen.getByRole('group')).not.toHaveAttribute('viewBox');
      expect(tableRows()).toEqual([
        ['district', 'riders'],
        ['N', '40'],
        ['E', '10'],
        ['S', '25'],
      ]);
    });

    it('skips a shape with no outline, and lists it only with a row of data', () => {
      const { container, rerender } = renderChart({
        shapes: {
          features: [...districts.features, { id: 'X', geometry: null }],
        },
      });
      expect(regions(container)).toHaveLength(4);
      expect(tableRows().map(row => row[0])).not.toContain('X');
      rerender(
        <ChoroplethChart
          label="Riders by district"
          shapes={{
            features: [...districts.features, { id: 'X', geometry: null }],
          }}
          data={[...riders, { district: 'X', riders: 3 }]}
          dataKey={dataKey}
        />
      );
      expect(tableRows()).toContainEqual(['X', '3']);
    });

    it('skips a shape whose outline has no coordinates, as one with none', () => {
      for (const projection of ['equalEarth', 'identity'] as const) {
        const { container, unmount } = renderChart({
          shapes: {
            features: [
              ...districts.features,
              { id: 'X', geometry: { type: 'Polygon', coordinates: null } },
              { id: 'Y', geometry: { type: 'GeometryCollection' } },
            ],
          },
          projection,
        });
        expect(regions(container)).toHaveLength(4);
        expect(tableRows().map(row => row[0])).not.toContain('X');
        unmount();
      }
    });

    it('skips a shape with a part that has no coordinates, at any depth', () => {
      const square = [
        [
          [0, 0],
          [0, 1],
          [1, 1],
          [1, 0],
          [0, 0],
        ],
      ];
      const broken = [
        // A collection's member with none.
        {
          type: 'GeometryCollection',
          geometries: [
            { type: 'Polygon', coordinates: square },
            { type: 'Polygon', coordinates: null },
          ],
        },
        // A multipolygon's polygon, a ring and a point with none.
        { type: 'MultiPolygon', coordinates: [square, null] },
        { type: 'Polygon', coordinates: [null] },
        { type: 'Polygon', coordinates: [[[0, 0], null, [1, 1], [0, 0]]] },
      ];
      for (const projection of ['equalEarth', 'identity'] as const) {
        for (const geometry of broken) {
          const { container, unmount } = renderChart({
            shapes: {
              features: [...districts.features, { id: 'X', geometry }],
            },
            projection,
          });
          expect(regions(container)).toHaveLength(4);
          expect(tableRows().map(row => row[0])).not.toContain('X');
          unmount();
        }
      }
    });

    it('lays out each of the projections', () => {
      const { rerender } = renderChart();
      const box = () =>
        screen
          .getByRole('group')
          .getAttribute('viewBox')!
          .split(' ')
          .map(Number);
      for (const projection of [
        'equalEarth',
        'naturalEarth',
        'mercator',
        'equirectangular',
        'albersUsa',
        'identity',
      ] as const) {
        rerender(
          <ChoroplethChart
            label="Riders by district"
            shapes={{
              features: [
                square(-100, 40, { id: 'A' }),
                square(-90, 35, { id: 'B' }),
              ],
            }}
            data={[]}
            dataKey={dataKey}
            projection={projection}
          />
        );
        const [, , width, height] = box();
        expect(width).toBeCloseTo(1000, 0);
        expect(height).toBeGreaterThan(0);
      }
    });
  });

  describe('the colors', () => {
    it('colors a sequential scale from a tint of primary to primary', () => {
      const { container } = renderChart();
      const [north, east, south] = regions(container);
      expect(north).toHaveAttribute('fill', 'var(--bulma-primary)');
      expect(east).toHaveAttribute(
        'fill',
        'color-mix(in oklab, var(--bulma-primary) 15%, var(--bulma-scheme-main))'
      );
      // 25 is halfway from 10 to 40.
      expect(south).toHaveAttribute(
        'fill',
        'color-mix(in oklab, var(--bulma-primary) 57.5%, var(--bulma-scheme-main))'
      );
    });

    it('spans only the values the map draws', () => {
      const { container } = renderChart({
        data: [...riders, { district: 'All', riders: 75 }],
      });
      expect(regions(container)[0]).toHaveAttribute(
        'fill',
        'var(--bulma-primary)'
      );
    });

    it('runs from lowColor to highColor, over the domain it is given', () => {
      const { container } = renderChart({
        lowColor: 'warning',
        highColor: 'danger',
        domain: [0, 20],
      });
      const [north, east] = regions(container);
      expect(north).toHaveAttribute('fill', 'var(--bulma-danger)');
      expect(east).toHaveAttribute(
        'fill',
        'color-mix(in oklab, var(--bulma-danger) 50%, var(--bulma-warning))'
      );
    });

    it('colors a diverging scale from danger through the background to info', () => {
      const { container } = renderChart({
        data: [
          { district: 'N', riders: -4 },
          { district: 'E', riders: 0 },
          { district: 'S', riders: 2 },
          { district: 'W', riders: 4 },
        ],
        colorScale: 'diverging',
      });
      expect(
        regions(container).map(region => region.getAttribute('fill'))
      ).toEqual([
        'var(--bulma-danger)',
        'var(--bulma-scheme-main)',
        'color-mix(in oklab, var(--bulma-info) 50%, var(--bulma-scheme-main))',
        'var(--bulma-info)',
      ]);
    });
  });

  describe('the legend', () => {
    it('shows the scale below the map, hidden from screen readers', () => {
      const { container } = renderChart({ valueLabel: 'Riders' });
      const legend = legendOf(container)!;
      expect(legend).toHaveAttribute('aria-hidden', 'true');
      expect(legend.previousElementSibling).toHaveClass('chart-plot');
      expect(legend.firstElementChild).toHaveTextContent('Riders');
      expect(
        Array.from(legend.querySelectorAll('text')).map(
          text => text.textContent
        )
      ).toEqual(['10', '40']);
    });

    it('shows a swatch of the neutral fill while a region has no value', () => {
      const { container, rerender } = renderChart();
      const legend = legendOf(container)!;
      expect(legend).toHaveTextContent('No data');
      const swatch = legend.querySelectorAll('svg')[1].querySelector('rect')!;
      expect(swatch).toHaveAttribute(
        'fill',
        'var(--bulma-chart-grid-color, var(--bulma-border))'
      );
      rerender(
        <ChoroplethChart
          label="Riders by district"
          shapes={districts}
          data={[...riders, { district: 'W', riders: 1 }]}
          dataKey={dataKey}
        />
      );
      expect(legendOf(container)).not.toHaveTextContent('No data');
    });

    it('puts the legend on top, or leaves it off', () => {
      const { container, rerender } = renderChart({ legendPosition: 'top' });
      expect(legendOf(container)!.nextElementSibling).toHaveClass('chart-plot');
      rerender(
        <ChoroplethChart
          label="Riders by district"
          shapes={districts}
          data={riders}
          dataKey={dataKey}
          hasLegend={false}
        />
      );
      expect(legendOf(container)).toBeNull();
    });
  });

  describe('the data table', () => {
    it('lists the regions in the data order, then those the data leaves out', () => {
      renderChart();
      expect(screen.getByRole('table').parentElement).toHaveClass('is-sr-only');
      expect(tableRows()).toEqual([
        ['district', 'riders'],
        ['North', '40'],
        ['East', '10'],
        ['South', '25'],
        ['West', 'No data'],
      ]);
    });

    it('heads its columns with regionLabel and valueLabel, and translates empty', () => {
      const { container } = renderChart({
        regionLabel: 'District',
        valueLabel: 'Riders',
        labels: { empty: 'Keine Daten' },
      });
      expect(tableRows()[0]).toEqual(['District', 'Riders']);
      expect(tableRows()[4]).toEqual(['West', 'Keine Daten']);
      expect(regions(container)[3]).toHaveAttribute(
        'aria-label',
        'West: Keine Daten'
      );
      expect(legendOf(container)).toHaveTextContent('Keine Daten');
    });

    it('shows the table on screen with showTable', () => {
      renderChart({ showTable: true });
      expect(screen.getByRole('table').parentElement).toHaveClass(
        'table-container'
      );
    });

    it('writes values with valueFormatter and unit, in the names too', () => {
      const { container } = renderChart({
        valueFormatter: value => value.toFixed(1),
        unit: 'k',
      });
      expect(tableRows()[1]).toEqual(['North', '40.0k']);
      expect(regions(container)[0]).toHaveAttribute(
        'aria-label',
        'North: 40.0k'
      );
    });

    it("writes values in the LocaleProvider's locale", () => {
      const { container } = render(
        <LocaleProvider locale="de-DE">
          <ChoroplethChart
            label="Fahrgäste"
            shapes={districts}
            data={[{ district: 'N', riders: 1234.5 }]}
            dataKey={dataKey}
          />
        </LocaleProvider>
      );
      expect(tableRows()[1]).toEqual(['N', '1.234,5']);
      expect(regions(container)[0]).toHaveAttribute('aria-label', 'N: 1.234,5');
    });
  });

  describe('the keyboard', () => {
    it('makes the first region the tab stop', () => {
      const { container } = renderChart();
      expect(
        regions(container).map(region => region.getAttribute('tabindex'))
      ).toEqual(['0', '-1', '-1', '-1']);
      expect(ringOf(container)).toBeNull();
      expect(tooltip(container)).toBeNull();
    });

    it("points the tooltip at the middle of the region's largest shape", async () => {
      const { container } = renderChart({ projection: 'identity' });
      // jsdom lays nothing out, so the map is given the size of its own box:
      // a map unit to a pixel.
      const map = container.querySelector('.chart-map')!;
      Object.defineProperty(map, 'clientWidth', { value: 1000 });
      Object.defineProperty(map, 'clientHeight', { value: 750 });
      // North's first square, the bottom left of four columns and three rows,
      // has its middle at 125, 625; its island is the same size.
      await press(regions(container)[0]);
      expect(tooltip(container)!.parentElement!.style.transform).toBe(
        'translate(135px, 635px)'
      );
    });

    it("points it at the largest of a region's shapes, whichever comes first", async () => {
      const { container } = render(
        <ChoroplethChart
          label="An island and its mainland"
          shapes={{
            features: [
              square(3, 0, { id: 'A' }),
              {
                id: 'A',
                geometry: {
                  type: 'Polygon',
                  coordinates: [
                    [
                      [0, 0],
                      [0, 2],
                      [2, 2],
                      [2, 0],
                      [0, 0],
                    ],
                  ],
                },
              },
            ],
          }}
          data={[{ r: 'A', v: 1 }]}
          dataKey={{ region: 'r', value: 'v' }}
          projection="identity"
        />
      );
      // Four units across and two down: 250 map units to each, and a map
      // unit to a pixel. The mainland's middle is at 250, 250.
      const map = container.querySelector('.chart-map')!;
      Object.defineProperty(map, 'clientWidth', { value: 1000 });
      Object.defineProperty(map, 'clientHeight', { value: 500 });
      await press(regions(container)[0]);
      expect(tooltip(container)!.parentElement!.style.transform).toBe(
        'translate(260px, 260px)'
      );
    });

    it('rings the region Tab reaches and shows its tooltip', async () => {
      const { container } = renderChart({ valueLabel: 'Riders' });
      await press(regions(container)[0]);
      expect(ringOf(container)).toHaveAttribute(
        'd',
        regions(container)[0].getAttribute('d')
      );
      const tip = tooltip(container)!;
      expect(tip).toHaveTextContent('North');
      expect(tip).toHaveTextContent('Riders');
      expect(tip).toHaveTextContent('40');
      expect(tip.parentElement!.style.transform).toMatch(/^translate\(/);
    });

    it('moves to the next region and back with the arrow keys, stopping at the ends', async () => {
      const { container } = renderChart();
      const drawn = regions(container);
      await press(drawn[0], 'ArrowRight');
      expect(document.activeElement).toBe(drawn[1]);
      await press(drawn[1], 'ArrowDown');
      expect(document.activeElement).toBe(drawn[2]);
      await press(drawn[2], 'ArrowLeft', 'ArrowUp', 'ArrowUp');
      expect(document.activeElement).toBe(drawn[0]);
      expect(tooltip(container)).toHaveTextContent('North');
      await press(drawn[0], 'End', 'ArrowRight');
      expect(document.activeElement).toBe(drawn[3]);
      expect(tooltip(container)).toHaveTextContent('West');
      await press(drawn[3], 'Home');
      expect(document.activeElement).toBe(drawn[0]);
    });

    it('keeps the tab stop on the region the keyboard was last on', async () => {
      const { container } = renderChart();
      const drawn = regions(container);
      await press(drawn[0], 'ArrowRight', 'ArrowRight');
      expect(drawn.map(region => region.getAttribute('tabindex'))).toEqual([
        '-1',
        '-1',
        '0',
        '-1',
      ]);
    });

    it('leaves keys it does not use, and keys with a modifier, alone', async () => {
      const { container } = renderChart();
      const drawn = regions(container);
      await press(
        drawn[0],
        'a',
        { key: 'ArrowRight', ctrlKey: true },
        { key: 'ArrowRight', altKey: true },
        { key: 'ArrowRight', metaKey: true }
      );
      expect(document.activeElement).toBe(drawn[0]);
    });

    it('keeps the tooltip Escape hid hidden when the pointer leaves for the sea', async () => {
      const { container } = renderChart();
      const drawn = regions(container);
      await press(drawn[1]);
      fireEvent.mouseMove(drawn[0]);
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('North');
      fireEvent.keyDown(drawn[1], { key: 'Escape' });
      await act(async () => {});
      expect(tooltip(container)).toBeNull();
      fireEvent.mouseLeave(drawn[0]);
      await act(async () => {});
      expect(tooltip(container)).toBeNull();
      // Nor does coming back to the region it was on.
      fireEvent.mouseMove(drawn[0]);
      await act(async () => {});
      expect(tooltip(container)).toBeNull();
      // Another region shows it again.
      fireEvent.mouseMove(drawn[2]);
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('South');
    });

    it('hides the tooltip with Escape, and keeps the ring', async () => {
      const { container } = renderChart();
      const drawn = regions(container);
      await press(drawn[0], 'Escape');
      expect(tooltip(container)).toBeNull();
      expect(ringOf(container)).not.toBeNull();
      await press(drawn[0], 'ArrowRight');
      expect(tooltip(container)).toHaveTextContent('East');
    });

    it('takes Escape only while it hides a tooltip, so a Modal around it still gets one', async () => {
      const { container } = renderChart();
      const north = regions(container)[0];
      await press(north);
      // fireEvent returns false for an event the chart took.
      expect(fireEvent.keyDown(north, { key: 'Escape' })).toBe(false);
      await act(async () => {});
      expect(fireEvent.keyDown(north, { key: 'Escape' })).toBe(true);
    });

    it('treats a key as the keyboard after a press released off the map', async () => {
      const { container } = renderChart();
      const drawn = regions(container);
      fireEvent.mouseDown(drawn[0]);
      act(() => drawn[0].focus());
      // Pressed again on the focused region, and released off the map.
      fireEvent.mouseDown(drawn[0]);
      await act(async () => {});
      fireEvent.keyDown(drawn[0], { key: 'ArrowRight' });
      await act(async () => {});
      expect(document.activeElement).toBe(drawn[1]);
      expect(ringOf(container)).toHaveAttribute(
        'd',
        drawn[1].getAttribute('d')
      );
      expect(tooltip(container)).toHaveTextContent('East');
    });

    it('drops the ring when focus leaves the map', async () => {
      const { container } = render(
        <>
          <ChoroplethChart
            label="Riders by district"
            shapes={districts}
            data={riders}
            dataKey={dataKey}
          />
          <button type="button">After</button>
        </>
      );
      await press(regions(container)[0]);
      expect(ringOf(container)).not.toBeNull();
      act(() => screen.getByRole('button').focus());
      await act(async () => {});
      expect(ringOf(container)).toBeNull();
      expect(tooltip(container)).toBeNull();
    });

    it('leaves the ring off a region a click focuses', async () => {
      const { container } = renderChart();
      const region = regions(container)[1];
      fireEvent.mouseDown(region);
      act(() => region.focus());
      fireEvent.mouseUp(region);
      await act(async () => {});
      expect(ringOf(container)).toBeNull();
      // A key moves it, and the ring shows.
      fireEvent.keyDown(region, { key: 'ArrowRight' });
      await act(async () => {});
      expect(ringOf(container)).not.toBeNull();
      expect(document.activeElement).toBe(regions(container)[2]);
    });

    it('does nothing with keys on a map with no regions', async () => {
      const { container } = renderChart({
        shapes: { features: [] },
      });
      fireEvent.keyDown(screen.getByRole('group'), { key: 'ArrowRight' });
      await act(async () => {});
      expect(ringOf(container)).toBeNull();
    });
  });

  describe('the pointer', () => {
    it('shows the tooltip and the ring for the region under it', async () => {
      const { container } = renderChart();
      // jsdom lays nothing out: the map is given a size, and every box sits
      // at the top left, so a client point is a point in the map.
      const map = container.querySelector('.chart-map')!;
      Object.defineProperty(map, 'clientWidth', { value: 400 });
      Object.defineProperty(map, 'clientHeight', { value: 300 });
      const east = regions(container)[1];
      fireEvent.mouseMove(east, { clientX: 40, clientY: 20 });
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('East');
      expect(ringOf(container)).toHaveAttribute('d', east.getAttribute('d'));
      // Below and after the pointer, as Recharts places one.
      expect(tooltip(container)!.parentElement!.style.transform).toBe(
        'translate(50px, 30px)'
      );
      // Before it, where there's no room after.
      fireEvent.mouseMove(east, { clientX: 395, clientY: 20 });
      await act(async () => {});
      expect(tooltip(container)!.parentElement!.style.transform).toBe(
        'translate(385px, 30px)'
      );
      fireEvent.mouseLeave(east);
      await act(async () => {});
      expect(tooltip(container)).toBeNull();
      expect(ringOf(container)).toBeNull();
    });

    it('takes over from the keyboard, which goes on from the region under it', async () => {
      const { container } = renderChart();
      const drawn = regions(container);
      await press(drawn[0]);
      fireEvent.mouseMove(drawn[2], { clientX: 5, clientY: 5 });
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('South');
      fireEvent.keyDown(drawn[0], { key: 'ArrowRight' });
      await act(async () => {});
      expect(document.activeElement).toBe(drawn[3]);
      expect(tooltip(container)).toHaveTextContent('West');
    });

    it("rings the region under it beside the keyboard's, which keeps its ring", async () => {
      const { container } = renderChart();
      const drawn = regions(container);
      await press(drawn[0]);
      fireEvent.mouseMove(drawn[2]);
      await act(async () => {});
      // The focused region's ring stays, drawn last, over the pointer's.
      expect(ringsOf(container)).toEqual([
        drawn[2].getAttribute('d'),
        drawn[0].getAttribute('d'),
      ]);
      expect(tooltip(container)).toHaveTextContent('South');
      // The pointer on the focused region rings it once.
      fireEvent.mouseMove(drawn[0]);
      await act(async () => {});
      expect(ringsOf(container)).toEqual([drawn[0].getAttribute('d')]);
      // The tooltip goes back to the keyboard's region when it leaves.
      fireEvent.mouseMove(drawn[2]);
      fireEvent.mouseLeave(drawn[2]);
      await act(async () => {});
      expect(ringsOf(container)).toEqual([drawn[0].getAttribute('d')]);
      expect(tooltip(container)).toHaveTextContent('North');
    });

    it('keeps the region under it when the data changes order', async () => {
      const { container, rerender } = renderChart();
      fireEvent.mouseMove(regions(container)[0]);
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('North');
      rerender(
        <ChoroplethChart
          label="Riders by district"
          shapes={districts}
          data={[...riders].reverse()}
          dataKey={dataKey}
          shapeKey={{ name: 'properties.name' }}
        />
      );
      expect(tooltip(container)).toHaveTextContent('North');
    });

    it('hides its tooltip with Escape wherever focus is, unless something took the key', async () => {
      const { container } = render(
        <>
          <button type="button">Plain</button>
          <button type="button" onKeyDown={event => event.preventDefault()}>
            Taker
          </button>
          <ChoroplethChart
            label="Riders by district"
            shapes={districts}
            data={riders}
            dataKey={dataKey}
          />
        </>
      );
      const [plain, taker] = screen.getAllByRole('button');
      fireEvent.mouseMove(regions(container)[0]);
      await act(async () => {});
      // An Escape a button on the page took leaves the tooltip be.
      act(() => taker.focus());
      fireEvent.keyDown(taker, { key: 'Escape' });
      await act(async () => {});
      expect(tooltip(container)).not.toBeNull();
      // One nothing took hides it, and is taken, so a Modal waits for the
      // next one.
      act(() => plain.focus());
      expect(fireEvent.keyDown(plain, { key: 'Escape' })).toBe(false);
      await act(async () => {});
      expect(tooltip(container)).toBeNull();
      expect(fireEvent.keyDown(plain, { key: 'Escape' })).toBe(true);
    });

    it('hides the tooltip when it leaves the map', async () => {
      const { container } = renderChart();
      fireEvent.mouseMove(regions(container)[0]);
      await act(async () => {});
      expect(tooltip(container)).not.toBeNull();
      fireEvent.mouseLeave(screen.getByRole('group'));
      await act(async () => {});
      expect(tooltip(container)).toBeNull();
    });

    it('shows no tooltip with hasTooltip false, and still rings the region', async () => {
      const { container } = renderChart({ hasTooltip: false });
      fireEvent.mouseMove(regions(container)[0]);
      await act(async () => {});
      expect(tooltip(container)).toBeNull();
      expect(ringOf(container)).not.toBeNull();
    });

    it('swatches a value in its fill, and leaves an empty one bare', async () => {
      const { container } = renderChart();
      fireEvent.mouseMove(regions(container)[0]);
      await act(async () => {});
      expect(tooltip(container)!.querySelector('svg')).not.toBeNull();
      fireEvent.mouseMove(regions(container)[3]);
      await act(async () => {});
      expect(tooltip(container)).toHaveTextContent('No data');
      expect(tooltip(container)!.querySelector('svg')).toBeNull();
    });
  });
});
