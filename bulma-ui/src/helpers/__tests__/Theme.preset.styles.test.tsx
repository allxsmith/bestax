// A theme's rule on a component has to hold at every size the component takes.
// Bulma gives a sized button corners of its own, `.button.is-small` and the
// rest, which outweigh a theme's `.button`, so Studio's pills turned square as
// soon as a button had a `size`. jsdom resolves the cascade of a custom
// property, so this asks each real stylesheet, with each theme over it, whether
// a size still changes what the theme set.
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { compileSheet } from '../../__tests__/compile-scss';
import { Button } from '../../elements/Button';
import { Buttons } from '../../elements/Buttons';
import * as themes from '../../themes';
import { ConfigProvider } from '../Config';
import { Theme } from '../Theme';

const SIZES = ['small', 'normal', 'medium', 'large'] as const;

/** Every style rule of `css`, the ones in an at-rule left out. */
const styleRules = (css: string): CSSStyleRule[] => {
  const element = document.createElement('style');
  element.textContent = css;
  document.head.append(element);
  const rules = [...(element.sheet as CSSStyleSheet).cssRules];
  element.remove();
  return rules.filter(
    (rule): rule is CSSStyleRule => rule instanceof CSSStyleRule
  );
};

/** What `theme` sets on a component: its class, and the variables. */
const componentRules = (css: string) =>
  styleRules(css).flatMap(({ selectorText, style }) => {
    const variables = [...style].filter(name => name.startsWith('--'));
    return selectorText
      .split(',')
      .map(selector => /^\.([\w-]+)$/.exec(selector.trim())?.[1])
      .filter(name => name && !name.startsWith('theme-'))
      .map(name => ({ name: name as string, variables }));
  });

describe.each([
  { file: 'bestax.scss', prefix: '' },
  { file: 'versions/bestax-prefixed.scss', prefix: 'bestax-' },
])('$file', ({ file, prefix }) => {
  let sheet: CSSStyleRule[];
  let library: HTMLStyleElement;

  beforeAll(() => {
    sheet = styleRules(compileSheet(file));
  });

  /** The library's rules for `variables`, rather than all of Bulma. */
  const load = (variables: string[]) => {
    library = document.createElement('style');
    library.textContent = sheet
      .filter(({ style }) =>
        variables.some(name => style.getPropertyValue(name))
      )
      .map(({ cssText }) => cssText)
      .join('\n');
    document.head.append(library);
  };

  afterEach(() => {
    cleanup();
    library.remove();
  });

  it.each(Object.values(themes))(
    '$id: a size changes nothing the theme sets on a component',
    theme => {
      const rules = componentRules(theme.css);
      expect(rules.length).toBeGreaterThan(0);
      load(rules.flatMap(({ variables }) => variables));
      const { container } = render(
        <ConfigProvider classPrefix={prefix || undefined}>
          <Theme isRoot preset={theme}>
            <i />
          </Theme>
        </ConfigProvider>
      );
      const element = container.querySelector('i')!;
      for (const { name, variables } of rules) {
        for (const variable of variables) {
          const at = (size: string) => {
            element.className = `${prefix}${name}${size && ` ${prefix}is-${size}`}`;
            return getComputedStyle(element).getPropertyValue(variable);
          };
          expect(at(''), `${name} ${variable}`).not.toBe('');
          for (const size of SIZES) {
            expect(at(size), `${name} ${size} ${variable}`).toBe(at(''));
          }
        }
      }
    }
  );

  it('rounds a Studio button of every size, and in sized Buttons', () => {
    const radius = '--bulma-control-radius';
    load([radius]);
    const { getAllByRole } = render(
      <ConfigProvider classPrefix={prefix || undefined}>
        <Theme isRoot preset={themes.studio}>
          <Button>Plain</Button>
          {SIZES.map(size => (
            <Button key={size} size={size}>
              {size}
            </Button>
          ))}
          {(['small', 'medium', 'large'] as const).map(size => (
            <Buttons key={size} size={size}>
              <Button>In a {size} row</Button>
            </Buttons>
          ))}
        </Theme>
      </ConfigProvider>
    );
    for (const button of getAllByRole('button')) {
      expect(
        getComputedStyle(button).getPropertyValue(radius).trim(),
        button.textContent!
      ).toBe('var(--bulma-radius-rounded)');
    }
  });
});
