import { createElement, StrictMode, type ReactElement } from 'react';
import { act, fireEvent, render, renderHook } from '@testing-library/react';
import { ReferenceLine } from 'recharts';
import { AreaChart } from '../../charts/AreaChart';
import { BarChart } from '../../charts/BarChart';
import { CandlestickChart } from '../../charts/CandlestickChart';
import { ComposedChart } from '../../charts/ComposedChart';
import { FunnelChart } from '../../charts/FunnelChart';
import { LineChart } from '../../charts/LineChart';
import { PieChart } from '../../charts/PieChart';
import { RadarChart } from '../../charts/RadarChart';
import { RadialBarChart } from '../../charts/RadialBarChart';
import { sameValues, useSteadyAnimation } from '../animation';

class Point {
  constructor(readonly a: number) {}
}

/** Keeps its value out of sight, as some date and decimal classes do. */
class Hidden {
  #value: number;
  constructor(value: number) {
    this.#value = value;
  }
  valueOf() {
    return this.#value;
  }
}

describe('sameValues', () => {
  it.each([
    ['numbers', 1, 1, true],
    ['NaN', NaN, NaN, true],
    ['different numbers', 1, 2, false],
    ['a value and none', 1, undefined, false],
    ['null and an object', null, {}, false],
    ['equal rows', [{ m: 'Jan', a: 1 }], [{ m: 'Jan', a: 1 }], true],
    ['a changed value', [{ a: 1 }], [{ a: 2 }], false],
    ['a row more', [{ a: 1 }], [{ a: 1 }, { a: 2 }], false],
    ['an array and an object', [], {}, false],
    ['a key more', { a: 1 }, { a: 1, b: 2 }, false],
    ['another key', { a: 1 }, { b: 1 }, false],
    ['equal dates', new Date(5), new Date(5), true],
    ['different dates', new Date(5), new Date(6), false],
    ['two dates of no time', new Date(NaN), new Date(NaN), true],
    ['a date and its number', new Date(5), 5, false],
    ['NaN and a number', NaN, 0, false],
    ['a hole and undefined and a value', new Array(1), [5], false],
    ['a key of undefined and another', { a: undefined }, { b: 1 }, false],
    ['two functions', () => 1, () => 2, false],
    ['two elements', createElement('b'), createElement('i'), false],
    ['two maps', new Map([[1, 2]]), new Map([[1, 3]]), false],
    ['a map and an object', new Map(), {}, false],
    ['different instances', new Point(1), new Point(2), false],
    ['instances that hide theirs', new Hidden(1), new Hidden(2), false],
  ])('%s', (_name, a, b, same) => {
    expect(sameValues(a, b)).toBe(same);
  });

  it('counts new functions and elements as the same when loose', () => {
    const props = (label: string) => ({
      tickFormatter: () => label,
      label: createElement('b', null, label),
    });
    expect(sameValues(props('a'), props('b'), true)).toBe(true);
    expect(sameValues([new Point(1)], [new Point(2)], true)).toBe(false);
  });

  it('ends on rows that point at each other', () => {
    const family = () => {
      const parent: Record<string, unknown> = { a: 1 };
      parent.children = [
        { a: 2, parent },
        { a: 3, parent },
      ];
      return [parent];
    };
    expect(sameValues(family(), family())).toBe(false);
  });
});

describe('useSteadyAnimation', () => {
  const start = (drawn: unknown = [1]) =>
    renderHook(({ drawn }) => useSteadyAnimation(drawn, []).animate, {
      initialProps: { drawn },
    });

  it('leaves a series to Recharts until its animation has ended', () => {
    const { result, rerender } = start();
    expect(result.current('a').isAnimationActive).toBeUndefined();
    // Stopped partway, Recharts would keep the labels hidden.
    rerender({ drawn: [1] });
    expect(result.current('a').isAnimationActive).toBeUndefined();
  });

  it('stops a series that has ended while its values stay equal', () => {
    const { result, rerender } = start();
    result.current('a').onAnimationEnd();
    rerender({ drawn: [1] });
    expect(result.current('a').isAnimationActive).toBe(false);
    expect(result.current('b').isAnimationActive).toBeUndefined();
  });

  it('animates new values, and again when the old ones come back', () => {
    const { result, rerender } = start();
    result.current('a').onAnimationEnd();
    rerender({ drawn: [2] });
    expect(result.current('a').isAnimationActive).toBeUndefined();
    rerender({ drawn: [1] });
    expect(result.current('a').isAnimationActive).toBeUndefined();
  });

  it.each([true, false, 'auto'] as const)(
    "keeps a caller's isAnimationActive of %s",
    isAnimationActive => {
      const { result, rerender } = start();
      result.current('a').onAnimationEnd();
      rerender({ drawn: [1] });
      expect(result.current('a', { isAnimationActive }).isAnimationActive).toBe(
        isAnimationActive
      );
    }
  );

  it('waits again for a series Recharts starts by itself', () => {
    const { result, rerender } = start();
    result.current('a').onAnimationEnd();
    result.current('a').onAnimationStart();
    rerender({ drawn: [1] });
    expect(result.current('a').isAnimationActive).toBeUndefined();
  });

  it("keeps one callback, which calls the caller's latest", () => {
    const { result, rerender } = start();
    const first = vi.fn();
    const latest = vi.fn();
    const ender = result.current('a', { onAnimationEnd: first }).onAnimationEnd;
    rerender({ drawn: [1] });
    expect(result.current('a', { onAnimationEnd: latest }).onAnimationEnd).toBe(
      ender
    );
    ender();
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
  });
});

/**
 * The charts with Recharts' animation on, which vitest.setup.ts turns off:
 * a page that wants motion, and a clock the test moves.
 */
describe('a chart that animates', () => {
  const reduced = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = query => ({ ...reduced(query), matches: false });
    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
        'Date',
      ],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = reduced;
  });

  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const size = { label: 'Chart', width: 600, height: 300 };
  const slices = (value: number) => [
    { name: 'Visited', value },
    { name: 'Paid', value: 40 },
  ];
  const rows = (value: number) => [
    { m: 'Jan', a: value },
    { m: 'Feb', a: 40 },
    { m: 'Mar', a: 60 },
  ];
  const series = () => [{ name: 'a' }];
  // Each writes its data anew, as a parent that maps its data does.
  const labelled = {
    AreaChart: (v: number) => (
      <AreaChart
        {...size}
        data={rows(v)}
        dataKey="m"
        series={series()}
        showLabels
      />
    ),
    BarChart: (v: number) => (
      <BarChart
        {...size}
        data={rows(v)}
        dataKey="m"
        series={series()}
        showLabels
      />
    ),
    ComposedChart: (v: number) => (
      <ComposedChart
        {...size}
        data={rows(v)}
        dataKey="m"
        series={[{ name: 'a', type: 'bar' as const }]}
        showLabels
      />
    ),
    FunnelChart: (v: number) => <FunnelChart {...size} data={slices(v)} />,
    LineChart: (v: number) => (
      <LineChart
        {...size}
        data={rows(v)}
        dataKey="m"
        series={series()}
        showLabels
      />
    ),
    PieChart: (v: number) => <PieChart {...size} data={slices(v)} showLabels />,
    RadarChart: (v: number) => (
      <RadarChart
        {...size}
        data={rows(v)}
        dataKey="m"
        series={series()}
        showLabels
      />
    ),
    RadialBarChart: (v: number) => (
      <RadialBarChart {...size} data={slices(v)} showLabels />
    ),
  };
  const labels = (container: HTMLElement) =>
    container.querySelectorAll(
      '.recharts-label-list text, .recharts-pie-label-text'
    ).length;

  describe.each(Object.entries(labelled))('%s', (_name, chart) => {
    it('keeps its labels when its parent renders with equal values', async () => {
      const { container, rerender } = render(chart(90));
      await pass(3000);
      const drawn = labels(container);
      expect(drawn).toBeGreaterThan(0);
      for (let i = 0; i < 3; i++) {
        rerender(chart(90));
        await pass(100);
        expect(labels(container)).toBe(drawn);
      }
    });

    it('animates values that change, and draws its labels after', async () => {
      const { container, rerender } = render(chart(90));
      await pass(3000);
      const drawn = labels(container);
      rerender(chart(90));
      await pass(100);
      rerender(chart(70));
      await pass(100);
      // Recharts hides a series' labels while it animates.
      expect(labels(container)).toBe(0);
      await pass(3000);
      expect(labels(container)).toBe(drawn);
    });
  });

  it('draws the labels after an entrance the parent rendered during', async () => {
    const { container, rerender } = render(labelled.FunnelChart(90));
    await pass(300);
    rerender(labelled.FunnelChart(90));
    await pass(3000);
    expect(labels(container)).toBe(2);
  });

  it('ends on the new values when they change during the entrance', async () => {
    const { container, rerender } = render(labelled.FunnelChart(90));
    await pass(300);
    rerender(labelled.FunnelChart(70));
    await pass(200);
    rerender(labelled.FunnelChart(70));
    await pass(3000);
    const texts = () =>
      Array.from(
        container.querySelectorAll('.recharts-label-list text'),
        text => text.textContent
      );
    expect(texts()).toEqual(['70', '40']);
    rerender(labelled.FunnelChart(70));
    await pass(100);
    expect(texts()).toEqual(['70', '40']);
  });

  it('animates its entrance in strict mode', async () => {
    const { container } = render(
      <StrictMode>{labelled.FunnelChart(90)}</StrictMode>
    );
    await pass(300);
    expect(labels(container)).toBe(0);
    await pass(3000);
    expect(labels(container)).toBe(2);
  });

  it('animates again on every render when the caller asks for it', async () => {
    const chart = () => (
      <FunnelChart
        {...size}
        data={slices(90)}
        funnelProps={{ isAnimationActive: true }}
      />
    );
    const { container, rerender } = render(chart());
    await pass(3000);
    rerender(chart());
    await pass(100);
    expect(labels(container)).toBe(0);
  });

  it('starts no new animation for the candles of equal rows', async () => {
    const started = vi.fn();
    const chart = () => (
      <CandlestickChart
        {...size}
        dataKey={{ x: 'd', open: 'o', high: 'h', low: 'l', close: 'c' }}
        data={[
          { d: 'Mon', o: 20, h: 24, l: 19, c: 23 },
          { d: 'Tue', o: 23, h: 26, l: 21, c: 22 },
        ]}
        barProps={{ onAnimationStart: started }}
      />
    );
    const { rerender } = render(chart());
    await pass(3000);
    const entrance = started.mock.calls.length;
    expect(entrance).toBeGreaterThan(0);
    rerender(chart());
    await pass(3000);
    expect(started).toHaveBeenCalledTimes(entrance);
  });

  /**
   * A settled chart isn't animated for a new function or element, which count
   * as the same. What they draw has to change all the same.
   */
  describe('settled, then given new props around the same values', () => {
    interface Look {
      unit: string;
      color: 'primary' | 'danger';
      mark: string;
    }
    const before: Look = { unit: '$', color: 'primary', mark: 'old' };
    const props = ({ unit }: Look) => ({
      ...size,
      hasTooltip: true,
      showLabels: true,
      valueFormatter: (value: unknown) => `${unit}${String(value)}`,
    });
    const cartesian = (look: Look) => ({
      ...props(look),
      data: rows(90),
      dataKey: 'm',
      hasYAxis: true,
      series: [{ name: 'a', color: look.color }],
    });
    const sliced = (look: Look) => ({
      ...props(look),
      data: slices(90).map(slice => ({ ...slice, color: look.color })),
    });
    const label = ({ mark }: Look) => <text className="mark">{mark}</text>;
    const charts: Record<string, (look: Look) => ReactElement> = {
      AreaChart: look => (
        <AreaChart {...cartesian(look)} areaProps={{ label: label(look) }} />
      ),
      BarChart: look => (
        <BarChart {...cartesian(look)} barProps={{ label: label(look) }} />
      ),
      CandlestickChart: look => (
        <CandlestickChart
          {...size}
          valueFormatter={props(look).valueFormatter}
          upColor={look.color}
          hasYAxis
          dataKey={{ x: 'd', open: 'o', high: 'h', low: 'l', close: 'c' }}
          data={[
            { d: 'Mon', o: 20, h: 24, l: 19, c: 23 },
            { d: 'Tue', o: 23, h: 26, l: 21, c: 25 },
          ]}
          barProps={{ label: label(look) }}
        />
      ),
      ComposedChart: look => (
        <ComposedChart
          {...cartesian(look)}
          series={[{ name: 'a', type: 'bar', color: look.color }]}
          barProps={{ label: label(look) }}
        />
      ),
      FunnelChart: look => (
        <FunnelChart {...sliced(look)} funnelProps={{ label: label(look) }} />
      ),
      LineChart: look => (
        <LineChart {...cartesian(look)} lineProps={{ label: label(look) }} />
      ),
      PieChart: look => (
        <PieChart {...sliced(look)}>
          <g>{label(look)}</g>
        </PieChart>
      ),
      RadarChart: look => (
        <RadarChart
          {...cartesian(look)}
          hasRadiusAxis
          radarProps={{ label: label(look) }}
        />
      ),
      RadialBarChart: look => (
        <RadialBarChart {...sliced(look)}>
          <g>{label(look)}</g>
        </RadialBarChart>
      ),
    };
    const settle = async (chart: (look: Look) => ReactElement) => {
      const view = render(chart(before));
      await pass(3000);
      // An equal render first, so the chart is one the hook holds still.
      view.rerender(chart(before));
      await pass(100);
      return view;
    };
    const texts = (container: HTMLElement, selector: string) =>
      Array.from(container.querySelectorAll(selector), el => el.textContent);
    const LABELS =
      '.recharts-label-list text:not(.mark), .recharts-pie-label-text';
    const AXIS =
      '.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value, .recharts-polar-radius-axis-tick-value';

    it.each(Object.entries(charts))(
      '%s writes the new format',
      async (name, chart) => {
        const { container, rerender } = await settle(chart);
        const surface = container.querySelector('svg.recharts-surface')!;
        act(() => (surface as SVGSVGElement).focus());
        fireEvent.keyDown(surface, { key: 'ArrowRight' });
        await pass(100);
        const drawn = () => ({
          labels: texts(container, LABELS),
          axis: texts(container, AXIS),
          tooltip: texts(container, '.chart-tooltip'),
        });
        const dollars = drawn();
        expect(dollars.tooltip.join()).toContain('$');
        if (name !== 'CandlestickChart')
          expect(dollars.labels.join()).toContain('$');
        if (!/Funnel|Pie|Radial/.test(name))
          expect(dollars.axis.join()).toContain('$');

        rerender(chart({ ...before, unit: '€' }));
        // At once, with no animation to wait for.
        const euros = (list: (string | null)[]) =>
          list.map(text => text!.replace(/\$/g, '€'));
        expect(drawn()).toEqual({
          labels: euros(dollars.labels),
          axis: euros(dollars.axis),
          tooltip: euros(dollars.tooltip),
        });
      }
    );

    it.each(Object.entries(charts))(
      '%s draws the new color',
      async (_name, chart) => {
        const { container, rerender } = await settle(chart);
        const surface = () =>
          container.querySelector('svg.recharts-surface')!.innerHTML;
        expect(surface()).toContain('primary');
        rerender(chart({ ...before, color: 'danger' }));
        await pass(3000);
        expect(surface()).toContain('danger');
        expect(surface()).not.toContain('primary');
      }
    );

    it.each(Object.entries(charts))(
      '%s draws the new element',
      async (_name, chart) => {
        const { container, rerender } = await settle(chart);
        expect(texts(container, '.mark')).toContain('old');
        rerender(chart({ ...before, mark: 'new' }));
        expect(new Set(texts(container, '.mark'))).toEqual(new Set(['new']));
      }
    );
  });

  describe('an axis that rescales around the same values', () => {
    const top = (container: HTMLElement) =>
      Number(
        container
          .querySelector('.recharts-bar-rectangle path')!
          .getAttribute('y')
      );
    const bars = (value: number, max: number, child?: ReactElement) => (
      <BarChart
        {...size}
        data={rows(value)}
        dataKey="m"
        series={series()}
        yAxisProps={{ domain: [0, (high: number) => Math.max(high, max)] }}
      >
        {child}
      </BarChart>
    );
    it.each<[string, (value: number, wide: boolean) => ReactElement]>([
      ['a domain function', (value, wide) => bars(value, wide ? 400 : 100)],
      [
        'a child that extends it',
        (value, wide) =>
          bars(
            value,
            0,
            <ReferenceLine y={wide ? 400 : 90} ifOverflow="extendDomain" />
          ),
      ],
    ])('animates for %s, then starts from there', async (_name, chart) => {
      const { container, rerender } = render(chart(90, false));
      await pass(3000);
      rerender(chart(90, false));
      await pass(100);
      const old = top(container);
      rerender(chart(90, true));
      await pass(50);
      // Partway, so nearer the old place than the new.
      const moving = top(container);
      await pass(3000);
      const rescaled = top(container);
      expect(rescaled).toBeGreaterThan(old + 50);
      expect(moving).toBeLessThan(rescaled - 50);
      rerender(chart(80, true));
      await pass(50);
      // The next change starts where the bar stood, not where it once was.
      expect(top(container)).toBeGreaterThan(rescaled - 20);
    });
  });

  describe('in a container that changes size', () => {
    let size = 800;
    let resize: (width: number) => void;
    const Observer = window.ResizeObserver;
    beforeEach(() => {
      const observers = new Set<ResizeObserverCallback>();
      window.ResizeObserver = class {
        constructor(private callback: ResizeObserverCallback) {
          observers.add(callback);
        }
        observe() {}
        unobserve() {}
        disconnect() {
          observers.delete(this.callback);
        }
      };
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(
        () => size
      );
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(
        300
      );
      resize = width => {
        size = width;
        act(() =>
          observers.forEach(callback => callback([], {} as ResizeObserver))
        );
      };
    });
    afterEach(() => {
      vi.restoreAllMocks();
      window.ResizeObserver = Observer;
    });

    const chart = (value: number) => (
      <BarChart
        label="Chart"
        data={rows(value)}
        dataKey="m"
        series={series()}
        showLabels
      />
    );
    const settled = async () => {
      size = 800;
      const view = render(chart(90));
      await pass(3000);
      expect(labels(view.container)).toBe(3);
      return view;
    };
    /** How far right the bars reach. */
    const reach = (container: HTMLElement) =>
      Math.max(
        ...Array.from(
          container.querySelectorAll('.recharts-bar-rectangle path'),
          bar =>
            Number(bar.getAttribute('x')) + Number(bar.getAttribute('width'))
        )
      );

    it('draws its labels after a render during the resize', async () => {
      const { container, rerender } = await settled();
      resize(400);
      await pass(100);
      expect(labels(container)).toBe(0);
      rerender(chart(90));
      await pass(3000);
      expect(labels(container)).toBe(3);
    });

    it('starts the next change from the new size', async () => {
      const { container, rerender } = await settled();
      rerender(chart(90));
      await pass(100);
      resize(400);
      await pass(3000);
      expect(labels(container)).toBe(3);
      expect(reach(container)).toBeLessThanOrEqual(400);
      rerender(chart(70));
      await pass(50);
      expect(reach(container)).toBeLessThanOrEqual(400);
    });
  });
});
