import { createRef } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ReferenceArea, YAxis } from 'recharts';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import {
  CandlestickChart,
  type CandlestickChartProps,
  type CandlestickChartVolumeHeight,
} from '../CandlestickChart';

// Mon goes up, Tue down, and Wed closes where it opened.
const data = [
  { day: 'Mon', open: 100, high: 110, low: 95, close: 105, volume: 1000 },
  { day: 'Tue', open: 105, high: 108, low: 98, close: 99, volume: 3000 },
  { day: 'Wed', open: 99, high: 104, low: 97, close: 99, volume: 2000 },
];

const prices = {
  x: 'day',
  open: 'open',
  high: 'high',
  low: 'low',
  close: 'close',
};
const withVolume = { ...prices, volume: 'volume' };

/** A fixed size, so Recharts draws at once in jsdom with no ResizeObserver. */
const renderChart = (props: Partial<CandlestickChartProps> = {}) =>
  render(
    <CandlestickChart
      label="Daily prices"
      data={data}
      dataKey={prices}
      width={600}
      height={300}
      {...props}
    />
  );

/** The layer of each Recharts `Bar`: the volume's first, when it's drawn. */
const barLayers = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<SVGGElement>('.recharts-bar'));

/** What the price bar draws for each period, a group or a line each. */
const marks = (container: HTMLElement) => {
  const layers = barLayers(container);
  return Array.from(
    layers[layers.length - 1].querySelectorAll<SVGElement>(
      '.recharts-bar-rectangle > g > *'
    )
  );
};

/** The volume bars, one path each. */
const volumeBars = (container: HTMLElement) =>
  barLayers(container).length > 1
    ? Array.from(
        barLayers(container)[0].querySelectorAll<SVGPathElement>(
          '.recharts-bar-rectangle path'
        )
      )
    : [];

const number = (element: Element, attribute: string) =>
  Number(element.getAttribute(attribute));

/** Where the price axis writes a tick, in pixels down the chart. */
const tickY = (container: HTMLElement, text: string) => {
  const tick = Array.from(
    container.querySelectorAll(
      '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
    )
  ).find(element => element.textContent === text);
  if (!tick) throw new Error(`No tick ${text}`);
  return number(tick, 'y');
};

const priceTicks = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll(
      '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
    )
  ).map(tick => tick.textContent);

/** Moves the keyboard into the chart and onto the period at `steps`. */
const focusPeriod = async (container: HTMLElement, steps: number) => {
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

describe('CandlestickChart', () => {
  describe('the figure', () => {
    it('is a figure named by its label, with the chart named the same', () => {
      renderChart({ description: 'Prices fell on Tuesday.' });
      expect(
        screen.getByRole('figure', { name: 'Daily prices' })
      ).toHaveAccessibleDescription('Prices fell on Tuesday.');
      expect(
        screen.getByRole('application', { name: 'Daily prices' })
      ).toHaveAccessibleDescription('Prices fell on Tuesday.');
    });

    it('hides the caption on screen unless showLabel', () => {
      const { container, rerender } = renderChart();
      expect(container.querySelector('figcaption')).toHaveClass('is-sr-only');
      rerender(
        <CandlestickChart
          label="Daily prices"
          data={data}
          dataKey={prices}
          width={600}
          height={300}
          showLabel
        />
      );
      expect(container.querySelector('figcaption')).not.toHaveClass(
        'is-sr-only'
      );
    });

    it('takes helper props, other attributes and a ref on the figure', () => {
      const ref = createRef<HTMLElement>();
      renderChart({ ref, mb: '4', id: 'prices', className: 'mine' } as never);
      const figure = screen.getByRole('figure');
      expect(ref.current).toBe(figure);
      expect(figure).toHaveClass('chart', 'mb-4', 'mine');
      expect(figure).toHaveAttribute('id', 'prices');
    });
  });

  describe('the data table', () => {
    it('lists each period’s open, high, low and close, hidden on screen', () => {
      renderChart();
      const table = screen.getByRole('table', { name: 'Daily prices' });
      expect(table.parentElement).toHaveClass('is-sr-only');
      const rows = within(table).getAllByRole('row');
      expect(
        within(rows[0])
          .getAllByRole('columnheader')
          .map(cell => cell.textContent)
      ).toEqual(['day', 'Open', 'High', 'Low', 'Close']);
      expect(rows[2]).toHaveTextContent('Tue1051089899');
      expect(within(rows[2]).getByRole('rowheader')).toHaveTextContent('Tue');
    });

    it('adds the volume with dataKey.volume', () => {
      renderChart({ dataKey: withVolume });
      expect(screen.getAllByRole('columnheader')[5]).toHaveTextContent(
        'Volume'
      );
      expect(screen.getAllByRole('row')[2]).toHaveTextContent(
        'Tue10510898993,000'
      );
    });

    it('is shown with showTable, headed by the x axis title', () => {
      renderChart({ showTable: true, xAxisLabel: 'Day' });
      const table = screen.getByRole('table', { name: 'Daily prices' });
      expect(table.parentElement).toHaveClass('table-container');
      expect(table.closest('.is-sr-only')).toBeNull();
      expect(within(table).getAllByRole('columnheader')[0]).toHaveTextContent(
        'Day'
      );
    });

    it('writes prices and volumes each their own way', () => {
      renderChart({
        dataKey: withVolume,
        valueFormatter: value => `$${value}`,
        unit: '.00',
        volumeValueFormatter: value => `${value / 1000}k`,
        volumeUnit: ' shares',
      });
      expect(screen.getAllByRole('row')[1]).toHaveTextContent(
        'Mon$100.00$110.00$95.00$105.001k shares'
      );
    });

    it('writes values as the LocaleProvider locale writes numbers', () => {
      render(
        <LocaleProvider locale="de-DE">
          <CandlestickChart
            label="Kurse"
            data={[
              {
                day: 'Mo',
                open: 1234.5,
                high: 1250,
                low: 1200,
                close: 1240.25,
                volume: 12000,
              },
            ]}
            dataKey={withVolume}
            width={600}
            height={300}
          />
        </LocaleProvider>
      );
      expect(screen.getAllByRole('row')[1]).toHaveTextContent(
        'Mo1.234,51.2501.2001.240,2512.000'
      );
    });

    it('translates its own headings with labels', () => {
      renderChart({
        dataKey: withVolume,
        labels: {
          open: 'Ouverture',
          high: 'Haut',
          low: 'Bas',
          close: 'Clôture',
          volume: 'Volume échangé',
        },
      });
      expect(
        screen.getAllByRole('columnheader').map(cell => cell.textContent)
      ).toEqual([
        'day',
        'Ouverture',
        'Haut',
        'Bas',
        'Clôture',
        'Volume échangé',
      ]);
    });

    it('writes a gap in the data as an empty cell, and text as text', () => {
      renderChart({
        data: [{ day: 'Mon', open: null, high: 'n/a', low: 95, close: 99 }, {}],
      });
      const cells = screen.getAllByRole('cell');
      expect(cells[0]).toHaveTextContent('');
      expect(cells[1]).toHaveTextContent('n/a');
      expect(screen.getAllByRole('rowheader')[1]).toHaveTextContent('');
    });
  });

  describe('candles', () => {
    it('draws a rising period hollow and a falling one filled, in success and danger', () => {
      const { container } = renderChart();
      const [mon, tue] = marks(container);
      expect(mon).toHaveAttribute('stroke', 'var(--bulma-success)');
      expect(mon.querySelector('rect')).toHaveAttribute('fill', 'none');
      expect(tue).toHaveAttribute('stroke', 'var(--bulma-danger)');
      expect(tue.querySelector('rect')).toHaveAttribute(
        'fill',
        'var(--bulma-danger)'
      );
    });

    it('draws the box from the open to the close and the line from the low to the high', () => {
      const { container } = renderChart();
      const [mon, tue] = marks(container);
      const at = (price: number) => tickY(container, String(price));
      // Mon opened at 100 and closed at 105, from a low of 95 to a high of 110.
      const box = mon.querySelector('rect')!;
      expect(number(box, 'y')).toBeCloseTo(at(105));
      expect(number(box, 'y') + number(box, 'height')).toBeCloseTo(at(100));
      const [above, below] = Array.from(mon.querySelectorAll('line'));
      // A hollow box's line stops at its edges, so it doesn't show through.
      expect(number(above, 'y1')).toBeCloseTo(at(110));
      expect(number(above, 'y2')).toBeCloseTo(at(105));
      expect(number(below, 'y1')).toBeCloseTo(at(100));
      expect(number(below, 'y2')).toBeCloseTo(at(95));
      // Tue opened at 105 and closed lower, at 99.
      const fallen = tue.querySelector('rect')!;
      expect(number(fallen, 'y')).toBeCloseTo(at(105));
      expect(number(box, 'x')).toBeLessThan(number(fallen, 'x'));
      // The line runs through the middle of the box.
      expect(number(above, 'x1')).toBeCloseTo(
        number(box, 'x') + number(box, 'width') / 2
      );
    });

    it('draws a period that closes where it opened as a line a pixel high, counted as up', () => {
      const { container } = renderChart();
      const wed = marks(container)[2];
      expect(wed).toHaveAttribute('stroke', 'var(--bulma-success)');
      expect(wed.querySelector('rect')).toHaveAttribute('height', '1');
    });

    it('takes its colors from upColor and downColor', () => {
      const { container } = renderChart({
        upColor: 'info-dark',
        downColor: '#c0392b',
      });
      const [mon, tue] = marks(container);
      expect(mon).toHaveAttribute('stroke', 'var(--bulma-info-dark)');
      expect(tue).toHaveAttribute('stroke', '#c0392b');
      expect(tue.querySelector('rect')).toHaveAttribute('fill', '#c0392b');
    });

    it('draws a period missing its open or close as its line and a line across at the price it has', () => {
      const { container } = renderChart({
        data: [
          { day: 'Mon', high: 110, low: 95, close: 105 },
          { day: 'Tue' },
          { day: 'Wed', open: 99, high: 104, low: 97, close: 101 },
          { day: 'Thu', open: 100 },
          { day: 'Fri', high: 108, low: 96 },
        ],
      });
      const drawn = marks(container);
      // Tue has no prices, so nothing is drawn for it.
      expect(drawn).toHaveLength(4);
      const [mon, , thu, fri] = drawn;
      expect(mon).toHaveAttribute('stroke', 'var(--bulma-success)');
      expect(mon.querySelector('rect')).toBeNull();
      const [range, across] = Array.from(mon.querySelectorAll('line'));
      expect(number(range, 'y1')).toBeCloseTo(tickY(container, '110'));
      expect(number(across, 'y1')).toBeCloseTo(tickY(container, '105'));
      expect(number(across, 'x2') - number(across, 'x1')).toBeGreaterThan(0);
      // A period with only an open still shows, as a line across at it.
      const [, thuAcross] = Array.from(thu.querySelectorAll('line'));
      expect(number(thuAcross, 'y1')).toBeCloseTo(tickY(container, '100'));
      // One with a high and a low only is its line.
      expect(fri.querySelectorAll('line')).toHaveLength(1);
    });

    it('draws a flat period, all four prices the same, as a line', () => {
      const { container } = renderChart({
        data: [{ day: 'Mon', open: 100, high: 100, low: 100, close: 100 }],
      });
      const [flat] = marks(container);
      const lines = flat.querySelectorAll('line');
      expect(lines[0].getAttribute('y1')).toBe(lines[1].getAttribute('y2'));
      expect(flat.querySelector('rect')).toHaveAttribute('height', '1');
    });

    it('places each price on the axis’ scale, even when Recharts moves the bar', () => {
      const { container } = renderChart({
        data: [
          { day: 'Mon', open: 100, high: 110, low: 95, close: 105 },
          { day: 'Tue', open: 104, high: 104, low: 104, close: 104 },
        ],
        // Recharts grows a bar shorter than this, and moves its top.
        barProps: { minPointSize: 6 },
      });
      const flat = marks(container)[1];
      const [above] = Array.from(flat.querySelectorAll('line'));
      const at = (price: number) => tickY(container, String(price));
      // 104 sits four fifths of the way from the 100 tick to the 105 one.
      expect(number(above, 'y1')).toBeCloseTo(
        at(100) + (at(105) - at(100)) * 0.8
      );
    });

    it('keeps each box its height on a reversed axis', () => {
      const { container } = renderChart({ yAxisProps: { reversed: true } });
      const [mon, tue] = marks(container);
      const at = (price: number) => tickY(container, String(price));
      // Higher prices now sit lower down, and the boxes keep their size.
      expect(at(110)).toBeGreaterThan(at(95));
      const box = mon.querySelector('rect')!;
      expect(number(box, 'y')).toBeCloseTo(at(100));
      expect(number(box, 'height')).toBeCloseTo(at(105) - at(100));
      // Tue fell from 105 to 99, six fifths of the 100 to 105 gap.
      expect(number(tue.querySelector('rect')!, 'height')).toBeCloseTo(
        ((at(105) - at(100)) * 6) / 5
      );
    });

    it('reads prices and volumes written as strings of digits', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        data: data.map(row => ({
          ...row,
          open: String(row.open),
          high: String(row.high),
          low: ` ${row.low} `,
          close: String(row.close),
          volume: String(row.volume),
        })),
      });
      expect(marks(container)).toHaveLength(3);
      expect(marks(container)[1]).toHaveAttribute(
        'stroke',
        'var(--bulma-danger)'
      );
      expect(number(volumeBars(container)[1], 'height')).toBeCloseTo(65);
      expect(priceTicks(container)).toEqual(['95', '100', '105', '110']);
      // The table writes each as the number it is.
      expect(screen.getAllByRole('row')[2]).toHaveTextContent(
        'Tue10510898993,000'
      );
    });

    it('draws against the axis barProps names', () => {
      const { container } = renderChart({
        barProps: { yAxisId: 'right' },
        children: (
          <YAxis yAxisId="right" orientation="right" domain={[0, 200]} />
        ),
      });
      const box = marks(container)[0].querySelector('rect')!;
      const rightTick = (text: string) =>
        number(
          Array.from(
            container.querySelectorAll(
              '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'
            )
          ).find(
            tick =>
              tick.textContent === text &&
              tick.getAttribute('text-anchor') === 'start'
          )!,
          'y'
        );
      // Mon closed at 105 and opened at 100, on the right axis' scale.
      const at = (price: number) =>
        rightTick('0') + ((rightTick('200') - rightTick('0')) * price) / 200;
      expect(number(box, 'y')).toBeCloseTo(at(105));
      expect(number(box, 'y') + number(box, 'height')).toBeCloseTo(at(100));
    });

    it('passes barProps through to the bar that draws them', () => {
      const { container } = renderChart({
        barProps: { strokeWidth: 3, className: 'my-candles' },
      });
      expect(container.querySelector('.my-candles')).not.toBeNull();
      expect(marks(container)[0]).toHaveAttribute('stroke-width', '3');
    });
  });

  describe('OHLC bars', () => {
    it('draws a line from the low to the high, the open to its left and the close to its right', () => {
      const { container } = renderChart({ type: 'ohlc' });
      const [mon, tue] = marks(container);
      const at = (price: number) => tickY(container, String(price));
      expect(mon).toHaveAttribute('stroke', 'var(--bulma-success)');
      expect(tue).toHaveAttribute('stroke', 'var(--bulma-danger)');
      const [range, open, close] = Array.from(mon.querySelectorAll('line'));
      expect(number(range, 'y1')).toBeCloseTo(at(110));
      expect(number(range, 'y2')).toBeCloseTo(at(95));
      const center = number(range, 'x1');
      expect(number(open, 'y1')).toBeCloseTo(at(100));
      expect(number(open, 'x1')).toBeLessThan(center);
      expect(number(open, 'x2')).toBeCloseTo(center);
      expect(number(close, 'y1')).toBeCloseTo(at(105));
      expect(number(close, 'x1')).toBeCloseTo(center);
      expect(number(close, 'x2')).toBeGreaterThan(center);
      expect(mon.querySelector('rect')).toBeNull();
    });

    it('leaves out the tick of a missing open or close', () => {
      const { container } = renderChart({
        type: 'ohlc',
        data: [
          { day: 'Mon', high: 110, low: 95, close: 105 },
          { day: 'Tue', open: 105, high: 108, low: 98 },
        ],
      });
      const [mon, tue] = marks(container);
      expect(mon.querySelectorAll('line')).toHaveLength(2);
      expect(tue.querySelectorAll('line')).toHaveLength(2);
      const tueLines = Array.from(tue.querySelectorAll('line'));
      // Tue keeps the tick to the left, its open.
      expect(number(tueLines[1], 'x1')).toBeLessThan(number(tueLines[1], 'x2'));
      expect(number(tueLines[1], 'x2')).toBeCloseTo(number(tueLines[0], 'x1'));
    });
  });

  describe('the volume pane', () => {
    it('is drawn only with dataKey.volume', () => {
      const { container } = renderChart();
      expect(barLayers(container)).toHaveLength(1);
      expect(volumeBars(container)).toHaveLength(0);
    });

    it('draws each period’s volume as a bar under its candle, in its color', () => {
      const { container } = renderChart({ dataKey: withVolume });
      const volumes = volumeBars(container);
      expect(volumes).toHaveLength(3);
      expect(volumes[0]).toHaveAttribute('fill', 'var(--bulma-success)');
      expect(volumes[1]).toHaveAttribute('fill', 'var(--bulma-danger)');
      expect(volumes[0]).toHaveAttribute('fill-opacity', '0.5');
      // As wide as the candle, not beside it.
      const box = marks(container)[0].querySelector('rect')!;
      expect(number(volumes[0], 'x')).toBeCloseTo(number(box, 'x'));
      expect(number(volumes[0], 'width')).toBeCloseTo(number(box, 'width'));
    });

    it('gives the volume the bottom quarter of the plot, and the prices the room above', () => {
      const { container } = renderChart({ dataKey: withVolume });
      const volumes = volumeBars(container);
      // The plot runs from 5 to 265, 260 pixels, at this size.
      const bottom = number(volumes[1], 'y') + number(volumes[1], 'height');
      expect(bottom).toBeCloseTo(265);
      // The largest volume fills the pane: a quarter of the plot.
      expect(number(volumes[1], 'height')).toBeCloseTo(65);
      expect(number(volumes[0], 'height')).toBeCloseTo(65 / 3);
      // The prices' ticks stop above the pane and a gap, so none is written
      // beside the volume.
      expect(priceTicks(container)).toEqual(['95', '100', '105', '110']);
      expect(tickY(container, '95')).toBeCloseTo(265 - 260 * 0.3);
      expect(tickY(container, '110')).toBeCloseTo(5);
      const lowest = Math.max(
        ...marks(container).map(mark =>
          Math.max(
            ...Array.from(mark.querySelectorAll('line')).map(line =>
              number(line, 'y2')
            )
          )
        )
      );
      expect(lowest).toBeLessThan(265 - 65);
    });

    it('takes the height volumeHeight gives it, within bounds', () => {
      const heights = (['50%', '1%', '95%', 'lots%'] as const).map(
        volumeHeight => {
          const { container, unmount } = renderChart({
            dataKey: withVolume,
            volumeHeight: volumeHeight as CandlestickChartVolumeHeight,
          });
          const height = number(volumeBars(container)[1], 'height');
          unmount();
          return height;
        }
      );
      expect(heights[0]).toBeCloseTo(130);
      // From 5% to 80% of the plot, and a quarter when it isn't a number.
      expect(heights[1]).toBeCloseTo(13);
      expect(heights[2]).toBeCloseTo(208);
      expect(heights[3]).toBeCloseTo(65);
    });

    it('lets yAxisProps replace the price axis it lays out', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        yAxisProps: { domain: [90, 120], ticks: [90, 120] },
      });
      expect(priceTicks(container)).toEqual(['90', '120']);
      expect(tickY(container, '90')).toBeCloseTo(265);
    });

    it('leaves the ticks to Recharts too when yAxisProps gives only a domain', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        yAxisProps: { domain: [0, 120] },
      });
      expect(priceTicks(container)).toContain('0');
      expect(priceTicks(container)).toContain('120');
    });

    it('turns the pane over with a reversed price axis', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        yAxisProps: { reversed: true },
      });
      const largest = volumeBars(container)[1];
      const y = number(largest, 'y');
      const height = number(largest, 'height');
      // The pane hangs from the top, and the prices sit clear of it.
      expect(Math.min(y, y + height)).toBeCloseTo(5);
      expect(Math.abs(height)).toBeCloseTo(65);
      expect(tickY(container, '95')).toBeCloseTo(5 + 260 * 0.3);
      expect(tickY(container, '110')).toBeCloseTo(265);
    });

    it('draws no bar for a volume that isn’t a number', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        data: data.map(row => ({
          ...row,
          volume: row.day === 'Tue' ? 'n/a' : row.volume,
        })),
      });
      expect(volumeBars(container)).toHaveLength(2);
      expect(screen.getAllByRole('row')[2]).toHaveTextContent('n/a');
    });

    it('draws no bars for volumes that are all missing or zero', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        data: data.map(row => ({
          ...row,
          volume: row.day === 'Mon' ? 0 : null,
        })),
      });
      expect(volumeBars(container)).toHaveLength(0);
      expect(marks(container)).toHaveLength(3);
    });

    it('draws the volume of a period with no prices', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        data: [{ day: 'Mon', volume: 10 }],
      });
      // Recharts draws no layer for a bar with nothing to draw, so the one
      // layer is the volume's.
      expect(barLayers(container)).toHaveLength(1);
      expect(
        container.querySelectorAll('.recharts-bar-rectangle path')
      ).toHaveLength(1);
    });

    it('passes volumeBarProps through to the bar that draws them', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        volumeBarProps: { fillOpacity: 0.8, className: 'my-volume' },
      });
      expect(container.querySelector('.my-volume')).not.toBeNull();
      expect(volumeBars(container)[0]).toHaveAttribute('fill-opacity', '0.8');
    });

    it('keeps its bars as wide as the candles that barProps sizes', () => {
      for (const sizing of [{ maxBarSize: 12 }, { barSize: 8 }]) {
        const { container, unmount } = renderChart({
          dataKey: withVolume,
          barProps: sizing,
        });
        const box = marks(container)[0].querySelector('rect')!;
        const volume = volumeBars(container)[0];
        expect(number(box, 'width')).toBeLessThanOrEqual(12);
        expect(number(volume, 'width')).toBeCloseTo(number(box, 'width'));
        expect(number(volume, 'x')).toBeCloseTo(number(box, 'x'));
        unmount();
      }
    });

    it('lets volumeBarProps size its bars apart from the candles', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        barProps: { maxBarSize: 12 },
        volumeBarProps: { maxBarSize: 40 },
      });
      expect(number(volumeBars(container)[0], 'width')).toBeCloseTo(40);
    });

    it('takes about as many price ticks as yAxisProps.tickCount asks for', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        yAxisProps: { tickCount: 8 },
      });
      expect(priceTicks(container)).toEqual([
        '95',
        '97.5',
        '100',
        '102.5',
        '105',
        '107.5',
        '110',
      ]);
      expect(tickY(container, '95')).toBeCloseTo(265 - 260 * 0.3);
    });

    it('leaves a log price axis to Recharts', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        yAxisProps: { scale: 'log' },
      });
      expect(marks(container)).toHaveLength(3);
      expect(priceTicks(container)).not.toHaveLength(0);
      // No room is made for the pane, so the lowest price reaches the bottom.
      const lowest = Math.max(
        ...marks(container).map(mark =>
          Math.max(
            ...Array.from(mark.querySelectorAll('line')).map(line =>
              number(line, 'y2')
            )
          )
        )
      );
      expect(lowest).toBeGreaterThan(265 - 65);
    });

    it('leaves out a reference line past the prices, so none crosses the pane', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        referenceLines: [
          { y: 90, label: 'Stop' },
          { y: 107, label: 'Target' },
          { x: 'Tue', label: 'Earnings' },
        ],
      });
      expect(
        container.querySelectorAll('.recharts-reference-line-line')
      ).toHaveLength(2);
      expect(container).not.toHaveTextContent('Stop');
      expect(container).toHaveTextContent('Target');
      expect(container).toHaveTextContent('Earnings');
    });

    it('reaches the price axis to a reference line that asks for it, above the pane', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        referenceLines: [
          { y: 90, label: 'Stop', ifOverflow: 'extendDomain' },
          // Drawn where it falls, this one would cross the pane.
          { y: 80, label: 'Floor', ifOverflow: 'visible' },
        ],
      });
      const lines = container.querySelectorAll('.recharts-reference-line-line');
      expect(lines).toHaveLength(1);
      expect(container).toHaveTextContent('Stop');
      expect(container).not.toHaveTextContent('Floor');
      // The lowest tick reaches the line, and the line sits on or above it.
      const ticks = priceTicks(container).map(Number);
      const lowest = Math.min(...ticks);
      expect(lowest).toBeLessThanOrEqual(90);
      expect(number(lines[0], 'y1')).toBeLessThanOrEqual(
        tickY(container, String(lowest))
      );
    });

    it('lays the axis out above the pane from the prices alone for a line at no price', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        referenceLines: [
          { y: Number.NaN, label: 'Unknown', ifOverflow: 'extendDomain' },
          { y: 107, label: 'Target' },
        ],
      });
      expect(marks(container)).toHaveLength(3);
      expect(priceTicks(container).map(Number).every(Number.isFinite)).toBe(
        true
      );
      expect(
        container.querySelectorAll('.recharts-reference-line-line')
      ).toHaveLength(1);
      expect(container).toHaveTextContent('Target');
    });

    it('draws a line the price ticks round to a hair inside, above the pane', () => {
      const { container } = renderChart({
        data: [
          {
            day: 'Mon',
            open: 0.35,
            high: 0.5,
            low: 0.32,
            close: 0.45,
            volume: 10,
          },
          {
            day: 'Tue',
            open: 0.45,
            high: 0.48,
            low: 0.4,
            close: 0.42,
            volume: 20,
          },
        ],
        dataKey: withVolume,
        // 0.29999999999999993, which the lowest tick, 0.3, sits a hair above.
        referenceLines: [
          { y: 0.7 - 0.4, label: 'Floor', ifOverflow: 'extendDomain' },
        ],
      });
      expect(Math.min(...priceTicks(container).map(Number))).toBe(0.3);
      expect(container).toHaveTextContent('Floor');
    });

    it('reaches the price axis to a reference line that asks for it, with no pane', () => {
      const lines = (ifOverflow?: 'extendDomain') => {
        const { container, unmount } = renderChart({
          referenceLines: [{ y: 130, label: 'Target', ifOverflow }],
        });
        const result = {
          count: container.querySelectorAll('.recharts-reference-line-line')
            .length,
          top: Math.max(...priceTicks(container).map(Number)),
        };
        unmount();
        return result;
      };
      expect(lines().count).toBe(0);
      expect(lines().top).toBeLessThan(130);
      expect(lines('extendDomain').count).toBe(1);
      expect(lines('extendDomain').top).toBeGreaterThanOrEqual(130);
    });

    it('lines its bars up with the candles under the x axis props', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        xAxisProps: { padding: { left: 40, right: 40 } },
      });
      const box = marks(container)[0].querySelector('rect')!;
      expect(number(volumeBars(container)[0], 'x')).toBeCloseTo(
        number(box, 'x')
      );
    });
  });

  describe('the price axis', () => {
    it('spans the prices rather than starting at zero', () => {
      const { container } = renderChart();
      expect(priceTicks(container)).not.toContain('0');
      expect(priceTicks(container)).toContain('110');
    });

    it('writes its ticks with valueFormatter and unit', () => {
      const { container } = renderChart({
        dataKey: withVolume,
        valueFormatter: value => `$${value}`,
      });
      expect(priceTicks(container)).toEqual(['$95', '$100', '$105', '$110']);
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
          <CandlestickChart
            label="Daily prices"
            data={data}
            dataKey={prices}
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

    it('draws the grid’s lines at the price ticks only, above the volume pane', () => {
      const { container } = renderChart({ dataKey: withVolume });
      const ys = Array.from(
        container.querySelectorAll('.recharts-cartesian-grid-horizontal line')
      ).map(line => number(line, 'y1'));
      expect(ys.filter(y => y > 265 - 260 * 0.3 + 0.5)).toEqual([265]);
    });

    it('titles the axes and hides them on request', () => {
      const { container, rerender } = renderChart({
        xAxisLabel: 'Day',
        yAxisLabel: 'Price',
      });
      const labels = Array.from(
        container.querySelectorAll('.recharts-label')
      ).map(label => label.textContent);
      expect(labels).toEqual(expect.arrayContaining(['Day', 'Price']));
      rerender(
        <CandlestickChart
          label="Daily prices"
          data={data}
          dataKey={withVolume}
          width={600}
          height={300}
          hasXAxis={false}
          hasYAxis={false}
        />
      );
      expect(container.querySelector('.recharts-xAxis')).toBeNull();
      expect(container.querySelector('.recharts-yAxis')).toBeNull();
    });

    it('draws reference lines at a price and at a period', () => {
      const { container } = renderChart({
        referenceLines: [
          { y: 107, label: 'Target', color: 'warning' },
          { x: 'Tue', label: 'Earnings' },
        ],
      });
      const lines = container.querySelectorAll('.recharts-reference-line-line');
      expect(lines).toHaveLength(2);
      expect(lines[0]).toHaveAttribute('stroke', 'var(--bulma-warning)');
      expect(container).toHaveTextContent('Target');
      expect(container).toHaveTextContent('Earnings');
    });

    it('passes gridProps, chartProps and its children through', () => {
      const { container } = renderChart({
        gridProps: { strokeDasharray: '1 9' },
        chartProps: { className: 'my-chart' },
        children: <ReferenceArea x1="Mon" x2="Tue" className="my-area" />,
      });
      expect(
        container.querySelector('.recharts-cartesian-grid-horizontal line')
      ).toHaveAttribute('stroke-dasharray', '1 9');
      expect(container.querySelector('.my-chart')).not.toBeNull();
      expect(container.querySelector('.my-area')).not.toBeNull();
    });
  });

  describe('the tooltip', () => {
    it('shows the period and its prices under the keyboard focus', async () => {
      const { container } = renderChart({ unit: ' €' });
      await focusPeriod(container, 1);
      const box = tooltip(container)!;
      expect(box).toHaveClass('box');
      expect(box).toHaveTextContent('TueOpen105 €High108 €Low98 €Close99 €');
      // The band behind the focused period marks it.
      expect(
        container.querySelector('.recharts-tooltip-cursor')
      ).not.toBeNull();
    });

    it('steps from period to period with the arrow keys, volume included', async () => {
      const { container } = renderChart({ dataKey: withVolume });
      await focusPeriod(container, 2);
      expect(tooltip(container)).toHaveTextContent(
        'WedOpen99High104Low97Close99Volume2,000'
      );
    });

    it('leaves out a field the period has no value for, which the table keeps', async () => {
      const { container } = renderChart({
        data: [
          { day: 'Mon', open: 100, high: 110, low: 95, close: 105, volume: 10 },
          { day: 'Tue', high: 108, low: 98, close: 99, volume: null },
          { day: 'Wed', open: 99, high: 104, low: 97, close: 99, volume: 0 },
        ],
        dataKey: withVolume,
      });
      const lines = () =>
        Array.from(
          tooltip(container)!.querySelectorAll('.chart-tooltip-row')
        ).map(row => row.textContent);
      // Tue has no open and a null volume.
      await focusPeriod(container, 1);
      expect(tooltip(container)).toHaveTextContent('Tue');
      expect(lines()).toEqual(['High108', 'Low98', 'Close99']);
      // A volume of 0 is a value. Wed is one step on.
      await focusPeriod(container, 1);
      expect(lines()).toEqual([
        'Open99',
        'High104',
        'Low97',
        'Close99',
        'Volume0',
      ]);
      expect(
        within(screen.getAllByRole('row')[2])
          .getAllByRole('cell')
          .map(cell => cell.textContent)
      ).toEqual(['', '108', '98', '99', '']);
    });

    it('writes the headings in its own words', async () => {
      const { container } = renderChart({
        labels: { open: 'O', high: 'H', low: 'L', close: 'C' },
      });
      await focusPeriod(container, 0);
      expect(tooltip(container)).toHaveTextContent('MonO100H110L95C105');
    });

    it('leaves out the title of a period with no name', async () => {
      const { container } = renderChart({
        data: [{ open: 100, high: 110, low: 95, close: 105 }],
      });
      await focusPeriod(container, 0);
      expect(tooltip(container)).toHaveTextContent('Open100');
      expect(container.querySelector('.chart-tooltip-title')).toBeNull();
    });

    it('shows nothing while nothing is focused', () => {
      const { container } = renderChart();
      expect(tooltip(container)).toBeNull();
    });

    it('is not drawn with hasTooltip false', async () => {
      const { container } = renderChart({ hasTooltip: false });
      await focusPeriod(container, 1);
      expect(tooltip(container)).toBeNull();
    });

    it('passes tooltipProps through', async () => {
      const { container } = renderChart({
        tooltipProps: { content: () => <p className="custom-tip">mine</p> },
      });
      await focusPeriod(container, 1);
      expect(container.querySelector('.custom-tip')).toHaveTextContent('mine');
    });
  });

  describe('keys with dots', () => {
    it('reads nested values in the drawing, the table and the tooltip', async () => {
      const { container } = renderChart({
        data: [
          {
            date: { day: 'Mon' },
            price: { o: 100, h: 110, l: 95, c: 105 },
            trade: { shares: 1000 },
          },
          {
            date: { day: 'Tue' },
            price: { o: 105, h: 108, l: 98, c: 99 },
            trade: { shares: 3000 },
          },
        ],
        dataKey: {
          x: 'date.day',
          open: 'price.o',
          high: 'price.h',
          low: 'price.l',
          close: 'price.c',
          volume: 'trade.shares',
        },
      });
      expect(marks(container)).toHaveLength(2);
      expect(marks(container)[1]).toHaveAttribute(
        'stroke',
        'var(--bulma-danger)'
      );
      expect(volumeBars(container)).toHaveLength(2);
      expect(screen.getAllByRole('row')[2]).toHaveTextContent(
        'Tue10510898993,000'
      );
      await focusPeriod(container, 1);
      expect(tooltip(container)).toHaveTextContent(
        'TueOpen105High108Low98Close99Volume3,000'
      );
    });
  });

  describe('sizing and rendering', () => {
    it('follows its container with a percentage width', () => {
      const { container } = render(
        <CandlestickChart label="Prices" data={data} dataKey={withVolume} />
      );
      expect(container.querySelector('.recharts-wrapper')).not.toBeNull();
      expect(screen.getByRole('table', { name: 'Prices' })).toBeInTheDocument();
    });

    it('renders on the server, the data table included', () => {
      const html = renderToStaticMarkup(
        <CandlestickChart
          label="Prices"
          data={data}
          dataKey={withVolume}
          width={600}
          height={300}
        />
      );
      expect(html).toContain('<figure');
      expect(html).toContain('<table');
    });

    it('prefixes its classes under a ConfigProvider classPrefix', async () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <CandlestickChart
            label="Prices"
            data={data}
            dataKey={prices}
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
      await focusPeriod(container, 0);
      expect(container.querySelector('.bestax-chart-tooltip')).toHaveClass(
        'bestax-box'
      );
      expect(container.querySelector('.chart')).toBeNull();
    });
  });
});
