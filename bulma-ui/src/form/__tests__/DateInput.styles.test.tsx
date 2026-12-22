// The calendar put `is-<colour>` on its root for as long as DateInput and
// DateTimeInput passed `color` in, and no rule read it. A class reaching the
// DOM proves nothing about the stylesheet, so these compile the real SCSS and
// check what it does, the way TimeInput.styles.test.tsx does for the wheels.
import type { ReactElement } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { compileScss, compileSheet } from '../../__tests__/compile-scss';
import { DateInput } from '../DateInput';
import { DateTimeInput } from '../DateTimeInput';
import { MultiDateInput } from '../MultiDateInput';
import { DateRangeInput } from '../DateRangeInput';
import { ConfigProvider } from '../../helpers/Config';
import { cascade, compilePartial } from '../../__tests__/css-cascade';

const colors = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;
type Color = (typeof colors)[number];

/**
 * The variables a colour re-points, and what each should read for it. Today's
 * tint and the ring sit on the calendar's surface, so they take the
 * `-on-scheme` variant, which Bulma adjusts until it contrasts with
 * `scheme-main`: plain `warning` or `info` is too faint there on a light
 * surface.
 */
const accents = (color: string) => ({
  '--bulma-dateinput-cell-selected-bg': `var(--bulma-${color})`,
  '--bulma-dateinput-cell-selected-color': `var(--bulma-${color}-invert)`,
  '--bulma-dateinput-cell-today-color': `var(--bulma-${color}-on-scheme)`,
  '--bulma-dateinput-focus-ring-color': `var(--bulma-${color}-on-scheme)`,
});

/**
 * What an uncoloured calendar reads: what `primary` gives it. Plain `primary`
 * for today and the ring read about 3:1 on a dark panel (#983).
 */
const defaults = accents('primary');

/** The accent variables as the calendar root computes them. */
function computedAccents(root: HTMLElement) {
  const style = getComputedStyle(root);
  return Object.fromEntries(
    Object.keys(accents('primary')).map(name => [
      name,
      style.getPropertyValue(name).trim(),
    ])
  );
}

/** The calendar root, which is where `is-<colour>` lands. */
function calendarRoot(container: HTMLElement, prefix = '') {
  const root = container.querySelector<HTMLElement>(`.${prefix}dateinput`);
  if (!root) throw new Error(`no .${prefix}dateinput rendered`);
  return root;
}

const sheets: HTMLStyleElement[] = [];
const inject = (css: string) => {
  const el = document.createElement('style');
  el.textContent = css;
  document.head.appendChild(el);
  sheets.push(el);
  return el;
};

let sheet: CSSStyleSheet;
let dateinputCss = '';

// A hook keeps Vitest's 10s default rather than `testTimeout`, and
// sass-embedded's start can take longer than that on a loaded machine.
beforeAll(() => {
  dateinputCss = compileSheet('form/_dateinput.scss');
  sheet = inject(dateinputCss).sheet as CSSStyleSheet;
}, 30_000);

afterAll(() => {
  for (const el of sheets) el.remove();
});

const pickers: [string, (color?: Color) => ReactElement][] = [
  ['DateInput', color => <DateInput inline color={color} />],
  [
    'DateInput month picker',
    color => <DateInput inline granularity="month" color={color} />,
  ],
  [
    'DateInput year picker',
    color => <DateInput inline granularity="year" color={color} />,
  ],
  ['DateTimeInput', color => <DateTimeInput inline color={color} />],
  ['DateRangeInput', color => <DateRangeInput inline color={color} />],
  ['MultiDateInput', color => <MultiDateInput inline color={color} />],
];

describe.each(pickers)('%s calendar colour styles', (_name, picker) => {
  it.each(colors)(
    'points the selection, today and the focus ring at %s',
    color => {
      const { container } = render(picker(color));
      expect(computedAccents(calendarRoot(container))).toEqual(accents(color));
    }
  );

  it('leaves an uncoloured calendar on the primary defaults', () => {
    const { container } = render(picker());
    expect(computedAccents(calendarRoot(container))).toEqual(defaults);
  });
});

describe('calendar month chevrons', () => {
  const flipped = (el: Element) =>
    getComputedStyle(el).transform === 'scaleX(-1)';

  it('mirrors the glyphs right to left and leaves them alone left to right', () => {
    const { container } = render(
      <>
        <div dir="rtl">
          <DateInput inline />
        </div>
        <div dir="ltr">
          <DateInput inline />
        </div>
      </>
    );
    const [rtl, ltr] = Array.from(container.children);
    for (const nav of ['.dateinput-nav-prev', '.dateinput-nav-next']) {
      const button = rtl.querySelector(nav)!;
      // Once: the glyph turns, and the button around it doesn't.
      expect(flipped(button.querySelector('svg')!)).toBe(true);
      expect(flipped(button)).toBe(false);
      expect(flipped(ltr.querySelector(`${nav} svg`)!)).toBe(false);
    }
    // The month label's caret points down. It is not one of these.
    expect(dateinputCss).not.toContain('.dateinput-month-caret:dir(rtl)');
  });
});

describe('calendar colour styles under a class prefix', () => {
  it('matches the prefixed modifier the calendar emits', () => {
    inject(
      compileScss(
        `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: 'bestax-');
         @use 'form/dateinput';`
      )
    );
    const { container } = render(
      <ConfigProvider classPrefix="bestax-">
        <DateInput inline color="danger" />
      </ConfigProvider>
    );
    const root = calendarRoot(container, 'bestax-');
    expect(root).toHaveClass('bestax-is-danger');
    expect(computedAccents(root)).toEqual(accents('danger'));
  });
});

// A disabled calendar turns off the month button with the arrows beside it,
// and it reads as off only if the stylesheet dims it as it dims them.
describe('calendar header while disabled', () => {
  const look = (el: Element) => {
    const style = getComputedStyle(el);
    return `${style.opacity}/${style.cursor}`;
  };
  const header = (container: Element, prefix = '') =>
    ['month-trigger', 'nav-prev', 'nav-next'].map(part =>
      container.querySelector(`.${prefix}dateinput-${part}`)!
    );

  it('dims the month button as it dims the arrows', () => {
    const { container } = render(
      <>
        <div>
          <DateInput inline disabled />
        </div>
        <div>
          <DateInput inline />
        </div>
      </>
    );
    const [off, on] = Array.from(container.children);
    for (const button of header(off)) {
      expect(button).toBeDisabled();
      expect(look(button)).toBe('0.4/not-allowed');
    }
    expect(look(header(on)[0])).toBe('1/pointer');
  });

  it('dims it under a class prefix too', () => {
    inject(
      compileScss(
        `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: 'bestax-');
         @use 'form/dateinput';`
      )
    );
    const { container } = render(
      <ConfigProvider classPrefix="bestax-">
        <DateInput inline disabled />
      </ConfigProvider>
    );
    for (const button of header(container, 'bestax-')) {
      expect(look(button)).toBe('0.4/not-allowed');
    }
  });
});

// In forced colors a disabled part is drawn in GrayText, which its disabled
// opacity would only fade, so there it draws at full strength in GrayText
// (#2049). jsdom evaluates no media query, so these resolve the partial's
// rules with the shared cascade, on a forced-colors page and on any other.
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('a disabled calendar in forced colors, with %s', (_name, prefix) => {
  const css = compilePartial('form/dateinput', prefix);
  const resolve = (el: Element, property: string, forcedColors: boolean) =>
    cascade(
      el,
      css,
      [property],
      (style, p) => style.getPropertyValue(p) || undefined,
      { forcedColors }
    );

  /** A disabled month or year cell, which the calendar shows in its other views. */
  const cell = (part: string) => {
    const el = document.createElement('button');
    el.className = `${prefix}${part}`;
    el.disabled = true;
    return el;
  };

  it('draws the header, the days, the months and the years at full strength in GrayText', () => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>
        <DateInput inline disabled />
      </ConfigProvider>
    );
    const header = ['month-trigger', 'nav-prev', 'nav-next'].map(part =>
      container.querySelector(`.${prefix}dateinput-${part}`)!
    );
    const day = container.querySelector(`.${prefix}dateinput-cell`)!;
    expect(day).toBeDisabled();
    expect(day).toHaveClass(`${prefix}is-disabled`);
    const parts = [
      ...header,
      day,
      cell('dateinput-month-cell'),
      cell('dateinput-year-cell'),
    ];
    for (const part of parts) {
      expect(part).toBeDisabled();
      expect(resolve(part, 'opacity', false)).toMatch(/^0\.\d+$/);
      expect(resolve(part, 'opacity', true)).toBe('1');
      expect(resolve(part, 'color', true)).toBe('graytext');
    }
  });

  it('keeps a picked disabled day filled with GrayText and its number in Canvas', () => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>
        <DateInput inline disabled defaultValue={new Date(2026, 10, 12)} />
      </ConfigProvider>
    );
    const picked = container.querySelector(
      `.${prefix}dateinput-cell.${prefix}is-selected`
    )!;
    expect(picked).toBeDisabled();
    expect(resolve(picked, 'opacity', true)).toBe('1');
    expect(resolve(picked, 'background-color', true)).toBe('graytext');
    expect(resolve(picked, 'color', true)).toBe('canvas');
  });
});

/** Every custom property a style rule in the sheet sets. */
function setProperties(rules: CSSRuleList): string[] {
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

/** Every top-level style rule whose selector is a keyboard focus state. */
function focusRules(rules: CSSRuleList): CSSStyleRule[] {
  return Array.from(rules).filter(
    (rule): rule is CSSStyleRule =>
      rule instanceof CSSStyleRule &&
      rule.selectorText.includes(':focus-visible')
  );
}

/** The colour a rule gives its outline, from the longhand or the shorthand. */
const ringOf = (rule: CSSStyleRule) =>
  rule.style.getPropertyValue('outline-color') ||
  rule.style.getPropertyValue('outline');

describe('calendar focus rings', () => {
  it('reads a calendar variable for every ring', () => {
    // A ring that names a colour itself, `scheme-main` included, stays that
    // colour whatever `color` does to the surface or the fill under it.
    // The rule that keeps a dimmed cell's ring at full strength draws none.
    const rules = focusRules(sheet.cssRules).filter(
      rule => !rule.selectorText.includes('is-disabled')
    );
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) {
      expect([rule.selectorText, ringOf(rule)]).toEqual([
        rule.selectorText,
        expect.stringMatching(/var\(--bulma-dateinput-/),
      ]);
    }
  });

  it.each(['dateinput-cell', 'dateinput-year-cell', 'dateinput-month-cell'])(
    'gives a selected %s the selected value colour for its ring',
    cls => {
      // That ring is inset into the selection fill, which follows `color`,
      // and the selected value's colour is the one chosen to contrast with
      // it. Year and month cells share one rule, so match within its list.
      const rule = focusRules(sheet.cssRules).find(r =>
        r.selectorText
          .split(',')
          .map(s => s.trim())
          .includes(`.${cls}.is-selected:focus-visible`)
      );
      expect(rule && ringOf(rule)).toBe(
        'var(--bulma-dateinput-cell-selected-color)'
      );
    }
  );
});

describe('day grid layout', () => {
  it('lays each week out as a row of seven days, the weeks stacked', () => {
    // The day grid is a grid of rows, so the seven columns belong to each
    // row rather than to the grid.
    const { container } = render(<DateInput inline />);
    const week = getComputedStyle(container.querySelector('.dateinput-week')!);
    expect(week.display).toBe('grid');
    expect(week.gridTemplateColumns).toBe('repeat(7, 1fr)');
    const grid = getComputedStyle(container.querySelector('.dateinput-grid')!);
    expect(grid.display).toBe('grid');
    // `none`, the initial value: the grid sets no columns of its own.
    expect(grid.gridTemplateColumns).toBe('none');
    expect(week.gap).toBe(grid.gap);
  });
});

describe('calendar variables', () => {
  it('registers only variables that some rule reads', () => {
    const set = setProperties(sheet.cssRules);
    expect(set).toContain('--bulma-dateinput-focus-ring-color');

    const shipped = compileSheet('bestax.scss');
    const unread = set.filter(
      name => !new RegExp(`var\\(\\s*${name}\\s*[,)]`).test(shipped)
    );
    expect(unread).toEqual([]);
  });

  it('reads no Bulma colour directly outside a variable', () => {
    // A declaration that names a colour itself stays that colour whatever
    // `color` says, which is how the focus rings stayed primary. Custom
    // properties are where the colours are meant to be named.
    const direct = new RegExp(`var\\(--bulma-(?:${colors.join('|')})\\b`);
    const offenders = compileSheet('form/_dateinput.scss')
      .split('\n')
      .map(line => line.trim())
      .filter(line => !line.startsWith('--') && direct.test(line));
    expect(offenders).toEqual([]);
  });
});

/**
 * A day's text over the calendar's backgrounds (#983). axe measured a nearby
 * month's day under 4.5:1 on the hover fill, and the range band, its hover
 * overlay and the selection fill take it lower still, so these pin what each
 * day reads in each place.
 */
describe('day text on the calendar backgrounds', () => {
  // Today is October 17th 2026 throughout, and every render reads it again.
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 9, 17, 12) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  // October on show, with a range from the 12th to November 2nd, whose last
  // days sit at the end of October's grid.
  const range = () =>
    render(
      <DateRangeInput
        inline
        defaultValue={[new Date(2026, 9, 12), new Date(2026, 10, 2)]}
      />
    );
  /** The day on show with this number, from October or from November. */
  const day = (container: HTMLElement, n: number, nearby = false) => {
    const found = Array.from(
      container.querySelectorAll<HTMLElement>('.dateinput-cell')
    ).find(
      cell =>
        cell.textContent === String(n) &&
        cell.classList.contains('is-other-month') === nearby
    );
    if (!found) throw new Error(`no day ${n} on show`);
    return found;
  };
  const color = (cell: HTMLElement) => getComputedStyle(cell).color;

  // The day colours below were measured against these fills: a stronger
  // band or hover can take them back under 4.5:1, so a change here means
  // measuring them again.
  it('keeps the fills the day colours were measured against', () => {
    const { container } = render(<DateInput inline />);
    const vars = getComputedStyle(calendarRoot(container));
    const read = (name: string) => vars.getPropertyValue(name).trim();
    // jsdom drops the optional spaces in a custom property's value, the
    // ones after each comma here.
    expect(read('--bulma-dateinput-cell-hover-bg')).toBe('hsla(0,0%,50%,0.13)');
    expect(read('--bulma-dateinput-cell-range-bg')).toBe(
      'color-mix(in srgb,var(--bulma-dateinput-cell-selected-bg) 18%,transparent)'
    );
    expect(read('--bulma-dateinput-cell-range-preview-bg')).toBe(
      'color-mix(in srgb,var(--bulma-dateinput-cell-selected-bg) 9%,transparent)'
    );
  });

  it('reads a day that is both today and a nearby month as the nearby month, in a band too', () => {
    // November 3rd is today, and October's grid ends on November's first
    // days, inside a range from October 20th to November 10th.
    vi.setSystemTime(new Date(2026, 10, 3, 12));
    const { container } = render(
      <DateRangeInput
        inline
        defaultValue={[new Date(2026, 9, 20), new Date(2026, 10, 10)]}
      />
    );
    const today = day(container, 3, true);
    expect(today).toHaveClass('is-today', 'is-in-range');
    expect(color(today)).toBe('var(--bulma-dateinput-cell-color)');

    // Outside a band, the nearby month's tint wins over today's the same way.
    const { container: single } = render(
      <DateInput inline defaultValue={new Date(2026, 9, 20)} />
    );
    const plain = day(single, 3, true);
    expect(plain).toHaveClass('is-today');
    expect(color(plain)).toBe('var(--bulma-dateinput-cell-other-month-color)');
  });

  it('reads a nearby month halfway between text-weak and text', () => {
    const { container } = render(<DateInput inline />);
    // Without the spaces after the commas, as jsdom writes a custom property.
    expect(
      getComputedStyle(calendarRoot(container))
        .getPropertyValue('--bulma-dateinput-cell-other-month-color')
        .trim()
    ).toBe('color-mix(in srgb,var(--bulma-text-weak),var(--bulma-text))');
  });

  it("gives a selected day from a nearby month the selected value's colour", () => {
    const { container } = range();
    const end = day(container, 2, true);
    expect(end).toHaveClass('is-selected');
    expect(color(end)).toBe('var(--bulma-dateinput-cell-selected-color)');
  });

  it("reads a nearby month's day in the band like any day of the range", () => {
    const { container } = range();
    const first = day(container, 1, true);
    expect(first).toHaveClass('is-in-range');
    expect(color(first)).toBe('var(--bulma-dateinput-cell-color)');
    // Outside the band it keeps its own tint.
    expect(color(day(container, 30, true))).toBe(
      'var(--bulma-dateinput-cell-other-month-color)'
    );
  });

  it('leans today in the band toward text-strong, and leaves it alone outside', () => {
    const { container } = range();
    const today = day(container, 17);
    expect(today).toHaveClass('is-today', 'is-in-range');
    expect(color(today)).toBe(
      'color-mix(in srgb, var(--bulma-dateinput-cell-today-color) 80%, var(--bulma-text-strong))'
    );

    const { container: single } = render(<DateInput inline />);
    expect(color(day(single, 17))).toBe(
      'var(--bulma-dateinput-cell-today-color)'
    );
  });

  it("does the same on a preview running to a nearby month's day", () => {
    const { container } = range();
    fireEvent.click(day(container, 5));
    fireEvent.mouseOver(day(container, 2, true));
    const end = day(container, 2, true);
    expect(end).toHaveClass('is-range-end', 'is-preview');
    expect(color(end)).toBe('var(--bulma-dateinput-cell-color)');
    const today = day(container, 17);
    expect(today).toHaveClass('is-in-range', 'is-preview');
    expect(color(today)).toBe(
      'color-mix(in srgb, var(--bulma-dateinput-cell-today-color) 80%, var(--bulma-text-strong))'
    );
  });

  it('keeps a disabled day in the band on the disabled colour', () => {
    const { container } = render(
      <DateRangeInput
        inline
        allowDisabledInRange
        unselectableDates={[new Date(2026, 10, 1)]}
        defaultValue={[new Date(2026, 9, 12), new Date(2026, 10, 2)]}
      />
    );
    const first = day(container, 1, true);
    expect(first).toHaveClass('is-in-range', 'is-disabled');
    expect(color(first)).toBe('var(--bulma-dateinput-cell-disabled-color)');
  });
});

// Week and quarter picking (#2904).
describe('week numbers, week rows and the quarter row', () => {
  const columns = (el: Element | null) =>
    getComputedStyle(el!).gridTemplateColumns;

  it('gives the day names and each week an eighth column for the week numbers', () => {
    const { container } = render(<DateInput inline weekNumbers />);
    expect(columns(container.querySelector('.dateinput-week'))).toBe(
      'repeat(8, 1fr)'
    );
    expect(columns(container.querySelector('.dateinput-day-names'))).toBe(
      'repeat(8, 1fr)'
    );
    // Without the prop the rows keep their seven.
    const plain = render(<DateInput inline />);
    expect(columns(plain.container.querySelector('.dateinput-day-names'))).toBe(
      'repeat(7, 1fr)'
    );
  });

  it('draws a week number as the day names are drawn', () => {
    const { container } = render(<DateInput inline weekNumbers />);
    const number = getComputedStyle(
      container.querySelector('[role="rowheader"]')!
    );
    expect(number.color).toBe('var(--bulma-dateinput-day-name-color)');
    expect(number.fontSize).toBe('var(--bulma-dateinput-day-name-size)');
  });

  it('lays the quarters out four to a row, and the months three', () => {
    const quarters = render(<DateInput inline granularity="quarter" />);
    expect(
      columns(quarters.container.querySelector('.dateinput-months-row'))
    ).toBe('repeat(4, 1fr)');
    const months = render(<DateInput inline granularity="month" />);
    expect(
      columns(months.container.querySelector('.dateinput-months-row'))
    ).toBe('repeat(3, 1fr)');
  });

  describe.each([
    ['no prefix', ''],
    ['a class prefix', 'bestax-'],
  ])('a week picker’s row, with %s', (_name, prefix) => {
    const rules = () => {
      const el = inject(compilePartial('form/dateinput', prefix));
      return Array.from((el.sheet as CSSStyleSheet).cssRules).filter(
        (r): r is CSSStyleRule =>
          'selectorText' in r &&
          (r as CSSStyleRule).selectorText.includes(
            `.${prefix}is-week-granularity`
          )
      );
    };

    it('fills the days of the hovered week that aren’t picked', () => {
      const hover = rules().find(r => r.selectorText.includes(':hover'))!;
      expect(hover.selectorText).toBe(
        `.${prefix}dateinput.${prefix}is-week-granularity .${prefix}dateinput-week:hover ` +
          `.${prefix}dateinput-cell:not(:disabled):not(.${prefix}is-selected):not(.${prefix}is-in-range):not(.${prefix}is-preview):not(.${prefix}is-disabled)`
      );
      expect(hover.style.getPropertyValue('background-color')).toBe(
        'var(--bulma-dateinput-cell-hover-bg)'
      );
    });

    it('rings the week holding keyboard focus', () => {
      const ring = rules().find(r => r.selectorText.includes(':has('))!;
      expect(ring.selectorText).toBe(
        `.${prefix}dateinput.${prefix}is-week-granularity ` +
          `.${prefix}dateinput-week:has(.${prefix}dateinput-cell:focus-visible)`
      );
      expect(ring.style.getPropertyValue('outline')).toBe(
        '2px solid var(--bulma-dateinput-focus-ring-color)'
      );
    });

    it('applies to a week picker only', () => {
      const week = render(
        <ConfigProvider classPrefix={prefix}>
          <DateInput inline granularity="week" />
        </ConfigProvider>
      );
      const day = render(
        <ConfigProvider classPrefix={prefix}>
          <DateInput inline />
        </ConfigProvider>
      );
      const marked = `.${prefix}dateinput.${prefix}is-week-granularity .${prefix}dateinput-week`;
      expect(week.container.querySelector(marked)).not.toBeNull();
      expect(day.container.querySelector(marked)).toBeNull();
    });
  });
});

// Picking several dates (#2905).
describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('what maxSelected rules out, with %s', (_name, prefix) => {
  /** A cell in one state, a pseudo-class standing in as a class. */
  const cellRules = (cls: string, state: string) =>
    Array.from(
      (inject(compilePartial('form/dateinput', prefix)).sheet as CSSStyleSheet)
        .cssRules
    ).filter(
      (r): r is CSSStyleRule =>
        'selectorText' in r &&
        (r as CSSStyleRule).selectorText
          .split(',')
          .some(
            selector =>
              selector.includes(`.${prefix}${cls}.${prefix}is-disabled`) &&
              selector.includes(state)
          )
    );

  it.each(['dateinput-cell', 'dateinput-month-cell', 'dateinput-year-cell'])(
    'gives a %s no hover fill, and its focus ring in full',
    cls => {
      const hover = cellRules(cls, ':hover');
      expect(hover).toHaveLength(1);
      // A picked cell keeps its fill, and a `:disabled` one never had a hover.
      expect(hover[0].selectorText).toContain(
        `:hover:not(:disabled):not(.${prefix}is-selected)`
      );
      expect(hover[0].style.getPropertyValue('background-color')).toBe(
        'transparent'
      );
      const focus = cellRules(cls, ':focus-visible');
      expect(focus).toHaveLength(1);
      expect(focus[0].style.getPropertyValue('opacity')).toBe('1');
    }
  );

  it('cuts a long list of dates in the field with an ellipsis', () => {
    inject(compilePartial('form/dateinput', prefix));
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>
        <MultiDateInput />
      </ConfigProvider>
    );
    expect(
      getComputedStyle(container.querySelector('input')!).textOverflow
    ).toBe('ellipsis');
  });
});
