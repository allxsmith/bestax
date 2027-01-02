import { DateTimeRangeInput } from '@allxsmith/bestax-bulma';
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
// Font Awesome's newer name for calendar-alt, the same drawing. The kit's icons go by the new names.
const named = (h: Element) =>
  h
    .querySelectorAll('.fa-calendar-alt')
    .forEach(i => i.classList.replace('fa-calendar-alt', 'fa-calendar-days'));
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const only = (host: HTMLElement, el: Element | null) => {
  host.style.visibility = 'hidden';
  (el as HTMLElement | null)?.style.setProperty('visibility', 'visible');
};
const d = (day: number, h = 0, m = 0, month = 11, year = 2026) =>
  new Date(year, month, day, h, m);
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
// The page fades a wheel's ends with a mask, which Figma has no live form of. Over a flat background the same fade is a gradient from that background to clear.
const fade = (h: Element) =>
  h.querySelectorAll<HTMLElement>('.timeinput-wheel').forEach(w => {
    const b = w.getBoundingClientRect();
    w.querySelectorAll<HTMLElement>('.timeinput-wheel-item').forEach(i => {
      const q = i.getBoundingClientRect(),
        y = (q.top + q.bottom) / 2;
      if (y < b.top || y > b.bottom) i.style.display = 'none';
    }); // rows scrolled out of sight
    const c = (a: number) =>
      `hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-main-l), ${a})`;
    w.style.setProperty('mask-image', 'none');
    w.style.setProperty('-webkit-mask-image', 'none');
    const f = document.createElement('div');
    f.className = 'timeinput-wheel-fade';
    f.style.cssText = `position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(180deg, ${c(1)} 0%, ${c(0.01)} 18%, ${c(0.01)} 82%, ${c(1)} 100%)`;
    w.append(f);
    // the same shading, with a clear stop that is still black, so it fades the same way in Figma
    if (!w.querySelector('style')) {
      const st = document.createElement('style');
      st.textContent =
        '.timeinput-wheel::after { background: linear-gradient(180deg, hsla(0, 0%, 0%, 0.22) 0%, hsla(0, 0%, 0%, 0.005) 50%, hsla(0, 0%, 0%, 0.22) 100%) !important; }';
      document.head.append(st);
    }
  });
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
// The open time card lies on a scrim that also blurs the calendar. Figma draws the scrim without the blur.
const clear = (h: Element) =>
  h.querySelectorAll<HTMLElement>('.datetimeinput-time-overlay').forEach(o => {
    o.style.setProperty('backdrop-filter', 'none');
    o.style.animation = 'none';
  });
// a long label wraps beside its time
const left = (h: Element) =>
  h
    .querySelectorAll<HTMLElement>('.datetimeinput-footer-time > :first-child')
    .forEach(l => {
      l.style.textAlign = 'start';
    });
const open = async (h: HTMLElement, row?: number) => {
  (h.querySelector('.datetimeinput-trigger') as HTMLElement | null)?.click();
  await wait(60);
  if (row !== undefined) {
    h.querySelectorAll<HTMLElement>('.datetimeinput-footer-time')[row]?.click();
    await wait(60);
  }
  (document.activeElement as HTMLElement | null)?.blur();
  even(h);
  fade(h);
  clear(h);
  named(h);
  left(h);
};
const wheelsOf = (el: Element) =>
  el.querySelectorAll('.timeinput-wheel').length;
const TRIP: [Date, Date] = [d(21, 10, 30), d(24, 10, 30)];
const WHEEL = ['none', 'start', 'end'];
const which = (el: Element) =>
  WHEEL[
    [...el.querySelectorAll('.datetimeinput-footer-time')].findIndex(
      b => b.getAttribute('aria-expanded') === 'true'
    ) + 1
  ];
export default kit({
  name: 'DateTimeRangeInput',
  group: 'Form',
  sets: [
    {
      name: 'Form/DateTimeRangeInput/Footer',
      code: 'DateTimeRangeInput draws it at the end of its panel.',
      of: DateTimeRangeInput,
      at: '.datetimeinput-footer',
      description:
        'A time row for each end, the Reset button and the round button that closes the panel. `timeOpen` says whose wheels are open.',
      axes: { timeOpen: WHEEL, size: sizes },
      cols: 'size',
      width: 300,
      solo: true,
      root: h => h.querySelector('.datetimeinput-footer'),
      render: v => (
        <DateTimeRangeInput
          aria-label="Dates and times"
          size={size(v.size)}
          defaultValue={TRIP}
        />
      ),
      toVariant: (p, el) => ({ size: p.size ?? 'normal', timeOpen: which(el) }),
      act: async (h, v) => {
        await open(
          h,
          v.timeOpen === 'none' ? undefined : WHEEL.indexOf(v.timeOpen) - 1
        );
        only(h, h.querySelector('.datetimeinput-footer'));
      },
      text: {
        startLabel: el =>
          el.querySelectorAll('.datetimeinput-footer-time > :first-child')[0],
        startTime: el =>
          el.querySelectorAll('.datetimeinput-footer-time-pill')[0],
        endLabel: el =>
          el.querySelectorAll('.datetimeinput-footer-time > :first-child')[1],
        endTime: el =>
          el.querySelectorAll('.datetimeinput-footer-time-pill')[1],
        resetLabel: '.datetimeinput-footer-reset',
      },
    },
    {
      name: 'Form/DateTimeRangeInput',
      code: (v, p) =>
        pickerCode(
          'calendar-days',
          ...(v.state === 'filled'
            ? ['startValue', 'endValue']
            : ['start', 'end'])
        )(v, p),
      of: DateTimeRangeInput,
      at: '.control',
      act: named,
      when: p => !p.inline,
      description:
        'The closed field. Its open panel is Form/DateTimeRangeInput/Panel. `clearable` shows its button only while `state` is filled.',
      axes: { color: ['default', ...COLORS], size: sizes, state: STATES },
      width: v => ({ medium: 540, large: 640 })[v.size] ?? 440, // room for both dates
      render: v => (
        <DateTimeRangeInput
          aria-label="Dates and times"
          placeholder="Pick a date and time"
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
        triggerIcon: { sel: '.datetimeinput-trigger', def: true },
      },
      swap: {
        iconLeft: '.icon.is-left',
        triggerIconName: '.datetimeinput-trigger .icon',
      },
    },
    {
      name: 'Form/DateTimeRangeInput/Panel',
      code: v => ({ color: v.color === 'primary' ? undefined : v.color }),
      of: DateTimeRangeInput,
      at: '.picker-popover',
      when: p => {
        const v = p.value ?? p.defaultValue;
        return (
          v?.[0]?.getTime?.() === TRIP[0].getTime() &&
          v?.[1]?.getTime?.() === TRIP[1].getTime() &&
          !p.min &&
          !p.weekNumbers &&
          !p.shouldDisableDate &&
          !p.enableSeconds &&
          p.hourFormat !== '12' &&
          (p.monthsToShow ?? 1) === 1
        );
      },
      description:
        'The panel the field opens: a month with the picked days joined, and the two times under it. `timeOpen` shows the wheels of one end over the calendar.',
      axes: { timeOpen: WHEEL, color: COLORS, size: sizes },
      cols: 'size',
      expose: false,
      solo: true,
      render: v => (
        <DateTimeRangeInput
          aria-label="Dates and times"
          color={v.color as 'link'}
          size={size(v.size)}
          defaultValue={TRIP}
        />
      ),
      root: h => h.querySelector('.picker-popover'),
      toVariant: (p, el) => ({
        color: p.color ?? 'primary',
        size: p.size ?? 'normal',
        timeOpen: which(el),
      }),
      act: async (h, v) => {
        await open(
          h,
          v.timeOpen === 'none' ? undefined : WHEEL.indexOf(v.timeOpen) - 1
        );
        only(h, h.querySelector('.picker-popover'));
      },
    },
  ],
  examples: [
    {
      title: 'Picking the days',
      note: 'The first click sets the start, the second the end. The panel stays open, so people can set the times too.',
      width: 700,
      render: () => (
        <div data-open style={{ height: 560, width: 460 }}>
          <DateTimeRangeInput label="Room booking" defaultValue={TRIP} />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'Setting the end time',
      note: 'A click on a time opens its wheels over the calendar.',
      width: 700,
      render: () => (
        <div data-open style={{ height: 560, width: 460 }}>
          <DateTimeRangeInput label="Room booking" defaultValue={TRIP} />
        </div>
      ),
      act: async h => {
        await open(h, 1);
        lift(h);
      },
    },
    {
      title: 'With an error',
      width: 560,
      render: () => (
        <DateTimeRangeInput
          label="Car rental"
          color="danger"
          messageColor="danger"
          defaultValue={[d(18, 9), d(18, 10)]}
          message="Rent for at least 4 hours."
        />
      ),
      act: named,
    },
    {
      title: 'With help',
      width: 560,
      render: () => (
        <DateTimeRangeInput
          label="Planned outage"
          placeholder="YYYY-MM-DD HH:mm"
          message="We tell customers about it a day ahead."
          clearable
        />
      ),
      act: named,
    },
  ],
  docs: {
    summary:
      'A form field for a range from one date and time to another. People type both ends, or pick them in one panel.',
    anatomy: [
      [
        'field',
        'One box with two inputs, a calendar icon on the left and the button that opens the panel on the right.',
      ],
      ['separator', 'The dash between the two ends.'],
      [
        'clear button',
        'Optional. Turn on `clearable` in the filled state. It empties both ends.',
      ],
      [
        'panel',
        'A box with a shadow that holds one month and Form/DateTimeRangeInput/Footer.',
      ],
      [
        'footer',
        'A time for each end, a button that puts the first value back and a round button that closes the panel.',
      ],
      [
        'time card',
        'The wheels of one end, over the calendar. It is Form/DateTimeInput/Time card.',
      ],
    ],
    usage: [
      'Use Form/DateTimeRangeInput for the closed field and put Form/DateTimeRangeInput/Panel 4 px under it for the open one.',
      'In the filled state the two ends are `startValue` and `endValue`. In every other state the texts are `start` and `end`.',
      '`clearable` adds a button that empties the field. It shows only with `state` at filled, since an empty field has nothing to clear.',
      'Give the field about 440 px, so neither end is cut off. On a phone the two inputs stack, without the dash.',
      'For a 12-hour clock or seconds, swap the time card in the panel for the variant with `hourFormat` at 12 or `enableSeconds` on, and change the times in the footer.',
      'The times and the round button in the footer are always in the primary color, whatever the `color`.',
      'In the browser the calendar behind the open time card is also blurred. Here it is only dimmed.',
    ],
    dos: [
      'Name the whole range in the label, such as Room booking.',
      'Say which time zone counts when people are in different ones.',
    ],
    donts: [
      "Don't use this when the times don't matter. Use DateRangeInput.",
      "Don't use this for two times on one day. Use TimeRangeInput.",
    ],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own. The whole box shows the focus ring when either input has focus.",
      'While `isLoading`, a spinner takes the place of the button that opens the panel.',
    ],
    a11y: [
      'The label names both inputs as one group, and each input is called Start date or End date.',
      'Opening the panel moves focus to the calendar. Closing it moves focus back to the input people were last in.',
      'Each time button says its time and whether its wheels are open. Escape closes the wheels first, then the panel.',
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
      'format',
      'hourFormat',
      'enableSeconds',
      'incrementMinutes',
      'monthsToShow',
      'color',
      'size',
      'isRounded',
      'unselectableDates',
      'firstDayOfWeek',
      'clearable',
    ],
  },
});
