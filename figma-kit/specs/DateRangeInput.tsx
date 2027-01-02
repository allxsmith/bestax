import { DateRangeInput } from '@allxsmith/bestax-bulma';
import { kit, pickerCode, val, COLORS } from 'kit';
import { ends } from './_field';
// The page clock is 15 December 2026, so that is today in every calendar here.
const size = (v?: string) =>
  v === 'normal' || v === undefined ? undefined : (v as 'small');
const sizes = ['normal', 'small', 'medium', 'large'];
const STATES = [
  'default',
  'hovered',
  'focused',
  'disabled',
  'loading',
  'filled',
];
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const only = (host: HTMLElement, el: Element | null) => {
  host.style.visibility = 'hidden';
  (el as HTMLElement | null)?.style.setProperty('visibility', 'visible');
};
const d = (day: number, month = 11, year = 2026) => new Date(year, month, day);
const filled = (p: any) =>
  (p.value ?? p.defaultValue ?? p.bind?.value)?.some?.(Boolean);
// Automatic margins share out a row's free space. Without them a day row is seven equal columns.
const even = (h: Element) => {
  h.querySelectorAll<HTMLElement>('.dateinput-cell').forEach(e => {
    e.style.margin = '0';
  });
  h.querySelectorAll<HTMLElement>(
    '.dateinput-month-cell, .dateinput-year-cell'
  ).forEach(e => {
    e.style.width = e.getBoundingClientRect().width + 'px';
  });
};
// The panel sits inside the field's control. Moved beside it, in the same place, both can be instances.
const lift = (h: HTMLElement) => {
  const p = h.querySelector<HTMLElement>('.picker-popover'),
    w = h.querySelector<HTMLElement>('[data-open]');
  if (!p || !w) return;
  const a = p.getBoundingClientRect(),
    b = w.getBoundingClientRect(),
    months = [
      ...p.querySelectorAll<HTMLElement>(
        '.calendar-months, .calendar-months > *'
      ),
    ].map(
      e =>
        [e, getComputedStyle(e).gap, e.getBoundingClientRect().width] as const
    );
  w.style.position = 'relative';
  w.append(p);
  Object.assign(p.style, {
    position: 'absolute',
    left: a.left - b.left + 'px',
    top: a.top - b.top + 'px',
    right: 'auto',
    bottom: 'auto',
    margin: '0',
    width: Math.ceil(a.width) + 'px',
  });
  for (const [e, gap, width] of months)
    Object.assign(e.style, {
      gap,
      width: width + 'px',
      flexWrap: 'nowrap',
      flexShrink: '0',
      boxSizing: 'border-box',
    });
};
const open = async (h: HTMLElement) => {
  (h.querySelector('.dateinput-trigger') as HTMLElement | null)?.click();
  await wait(60);
  (document.activeElement as HTMLElement | null)?.blur();
  even(h);
};
const TRIP: [Date, Date] = [d(21), d(24)];
const PRESETS = [
  { label: 'This week', value: [d(13), d(19)] as [Date, Date] },
  { label: 'Next week', value: [d(20), d(26)] as [Date, Date] },
  { label: 'This month', value: [d(1), d(31)] as [Date, Date] },
];
const same = (p: any) => {
  const v = p.value ?? p.defaultValue;
  return (
    v?.[0]?.getTime?.() === TRIP[0].getTime() &&
    v?.[1]?.getTime?.() === TRIP[1].getTime() &&
    !p.min &&
    !p.weekNumbers &&
    !p.shouldDisableDate &&
    !p.granularity &&
    (!p.presets ||
      p.presets.map((x: any) => x.label).join() ===
        PRESETS.map(x => x.label).join())
  );
};
export default kit({
  name: 'DateRangeInput',
  group: 'Form',
  sets: [
    {
      name: 'Form/DateRangeInput',
      code: (v, p) =>
        pickerCode(
          'calendar',
          ...(v.state === 'filled'
            ? ['startValue', 'endValue']
            : ['start', 'end'])
        )(v, p),
      of: DateRangeInput,
      at: '.control',
      when: p => !p.inline,
      description:
        'The closed field. Its open panel is Form/DateRangeInput/Panel. `clearable` shows its button only while `state` is filled.',
      axes: { color: ['default', ...COLORS], size: sizes, state: STATES },
      width: v => ({ medium: 400, large: 460 })[v.size] ?? 320, // room for both dates
      render: v => (
        <DateRangeInput
          aria-label="Dates"
          placeholder="Pick a date"
          color={val(v.color)}
          size={size(v.size)}
          controlSize={size(v.size)}
          disabled={v.state === 'disabled'}
          isLoading={v.state === 'loading'}
          clearable
          defaultValue={v.state === 'filled' ? TRIP : undefined}
        />
      ),
      root: h => h.querySelector('.control'),
      force: v =>
        v.state === 'hovered'
          ? { '.daterangeinput-field': ['hover'] }
          : v.state === 'focused'
            ? { '.daterangeinput-field': ['focus-within'] }
            : undefined,
      toVariant: p => ({
        state: p.disabled
          ? 'disabled'
          : p.isLoading
            ? 'loading'
            : filled(p)
              ? 'filled'
              : 'default',
      }),
      text: { ...ends('start'), ...ends('end') },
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
      name: 'Form/DateRangeInput/Panel',
      code: v => ({ color: v.color === 'primary' ? undefined : v.color }),
      of: DateRangeInput,
      at: '.picker-popover',
      when: p => same(p) && (p.monthsToShow ?? 1) === 1,
      description:
        'The panel the field opens: one month with the picked days joined, and ready-made ranges beside it when `presets` is on.',
      axes: { presets: [false, true], color: COLORS, size: sizes },
      cols: 'size',
      expose: false,
      solo: true,
      render: v => (
        <DateRangeInput
          aria-label="Dates"
          color={v.color as 'link'}
          size={size(v.size)}
          presets={v.presets === 'true' ? PRESETS : undefined}
          defaultValue={TRIP}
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
    {
      name: 'Form/DateRangeInput/Panel/Two months',
      code: v => ({ color: v.color === 'primary' ? undefined : v.color }),
      of: DateRangeInput,
      at: '.picker-popover',
      when: p => same(p) && p.monthsToShow === 2 && !p.presets,
      description:
        'The same panel with `monthsToShow` at 2, for a range that runs past the end of a month.',
      axes: { color: COLORS, size: sizes },
      cols: 'size',
      expose: false,
      solo: true,
      render: v => (
        <DateRangeInput
          aria-label="Dates"
          color={v.color as 'link'}
          size={size(v.size)}
          monthsToShow={2}
          defaultValue={TRIP}
        />
      ),
      root: h => h.querySelector('.picker-popover'),
      toVariant: p => ({
        color: p.color ?? 'primary',
        size: p.size ?? 'normal',
      }),
      act: async h => {
        await open(h);
        only(h, h.querySelector('.picker-popover'));
      },
    },
  ],
  examples: [
    {
      title: 'Picking a range',
      note: 'The first click sets the start, the second the end. The panel opens 4 px under the field.',
      render: () => (
        <div data-open style={{ height: 400 }}>
          <DateRangeInput label="Time off" defaultValue={TRIP} />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'Ready-made ranges',
      note: 'The ranges people pick most, as buttons beside the month.',
      width: 700,
      render: () => (
        <div data-open style={{ height: 400, width: 420 }}>
          <DateRangeInput
            label="Report for"
            presets={PRESETS}
            defaultValue={TRIP}
          />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'Two months',
      note: 'Set `monthsToShow` to 2 when a range often crosses the end of a month.',
      width: 760,
      render: () => (
        <div data-open style={{ height: 400, width: 420 }}>
          <DateRangeInput
            label="Stay"
            monthsToShow={2}
            defaultValue={[d(29), d(4, 0, 2027)]}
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
        <DateRangeInput
          label="Rental period"
          color="danger"
          messageColor="danger"
          defaultValue={[d(18), d(19)]}
          message="Rent for at least 3 days."
        />
      ),
    },
    {
      title: 'With help',
      render: () => (
        <DateRangeInput
          label="Campaign dates"
          placeholder="YYYY-MM-DD"
          message="Ads run from the morning of the first day to the evening of the last."
          clearable
        />
      ),
    },
  ],
  docs: {
    summary:
      'A form field for a start and an end date. People type both, or pick them in one calendar.',
    anatomy: [
      [
        'field',
        'One box with two inputs, a calendar icon on the left and the button that opens the panel on the right.',
      ],
      ['separator', 'The dash between the two dates.'],
      [
        'clear button',
        'Optional. Turn on `clearable` in the filled state. It empties both dates.',
      ],
      [
        'panel',
        'A box with a shadow that holds one month, or two beside each other.',
      ],
      ['ready-made ranges', 'Optional. A list of buttons beside the month.'],
    ],
    usage: [
      'Use Form/DateRangeInput for the closed field and put Form/DateRangeInput/Panel 4 px under it for the open one.',
      'In the filled state the two dates are `startValue` and `endValue`. In every other state the texts are `start` and `end`.',
      '`clearable` adds a button that empties the field. It shows only with `state` at filled, since an empty field has nothing to clear.',
      'To show other days as picked, detach the month in the panel and change the `state` of each day.',
      'Put a label above and help text below, as in the examples. In code the `label` and `message` props draw both.',
      'While people have picked only the start, the days up to the one under the pointer are tinted. Form/Calendar/Day has that state.',
      "On a phone the field opens the phone's own date picker twice, once for each date, unless `mobileNative` is off.",
    ],
    dos: [
      'Name the whole range in the label, such as Time off or Stay.',
      'Use ready-made ranges for reports, where most people pick the same few.',
      'Show two months when ranges are often longer than two weeks.',
    ],
    donts: [
      "Don't add a second label for the end date. The box already holds both.",
      "Don't use this for separate days. Use MultiDateInput.",
    ],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own. The whole box shows the focus ring when either input has focus.",
      'While `isLoading`, a spinner takes the place of the button that opens the panel.',
    ],
    a11y: [
      'The label names both inputs as one group, and each input is called Start date or End date.',
      'Opening the panel moves focus to the calendar. Closing it moves focus back to the input people were last in.',
      "The range is read out in words after each pick, so it doesn't depend on color.",
      'With a message, the danger color also marks both inputs as invalid for screen readers.',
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
      'monthsToShow',
      'position',
      'color',
      'size',
      'isRounded',
      'unselectableDates',
      'allowDisabledInRange',
      'firstDayOfWeek',
      'clearable',
    ],
  },
});
