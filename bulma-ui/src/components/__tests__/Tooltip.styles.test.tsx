// Whether the pointer can reach a shown tooltip comes from _tooltip.scss,
// which jsdom never loads on its own, so className assertions cannot see it.
// These compile the real partial under a class prefix and assert computed
// style instead (pattern: HoverCard.styles.test.tsx). jsdom leaves `var()`
// unresolved, so values that read a variable are compared as written, and it
// computes no style for a pseudo-element, so the bridge is read off its rules.
import * as sass from 'sass';
import path from 'path';
import type { ComponentProps } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Tooltip } from '../Tooltip';
import { ConfigProvider } from '../../helpers/Config';
import {
  cascade,
  compilePartial,
  compileSource,
} from '../../__tests__/css-cascade';

const SCSS = path.resolve(__dirname, '../../scss');
const NODE_MODULES = path.resolve(__dirname, '../../../../node_modules');

let styleEl: HTMLStyleElement;

beforeAll(() => {
  styleEl = document.createElement('style');
  styleEl.textContent = sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: 'bestax-');
     @use 'components/tooltip';`,
    {
      loadPaths: [SCSS, NODE_MODULES],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  ).css;
  document.head.appendChild(styleEl);
});

afterAll(() => {
  styleEl.remove();
});

const renderPrefixed = (props: Partial<ComponentProps<typeof Tooltip>> = {}) =>
  render(
    <ConfigProvider classPrefix="bestax-">
      <Tooltip label="Tip" {...props}>
        <button>Trigger</button>
      </Tooltip>
    </ConfigProvider>
  );

const content = () => screen.getByRole('tooltip', { hidden: true });

/** The declarations of every rule whose selector list has `selector`. */
const rulesFor = (selector: string) =>
  Array.from(styleEl.sheet!.cssRules).filter(
    (rule): rule is CSSStyleRule =>
      rule instanceof CSSStyleRule &&
      rule.selectorText.split(',').some(part => part.trim() === selector)
  );

/**
 * Every style rule in the compiled sheet, with the at-rules it sits in
 * (`@media (forced-colors: active)`), outermost first. jsdom evaluates no
 * media query, so a forced-colors rule is read here rather than computed.
 */
const allRules = () => {
  const out: { rule: CSSStyleRule; within: string[] }[] = [];
  const walk = (list: CSSRuleList, within: string[]) => {
    for (const rule of Array.from(list)) {
      if (rule instanceof CSSStyleRule) {
        out.push({ rule, within });
      } else if ('cssRules' in rule) {
        walk((rule as CSSGroupingRule).cssRules, [
          ...within,
          rule.cssText.split('{')[0].trim(),
        ]);
      }
    }
  };
  walk(styleEl.sheet!.cssRules, []);
  return out;
};

/** Shows it the way the pointer does, so it is open rather than only active. */
const hoverOpen = () => {
  fireEvent.pointerOver(screen.getByRole('button', { name: 'Trigger' }), {
    pointerType: 'mouse',
  });
  act(() => {
    vi.runOnlyPendingTimers();
  });
};

/** A registered `--bulma-*` value as the rule for `selector` declares it. */
const registered = (selector: string, name: string) =>
  rulesFor(selector)
    .map(rule => rule.style.getPropertyValue(`--bulma-${name}`))
    .find(Boolean);

/**
 * `value` as a rule declaring it for `property` reads back. jsdom works a
 * calc() of plain lengths out, as browsers do, so `calc(5px + 4px)` is
 * `calc(9px)`.
 */
const declared = (property: string, value: string) => {
  const style = document.createElement('div').style;
  style.setProperty(property, value);
  return style.getPropertyValue(property);
};

const bridge = (selector: string) => {
  const rules = rulesFor(`${selector}::after`);
  expect(rules.length).toBeGreaterThan(0);
  return (property: string) =>
    rules.map(rule => rule.style.getPropertyValue(property)).find(Boolean);
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Tooltip styles under a class prefix', () => {
  it('lets the pointer through a hidden tooltip', () => {
    renderPrefixed();
    expect(getComputedStyle(content()).pointerEvents).toBe('none');
    expect(getComputedStyle(content()).visibility).toBe('hidden');
  });

  // It takes no aria-hidden: `visibility: hidden` keeps it out of the
  // accessibility tree, and a description that points straight at it still
  // reads it (accname step 2A).
  it('keeps a hidden tooltip out of the accessibility tree, still describing its trigger', () => {
    renderPrefixed();
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Trigger' })
    ).toHaveAccessibleDescription('Tip');

    hoverOpen();
    expect(screen.getByRole('tooltip')).toHaveTextContent('Tip');
    expect(
      screen.getByRole('button', { name: 'Trigger' })
    ).toHaveAccessibleDescription('Tip');
  });

  it('lets the pointer through a tooltip only active shows, with no bridge', () => {
    const { container } = renderPrefixed({ active: true });
    expect(getComputedStyle(content()).visibility).toBe('visible');
    expect(getComputedStyle(content()).pointerEvents).toBe('none');
    expect(container.firstChild).not.toHaveClass('bestax-is-open');
  });

  it.each([
    ['', {}],
    [' multiline', { multiline: true }],
  ])('lets the pointer onto a%s tooltip the pointer opened', (_, props) => {
    const { container } = renderPrefixed(props);
    hoverOpen();
    expect(container.firstChild).toHaveClass('bestax-is-open');
    expect(getComputedStyle(content()).pointerEvents).toBe('auto');
  });

  it('keeps the arrow out of hit testing, so it never covers the trigger', () => {
    const [arrow] = rulesFor('.bestax-tooltip-content::before');
    expect(arrow.style.getPropertyValue('pointer-events')).toBe('none');
  });

  it('draws the bridge from the wrapper, and only while open', () => {
    const at = bridge('.bestax-tooltip.bestax-is-open');
    expect(at('content')).toBe('""');
    expect(at('position')).toBe('absolute');
    expect(rulesFor('.bestax-tooltip-content::after')).toHaveLength(0);
  });

  it.each([
    ['top', '.bestax-tooltip.bestax-is-open.bestax-is-top', 'bottom'],
    [
      'top, with no position class',
      '.bestax-tooltip.bestax-is-open:not(.bestax-is-bottom):not(.bestax-is-left):not(.bestax-is-right)',
      'bottom',
    ],
    ['bottom', '.bestax-tooltip.bestax-is-open.bestax-is-bottom', 'top'],
  ])(
    'bridges the gap at %s across the trigger’s width only',
    (_, selector, edge) => {
      const at = bridge(selector);
      expect(at(edge)).toBe('100%');
      expect(at('left')).toBe('0px');
      expect(at('right')).toBe('0px');
      expect(at('width')).toBeUndefined();
    }
  );

  it.each([
    ['left', 'right'],
    ['right', 'left'],
  ])(
    'bridges the gap at %s down the trigger’s height only',
    (position, edge) => {
      const at = bridge(`.bestax-tooltip.bestax-is-open.bestax-is-${position}`);
      expect(at(edge)).toBe('100%');
      expect(at('top')).toBe('0px');
      expect(at('bottom')).toBe('0px');
      expect(at('height')).toBeUndefined();
    }
  );

  it.each([
    ['the default size', '', '.bestax-tooltip-content'],
    [
      'small',
      '.bestax-is-small',
      '.bestax-tooltip.bestax-is-small .bestax-tooltip-content',
    ],
    [
      'medium',
      '.bestax-is-medium',
      '.bestax-tooltip.bestax-is-medium .bestax-tooltip-content',
    ],
    [
      'large',
      '.bestax-is-large',
      '.bestax-tooltip.bestax-is-large .bestax-tooltip-content',
    ],
  ])(
    'spans the gap the tooltip keeps at %s, in every position',
    (_, size, contentSelector) => {
      const arrow = registered(contentSelector, 'tooltip-arrow-size');
      const margin = registered(
        '.bestax-tooltip-content',
        'tooltip-arrow-margin'
      );
      const gap = declared('height', `calc(${arrow} + ${margin})`);
      const open = `.bestax-tooltip.bestax-is-open${size}`;
      expect(bridge(`${open}.bestax-is-top`)('height')).toBe(gap);
      expect(bridge(`${open}.bestax-is-bottom`)('height')).toBe(gap);
      expect(bridge(`${open}.bestax-is-left`)('width')).toBe(gap);
      expect(bridge(`${open}.bestax-is-right`)('width')).toBe(gap);
    }
  );

  it('keeps the tooltip that distance from the trigger', () => {
    renderPrefixed({ position: 'bottom' });
    expect(getComputedStyle(content()).top).toBe(
      'calc(100% + var(--bulma-tooltip-arrow-size) + var(--bulma-tooltip-arrow-margin))'
    );
  });

  // A label wider than the box used to run out of it, light text on the page
  // (#1909). jsdom lays nothing out, so this reads what the box is told to
  // do; a browser sizes `max-content` to the text's one line, which is what
  // an absolutely placed `nowrap` box took, until `max-width` wraps it.
  it('sizes the box to its text, wrapping a label wider than the max width inside it', () => {
    renderPrefixed();
    const style = getComputedStyle(content());
    expect(style.width).toBe('max-content');
    expect(style.whiteSpace).toBe('normal');
    expect(style.overflowWrap).toBe('break-word');
    expect(style.maxWidth).toBe('var(--bulma-tooltip-max-width)');
    // It sets no alignment of its own, as before, so rich content with its
    // own line breaks lines up as it did.
    expect(style.textAlign).toBe('start');
  });

  it('keeps a multiline tooltip at its own width, its text centered', () => {
    renderPrefixed({ multiline: true });
    const style = getComputedStyle(content());
    expect(style.width).toBe('var(--bulma-tooltip-multiline-width)');
    expect(style.textAlign).toBe('center');
  });

  describe('in forced colors', () => {
    /** The declarations of the one forced-colors rule for `selector`. */
    const forcedRule = (selector: string) => {
      const found = allRules().filter(
        ({ rule, within }) =>
          within.length === 1 &&
          within[0] === '@media (forced-colors: active)' &&
          rule.selectorText === selector
      );
      expect(found).toHaveLength(1);
      return found[0].rule.style;
    };

    // A system color is compared without its case.
    it('outlines the box in the system text color', () => {
      const box = forcedRule('.bestax-tooltip-content');
      expect(box.getPropertyValue('outline').toLowerCase()).toBe(
        '1px solid canvastext'
      );
    });

    // Forced colors paints every side of the arrow's border, which makes it a
    // square. Opting out keeps its transparent sides, and the side that points
    // takes the background variable.
    it('opts the arrow out and points it in the system text color', () => {
      const arrow = forcedRule('.bestax-tooltip-content::before');
      expect(arrow.getPropertyValue('forced-color-adjust')).toBe('none');
      expect(
        arrow
          .getPropertyValue('--bulma-tooltip-background')
          .trim()
          .toLowerCase()
      ).toBe('canvastext');
    });
  });
});

// The same rules in the default build, with no class prefix (#1909).
describe('Tooltip box width in the default build', () => {
  let plainSheet: HTMLStyleElement;

  beforeAll(() => {
    plainSheet = document.createElement('style');
    plainSheet.textContent = sass.compileString(
      `@use 'bulma/sass/utilities/initial-variables';
       @use 'components/tooltip';`,
      {
        loadPaths: [SCSS, NODE_MODULES],
        quietDeps: true,
        logger: sass.Logger.silent,
      }
    ).css;
    document.head.appendChild(plainSheet);
  });

  afterAll(() => {
    plainSheet.remove();
  });

  it('sizes the box to its text, wrapping inside the max width', () => {
    render(
      <Tooltip label="Tip">
        <button>Trigger</button>
      </Tooltip>
    );
    const style = getComputedStyle(content());
    expect(style.width).toBe('max-content');
    expect(style.whiteSpace).toBe('normal');
    expect(style.overflowWrap).toBe('break-word');
  });

  it('keeps a multiline tooltip at its own width, its text centered', () => {
    render(
      <Tooltip label="Tip" multiline>
        <button>Trigger</button>
      </Tooltip>
    );
    const style = getComputedStyle(content());
    expect(style.width).toBe('var(--bulma-tooltip-multiline-width)');
    expect(style.textAlign).toBe('center');
  });
});

// Bulma colors bold text and links with the page's colors, which the
// tooltip's box doesn't share, so on the default box bold text was about
// 1.05:1 (#2191). They take the tooltip's own text color, whatever its color,
// and a link keeps an underline. This resolves the cascade across Bulma's
// rules and the partial, in either load order, with and without a prefix.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('rich content in a tooltip, with %s', (_n, prefix) => {
  const bulma = compileSource(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'bulma/sass/base/generic';
     @use 'bulma/sass/elements/button';
     @use 'bulma/sass/elements/tag';
     @use 'bulma/sass/components/dropdown';`
  );
  const tooltip = compilePartial('components/tooltip', prefix);

  /** The tooltip's box, with rich content of every kind in it. */
  const box = () => {
    render(
      <ConfigProvider classPrefix={prefix}>
        <Tooltip
          content={
            <>
              <strong>Bold</strong> <a href="#more">link</a>{' '}
              <a href="#act" className={`${prefix}button`}>
                Button
              </a>{' '}
              <a href="#item" className={`${prefix}dropdown-item`}>
                Item
              </a>{' '}
              <a href="#tag" className={`${prefix}tag`}>
                Tag
              </a>{' '}
              <code>code</code> <em>em</em> <b>b</b> <small>small</small>{' '}
              <h3>Heading</h3>
            </>
          }
        >
          <button>Trigger</button>
        </Tooltip>
      </ConfigProvider>
    );
    const tip = content();
    const one = (selector: string) => tip.querySelector(selector)!;
    return {
      tip,
      strong: one('strong'),
      link: one('a[href="#more"]'),
      styled: ['#act', '#item', '#tag'].map(id => one(`a[href="${id}"]`)),
      code: one('code'),
      others: ['em', 'b', 'small', 'h3'].map(one),
    };
  };

  // jsdom writes `currentColor` in lowercase.
  const valueOf = (el: Element, css: string, property: string) =>
    cascade(
      el,
      css,
      [property],
      (style, p) => style.getPropertyValue(p) || undefined,
      { forcedColors: false }
    );

  describe.each([
    ['Bulma first', () => bulma + tooltip],
    ['the partial first', () => tooltip + bulma],
  ])('with %s', (_order, sheet) => {
    // currentColor is the color the box passes down, its text color, which
    // each color variant registers.
    it("gives bold text and links the tooltip's text color", () => {
      const { tip, strong, link } = box();
      expect(valueOf(tip, sheet(), 'color')).toBe('var(--bulma-tooltip-color)');
      expect(valueOf(strong, sheet(), 'color')).toBe('currentcolor');
      expect(valueOf(link, sheet(), 'color')).toBe('currentcolor');
      expect(valueOf(link, sheet(), 'text-decoration')).toBe('underline');
    });

    it('leaves a link drawn as a button, a dropdown item or a tag as it was', () => {
      for (const el of box().styled) {
        for (const property of ['color', 'text-decoration']) {
          expect(valueOf(el, sheet(), property)).toBe(
            valueOf(el, bulma, property)
          );
        }
        expect(valueOf(el, sheet(), 'color')).not.toBe('currentcolor');
      }
    });

    it('leaves code and the rest as they were', () => {
      const { code, others } = box();
      expect(valueOf(code, sheet(), 'color')).toBe('var(--bulma-code)');
      // Neither sheet colors these, so they take the tooltip's color.
      for (const el of others) {
        expect(valueOf(el, sheet(), 'color')).toBeUndefined();
      }
    });
  });
});
