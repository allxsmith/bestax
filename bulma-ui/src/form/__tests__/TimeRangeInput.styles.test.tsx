// A class on an element proves nothing about the stylesheet, so these compile
// the real SCSS and read what it gives the panel and the field, with a class
// prefix and without.
import { render, fireEvent, screen } from '@testing-library/react';
import { TimeRangeInput } from '../TimeRangeInput';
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

const at = (hours: number) => new Date(2024, 5, 10, hours);
const style = (el: Element) => getComputedStyle(el);

describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('TimeRangeInput styles, with %s', (_label, prefix) => {
  const css = compileSource(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'form/daterangeinput';
     @use 'form/timeinput';
     @use 'form/timerangeinput';`
  );
  const renderPicker = (props: { inline?: boolean; appendToBody?: boolean }) =>
    render(
      <ConfigProvider classPrefix={prefix}>
        <TimeRangeInput
          label="Hours"
          defaultValue={[at(9), at(17)]}
          mobileNative={false}
          {...props}
        />
      </ConfigProvider>
    );

  it('lays the two ends out in a row, each under its heading', () => {
    inject(css);
    const { container } = renderPicker({ inline: true });
    const ends = container.querySelector(`.${prefix}timerangeinput-ends`)!;
    expect(style(ends).display).toBe('flex');
    expect(style(ends).flexWrap).toBe('wrap');
    expect(style(ends).gap).toBe('var(--bulma-timerangeinput-ends-gap)');
    const end = ends.querySelector(`.${prefix}timerangeinput-end`)!;
    expect(style(end).flexDirection).toBe('column');
    const heading = end.querySelector(`.${prefix}timerangeinput-heading`)!;
    expect(style(heading).color).toBe(
      'var(--bulma-timerangeinput-heading-color)'
    );
    expect(style(heading).fontSize).toBe(
      'var(--bulma-timerangeinput-heading-size)'
    );
  });

  it("gives the field the range pickers' gap, from the root's variables", () => {
    inject(css);
    const { container } = renderPicker({});
    const root = container.querySelector(`.${prefix}timerangeinput`)!;
    expect(style(root).getPropertyValue('--bulma-daterangeinput-gap')).toBe(
      '0.5em'
    );
    expect(
      style(root).getPropertyValue('--bulma-timerangeinput-ends-gap')
    ).toBe('1.5rem');
    expect(
      style(container.querySelector(`.${prefix}daterangeinput-field`)!).gap
    ).toBe('var(--bulma-daterangeinput-gap)');
  });

  it('registers its variables on a panel portaled out of the root', () => {
    inject(css);
    const { container } = renderPicker({ appendToBody: true });
    fireEvent.click(screen.getByRole('button', { name: 'Choose time range' }));
    const panel = document.querySelector(`.${prefix}timerangeinput-panel`)!;
    expect(container).not.toContainElement(panel as HTMLElement);
    expect(
      style(panel).getPropertyValue('--bulma-timerangeinput-ends-gap')
    ).toBe('1.5rem');
  });

  // jsdom inherits no custom property, so this reads the rules: a panel in
  // place must match none that declares the variables, or its own defaults
  // would hide a value set on the root.
  it('declares its variables on no panel in place, which inherits the root\u2019s', () => {
    inject(css);
    const { container } = renderPicker({});
    fireEvent.click(screen.getByRole('button', { name: 'Choose time range' }));
    const panel = container.querySelector(`.${prefix}timerangeinput-panel`)!;
    const root = container.querySelector(`.${prefix}timerangeinput`)!;
    const declaring = Array.from(
      (sheets[0].sheet as CSSStyleSheet).cssRules
    ).filter(
      (rule): rule is CSSStyleRule =>
        rule instanceof CSSStyleRule &&
        rule.style.getPropertyValue('--bulma-timerangeinput-ends-gap') !== ''
    );
    expect(declaring).toHaveLength(1);
    expect(root.matches(declaring[0].selectorText)).toBe(true);
    expect(panel.matches(declaring[0].selectorText)).toBe(false);
  });

  it("keeps each set of wheels to its own width on a small viewport, over TimeInput's stretch", () => {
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
    // TimeInput's own rule stretches a set of wheels across the panel.
    const stretch = rules.find(
      r => r.selectorText === `.${prefix}timeinput` && r.style.width === '100%'
    );
    expect(stretch).toBeDefined();
    // Inside an end, a selector with one more class puts the width back.
    const own = rules.find(
      r => r.selectorText === `.${prefix}timerangeinput-end .${prefix}timeinput`
    );
    expect(own?.style.width).toBe('auto');
  });
});
