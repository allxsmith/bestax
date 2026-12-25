// Regression test for #3090: `versions/bestax-no-dark-mode.scss` must emit
// Bulma's rules before bestax's, matching every other flavor, so equal-
// specificity bestax rules win over stock Bulma classes.
import { compileSheet } from '../../__tests__/compile-scss';
import { cascade } from '../../__tests__/css-cascade';

let CSS = '';

beforeAll(() => {
  CSS = compileSheet('versions/bestax-no-dark-mode.scss');
}, 30_000);

const element = (tag: string, className: string) => {
  const el = document.createElement(tag);
  el.className = className;
  return el;
};

const value = (el: Element, property: string) =>
  cascade(
    el,
    CSS,
    [property],
    (style, p) => style.getPropertyValue(p).trim() || undefined
  );

describe('bestax-no-dark-mode rule order (#3090)', () => {
  it('keeps Splitter as flex when combined with Bulma box', () => {
    expect(value(element('div', 'splitter box'), 'display')).toBe('flex');
  });

  it('keeps Cascader and TreeSelect clear buttons absolutely positioned', () => {
    expect(value(element('button', 'delete cascader-clear'), 'position')).toBe(
      'absolute'
    );
    expect(
      value(element('button', 'delete tree-select-clear'), 'position')
    ).toBe('absolute');
  });

  it('keeps styled Checkbox display and line-height over Bulma checkbox', () => {
    const label = element('label', 'checkbox styled-checkbox');
    expect(value(label, 'display')).toBe('inline-flex');
    expect(value(label, 'line-height')).toBe('1.5');
  });
});
