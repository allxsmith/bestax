// A class on an element proves nothing about the stylesheet, so these compile
// the real SCSS and read what it gives the field, with a class prefix and
// without.
import { fireEvent, render, screen } from '@testing-library/react';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import { ConfigProvider } from '../../helpers/Config';
import { compileSource } from '../../__tests__/css-cascade';

const sheets: HTMLStyleElement[] = [];
const inject = (css: string) => {
  const el = document.createElement('style');
  el.textContent = css;
  document.head.appendChild(el);
  sheets.push(el);
};
afterEach(() => {
  for (const el of sheets.splice(0)) el.remove();
});

const style = (el: Element) => getComputedStyle(el);

describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('DateTimeRangeInput styles, with %s', (_label, prefix) => {
  const css = compileSource(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'form/daterangeinput';
     @use 'form/datetimerangeinput';`
  );
  const renderPicker = () =>
    render(
      <ConfigProvider classPrefix={prefix}>
        <DateTimeRangeInput label="Stay" mobileNative={false} />
      </ConfigProvider>
    );

  it("registers its variable on the root, beside the range field's", () => {
    inject(css);
    const { container } = renderPicker();
    const root = container.querySelector(`.${prefix}datetimerangeinput`)!;
    expect(
      style(root).getPropertyValue('--bulma-datetimerangeinput-stacked-gap')
    ).toBe('0.25em');
    expect(style(root).getPropertyValue('--bulma-daterangeinput-gap')).toBe(
      '0.5em'
    );
  });

  it('keeps the two inputs on one line on a wide viewport', () => {
    inject(css);
    const { container } = renderPicker();
    const field = container.querySelector(`.${prefix}daterangeinput-field`)!;
    // jsdom applies no max-width media rule, so this is the wide layout.
    expect(style(field).flexWrap).not.toBe('wrap');
    expect(
      style(container.querySelector(`.${prefix}daterangeinput-separator`)!)
        .display
    ).not.toBe('none');
  });

  it('stacks the two inputs on a small viewport, and drops the separator', () => {
    inject(css);
    const media = Array.from(
      (sheets[0].sheet as CSSStyleSheet).cssRules
    ).filter(
      (rule): rule is CSSMediaRule =>
        rule instanceof CSSMediaRule &&
        rule.conditionText === '(max-width: 768px)'
    );
    const rules = media.flatMap(rule =>
      Array.from(rule.cssRules).filter(
        (r): r is CSSStyleRule => r instanceof CSSStyleRule
      )
    );
    const inRoot = (part: string) =>
      rules.find(
        r =>
          r.selectorText ===
          `.${prefix}datetimerangeinput .${prefix}daterangeinput-${part}`
      );
    const field = inRoot('field');
    expect(field?.style.flexWrap).toBe('wrap');
    // Bulma's `.input` holds one line, and two need the room.
    expect(field?.style.height).toBe('auto');
    expect(field?.style.rowGap).toBe(
      'var(--bulma-datetimerangeinput-stacked-gap)'
    );
    expect(inRoot('input')?.style.flexBasis).toBe('100%');
    expect(inRoot('separator')?.style.display).toBe('none');
  });

  it("leaves DateRangeInput's own field on one line", () => {
    inject(css);
    const selectors = Array.from((sheets[0].sheet as CSSStyleSheet).cssRules)
      .filter((rule): rule is CSSMediaRule => rule instanceof CSSMediaRule)
      .flatMap(rule => Array.from(rule.cssRules))
      .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule)
      .filter(r => r.style.flexWrap === 'wrap')
      .map(r => r.selectorText);
    // Every wrapping rule is scoped to this picker's root.
    for (const selector of selectors) {
      expect(selector.startsWith(`.${prefix}datetimerangeinput `)).toBe(true);
    }
    expect(selectors.length).toBeGreaterThan(0);
  });

  // The months sit inside the panel here, not straight under the popover as
  // DateRangeInput's do, and the popover's own rules have to find them there.
  it('gives several months in the popover their width and their gap', () => {
    inject(
      compileSource(
        `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
         @use 'form/picker-popover';
         @use 'form/dateinput';`
      )
    );
    render(
      <ConfigProvider classPrefix={prefix}>
        <DateTimeRangeInput
          label="Stay"
          mobileNative={false}
          monthsToShow={2}
          appendToBody
        />
      </ConfigProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /choose/i }));
    const popover = screen.getByRole('dialog');
    expect(popover.querySelector(`.${prefix}calendar-months`)).not.toBeNull();
    expect(style(popover).width).toBe('max-content');
    expect(style(popover).getPropertyValue('--bulma-calendar-months-gap')).toBe(
      'var(--bulma-block-spacing)'
    );
  });
});
