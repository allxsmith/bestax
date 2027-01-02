import {
  DateInput,
  DateRangeInput,
  MultiDateInput,
} from '@allxsmith/bestax-bulma';
import { Calendar as MonthGrid } from '../../bulma-ui/src/form/_pickerInternals/Calendar';
import { kit, pickerCode, val, COLORS } from 'kit';
import { words } from './_field';
// The page clock is 15 December 2026, so that is today in every calendar here.
const d = (day: number, month = 11, year = 2026) => new Date(year, month, day);
const size = (v?: string) =>
  v === 'normal' || v === undefined ? undefined : (v as 'small');
const sizes = ['normal', 'small', 'medium', 'large'];
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const only = (host: HTMLElement, el: Element | null) => {
  host.style.visibility = 'hidden';
  (el as HTMLElement | null)?.style.setProperty('visibility', 'visible');
};
const pin = (h: Element) =>
  h
    .querySelectorAll<HTMLElement>(
      '.dateinput-month-cell, .dateinput-year-cell'
    )
    .forEach(e => {
      e.style.width = e.getBoundingClientRect().width + 'px';
    });
// Automatic margins share out a row's free space. Without them a day row is seven equal columns.
const even = (h: Element) =>
  h.querySelectorAll<HTMLElement>('.dateinput-cell').forEach(e => {
    e.style.margin = '0';
  });
const open = async (h: HTMLElement) => {
  (h.querySelector('.dateinput-trigger') as HTMLElement | null)?.click();
  await wait(60);
  (document.activeElement as HTMLElement | null)?.blur();
  pin(h);
  even(h);
};
// The panel sits inside the field's control. Moved beside it, in the same place, both can be instances.
const lift = (h: HTMLElement) => {
  const p = h.querySelector<HTMLElement>('.picker-popover'),
    w = h.querySelector<HTMLElement>('[data-open]');
  if (!p || !w) return;
  const a = p.getBoundingClientRect(),
    b = w.getBoundingClientRect();
  w.style.position = 'relative';
  w.append(p);
  Object.assign(p.style, {
    position: 'absolute',
    left: a.left - b.left + 'px',
    top: a.top - b.top + 'px',
    right: 'auto',
    bottom: 'auto',
    margin: '0',
    width: a.width + 'px',
  });
};
const PRESETS = [
  { label: 'Tomorrow', value: d(16) },
  { label: 'Friday', value: d(18) },
  { label: 'Next Monday', value: d(21) },
];
// Every picker's month with the kit's own dates becomes an instance of Form/DateInput/Month. Any other dates stay single days.
const SHOWN: Record<string, string> = {
  '18': 'single',
  '16,18,22': 'multiple',
  '21,24': 'range',
};
const shown = (el: Element) => {
  const c = [...el.querySelectorAll('button.dateinput-cell')];
  return c.length !== 42 ||
    !el.querySelector('.dateinput-nav-group') ||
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
const has = (p: any) => p.value ?? p.defaultValue ?? p.bind?.value;
export default kit({
  name: 'DateInput',
  group: 'Form',
  sets: [
    {
      name: 'Form/DateInput/Month',
      code: 'The date pickers draw their months.',
      of: MonthGrid,
      at: '.dateinput',
      expose: false,
      when: (_, el) => !!shown(el),
      description:
        'One month as every date picker draws it: the name on the left, both arrows on the right, then the weekday names and the days. Form/Calendar has its own, with an arrow on each side of the name.',
      axes: {
        color: COLORS,
        selectionMode: ['single', 'multiple', 'range'],
        size: sizes,
      },
      cols: 'size',
      render: v =>
        v.selectionMode === 'range' ? (
          <DateRangeInput
            color={v.color as 'link'}
            size={size(v.size)}
            defaultValue={[d(21), d(24)]}
          />
        ) : v.selectionMode === 'multiple' ? (
          <MultiDateInput
            color={v.color as 'link'}
            size={size(v.size)}
            defaultValue={[d(16), d(18), d(22)]}
          />
        ) : (
          <DateInput
            color={v.color as 'link'}
            size={size(v.size)}
            defaultValue={d(18)}
          />
        ),
      root: h => h.querySelector('.picker-popover .dateinput'),
      solo: true,
      act: async h => {
        await open(h);
        only(h, h.querySelector('.picker-popover .dateinput'));
      },
      toVariant: (p, el) => ({
        color: p.color ?? 'primary',
        size: p.size ?? 'normal',
        selectionMode: shown(el) ?? 'single',
      }),
      text: { month: '.dateinput-month-label' },
    },
    {
      name: 'Form/DateInput',
      code: (v, p) =>
        pickerCode('calendar', v.state === 'filled' ? 'value' : 'placeholder')(
          v,
          p
        ),
      of: DateInput,
      at: '.control',
      when: p => !p.inline,
      description:
        'The closed field. Its open panel is Form/DateInput/Panel. `clearable` shows its button only while `state` is filled.',
      axes: {
        color: ['default', ...COLORS],
        size: sizes,
        state: [
          'default',
          'hovered',
          'focused',
          'disabled',
          'loading',
          'filled',
        ],
      },
      width: 280,
      render: v => (
        <DateInput
          aria-label="Date"
          placeholder="Pick a date"
          color={val(v.color)}
          size={size(v.size)}
          controlSize={size(v.size)}
          disabled={v.state === 'disabled'}
          isLoading={v.state === 'loading'}
          clearable
          defaultValue={v.state === 'filled' ? d(18) : undefined}
        />
      ),
      root: h => h.querySelector('.control'),
      force: v =>
        v.state === 'hovered'
          ? { 'input.input': ['hover'] }
          : v.state === 'focused'
            ? { 'input.input': ['focus', 'focus-visible'] }
            : undefined,
      toVariant: p => ({
        state: p.disabled
          ? 'disabled'
          : p.isLoading
            ? 'loading'
            : has(p)
              ? 'filled'
              : 'default',
      }),
      text: words(),
      show: {
        hasIconLeft: { sel: '.icon.is-left', def: true },
        clearable: { sel: '.picker-clear', def: false },
        triggerIcon: { sel: '.dateinput-trigger', def: true },
      },
      swap: {
        iconLeft: '.icon.is-left',
        triggerIconName: '.dateinput-trigger .icon',
      },
    },
    {
      name: 'Form/DateInput/Panel',
      code: v => ({ color: v.color === 'primary' ? undefined : v.color }),
      of: DateInput,
      at: '.picker-popover',
      when: p =>
        has(p)?.getTime?.() === d(18).getTime() &&
        !p.min &&
        !p.weekNumbers &&
        !p.shouldDisableDate &&
        !p.granularity &&
        (!p.presets ||
          p.presets.map((x: any) => x.label).join() ===
            PRESETS.map(x => x.label).join()),
      description:
        'The panel the field opens: one month, with ready-made dates beside it when `presets` is on.',
      axes: { presets: [false, true], color: COLORS, size: sizes },
      cols: 'size',
      expose: false,
      solo: true,
      render: v => (
        <DateInput
          aria-label="Date"
          color={v.color as 'link'}
          size={size(v.size)}
          presets={v.presets === 'true' ? PRESETS : undefined}
          defaultValue={d(18)}
        />
      ),
      root: h => h.querySelector('.picker-popover'),
      toVariant: p => ({
        color: p.color ?? 'primary',
        size: p.size ?? 'normal',
        presets: String(!!p.presets),
      }),
      act: async h => {
        await open(h);
        only(h, h.querySelector('.picker-popover'));
      },
    },
  ],
  examples: [
    {
      title: 'Picking a date',
      note: 'The panel opens 4 px under the field and closes when a day is picked.',
      render: () => (
        <div data-open style={{ height: 400 }}>
          <DateInput label="Delivery date" defaultValue={d(18)} />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'Ready-made dates',
      note: 'The dates people pick most, as buttons beside the month.',
      width: 700,
      render: () => (
        <div data-open style={{ height: 400, width: 420 }}>
          <DateInput
            label="Follow up on"
            presets={PRESETS}
            defaultValue={d(18)}
          />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'Dates that are taken',
      note: "Past days and weekends can't be picked.",
      render: () => (
        <div data-open style={{ height: 400 }}>
          <DateInput
            label="Appointment"
            min={d(15)}
            shouldDisableDate={x => x.getDay() === 0 || x.getDay() === 6}
            defaultValue={d(17)}
          />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'A month instead of a day',
      note: "Set `granularity` when the day doesn't matter.",
      render: () => (
        <div data-open style={{ height: 330 }}>
          <DateInput
            label="Card expires"
            granularity="month"
            defaultValue={d(1, 7, 2028)}
          />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'With an error',
      render: () => (
        <DateInput
          label="Passport expires"
          color="danger"
          messageColor="danger"
          defaultValue={d(2, 2, 2027)}
          message="Your passport must be valid for 6 months after the trip."
        />
      ),
    },
    {
      title: 'With help',
      render: () => (
        <DateInput
          label="Start date"
          placeholder="YYYY-MM-DD"
          message="The first day your plan covers."
          clearable
        />
      ),
    },
  ],
  docs: {
    summary:
      'A form field for one date. People type it, or pick a day in the calendar it opens.',
    anatomy: [
      [
        'field',
        'The input with a calendar icon on the left and the button that opens the panel on the right.',
      ],
      ['clear button', 'Optional. Turn on `clearable` in the filled state.'],
      ['panel', 'A box with a shadow that holds one Form/DateInput/Month.'],
      ['ready-made dates', 'Optional. A list of buttons beside the month.'],
    ],
    usage: [
      'Use Form/DateInput for the closed field and put Form/DateInput/Panel 4 px under it for the open one.',
      'In the filled state the date is the `value` property. In every other state the text is `placeholder`.',
      '`clearable` adds a button that empties the field. It shows only with `state` at filled, since an empty field has nothing to clear.',
      'To show other days as picked or off, detach the month in the panel and change the `state` of each day.',
      'Put a label above and help text below, as in the examples. In code the `label` and `message` props draw both.',
      'For a calendar that is always open, use Form/Calendar.',
      "On a phone the field opens the phone's own date picker, unless `mobileNative` is off.",
    ],
    dos: [
      'Show the format in the placeholder when people will type the date.',
      "Turn off days that can't be picked, and say why in the help text.",
      'Use ready-made dates when most people pick one of a few.',
    ],
    donts: [
      "Don't turn typing off for a birth date. Going back 40 years in a calendar is slow.",
      "Don't use two of these for a start and an end. Use DateRangeInput.",
    ],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own.",
      'While `isLoading`, a spinner takes the place of the button that opens the panel.',
    ],
    a11y: [
      'The label names the field, and the field says it opens a dialog.',
      'Opening the panel moves focus to the picked day. Escape or a pick moves it back to the field.',
      'The month is a grid: arrow keys move by day and week, Page Up and Page Down by month.',
      'With a message, the danger color also marks the field as invalid for screen readers.',
    ],
    props: [
      'label',
      'horizontal',
      'iconLeft',
      'isLoading',
      'triggerIcon',
      'message',
      'messageColor',
      'value',
      'placeholder',
      'min',
      'max',
      'disabled',
      'readOnly',
      'granularity',
      'format',
      'inline',
      'position',
      'color',
      'size',
      'isRounded',
      'unselectableDates',
      'firstDayOfWeek',
      'weekNumbers',
      'clearable',
    ],
  },
});
