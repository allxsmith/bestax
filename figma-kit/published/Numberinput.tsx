import { Numberinput } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type CodeProps } from 'kit';
const C = ['default', ...COLORS, 'light', 'dark'] as const,
  SIZES = ['normal', 'small', 'medium', 'large'] as const,
  BOOL = ['false', 'true'] as const;
const size = (v: string) => (v === 'normal' ? undefined : val(v));
const box = (h: HTMLElement) => h.querySelector('.numberinput');
const field = (el: Element) => el.querySelector('input');
/** What the element shows, whether the prop or a Fieldset around it says so. */
const stateOf = (p: any, el: Element) => {
  const i = field(el);
  const [less, more] =
    p.variant === 'stepper'
      ? [...el.querySelectorAll('button')].reverse()
      : el.querySelectorAll('button');
  return i?.disabled
    ? 'disabled'
    : p.isLoading
      ? 'loading'
      : p.readOnly
        ? 'readOnly'
        : less?.disabled
          ? 'atMin'
          : more?.disabled
            ? null
            : 'default';
};
const base = {
  of: Numberinput,
  at: '.numberinput',
  root: box,
  width: 320 /* one for all sizes, so a field keeps its width when the size changes */,
  text: { value: field },
  code: (_v: unknown, p: CodeProps) => ({ defaultValue: p.number('value') }),
};
/** A focused field is over the button after it, so its ring shows all around. Figma stacks a row from left to right, so here the button is placed under the field. */
const under = (h: HTMLElement) => {
  const r = h.querySelector<HTMLElement>('.numberinput')!,
    c = r.querySelector<HTMLElement>(':scope > .control:last-child')!,
    m = c.previousElementSibling as HTMLElement,
    w = c.getBoundingClientRect().width;
  r.style.cssText += `;position:relative;isolation:isolate;padding-right:${w - 1}px`;
  m.style.marginInlineEnd = '0';
  c.style.cssText +=
    ';position:absolute;right:0;top:0;bottom:0;margin:0;z-index:-1';
  c.querySelector<HTMLElement>('button')!.style.cssText +=
    `;padding-inline:7px;width:${w}px`;
};
const steps = (p: any) => p.variant === 'stepper';
const row = (el: Element) => el.matches('.field');
const plain = (p: any, el: Element) =>
  row(el) && !steps(p) && !p.inputColor && stateOf(p, el) === 'default';
export default kit({
  name: 'Numberinput',
  group: 'Form',
  sets: [
    {
      ...base,
      name: 'Form/Numberinput',
      description: 'A number with a button on each side to change it.',
      axes: { color: C, size: SIZES, controlsRounded: BOOL },
      render: v => (
        <Numberinput
          aria-label="Number"
          defaultValue={5}
          color={val(v.color)}
          size={size(v.size)}
          controlsRounded={val(v.controlsRounded)}
        />
      ),
      when: (p, el) =>
        plain(p, el) && !p.compact && (p.controlsPosition ?? 'both') === 'both',
    },
    {
      ...base,
      name: 'Form/Numberinput/Compact',
      description: 'The `compact` prop: the buttons are joined to the field.',
      axes: { color: C, size: SIZES, controlsRounded: BOOL },
      render: v => (
        <Numberinput
          aria-label="Number"
          compact
          defaultValue={5}
          color={val(v.color)}
          size={size(v.size)}
          controlsRounded={val(v.controlsRounded)}
        />
      ),
      when: (p, el) =>
        plain(p, el) &&
        !!p.compact &&
        (p.controlsPosition ?? 'both') === 'both',
    },
    {
      ...base,
      name: 'Form/Numberinput/Side',
      description: 'The `controlsPosition` prop: both buttons on one side.',
      axes: {
        color: C,
        compact: BOOL,
        controlsRounded: BOOL,
        controlsPosition: ['right', 'left'],
      },
      render: v => (
        <Numberinput
          aria-label="Number"
          defaultValue={5}
          color={val(v.color)}
          compact={val(v.compact)}
          controlsRounded={val(v.controlsRounded)}
          controlsPosition={v.controlsPosition as 'left'}
        />
      ),
      when: (p, el) =>
        plain(p, el) &&
        !p.size &&
        (p.controlsPosition === 'left' || p.controlsPosition === 'right'),
    },
    {
      ...base,
      name: 'Form/Numberinput/Stepper',
      description:
        'The stepper variant: two small arrows at the end of the field.',
      axes: { inputColor: ['default', ...COLORS], size: SIZES },
      render: v => (
        <Numberinput
          aria-label="Number"
          variant="stepper"
          defaultValue={5}
          inputColor={val(v.inputColor)}
          size={size(v.size)}
        />
      ),
      when: (p, el) => steps(p) && stateOf(p, el) === 'default',
    },
    {
      ...base,
      name: 'Form/Numberinput/States',
      description:
        'Every layout in every state, with the color of the field from inputColor.',
      axes: {
        layout: ['spaced', 'compact', 'stepper'],
        inputColor: ['default', ...COLORS],
        state: [
          'default',
          'hovered',
          'focused',
          'disabled',
          'loading',
          'readOnly',
          'atMin',
        ],
      },
      render: v => (
        <Numberinput
          aria-label="Number"
          compact={v.layout === 'compact'}
          variant={v.layout === 'stepper' ? 'stepper' : undefined}
          inputColor={val(v.inputColor)}
          min={0}
          defaultValue={v.state === 'atMin' ? 0 : 5}
          disabled={v.state === 'disabled'}
          readOnly={v.state === 'readOnly' || undefined}
          isLoading={v.state === 'loading'}
        />
      ),
      act: (h, v) => {
        if (v.layout === 'compact' && v.state === 'focused') under(h);
      },
      force: v =>
        v.state === 'focused'
          ? { input: ['focus'] }
          : v.state === 'hovered'
            ? {
                [v.layout === 'stepper'
                  ? 'button:first-child'
                  : '.control:last-child > button']: ['hover'],
              }
            : undefined,
      when: (p, el) =>
        row(el) &&
        !p.size &&
        !p.color &&
        !p.controlsRounded &&
        !!stateOf(p, el) &&
        (p.controlsPosition ?? 'both') === 'both',
      toVariant: (p, el) => ({
        layout: steps(p) ? 'stepper' : p.compact ? 'compact' : 'spaced',
        state: stateOf(p, el) ?? 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'Spaced, compact and stepper',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Numberinput label="Guests" defaultValue={2} min={1} max={8} />
          <Numberinput
            label="Nights"
            compact
            color="primary"
            defaultValue={4}
            min={1}
          />
          <Numberinput
            label="Rooms"
            variant="stepper"
            defaultValue={1}
            min={1}
            message="A room sleeps up to four."
          />
        </div>
      ),
    },
    {
      title: 'With an error',
      render: () => (
        <Numberinput
          label="Seats"
          compact
          inputColor="danger"
          defaultValue={12}
          message="This plan has 10 seats."
          messageColor="danger"
        />
      ),
    },
  ],
  docs: {
    summary: 'Asks for a number, by typing it or one step at a time.',
    anatomy: [
      ['input', 'The number. Its text is the `value` property.'],
      ['buttons', 'Less and more. They take the `color`.'],
      [
        'stepper',
        'In the stepper variant, two arrows at the end take the place of the buttons.',
      ],
    ],
    usage: [
      'Choose the set: Numberinput with room around the buttons, Compact with everything joined, Side with both buttons on one side, Stepper for dense forms.',
      'States holds every layout in every state, and the color of the field from `inputColor`.',
      '`color` colors the buttons, and `inputColor` the edge of the field. The stepper takes no `color`.',
      'For a state of a colored or rounded one, use the States picture for the field and keep the buttons as they are.',
      'Put a label above and help text below with Field, as in the examples.',
    ],
    dos: [
      'Start at a sensible number, so most people change nothing.',
      'Say the limits in the help text when people may run into them.',
    ],
    donts: [
      "Don't use it for numbers nobody counts with, such as a phone number, a year or a code. Use Input.",
      "Don't use it for large ranges that take many clicks. Use Slider, or Input.",
    ],
    states: [
      'hovered shows the pointer on the more button. focused is keyboard or pointer focus in the field.',
      'atMin is the lowest value: the less button is disabled. At `max`, the more button is.',
      'disabled dims everything. readOnly keeps the field and disables both buttons.',
      'loading is the `isLoading` prop.',
    ],
    a11y: [
      'It is a native number field. The arrow keys change it by one step.',
      'The buttons are named "Increase value" and "Decrease value". Set `labels` for another language.',
      'The Tab key skips the buttons, because the arrow keys do the same.',
      'With a message, the danger color also marks the field as invalid.',
    ],
  },
});
