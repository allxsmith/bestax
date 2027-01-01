// The fill is a gradient in `_slider.scss`, and jsdom drops a background
// whose gradient reads a variable, so the fill is read from the compiled
// sheet. Transforms and custom properties do come through jsdom's cascade,
// `:dir()` included, so the marks and the value bubble are read from
// computed style.
import * as sass from 'sass';
import path from 'path';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { Slider } from '../Slider';
import { ConfigProvider } from '../../helpers/Config';

const SCSS = path.resolve(__dirname, '../../scss');
const NODE_MODULES = path.resolve(__dirname, '../../../../node_modules');

const css = sass.compileString(`@use 'form/slider';`, {
  loadPaths: [SCSS, NODE_MODULES],
  quietDeps: true,
  logger: sass.Logger.silent,
}).css;

describe('Slider fill direction', () => {
  it('paints toward the right left to right, and toward the left right to left', () => {
    expect(css).toMatch(/linear-gradient\(\s*to right,/);
    expect(css).toContain('.slider-input:dir(rtl)');
    expect(css).toContain('.slider.is-range .slider-track:dir(rtl)');
    expect(css).toMatch(/linear-gradient\(\s*to left,/);
    // The vertical track grows upward. Its own direction is part of the
    // control, not the page's, so the page's direction doesn't repaint it.
    expect(css).toMatch(/linear-gradient\(\s*to top,/);
  });
});

// Forced colors drops the gradient the track and the fill are painted with,
// so a single-thumb slider showed only its thumb (#1509). jsdom evaluates no
// media query, so the rules are read off the compiled sheet, with no prefix
// and under one.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('Slider track in forced colors, with %s', (_label, prefix) => {
  const FORCED = '@media (forced-colors: active)';
  const p = (name: string) => `.${prefix}${name}`;
  const compiled = sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'form/slider';`,
    {
      loadPaths: [SCSS, NODE_MODULES],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  ).css;

  /** Every style rule, with the at-rules it sits in, outermost first. */
  const rules = (() => {
    const sheet = document.createElement('style');
    sheet.textContent = compiled;
    document.head.appendChild(sheet);
    const out: { rule: CSSStyleRule; within: string }[] = [];
    const walk = (list: CSSRuleList, within: string) => {
      for (const rule of Array.from(list)) {
        if (rule instanceof CSSStyleRule) out.push({ rule, within });
        else if ('cssRules' in rule) {
          walk(
            (rule as CSSGroupingRule).cssRules,
            rule.cssText.split('{')[0].trim()
          );
        }
      }
    };
    try {
      walk((sheet.sheet as CSSStyleSheet).cssRules, '');
    } finally {
      sheet.remove();
    }
    return out;
  })();

  const oneLine = (selector: string) => selector.split(/\s*,\s*/).join(', ');
  const forced = (selector: string) =>
    rules.filter(
      ({ rule, within }) =>
        within === FORCED && oneLine(rule.selectorText) === selector
    );

  const input = p('slider-input');
  const rangeTrack = `${p('slider')}${p('is-range')} ${p('slider-track')}`;
  const painted = `${input}, ${rangeTrack}`;
  const disabled = `${p('slider')}${p('is-disabled')} ${input}, ${p('slider')}${p('is-disabled')}${p('is-range')} ${p('slider-track')}`;
  const value = (selector: string, name: string) =>
    forced(selector)
      .map(({ rule }) => rule.style.getPropertyValue(name).trim())
      .filter(Boolean);

  it('opts the track out of forced colors and paints it in system colors', () => {
    expect(value(painted, 'forced-color-adjust')).toEqual(['none']);
    expect(value(painted, '--bulma-slider-fill-color')).toEqual([
      expect.stringMatching(/^highlight$/i),
    ]);
    expect(value(painted, '--bulma-slider-track-color')).toEqual([
      expect.stringMatching(/^canvastext$/i),
    ]);
  });

  it('paints a disabled track in the system color for disabled text', () => {
    for (const name of [
      '--bulma-slider-fill-color',
      '--bulma-slider-track-color',
    ]) {
      expect(value(disabled, name)).toEqual([
        expect.stringMatching(/^graytext$/i),
      ]);
    }
  });

  // The colors above reach every track because each gradient reads them.
  it.each([
    ['a single thumb', input],
    ['a single thumb right to left', `${input}:dir(rtl)`],
    [
      'a vertical slider',
      `${p('slider')}${p('is-vertical')}:not(${p('is-range')}) ${input}`,
    ],
    ['the range track', rangeTrack],
    ['the range track right to left', `${rangeTrack}:dir(rtl)`],
  ])('paints %s from the two variables', (_what, selector) => {
    const gradients = rules
      .filter(
        ({ rule, within }) => !within && oneLine(rule.selectorText) === selector
      )
      .map(({ rule }) => rule.style.getPropertyValue('background'))
      .filter(Boolean);
    expect(gradients).toHaveLength(1);
    expect(gradients[0]).toContain('linear-gradient(');
    expect(gradients[0]).toContain('var(--bulma-slider-fill-color)');
    expect(gradients[0]).toContain('var(--bulma-slider-track-color)');
  });

  it('takes the thumb’s shadows off, which the opt-out would otherwise keep', () => {
    for (const pseudo of ['::-webkit-slider-thumb', '::-moz-range-thumb']) {
      expect(
        value(`${input}${pseudo}, ${input}:focus${pseudo}`, 'box-shadow')
      ).toEqual(['none']);
    }
  });

  it('keeps a hovered thumb’s border at rest, so only focus turns it Highlight', () => {
    // The base hover rule paints the border from the fill color, which is
    // Highlight here. The forced-colors hover rule ties it and comes later,
    // and the focus rule ties that and comes later still.
    const order = (selector: string) =>
      rules.findIndex(
        ({ rule, within }) =>
          within === FORCED && oneLine(rule.selectorText) === selector
      );
    for (const pseudo of ['::-webkit-slider-thumb', '::-moz-range-thumb']) {
      expect(value(`${input}${pseudo}:hover`, 'border-color')).toEqual([
        expect.stringMatching(/^buttontext$/i),
      ]);
      expect(value(`${input}:focus${pseudo}`, 'border-color')).toEqual([
        expect.stringMatching(/^highlight$/i),
      ]);
      expect(order(`${input}${pseudo}:hover`)).toBeLessThan(
        order(`${input}:focus${pseudo}`)
      );
    }
  });

  it('lands on the element each kind of slider paints its track on', () => {
    const at = (ui: ReactElement, selector: string) =>
      render(ui).container.querySelector(selector)!;
    const wrap = (ui: ReactElement) => (
      <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
    );
    expect(at(wrap(<Slider defaultValue={40} />), input).matches(input)).toBe(
      true
    );
    expect(
      at(
        wrap(<Slider range defaultValue={[20, 70]} />),
        p('slider-track')
      ).matches(rangeTrack)
    ).toBe(true);
    const [single, range] = disabled.split(', ');
    expect(
      at(wrap(<Slider defaultValue={40} disabled />), input).matches(single)
    ).toBe(true);
    expect(
      at(
        wrap(<Slider range defaultValue={[20, 70]} disabled />),
        p('slider-track')
      ).matches(range)
    ).toBe(true);
  });
});

describe('Slider in the cascade', () => {
  let sheet: HTMLStyleElement;
  beforeAll(() => {
    sheet = document.createElement('style');
    sheet.textContent = css;
    document.head.appendChild(sheet);
  });
  afterAll(() => sheet.remove());

  // A mark sits at its value's distance from the inline start, the native
  // thumb's side, and is centred on that point by its transform.
  it.each([
    ['ltr', 'translateX(-50%)'],
    ['rtl', 'translateX(50%)'],
  ])('places and centres a mark on a %s page', (dir, centring) => {
    const { container } = render(
      <div dir={dir}>
        <Slider marks={[{ value: 0, label: '0' }, { value: 100 }]} />
      </div>
    );
    const [min, max] = Array.from(
      container.querySelectorAll<HTMLElement>('.slider-tick')
    );
    // From the inline start, so 0 is at the right edge right to left, where
    // the thumb sits at the minimum. A `left` would hold it on the left.
    expect([min.style.insetInlineStart, max.style.insetInlineStart]).toEqual([
      '0%',
      '100%',
    ]);
    expect(min.style.left).toBe('');
    expect(getComputedStyle(min).transform).toBe(centring);
  });

  // The bubble sits at the thumb's distance from the inline start, so right
  // to left its right edge is there and centring it shifts it right.
  it.each([
    ['ltr', '-50%'],
    ['rtl', '50%'],
  ])('centres a bubble on a %s page by a shift of %s', (dir, shift) => {
    const { container } = render(
      <div dir={dir}>
        <Slider defaultValue={25} showOutput />
      </div>
    );
    const output = container.querySelector('.slider-output') as HTMLElement;
    expect(
      getComputedStyle(output).getPropertyValue('--slider-output-shift')
    ).toBe(shift);
  });

  it("sets the shift on each bubble, so a nested slider doesn't take its page's", () => {
    const { container } = render(
      <div dir="rtl">
        <div dir="ltr">
          <Slider defaultValue={25} showOutput />
        </div>
      </div>
    );
    const output = container.querySelector('.slider-output') as HTMLElement;
    expect(
      getComputedStyle(output).getPropertyValue('--slider-output-shift')
    ).toBe('-50%');
  });
});

// A disabled slider was dimmed on its input. A single slider's input paints
// its track and its thumb, so they dimmed together, but a range slider's
// track is `.slider-track`, so only its thumbs dimmed, and its fill showed
// through them (#2355). jsdom works out no opacity, so this reads which
// element the cascade dims, with no prefix and under one, and the forced
// colors reset off the compiled sheet.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('A disabled Slider’s dimming, with %s', (_label, prefix) => {
  const p = (name: string) => `.${prefix}${name}`;
  const compiled = sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'form/slider';`,
    {
      loadPaths: [SCSS, NODE_MODULES],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  ).css;
  const DIM = 'var(--bulma-slider-disabled-opacity)';

  let sheet: HTMLStyleElement;
  beforeAll(() => {
    sheet = document.createElement('style');
    sheet.textContent = compiled;
    document.head.appendChild(sheet);
  });
  afterAll(() => sheet.remove());

  /** The opacity the cascade gives the slider, its track and its inputs. */
  const opacities = (ui: ReactElement) => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
    );
    const slider = container.querySelector(p('slider')) as HTMLElement;
    const opacity = (el: Element | null) =>
      el ? getComputedStyle(el).opacity || '1' : null;
    return {
      slider: opacity(slider),
      track: opacity(slider.querySelector(p('slider-track'))),
      inputs: Array.from(slider.querySelectorAll(p('slider-input')), opacity),
    };
  };

  it.each([
    ['a range slider', <Slider key="r" range disabled />],
    [
      'a vertical range slider',
      <Slider key="v" range disabled orientation="vertical" />,
    ],
    [
      'a large circle one',
      <Slider key="l" range disabled size="large" isCircle />,
    ],
  ])('dims %s as one piece, its track and thumbs together', (_name, ui) => {
    // The track sits inside the slider, so it dims with it, under thumbs
    // that are dimmed with it rather than on their own.
    expect(opacities(ui)).toEqual({
      slider: DIM,
      track: '1',
      inputs: ['1', '1'],
    });
  });

  it('dims a single slider’s input, which paints its track and its thumb', () => {
    expect(opacities(<Slider disabled />)).toEqual({
      slider: '1',
      track: null,
      inputs: [DIM],
    });
  });

  // A range slider's ticks and value bubbles sit inside the slider, so they
  // dim with it, on top of a tick's own opacity. A single slider dims its
  // input alone, so its ticks and bubble keep their strength. Dimming a range
  // slider's track and thumbs alone would need an element around them.
  it.each([
    ['a range slider', true, '1'],
    ['a single slider', false, DIM],
  ])('dims the ticks and bubbles of %s with it: %s', (_name, range, input) => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>
        <Slider
          range={range}
          disabled
          marks={[{ value: 0, label: 'Low' }, { value: 50 }]}
          tooltip="always"
        />
      </ConfigProvider>
    );
    const slider = container.querySelector(p('slider')) as HTMLElement;
    const opacity = (el: Element) => getComputedStyle(el).opacity || '1';
    expect(opacity(slider)).toBe(range ? DIM : '1');
    for (const el of slider.querySelectorAll(p('slider-input'))) {
      expect(opacity(el)).toBe(input);
    }
    const ticks = Array.from(slider.querySelectorAll(p('slider-tick')));
    const bubbles = Array.from(slider.querySelectorAll(p('slider-output')));
    expect(ticks).toHaveLength(2);
    expect(bubbles).toHaveLength(range ? 2 : 1);
    // Each keeps its own opacity, which the slider's multiplies.
    for (const tick of ticks) {
      expect(opacity(tick)).toBe('var(--bulma-slider-tick-opacity)');
    }
    for (const bubble of bubbles) expect(opacity(bubble)).toBe('1');
  });

  it.each([
    ['a range slider', <Slider key="r" range />],
    ['a single slider', <Slider key="1" />],
  ])('leaves %s that isn’t disabled at full strength', (_name, ui) => {
    const { slider, track, inputs } = opacities(ui);
    expect(new Set([slider, ...inputs, track ?? '1'])).toEqual(new Set(['1']));
  });

  it('draws a disabled range slider at full strength in forced colors', () => {
    // Its track and thumbs are GrayText there, which the opacity would halve.
    // The reset ties with the rule that dims it, so it wins by coming later.
    const range = `${p('slider')}${p('is-range')}${p('is-disabled')}`;
    const found: [string, string][] = [];
    const walk = (list: CSSRuleList, within: string) => {
      for (const rule of Array.from(list)) {
        if (rule instanceof CSSStyleRule) {
          if (rule.selectorText === range) {
            found.push([within, rule.style.getPropertyValue('opacity')]);
          }
        } else if ('cssRules' in rule) {
          walk(
            (rule as CSSGroupingRule).cssRules,
            rule.cssText.split('{')[0].trim()
          );
        }
      }
    };
    walk((sheet.sheet as CSSStyleSheet).cssRules, '');
    expect(found).toEqual([
      ['', DIM],
      ['@media (forced-colors: active)', '1'],
    ]);
  });
});

// A range slider's ticks were placed for a single slider's track, so they hung
// below the range track (#2101), and a single slider of another size had its
// ticks placed for the default track, a pixel or two off its own. jsdom works
// out no layout, so this reads where the cascade puts the ticks: a range
// slider's at the middle, where its track is centred, and a single slider's
// up half its own track from the default track's bottom edge.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('Slider ticks on the track, with %s', (_label, prefix) => {
  let sheet: HTMLStyleElement;
  beforeAll(() => {
    sheet = document.createElement('style');
    sheet.textContent = sass.compileString(
      `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
       @use 'form/slider';`,
      {
        loadPaths: [SCSS, NODE_MODULES],
        quietDeps: true,
        logger: sass.Logger.silent,
      }
    ).css;
    document.head.appendChild(sheet);
  });
  afterAll(() => sheet.remove());

  const ticksOf = (ui: ReactElement) => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
    );
    return {
      slider: container.querySelector(`.${prefix}slider`) as HTMLElement,
      ticks: container.querySelector(`.${prefix}slider-ticks`) as HTMLElement,
    };
  };

  it.each([
    ['default', undefined],
    ['small', 'small'],
    ['medium', 'medium'],
    ['large', 'large'],
  ] as const)(
    'centres a %s range slider’s ticks on its track',
    (_name, size) => {
      const { slider, ticks } = ticksOf(
        <Slider range ticks step={10} defaultValue={[20, 70]} size={size} />
      );
      // The track is centred in the slider, and the ticks sit there too, both
      // placed against the slider itself.
      const track = slider.querySelector(`.${prefix}slider-track`)!;
      expect(track.parentElement).toBe(slider);
      expect(ticks.parentElement).toBe(slider);
      expect(getComputedStyle(slider).position).toBe('relative');
      expect(getComputedStyle(track).top).toBe('50%');
      expect(getComputedStyle(track).transform).toBe('translateY(-50%)');
      expect(getComputedStyle(ticks).top).toBe('50%');
    }
  );

  it('leaves a vertical range slider’s ticks along its track', () => {
    const { ticks } = ticksOf(
      <Slider range ticks step={10} orientation="vertical" />
    );
    expect(getComputedStyle(ticks).top).toBe('0px');
  });

  // A range slider centred its track, thumbs and ticks in its box, which
  // with tick labels was all bottom padding, so the labels hung below it
  // (#2439). With labels they sit in the middle of the room an unlabelled
  // one is high, and the box grows by the labels' 1.5rem under it.
  const row = 'max(var(--bulma-slider-thumb-size), var(--slider-thumb-extent))';
  const marks = [{ value: 0, label: 'Low' }, { value: 50 }, { value: 100 }];

  it.each([
    ['default', undefined],
    ['small', 'small'],
    ['large', 'large'],
  ] as const)(
    'keeps a %s range slider’s track, thumbs and ticks above its tick labels',
    (_name, size) => {
      const { slider, ticks } = ticksOf(
        <Slider range marks={marks} size={size} />
      );
      const style = getComputedStyle(slider);
      expect(slider).toHaveClass(`${prefix}has-tick-labels`);
      expect(style.minHeight.replace(/\s+/g, ' ')).toBe(
        `calc(${row} + 1.5rem)`
      );
      const placed = [
        slider.querySelector(`.${prefix}slider-track`)!,
        ...Array.from(slider.querySelectorAll(`.${prefix}slider-input`)),
        ticks,
      ];
      expect(placed).toHaveLength(4);
      for (const el of placed) {
        expect(getComputedStyle(el).top.replace(/\s+/g, ' ')).toBe(
          `calc(${row} / 2)`
        );
      }
    }
  );

  it.each([
    ['without tick labels', <Slider key="r" range ticks step={10} />, '50%'],
    [
      'vertical, with tick labels',
      <Slider key="v" range marks={marks} orientation="vertical" />,
      '0px',
    ],
  ])('leaves a range slider %s where it was', (_name, ui, top) => {
    const { slider, ticks } = ticksOf(ui);
    expect(getComputedStyle(ticks).top).toBe(top);
    expect(getComputedStyle(slider).minHeight).not.toContain('1.5rem');
  });

  it('places a single slider’s ticks half its track down from where its track starts', () => {
    // The track's bottom edge goes where the line's baseline was, which a
    // theme's thumb or track didn't move, so it's written from the Sass
    // defaults rather than the theme's variables, as the input's top margin
    // sets it. The track is the theme's, and one too thick for the room above
    // that edge starts at the top.
    const { ticks } = ticksOf(<Slider ticks step={10} />);
    expect(getComputedStyle(ticks).top.replace(/\s+/g, ' ')).toBe(
      'calc(0.5rem + max(0px, 1.25rem / 2 + 0.5rem - var(--slider-size-track-height, var(--bulma-slider-track-height))) + var(--slider-size-track-height, var(--bulma-slider-track-height)) / 2)'
    );
  });

  it.each([
    ['default', undefined, ''],
    ['small', 'small', 'var(--bulma-slider-track-height-small)'],
    ['medium', 'medium', 'var(--bulma-slider-track-height-medium)'],
    ['large', 'large', 'var(--bulma-slider-track-height-large)'],
  ] as const)(
    'places a %s single slider’s ticks by the height its track is drawn at',
    (_name, size, height) => {
      const { slider, ticks } = ticksOf(<Slider ticks step={10} size={size} />);
      const own = getComputedStyle(slider).getPropertyValue(
        '--slider-size-track-height'
      );
      expect(own).toBe(height);
      // The ticks go half that height down from where the track starts,
      // falling back to the default track's, and the input the track is
      // drawn on is that height.
      expect(getComputedStyle(ticks).top.replace(/\s+/g, ' ')).toContain(
        '+ var(--slider-size-track-height, var(--bulma-slider-track-height)) / 2)'
      );
      const input = slider.querySelector(`.${prefix}slider-input`)!;
      expect(getComputedStyle(input).height).toBe(
        own || 'var(--bulma-slider-track-height)'
      );
    }
  );

  // The input sat on its line's baseline, so the type around the slider
  // placed its track, and another line height, font size or font left the
  // ticks off it (#2295). It's a block, set off the top by its margins.
  it.each([
    ['default', undefined],
    ['small', 'small'],
    ['large', 'large'],
  ] as const)(
    'sets a %s single slider’s track off its top by margins, where its ticks are',
    (_name, size) => {
      const { slider } = ticksOf(<Slider ticks step={10} size={size} />);
      const style = getComputedStyle(
        slider.querySelector(`.${prefix}slider-input`)!
      );
      expect(style.display).toBe('block');
      // Its bottom edge goes half the default thumb and the default track
      // down, the edge the ticks are placed from, or it starts at the top
      // when it's thicker than that, and the box keeps room under it for the
      // rest of the default thumb, half the thumb less half the track, so
      // it's Bulma's 1.5rem line high.
      expect(style.marginTop.replace(/\s+/g, ' ')).toBe(
        'max(0px, 1.25rem / 2 + 0.5rem - var(--slider-size-track-height, var(--bulma-slider-track-height)))'
      );
      expect(style.marginBottom).toBe('6px');
    }
  );

  it.each([
    ['a range slider', <Slider key="r" range ticks step={10} />],
    [
      'a vertical slider',
      <Slider key="v" orientation="vertical" ticks step={10} />,
    ],
    [
      'a vertical range slider',
      <Slider key="vr" range orientation="vertical" ticks step={10} />,
    ],
  ])('leaves the inputs of %s where they were', (_name, ui) => {
    const { slider } = ticksOf(ui);
    const range = slider.matches(`.${prefix}is-range`);
    for (const input of Array.from(
      slider.querySelectorAll(`.${prefix}slider-input`)
    )) {
      const style = getComputedStyle(input);
      // A range slider's inputs are placed absolutely with no margin, and a
      // vertical one's input is a flex item of the slider with no margin of
      // its own, so neither takes the block or its margins.
      expect([style.display, style.marginTop, style.marginBottom]).toEqual(
        range ? ['inline-block', '0px', '0px'] : ['inline-block', '0', '0']
      );
    }
  });
});

// Firefox draws a thumb's border outside its size, where Chromium and Safari
// draw it inside, so a value bubble placed by the thumb's size sat off a
// Firefox thumb, toward the middle of the track (#2346). The stylesheet tells
// the slider how much wider Firefox draws it, and only there. jsdom applies no
// `@supports` rule, so this reads the rule off the compiled sheet, with no
// prefix and under one.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('Slider thumb outset, with %s', (_label, prefix) => {
  const compiled = sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'form/slider';`,
    {
      loadPaths: [SCSS, NODE_MODULES],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  ).css;

  it('is the 4px of the border Firefox draws outside its thumb, set where the thumb is Firefox’s', () => {
    const sheet = document.createElement('style');
    sheet.textContent = compiled;
    document.head.appendChild(sheet);
    const found: string[][] = [];
    const walk = (list: CSSRuleList, within: string) => {
      for (const rule of Array.from(list)) {
        if (rule instanceof CSSStyleRule) {
          const outset = rule.style.getPropertyValue('--slider-thumb-outset');
          if (outset) found.push([within, rule.selectorText, outset.trim()]);
        } else if ('cssRules' in rule) {
          walk(
            (rule as CSSGroupingRule).cssRules,
            rule.cssText.split('{')[0].trim()
          );
        }
      }
    };
    try {
      walk((sheet.sheet as CSSStyleSheet).cssRules, '');
    } finally {
      sheet.remove();
    }
    expect(found).toEqual([
      ['@supports selector(::-moz-range-thumb)', `.${prefix}slider`, '4px'],
    ]);
  });
});

// A size gives the input its track's height, a horizontal track's thickness,
// in rules that tied with the vertical slider's `height: 100%` and came
// later, so a vertical slider with a size shrank to a few pixels (#2293).
// jsdom works out no layout, so this reads the height the cascade gives the
// input, with no prefix and under one.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('Slider input height by orientation and size, with %s', (_label, prefix) => {
  let sheet: HTMLStyleElement;
  beforeAll(() => {
    sheet = document.createElement('style');
    sheet.textContent = sass.compileString(
      `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
       @use 'form/slider';`,
      {
        loadPaths: [SCSS, NODE_MODULES],
        quietDeps: true,
        logger: sass.Logger.silent,
      }
    ).css;
    document.head.appendChild(sheet);
  });
  afterAll(() => sheet.remove());

  const heightsOf = (ui: ReactElement) => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
    );
    return Array.from(
      container.querySelectorAll(`.${prefix}slider-input`),
      input => getComputedStyle(input).height
    );
  };

  const sizes = [
    ['default', undefined],
    ['small', 'small'],
    ['medium', 'medium'],
    ['large', 'large'],
  ] as const;

  it.each(sizes)(
    'runs a %s vertical slider’s input the slider’s height',
    (_name, size) => {
      expect(
        heightsOf(
          <Slider aria-label="Level" orientation="vertical" size={size} />
        )
      ).toEqual(['100%']);
      expect(
        heightsOf(
          <Slider range aria-label="Level" orientation="vertical" size={size} />
        )
      ).toEqual(['100%', '100%']);
    }
  );

  it.each(sizes)(
    'keeps a %s horizontal slider’s input its track’s height',
    (_name, size) => {
      expect(heightsOf(<Slider aria-label="Level" size={size} />)).toEqual([
        size
          ? `var(--bulma-slider-track-height-${size})`
          : 'var(--bulma-slider-track-height)',
      ]);
    }
  );

  // A range slider draws its track on `.slider-track`, and a vertical
  // slider's track runs the slider's height, so the size's height above
  // never reached their thickness (#2291). Each size tells the slider its
  // track's height as `--slider-size-track-height`, and they take it.
  it.each(sizes)(
    'draws a %s range or vertical slider’s track at its size’s thickness',
    (_name, size) => {
      const sized =
        'var(--slider-size-track-height, var(--bulma-slider-track-height))';
      const sliderOf = (ui: ReactElement) =>
        render(
          <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
        ).container.querySelector(`.${prefix}slider`) as HTMLElement;
      const part = (slider: HTMLElement, name: string) =>
        getComputedStyle(slider.querySelector(`.${prefix}${name}`)!);
      const range = sliderOf(<Slider range size={size} />);
      const vertical = sliderOf(
        <Slider aria-label="Level" orientation="vertical" size={size} />
      );
      const verticalRange = sliderOf(
        <Slider range orientation="vertical" size={size} />
      );
      for (const slider of [range, vertical, verticalRange]) {
        expect(
          getComputedStyle(slider).getPropertyValue(
            '--slider-size-track-height'
          )
        ).toBe(size ? `var(--bulma-slider-track-height-${size})` : '');
      }
      expect(part(range, 'slider-track').height).toBe(sized);
      expect(part(vertical, 'slider-input').width).toBe(sized);
      expect(part(verticalRange, 'slider-track').width).toBe(sized);
    }
  );
});

// A single slider draws its track on its input, and a range slider on
// `.slider-track`, so `isRounded` rounded only a single slider's (#2357). jsdom
// works out no layout, so this reads the radius the cascade gives the element
// each one draws its track on, with no prefix and under one.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('Slider rounded track, with %s', (_label, prefix) => {
  let sheet: HTMLStyleElement;
  beforeAll(() => {
    sheet = document.createElement('style');
    sheet.textContent = sass.compileString(
      `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
       @use 'form/slider';`,
      {
        loadPaths: [SCSS, NODE_MODULES],
        quietDeps: true,
        logger: sass.Logger.silent,
      }
    ).css;
    document.head.appendChild(sheet);
  });
  afterAll(() => sheet.remove());

  const radiusOf = (ui: ReactElement, part: string) => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
    );
    return getComputedStyle(container.querySelector(`.${prefix}${part}`)!)
      .borderRadius;
  };

  it.each([
    ['horizontal', undefined],
    ['vertical', 'vertical'],
  ] as const)('rounds a %s slider’s track', (_name, orientation) => {
    expect(
      radiusOf(
        <Slider aria-label="Level" isRounded orientation={orientation} />,
        'slider-input'
      )
    ).toBe('var(--bulma-radius-rounded)');
    expect(
      radiusOf(
        <Slider range aria-label="Level" isRounded orientation={orientation} />,
        'slider-track'
      )
    ).toBe('var(--bulma-radius-rounded)');
  });

  it('leaves a range slider’s track the slider’s radius without it', () => {
    expect(radiusOf(<Slider range aria-label="Level" />, 'slider-track')).toBe(
      'var(--bulma-slider-radius)'
    );
  });
});

// Forced colors turns the value bubble's fill into the page's and paints every
// side of its arrow, which then draws as a square (#1502). jsdom evaluates no
// media query, so the rules are read off the compiled sheet, with no prefix
// and under one.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('Slider value bubble in forced colors, with %s', (_label, prefix) => {
  const FORCED = '@media (forced-colors: active)';
  const p = (name: string) => `.${prefix}${name}`;
  const compiled = sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'form/slider';`,
    {
      loadPaths: [SCSS, NODE_MODULES],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  ).css;

  /** Every style rule, with the at-rules it sits in, outermost first. */
  const rules = (() => {
    const sheet = document.createElement('style');
    sheet.textContent = compiled;
    document.head.appendChild(sheet);
    const out: { rule: CSSStyleRule; within: string[] }[] = [];
    const walk = (list: CSSRuleList, within: string[]) => {
      for (const rule of Array.from(list)) {
        if (rule instanceof CSSStyleRule) out.push({ rule, within });
        else if ('cssRules' in rule) {
          walk((rule as CSSGroupingRule).cssRules, [
            ...within,
            rule.cssText.split('{')[0].trim(),
          ]);
        }
      }
    };
    try {
      walk((sheet.sheet as CSSStyleSheet).cssRules, []);
    } finally {
      sheet.remove();
    }
    return out;
  })();

  const forced = (selector: string) =>
    rules.filter(
      ({ rule, within }) =>
        within.join() === FORCED && rule.selectorText === selector
    );
  const atTop = (selector: string) =>
    rules.filter(
      ({ rule, within }) => !within.length && rule.selectorText === selector
    );

  const bubble = p('slider-output');
  const arrow = `${bubble}::after`;

  it('outlines the bubble in the system text color, so its edge shows on the page', () => {
    const [box] = forced(bubble);
    expect(box).toBeDefined();
    // jsdom writes a system color in lowercase.
    expect(box.rule.style.getPropertyValue('outline').toLowerCase()).toBe(
      '1px solid canvastext'
    );
  });

  it('opts the arrow alone out of forced colors, and paints it in the system text color', () => {
    const [own] = forced(arrow);
    expect(own).toBeDefined();
    expect(own.rule.style.getPropertyValue('forced-color-adjust')).toBe('none');
    expect(
      own.rule.style.getPropertyValue('--bulma-slider-output-background').trim()
    ).toMatch(/^canvastext$/i);
    // The bubble keeps the user's palette: only the arrow opts out, besides
    // the elements that paint the track's gradient and the ticks that paint
    // a gap in their line.
    const optedOut = rules
      .filter(
        ({ rule }) =>
          rule.style.getPropertyValue('forced-color-adjust') === 'none'
      )
      .map(({ rule }) => rule.selectorText.split(/\s*,\s*/).join(', '));
    const track = `${p('slider')}${p('is-range')} ${p('slider-track')}`;
    const line = `${p('slider-tick')}:not(${p('is-endpoint')})`;
    const ticks = `${p('slider')}${p('has-ticks')} ${line}`;
    expect(optedOut).toEqual([
      `${p('slider-input')}, ${track}`,
      ticks,
      track,
      arrow,
    ]);
  });

  // The color above reaches every way the arrow points because each one
  // paints its pointing side from the variable and leaves the rest
  // transparent.
  it.each([
    ['down', '', 'top'],
    ['up, flipped below the thumb', 'flipped', 'bottom'],
    ['left, beside a vertical thumb', 'vertical', 'right'],
    ['right, flipped to a vertical thumb’s left', 'vertical-left', 'left'],
  ])(
    'paints the side of an arrow pointing %s from the bubble’s variable',
    (_way, kind, side) => {
      const vertical = `${p('slider')}${p('is-vertical')} `;
      // The rules that reach this arrow, in source order, the general first.
      const selectors = {
        '': [arrow],
        flipped: [arrow, `${bubble}${p('is-flipped')}::after`],
        vertical: [arrow, `${vertical}${arrow}`],
        'vertical-left': [
          arrow,
          `${vertical}${arrow}`,
          `${vertical}${bubble}${p('is-flipped-left')}::after`,
        ],
      }[kind]!;
      const sides: Record<string, string> = {};
      for (const { rule } of selectors.flatMap(atTop)) {
        for (const name of ['top', 'right', 'bottom', 'left']) {
          const value =
            rule.style.getPropertyValue(`border-${name}-color`) ||
            rule.style.getPropertyValue('border-color');
          if (value) sides[name] = value;
        }
      }
      expect(sides).toEqual({
        top: 'transparent',
        right: 'transparent',
        bottom: 'transparent',
        left: 'transparent',
        [side]: 'var(--bulma-slider-output-background)',
      });
    }
  );

  it('changes nothing about the bubble outside forced colors', () => {
    const outlined = rules.filter(
      ({ rule, within }) =>
        within.join() !== FORCED &&
        rule.selectorText.includes('slider-output') &&
        rule.style.getPropertyValue('outline')
    );
    expect(outlined).toEqual([]);
  });
});

// A mark's label is drawn in Bulma's text-light inside its tick, and the
// tick's own opacity dims the label with the line. That's Bulma's stock gray,
// which changes only when the owner asks (the root CLAUDE.md, "Bulma's stock
// colors and the bestax blue").
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('Slider mark labels, with %s', (_label, prefix) => {
  const FORCED = '@media (forced-colors: active)';
  const p = (name: string) => `.${prefix}${name}`;
  const compiled = sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'form/slider';`,
    {
      loadPaths: [SCSS, NODE_MODULES],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  ).css;

  /** Every style rule, with the at-rules it sits in, outermost first. */
  const rules = (() => {
    const sheet = document.createElement('style');
    sheet.textContent = compiled;
    document.head.appendChild(sheet);
    const out: { rule: CSSStyleRule; within: string[] }[] = [];
    const walk = (list: CSSRuleList, within: string[]) => {
      for (const rule of Array.from(list)) {
        if (rule instanceof CSSStyleRule) out.push({ rule, within });
        else if ('cssRules' in rule) {
          walk((rule as CSSGroupingRule).cssRules, [
            ...within,
            rule.cssText.split('{')[0].trim(),
          ]);
        }
      }
    };
    try {
      walk((sheet.sheet as CSSStyleSheet).cssRules, []);
    } finally {
      sheet.remove();
    }
    return out;
  })();

  /** A selector list's text on one line, as `a, b`. */
  const oneLine = (selector: string) => selector.split(/\s*,\s*/).join(', ');

  /** A property's values across the rules for exactly `selector`. */
  const values = (selector: string, property: string, within: string[]) =>
    rules
      .filter(
        r =>
          r.within.join() === within.join() &&
          oneLine(r.rule.selectorText) === selector
      )
      .map(r => r.rule.style.getPropertyValue(property))
      .filter(Boolean);

  it('write in text-light', () => {
    expect(compiled).toContain(
      '--bulma-slider-tick-label-color: var(--bulma-text-light)'
    );
    expect(values(p('slider-tick-label'), 'color', [])).toEqual([
      'var(--bulma-slider-tick-label-color)',
    ]);
  });

  it('sit in a tick that carries the line’s opacity, so it dims the label too', () => {
    const tick = p('slider-tick');
    expect(values(tick, 'background', [])).toEqual([
      'var(--bulma-slider-tick-color)',
    ]);
    expect(values(tick, 'opacity', [])).toEqual([
      'var(--bulma-slider-tick-opacity)',
    ]);
    expect(values(`${tick}${p('is-endpoint')}`, 'background', [])).toEqual([
      'transparent',
    ]);
  });

  it('paint the label in the page’s text color in forced colors, and the line in the button text color', () => {
    // The label sits on the page, so it takes the color paired with it. The
    // line crosses the track and the fill, so it keeps the button text color.
    expect(
      values(p('slider-tick'), 'background', [FORCED]).map(v => v.toLowerCase())
    ).toEqual(['buttontext']);
    expect(
      values(p('slider-tick-label'), 'color', [FORCED]).map(v =>
        v.toLowerCase()
      )
    ).toEqual(['canvastext']);
  });

  it('run a hairline in the page’s color down a tick’s line across the track in forced colors', () => {
    // The track is drawn in CanvasText, which most contrast themes make the
    // same color as ButtonText, the line's, so the line merged into the track
    // where it crossed it (#2032). A Canvas hairline, half the line's width
    // and the track's height at its size (#2291), now runs down its middle.
    // Every slider with ticks gets it, a range one too since its ticks cross
    // its track (#2101). jsdom drops a gradient, so it's read from the
    // compiled sheet, with its whitespace collapsed.
    const line = `${p('slider-tick')}:not(${p('is-endpoint')})`;
    const across = `${p('slider')}${p('has-ticks')} ${line}`;
    const vertical = `${p('slider')}${p('is-vertical')} ${line}`;
    const flat = compiled.replace(/\s+/g, ' ');
    const block = (selector: string) => {
      const at = flat.lastIndexOf(`${selector} {`);
      expect(at).toBeGreaterThan(-1);
      return flat.slice(at, flat.indexOf('}', at));
    };
    const band =
      'var(--slider-size-track-height, var(--bulma-slider-track-height))';
    expect(block(across)).toContain(
      `background: linear-gradient(Canvas, Canvas) center / 50% ${band} no-repeat, currentColor;`
    );
    expect(block(vertical)).toContain(`background-size: ${band} 50%;`);
    // No slider is left out of it, the range one included.
    expect(flat).not.toContain(`:not(${p('is-range')}) ${line}`);
    // Forced colors drops a gradient unless the tick opts out. The line is
    // painted from the tick's color, ButtonText, or GrayText while disabled.
    expect(values(across, 'forced-color-adjust', [FORCED])).toEqual(['none']);
    expect(
      values(p('slider-tick'), 'color', [FORCED]).map(v => v.toLowerCase())
    ).toEqual(['buttontext']);
    expect(
      values(`${p('slider')}${p('is-disabled')} ${line}`, 'color', [
        FORCED,
      ]).map(v => v.toLowerCase())
    ).toEqual(['graytext']);
    // None of it applies outside forced colors.
    expect(
      rules.some(
        r =>
          !r.within.length &&
          (r.rule.selectorText.includes(across) ||
            r.rule.selectorText.includes(vertical))
      )
    ).toBe(false);
  });

  it('hand a tick’s label back to the user’s palette, since the opt-out is inherited', () => {
    const line = `${p('slider-tick')}:not(${p('is-endpoint')})`;
    const label = p('slider-tick-label');
    expect(
      values(
        `${p('slider')}${p('has-ticks')} ${line} ${label}`,
        'forced-color-adjust',
        [FORCED]
      )
    ).toEqual(['auto']);
  });

  it('draw the hairline after a disabled line’s plain one, which ties with it on specificity', () => {
    const line = `${p('slider-tick')}:not(${p('is-endpoint')})`;
    const at = (selector: string) =>
      rules.findIndex(
        r =>
          r.within.join() === FORCED &&
          oneLine(r.rule.selectorText) === selector
      );
    const hairline = at(`${p('slider')}${p('has-ticks')} ${line}`);
    const plain = at(`${p('slider')}${p('is-disabled')} ${line}`);
    expect(plain).toBeGreaterThan(-1);
    expect(hairline).toBeGreaterThan(plain);
  });

  it('draw the tick and its label at full strength in forced colors', () => {
    // Forced colors keeps an opacity, so the tick's would halve the line and
    // the label inside it there.
    expect(values(p('slider-tick'), 'opacity', [FORCED])).toEqual(['1']);
  });

  it('draw a disabled slider’s ticks and labels in the color for disabled text in forced colors', () => {
    const disabled = `${p('slider')}${p('is-disabled')}`;
    expect(
      values(
        `${disabled} ${p('slider-tick')}:not(${p('is-endpoint')})`,
        'background',
        [FORCED]
      ).map(v => v.toLowerCase())
    ).toEqual(['graytext']);
    expect(
      values(`${disabled} ${p('slider-tick-label')}`, 'color', [FORCED]).map(
        v => v.toLowerCase()
      )
    ).toEqual(['graytext']);
  });

  it('draw a disabled slider’s input at full strength in forced colors', () => {
    // Its usual opacity sits on the input, which holds the thumbs and, but for
    // a range slider, the track, and would halve the GrayText they're drawn in.
    const input = `${p('slider')}${p('is-disabled')} ${p('slider-input')}`;
    expect(values(input, 'opacity', [])).toEqual([
      'var(--bulma-slider-disabled-opacity)',
    ]);
    expect(values(input, 'opacity', [FORCED])).toEqual(['1']);
    // The two rules tie on specificity, so the reset wins by coming later.
    const at = (within: string[]) =>
      rules.findIndex(
        r =>
          r.within.join() === within.join() &&
          r.rule.selectorText === input &&
          r.rule.style.getPropertyValue('opacity')
      );
    expect(at([FORCED])).toBeGreaterThan(at([]));
  });
});

// A circle thumb is drawn at 1.2 times its size. Each size's circle was one
// rule whose selector list held both engines' thumbs, which Chromium and
// Safari drop whole, so they drew every sized circle at the default size
// (#2324). jsdom keeps no pseudo-elements, so the rules are read off the
// compiled sheet, with no prefix and under one.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('A circle Slider thumb’s size, with %s', (_label, prefix) => {
  const p = (name: string) => `.${prefix}${name}`;
  const compiled = sass
    .compileString(
      `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
       @use 'form/slider';`,
      {
        loadPaths: [SCSS, NODE_MODULES],
        quietDeps: true,
        logger: sass.Logger.silent,
      }
    )
    .css.replace(/\/\*[\s\S]*?\*\//g, '');
  /** Each innermost rule's selector list and its declarations, as written. */
  const rules = Array.from(compiled.matchAll(/([^{}]+)\{([^{}]*)\}/g), m => ({
    selectors: m[1].split(',').map(s => s.trim()),
    body: m[2].replace(/\s+/g, ' ').trim(),
  }));

  it('never lists one engine’s thumb with another’s in a selector', () => {
    const engines = (selectors: string[]) =>
      new Set(
        selectors.flatMap(s => s.match(/::-(?:webkit|moz)-/g) ?? ['plain'])
      );
    expect(
      rules.filter(r => engines(r.selectors).size > 1).map(r => r.selectors)
    ).toEqual([]);
  });

  it.each(['small', 'medium', 'large'])(
    'draws a %s circle thumb at 1.2 times the size’s thumb in each engine',
    size => {
      for (const pseudo of ['::-webkit-slider-thumb', '::-moz-range-thumb']) {
        const selector = `${p('slider')}${p('is-circle')}${p(`is-${size}`)} ${p('slider-input')}${pseudo}`;
        const found = rules.filter(
          r => r.selectors.length === 1 && r.selectors[0] === selector
        );
        expect(found).toHaveLength(1);
        const size12 = `calc(var(--bulma-slider-thumb-size-${size}) * 1.2)`;
        expect(found[0].body).toBe(`width: ${size12}; height: ${size12};`);
      }
    }
  );
});

// A range slider paints its track and fill on `.slider-track` and shows only
// its inputs' thumbs. A vertical input's gradient weighed as much as the
// range rule that clears it and came later, so a vertical range slider's
// inputs painted the track over the fill and the low thumb (#2325). jsdom
// drops a gradient that reads a variable, so each gradient is swapped for a
// color it keeps, and its cascade picks which one an input takes.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('A Slider input’s background, with %s', (_label, prefix) => {
  const GRADIENT = 'rgb(1, 2, 3)';
  const CLEAR = 'rgba(0, 0, 0, 0)';
  let sheet: HTMLStyleElement;
  beforeAll(() => {
    sheet = document.createElement('style');
    sheet.textContent = sass
      .compileString(
        `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
         @use 'form/slider';`,
        {
          loadPaths: [SCSS, NODE_MODULES],
          quietDeps: true,
          logger: sass.Logger.silent,
        }
      )
      .css.replace(/linear-gradient\((?:[^()]|\([^()]*\))*\)/g, GRADIENT);
    document.head.appendChild(sheet);
  });
  afterAll(() => sheet.remove());

  it.each([
    [
      'a vertical range slider',
      <Slider key="vr" range orientation="vertical" />,
      CLEAR,
    ],
    [
      'a rounded, disabled vertical range slider',
      <Slider key="vd" range orientation="vertical" isRounded disabled />,
      CLEAR,
    ],
    [
      'a vertical range slider on a right-to-left page',
      <div key="vrtl" dir="rtl">
        <Slider range orientation="vertical" />
      </div>,
      CLEAR,
    ],
    ['a range slider', <Slider key="r" range />, CLEAR],
    [
      'a vertical slider',
      <Slider key="v" aria-label="Level" orientation="vertical" />,
      GRADIENT,
    ],
    ['a slider', <Slider key="1" aria-label="Level" />, GRADIENT],
  ])('paints the inputs of %s: %s', (_name, ui, background) => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
    );
    const inputs = Array.from(
      container.querySelectorAll(`.${prefix}slider-input`)
    );
    expect(inputs.length).toBeGreaterThan(0);
    for (const input of inputs) {
      expect(getComputedStyle(input).backgroundColor).toBe(background);
    }
  });

  // Once they no longer paint the track, a vertical range slider's inputs
  // stand 24px wide, as a horizontal one's stand 24px tall, the box its thumbs
  // press on, which is what axe measures of them.
  it.each([
    [
      'a vertical range slider',
      <Slider key="vr" range orientation="vertical" />,
      'max(24px, var(--slider-size-track-height, var(--bulma-slider-track-height)))',
    ],
    [
      'a vertical slider',
      <Slider key="v" aria-label="Level" orientation="vertical" />,
      'var(--slider-size-track-height, var(--bulma-slider-track-height))',
    ],
  ])('stands the inputs of %s as wide as: %s', (_name, ui, width) => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
    );
    const inputs = Array.from(
      container.querySelectorAll(`.${prefix}slider-input`)
    );
    expect(inputs.length).toBeGreaterThan(0);
    for (const input of inputs) {
      expect(getComputedStyle(input).width.replace(/\s+/g, ' ')).toBe(width);
    }
  });
});

// A range slider's inputs take no presses, so its thumbs are its only targets,
// and two can sit side by side, so each needs a 24px target of its own
// (#2195). A thumb drawn smaller grows by a transparent band and draws its
// circle inside it. jsdom draws nothing and keeps no pseudo-elements, so this
// reads the rules off the compiled sheet and checks which sliders they reach
// in jsdom's cascade.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('A range Slider thumb’s target, with %s', (_label, prefix) => {
  const FORCED = '@media (forced-colors: active)';
  const p = (name: string) => `.${prefix}${name}`;
  const compiled = sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'form/slider';`,
    {
      loadPaths: [SCSS, NODE_MODULES],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  ).css;

  /**
   * Every style rule in Sass's expanded output, with the at-rules around it,
   * and its declarations as written. jsdom's CSSOM can drop a value it doesn't
   * parse, a `var()` in a shorthand among them, so the text is read as is.
   */
  const rules = (() => {
    const out: {
      within: string[];
      selector: string;
      decls: Record<string, string>;
    }[] = [];
    const open: (string | (typeof out)[number])[] = [];
    let buffer = '';
    for (const char of compiled.replace(/\/\*[\s\S]*?\*\//g, '')) {
      if (char === '{') {
        const head = buffer.replace(/\s+/g, ' ').trim();
        buffer = '';
        if (head.startsWith('@')) open.push(head);
        else {
          const rule = {
            within: open.filter((o): o is string => typeof o === 'string'),
            selector: head,
            decls: {},
          };
          out.push(rule);
          open.push(rule);
        }
      } else if (char === '}') {
        const closed = open.pop();
        if (closed && typeof closed !== 'string') {
          for (const decl of buffer.split(';')) {
            const at = decl.indexOf(':');
            if (at < 0) continue;
            closed.decls[decl.slice(0, at).trim()] = decl
              .slice(at + 1)
              .replace(/\s+/g, ' ')
              .trim();
          }
        }
        buffer = '';
      } else buffer += char;
    }
    return out;
  })();

  /** The declarations of the one rule for exactly `selector`, at the top level or in `within`. */
  const decls = (selector: string, within: string[] = []) => {
    const found = rules.filter(
      r =>
        r.within.join() === within.join() &&
        r.selector.split(/\s*,\s*/).join(', ') === selector
    );
    expect(found).toHaveLength(1);
    return found[0].decls;
  };

  const banded = `${p('slider')}${p('is-range')}:not(${p('is-medium')}):not(${p('is-large')})`;
  const thumbOf = `${banded} ${p('slider-input')}${p('slider-input')}`;
  // Firefox draws its thumb's border outside its width, so only its small
  // thumbs need the band there.
  const bandedMoz = `${p('slider')}${p('is-range')}${p('is-small')}`;
  const mozThumbOf = `${bandedMoz} ${p('slider-input')}${p('slider-input')}`;
  const inputs = `${p('slider')}${p('is-range')}:not(${p('is-vertical')}) ${p('slider-input')}${p('slider-input')}`;

  it('has each size tell the thumbs their size, as it tells the ticks its track', () => {
    // Only a small thumb is banded, but the slider's box holds every size's
    // (#2345).
    for (const size of ['small', 'medium', 'large']) {
      expect(
        decls(`${p('slider')}${p(`is-${size}`)}`)['--slider-size-thumb-size']
      ).toBe(`var(--bulma-slider-thumb-size-${size})`);
    }
  });

  it('bands a thumb by half of what its drawn size falls short of 24px', () => {
    expect(decls(banded)).toEqual({
      '--slider-thumb-drawn':
        'var(--slider-size-thumb-size, var(--bulma-slider-thumb-size))',
      '--slider-thumb-band': 'max(0px, (24px - var(--slider-thumb-drawn)) / 2)',
      // The slider's box holds the 24px box too (#2345).
      '--slider-thumb-extent':
        'max(24px, var(--slider-thumb-drawn) + var(--slider-thumb-outset, 0px))',
    });
  });

  it('bands a circle thumb by the 1.2 times its size it’s drawn at', () => {
    expect(decls(`${banded}${p('is-circle')}`)).toEqual({
      '--slider-thumb-drawn':
        'calc(var(--slider-size-thumb-size, var(--bulma-slider-thumb-size)) * 1.2)',
    });
  });

  it('grows a WebKit thumb by the band and draws its circle inside it', () => {
    expect(decls(`${thumbOf}::-webkit-slider-thumb`)).toEqual({
      width: 'calc(var(--slider-thumb-drawn) + 2 * var(--slider-thumb-band))',
      height: 'calc(var(--slider-thumb-drawn) + 2 * var(--slider-thumb-band))',
      padding: '1px',
      border: 'var(--slider-thumb-band) solid transparent',
      'background-clip': 'content-box',
      outline: '2px solid var(--bulma-slider-thumb-border)',
      'outline-offset': 'calc(-2px - var(--slider-thumb-band))',
      // The ring's colour fades on hover, and the halo grows in on focus, as
      // the border and the spread shadow did.
      'transition-property':
        'transform, outline-color, outline-width, outline-offset, box-shadow',
    });
  });

  it('grows a small Firefox thumb by its own band, to the same 24px', () => {
    // Its 2px ring sits outside its width, so its band is half of what its
    // drawn size and the ring fall short of 24px. The box is sized whole,
    // since Firefox rounds a band under a pixel, a small circle's, up to one.
    expect(decls(mozThumbOf)).toEqual({
      '--slider-moz-thumb-band':
        'max(0px, (20px - var(--slider-thumb-drawn)) / 2)',
    });
    expect(decls(`${mozThumbOf}::-moz-range-thumb`)).toEqual({
      'box-sizing': 'border-box',
      width:
        'calc(var(--slider-thumb-drawn) + 4px + 2 * var(--slider-moz-thumb-band))',
      height:
        'calc(var(--slider-thumb-drawn) + 4px + 2 * var(--slider-moz-thumb-band))',
      padding: '1px',
      border: 'var(--slider-moz-thumb-band) solid transparent',
      'background-clip': 'content-box',
      outline: '2px solid var(--bulma-slider-thumb-border)',
      'outline-offset': 'calc(-2px - var(--slider-moz-thumb-band))',
      'transition-property': 'transform, outline-color, box-shadow',
    });
  });

  it('rings a hovered thumb in the fill color', () => {
    expect(decls(`${thumbOf}::-webkit-slider-thumb:hover`)).toEqual({
      'outline-color': 'var(--bulma-slider-fill-color)',
    });
    expect(
      decls(
        `${mozThumbOf}::-moz-range-thumb:hover, ${mozThumbOf}:focus::-moz-range-thumb`
      )
    ).toEqual({ 'outline-color': 'var(--bulma-slider-fill-color)' });
  });

  it('keeps a focused thumb’s 3px halo at the circle’s edge, and its ring in the fill color', () => {
    // The halo was a spread shadow, which the grown box would push out by
    // the band, so the outline draws it from the circle's edge instead.
    expect(decls(`${thumbOf}:focus::-webkit-slider-thumb`)).toEqual({
      outline:
        '3px solid hsla(var(--bulma-primary-h), var(--bulma-primary-s), 50%, 0.3)',
      'outline-offset': 'calc(-1 * var(--slider-thumb-band))',
      'box-shadow': 'inset 0 0 0 2px var(--bulma-slider-fill-color)',
    });
  });

  it('stands a horizontal range slider’s inputs 24px tall, and keeps their length', () => {
    // A longer input would reach past the slider's box, so a thumb stops the
    // band short of each end instead.
    expect(decls(inputs)).toEqual({
      height:
        'max(24px, var(--slider-size-track-height, var(--bulma-slider-track-height)))',
    });
  });

  it('draws the ring in the system’s colors in forced colors', () => {
    const forced = (selector: string) => decls(selector, [FORCED]);
    const off = (scope: string) =>
      `${scope.replace(p('slider'), `${p('slider')}${p('is-disabled')}`)} ${p('slider-input')}${p('slider-input')}`;
    expect(
      forced(
        `${thumbOf}::-webkit-slider-thumb, ${thumbOf}::-webkit-slider-thumb:hover`
      )
    ).toEqual({ 'outline-color': 'ButtonText' });
    expect(
      forced(
        `${mozThumbOf}::-moz-range-thumb, ${mozThumbOf}::-moz-range-thumb:hover`
      )
    ).toEqual({ 'outline-color': 'ButtonText' });
    const webkitOff = off(banded);
    expect(
      forced(
        `${webkitOff}::-webkit-slider-thumb, ${webkitOff}::-webkit-slider-thumb:hover`
      )
    ).toEqual({ 'outline-color': 'GrayText' });
    const mozOff = off(bandedMoz);
    expect(
      forced(`${mozOff}::-moz-range-thumb, ${mozOff}::-moz-range-thumb:hover`)
    ).toEqual({ 'outline-color': 'GrayText' });
    // Focused, the ring is the outline again, in Highlight, with no halo.
    expect(forced(`${thumbOf}:focus::-webkit-slider-thumb`)).toEqual({
      outline: '2px solid Highlight',
      'outline-offset': 'calc(-2px - var(--slider-thumb-band))',
      'box-shadow': 'none',
    });
    expect(forced(`${mozThumbOf}:focus::-moz-range-thumb`)).toEqual({
      'outline-color': 'Highlight',
    });
  });

  describe('in the cascade', () => {
    let sheet: HTMLStyleElement;
    beforeAll(() => {
      sheet = document.createElement('style');
      sheet.textContent = compiled;
      document.head.appendChild(sheet);
    });
    afterAll(() => sheet.remove());

    const sliderOf = (ui: ReactElement) =>
      render(
        <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
      ).container.querySelector(p('slider')) as HTMLElement;

    it.each([
      [
        'a default range slider',
        <Slider key="d" range tooltip="always" />,
        true,
      ],
      [
        'a small one',
        <Slider key="s" range size="small" tooltip="always" />,
        true,
      ],
      [
        'a vertical one',
        <Slider key="v" range orientation="vertical" tooltip="always" />,
        true,
      ],
      [
        'a medium one',
        <Slider key="m" range size="medium" tooltip="always" />,
        false,
      ],
      [
        'a large one',
        <Slider key="l" range size="large" tooltip="always" />,
        false,
      ],
      [
        'a circle one',
        <Slider key="c" range isCircle tooltip="always" />,
        true,
      ],
      [
        'a small circle one',
        <Slider key="sc" range isCircle size="small" tooltip="always" />,
        true,
      ],
      [
        'a medium circle one',
        <Slider key="mc" range isCircle size="medium" tooltip="always" />,
        false,
      ],
      ['a single slider', <Slider key="1" tooltip="always" />, false],
    ])('bands the thumbs of %s: %s', (_name, ui, bands) => {
      const slider = sliderOf(ui);
      expect(slider.matches(banded)).toBe(bands);
      // The value bubble is placed by the box exactly where the stylesheet
      // gives the thumbs one, so `Slider.tsx` and this partial agree.
      for (const output of Array.from(
        slider.querySelectorAll<HTMLElement>(p('slider-output'))
      )) {
        const at = output.style.insetInlineStart || output.style.bottom || '';
        expect(at.includes('max(24px')).toBe(bands);
      }
      // Firefox's band reaches the small one alone.
      expect(slider.matches(bandedMoz)).toBe(
        bands && slider.matches(p('is-small'))
      );
      for (const input of Array.from(
        slider.querySelectorAll(p('slider-input'))
      )) {
        expect(input.matches(thumbOf)).toBe(bands);
      }
    });

    it.each([
      ['a range slider', <Slider key="r" range />, true],
      ['a circle range slider', <Slider key="c" range isCircle />, true],
      [
        'a vertical range slider',
        <Slider key="v" range orientation="vertical" />,
        false,
      ],
      ['a single slider', <Slider key="1" />, false],
    ])('stands the inputs of %s 24px tall: %s', (_name, ui, grows) => {
      const slider = sliderOf(ui);
      for (const input of Array.from(
        slider.querySelectorAll(p('slider-input'))
      )) {
        expect(input.matches(inputs)).toBe(grows);
      }
    });
  });
});

// A range slider positions its track and its inputs absolutely, so its box
// was the default thumb's height at every size, and a bigger thumb, or a
// circle one, reached past it (#2345). A vertical slider's box was its track
// and its side padding across, or its padding alone for a range one, so its
// thumbs reached past it too. jsdom works out no layout, so this reads what
// the cascade sizes each box by, with no prefix and under one.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('A Slider’s box around its thumbs, with %s', (_label, prefix) => {
  const p = (name: string) => `.${prefix}${name}`;
  let sheet: HTMLStyleElement;
  beforeAll(() => {
    sheet = document.createElement('style');
    sheet.textContent = sass.compileString(
      `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
       @use 'form/slider';`,
      {
        loadPaths: [SCSS, NODE_MODULES],
        quietDeps: true,
        logger: sass.Logger.silent,
      }
    ).css;
    document.head.appendChild(sheet);
  });
  afterAll(() => sheet.remove());

  const styleOf = (ui: ReactElement) =>
    getComputedStyle(
      render(
        <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
      ).container.querySelector(p('slider')) as HTMLElement
    );
  const box = (ui: ReactElement) => {
    const style = styleOf(ui);
    return {
      minHeight: style.minHeight.replace(/\s+/g, ' '),
      minWidth: style.minWidth.replace(/\s+/g, ' '),
    };
  };

  // The thumb as it's drawn: its size's, or the theme's without a size,
  // and in Firefox with the border it draws outside that.
  const drawn = 'var(--slider-size-thumb-size,var(--bulma-slider-thumb-size))';
  const outset = 'var(--slider-thumb-outset,0px)';
  const extent = (ui: ReactElement) =>
    styleOf(ui).getPropertyValue('--slider-thumb-extent').replace(/\s+/g, '');

  // A default or small range slider's thumbs take presses on a box 24px
  // square, grown by a clear band, which its box holds as well.
  const pressed =
    'max(24px,var(--slider-thumb-drawn)+var(--slider-thumb-outset,0px))';

  it.each([
    ['default', undefined, '', pressed],
    ['small', 'small', 'var(--bulma-slider-thumb-size-small)', pressed],
    [
      'medium',
      'medium',
      'var(--bulma-slider-thumb-size-medium)',
      `calc(${drawn}+${outset})`,
    ],
    [
      'large',
      'large',
      'var(--bulma-slider-thumb-size-large)',
      `calc(${drawn}+${outset})`,
    ],
  ] as const)(
    'measures a %s range slider’s thumbs by its size',
    (_n, size, thumb, measured) => {
      const ui = <Slider range size={size} />;
      expect(styleOf(ui).getPropertyValue('--slider-size-thumb-size')).toBe(
        thumb
      );
      expect(extent(ui)).toBe(measured);
    }
  );

  it.each([
    ['a single slider', <Slider key="1" />],
    [
      'a small vertical one',
      <Slider key="v" orientation="vertical" size="small" />,
    ],
  ])('measures the thumb of %s as it’s drawn, with no press box', (_n, ui) => {
    expect(extent(ui)).toBe(`calc(${drawn}+${outset})`);
  });

  it.each([
    [
      'a default vertical range slider',
      <Slider key="v" range orientation="vertical" />,
    ],
    [
      'a small circle range slider',
      <Slider key="c" range size="small" isCircle />,
    ],
  ])('holds the 24px press boxes of %s', (_n, ui) => {
    expect(extent(ui)).toBe(pressed);
  });

  it('measures a circle thumb at the 1.2 times its size it’s drawn at', () => {
    expect(extent(<Slider range isCircle size="large" />)).toBe(
      `calc(${drawn}*1.2+${outset})`
    );
  });

  it.each([
    ['a range slider', <Slider key="r" range />],
    ['a large one', <Slider key="l" range size="large" />],
    ['a large circle one', <Slider key="c" range size="large" isCircle />],
  ])(
    'makes %s as tall as its thumbs, and no shorter than the default thumb',
    (_name, ui) => {
      expect(box(ui)).toEqual({
        minHeight:
          'max(var(--bulma-slider-thumb-size), var(--slider-thumb-extent))',
        minWidth: 'auto',
      });
    }
  );

  it.each([
    ['a vertical slider', <Slider key="v" orientation="vertical" />],
    [
      'a vertical range slider',
      <Slider key="r" range orientation="vertical" />,
    ],
    [
      'a large circle vertical one',
      <Slider key="c" orientation="vertical" size="large" isCircle />,
    ],
  ])('makes %s as wide as its thumbs', (_name, ui) => {
    expect(box(ui)).toEqual({
      minHeight: 'auto',
      minWidth: 'var(--slider-thumb-extent)',
    });
  });

  it('leaves a single horizontal slider’s box to its track’s margins and its padding, which hold its thumbs', () => {
    expect(box(<Slider size="large" isCircle />)).toEqual({
      minHeight: 'auto',
      minWidth: 'auto',
    });
  });
});

// A horizontal Slider's labels at the minimum and the maximum were centred on
// its track's ends, so half of each reached past its box, and a vertical
// Slider's labels hung below their ticks, over the line, outside its box
// (#2444). jsdom works out no layout and drops logical properties from its
// cascade, so this reads the rules off the compiled sheet as written, and
// which elements they reach in jsdom's cascade, with no prefix and under one.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('A Slider’s tick labels at its edges, with %s', (_label, prefix) => {
  const p = (name: string) => `.${prefix}${name}`;
  const compiled = sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'form/slider';`,
    {
      loadPaths: [SCSS, NODE_MODULES],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  ).css;

  /** The declarations of every innermost rule, by its selector list. */
  const blocks = Array.from(
    compiled.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g),
    m => ({
      selector: m[1].replace(/\s+/g, ' ').trim(),
      decls: Object.fromEntries(
        m[2]
          .split(';')
          .map(d => d.trim())
          .filter(Boolean)
          .map(d => {
            const at = d.indexOf(':');
            return [
              d.slice(0, at).trim(),
              d
                .slice(at + 1)
                .replace(/\s+/g, ' ')
                .trim(),
            ];
          })
      ) as Record<string, string>,
    })
  );
  const decls = (selector: string) => {
    const found = blocks.filter(b => b.selector === selector);
    expect(found).toHaveLength(1);
    return found[0].decls;
  };

  const horizontal = `${p('slider')}:not(${p('is-vertical')})`;
  const startLabel = `${horizontal} ${p('slider-tick')}${p('is-min')} ${p('slider-tick-label')}`;
  const endLabel = `${horizontal} ${p('slider-tick')}${p('is-max')} ${p('slider-tick-label')}`;
  const verticalLabel = `${p('slider')}${p('is-vertical')} ${p('slider-tick-label')}`;
  const labelled = `${p('slider')}:where(${p('is-vertical')}${p('has-tick-labels')})`;

  it('aligns the labels at the minimum and the maximum inward, from the inline start', () => {
    // Logical insets, so a right-to-left page, where the minimum's tick is
    // on the right, mirrors them, and no physical side.
    expect(decls(startLabel)).toEqual({
      'inset-inline-start': '50%',
      'inset-inline-end': 'auto',
      transform: 'none',
    });
    expect(decls(endLabel)).toEqual({
      'inset-inline-start': 'auto',
      'inset-inline-end': '50%',
      transform: 'none',
    });
  });

  it('centres a vertical slider’s labels on their ticks, 4px clear of the line', () => {
    expect(decls(verticalLabel)).toEqual({
      top: '50%',
      left: 'calc(var(--bulma-slider-tick-height) + 4px)',
      'margin-top': '0',
      transform: 'translateY(-50%)',
    });
  });

  it('keeps room around a vertical slider for its labels, as lightly as `.slider`', () => {
    // Half a label's line at Bulma's 1.5 line height, read from no Bulma
    // variable, so a build without Bulma's base keeps it, and `:where()`
    // leaves an app's own margins for the slider the stronger rule.
    expect(decls(labelled)).toEqual({
      'margin-block': 'calc(var(--bulma-slider-tick-label-font-size) * 0.75)',
      'margin-right': 'var(--bulma-slider-vertical-label-room)',
    });
    expect(compiled).toContain('--bulma-slider-vertical-label-room: 2rem');
  });

  describe('in the cascade', () => {
    let sheet: HTMLStyleElement;
    beforeAll(() => {
      sheet = document.createElement('style');
      sheet.textContent = compiled;
      document.head.appendChild(sheet);
    });
    afterAll(() => sheet.remove());

    const marks = [
      { value: 0, label: 'Low' },
      { value: 50, label: 'Mid' },
      { value: 100, label: 'High' },
    ];
    const labelsOf = (ui: ReactElement, dir = 'ltr') => {
      const { container } = render(
        <div dir={dir}>
          <ConfigProvider classPrefix={prefix}>{ui}</ConfigProvider>
        </div>
      );
      const slider = container.querySelector(p('slider')) as HTMLElement;
      const label = (text: string) =>
        Array.from(slider.querySelectorAll(p('slider-tick-label'))).find(
          el => el.textContent === text
        )!;
      return { slider, label };
    };

    // The rules reach the same labels in either direction. That they mirror
    // right to left is the logical insets' work, which the declarations
    // above hold.
    it.each([
      ['a single slider', false, 'ltr'],
      ['a range slider', true, 'ltr'],
      ['a single slider right to left', false, 'rtl'],
    ])('aligns the end labels of %s inward', (_name, range, dir) => {
      const { label } = labelsOf(
        <Slider aria-label="Value" range={range} marks={marks} />,
        dir
      );
      expect(label('Low').matches(startLabel)).toBe(true);
      expect(label('High').matches(endLabel)).toBe(true);
      for (const end of [startLabel, endLabel]) {
        expect(label('Mid').matches(end)).toBe(false);
      }
    });

    it('leaves a vertical slider’s end labels centred on their ticks', () => {
      const { slider, label } = labelsOf(
        <Slider aria-label="Value" orientation="vertical" marks={marks} />
      );
      expect(label('Low').matches(startLabel)).toBe(false);
      expect(label('High').matches(endLabel)).toBe(false);
      expect(label('Low').matches(verticalLabel)).toBe(true);
      expect(slider.matches(labelled)).toBe(true);
    });

    it.each([
      [
        'a vertical slider with ticks and no labels',
        <Slider key="v" aria-label="Value" orientation="vertical" ticks />,
      ],
      [
        'a horizontal one with labels',
        <Slider key="h" aria-label="Value" marks={marks} />,
      ],
    ])('keeps no room around %s', (_name, ui) => {
      const { slider } = labelsOf(ui);
      expect(slider.matches(labelled)).toBe(false);
    });
  });
});
