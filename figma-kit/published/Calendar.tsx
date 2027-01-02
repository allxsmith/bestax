import { Calendar } from '@allxsmith/bestax-bulma';
import { Calendar as MonthGrid } from '../../bulma-ui/src/form/_pickerInternals/Calendar';
import { kit, COLORS, type V } from 'kit';
// The page clock is 15 December 2026, so that is today in every calendar here.
const d = (day: number, month = 11, year = 2026) => new Date(year, month, day);
const DEC = d(1);
const size = (v?: string) =>
  v === 'normal' || v === undefined ? undefined : (v as 'small');
const classState = (el: Element) => {
  const c = el.classList;
  const has = (n: string) => c.contains('is-' + n);
  if (el.matches(':disabled') || has('disabled'))
    return has('selected')
      ? 'selected-disabled'
      : has('in-range')
        ? 'in-range-disabled'
        : 'disabled';
  return has('range-end') && has('preview')
    ? 'preview-end'
    : has('selected')
      ? 'selected'
      : has('in-range')
        ? 'in-range'
        : has('today')
          ? 'today'
          : has('other-month')
            ? 'nearby'
            : 'default';
};
const only = (host: HTMLElement, el: Element | null) => {
  host.style.visibility = 'hidden';
  (el as HTMLElement | null)?.style.setProperty('visibility', 'visible');
};
const DAY: Record<string, string> = {
  default: '9',
  hovered: '9',
  focused: '9',
  today: '15',
  selected: '9',
  'in-range': '10',
  'preview-end': '11',
  nearby: '1',
  disabled: '9',
  'selected-disabled': '8',
  'in-range-disabled': '10',
};
const dayCell = (h: Element, s: string) => {
  const all = [...h.querySelectorAll('.dateinput-cell')];
  const t = (e: Element) => (e.firstChild?.textContent ?? '').trim();
  return s === 'nearby'
    ? all.at(-1)!
    : (all.find(
        e => t(e) === DAY[s] && !e.classList.contains('is-other-month')
      ) ?? null);
};
const dayProps = (v: V): any => {
  const p = {
    defaultMonth: DEC,
    color: v.color,
    size: size(v.size),
    dayTemplate: () => '$89',
  };
  return [
    'in-range',
    'preview-end',
    'selected-disabled',
    'in-range-disabled',
  ].includes(v.state)
    ? {
        ...p,
        selectionMode: 'range',
        defaultValue: v.state === 'preview-end' ? [d(8), null] : [d(8), d(12)],
        disabled: /disabled/.test(v.state),
      }
    : {
        ...p,
        defaultValue: v.state === 'selected' ? d(9) : undefined,
        disabled: v.state === 'disabled',
      };
};
const cellOf = (h: Element, s: string) => {
  const all = [...h.querySelectorAll('.dateinput-month-cell')];
  return (
    all.find(e =>
      s === 'today'
        ? e.classList.contains('is-today')
        : /^selected/.test(s)
          ? e.classList.contains('is-selected')
          : /^in-range/.test(s)
            ? e.classList.contains('is-in-range')
            : e.textContent === 'May'
    ) ?? null
  );
};
// cells keep the width the grid gave them, and a year list keeps only the years its scroll shows
const even = (h: Element) =>
  h.querySelectorAll<HTMLElement>('.dateinput-cell').forEach(e => {
    e.style.margin = '0';
  }); // a day fills its column, so the auto margins do nothing but spread a week that starts or ends with blank days
// a small day is narrower than its column. The names and the days keep the same middles at any width when both spread from edge to edge
const spread = (h: Element) => {
  even(h);
  for (const g of h.querySelectorAll<HTMLElement>(
    '.dateinput.is-small .dateinput-grid'
  )) {
    const names = [...g.querySelectorAll<HTMLElement>('.dateinput-day-name')],
      w = names[0].getBoundingClientRect().width,
      day = g
        .querySelector<HTMLElement>('.dateinput-cell')!
        .getBoundingClientRect().width,
      month = g.closest<HTMLElement>('.dateinput')!;
    month.style.width = month.getBoundingClientRect().width + 'px';
    names.forEach(e => {
      e.style.cssText += `;flex:none;width:${w}px`;
    });
    for (const r of g.querySelectorAll<HTMLElement>(
      '.dateinput-day-names, .dateinput-week'
    ))
      r.style.cssText += `;display:flex;justify-content:space-between;gap:0;padding-inline:${r.matches('.dateinput-week') ? (w - day) / 2 : 0}px`;
  }
};
const fix = (h: Element) => {
  even(h);
  h.querySelectorAll<HTMLElement>(
    '.dateinput-month-cell, .dateinput-year-cell'
  ).forEach(e => {
    e.style.width = e.getBoundingClientRect().width + 'px';
  });
  const first = h.querySelector<HTMLElement>('.dateinput-year-cell');
  let box = first?.parentElement ?? null;
  while (box && box !== h && box.scrollHeight <= box.clientHeight + 1)
    box = box.parentElement;
  if (!box || box === h) return;
  const r = box.getBoundingClientRect();
  box.style.height = r.height + 'px';
  const off = [
    ...box.querySelectorAll<HTMLElement>('.dateinput-year-cell'),
  ].filter(e => {
    const q = e.getBoundingClientRect();
    const mid = (q.top + q.bottom) / 2;
    return mid < r.top || mid > r.bottom;
  });
  off.forEach(e => {
    e.style.display = 'none';
  });
  box.scrollTop = 0;
};
const values = (mode: string, g?: string) =>
  mode === 'range'
    ? g === 'year'
      ? [d(1, 0, 2027), d(1, 0, 2029)]
      : g === 'quarter'
        ? [d(1, 0), d(1, 6)]
        : g === 'month'
          ? [d(1, 3), d(1, 7)]
          : g === 'week'
            ? [d(6), d(20)]
            : [d(21), d(24)]
    : mode === 'multiple'
      ? [d(16), d(18), d(22)]
      : g === 'year'
        ? d(1, 0, 2027)
        : g === 'quarter'
          ? d(1, 3)
          : g === 'month'
            ? d(1, 7)
            : d(18);
// a month drawn with the kit's own dates becomes an instance of Form/Calendar/Month; any other dates stay single days. The pickers' months have another header (both arrows in a group), so they don't count
const SHOWN: Record<string, string> = {
  '18': 'single',
  '16,18,22': 'multiple',
  '21,24': 'range',
};
const shown = (el: Element) => {
  const c = [...el.querySelectorAll('button.dateinput-cell')];
  return c.length !== 42 ||
    el.querySelector('.dateinput-nav-group') ||
    (el.closest('.calendar-months')?.querySelectorAll('.dateinput').length ??
      1) > 1 ||
    el.querySelector(
      ':disabled, .is-disabled, .dateinput-cell-content, [role=rowheader]'
    ) ||
    el.querySelector('.dateinput-month-label')?.textContent?.trim() !==
      'December 2026'
    ? undefined
    : SHOWN[
        c
          .filter(e => e.classList.contains('is-selected'))
          .map(e => e.textContent!.trim())
          .join()
      ];
};
// as wide as it is, and its month follows when it gets wider, as with isFullwidth
const wide = (h: Element) => {
  const c = h.querySelector<HTMLElement>('.calendar')!;
  c.style.width = c.offsetWidth + 'px';
  c.classList.add('is-fullwidth');
};
const PRESETS = [
  { label: 'Tomorrow', value: d(16) },
  { label: 'Next Monday', value: d(21) },
  { label: 'End of year', value: d(31) },
];
const sizes = ['normal', 'small', 'medium', 'large'];
export default kit({
  name: 'Calendar',
  group: 'Form',
  sets: [
    {
      name: 'Form/Calendar/Day',
      code: 'Calendar and the date pickers draw their days. `dayTemplate` adds to one.',
      of: MonthGrid,
      at: '.dateinput-cell',
      description:
        'One day of a calendar. Every calendar and date picker in the kit is built from it, so set a day by changing its `state`.',
      axes: {
        color: COLORS,
        size: sizes,
        state: [
          'default',
          'hovered',
          'focused',
          'today',
          'selected',
          'in-range',
          'preview-end',
          'nearby',
          'disabled',
          'selected-disabled',
          'in-range-disabled',
        ],
      },
      cols: 'state',
      render: v => <Calendar {...dayProps(v)} />,
      root: h => h.querySelector('[data-day]') ?? h.firstElementChild,
      act: async (h, v) => {
        if (v.state === 'preview-end')
          dayCell(h, v.state)?.dispatchEvent(
            new MouseEvent('mouseover', { bubbles: true })
          );
        await new Promise(r => setTimeout(r, 20));
        const el = dayCell(h, v.state);
        el?.setAttribute('data-day', '');
        only(h, el);
      },
      force: v =>
        v.state === 'hovered'
          ? { '[data-day]': ['hover'] }
          : v.state === 'focused'
            ? { '[data-day]': ['focus', 'focus-visible'] }
            : undefined,
      toVariant: (p, el) => ({
        color: p.color ?? 'primary',
        size: p.size ?? 'normal',
        state: classState(el),
      }),
      text: { children: ':root', content: '.dateinput-cell-content' },
      show: { hasContent: { sel: '.dateinput-cell-content', def: false } },
      gap: 24,
    },
    {
      name: 'Form/Calendar/Cell',
      code: 'Calendar and the date pickers draw their months, quarters and years.',
      of: MonthGrid,
      at: '.dateinput-month-cell, .dateinput-year-cell',
      description:
        'One month, quarter or year, in a calendar whose `granularity` is month, quarter or year, and in the year list its header opens.',
      axes: {
        color: COLORS,
        state: [
          'default',
          'hovered',
          'focused',
          'today',
          'selected',
          'in-range',
          'disabled',
          'selected-disabled',
          'in-range-disabled',
        ],
      },
      cols: 'state',
      render: v => (
        <Calendar
          granularity="month"
          color={v.color as 'link'}
          defaultMonth={DEC}
          disabled={/disabled/.test(v.state)}
          {...((/^in-range/.test(v.state)
            ? { selectionMode: 'range', defaultValue: [d(1, 3), d(1, 7)] }
            : {
                defaultValue: /^selected/.test(v.state) ? d(1, 4) : undefined,
              }) as any)}
        />
      ),
      root: h => h.querySelector('[data-day]') ?? h.firstElementChild,
      act: (h, v) => {
        const el = cellOf(h, v.state) as HTMLElement | null;
        el?.setAttribute('data-day', '');
        if (el)
          Object.assign(el.style, {
            width: '80px',
            padding: '0',
            display: 'inline-flex',
            justifyContent: 'center',
            alignItems: 'center',
          });
        only(h, el);
      },
      force: v =>
        v.state === 'hovered'
          ? { '[data-day]': ['hover'] }
          : v.state === 'focused'
            ? { '[data-day]': ['focus', 'focus-visible'] }
            : undefined,
      toVariant: (p, el) => ({
        color: p.color ?? 'primary',
        state: classState(el),
      }),
      text: { children: ':root' },
      gap: 24,
    },
    {
      name: 'Form/Calendar/Month',
      code: 'Calendar draws its months. See Form/Calendar.',
      of: MonthGrid,
      at: '.dateinput',
      expose: false,
      when: (_, el) => !!shown(el),
      description:
        'One month: its heading, the weekday names and the days. Form/Calendar holds one. The date pickers have their own, Form/DateInput/Month, with both arrows after the name.',
      axes: {
        color: COLORS,
        selectionMode: ['single', 'multiple', 'range'],
        size: sizes,
      },
      cols: 'size',
      render: v => (
        <Calendar
          defaultMonth={DEC}
          color={v.color as 'link'}
          size={size(v.size)}
          selectionMode={v.selectionMode as any}
          defaultValue={values(v.selectionMode) as any}
        />
      ),
      root: h => h.querySelector('.dateinput'),
      act: h => {
        spread(h);
        only(h, h.querySelector('.dateinput'));
      },
      toVariant: (p, el) => ({
        color: p.color ?? 'primary',
        size: p.size ?? 'normal',
        selectionMode: shown(el) ?? 'single',
      }),
      text: { month: '.dateinput-month-label' },
    },
    {
      name: 'Form/Calendar',
      code: v => ({
        color: v.color === 'primary' ? undefined : v.color,
        defaultMonth: undefined,
      }),
      of: Calendar,
      when: () => false,
      description:
        'A month on the page, not behind an input, where a click picks a day, several days or a range.',
      axes: {
        color: COLORS,
        selectionMode: ['single', 'multiple', 'range'],
        size: sizes,
      },
      cols: 'size',
      render: v => (
        <Calendar
          defaultMonth={DEC}
          color={v.color as 'link'}
          size={size(v.size)}
          selectionMode={v.selectionMode as any}
          defaultValue={values(v.selectionMode) as any}
        />
      ),
      act: wide,
    },
    {
      name: 'Form/Calendar/Granularity',
      code: v => ({
        color: v.color === 'primary' ? undefined : v.color,
        defaultMonth: undefined,
      }),
      of: Calendar,
      expose: false,
      when: () => false,
      description:
        'The calendar that picks a week, a month, a quarter or a year instead of a day.',
      axes: {
        selectionMode: ['single', 'range'],
        color: COLORS,
        granularity: ['week', 'month', 'quarter', 'year'],
      },
      cols: 'granularity',
      render: v => (
        <Calendar
          defaultMonth={DEC}
          color={v.color as 'link'}
          granularity={v.granularity as 'week'}
          selectionMode={v.selectionMode as any}
          defaultValue={values(v.selectionMode, v.granularity) as any}
        />
      ),
      act: fix,
    },
    {
      name: 'Form/Calendar/Options',
      code: () => ({ defaultMonth: undefined }),
      of: Calendar,
      expose: false,
      when: () => false,
      description:
        'Two months side by side, week numbers, ready-made choices, and the disabled calendar.',
      axes: {
        presets: [false, true],
        weekNumbers: [false, true],
        disabled: [false, true],
        monthsToShow: [1, 2],
      },
      cols: 'monthsToShow',
      render: v => (
        <Calendar
          defaultMonth={DEC}
          selectionMode="range"
          defaultValue={[d(21), d(24)]}
          weekNumbers={v.weekNumbers === 'true'}
          disabled={v.disabled === 'true'}
          monthsToShow={+v.monthsToShow}
          presets={
            v.presets === 'true'
              ? [
                  { label: 'This week', value: [d(13), d(19)] },
                  { label: 'Next week', value: [d(20), d(26)] },
                  { label: 'Whole month', value: [d(1), d(31)] },
                ]
              : undefined
          }
        />
      ),
      act: even,
      width: 1400,
    },
  ],
  examples: [
    {
      title: 'Flight prices',
      note: 'The line under a day is its `content`. Turn it on with `hasContent` on the day.',
      render: () => (
        <Calendar
          aria-label="Pick a departure day"
          size="large"
          defaultMonth={DEC}
          defaultValue={d(18)}
          min={d(15)}
          dayTemplate={x =>
            x.getMonth() === 11 && x.getDate() >= 15
              ? `$${[89, 94, 112, 76, 132, 148, 99][x.getDay()]}`
              : null
          }
        />
      ),
      act: even,
    },
    {
      title: 'A stay',
      note: 'Two months side by side for a range that can cross into January.',
      width: 700,
      render: () => (
        <Calendar
          aria-label="Your stay"
          selectionMode="range"
          monthsToShow={2}
          defaultMonth={DEC}
          defaultValue={[d(28), d(3, 0, 2027)]}
          nearbyMonthDays={false}
        />
      ),
      act: even,
    },
    {
      title: 'Ready-made dates',
      note: 'Presets sit beside the grid for the dates people pick most.',
      width: 700,
      render: () => (
        <Calendar
          aria-label="Delivery day"
          defaultMonth={DEC}
          defaultValue={d(21)}
          presets={PRESETS}
          shouldDisableDate={x => x.getDay() === 0}
        />
      ),
      act: even,
    },
    {
      title: 'Choosing a year',
      note: 'The month name opens the list of years.',
      render: () => (
        <Calendar
          aria-label="Pick a day"
          defaultMonth={DEC}
          defaultValue={d(9)}
        />
      ),
      act: async h => {
        (
          h.querySelector('.dateinput-month-trigger') as HTMLElement | null
        )?.click();
        await new Promise(r => setTimeout(r, 50));
        fix(h);
      },
    },
  ],
  docs: {
    summary:
      'Months on the page, not behind an input, where a click picks a day, several days or a range, and each day can show what is on it.',
    anatomy: [
      [
        'month',
        'An instance of Form/Calendar/Month: the heading, the weekday names and the days.',
      ],
      [
        'header',
        'The month and year with an arrow on each side. The name opens a list of years.',
      ],
      ['weekday names', 'Two or three letters over each column.'],
      [
        'day',
        'An instance of Form/Calendar/Day. Its `state` says whether it is today, selected, in a range, nearby or disabled.',
      ],
      [
        'content',
        'Optional. One short line under a day, such as a price or a count.',
      ],
      ['presets', 'Optional. A list of ready-made dates beside the grid.'],
    ],
    usage: [
      'Use Form/Calendar for days, Form/Calendar/Granularity for weeks, months, quarters and years, and Form/Calendar/Options for two months, week numbers and presets.',
      'To show other dates, change the `month` text, then set the number and the `state` of each day. In Form/Calendar/Granularity and Form/Calendar/Options, edit the heading on the canvas.',
      'For `nearbyMonthDays` off, hide the days of the months before and after.',
      'For `isFullwidth`, set the calendar to fill its container.',
      'To put a date in a form field, use DateInput, which opens this calendar.',
    ],
    dos: [
      'Use it when people need to see the whole month, such as prices or free rooms.',
      'Disable the days nobody can pick, so people see why before they click.',
      'Show two months for a range that often crosses from one into the next.',
    ],
    donts: [
      "Don't use a calendar for a birth date. A DateInput people can type in is faster.",
      "Don't put more than a few characters under a day. A longer line is cut short.",
    ],
    states: [
      'today is the current day, in bold and in the accent color.',
      'in-range is a day between the two ends of a range. The ends are selected.',
      'preview-end is the day a range would end on while someone is still picking.',
      'nearby is a day of the month before or after.',
      'While `loading`, the line under each day fades to 40 percent.',
    ],
    a11y: [
      'Each month is a grid named by its month and year, and each day is a button whose name is its full date.',
      'Picked days are announced as selected, and today as the current date.',
      'Give the calendar a name with `aria-label`, or put it in a labeled Field.',
    ],
  },
});
