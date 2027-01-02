import { DateTimeInput } from '@allxsmith/bestax-bulma';
import { PickerPopover } from '../../bulma-ui/src/form/_pickerInternals/PickerPopover';
import { kit, pickerCode, val, COLORS } from 'kit';
import { words } from './_field';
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
const filled = (p: any) => p.value ?? p.defaultValue ?? p.bind?.value;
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
const WHEN = d(18, 10, 30);
const PRESETS = [
  { label: 'Tomorrow at 9', value: d(16, 9) },
  { label: 'Friday at 17', value: d(18, 17) },
  { label: 'Monday at 9', value: d(21, 9) },
];
export default kit({
  name: 'DateTimeInput',
  group: 'Form',
  sets: [
    {
      name: 'Form/DateTimeInput/Time card',
      code: 'DateTimeInput and DateTimeRangeInput draw it over the month while people set the time.',
      of: PickerPopover,
      at: '.datetimeinput-time-card',
      description:
        'The time wheels that open over the calendar. DateTimeRangeInput uses the same card for each end.',
      axes: {
        color: COLORS,
        hourFormat: ['24', '12'],
        enableSeconds: [false, true],
        size: sizes,
      },
      cols: 'size',
      solo: true,
      render: v => (
        <DateTimeInput
          aria-label="Date and time"
          color={v.color as 'link'}
          size={size(v.size)}
          hourFormat={v.hourFormat as '12'}
          enableSeconds={v.enableSeconds === 'true'}
          defaultValue={WHEN}
        />
      ),
      root: h => h.querySelector('.datetimeinput-time-card'),
      // both date and time pickers open this card, so the variant is read from the page
      toVariant: (_, el) => {
        const w = el.querySelector('.timeinput')!,
          is = (c: string) => w.classList.contains('is-' + c),
          ampm = [...el.querySelectorAll('.timeinput-wheel-item')].some(i =>
            /^[AP]M$/.test(i.textContent!.trim())
          );
        return {
          color: COLORS.find(is) ?? 'primary',
          size: sizes.find(is) ?? 'normal',
          hourFormat: ampm ? '12' : '24',
          enableSeconds: String(wheelsOf(el) - (ampm ? 1 : 0) === 3),
        };
      },
      act: async h => {
        await open(h, 0);
        only(h, h.querySelector('.datetimeinput-time-card'));
      },
    },
    {
      name: 'Form/DateTimeInput/Footer',
      code: 'DateTimeInput draws it at the end of its panel.',
      of: DateTimeInput,
      at: '.datetimeinput-footer',
      description:
        'The time row, the Reset button and the round button that closes the panel. `timeOpen` fills the time while the wheels are open.',
      axes: { timeOpen: [false, true], size: sizes },
      cols: 'size',
      width: 300,
      solo: true,
      root: h => h.querySelector('.datetimeinput-footer'),
      render: v => (
        <DateTimeInput
          aria-label="Date and time"
          size={size(v.size)}
          defaultValue={WHEN}
        />
      ),
      toVariant: (p, el) => ({
        size: p.size ?? 'normal',
        timeOpen: String(
          el
            .querySelector('.datetimeinput-footer-time')
            ?.getAttribute('aria-expanded') === 'true'
        ),
      }),
      act: async (h, v) => {
        await open(h, v.timeOpen === 'true' ? 0 : undefined);
        only(h, h.querySelector('.datetimeinput-footer'));
      },
      text: {
        timeLabel: '.datetimeinput-footer-time > :first-child',
        time: '.datetimeinput-footer-time-pill',
        resetLabel: '.datetimeinput-footer-reset',
      },
    },
    {
      name: 'Form/DateTimeInput',
      code: (v, p) =>
        pickerCode(
          'calendar-days',
          v.state === 'filled' ? 'value' : 'placeholder'
        )(v, p),
      of: DateTimeInput,
      at: '.control',
      act: named,
      when: p => !p.inline,
      description:
        'The closed field. Its open panel is Form/DateTimeInput/Panel. `clearable` shows its button only while `state` is filled.',
      axes: { color: ['default', ...COLORS], size: sizes, state: STATES },
      width: v => (v.size === 'large' ? 370 : 300),
      render: v => (
        <DateTimeInput
          aria-label="Date and time"
          placeholder="Pick a date and time"
          color={val(v.color)}
          size={size(v.size)}
          controlSize={size(v.size)}
          disabled={v.state === 'disabled'}
          isLoading={v.state === 'loading'}
          clearable
          defaultValue={v.state === 'filled' ? WHEN : undefined}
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
            : filled(p)
              ? 'filled'
              : 'default',
      }),
      text: words(),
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
      name: 'Form/DateTimeInput/Panel',
      code: v => ({ color: v.color === 'primary' ? undefined : v.color }),
      of: DateTimeInput,
      at: '.picker-popover',
      when: p =>
        filled(p)?.getTime?.() === WHEN.getTime() &&
        !p.min &&
        !p.weekNumbers &&
        !p.shouldDisableDate &&
        !p.enableSeconds &&
        p.hourFormat !== '12' &&
        (!p.presets ||
          p.presets.map((x: any) => x.label).join() ===
            PRESETS.map(x => x.label).join()),
      description:
        'The panel the field opens: a month and the time under it. `timeOpen` shows the wheels over the calendar.',
      axes: {
        timeOpen: [false, true],
        presets: [false, true],
        color: COLORS,
        size: sizes,
      },
      cols: 'size',
      expose: false,
      solo: true,
      render: v => (
        <DateTimeInput
          aria-label="Date and time"
          color={v.color as 'link'}
          size={size(v.size)}
          presets={v.presets === 'true' ? PRESETS : undefined}
          defaultValue={WHEN}
        />
      ),
      root: h => h.querySelector('.picker-popover'),
      toVariant: (p, el) => ({
        color: p.color ?? 'primary',
        size: p.size ?? 'normal',
        presets: String(!!p.presets),
        timeOpen: String(wheelsOf(el) > 0),
      }),
      act: async (h, v) => {
        await open(h, v.timeOpen === 'true' ? 0 : undefined);
        only(h, h.querySelector('.picker-popover'));
      },
    },
  ],
  examples: [
    {
      title: 'Picking a day',
      note: 'The panel opens 4 px under the field and stays open, so people can set the time too.',
      render: () => (
        <div data-open style={{ height: 510 }}>
          <DateTimeInput label="Meeting starts" defaultValue={WHEN} />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'Setting the time',
      note: 'A click on the time opens the wheels over the calendar.',
      render: () => (
        <div data-open style={{ height: 510 }}>
          <DateTimeInput label="Meeting starts" defaultValue={WHEN} />
        </div>
      ),
      act: async h => {
        await open(h, 0);
        lift(h);
      },
    },
    {
      title: 'Ready-made times',
      note: 'The times people pick most, as buttons beside the month.',
      width: 700,
      render: () => (
        <div data-open style={{ height: 510, width: 420 }}>
          <DateTimeInput label="Send" presets={PRESETS} defaultValue={WHEN} />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: '12-hour clock',
      note: 'Set `hourFormat` to 12 and a `format` that shows AM or PM.',
      render: () => (
        <div data-open style={{ height: 510 }}>
          <DateTimeInput
            label="Doors open"
            hourFormat="12"
            format="YYYY-MM-DD hh:mm A"
            defaultValue={d(18, 10, 30)}
          />
        </div>
      ),
      act: async h => {
        await open(h, 0);
        lift(h);
      },
    },
    {
      title: 'With an error',
      render: () => (
        <DateTimeInput
          label="Publish at"
          color="danger"
          messageColor="danger"
          defaultValue={d(14, 9)}
          message="Pick a time that hasn't passed."
        />
      ),
      act: named,
    },
    {
      title: 'With help',
      render: () => (
        <DateTimeInput
          label="Maintenance starts"
          placeholder="YYYY-MM-DD HH:mm"
          message="Times are in your own time zone."
          clearable
        />
      ),
      act: named,
    },
  ],
  docs: {
    summary:
      'A form field for a date and a time together. People type both, or pick them in one panel.',
    anatomy: [
      [
        'field',
        'The input with a calendar icon on the left and the button that opens the panel on the right.',
      ],
      ['clear button', 'Optional. Turn on `clearable` in the filled state.'],
      [
        'panel',
        'A box with a shadow that holds one Form/DateInput/Month and Form/DateTimeInput/Footer.',
      ],
      [
        'footer',
        'The time, a button that puts the first value back and a round button that closes the panel.',
      ],
      [
        'time card',
        'The wheels, over the calendar. They open from the time in the footer.',
      ],
      ['ready-made times', 'Optional. A list of buttons beside the month.'],
    ],
    usage: [
      'Use Form/DateTimeInput for the closed field and put Form/DateTimeInput/Panel 4 px under it for the open one.',
      'In the filled state the date and time are the `value` property. In every other state the text is `placeholder`.',
      '`clearable` adds a button that empties the field. It shows only with `state` at filled, since an empty field has nothing to clear.',
      'For a 12-hour clock or seconds, swap the time card in the panel for the variant with `hourFormat` at 12 or `enableSeconds` on, and change the `time` in the footer.',
      'To show other days as picked or off, detach the month in the panel and change the `state` of each day.',
      'The time and the round button in the footer are always in the primary color, whatever the `color`.',
      'In the browser the calendar behind the open time card is also blurred. Here it is only dimmed.',
      "On a phone the field opens the phone's own picker, unless `mobileNative` is off.",
    ],
    dos: [
      'Show the format in the placeholder when people will type.',
      'Say which time zone counts when people are in different ones.',
      "Make the minute wheel step by 5 or 15 when exact minutes don't matter.",
    ],
    donts: [
      "Don't use this when only the day matters. Use DateInput.",
      "Don't use two of these for a start and an end. Use DateTimeRangeInput.",
    ],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own.",
      'While `isLoading`, a spinner takes the place of the button that opens the panel.',
    ],
    a11y: [
      'The label names the field, and the field says it opens a dialog.',
      'Opening the panel moves focus to the picked day. Escape or the round button moves it back to the field.',
      'Each wheel is a number people can change with the arrow keys, and it says its value.',
      'The round button is called Done.',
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
      'format',
      'hourFormat',
      'enableSeconds',
      'incrementMinutes',
      'position',
      'color',
      'size',
      'isRounded',
      'unselectableDates',
      'firstDayOfWeek',
      'clearable',
    ],
  },
});
