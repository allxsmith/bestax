import { MultiDateInput } from '@allxsmith/bestax-bulma';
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
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const only = (host: HTMLElement, el: Element | null) => {
  host.style.visibility = 'hidden';
  (el as HTMLElement | null)?.style.setProperty('visibility', 'visible');
};
const d = (day: number, month = 11, year = 2026) => new Date(year, month, day);
const filled = (p: any) =>
  (p.value ?? p.defaultValue ?? p.bind?.value)?.length > 0;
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
const open = async (h: HTMLElement) => {
  (h.querySelector('.dateinput-trigger') as HTMLElement | null)?.click();
  await wait(60);
  (document.activeElement as HTMLElement | null)?.blur();
  even(h);
};
const DAYS = [d(16), d(18), d(22)];
const PRESETS = [
  { label: 'Every Monday', value: [d(21), d(28)] },
  { label: 'Every Friday', value: [d(18), d(25)] },
];
const key = (v: any) => (v ?? []).map((x: Date) => x.getTime()).join();
export default kit({
  name: 'MultiDateInput',
  group: 'Form',
  sets: [
    {
      name: 'Form/MultiDateInput',
      code: (v, p) => ({
        ...pickerCode(
          'calendar',
          v.state === 'filled' ? 'value' : 'placeholder'
        )(v, p),
        ...(v.state === 'filled' && { defaultValue: p.date('value', true) }),
      }),
      of: MultiDateInput,
      at: '.control',
      when: p => !p.inline,
      description:
        'The closed field. Its open panel is Form/MultiDateInput/Panel. `clearable` shows its button only while `state` is filled.',
      axes: { color: ['default', ...COLORS], size: sizes, state: STATES },
      width: v => ({ medium: 470, large: 560 })[v.size] ?? 380, // room for the three dates
      render: v => (
        <MultiDateInput
          aria-label="Dates"
          placeholder="Pick dates"
          color={val(v.color)}
          size={size(v.size)}
          controlSize={size(v.size)}
          disabled={v.state === 'disabled'}
          isLoading={v.state === 'loading'}
          clearable
          defaultValue={v.state === 'filled' ? DAYS : undefined}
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
        triggerIcon: { sel: '.dateinput-trigger', def: true },
      },
      swap: {
        iconLeft: '.icon.is-left',
        triggerIconName: '.dateinput-trigger .icon',
      },
    },
    {
      name: 'Form/MultiDateInput/Panel',
      code: v => ({ color: v.color === 'primary' ? undefined : v.color }),
      of: MultiDateInput,
      at: '.picker-popover',
      when: p =>
        key(p.value ?? p.defaultValue) === key(DAYS) &&
        !p.min &&
        !p.maxSelected &&
        !p.shouldDisableDate &&
        !p.granularity &&
        (!p.presets ||
          p.presets.map((x: any) => x.label).join() ===
            PRESETS.map(x => x.label).join()),
      description:
        'The panel the field opens: one month with every picked day filled, and ready-made lists beside it when `presets` is on.',
      axes: { presets: [false, true], color: COLORS, size: sizes },
      cols: 'size',
      expose: false,
      solo: true,
      render: v => (
        <MultiDateInput
          aria-label="Dates"
          color={v.color as 'link'}
          size={size(v.size)}
          presets={v.presets === 'true' ? PRESETS : undefined}
          defaultValue={DAYS}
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
      title: 'Picking several days',
      note: 'Each click adds or drops a day, and the panel stays open. It opens 4 px under the field.',
      render: () => (
        <div data-open style={{ height: 400 }}>
          <MultiDateInput label="Days I can help" defaultValue={DAYS} />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'A limit',
      note: 'With `maxSelected` reached, every other day is off until one is dropped.',
      render: () => (
        <div data-open style={{ height: 400 }}>
          <MultiDateInput
            label="Two workshop days"
            maxSelected={2}
            defaultValue={[d(17), d(23)]}
          />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'Ready-made lists',
      note: 'One click picks the whole list.',
      width: 700,
      render: () => (
        <div data-open style={{ height: 400, width: 420 }}>
          <MultiDateInput
            label="Class dates"
            presets={PRESETS}
            defaultValue={DAYS}
          />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'More dates than fit',
      note: 'The field cuts the list off with an ellipsis.',
      render: () => (
        <MultiDateInput
          label="Delivery days"
          defaultValue={[d(16), d(18), d(22), d(28), d(30)]}
          message="5 days picked."
        />
      ),
    },
    {
      title: 'With an error',
      render: () => (
        <MultiDateInput
          label="Interview slots"
          color="danger"
          messageColor="danger"
          defaultValue={[d(17)]}
          message="Pick at least 3 days."
        />
      ),
    },
  ],
  docs: {
    summary:
      'A form field for a list of separate dates, picked one click at a time.',
    anatomy: [
      [
        'field',
        "The input with a calendar icon on the left and the button that opens the panel on the right. It lists the picked dates and can't be typed in.",
      ],
      ['clear button', 'Optional. Turn on `clearable` in the filled state.'],
      [
        'panel',
        'A box with a shadow that holds one month with every picked day filled.',
      ],
      ['ready-made lists', 'Optional. A list of buttons beside the month.'],
    ],
    usage: [
      'Use Form/MultiDateInput for the closed field and put Form/MultiDateInput/Panel 4 px under it for the open one.',
      'In the filled state the dates are the `value` property, with commas between them. In every other state the text is `placeholder`.',
      '`clearable` adds a button that empties the field. It shows only with `state` at filled, since an empty field has nothing to clear.',
      'To show other days as picked or off, detach the month in the panel and change the `state` of each day.',
      'Put a label above and help text below, as in the examples. In code the `label` and `message` props draw both.',
    ],
    dos: [
      'Say in the help text how many days are picked when the list is long.',
      'Say the limit in the label or the help text when there is one.',
    ],
    donts: ["Don't use this for days in a row. Use DateRangeInput."],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own.",
      'While `isLoading`, a spinner takes the place of the button that opens the panel.',
    ],
    a11y: [
      'The label names the field, and a screen reader reads every picked date, even those past the ellipsis.',
      'Opening the panel moves focus to the calendar. Closing it moves focus back to the field.',
      'The number of picked dates is read out after each pick.',
      'When the limit is reached, the other days can still be reached with the arrow keys, so people hear why nothing happens.',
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
      'maxSelected',
      'granularity',
      'format',
      'closeOnSelect',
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
