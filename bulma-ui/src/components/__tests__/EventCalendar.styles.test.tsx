// Bulma v1 has no calendar, so `_eventcalendar.scss` is all that draws an
// EventCalendar. jsdom never loads the partial on its own, so these compile
// it, with no prefix and under one, and read its rules off the sheet: jsdom
// leaves `var()` unresolved and evaluates no media query. The layouts
// themselves, in a real browser, are checked by hand in Storybook.
import * as sass from 'sass';
import path from 'path';
import { render } from '@testing-library/react';
import { EventCalendar, type EventCalendarEvent } from '../EventCalendar';
import { ConfigProvider } from '../../helpers/Config';

const SCSS = path.resolve(__dirname, '../../scss');
const BULMA = path.dirname(require.resolve('bulma/package.json'));

const compiled = new Map<string, string>();
const compile = (prefix: string) => {
  let css = compiled.get(prefix);
  if (css === undefined) {
    css = sass.compileString(
      `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
       @use 'components/eventcalendar';`,
      {
        loadPaths: [SCSS, path.dirname(BULMA)],
        quietDeps: true,
        logger: sass.Logger.silent,
      }
    ).css;
    compiled.set(prefix, css);
  }
  return css;
};

/** Every style rule in `css`, at any depth, with the at-rules it sits in. */
function allRulesOf(css: string) {
  const sheet = document.createElement('style');
  sheet.textContent = css.replace(/@charset "UTF-8";/g, '');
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
}

/** The declarations of the top-level rules whose selector list holds `selector`. */
function declarations(css: string, selector: string) {
  const found: Record<string, string> = {};
  for (const { rule, within } of allRulesOf(css)) {
    if (within.length) continue;
    // A selector list, or one selector with a list of its own in `:is()`.
    const selectors = rule.selectorText.split(',').map(part => part.trim());
    if (rule.selectorText !== selector && !selectors.includes(selector)) {
      continue;
    }
    for (const name of Array.from(rule.style)) {
      found[name] = rule.style.getPropertyValue(name);
    }
  }
  return found;
}

const at = (day: number, hours = 0) => new Date(2026, 9, day, hours);
const events: EventCalendarEvent[] = [
  { id: 1, title: 'Standup', start: at(20, 9), end: at(20, 10) },
  { id: 2, title: 'Offsite', start: at(21), end: at(23), allDay: true },
  {
    id: 3,
    title: 'Call',
    start: at(20, 9),
    end: at(20, 10),
    color: 'danger',
  },
  { id: 4, title: 'Sync', start: at(20, 11), end: at(20, 12) },
];

describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('the EventCalendar partial with %s', (_label, prefix) => {
  const p = (name: string) => `.${prefix}${name}`;

  it('writes its rules for the classes EventCalendar renders, and no others', () => {
    const rendered = new Set<string>();
    for (const view of ['month', 'week', 'day'] as const) {
      const { container, unmount } = render(
        <ConfigProvider classPrefix={prefix}>
          <EventCalendar
            defaultDate={at(20)}
            defaultView={view}
            events={events}
            maxEventsPerDay={1}
            color="link"
            loading
            onEventClick={() => {}}
            onSlotClick={() => {}}
            maxHeight={300}
          />
        </ConfigProvider>
      );
      for (const element of Array.from(container.querySelectorAll('*'))) {
        for (const name of Array.from(element.classList)) rendered.add(name);
      }
      unmount();
    }
    // What the calendar can also carry: the other colors, a piece of an
    // event that goes on in another week, and today.
    for (const name of [
      'is-primary',
      'is-info',
      'is-success',
      'is-warning',
      'is-continued-before',
      'is-continued-after',
      'is-today',
      'is-hour',
      'event-calendar-now',
    ]) {
      rendered.add(prefix + name);
    }
    const styled = new Set(
      allRulesOf(compile(prefix)).flatMap(({ rule }) =>
        Array.from(rule.selectorText.matchAll(/\.([\w-]+)/g), m => m[1])
      )
    );
    expect([...styled].filter(name => !rendered.has(name))).toEqual([]);
    if (prefix) {
      expect([...styled].filter(name => !name.startsWith(prefix))).toEqual([]);
    }
  });

  it('keeps the rows above the hours in view under a maxHeight', () => {
    const css = compile(prefix);
    const view = `${p('event-calendar-time')}${p('has-max-height')}`;
    expect(declarations(css, view)).toMatchObject({
      isolation: 'isolate',
      overflow: 'hidden auto',
      'overflow-anchor': 'none',
      'scroll-padding-top': 'var(--event-calendar-stuck-size, 0px)',
    });
    expect(
      declarations(css, `${view} > ${p('event-calendar-day-heads')}`)
    ).toMatchObject({ position: 'sticky', top: '0px' });
    // The rows would cover the top of a ring drawn inside the box.
    expect(declarations(css, `${view}:focus-visible`)).toMatchObject({
      'outline-offset': '0px',
    });
    // A too tall all-day row, which the component marks, isn't kept.
    expect(
      declarations(
        css,
        `${view}:not([data-all-day-scrolls]) > ${p('event-calendar-all-day')}`
      )
    ).toMatchObject({ position: 'sticky' });
    expect(
      declarations(css, `${view} > ${p('event-calendar-all-day')}`)
    ).not.toHaveProperty('position');
    // Focus on one of the row's own events scrolls nothing while it's kept.
    expect(
      declarations(
        css,
        `${view}:not([data-all-day-scrolls]):has(> ${p('event-calendar-all-day')} :focus)`
      )
    ).toEqual({
      'scroll-padding-top': 'var(--event-calendar-heads-size, 0px)',
    });
  });

  it('registers its variables on the calendar, from Bulma’s tokens', () => {
    const root = declarations(compile(prefix), p('event-calendar'));
    expect(root['--bulma-event-calendar-border-color']).toBe(
      'var(--bulma-border)'
    );
    expect(root['--bulma-event-calendar-h']).toBe('var(--bulma-primary-h)');
    expect(root['--bulma-event-calendar-slot-height']).toBe('1.5em');
    expect(root['--bulma-event-calendar-day-min-height']).toBe('6.5em');
    // Nothing is a color written out.
    const literals = Object.entries(root).filter(([, value]) =>
      /#[0-9a-f]{3,8}\b|rgb\(/i.test(value)
    );
    expect(literals).toEqual([]);
  });

  it.each(['primary', 'link', 'info', 'success', 'warning', 'danger'])(
    'sets the hue of %s on the calendar and on an event of that color',
    color => {
      const css = compile(prefix);
      for (const selector of [
        `${p('event-calendar')}${p(`is-${color}`)}`,
        `${p('event-calendar-event')}${p(`is-${color}`)}`,
      ]) {
        expect(declarations(css, selector)).toMatchObject({
          '--bulma-event-calendar-h': `var(--bulma-${color}-h)`,
          '--bulma-event-calendar-s': `var(--bulma-${color}-s)`,
          '--bulma-event-calendar-l': `var(--bulma-${color}-l)`,
          '--bulma-event-calendar-invert-l': `var(--bulma-${color}-invert-l)`,
        });
      }
    }
  );

  it('makes an event that covers several days that many days wide, plus the borders it crosses', () => {
    const css = compile(prefix);
    const bar = `${p('event-calendar-event')}:is(${p('is-event-bar')}, ${p('is-event-chip')})`;
    expect(declarations(css, bar).width).toBe(
      'calc(100% - 2 * var(--bulma-event-calendar-event-inset))'
    );
    for (const days of [2, 3, 4, 5, 6, 7]) {
      expect(declarations(css, `${bar}[data-span="${days}"]`).width).toBe(
        `calc(${days * 100}% + ${days - 1} * var(--bulma-event-calendar-border-width) - 2 * var(--bulma-event-calendar-event-inset))`
      );
    }
  });

  it('keeps a border on every day, so each is as wide inside as the next', () => {
    const css = compile(prefix);
    expect(
      declarations(css, p('event-calendar-day'))['border-inline-start']
    ).toBe(
      'var(--bulma-event-calendar-border-width) solid var(--bulma-event-calendar-border-color)'
    );
    expect(declarations(css, `${p('event-calendar-day')}:first-child`)).toEqual(
      { 'border-inline-start-color': 'transparent' }
    );
  });

  it('draws an event’s colors from the calendar’s hue and Bulma’s scheme lightnesses', () => {
    const event = declarations(compile(prefix), p('event-calendar-event'));
    expect(event['background-color']).toBe(
      'hsl(var(--bulma-event-calendar-h), var(--bulma-event-calendar-s), var(--bulma-soft-l))'
    );
    expect(event.color).toBe(
      'hsl(var(--bulma-event-calendar-h), var(--bulma-event-calendar-s), var(--bulma-soft-invert-l))'
    );
  });

  it('names a time grid event’s class apart from Bulma’s is-block display helper', () => {
    const selectors = allRulesOf(compile(prefix)).map(
      ({ rule }) => rule.selectorText
    );
    expect(selectors.some(s => s.includes(p('is-event-block')))).toBe(true);
    expect(selectors.some(s => /\.(bestax-)?is-block\b/.test(s))).toBe(false);
  });

  it('marks today, the dot and the current time with borders, which forced colors keeps', () => {
    const css = compile(prefix);
    expect(
      declarations(css, `${p('event-calendar-day-number')} > span:first-child`)
        .border
    ).toBe('var(--bulma-event-calendar-border-width) solid transparent');
    expect(declarations(css, p('event-calendar-now'))['border-top']).toBe(
      'var(--bulma-event-calendar-now-width) solid var(--bulma-event-calendar-now-color)'
    );
    expect(declarations(css, `${p('event-calendar-now')}::before`).border).toBe(
      '0.3em solid var(--bulma-event-calendar-now-color)'
    );
    expect(declarations(css, p('event-calendar-event')).border).toBe(
      'var(--bulma-event-calendar-border-width) solid transparent'
    );
    const forced = allRulesOf(css).filter(({ within }) =>
      within.some(rule => rule.includes('forced-colors: active'))
    );
    expect(forced).toHaveLength(1);
    expect(forced[0].rule.selectorText).toBe(
      `${p('is-today')} > ${p('event-calendar-day-number')} > span:first-child`
    );
    expect(
      forced[0].rule.style.getPropertyValue('border-color').toLowerCase()
    ).toBe('canvastext');
  });

  it('keeps a slot and a "more" button tall enough to press', () => {
    const css = compile(prefix);
    // A slot is its height under its line, 24px at the default size.
    expect(declarations(css, p('event-calendar-slot-row')).height).toBe(
      'calc(var(--bulma-event-calendar-slot-height) + var(--bulma-event-calendar-border-width))'
    );
    // Two of the button's own ems, which are three quarters of the text's.
    expect(declarations(css, p('event-calendar-more'))).toMatchObject({
      'font-size': 'var(--bulma-event-calendar-event-size)',
      'min-block-size': '2em',
    });
  });

  it('draws the circle on the day\u2019s number alone, not on its hidden name', () => {
    const css = compile(prefix);
    expect(
      declarations(css, `${p('event-calendar-day-number')} > span`)
    ).toEqual({});
    expect(
      declarations(css, `${p('event-calendar-day-number')} > span:first-child`)
        .height
    ).toBe('2em');
  });

  it('shows a block the lines of its text that fit whole, and one line where a length can\u2019t be rounded', () => {
    const selector = `${p('event-calendar-event')}${p('is-event-block')} > ${p('event-calendar-event-content')}`;
    const rules = allRulesOf(compile(prefix)).filter(
      ({ rule }) => rule.selectorText === selector
    );
    const wrapping = rules.filter(
      ({ rule }) => rule.style.getPropertyValue('white-space') === 'normal'
    );
    // It wraps only where its height can be held to whole lines.
    expect(wrapping).toHaveLength(1);
    expect(wrapping[0].within).toEqual([
      '@supports (max-block-size: max(1lh, round(down, 100%, 1lh)))',
    ]);
    expect(compile(prefix)).toContain(
      // Never less than a line, so a block too short for one still shows it.
      'max-block-size: max(1lh, round(down, 100%, 1lh));'
    );
    // Elsewhere it keeps the one line, and the ellipsis, every event has.
    expect(
      declarations(compile(prefix), p('event-calendar-event-content'))
    ).toMatchObject({
      overflow: 'hidden',
      'text-overflow': 'ellipsis',
      'white-space': 'nowrap',
    });
  });

  it('lets only the events take the pointer over the slots', () => {
    const css = compile(prefix);
    expect(
      declarations(css, p('event-calendar-columns'))['pointer-events']
    ).toBe('none');
    expect(
      declarations(css, `${p('event-calendar-event')}${p('is-event-block')}`)[
        'pointer-events'
      ]
    ).toBe('auto');
  });

  it('hides an event’s time on a phone only', () => {
    const hidden = allRulesOf(compile(prefix)).filter(
      ({ rule }) => rule.style.getPropertyValue('display') === 'none'
    );
    expect(hidden).toHaveLength(1);
    expect(hidden[0].within).toEqual(['@media screen and (max-width: 768px)']);
    expect(hidden[0].rule.selectorText).toBe(
      `${p('event-calendar-event')}:is(${p('is-event-chip')}, ${p('is-event-block')}) ${p('event-calendar-event-time')}`
    );
  });

  it('uses logical properties, so a right-to-left page needs no rules', () => {
    const physical = compile(prefix).match(
      /(?:^|[\s;{])(?:(?:margin|padding|border)-(?:left|right)[\w-]*|left|right|text-align:\s*(?:left|right))\s*:?[^;]*;/g
    );
    expect(physical).toBeNull();
  });

  it('dims the events while loading', () => {
    expect(
      declarations(
        compile(prefix),
        `${p('event-calendar')}${p('is-loading')} ${p('event-calendar-event')}`
      )
    ).toEqual({ opacity: 'var(--bulma-event-calendar-loading-opacity)' });
  });
});
