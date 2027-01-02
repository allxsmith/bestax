import { act, fireEvent, render, renderHook } from '@testing-library/react';
import { ConfigProvider } from '@allxsmith/bestax-bulma';
import {
  Line,
  LineChart as RechartsLineChart,
  type TooltipContentProps,
} from 'recharts';
import {
  chartTokens,
  colorAt,
  defaultColor,
  readableTextOn,
  resolveColor,
} from '../colors';
import { ChartTable } from '../ChartTable';
import { ChartTooltip, placeTooltip } from '../ChartTooltip';
import { Swatch } from '../Swatch';
import { useBandRanges } from '../bands';
import { useChartFormat } from '../format';
import {
  cartesianParts,
  referenceLineElements,
  rowsTable,
  rowsTooltip,
} from '../cartesian';
import type { ChartReferenceLine } from '../../types';

describe('colors', () => {
  it('draws Bulma names with their variables and anything else as written', () => {
    expect(resolveColor('primary')).toBe('var(--bulma-primary)');
    expect(resolveColor('grey-light')).toBe('var(--bulma-grey-light)');
    expect(resolveColor('info-dark')).toBe('var(--bulma-info-dark)');
    expect(resolveColor('success-05')).toBe('var(--bulma-success-05)');
    expect(resolveColor('#abcdef')).toBe('#abcdef');
    expect(resolveColor('url(#stripes)')).toBe('url(#stripes)');
  });

  it('runs through the palette, then its dark shades, then its light ones', () => {
    expect(defaultColor(0)).toBe('primary');
    expect(defaultColor(5)).toBe('danger');
    expect(defaultColor(6)).toBe('primary-dark');
    expect(defaultColor(12)).toBe('primary-light');
    expect(defaultColor(18)).toBe('primary');
    expect(colorAt(undefined, 1)).toBe('var(--bulma-link)');
    expect(colorAt('warning', 1)).toBe('var(--bulma-warning)');
  });
});

describe('ChartTable', () => {
  const data = {
    caption: 'Monthly sales',
    columns: ['Month', 'Sales'],
    rows: [
      { header: 'Jan', cells: ['120'] },
      { header: 'Feb', cells: ['180'] },
    ],
  };

  it('hides a wrapper rather than the table, so a wide table cannot widen the page', () => {
    // A table grows to fit its cells whatever width a class gives it, so
    // `is-sr-only` on the table itself leaves a wide one in the page's layout.
    const { getByRole } = render(<ChartTable {...data} visible={false} />);
    const table = getByRole('table', { name: 'Monthly sales' });
    expect(table).not.toHaveClass('is-sr-only');
    expect(table.parentElement?.tagName).toBe('DIV');
    expect(table.parentElement).toHaveClass('is-sr-only');
  });

  it('shows a table in a table container, named by its caption', () => {
    const { getByRole } = render(<ChartTable {...data} visible />);
    const table = getByRole('table', { name: 'Monthly sales' });
    expect(table).not.toHaveClass('is-sr-only');
    expect(table.parentElement).toHaveClass('table-container');
    expect(table).toHaveAttribute(
      'aria-labelledby',
      table.querySelector('caption')?.id
    );
  });
});

describe('ChartTooltip', () => {
  it('draws nothing with no title and no rows', () => {
    const { container } = render(<ChartTooltip rows={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('draws rows without a swatch when they have no color', () => {
    const { container } = render(
      <ChartTooltip rows={[{ key: 'a', name: 'Total', value: '3' }]} />
    );
    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('.chart-tooltip-title')).toBeNull();
    expect(container).toHaveTextContent('Total3');
    // Outside a chart there's no plot to fit in, so no width is set.
    expect(
      container.querySelector<HTMLElement>('.chart-tooltip')!.style.maxWidth
    ).toBe('');
  });
});

describe('placeTooltip', () => {
  const area = { width: 400, height: 300 };
  const box = { width: 100, height: 50 };

  it('puts the box below and after the anchor, by the offset', () => {
    expect(placeTooltip({ x: 40, y: 20 }, box, area)).toEqual({ x: 50, y: 30 });
  });

  it('puts it before and above where there is no room after and below', () => {
    expect(placeTooltip({ x: 350, y: 280 }, box, area)).toEqual({
      x: 240,
      y: 220,
    });
  });

  it('puts it against the far edge where there is room on neither side, or the start for a box too big', () => {
    expect(
      placeTooltip({ x: 60, y: 30 }, { width: 380, height: 280 }, area)
    ).toEqual({ x: 20, y: 20 });
    expect(
      placeTooltip({ x: 60, y: 30 }, { width: 500, height: 400 }, area)
    ).toEqual({ x: 0, y: 0 });
  });
});

describe('ChartTooltip lines', () => {
  it('keeps a swatch with its name, and lets the value wrap under them', () => {
    const { container } = render(
      <ChartTooltip
        rows={[{ key: 'a', name: 'Forecast', value: '3', color: 'red' }]}
      />
    );
    const row = container.querySelector('.chart-tooltip-row')!;
    expect(row).toHaveClass('is-flex', 'is-flex-wrap-wrap');
    const [name, value] = Array.from(row.children);
    expect(name.querySelector('svg')).not.toBeNull();
    expect(name).toHaveTextContent(/^Forecast$/);
    expect(value).toHaveTextContent(/^3$/);
  });

  it('prefixes the classes that lay its lines out under a classPrefix', () => {
    const { container } = render(
      <ConfigProvider classPrefix="bestax-">
        <ChartTooltip
          rows={[{ key: 'a', name: 'Forecast', value: '3', color: 'red' }]}
        />
      </ConfigProvider>
    );
    const row = container.querySelector('.bestax-chart-tooltip-row')!;
    expect(row).toHaveClass(
      'bestax-is-flex',
      'bestax-is-flex-wrap-wrap',
      'bestax-is-align-items-center',
      'bestax-is-gap-1'
    );
    expect(row.firstElementChild).toHaveClass(
      'bestax-is-flex',
      'bestax-is-align-items-center',
      'bestax-is-gap-1'
    );
    expect(row).not.toHaveClass('is-flex-wrap-wrap');
  });
});

describe('rowsTooltip', () => {
  const content = rowsTooltip(
    [{ name: 'a', label: 'A' }],
    ['red'],
    [],
    () => value => String(value)
  );
  const props = (over: Partial<TooltipContentProps>) =>
    ({ active: true, payload: [], ...over }) as TooltipContentProps;

  it('draws nothing while inactive or with no row', () => {
    expect(content(props({ active: false }))).toBeNull();
    expect(content(props({}))).toBeNull();
  });

  it('draws the row with no heading when there is no label', () => {
    const { container } = render(
      <>{content(props({ payload: [{ payload: { a: 1 } }] as never }))}</>
    );
    expect(container.querySelector('.chart-tooltip-title')).toBeNull();
    expect(container).toHaveTextContent('A1');
  });

  it('reads a series named with dots from the nested value, as Recharts draws it', () => {
    const nested = rowsTooltip(
      [
        { name: 'scores.ana', label: 'Ana' },
        { name: 'scores.ben', label: 'Ben' },
      ],
      ['red', 'blue'],
      [],
      () => value => String(value)
    );
    const row = { 'scores.ben': 9, scores: { ana: 3, ben: 4 } };
    const { container } = render(
      <>{nested(props({ payload: [{ payload: row }] as never }))}</>
    );
    // A row that has the dotted key itself is read by it.
    expect(container).toHaveTextContent('Ana3Ben9');
  });

  it('leaves out a series the row holds no value for, but not one at 0', () => {
    const gappy = rowsTooltip(
      [
        { name: 'a', label: 'A' },
        { name: 'b', label: 'B' },
        { name: 'c', label: 'C' },
      ],
      ['red', 'blue', 'green'],
      [],
      () => value => String(value),
      [{ series: 'b', lower: 'low', upper: 'high', label: 'Range' }]
    );
    // `b` is null and `c` missing, while the band around `b` has both bounds.
    const row = { a: 0, b: null, low: 1, high: 3 };
    const { container } = render(
      <>{gappy(props({ payload: [{ payload: row }] as never }))}</>
    );
    expect(
      Array.from(container.querySelectorAll('.chart-tooltip-row')).map(
        line => line.textContent
      )
    ).toEqual(['A0', 'Range1 – 3']);
  });

  it('formats the heading with labelFormatter, passing label and payload', () => {
    let seenLabel: unknown;
    let seenPayload: unknown;
    const formatted = rowsTooltip(
      [{ name: 'a', label: 'A' }],
      ['red'],
      [],
      () => value => String(value),
      [],
      (label, payload) => {
        seenLabel = label;
        seenPayload = payload;
        return <strong>{`Recall ${Number(label) * 100}%`}</strong>;
      }
    );
    const payload = [{ payload: { a: 1 } }];
    const { container } = render(
      <>{formatted(props({ label: 0.5, payload: payload as never }))}</>
    );
    expect(seenLabel).toBe(0.5);
    expect(seenPayload).toEqual(payload);
    const heading = container.querySelector('.chart-tooltip-title');
    expect(heading).toHaveTextContent('Recall 50%');
    expect(heading?.querySelector('strong')).toHaveTextContent('Recall 50%');
  });

  it('keeps a numeric 0 heading returned by labelFormatter', () => {
    const zero = rowsTooltip(
      [{ name: 'a', label: 'A' }],
      ['red'],
      [],
      () => value => String(value),
      [],
      () => 0
    );
    const { container } = render(
      <>
        {zero(props({ label: 0, payload: [{ payload: { a: 1 } }] as never }))}
      </>
    );
    expect(container.querySelector('.chart-tooltip-title')).toHaveTextContent(
      '0'
    );
  });

  it('skips labelFormatter when label is null or undefined', () => {
    let calls = 0;
    const guarded = rowsTooltip(
      [{ name: 'a', label: 'A' }],
      ['red'],
      [],
      () => value => String(value),
      [],
      label => {
        calls += 1;
        return String(label);
      }
    );
    const { container } = render(
      <>{guarded(props({ payload: [{ payload: { a: 1 } }] as never }))}</>
    );
    expect(calls).toBe(0);
    expect(container.querySelector('.chart-tooltip-title')).toBeNull();
  });
});

describe('rowsTable', () => {
  it('reads the category and the series with dots from the nested values', () => {
    const table = rowsTable(
      [
        { period: { month: 'Jan' }, scores: { ana: 3, ben: 4 } },
        { 'period.month': 'Feb', 'scores.ana': 5, scores: { ana: 6, ben: 7 } },
      ],
      'period.month',
      [{ name: 'scores.ana', label: 'Ana' }, { name: 'scores.ben' }],
      'Month',
      () => value => String(value)
    );
    expect(table.columns).toEqual(['Month', 'Ana', 'scores.ben']);
    // The second row has the dotted keys itself, which it's read by.
    expect(table.rows).toEqual([
      { header: 'Jan', cells: ['3', '4'] },
      { header: 'Feb', cells: ['5', '7'] },
    ]);
  });
});

describe('readableTextOn', () => {
  it('writes on a Bulma color with its invert, and on a shade of invert with the color', () => {
    expect(readableTextOn('primary')).toBe('var(--bulma-primary-invert)');
    expect(readableTextOn('info-60')).toBe('var(--bulma-info-60-invert)');
    expect(readableTextOn('link-invert')).toBe('var(--bulma-link)');
    expect(readableTextOn('success-on-scheme')).toBe(
      'var(--bulma-scheme-main)'
    );
  });

  it('writes on a grey in black or white, and on any other color in the text token', () => {
    expect(readableTextOn('grey-dark')).toBe('var(--bulma-white)');
    expect(readableTextOn('grey-lighter')).toBe('var(--bulma-black)');
    expect(readableTextOn('#123456')).toBe(chartTokens.text);
  });
});

describe('Swatch', () => {
  it('draws a point shape in place of the square, hollow when hidden', () => {
    const { container, rerender } = render(
      <Swatch color="red" shape="triangle" />
    );
    const symbol = () => container.querySelector('.recharts-symbols');
    expect(symbol()).toHaveAttribute('fill', 'red');
    rerender(<Swatch color="red" shape="triangle" hollow />);
    expect(symbol()).toHaveAttribute('fill', 'none');
  });

  it('draws its fill faint with fillOpacity, square or shaped, its edge solid', () => {
    const { container, rerender } = render(
      <Swatch color="red" fillOpacity={0.2} />
    );
    const mark = () => container.querySelector('rect, .recharts-symbols');
    expect(mark()).toHaveAttribute('fill-opacity', '0.2');
    expect(mark()).not.toHaveAttribute('stroke-opacity');
    rerender(<Swatch color="red" shape="circle" fillOpacity={0.2} />);
    expect(mark()).toHaveClass('recharts-symbols');
    expect(mark()).toHaveAttribute('fill-opacity', '0.2');
  });

  it('draws two colors in halves, and one outline when hidden', () => {
    const { container, rerender } = render(
      <Swatch color="red" split={['red', 'blue']} />
    );
    const fills = () =>
      Array.from(container.querySelectorAll('rect')).map(rect =>
        rect.getAttribute('fill')
      );
    expect(fills()).toEqual(['red', 'blue']);
    rerender(<Swatch color="red" split={['red', 'blue']} hollow />);
    expect(fills()).toEqual(['none']);
  });
});

describe('useChartFormat', () => {
  it('writes a pair of numbers as a range with formatter and unit on both ends', () => {
    const { result } = renderHook(() => useChartFormat(undefined, ' mmHg'));
    expect(result.current([118, 134])).toBe('118 mmHg – 134 mmHg');
    expect(result.current([1, 2, 3])).toBe('1,2,3');
    expect(result.current([118, null])).toBe('118,');

    const custom = renderHook(() => useChartFormat(v => `$${v}`, 'k'));
    expect(custom.result.current([10, 25])).toBe('$10k – $25k');
  });
});

describe('useBandRanges', () => {
  it('hands back one reader per pair of keys for as long as the chart lives', () => {
    const { result, rerender } = renderHook(() => useBandRanges());
    const first = result.current({ series: 'a', lower: 'low', upper: 'high' });
    rerender();
    // Another band on the same keys reads the same way.
    expect(
      result.current({ series: 'b', lower: 'low', upper: 'high', label: 'B' })
    ).toBe(first);
    expect(
      result.current({ series: 'a', lower: 'low', upper: 'top' })
    ).not.toBe(first);
    expect(first({ low: 1, high: 3 })).toEqual([1, 3]);
    expect(first({ low: 1, high: null })).toBeNull();
    // Another chart keeps readers of its own.
    const other = renderHook(() => useBandRanges());
    expect(
      other.result.current({ series: 'a', lower: 'low', upper: 'high' })
    ).not.toBe(first);
  });
});

describe('cartesian parts', () => {
  it('draws reference lines as given, on a chart left horizontal', () => {
    const [line] = referenceLineElements([{ y: 3 }]);
    expect(line.props).toMatchObject({ y: 3, x: undefined });
    // Without an ifOverflow of its own, the line takes Recharts' default.
    expect(line.props.ifOverflow).toBeUndefined();
    const [reaching] = referenceLineElements([
      { y: 3, ifOverflow: 'extendDomain' },
    ]);
    expect(reaching.props.ifOverflow).toBe('extendDomain');
  });

  it('writes a reference line’s label at its labelPosition, or else at the line’s far end', () => {
    const position = (
      line: ChartReferenceLine,
      orientation: 'horizontal' | 'vertical' = 'horizontal'
    ) =>
      referenceLineElements([{ label: 'Mark', ...line }], orientation)[0].props
        .label.position;
    // A line across the chart, and one up it, either way the chart runs.
    expect(position({ y: 3 })).toBe('insideTopRight');
    expect(position({ x: 'b' })).toBe('insideTopLeft');
    expect(position({ x: 'b' }, 'vertical')).toBe('insideTopRight');
    expect(position({ y: 3 }, 'vertical')).toBe('insideTopLeft');
    for (const line of [{ y: 3 }, { x: 'b' }]) {
      expect(position({ ...line, labelPosition: 'insideBottomLeft' })).toBe(
        'insideBottomLeft'
      );
      expect(
        position({ ...line, labelPosition: 'insideLeft' }, 'vertical')
      ).toBe('insideLeft');
    }
  });

  it('marks the hovered category with a line in the axis color for lines', async () => {
    const { container } = render(
      <RechartsLineChart
        data={[
          { x: 'a', y: 1 },
          { x: 'b', y: 2 },
        ]}
        width={400}
        height={200}
      >
        {cartesianParts({
          dataKey: 'x',
          orientation: 'horizontal',
          grid: 'none',
          formatValueTick: String,
          tooltipContent: () => null,
          cursor: 'line',
        })}
        <Line dataKey="y" />
      </RechartsLineChart>
    );
    const surface = container.querySelector<SVGSVGElement>(
      'svg.recharts-surface'
    )!;
    act(() => surface.focus());
    fireEvent.keyDown(surface, { key: 'ArrowRight' });
    await act(async () => {});
    expect(
      container
        .querySelector('.recharts-tooltip-cursor')
        ?.getAttribute('stroke')
    ).toContain('--bulma-chart-axis-color');
  });
});
