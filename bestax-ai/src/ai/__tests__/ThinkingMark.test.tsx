import { createRef } from 'react';
import { act, render, screen } from '@testing-library/react';
import { ConfigProvider } from '@allxsmith/bestax-bulma';
import { ThinkingMark, type ThinkingMarkShape } from '../ThinkingMark';
import { installPathGeometry } from '../../internal/thinkingMark/__tests__/geometry';

const SQUARE: ThinkingMarkShape = {
  viewBox: '0 0 10 10',
  paths: [{ d: 'M0 0 L10 0 L10 10 L0 10 Z', fill: '#000000' }],
};
const DIAMOND: ThinkingMarkShape = {
  viewBox: '0 0 10 10',
  paths: [
    { d: 'M5 0 L10 5 L5 10 L0 5 Z', fill: '#ffffff' },
    { d: 'M5 4 L6 5 L5 6 L4 5 Z', fill: '#ff0000' },
  ],
};
const PLAIN: ThinkingMarkShape = {
  viewBox: '0 0 10 10',
  paths: [{ d: 'M1 1 L9 1 L9 9 L1 9 Z' }],
};

const mark = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.thinking-mark')!;
const layerNames = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.thinking-mark-layer')).map(layer =>
    layer.className.replace('thinking-mark-layer', '').trim()
  );
const frames = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[data-frame]'));
const shown = (container: HTMLElement) =>
  frames(container).map(frame => Number(frame.style.opacity));
const paths = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('path[data-layer]')).map(path => ({
    d: path.getAttribute('d'),
    fill: path.getAttribute('fill'),
  }));

/** Runs the page's clock on, a frame at a time. */
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

/** Answers the reduced-motion media query for the test. */
const preferReducedMotion = (matches: boolean) => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }) as unknown as typeof window.matchMedia;
};

/** A CSS animation as the Web Animations API hands it over. */
const fakeAnimation = (animationName: string, currentIteration: number) => {
  let finish!: () => void;
  let cancel!: (reason: unknown) => void;
  const finished = new Promise<void>((resolve, reject) => {
    finish = resolve;
    cancel = reject;
  });
  const updateTiming = vi.fn();
  return {
    animation: {
      animationName,
      finished,
      effect: {
        getComputedTiming: () => ({ currentIteration }),
        updateTiming,
      },
    },
    updateTiming,
    finish,
    cancel,
  };
};

type FakeAnimation = ReturnType<typeof fakeAnimation>;
const withAnimations = (...list: FakeAnimation[]) => {
  const getAnimations = vi.fn(() => list.map(each => each.animation));
  Object.assign(HTMLElement.prototype, { getAnimations });
  return getAnimations;
};

const originalMatchMedia = window.matchMedia;

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
  });
});

afterEach(() => {
  vi.useRealTimers();
  window.matchMedia = originalMatchMedia;
  delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
});

describe('ThinkingMark', () => {
  describe('what it draws', () => {
    it('draws an image as decoration, with a gentle squish and turn', () => {
      const { container } = render(<ThinkingMark src="/logo.svg" />);
      const root = mark(container);
      expect(root.tagName).toBe('SPAN');
      expect(root).toHaveAttribute('aria-hidden', 'true');
      expect(root).not.toHaveAttribute('role');
      expect(root).toHaveClass('thinking-mark', 'is-active');
      const image = root.querySelector('img')!;
      expect(image).toHaveAttribute('src', '/logo.svg');
      expect(image).toHaveAttribute('alt', '');
      expect(layerNames(container)).toEqual(['is-squish', 'is-turn']);
      // One image is no series, and needs no filter.
      expect(frames(container)).toHaveLength(0);
      expect(root.querySelector('svg')).toBeNull();
    });

    it('becomes an image with a name when it has a label', () => {
      render(<ThinkingMark src="/logo.svg" label="Thinking" />);
      const root = screen.getByRole('img', { name: 'Thinking' });
      expect(root).not.toHaveAttribute('aria-hidden');
    });

    it('lets the caller’s own attributes win', () => {
      const { container } = render(
        <ThinkingMark src="/logo.svg" aria-hidden={false} data-testid="mark" />
      );
      expect(mark(container)).toHaveAttribute('aria-hidden', 'false');
      expect(mark(container)).toHaveAttribute('data-testid', 'mark');
    });

    it('draws an element given as children', () => {
      const { container } = render(
        <ThinkingMark>
          <svg data-testid="art" />
        </ThinkingMark>
      );
      expect(
        container.querySelector('.thinking-mark-frame > [data-testid="art"]')
      ).not.toBeNull();
    });

    it('takes frames before src, and src before children', () => {
      const { container, rerender } = render(
        <ThinkingMark src="/one.svg" frames={['/two.svg', '/three.svg']}>
          <i />
        </ThinkingMark>
      );
      expect(
        Array.from(container.querySelectorAll('img')).map(image =>
          image.getAttribute('src')
        )
      ).toEqual(['/two.svg', '/three.svg']);
      rerender(
        <ThinkingMark src="/one.svg" frames={[]}>
          <i />
        </ThinkingMark>
      );
      expect(container.querySelector('img')).toHaveAttribute('src', '/one.svg');
      expect(container.querySelector('i')).toBeNull();
    });

    it('draws nothing inside when it’s given no art', () => {
      const { container } = render(<ThinkingMark effects={[]} />);
      expect(
        container.querySelector('.thinking-mark-frame')
      ).toBeEmptyDOMElement();
    });

    it('draws a shape as an SVG, its paths in their fills or the text’s color', () => {
      const { container } = render(<ThinkingMark frames={[PLAIN, DIAMOND]} />);
      const [first, second] = Array.from(
        container.querySelectorAll('.thinking-mark-frame > svg')
      );
      expect(first).toHaveAttribute('viewBox', '0 0 10 10');
      expect(first).toHaveAttribute('aria-hidden', 'true');
      expect(first.querySelector('path')).toHaveAttribute(
        'fill',
        'currentColor'
      );
      expect(second.querySelectorAll('path')).toHaveLength(2);
      expect(second.querySelector('path')).toHaveAttribute('fill', '#ffffff');
    });

    it('takes a size on Icon’s scale', () => {
      const { container, rerender } = render(<ThinkingMark src="/logo.svg" />);
      expect(mark(container).className).not.toMatch(/is-(small|medium|large)/);
      for (const size of ['small', 'medium', 'large'] as const) {
        rerender(<ThinkingMark src="/logo.svg" size={size} />);
        expect(mark(container)).toHaveClass(`is-${size}`);
      }
    });

    it('prefixes every class with the ConfigProvider’s classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <ThinkingMark
            frames={[PLAIN]}
            size="large"
            effects={['fan', 'spin', 'fuzz']}
          />
        </ConfigProvider>
      );
      const classes = Array.from(container.querySelectorAll('[class]')).flatMap(
        element => Array.from(element.classList)
      );
      expect(classes.length).toBeGreaterThan(10);
      for (const name of classes) expect(name).toMatch(/^bestax-/);
      expect(classes).toEqual(
        expect.arrayContaining([
          'bestax-thinking-mark',
          'bestax-is-large',
          'bestax-is-active',
          'bestax-thinking-mark-layer',
          'bestax-is-spin',
          'bestax-thinking-mark-fan',
          'bestax-is-fan-a',
          'bestax-thinking-mark-frames',
          'bestax-thinking-mark-frame',
          'bestax-thinking-mark-defs',
        ])
      );
    });

    it('forwards its ref, and takes helper props, a class and a style on the root', () => {
      const ref = createRef<HTMLSpanElement>();
      const { container } = render(
        <ThinkingMark
          ref={ref}
          src="/logo.svg"
          mt="3"
          textColor="primary"
          bgColor="light"
          className="mine"
          style={{ outline: '1px solid' }}
        />
      );
      const root = mark(container);
      expect(ref.current).toBe(root);
      expect(root).toHaveClass(
        'mt-3',
        'has-text-primary',
        'has-background-light',
        'mine'
      );
      expect(root.style.outline).toBe('1px solid');
    });
  });

  describe('effects', () => {
    it('gives each effect a layer of its own, the filters outermost and the spin innermost', () => {
      const { container } = render(
        <ThinkingMark
          src="/logo.svg"
          effects={[
            'spin',
            'turn',
            'pulse',
            'collapse',
            'pop-x',
            'pop-y',
            'squish',
            'blur',
            'fade',
          ]}
        />
      );
      expect(layerNames(container)).toEqual([
        'is-fade',
        'is-blur',
        'is-squish',
        'is-pop-y',
        'is-pop-x',
        'is-collapse',
        'is-pulse',
        'is-turn',
        'is-spin',
      ]);
      // Each layer holds the next.
      const layers = container.querySelectorAll('.thinking-mark-layer');
      layers.forEach((layer, index) => {
        if (index > 0)
          expect(layers[index - 1]).toContainElement(layer as HTMLElement);
      });
    });

    it('moves nothing with an empty list, and skips a name it doesn’t know', () => {
      const { container, rerender } = render(
        <ThinkingMark src="/logo.svg" effects={[]} />
      );
      expect(layerNames(container)).toEqual([]);
      rerender(
        <ThinkingMark
          src="/logo.svg"
          effects={['wobble' as 'spin', 'flow', 'spin']}
        />
      );
      // The flow needs a shape, so an image only spins.
      expect(layerNames(container)).toEqual(['is-spin']);
    });

    it('opens four copies of the mark for the fan, below the mark itself', () => {
      const { container } = render(
        <ThinkingMark src="/logo.svg" effects={['fan']} />
      );
      const copies = container.querySelectorAll('.thinking-mark-fan');
      expect(
        Array.from(copies).map(copy => copy.className.match(/is-fan-\w/)?.[0])
      ).toEqual(['is-fan-a', 'is-fan-b', 'is-fan-c', 'is-fan-d']);
      copies.forEach(copy => expect(copy).toHaveClass('is-running'));
      expect(container.querySelectorAll('img')).toHaveLength(5);
    });
  });

  describe('pacing', () => {
    const duration = (container: HTMLElement) =>
      mark(container).style.getPropertyValue('--bulma-thinking-mark-duration');

    it('writes the loop’s length for the stylesheet, 3200ms unless told', () => {
      const { container, rerender } = render(<ThinkingMark src="/logo.svg" />);
      expect(duration(container)).toBe('3200ms');
      rerender(<ThinkingMark src="/logo.svg" duration={5000} />);
      expect(duration(container)).toBe('5000ms');
    });

    it('takes a loop shorter than 1000ms as 1000, so nothing flashes', () => {
      const { container, rerender } = render(
        <ThinkingMark src="/logo.svg" duration={120} />
      );
      expect(duration(container)).toBe('1000ms');
      rerender(<ThinkingMark src="/logo.svg" duration={0} />);
      expect(duration(container)).toBe('1000ms');
      rerender(<ThinkingMark src="/logo.svg" duration={-50} />);
      expect(duration(container)).toBe('1000ms');
    });

    it('keeps the default for a length that isn’t a number', () => {
      const { container, rerender } = render(
        <ThinkingMark src="/logo.svg" duration={Number.NaN} />
      );
      expect(duration(container)).toBe('3200ms');
      rerender(<ThinkingMark src="/logo.svg" duration={Infinity} />);
      expect(duration(container)).toBe('3200ms');
    });

    it('gives each frame half the loop unless told, and 500ms at least', async () => {
      const series = (props: { duration?: number; interval?: number }) =>
        render(
          <ThinkingMark
            frames={['/a.svg', '/b.svg']}
            transition="swap"
            effects={[]}
            {...props}
          />
        );
      const changing = (container: HTMLElement) =>
        frames(container)[0].style.transform !== '';
      // Half of 2000: a frame holds for 400ms of its 1000, then changes.
      const half = series({ duration: 2000 });
      await advance(380);
      expect(changing(half.container)).toBe(false);
      await advance(100);
      expect(changing(half.container)).toBe(true);
      half.unmount();

      // Told 3000, it holds for 1200.
      const told = series({ duration: 2000, interval: 3000 });
      await advance(1150);
      expect(changing(told.container)).toBe(false);
      await advance(150);
      expect(changing(told.container)).toBe(true);
      told.unmount();

      // 10ms would flash, so it's 500, which holds for 200.
      const quick = series({ interval: 10 });
      await advance(180);
      expect(changing(quick.container)).toBe(false);
      await advance(80);
      expect(changing(quick.container)).toBe(true);
      await advance(260);
      expect(shown(quick.container)).toEqual([0, 1]);
    });
  });

  describe('a series of images', () => {
    it('holds each frame, then swaps it for the next: one shrinks away, the next pops in', async () => {
      const { container } = render(
        <ThinkingMark
          frames={['/a.svg', '/b.svg', '/c.svg']}
          transition="swap"
          effects={[]}
          interval={1000}
        />
      );
      const [a, b] = frames(container);
      expect(shown(container)).toEqual([1, 0, 0]);
      // Held for the first 400ms.
      await advance(390);
      expect(shown(container)).toEqual([1, 0, 0]);
      expect(a.style.transform).toBe('');
      // The first half of the change: the first frame shrinks and turns.
      await advance(160);
      expect(shown(container)).toEqual([1, 0, 0]);
      expect(a.style.transform).toMatch(/^scale\(0\.\d+\) rotate\(-\d/);
      // The second half: the next one pops in.
      await advance(250);
      expect(shown(container)).toEqual([0, 1, 0]);
      expect(b.style.transform).toMatch(/^scale\(\d\.\d+\) rotate\(\d/);
      // And holds.
      await advance(300);
      expect(shown(container)).toEqual([0, 1, 0]);
      expect(b.style.transform).toBe('');
      // The last frame goes back to the first.
      await advance(1000);
      expect(shown(container)).toEqual([0, 0, 1]);
      await advance(1000);
      expect(shown(container)).toEqual([1, 0, 0]);
    });

    it('blurs one frame out as the next comes into focus', async () => {
      const { container } = render(
        <ThinkingMark
          frames={['/a.svg', '/b.svg']}
          transition="blur"
          effects={[]}
          interval={1000}
        />
      );
      const [a, b] = frames(container);
      await advance(700);
      expect(Number(a.style.opacity) + Number(b.style.opacity)).toBeCloseTo(1);
      expect(Number(a.style.opacity)).toBeGreaterThan(0);
      expect(Number(b.style.opacity)).toBeGreaterThan(0);
      expect(a.style.filter).toMatch(/^blur\(\d+\.\d+px\)$/);
      expect(b.style.filter).toMatch(/^blur\(\d+\.\d+px\)$/);
      expect(a.style.transform).toMatch(/^scale\(0\.9/);
      expect(b.style.transform).toMatch(/^scale\(1\.0/);
      await advance(400);
      expect(shown(container)).toEqual([0, 1]);
      expect(b.style.filter).toBe('');
    });

    it('melts one frame into the next through the goo filter, only while it changes', async () => {
      const { container } = render(
        <ThinkingMark
          frames={['/a.svg', '/b.svg']}
          transition="goo"
          effects={[]}
          interval={1000}
        />
      );
      const group = container.querySelector<HTMLElement>('[data-frames]')!;
      const filter = container.querySelector('filter')!;
      const blur = container.querySelector('feGaussianBlur')!;
      expect(group.style.filter).toBe('');
      await advance(700);
      expect(group.style.filter).toContain(`#${filter.id}`);
      expect(filter.id).toMatch(/^thinking-mark-[a-zA-Z0-9]+-goo$/);
      expect(Number(blur.getAttribute('stdDeviation'))).toBeGreaterThan(0);
      expect(Number(frames(container)[1].style.opacity)).toBeGreaterThan(0);
      await advance(400);
      expect(group.style.filter).toBe('');
      expect(shown(container)).toEqual([0, 1]);
    });

    it('melts a series that can’t morph: one with an image in it, or shapes the page can’t measure', () => {
      const mixed = render(<ThinkingMark frames={[SQUARE, '/b.svg']} />);
      expect(mixed.container.querySelector('feGaussianBlur')).not.toBeNull();
      expect(frames(mixed.container)).toHaveLength(2);
      mixed.unmount();
      // jsdom has no path geometry.
      const shapes = render(<ThinkingMark frames={[SQUARE, DIAMOND]} />);
      expect(shapes.container.querySelector('feGaussianBlur')).not.toBeNull();
      expect(frames(shapes.container)).toHaveLength(2);
      expect(shapes.container.querySelector('[data-layer]')).toBeNull();
    });
  });

  describe('a series of shapes', () => {
    let restore: () => void;
    beforeEach(() => {
      restore = installPathGeometry();
    });
    afterEach(() => restore());

    const series = (props: Partial<Parameters<typeof ThinkingMark>[0]> = {}) =>
      render(
        <ThinkingMark
          frames={[SQUARE, DIAMOND]}
          effects={[]}
          interval={1000}
          {...props}
        />
      );

    it('draws the first shape as given, with a path for every layer the series has', () => {
      const { container } = series();
      expect(container.querySelectorAll('svg')).toHaveLength(1);
      expect(paths(container)).toEqual([
        { d: SQUARE.paths[0].d, fill: '#000000' },
        // The square has no second path: it grows one, in its last fill.
        { d: '', fill: '#000000' },
      ]);
      expect(frames(container)).toHaveLength(0);
    });

    it('changes one outline into the next, mixing the fills, then holds the next as given', async () => {
      const { container } = series();
      await advance(390);
      expect(paths(container)[0].d).toBe(SQUARE.paths[0].d);
      await advance(310);
      const [outer, inner] = paths(container);
      expect(outer.d).toMatch(/^M-?\d+\.\d -?\d+\.\dL.*Z$/);
      expect(outer.d).not.toBe(SQUARE.paths[0].d);
      expect(outer.fill).toMatch(/^rgb\(\d+ \d+ \d+\)$/);
      // The layer the square lacks grows from its middle.
      expect(inner.d).toMatch(/^M\d/);
      await advance(320);
      expect(paths(container)).toEqual([
        { d: DIAMOND.paths[0].d, fill: '#ffffff' },
        { d: DIAMOND.paths[1].d, fill: '#ff0000' },
      ]);
      // And back to the first, whose missing layer is a point again.
      await advance(1000);
      const back = paths(container);
      expect(back[0]).toEqual({ d: SQUARE.paths[0].d, fill: '#000000' });
      expect(back[1].d).toBe(`M5.0 5.0${'L5.0 5.0'.repeat(119)}Z`);
    });

    it('draws a shape from another viewBox fitted into the first shape’s, held or changing', async () => {
      const BIG: ThinkingMarkShape = {
        viewBox: '0 0 100 100',
        paths: [{ d: 'M10 10 L90 10 L90 90 L10 90 Z', fill: '#ffffff' }],
      };
      const { container } = render(
        <ThinkingMark frames={[SQUARE, BIG]} effects={[]} interval={1000} />
      );
      expect(container.querySelector('svg')).toHaveAttribute(
        'viewBox',
        '0 0 10 10'
      );
      const numbers = () =>
        (paths(container)[0].d!.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
      // Halfway through the change, and then held on the second shape: no
      // point leaves the first shape's box.
      await advance(700);
      expect(Math.max(...numbers())).toBeLessThanOrEqual(10);
      await advance(320);
      const held = numbers();
      expect(Math.min(...held)).toBe(1);
      expect(Math.max(...held)).toBe(9);
    });

    it('doesn’t measure again for a series written inline, new on each render', async () => {
      const appended = vi.spyOn(document.body, 'appendChild');
      const { rerender } = series();
      const measured = () =>
        appended.mock.calls.filter(
          ([node]) => (node as Element).tagName === 'svg'
        ).length;
      expect(measured()).toBe(1);
      rerender(
        <ThinkingMark
          frames={[
            { ...SQUARE, paths: [...SQUARE.paths] },
            { ...DIAMOND, paths: [...DIAMOND.paths] },
          ]}
          effects={[]}
          interval={1000}
        />
      );
      await advance(32);
      expect(measured()).toBe(1);
      appended.mockRestore();
    });

    it('ripples a single shape’s outline with the flow, and leaves it as given at the loop’s end', async () => {
      const { container } = render(
        <ThinkingMark frames={[PLAIN]} effects={['flow']} duration={2000} />
      );
      expect(paths(container)).toEqual([
        { d: PLAIN.paths[0].d, fill: 'currentColor' },
      ]);
      await advance(1000);
      const rippled = paths(container)[0].d!;
      expect(rippled).toMatch(/^M-?\d+\.\d -?\d+\.\dL/);
      expect(rippled).not.toBe(PLAIN.paths[0].d);
      await advance(500);
      expect(paths(container)[0].d).not.toBe(rippled);
    });

    it('flows over a series as it morphs', async () => {
      const { container } = series({ effects: ['flow'], duration: 2000 });
      // Holding the first frame, the flow still moves it.
      await advance(300);
      expect(paths(container)[0].d).not.toBe(SQUARE.paths[0].d);
    });

    it('leaves a single shape alone when the flow isn’t on', () => {
      const { container } = render(<ThinkingMark frames={[PLAIN]} />);
      expect(container.querySelector('[data-layer]')).toBeNull();
      expect(container.querySelector('path')).toHaveAttribute(
        'd',
        PLAIN.paths[0].d
      );
    });

    it('takes another transition for shapes when told', async () => {
      const { container } = series({ transition: 'swap' });
      expect(frames(container)).toHaveLength(2);
      expect(container.querySelector('[data-layer]')).toBeNull();
      await advance(1010);
      expect(shown(container)).toEqual([0, 1]);
    });
  });

  describe('the fuzz', () => {
    it('roughens the mark through a filter of its own, whose grain changes and whose strength swells over the loop', async () => {
      const { container } = render(
        <ThinkingMark src="/logo.svg" effects={['fuzz']} duration={2000} />
      );
      const filter = container.querySelector('filter')!;
      const layer = container.querySelector<HTMLElement>(
        '.thinking-mark-layer'
      )!;
      const map = container.querySelector('feDisplacementMap')!;
      const noise = container.querySelector('feTurbulence')!;
      expect(filter.id).toMatch(/-fuzz$/);
      expect(layer.style.filter).toContain(`#${filter.id}`);
      expect(map).toHaveAttribute('scale', '0');
      await advance(1000);
      // jsdom lays nothing out, so it draws for a 24px box.
      expect(Number(map.getAttribute('scale'))).toBeCloseTo(24 * 0.11, 1);
      expect(noise).toHaveAttribute('baseFrequency', '0.1750');
      const seed = noise.getAttribute('seed');
      await advance(220);
      expect(noise.getAttribute('seed')).not.toBe(seed);
      await advance(780);
      expect(Number(map.getAttribute('scale'))).toBeLessThan(0.1);
    });

    it('sizes the grain and the strength to the box it measures', async () => {
      const width = vi
        .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
        .mockReturnValue(48);
      const { container } = render(
        <ThinkingMark src="/logo.svg" effects={['fuzz']} duration={2000} />
      );
      await advance(1000);
      expect(
        Number(
          container.querySelector('feDisplacementMap')!.getAttribute('scale')
        )
      ).toBeCloseTo(48 * 0.11, 1);
      expect(container.querySelector('feTurbulence')).toHaveAttribute(
        'baseFrequency',
        '0.0875'
      );
      width.mockRestore();
    });
  });

  describe('reduced motion', () => {
    it('holds the mark still on its first frame, with no effect and no copies', async () => {
      preferReducedMotion(true);
      const { container } = render(
        <ThinkingMark
          frames={['/a.svg', '/b.svg']}
          transition="swap"
          effects={['spin', 'fan', 'fuzz']}
          interval={1000}
        />
      );
      const root = mark(container);
      // Every layer is there, and none of them runs.
      expect(layerNames(container)).toEqual(['', '']);
      expect(container.querySelector('.thinking-mark-fan')).toBeNull();
      expect(
        container.querySelector<HTMLElement>('.thinking-mark-layer')!.style
          .filter
      ).toBe('');
      await advance(3000);
      expect(shown(container)).toEqual([1, 0]);
      expect(frames(container)[0].style.transform).toBe('');
      expect(container.querySelector('feDisplacementMap')).toHaveAttribute(
        'scale',
        '0.00'
      );
      // It's still on, which the text beside it says.
      expect(root).toHaveClass('is-active');
    });

    it('holds a series of shapes on the first, as given', async () => {
      const restore = installPathGeometry();
      preferReducedMotion(true);
      const { container } = render(
        <ThinkingMark
          frames={[SQUARE, DIAMOND]}
          effects={['flow']}
          interval={600}
        />
      );
      await advance(2000);
      expect(paths(container)[0]).toEqual({
        d: SQUARE.paths[0].d,
        fill: '#000000',
      });
      restore();
    });

    it('moves when the reader hasn’t asked for less', async () => {
      preferReducedMotion(false);
      const { container } = render(
        <ThinkingMark
          frames={['/a.svg', '/b.svg']}
          transition="swap"
          interval={1000}
        />
      );
      expect(layerNames(container)).toEqual(['is-squish', 'is-turn']);
      await advance(1010);
      expect(shown(container)).toEqual([0, 1]);
    });
  });

  describe('isActive', () => {
    it('starts still when it’s off', async () => {
      const { container } = render(
        <ThinkingMark
          frames={['/a.svg', '/b.svg']}
          transition="swap"
          effects={['spin', 'fan']}
          interval={1000}
          isActive={false}
        />
      );
      expect(mark(container)).not.toHaveClass('is-active');
      expect(layerNames(container)).toEqual(['']);
      expect(container.querySelector('.thinking-mark-fan')).toBeNull();
      await advance(1500);
      expect(shown(container)).toEqual([1, 0]);
    });

    it('lets each effect finish the cycle it’s in, then settles', async () => {
      const spin = fakeAnimation('thinking-mark-spin', 2);
      const squish = fakeAnimation('thinking-mark-squish', 5);
      // An animation of the art's own isn't the mark's to end.
      const own = fakeAnimation('logo-shimmer', 9);
      const getAnimations = withAnimations(spin, squish, own);
      const { container, rerender } = render(
        <ThinkingMark src="/logo.svg" effects={['spin', 'squish']} />
      );
      rerender(
        <ThinkingMark
          src="/logo.svg"
          effects={['spin', 'squish']}
          isActive={false}
        />
      );
      expect(getAnimations).toHaveBeenCalledWith({ subtree: true });
      expect(spin.updateTiming).toHaveBeenCalledWith({ iterations: 3 });
      expect(squish.updateTiming).toHaveBeenCalledWith({ iterations: 6 });
      expect(own.updateTiming).not.toHaveBeenCalled();
      // Still running until both are done.
      expect(mark(container)).not.toHaveClass('is-active');
      expect(layerNames(container)).toEqual(['is-squish', 'is-spin']);
      await act(async () => {
        spin.finish();
      });
      expect(layerNames(container)).toEqual(['is-squish', 'is-spin']);
      await act(async () => {
        squish.finish();
      });
      expect(layerNames(container)).toEqual(['', '']);
    });

    it('settles when an effect is taken away before its cycle ends', async () => {
      const spin = fakeAnimation('thinking-mark-spin', 0);
      withAnimations(spin);
      const { container, rerender } = render(
        <ThinkingMark src="/logo.svg" effects={['spin']} />
      );
      rerender(
        <ThinkingMark src="/logo.svg" effects={['spin']} isActive={false} />
      );
      await act(async () => {
        spin.cancel(new DOMException('gone', 'AbortError'));
      });
      expect(layerNames(container)).toEqual(['']);
    });

    it('goes on from where it is when it’s started again before it settles', async () => {
      const spin = fakeAnimation('thinking-mark-spin', 1);
      withAnimations(spin);
      const { container, rerender } = render(
        <ThinkingMark src="/logo.svg" effects={['spin']} />
      );
      rerender(
        <ThinkingMark src="/logo.svg" effects={['spin']} isActive={false} />
      );
      expect(spin.updateTiming).toHaveBeenLastCalledWith({ iterations: 2 });
      rerender(<ThinkingMark src="/logo.svg" effects={['spin']} />);
      expect(spin.updateTiming).toHaveBeenLastCalledWith({
        iterations: Infinity,
      });
      // The cycle it would have ended on ends, and it keeps going.
      await act(async () => {
        spin.finish();
      });
      expect(layerNames(container)).toEqual(['is-spin']);
      expect(mark(container)).toHaveClass('is-active');
    });

    it('settles at once where the browser can’t say when an effect ends', async () => {
      const { container, rerender } = render(
        <ThinkingMark src="/logo.svg" effects={['spin']} />
      );
      expect(layerNames(container)).toEqual(['is-spin']);
      rerender(
        <ThinkingMark src="/logo.svg" effects={['spin']} isActive={false} />
      );
      await act(async () => {});
      expect(layerNames(container)).toEqual(['']);
    });

    it('takes a series back to its first frame before it settles, and starts from there again', async () => {
      const props = {
        frames: ['/a.svg', '/b.svg', '/c.svg'],
        transition: 'swap' as const,
        effects: ['spin' as const],
        interval: 1000,
      };
      const { container, rerender } = render(<ThinkingMark {...props} />);
      // On the second frame, at rest.
      await advance(1200);
      expect(shown(container)).toEqual([0, 1, 0]);
      rerender(<ThinkingMark {...props} isActive={false} />);
      await act(async () => {});
      // The effects are done (jsdom), and the series is on its way home.
      expect(layerNames(container)).toEqual(['is-spin']);
      await advance(200);
      expect(frames(container)[1].style.transform).toMatch(/^scale\(0/);
      await advance(500);
      expect(shown(container)).toEqual([1, 0, 0]);
      expect(frames(container)[0].style.transform).toBe('');
      expect(layerNames(container)).toEqual(['']);
      // It stays there.
      await advance(3000);
      expect(shown(container)).toEqual([1, 0, 0]);
      // Started again, it begins from the first frame's hold.
      rerender(<ThinkingMark {...props} />);
      expect(layerNames(container)).toEqual(['is-spin']);
      await advance(390);
      expect(shown(container)).toEqual([1, 0, 0]);
      await advance(650);
      expect(shown(container)).toEqual([0, 1, 0]);
    });

    it('finishes a change that’s under way before it heads back', async () => {
      const props = {
        frames: ['/a.svg', '/b.svg', '/c.svg'],
        transition: 'blur' as const,
        effects: [],
        interval: 1000,
      };
      const { container, rerender } = render(<ThinkingMark {...props} />);
      // Midway from the second frame to the third.
      await advance(1700);
      rerender(<ThinkingMark {...props} isActive={false} />);
      await advance(50);
      expect(Number(frames(container)[2].style.opacity)).toBeGreaterThan(0);
      await advance(260);
      // On the third, and leaving it for the first.
      await advance(300);
      const [a, , c] = shown(container);
      expect(a).toBeGreaterThan(0);
      expect(c).toBeGreaterThan(0);
      expect(a + c).toBeCloseTo(1);
      await advance(400);
      expect(shown(container)).toEqual([1, 0, 0]);
    });

    it('settles at once from the first frame’s hold', async () => {
      const props = {
        frames: ['/a.svg', '/b.svg'],
        transition: 'swap' as const,
        effects: ['spin' as const],
        interval: 1000,
      };
      const { container, rerender } = render(<ThinkingMark {...props} />);
      await advance(100);
      rerender(<ThinkingMark {...props} isActive={false} />);
      await advance(32);
      expect(layerNames(container)).toEqual(['']);
      expect(shown(container)).toEqual([1, 0]);
    });

    it('lets the fuzz finish its cycle, where its strength is nothing', async () => {
      const props = {
        src: '/logo.svg',
        effects: ['fuzz' as const],
        duration: 2000,
      };
      const { container, rerender } = render(<ThinkingMark {...props} />);
      const map = container.querySelector('feDisplacementMap')!;
      const layer = container.querySelector<HTMLElement>(
        '.thinking-mark-layer'
      )!;
      await advance(800);
      rerender(<ThinkingMark {...props} isActive={false} />);
      await advance(200);
      // Still fuzzing, midway through the cycle.
      expect(Number(map.getAttribute('scale'))).toBeGreaterThan(2);
      expect(layer.style.filter).not.toBe('');
      await advance(1050);
      expect(map).toHaveAttribute('scale', '0.00');
      expect(layer.style.filter).toBe('');
    });

    it('lets a flowing series finish both: back to the first shape, as given', async () => {
      const restore = installPathGeometry();
      const props = {
        frames: [SQUARE, DIAMOND],
        effects: ['flow' as const],
        interval: 1000,
        duration: 4000,
      };
      const { container, rerender } = render(<ThinkingMark {...props} />);
      await advance(1200);
      rerender(<ThinkingMark {...props} isActive={false} />);
      // Home by 1800ms, and the flow's cycle runs to 4000.
      await advance(1000);
      expect(paths(container)[0].d).not.toBe(SQUARE.paths[0].d);
      expect(paths(container)[0].fill).toBe('#000000');
      await advance(1900);
      expect(paths(container)).toEqual([
        { d: SQUARE.paths[0].d, fill: '#000000' },
        { d: `M5.0 5.0${'L5.0 5.0'.repeat(119)}Z`, fill: '#000000' },
      ]);
      restore();
    });
  });

  it('stops its clock when it leaves the page', async () => {
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    const { unmount } = render(
      <ThinkingMark frames={['/a.svg', '/b.svg']} transition="swap" />
    );
    await advance(32);
    unmount();
    expect(cancel).toHaveBeenCalled();
    cancel.mockRestore();
  });
});
