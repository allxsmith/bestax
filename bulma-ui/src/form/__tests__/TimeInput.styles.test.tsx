// A class or a custom property reaching the stylesheet says nothing about
// whether anything reads it, which is how `color` sat dead on the wheels until
// #701 and the mobile overrides wrote names no rule used. These compile the
// real SCSS and check what it actually does.
import { render } from '@testing-library/react';
import { compileScss, compileSheet } from '../../__tests__/compile-scss';
import { cascade, compilePartial, rulesOf } from '../../__tests__/css-cascade';
import { ConfigProvider } from '../../helpers/Config';
import { TimeInput } from '../TimeInput';
import type { TimeInputProps } from '../TimeInput';
import { dayPeriods } from './dayPeriods';

let styleEl: HTMLStyleElement;

// A hook keeps Vitest's 10s default rather than `testTimeout`, and
// sass-embedded's start can take longer than that on a loaded machine.
beforeAll(() => {
  styleEl = document.createElement('style');
  styleEl.textContent = compileSheet('form/_timeinput.scss');
  document.head.appendChild(styleEl);
}, 30_000);

afterAll(() => {
  styleEl.remove();
});

const colors = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

describe('TimeInput wheel colour styles', () => {
  it.each(colors)(
    'points the band and the selected value at %s on each wheel',
    color => {
      const { getAllByRole } = render(
        <TimeInput inline color={color} enableSeconds />
      );
      for (const wheel of getAllByRole('spinbutton')) {
        const style = getComputedStyle(wheel);
        expect(
          style.getPropertyValue('--bulma-timeinput-wheel-selected-bg').trim()
        ).toBe(`var(--bulma-${color})`);
        expect(
          style
            .getPropertyValue('--bulma-timeinput-wheel-selected-color')
            .trim()
        ).toBe(`var(--bulma-${color}-invert)`);
      }
    }
  );

  it('leaves an uncoloured wheel on the inherited default', () => {
    // The `primary` default the root registers, which the wheel inherits.
    const { getAllByRole } = render(<TimeInput inline />);
    for (const wheel of getAllByRole('spinbutton')) {
      expect(
        getComputedStyle(wheel)
          .getPropertyValue('--bulma-timeinput-wheel-selected-bg')
          .trim()
      ).toBe('var(--bulma-primary)');
    }
  });
});

/** Every top-level style rule whose selector is a keyboard focus state. */
function focusRules(sheet: CSSStyleSheet): CSSStyleRule[] {
  return Array.from(sheet.cssRules).filter(
    (rule): rule is CSSStyleRule =>
      rule instanceof CSSStyleRule &&
      rule.selectorText.includes(':focus-visible')
  );
}

describe('TimeInput focus ring', () => {
  // The wheel carries a mask, and the mask clips everything outside the
  // wheel's border box, so an outline on the wheel itself (which sits outside
  // it) never paints. The ring goes inset on the band, which the mask leaves
  // whole.
  it('puts no ring on the masked wheel itself', () => {
    const own = focusRules(styleEl.sheet as CSSStyleSheet).filter(
      r => r.selectorText === '.timeinput-wheel:focus-visible'
    );
    for (const rule of own) {
      expect(rule.style.getPropertyValue('outline')).toBe('');
      expect(rule.style.getPropertyValue('outline-style')).toBe('');
    }
  });

  it('draws it inset on the band in the selected value colour', () => {
    // It sits on the selection fill, which follows `color`, and the selected
    // value's colour is the one chosen to contrast with that fill.
    const band = focusRules(styleEl.sheet as CSSStyleSheet).find(
      r =>
        r.selectorText ===
        '.timeinput-wheel:focus-visible .timeinput-wheel-band'
    );
    expect(band?.style.getPropertyValue('outline')).toBe(
      '2px solid var(--bulma-timeinput-wheel-selected-color)'
    );
    expect(band?.style.getPropertyValue('outline-offset')).toBe('-2px');
  });
});

/** Every custom property the style rules in a list set, media blocks skipped. */
function customProperties(rules: CSSRuleList): string[] {
  const names = new Set<string>();
  for (const rule of Array.from(rules)) {
    if (!(rule instanceof CSSStyleRule)) continue;
    for (let i = 0; i < rule.style.length; i++) {
      const name = rule.style[i];
      if (name.startsWith('--')) names.add(name);
    }
  }
  return [...names];
}

/** Every custom property a `(max-width: …)` media block in the sheet sets. */
function mobileCustomProperties(sheet: CSSStyleSheet): string[] {
  const names = new Set<string>();
  for (const rule of Array.from(sheet.cssRules)) {
    if (!(rule instanceof CSSMediaRule)) continue;
    if (!/max-width/.test(rule.media.mediaText)) continue;
    for (const name of customProperties(rule.cssRules)) names.add(name);
  }
  return [...names];
}

/** The names no `var()` in the shipped stylesheet reads. */
let shipped: string | undefined;
function unread(names: string[]): string[] {
  shipped ??= compileSheet('bestax.scss');
  const css = shipped;
  return names.filter(
    name => !new RegExp(`var\\(\\s*${name}\\s*[,)]`).test(css)
  );
}

describe('TimeInput variables', () => {
  // A registered variable nothing reads is a theming knob that turns nothing,
  // which is where the wheel background and hover fill sat. The item height
  // is left that way on purpose: the wheels position items from a height the
  // component passes them, and dropping the Sass variable would break a theme
  // that sets it. So it is named here, and has to stay unread to stay named.
  const UNREAD = ['--bulma-timeinput-wheel-item-height'];

  it('registers only variables that some rule reads', () => {
    const registered = customProperties(
      (styleEl.sheet as CSSStyleSheet).cssRules
    );
    expect(registered).toEqual(expect.arrayContaining(UNREAD));
    expect(unread(registered)).toEqual(UNREAD);
  });

  it('leaves the wheel background transparent by default', () => {
    // The wheel sits on the popover, the inline frame or DateTimeInput's time
    // card, each with a background variable of its own. Any other default
    // would paint over whichever of those a theme had changed.
    const { container } = render(<TimeInput inline />);
    const root = container.querySelector<HTMLElement>('.timeinput');
    expect(root).not.toBeNull();
    expect(
      getComputedStyle(root as HTMLElement)
        .getPropertyValue('--bulma-timeinput-wheel-bg')
        .trim()
    ).toBe('transparent');
  });
});

/** Where each rule that paints the hover fill sits: a media query, or none. */
function hoverFillContexts(rules: CSSRuleList, media = ''): string[] {
  const found: string[] = [];
  for (const rule of Array.from(rules)) {
    if (rule instanceof CSSMediaRule) {
      found.push(...hoverFillContexts(rule.cssRules, rule.media.mediaText));
    } else if (rule instanceof CSSStyleRule) {
      for (let i = 0; i < rule.style.length; i++) {
        const name = rule.style[i];
        if (name.startsWith('--')) continue;
        if (
          rule.style
            .getPropertyValue(name)
            .includes('var(--bulma-timeinput-wheel-hover-bg)')
        ) {
          found.push(media || '(top level)');
        }
      }
    }
  }
  return found;
}

describe('TimeInput hover fill', () => {
  // A touch browser can leave `:hover` on the last item a finger lifted from,
  // and a drag leaves that item off the band, so an ungated fill sticks there.
  it('fills a hovered item only where the pointer can hover', () => {
    expect(
      hoverFillContexts((styleEl.sheet as CSSStyleSheet).cssRules)
    ).toEqual(['(hover: hover)']);
  });
});

describe('TimeInput mobile overrides', () => {
  // The small-viewport block adjusts the wheels and the popover by setting
  // custom properties. Setting one that no rule reads changes nothing, so
  // each has to appear in a `var()` somewhere in the full stylesheet.
  it('sets only custom properties that some rule reads', () => {
    const set = mobileCustomProperties(styleEl.sheet as CSSStyleSheet);
    expect(set.length).toBeGreaterThan(0);
    expect(unread(set)).toEqual([]);
  });
});

describe('TimeInput read-only wheels', () => {
  // A read-only wheel turns for nothing, so its items shouldn't offer a hover
  // fill or a hand. Taking the pointer off them does both.
  const pointer = (container: Element, prefix = '') =>
    Array.from(
      container.querySelectorAll(`.${prefix}timeinput-wheel-item`),
      item => getComputedStyle(item).pointerEvents
    );

  it('takes the pointer off the items of a read-only wheel only', () => {
    const { container } = render(
      <>
        <div>
          <TimeInput inline readOnly />
        </div>
        <div>
          <TimeInput inline />
        </div>
      </>
    );
    const [readOnly, editable] = Array.from(container.children);
    expect(new Set(pointer(readOnly))).toEqual(new Set(['none']));
    expect(pointer(editable)).not.toContain('none');
  });

  it('does it under a class prefix too', () => {
    const prefixed = document.createElement('style');
    prefixed.textContent = compileScss(
      `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: 'bestax-');
       @use 'form/timeinput';`
    );
    document.head.appendChild(prefixed);
    try {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <TimeInput inline readOnly />
        </ConfigProvider>
      );
      expect(new Set(pointer(container, 'bestax-'))).toEqual(new Set(['none']));
    } finally {
      prefixed.remove();
    }
  });
});

describe('TimeInput AM/PM wheel width', () => {
  // A locale's words for AM and PM can run longer than two digits, as Nepali's
  // पूर्वाह्न does, and the wheel cut them off at both ends. The width itself
  // needs a browser's layout; these check the rules that give it.
  const check = (container: Element, prefix = '') => {
    const wheels = Array.from(
      container.querySelectorAll(`.${prefix}timeinput-wheel`)
    );
    const ampm = wheels[wheels.length - 1];
    expect(ampm).toHaveClass(`${prefix}is-fitted`);
    // The size still sets the width, and the words set the least width.
    expect(getComputedStyle(ampm).width).toBe('40px');
    expect(getComputedStyle(ampm).minWidth).toBe('max-content');
    const sizers = ampm.querySelectorAll(`.${prefix}timeinput-wheel-sizer`);
    // The words are in attributes, which the stylesheet draws, so the page's
    // text holds each once, as its item.
    expect(Array.from(sizers, s => s.getAttribute('data-label'))).toEqual(
      dayPeriods('ja-JP')
    );
    for (const sizer of Array.from(sizers)) {
      expect(sizer).toBeEmptyDOMElement();
      const style = getComputedStyle(sizer);
      expect({
        height: style.height,
        visibility: style.visibility,
        whiteSpace: style.whiteSpace,
        paddingInline: style.getPropertyValue('padding-inline'),
        letterSpacing: style.letterSpacing,
        wordSpacing: style.wordSpacing,
        textTransform: style.textTransform,
        textIndent: style.textIndent,
      }).toEqual({
        height: '0px',
        visibility: 'hidden',
        whiteSpace: 'nowrap',
        // The band's corner radius, capped at the gap between wheels, so a
        // pill radius such as 9999px can't stretch the wheel.
        paddingInline:
          'min(var(--bulma-timeinput-wheel-radius), var(--bulma-timeinput-wheel-gap))',
        letterSpacing: 'normal',
        wordSpacing: 'normal',
        textTransform: 'none',
        textIndent: '0px',
      });
    }
    // The number wheels keep their width and size nothing.
    for (const wheel of wheels.slice(0, -1)) {
      expect(wheel).not.toHaveClass(`${prefix}is-fitted`);
      expect(getComputedStyle(wheel).minWidth).not.toBe('max-content');
      expect(wheel.querySelector(`.${prefix}timeinput-wheel-sizer`)).toBeNull();
    }
  };

  it('grows to the longest word, keeping its size as the least width', () => {
    const { container } = render(
      <TimeInput inline hourFormat="12" locale="ja-JP" size="small" />
    );
    check(container);
  });

  it('does it under a class prefix too', () => {
    const prefixed = document.createElement('style');
    prefixed.textContent = compileScss(
      `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: 'bestax-');
       @use 'form/timeinput';`
    );
    document.head.appendChild(prefixed);
    try {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <TimeInput inline hourFormat="12" locale="ja-JP" size="small" />
        </ConfigProvider>
      );
      check(container, 'bestax-');
    } finally {
      prefixed.remove();
    }
  });

  it.each(['', 'bestax-'])(
    'measures the words at the items’ size on a phone, prefix %j',
    prefix => {
      // jsdom doesn't apply media queries, so this reads the phone block.
      const sheet = document.createElement('style');
      sheet.textContent = compileScss(
        `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
         @use 'form/timeinput';`
      );
      document.head.appendChild(sheet);
      try {
        const sizes = new Map<string, string>();
        for (const rule of Array.from(
          (sheet.sheet as CSSStyleSheet).cssRules
        )) {
          if (!(rule instanceof CSSMediaRule)) continue;
          if (!/max-width/.test(rule.media.mediaText)) continue;
          for (const inner of Array.from(rule.cssRules)) {
            if (!(inner instanceof CSSStyleRule)) continue;
            for (const selector of inner.selectorText.split(',')) {
              if (inner.style.fontSize) {
                sizes.set(selector.trim(), inner.style.fontSize);
              }
            }
          }
        }
        // On the wheel, so its items and its copies, which inherit it,
        // measure and draw at one size.
        expect(sizes.get(`.${prefix}timeinput-wheel`)).toBe('1.1rem');
        expect(sizes.get(`.${prefix}timeinput-wheel-item`)).toBeUndefined();
        expect(sizes.get(`.${prefix}timeinput-wheel-sizer`)).toBeUndefined();
      } finally {
        sheet.remove();
      }
    }
  );
});

// Forced colors replaces the band's fill and the picked value's color, so the
// partial draws them in the system's selection colors there (#2021). These
// resolve what the band and the items get on a forced-colors page, from the
// partial compiled with no prefix and under one.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('TimeInput wheels in forced colors, with %s', (_label, prefix) => {
  // jsdom matches no `:focus-visible`, so the sheet reads it as a class the
  // test puts on the wheel it means.
  let raw = '';
  let css = '';
  beforeAll(() => {
    raw = compilePartial('form/timeinput', prefix);
    css = raw.replace(/:focus-visible/g, '.jsdom-focus-visible');
  }, 30_000);

  const forced = (el: Element, property: string) =>
    cascade(
      el,
      css,
      [property],
      (style, p) => style.getPropertyValue(p).trim() || undefined,
      { forcedColors: true }
    );

  const wheelsOf = (props: Partial<TimeInputProps> = {}) => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>
        <TimeInput
          inline
          defaultValue={new Date(2026, 0, 1, 10, 30)}
          {...props}
        />
      </ConfigProvider>
    );
    return Array.from(
      container.querySelectorAll<HTMLElement>('[role="spinbutton"]')
    ).map(wheel => ({
      wheel,
      band: wheel.querySelector(`.${prefix}timeinput-wheel-band`)!,
      picked: wheel.querySelector(
        `.${prefix}timeinput-wheel-item.${prefix}is-selected`
      )!,
      other: wheel.querySelector(
        `.${prefix}timeinput-wheel-item:not(.${prefix}is-selected)`
      )!,
    }));
  };

  it('draws the band in Highlight and leaves the values forced', () => {
    const wheels = wheelsOf();
    expect(wheels).toHaveLength(2);
    for (const { band, picked, other } of wheels) {
      expect(forced(band, 'forced-color-adjust')).toBe('none');
      expect(forced(band, 'background-color')).toBe('highlight');
      // The values take the system's text color, with the page's color the
      // browser draws behind them, on the band and off it alike.
      for (const value of [picked, other]) {
        expect(forced(value, 'forced-color-adjust')).toBeUndefined();
      }
    }
  });

  it('draws the focus ring on the band in HighlightText', () => {
    for (const { wheel, band } of wheelsOf()) {
      wheel.classList.add('jsdom-focus-visible');
      expect(forced(band, 'outline-color')).toBe('highlighttext');
      wheel.classList.remove('jsdom-focus-visible');
    }
  });

  it("fills a disabled wheel's band in GrayText, at full opacity", () => {
    for (const { wheel, band, picked, other } of wheelsOf({
      disabled: true,
    })) {
      expect(wheel).toHaveClass(`${prefix}is-disabled`);
      expect(forced(wheel, 'opacity')).toBe('1');
      expect(forced(band, 'background-color')).toBe('graytext');
      // GrayText marks the values, so they keep full opacity.
      for (const value of [picked, other]) {
        expect(value).toBeDisabled();
        expect(forced(value, 'color')).toBe('graytext');
        expect(forced(value, 'opacity')).toBe('1');
      }
    }
  });

  it('keeps a picked value that the picker blocks at full opacity', () => {
    const [hours] = wheelsOf({
      unselectableTimes: d => d.getHours() === 10,
    });
    expect(hours.wheel).not.toHaveClass(`${prefix}is-disabled`);
    expect(hours.picked).toBeDisabled();
    expect(forced(hours.band, 'background-color')).toBe('highlight');
    expect(forced(hours.picked, 'color')).toBe('graytext');
    expect(forced(hours.picked, 'opacity')).toBe('1');
  });

  it('names the system colors only inside the forced-colors block', () => {
    const { all } = rulesOf(raw);
    const outside = all.filter(
      ({ within }) => !within.includes('@media (forced-colors: active)')
    );
    expect(outside.length).toBeGreaterThan(0);
    for (const { rule } of outside) {
      expect(rule.style.cssText).not.toMatch(
        /\b(highlight|highlighttext|graytext|canvas)\b/i
      );
      expect(rule.style.getPropertyValue('forced-color-adjust')).toBe('');
    }
    expect(
      all.some(({ within }) =>
        within.includes('@media (forced-colors: active)')
      )
    ).toBe(true);
  });
});
