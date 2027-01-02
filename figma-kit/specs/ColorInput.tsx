import { ColorInput } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type KitSet } from 'kit';
import { draw } from './ColorPicker';
const VALUE = 'hsl(202, 67%, 36%)',
  SOFT = 'hsla(202, 67%, 36%, 0.6)',
  BOOL = ['false', 'true'] as const,
  C = ['default', ...COLORS] as const,
  SIZES = ['normal', 'small', 'medium', 'large'] as const;
const size = (v?: string) => (!v || v === 'normal' ? undefined : val(v));
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const field = (el: Element) =>
  el.querySelector<HTMLInputElement>('.colorinput > input');
const open = async (h: HTMLElement) => {
  h.querySelector<HTMLElement>('.colorinput-trigger')?.click();
  await wait(60);
  (document.activeElement as HTMLElement | null)?.blur();
};
const only = (h: HTMLElement) => {
  h.style.visibility = 'hidden';
  h.querySelector<HTMLElement>('.picker-popover')?.style.setProperty(
    'visibility',
    'visible'
  );
};
/** The panel sits inside the control. Moved beside it, in the same place, both can be instances. */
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
const stateOf = (p: any, el: Element) => {
  const i = field(el);
  return i?.disabled
    ? 'disabled'
    : p.isLoading
      ? 'loading'
      : i?.readOnly
        ? 'readOnly'
        : !i?.value
          ? 'empty'
          : 'default';
};
const same = (el: Element) => {
  const v = field(el)?.value;
  return !v || v === VALUE;
};
/** While it loads a field has no icon. It is kept here unseen, as Figma drops what was changed on a layer that a variant lacks. */
const keep = (h: HTMLElement) => {
  const f = h.querySelector('.colorinput');
  if (!f || f.querySelector('.colorinput-trigger')) return;
  const t = document.createElement('div');
  t.innerHTML =
    '<button type="button" class="colorinput-trigger" style="opacity:.0005"><span class="icon" aria-hidden="true"><i class="fas fa-chevron-down"></i></span></button>';
  f.append(t.firstElementChild!);
};
const pick = (v: Record<string, string>) => ({
  'aria-label': 'Color',
  placeholder: 'Pick a color',
  color: val(v.color),
  size: size(v.size),
  controlSize: size(v.size),
  disabled: v.state === 'disabled',
  readOnly: v.state === 'readOnly',
  isLoading: v.state === 'loading',
  defaultValue: v.state === 'empty' ? undefined : VALUE,
});
const base = {
  of: ColorInput,
  at: '.control',
  root: (h: HTMLElement) => h.querySelector('.control'),
  width: 360 /* one for all sizes, so a field keeps its width when the size changes */,
  act: (h: HTMLElement) => {
    keep(h);
    draw(h);
  },
  text: { value: (el: Element) => (field(el)?.value ? field(el) : null) },
  show: { triggerIcon: '.colorinput-trigger' },
  swap: { triggerIconName: '.colorinput-trigger .icon' },
};
const coded: KitSet['code'] = (v, p) => {
  const empty = v.state === 'empty',
    busy = v.state === 'loading';
  return {
    placeholder: undefined,
    defaultValue: empty ? undefined : p.text('value'),
    triggerIcon: busy || p.on('triggerIcon'),
    triggerIconName:
      !busy && p.on('triggerIcon')
        ? p.icon('triggerIconName', 'chevron-down')
        : undefined,
  };
};
export default kit({
  name: 'ColorInput',
  group: 'Form',
  sets: [
    {
      ...base,
      name: 'Form/ColorInput',
      code: (v, p) => ({
        ...(coded as any)(v, p),
        placeholder: v.state === 'empty' ? p.text('placeholder') : undefined,
      }),
      text: {
        ...base.text,
        placeholder: el => (field(el)?.value ? null : field(el)),
      },
      description:
        'The closed field. Its open panel is Form/ColorInput/Panel. For another color, change the fill of the swatch inside the instance.',
      axes: {
        color: C,
        size: SIZES,
        state: [
          'default',
          'empty',
          'hovered',
          'focused',
          'disabled',
          'readOnly',
          'loading',
        ],
      },
      render: v => <ColorInput {...pick(v)} />,
      force: v =>
        v.state === 'hovered'
          ? { 'input.input': ['hover'] }
          : v.state === 'focused'
            ? { 'input.input': ['focus', 'focus-visible'] }
            : undefined,
      when: (p, el) => !p.isRounded && same(el),
      toVariant: (p, el) => ({ state: stateOf(p, el) }),
    },
    {
      ...base,
      name: 'Form/ColorInput/Rounded',
      code: coded,
      description: 'The isRounded prop: a field with round ends.',
      axes: { color: C, size: SIZES },
      render: v => <ColorInput {...pick(v)} isRounded />,
      when: (p, el) =>
        !!p.isRounded && same(el) && stateOf(p, el) === 'default',
    },
    {
      name: 'Form/ColorInput/Panel',
      of: ColorInput,
      at: '.picker-popover',
      root: h => h.querySelector('.picker-popover'),
      description:
        'The panel the field opens: a ColorPicker without its text field.',
      solo: true,
      expose: false,
      cols: 'eyeDropper',
      axes: { alpha: BOOL, swatches: BOOL, eyeDropper: BOOL },
      render: v => (
        <ColorInput
          aria-label="Color"
          alpha={v.alpha === 'true'}
          swatches={v.swatches === 'true' ? 'bulma' : undefined}
          eyeDropper={v.eyeDropper === 'true'}
          defaultValue={v.alpha === 'true' ? SOFT : VALUE}
        />
      ),
      act: async h => {
        await open(h);
        draw(h);
        only(h);
      },
      when: p => !p.swatches || p.swatches === 'bulma',
      toVariant: p => ({
        alpha: String(!!p.alpha),
        swatches: String(!!p.swatches),
        eyeDropper: String(!!p.eyeDropper),
      }),
    },
  ],
  examples: [
    {
      title: 'Picking a color',
      note: 'The panel opens 4 px under the field. The color shows in the field as people drag.',
      render: () => (
        <div data-open style={{ height: 330 }}>
          <ColorInput
            label="Brand color"
            swatches="bulma"
            defaultValue={VALUE}
          />
        </div>
      ),
      act: async h => {
        await open(h);
        lift(h);
      },
    },
    {
      title: 'Empty, with help',
      render: () => (
        <ColorInput
          label="Accent color"
          placeholder="Pick a color"
          message="Leave it empty to use the brand color."
        />
      ),
    },
    {
      title: 'With an error',
      render: () => (
        <ColorInput
          label="Text color"
          color="danger"
          messageColor="danger"
          defaultValue={VALUE}
          message="Too close to the background. Pick a darker color."
        />
      ),
    },
  ],
  docs: {
    summary:
      'A form field for a color. People type it, or pick it in the panel it opens.',
    anatomy: [
      [
        'field',
        'The input. Its text is the `value` property, or `placeholder` in the empty state.',
      ],
      [
        'swatch',
        'The color the field holds. A click on it opens the panel too.',
      ],
      [
        'trigger',
        'The button that opens the panel. In code `triggerIcon` turns it off.',
      ],
      ['panel', 'The square, the sliders and the swatches of ColorPicker.'],
    ],
    usage: [
      'Place Form/ColorInput/Panel 4 px under the field to show it open. It hangs over what is below.',
      'Turn on `alpha` for see-through colors, `swatches` for ready-made ones and `eyeDropper` to take a color from the screen.',
      'The swatch does not follow the text in Figma. Change its fill inside the instance.',
      'Put a label above and help text below with Field, as in the examples.',
      'When picking a color is the main task, use ColorPicker, which is always open.',
    ],
    dos: [
      'Offer the colors people use most as swatches.',
      'Say what the color is for, in the label.',
    ],
    donts: [
      "Don't use it to choose from a few fixed colors. Show those as swatches.",
    ],
    states: [
      'empty shows the placeholder, and squares in place of a color.',
      'readOnly and disabled fade the swatch and the button, and the panel does not open.',
      'loading shows a spinner where the button was.',
      'Text that is not a color turns the field red, and the last color comes back when people leave it.',
    ],
    a11y: [
      'The field is a combobox that opens a dialog, named by its label.',
      'Alt and the down arrow open the panel. Escape closes it and returns to the field.',
      'In the panel, focus starts on the square, and the keyboard works as in ColorPicker.',
      'The swatch in the field is for the pointer only. The button does the same from the keyboard.',
      'With a message, the danger color also marks the field as invalid.',
    ],
  },
});
