import { createRef } from 'react';
import { act, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { Gauge, type GaugeProps } from '../Gauge';
import { resetDevWarnings } from '../../internal/devWarnings';

const pressure: GaugeProps = {
  label: 'Line pressure',
  value: 5.6,
  max: 10,
  unit: ' bar',
  normalRange: [4, 7],
  limits: [
    { value: 1.5, label: 'Low limit', when: 'below' },
    { value: 8.5, label: 'High limit' },
  ],
  previousValue: 4.8,
  previousLabel: 'An hour ago',
};

const renderGauge = (props: Partial<GaugeProps> = {}) =>
  render(<Gauge {...pressure} {...props} />);

/** The data table as text, a row to a line. */
const tableRows = () =>
  within(screen.getByRole('table', { hidden: true }))
    .getAllByRole('row', { hidden: true })
    .slice(1)
    .map(row =>
      Array.from(row.children)
        .map(cell => cell.textContent)
        .join(': ')
    );

const plot = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.chart-gauge')!;

/** What the drawing says, in its svgs. */
const drawn = (container: HTMLElement) =>
  Array.from(plot(container).querySelectorAll('text')).map(
    text => text.textContent
  );

const key = (container: HTMLElement) =>
  container.querySelector('.chart-gauge-key');

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetDevWarnings();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
  vi.restoreAllMocks();
});

describe('Gauge', () => {
  it('is a meter named by its label, in a figure of the same name', () => {
    renderGauge({ description: 'A little up on an hour ago.' });
    const figure = screen.getByRole('figure', { name: 'Line pressure' });
    const meter = within(figure).getByRole('meter', { name: 'Line pressure' });
    expect(meter).toHaveAttribute('aria-valuenow', '5.6');
    expect(meter).toHaveAttribute('aria-valuemin', '0');
    expect(meter).toHaveAttribute('aria-valuemax', '10');
    expect(meter).toHaveAttribute('aria-valuetext', '5.6 bar, Normal');
    expect(meter).toHaveAccessibleDescription('A little up on an hour ago.');
    expect(warn).not.toHaveBeenCalled();
  });

  it('lists everything it draws in the data table', () => {
    renderGauge({ value: 9.2 });
    expect(tableRows()).toEqual([
      'Reading: 9.2 bar',
      'Status: High limit crossed',
      'Normal range: 4 to 7 bar',
      'Low limit: Below 1.5 bar',
      'High limit: Above 8.5 bar',
      'An hour ago: 4.8 bar',
      'Scale: 0 to 10 bar',
    ]);
  });

  it.each([
    [5, 'Normal'],
    [7.6, 'Above normal'],
    [3, 'Below normal'],
    [9, 'High limit crossed'],
    [1, 'Low limit crossed'],
  ])('says in words that %s is: %s', (value, status) => {
    const { container } = renderGauge({ value });
    expect(screen.getByRole('meter')).toHaveAttribute(
      'aria-valuetext',
      `${value} bar, ${status}`
    );
    expect(drawn(container).join(' ')).toContain(status);
  });

  it('draws a shape of its own for each status', () => {
    const shapeOf = (props: Partial<GaugeProps>) => {
      const { container, unmount } = renderGauge({
        shape: 'straight',
        ...props,
      });
      const shape = container.querySelector('.chart-gauge-status svg');
      const html = Array.from(shape!.querySelectorAll('path, circle'))
        .map(mark => mark.getAttribute('d') ?? 'circle')
        .join();
      unmount();
      return html;
    };
    const shapes = [5, 7.6, 3, 9, null].map(value => shapeOf({ value }));
    expect(new Set(shapes).size).toBe(5);
  });

  it('is an image that says so with no reading', () => {
    const { container } = renderGauge({ value: null });
    expect(screen.queryByRole('meter')).toBeNull();
    expect(
      screen.getByRole('img', { name: 'Line pressure: No reading' })
    ).toBeInTheDocument();
    expect(drawn(container)).toContain('–');
    expect(tableRows()[0]).toBe('Reading: No reading');
    expect(tableRows().join()).not.toContain('Status');
    expect(warn).not.toHaveBeenCalled();
  });

  it('keeps the earlier pointer with no present one', () => {
    const pointers = (container: HTMLElement) =>
      container.querySelectorAll('path[stroke-linejoin="round"]');
    const { container } = renderGauge({ value: null, hasLegend: false });
    expect(pointers(container)).toHaveLength(1);
  });

  it('holds a reading off the scale to its end, and writes what it is', () => {
    const { container } = renderGauge({
      value: 11.4,
      normalRange: undefined,
      limits: undefined,
    });
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuenow', '10');
    expect(meter).toHaveAttribute(
      'aria-valuetext',
      '11.4 bar, Above the scale'
    );
    expect(drawn(container)).toContain('11.4 bar');
  });

  it('draws no pointer, ticks or limits on a scale of no size', () => {
    const { container } = renderGauge({ min: 10, max: 10 });
    expect(
      screen.getByRole('img', { name: 'Line pressure: 5.6 bar, Normal' })
    ).toBeInTheDocument();
    expect(container.querySelectorAll('pattern')).toHaveLength(0);
    expect(plot(container).innerHTML).not.toMatch(/NaN|Infinity/);
    expect(tableRows().join()).not.toContain('Scale');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('needs a min below its max');
  });

  it.each([
    { value: NaN },
    { value: Infinity },
    { previousValue: NaN },
    { min: NaN },
    { min: 10, max: 0 },
    { normalRange: [NaN, 4] as [number, number] },
    { normalRange: [20, 30] as [number, number] },
    { limits: [{ value: NaN, label: 'Broken' }] },
    { limits: [{ value: 40, label: 'Far' }] },
    { startAngle: 90, endAngle: 90 },
  ])('warns once of %o and never draws nonsense', props => {
    for (const shape of ['round', 'straight'] as const) {
      const { container } = renderGauge({ shape, ...props });
      expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    }
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('writes a minus sign, and a range with a word between its ends', () => {
    const { container } = renderGauge({
      value: -18,
      min: -40,
      max: 60,
      unit: ' °C',
      normalRange: [-10, 25],
      limits: [],
    });
    expect(drawn(container)).toEqual(
      expect.arrayContaining(['−40', '60', '−18 °C'])
    );
    expect(tableRows()).toContain('Normal range: −10 to 25 °C');
    expect(key(container)).toHaveTextContent('Normal −10 to 25 °C');
  });

  it('writes every value with valueFormatter, as it gives them', () => {
    const { container } = renderGauge({
      value: -5,
      min: -10,
      unit: undefined,
      valueFormatter: value => `<${value}>`,
    });
    expect(drawn(container)).toEqual(
      expect.arrayContaining(['<-10>', '<10>', '<-5>'])
    );
    expect(tableRows()).toContain('Scale: <-10> to <10>');
  });

  it('follows the locale', () => {
    render(
      <LocaleProvider locale="de-DE">
        <Gauge {...pressure} max={20000} value={12480.5} />
      </LocaleProvider>
    );
    expect(screen.getByRole('meter')).toHaveAttribute(
      'aria-valuetext',
      expect.stringContaining('12.480,5 bar')
    );
  });

  it('takes every word it writes from labels', () => {
    const labels = {
      normal: 'ok',
      aboveNormal: 'over',
      belowNormal: 'under',
      limitCrossed: (label: string) => `past ${label}`,
      withinLimits: 'within',
      aboveScale: 'off the top',
      belowScale: 'off the bottom',
      noReading: 'none',
      range: (low: string, high: string) => `${low}..${high}`,
      aboveLimit: (value: string) => `> ${value}`,
      belowLimit: (value: string) => `< ${value}`,
      measure: 'm',
      value: 'v',
      reading: 'r',
      status: 's',
      normalRange: 'n',
      scale: 'sc',
    };
    const { rerender } = renderGauge({ labels });
    const status = (props: Partial<GaugeProps>) => {
      rerender(<Gauge {...pressure} labels={labels} {...props} />);
      return screen.getByRole('meter').getAttribute('aria-valuetext');
    };
    expect(tableRows()).toEqual([
      'r: 5.6 bar',
      's: ok',
      'n: 4..7 bar',
      'Low limit: < 1.5 bar',
      'High limit: > 8.5 bar',
      'An hour ago: 4.8 bar',
      'sc: 0..10 bar',
    ]);
    expect(
      screen
        .getAllByRole('columnheader', { hidden: true })
        .map(cell => cell.textContent)
    ).toEqual(['m', 'v']);
    expect(status({ value: 8 })).toBe('8 bar, over');
    expect(status({ value: 2 })).toBe('2 bar, under');
    expect(status({ value: 9 })).toBe('9 bar, past High limit');
    expect(status({ normalRange: undefined })).toBe('5.6 bar, within');
    const bare = { normalRange: undefined, limits: undefined };
    expect(status({ ...bare, value: 12 })).toBe('12 bar, off the top');
    expect(status({ ...bare, value: -2 })).toBe('−2 bar, off the bottom');
    rerender(<Gauge {...pressure} labels={labels} value={null} />);
    expect(
      screen.getByRole('img', { name: 'Line pressure: none' })
    ).toBeInTheDocument();
  });

  it('draws the present pointer over the earlier one, which goes around it', () => {
    for (const props of [
      {},
      { shape: 'straight' },
      { shape: 'straight', orientation: 'vertical' },
    ] as const) {
      const { container, unmount } = renderGauge({
        previousValue: 5.6,
        ...props,
      });
      const [earlier, present] = Array.from(
        plot(container).querySelectorAll('path[stroke-linejoin="round"]')
      );
      expect(earlier).not.toHaveAttribute('fill');
      expect(present).toHaveAttribute('fill', 'currentColor');
      expect(earlier.getAttribute('d')).not.toBe(present.getAttribute('d'));
      unmount();
    }
  });

  it('tells limits from the normal range by hatching and by edges in the text color', () => {
    const { container } = renderGauge({ color: 'info' });
    const range = container.querySelector('path[fill="var(--bulma-info)"]');
    expect(range).toHaveAttribute('stroke', 'currentColor');
    const hatched = container.querySelectorAll('path[fill^="url(#"]');
    expect(hatched).toHaveLength(2);
    hatched.forEach(zone => {
      expect(zone).toHaveAttribute('stroke', 'currentColor');
      const id = zone.getAttribute('fill')!.slice(5, -1);
      const pattern = container.querySelector(`pattern[id="${id}"]`);
      expect(pattern!.querySelector('[fill="currentColor"]')).not.toBeNull();
    });
  });

  it('hatches each of two limits on one side in its own color', () => {
    const { container } = renderGauge({
      limits: [
        { value: 8, label: 'Warning', color: 'warning' },
        { value: 9, label: 'Trip' },
      ],
    });
    const fills = Array.from(container.querySelectorAll('pattern')).map(
      pattern => pattern.firstElementChild!.getAttribute('fill')
    );
    expect(fills).toEqual(['var(--bulma-warning)', 'var(--bulma-danger)']);
  });

  it('keys each mark, unless it is told not to', () => {
    const { container, rerender } = renderGauge();
    expect(key(container)).toHaveAttribute('aria-hidden', 'true');
    expect(
      Array.from(key(container)!.children).map(entry => entry.textContent)
    ).toEqual([
      'Normal 4 to 7 bar',
      'Low limit 1.5 bar',
      'High limit 8.5 bar',
      'An hour ago 4.8 bar',
    ]);
    const isBefore = () =>
      Boolean(
        key(container)!.compareDocumentPosition(screen.getByRole('meter')) &
        Node.DOCUMENT_POSITION_FOLLOWING
      );
    expect(isBefore()).toBe(false);
    rerender(<Gauge {...pressure} legendPosition="top" />);
    expect(isBefore()).toBe(true);
    rerender(<Gauge {...pressure} hasLegend={false} />);
    expect(key(container)).toBeNull();
    rerender(<Gauge label="Fan" value={5} />);
    expect(key(container)).toBeNull();
  });

  it('leaves out the ticks, the figures and the status it is told to', () => {
    const { container, rerender } = renderGauge({
      hasTicks: false,
      showStatus: false,
    });
    expect(drawn(container)).toEqual(['5.6 bar']);
    rerender(<Gauge {...pressure} hasTicks={false} showValue={false} />);
    expect(drawn(container)).toEqual(['Normal']);
    rerender(
      <Gauge
        {...pressure}
        hasTicks={false}
        showValue={false}
        showStatus={false}
      />
    );
    expect(drawn(container)).toEqual([]);
    expect(screen.getByRole('meter')).toHaveAttribute(
      'aria-valuetext',
      '5.6 bar, Normal'
    );
    expect(container.querySelector('.chart-gauge-reading')).toBeNull();
  });

  it('writes the figures under a ring too small to hold them', () => {
    const { container } = renderGauge({
      width: 100,
      max: 20000,
      value: 12480.5,
    });
    const beneath = container.querySelector('.chart-gauge-reading');
    expect(beneath).toHaveTextContent('12,480.5 bar');
    expect(beneath).toHaveTextContent('High limit crossed');
    expect(drawn(container)).not.toContain('12,480.5 bar');
  });

  it('gives a narrow ring its unit on a line of its own', () => {
    const texts = [120, 130, 140, 150, 160].map(width => {
      const { container, unmount } = renderGauge({ width, value: 12.55 });
      const all = drawn(container);
      unmount();
      return all;
    });
    expect(texts.some(all => all.includes('bar'))).toBe(true);
  });

  it('draws a straight scale across, and up', () => {
    const { container, rerender } = renderGauge({ shape: 'straight' });
    expect(drawn(container)).toEqual(['0', '10', '2.5', '5', '7.5']);
    expect(container.querySelector('.chart-gauge-reading')).toHaveTextContent(
      '5.6 barNormal'
    );
    rerender(
      <Gauge
        {...pressure}
        shape="straight"
        orientation="vertical"
        height={150}
      />
    );
    const svg = plot(container).querySelector('svg')!;
    expect(svg.style.height).toBe('150px');
    const y = (text: string) =>
      Number(
        Array.from(svg.querySelectorAll('text'))
          .find(tick => tick.textContent === text)!
          .getAttribute('y')
      );
    expect(y('0')).toBeGreaterThan(y('10'));
    rerender(
      <Gauge
        {...pressure}
        shape="straight"
        orientation="vertical"
        hasTicks={false}
      />
    );
    expect(drawn(container)).toEqual([]);
  });

  it('runs a straight scale from the right in a right-to-left page, and not a round one', () => {
    const places = (props: Partial<GaugeProps>, dir?: 'rtl') => {
      const { container, unmount } = render(
        <div dir={dir} style={dir ? { direction: dir } : undefined}>
          <Gauge {...pressure} {...props} />
        </div>
      );
      const x = (text: string) =>
        Number(
          Array.from(plot(container).querySelectorAll('text'))
            .find(tick => tick.textContent === text)!
            .getAttribute('x')
        );
      const order = Math.sign(x('10') - x('0'));
      unmount();
      return order;
    };
    expect(places({ shape: 'straight' })).toBe(1);
    expect(places({ shape: 'straight' }, 'rtl')).toBe(-1);
    expect(places({})).toBe(1);
    expect(places({}, 'rtl')).toBe(1);
  });

  it('is drawn on the server, in the direction the LocaleProvider gives', () => {
    const html = renderToStaticMarkup(
      <LocaleProvider dir="rtl">
        <Gauge {...pressure} shape="straight" />
      </LocaleProvider>
    );
    const host = document.createElement('div');
    host.innerHTML = html;
    const ticks = Array.from(host.querySelectorAll('.chart-gauge text'));
    expect(Number(ticks[0].getAttribute('x'))).toBeGreaterThan(
      Number(ticks[1].getAttribute('x'))
    );
    expect(renderToStaticMarkup(<Gauge {...pressure} />)).toContain(
      'role="meter"'
    );
  });

  it('hydrates with nothing to say', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const host = document.createElement('div');
    document.body.append(host);
    host.innerHTML = renderToString(<Gauge {...pressure} />);
    // React 18 warns about a layout effect it renders to a string, and jsdom's
    // window is why there's one here. A server has none.
    error.mockClear();
    const root = await act(async () =>
      hydrateRoot(host, <Gauge {...pressure} />)
    );
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
  });

  it('fits itself to the size the browser gives it, and to a new one', () => {
    let width = 300;
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(
      () => width
    );
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(
      () => 180
    );
    let resize = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe() {}
        disconnect = disconnect;
      }
    );
    const { container, unmount } = renderGauge();
    const box = () =>
      plot(container).querySelector('svg')!.getAttribute('viewBox');
    expect(box()).toBe('0 0 300 180');
    width = 150;
    act(() => resize());
    expect(box()).toBe('0 0 150 180');
    unmount();
    expect(disconnect).toHaveBeenCalled();
    vi.unstubAllGlobals();

    const flat = renderGauge({ shape: 'straight' });
    expect(
      plot(flat.container).querySelector('svg')!.getAttribute('viewBox')
    ).toBe('0 0 150 60');
  });

  it('keeps watching its size when it changes shape', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
    const watched = new Set<Element>();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        element: Element | undefined;
        observe(element: Element) {
          this.element = element;
          watched.add(element);
        }
        disconnect() {
          watched.delete(this.element!);
        }
      }
    );
    const { container, rerender } = renderGauge({
      shape: 'straight',
      orientation: 'vertical',
    });
    expect([...watched]).toEqual([]);
    rerender(<Gauge {...pressure} shape="straight" />);
    expect([...watched]).toEqual([plot(container)]);
    rerender(<Gauge {...pressure} />);
    expect([...watched]).toEqual([plot(container)]);
    vi.unstubAllGlobals();
  });

  it('writes a unit set off by a space smaller, and another as part of the figures', () => {
    const { container, rerender } = renderGauge();
    const small = () =>
      Array.from(container.querySelectorAll('tspan')).map(
        part => part.textContent
      );
    expect(small()).toEqual([' bar']);
    rerender(<Gauge {...pressure} unit="%" />);
    expect(small()).toEqual([]);
    expect(drawn(container)).toContain('5.6%');
  });

  it('takes a shared config that is read-only', () => {
    const shared = {
      label: 'Line pressure',
      max: 10,
      normalRange: [4, 7],
      limits: [{ value: 1.5, label: 'Low limit', when: 'below' }],
    } as const;
    const { container } = render(<Gauge {...shared} value={1} />);
    expect(container.querySelector('table')).toHaveTextContent(
      'Low limit crossed'
    );
  });

  it('takes a prefix on its classes', () => {
    const { container } = render(
      <ConfigProvider classPrefix="my-">
        <Gauge {...pressure} shape="straight" />
      </ConfigProvider>
    );
    expect(container.querySelector('.my-chart-gauge')).not.toBeNull();
    expect(container.querySelector('.my-chart-gauge-key')).toHaveClass(
      'my-is-flex'
    );
    expect(container.querySelector('.chart-gauge')).toBeNull();
  });

  it('gives its root the helper props, other attributes and the ref', () => {
    const ref = createRef<HTMLElement>();
    render(<Gauge {...pressure} ref={ref} mb="5" data-testid="gauge" />);
    expect(ref.current).toBe(screen.getByTestId('gauge'));
    expect(ref.current).toHaveClass('chart', 'mb-5');
  });

  it('says nothing in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    renderGauge({ value: NaN });
    expect(warn).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
});
