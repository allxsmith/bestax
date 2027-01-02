import { TimeRangeInput } from '@allxsmith/bestax-bulma';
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
const at = (h: number, m = 0, s = 0) => new Date(2026, 11, 15, h, m, s);
const filled = (p: any) =>
  (p.value ?? p.defaultValue ?? p.bind?.value)?.some?.(Boolean);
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
    b = w.getBoundingClientRect(),
    cs = getComputedStyle(p);
  for (const n of [
    'ends-gap',
    'heading-color',
    'heading-size',
    'heading-weight',
    'heading-gap',
  ])
    p.style.setProperty(
      '--bulma-timerangeinput-' + n,
      cs.getPropertyValue('--bulma-timerangeinput-' + n)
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
};
const open = async (h: HTMLElement) => {
  (h.querySelector('.timeinput-trigger') as HTMLElement | null)?.click();
  await wait(60);
  (document.activeElement as HTMLElement | null)?.blur();
  fade(h);
};
const SHIFT: [Date, Date] = [at(9, 30), at(17)];
export default kit({
  name: 'TimeRangeInput',
  group: 'Form',
  sets: [
    {
      name: 'Form/TimeRangeInput',
      code: (v, p) =>
        pickerCode(
          'clock',
          ...(v.state === 'filled'
            ? ['startValue', 'endValue']
            : ['start', 'end'])
        )(v, p),
      of: TimeRangeInput,
      at: '.control',
      when: p => !p.inline,
      description:
        'The closed field. Its open panel is Form/TimeRangeInput/Panel. `clearable` shows its button only while `state` is filled.',
      axes: { color: ['default', ...COLORS], size: sizes, state: STATES },
      width: v => (v.size === 'large' ? 340 : 280),
      render: v => (
        <TimeRangeInput
          aria-label="Times"
          placeholder="Time"
          color={val(v.color)}
          size={size(v.size)}
          controlSize={size(v.size)}
          disabled={v.state === 'disabled'}
          isLoading={v.state === 'loading'}
          clearable
          defaultValue={v.state === 'filled' ? SHIFT : undefined}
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
        triggerIcon: { sel: '.timeinput-trigger', def: true },
      },
      swap: {
        iconLeft: '.icon.is-left',
        triggerIconName: '.timeinput-trigger .icon',
      },
    },
    {
      name: 'Form/TimeRangeInput/Panel',
      code: v => ({ color: v.color === 'primary' ? undefined : v.color }),
      of: TimeRangeInput,
      at: '.picker-popover',
      when: p => {
        const v = p.value ?? p.defaultValue;
        return (
          v?.[0]?.getTime?.() === SHIFT[0].getTime() &&
          v?.[1]?.getTime?.() === SHIFT[1].getTime()
        );
      },
      description:
        'The panel the field opens: a set of wheels for each end, and the buttons that keep or drop the times.',
      axes: {
        color: COLORS,
        hourFormat: ['24', '12'],
        enableSeconds: [false, true],
        size: sizes,
      },
      cols: 'size',
      expose: false,
      solo: true,
      render: v => (
        <TimeRangeInput
          aria-label="Times"
          color={v.color as 'link'}
          size={size(v.size)}
          hourFormat={v.hourFormat as '12'}
          enableSeconds={v.enableSeconds === 'true'}
          defaultValue={SHIFT}
        />
      ),
      root: h => h.querySelector('.picker-popover'),
      toVariant: p => ({
        color: p.color ?? 'primary',
        size: p.size ?? 'normal',
        hourFormat: p.hourFormat ?? '24',
        enableSeconds: String(!!p.enableSeconds),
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
      note: 'The panel opens 4 px under the field. OK keeps the times and Cancel drops them.',
      render: () => (
        <div data-open style={{ height: 320 }}>
          <TimeRangeInput label="Opening hours" defaultValue={SHIFT} />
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
      width: 640,
      render: () => (
        <div data-open style={{ height: 320, width: 420 }}>
          <TimeRangeInput
            label="Quiet hours"
            hourFormat="12"
            format="hh:mm A"
            defaultValue={SHIFT}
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
        <TimeRangeInput
          label="Lunch break"
          color="danger"
          messageColor="danger"
          defaultValue={[at(12), at(12, 10)]}
          message="A break is at least 30 minutes."
        />
      ),
    },
    {
      title: 'Overnight',
      note: 'With `allowOvernight` the end can come before the start.',
      render: () => (
        <TimeRangeInput
          label="Night shift"
          allowOvernight
          defaultValue={[at(22), at(6)]}
          message="Ends the next morning."
        />
      ),
    },
  ],
  docs: {
    summary:
      'A form field for a start and an end time. People type both, or turn two sets of wheels in one panel.',
    anatomy: [
      [
        'field',
        'One box with two inputs, a clock icon on the left and the button that opens the panel on the right.',
      ],
      ['separator', 'The dash between the two times.'],
      [
        'clear button',
        'Optional. Turn on `clearable` in the filled state. It empties both times.',
      ],
      [
        'panel',
        'A box with a shadow that holds a heading and a set of Form/TimeInput/Wheel for each end.',
      ],
      ['buttons', 'OK keeps the times and Cancel drops them.'],
    ],
    usage: [
      'Use Form/TimeRangeInput for the closed field and put Form/TimeRangeInput/Panel 4 px under it for the open one.',
      'In the filled state the two times are `startValue` and `endValue`. In every other state the texts are `start` and `end`.',
      '`clearable` adds a button that empties the field. It shows only with `state` at filled, since an empty field has nothing to clear.',
      'To show other times in the panel, detach it and change the five texts of each wheel.',
      'Put a label above and help text below, as in the examples. In code the `label` and `message` props draw both.',
      "Where the two sets of wheels don't fit beside each other, as on a phone, they stack with the start on top.",
    ],
    dos: [
      'Name the whole range in the label, such as Opening hours.',
      "Make the minute wheels step by 5 or 15 when exact minutes don't matter.",
    ],
    donts: [
      "Don't use this when the range can run over several days. Use DateTimeRangeInput.",
    ],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own. The whole box shows the focus ring when either input has focus.",
      'While `isLoading`, a spinner takes the place of the button that opens the panel.',
    ],
    a11y: [
      'The label names both inputs as one group, and each input is called Start time or End time.',
      'Opening the panel moves focus to the hours of the end people were last in. Closing it moves focus back to that input.',
      'Each wheel is a number people can change with the arrow keys, and the heading above says which end it is for.',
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
      'incrementHours',
      'incrementMinutes',
      'allowOvernight',
      'position',
      'color',
      'size',
      'isRounded',
      'clearable',
    ],
  },
});
