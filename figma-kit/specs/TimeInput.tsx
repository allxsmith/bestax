import { TimeInput } from '@allxsmith/bestax-bulma';
import { TimeWheels } from '../../bulma-ui/src/form/_pickerInternals/TimeWheels';
import { kit, pickerCode, val, COLORS } from 'kit';
import { words } from './_field';
// The page clock is 15 December 2026.
const at = (h: number, m = 0, s = 0) => new Date(2026, 11, 15, h, m, s);
const size = (v?: string) =>
  v === 'normal' || v === undefined ? undefined : (v as 'small');
const sizes = ['normal', 'small', 'medium', 'large'];
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const only = (host: HTMLElement, el: Element | null) => {
  host.style.visibility = 'hidden';
  (el as HTMLElement | null)?.style.setProperty('visibility', 'visible');
};
// The page fades a wheel's ends with a mask, which Figma has no live form of. Over the panel's flat
// background the same fade is a gradient from that background to clear, so the kit draws that.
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
  });
};
const open = async (h: HTMLElement) => {
  (h.querySelector('.timeinput-trigger') as HTMLElement | null)?.click();
  await wait(60);
  fade(h);
};
const ROWS = ['before2', 'before', 'value', 'after', 'after2'];
const row = (el: Element, i: number) => {
  const r = el.getBoundingClientRect(),
    y = r.top + r.height / 2 + (i - 2) * 32;
  return (
    [...el.querySelectorAll('.timeinput-wheel-item')].find(b => {
      const q = b.getBoundingClientRect();
      return Math.abs((q.top + q.bottom) / 2 - y) < 4;
    }) ?? null
  );
};
export default kit({
  name: 'TimeInput',
  group: 'Form',
  sets: [
    {
      name: 'Form/TimeInput/Wheel',
      code: 'TimeInput and the date and time pickers draw a wheel for each part of the time.',
      of: TimeWheels,
      at: '.timeinput-wheel',
      description:
        'One column of a time picker: the hours, the minutes, the seconds or AM and PM. The band marks the picked value.',
      axes: {
        size: sizes,
        state: ['default', 'focused', 'disabled'],
        color: COLORS,
      },
      cols: 'color',
      render: v => (
        <TimeInput
          aria-label="Time"
          inline
          color={v.color as 'link'}
          size={size(v.size)}
          disabled={v.state === 'disabled'}
          defaultValue={at(9, 30)}
        />
      ),
      root: h => h.querySelector('.timeinput-wheel'),
      act: h => {
        fade(h);
        only(h, h.querySelector('.timeinput-wheel'));
      },
      force: v =>
        v.state === 'focused'
          ? { '.timeinput-wheel:first-child': ['focus', 'focus-visible'] }
          : undefined,
      toVariant: p => ({
        color: p.color ?? 'primary',
        size: p.size ?? 'normal',
        state: p.disabled ? 'disabled' : 'default',
      }),
      text: Object.fromEntries(
        ROWS.map((n, i) => [n, (el: Element) => row(el, i)])
      ),
      gap: 80,
    },
    {
      name: 'Form/TimeInput',
      code: (v, p) =>
        pickerCode('clock', v.state === 'filled' ? 'value' : 'placeholder')(
          v,
          p
        ),
      of: TimeInput,
      at: '.control',
      when: p => !p.inline,
      description:
        'The closed field. Its open panel is Form/TimeInput/Panel. `clearable` shows its button only while `state` is filled.',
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
        <TimeInput
          aria-label="Time"
          placeholder="Pick a time"
          color={val(v.color)}
          size={size(v.size)}
          controlSize={size(v.size)}
          disabled={v.state === 'disabled'}
          isLoading={v.state === 'loading'}
          clearable
          defaultValue={v.state === 'filled' ? at(9, 30) : undefined}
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
            : p.value || p.defaultValue || p.bind?.value
              ? 'filled'
              : 'default',
      }),
      text: words(),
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
      name: 'Form/TimeInput/Panel',
      code: v => ({ color: v.color === 'primary' ? undefined : v.color }),
      of: TimeInput,
      at: '.picker-popover',
      when: p => p.defaultValue?.getTime?.() === at(9, 30).getTime(),
      description:
        'The panel the field opens: a wheel for each part of the time, and the buttons that keep or drop it.',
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
        <TimeInput
          aria-label="Time"
          color={v.color as 'link'}
          size={size(v.size)}
          hourFormat={v.hourFormat as '12'}
          enableSeconds={v.enableSeconds === 'true'}
          defaultValue={at(9, 30)}
        />
      ),
      root: h => h.querySelector('.picker-popover'),
      act: async h => {
        await open(h);
        only(h, h.querySelector('.picker-popover'));
      },
    },
  ],
  examples: [
    {
      title: 'Picking a time',
      note: 'The panel opens 4 px under the field. OK keeps the time, Cancel puts the old one back.',
      render: () => (
        <div data-open style={{ height: 300 }}>
          <TimeInput label="Reminder" defaultValue={at(9, 30)} />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: '12-hour clock',
      note: 'A last wheel holds AM and PM.',
      render: () => (
        <div data-open style={{ height: 300 }}>
          <TimeInput
            label="Doors open"
            hourFormat="12"
            defaultValue={at(19, 15)}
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
        <TimeInput
          label="Pickup time"
          color="danger"
          messageColor="danger"
          defaultValue={at(21)}
          message="The shop closes at 8 in the evening. Pick an earlier time."
        />
      ),
    },
    {
      title: 'Opening hours',
      note: 'Two fields side by side, each with its own label.',
      width: 480,
      act: h =>
        h.querySelectorAll<HTMLElement>('.field').forEach(f => {
          f.style.margin = '0';
        }),
      render: () => (
        <div
          style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}
        >
          <TimeInput label="Opens" defaultValue={at(8)} />
          <TimeInput label="Closes" defaultValue={at(17, 30)} />
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A form field for a time of day. People type it, or turn the wheels in the panel it opens.',
    anatomy: [
      [
        'field',
        'The input with a clock on the left and the button that opens the panel on the right.',
      ],
      ['clear button', 'Optional. Turn on `clearable` in the filled state.'],
      [
        'wheel',
        'An instance of Form/TimeInput/Wheel for the hours, the minutes, and if asked the seconds and AM or PM.',
      ],
      ['band', 'The colored row that marks the picked value.'],
      ['footer', 'OK, Now and Cancel.'],
    ],
    usage: [
      'Use Form/TimeInput for the closed field and put Form/TimeInput/Panel 4 px under it for the open one.',
      'In the filled state the time is the `value` property. In every other state the text is `placeholder`.',
      '`clearable` adds a button that empties the field. It shows only with `state` at filled, since an empty field has nothing to clear.',
      'Change a wheel by typing in its five texts. `value` is the picked one.',
      'Put a label above and help text below, as in the examples. In code the `label` and `message` props draw both.',
      "On a phone the panel is a sheet at the bottom of the screen, or the phone's own time picker.",
    ],
    dos: [
      'Say what the time is for in the label.',
      'Use the clock your readers use: 24 hours, or 12 with AM and PM.',
      'Use TimeGrid when only some times are free.',
    ],
    donts: [
      "Don't ask for seconds unless they matter.",
      "Don't use a wheel for a length of time, such as 45 minutes. Use a NumberInput.",
    ],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own.",
      'While `loading`, a spinner takes the place of the button that opens the panel.',
      'A wheel in focus draws a thin line inside its band.',
    ],
    a11y: [
      'The label names the field, and the field says it opens a dialog.',
      'Each wheel is a spin button, turned with the arrow keys.',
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
      'incrementHours',
      'incrementMinutes',
      'inline',
      'position',
      'color',
      'size',
      'isRounded',
      'clearable',
    ],
  },
});
