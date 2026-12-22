// A TimeGrid's slots are a `.buttons` row that _timegrid.scss lays out as a
// grid. jsdom never loads the partial on its own and evaluates no media
// query, so these compile it, with no prefix and under one, and read its
// rules off the sheet.
import * as sass from 'sass';
import path from 'path';
import { render, screen } from '@testing-library/react';
import { TimeGrid } from '../TimeGrid';
import { ConfigProvider } from '../../helpers/Config';

const SCSS = path.resolve(__dirname, '../../scss');

// The Bulma bulma-ui depends on, found through its package.json.
const BULMA = path.dirname(require.resolve('bulma/package.json'));

const compile = (prefix: string, configure = '') =>
  sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'form/timegrid'${configure};`,
    {
      loadPaths: [SCSS, path.dirname(BULMA)],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  ).css;

type Rule = { selector: string; style: CSSStyleDeclaration; media: string };

/** Every style rule in the sheet, in source order, with its media query. */
function rulesOf(source: string): Rule[] {
  const sheet = document.createElement('style');
  sheet.textContent = source.replace(/@charset "UTF-8";/g, '');
  document.head.appendChild(sheet);
  const out: Rule[] = [];
  const walk = (list: CSSRuleList, media: string) => {
    for (const rule of Array.from(list)) {
      if (rule instanceof CSSStyleRule) {
        out.push({ selector: rule.selectorText, style: rule.style, media });
      } else if (rule instanceof CSSMediaRule) {
        walk(rule.cssRules, rule.media.mediaText);
      }
    }
  };
  try {
    walk((sheet.sheet as CSSStyleSheet).cssRules, '');
  } finally {
    sheet.remove();
  }
  return out;
}

/** The value the last rule under `media` gives `property` on `selector`. */
const declared = (
  rules: Rule[],
  selector: string,
  property: string,
  media = ''
) =>
  rules
    .filter(rule => rule.selector === selector && rule.media === media)
    .map(rule => rule.style.getPropertyValue(property))
    .filter(Boolean)
    .pop();

describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('TimeGrid styles with %s', (_name, prefix) => {
  const rules = rulesOf(compile(prefix));
  const grid = `.${prefix}time-grid`;
  const row = `.${prefix}buttons.${prefix}time-grid`;
  const body = `.${prefix}field-body > .${prefix}control:has(> .${prefix}time-grid)`;

  it('lays the buttons row out as a grid, outranking Bulma’s flex row', () => {
    // Two classes against Bulma's one, so it wins whichever sheet is first.
    expect(declared(rules, row, 'display')).toBe('grid');
    expect(declared(rules, row, 'grid-template-columns')).toBe(
      'repeat(var(--bulma-time-grid-columns-in-view), minmax(var(--bulma-time-grid-slot-min-width), 1fr))'
    );
    expect(declared(rules, row, 'gap')).toBe('var(--bulma-time-grid-gap)');
    expect(declared(rules, row, 'align-items')).toBe('stretch');
  });

  it('fits as many slots as there is room for by default', () => {
    expect(declared(rules, grid, '--bulma-time-grid-columns')).toBe(
      'auto-fill'
    );
    expect(declared(rules, grid, '--bulma-time-grid-slot-min-width')).toBe(
      '6.5em'
    );
    expect(declared(rules, grid, '--bulma-time-grid-gap')).toBe('0.5rem');
  });

  it('falls each viewport’s count back to the next narrower one', () => {
    const fallback = (viewport: string) =>
      declared(rules, grid, `--bulma-time-grid-columns-${viewport}`);
    expect(fallback('mobile')).toBe('var(--bulma-time-grid-columns)');
    expect(fallback('tablet')).toBe('var(--bulma-time-grid-columns)');
    expect(fallback('desktop')).toBe('var(--bulma-time-grid-columns-tablet)');
    expect(fallback('widescreen')).toBe(
      'var(--bulma-time-grid-columns-desktop)'
    );
    expect(fallback('fullhd')).toBe(
      'var(--bulma-time-grid-columns-widescreen)'
    );
  });

  it('reads the count of the viewport the page is in', () => {
    const inView = (media: string) =>
      declared(rules, grid, '--bulma-time-grid-columns-in-view', media);
    expect(inView('')).toBe('var(--bulma-time-grid-columns-mobile)');
    const byViewport = rules
      .filter(rule => rule.selector === grid && rule.media !== '')
      .map(rule => [
        rule.media,
        rule.style.getPropertyValue('--bulma-time-grid-columns-in-view'),
      ]);
    expect(byViewport).toEqual([
      [
        'screen and (min-width: 769px), print',
        'var(--bulma-time-grid-columns-tablet)',
      ],
      [
        'screen and (min-width: 1024px)',
        'var(--bulma-time-grid-columns-desktop)',
      ],
      [
        'screen and (min-width: 1216px)',
        'var(--bulma-time-grid-columns-widescreen)',
      ],
      [
        'screen and (min-width: 1408px)',
        'var(--bulma-time-grid-columns-fullhd)',
      ],
    ]);
  });

  it('names only classes the component renders', () => {
    render(
      <ConfigProvider classPrefix={prefix || undefined}>
        <TimeGrid data={['09:00']} />
      </ConfigProvider>
    );
    const node = screen.getByRole('radiogroup');
    const own = rules.filter(
      each => each.selector !== body && !each.selector.includes('are-')
    );
    for (const rule of own) {
      expect(node.matches(rule.selector)).toBe(true);
    }
  });

  it.each(['small', 'medium', 'large'] as const)(
    'grows the slot minimum with the %s size, through the grid’s font size',
    size => {
      // The minimum is in em and the buttons' size is in rem, so without
      // this a large slot's text is wider than the column it gets.
      const sized = `${row}.${prefix}are-${size}`;
      expect(declared(rules, sized, 'font-size')).toBe(
        `var(--bulma-size-${size})`
      );
      render(
        <ConfigProvider classPrefix={prefix || undefined}>
          <TimeGrid data={['09:00']} size={size} />
        </ConfigProvider>
      );
      expect(screen.getByRole('radiogroup').matches(sized)).toBe(true);
    }
  );

  it('gives the grid the width of a horizontal Field’s body', () => {
    // Only a `.field` grows in that flex row, so without this the Control
    // shrinks to its content and `auto-fill` fits one column.
    expect(declared(rules, body, 'flex-grow')).toBe('1');
    render(
      <ConfigProvider classPrefix={prefix || undefined}>
        <TimeGrid label="Pick a time" horizontal data={['09:00']} />
      </ConfigProvider>
    );
    const control = screen.getByRole('radiogroup').parentElement!;
    expect(control.parentElement).toHaveClass(`${prefix}field-body`);
    expect(control.matches(body)).toBe(true);
  });
});

it('takes its Sass variables as the defaults of the CSS ones', () => {
  const rules = rulesOf(
    compile(
      '',
      ' with ($time-grid-gap: 1rem, $time-grid-slot-min-width: 4em, $time-grid-columns: 4)'
    )
  );
  expect(declared(rules, '.time-grid', '--bulma-time-grid-gap')).toBe('1rem');
  expect(
    declared(rules, '.time-grid', '--bulma-time-grid-slot-min-width')
  ).toBe('4em');
  expect(declared(rules, '.time-grid', '--bulma-time-grid-columns')).toBe('4');
});
