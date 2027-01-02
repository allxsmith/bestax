import { PinInput } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type KitSet } from 'kit';
const C = ['default', ...COLORS] as const,
  STATES = [
    'default',
    'focused',
    'typing',
    'filled',
    'masked',
    'disabled',
  ] as const;
const size = (v: string) => (v === 'normal' ? undefined : val(v));
const boxes = (el: Element) => [...el.querySelectorAll('.pin-input-box')];
const CODE = '493027';
const code = (s: string, n: number) =>
  s === 'default' || s === 'focused'
    ? ''
    : s === 'typing'
      ? CODE.slice(0, n / 2)
      : CODE.slice(0, n);
/** The caret goes in the first empty box, as it does when the field takes focus. */
const caret = (h: HTMLElement, v: Record<string, string>) => {
  h.querySelector<HTMLElement>('.pin-input-field')!.style.display = 'none';
  if (v.state === 'focused' || v.state === 'typing')
    boxes(h)
      .find(b => !b.textContent)
      ?.classList.add('is-focused', 'has-caret');
  for (const b of boxes(h))
    if (b.textContent === '●') {
      const d = document.createElement('span');
      d.dataset.kitName = 'dot';
      d.style.cssText =
        'flex:none;width:.42em;height:.42em;border-radius:50%;background:currentColor';
      b.replaceChildren(d);
    } /* Inter's own dot is nearly twice the size of the one browsers show */
};
/** A hidden character stays a dot: the property it would share with the other states holds a digit. */
const digits = (n: number) =>
  Object.fromEntries(
    Array.from({ length: n }, (_, i) => [
      `digit ${i + 1}`,
      (el: Element) =>
        boxes(el)[i]?.textContent === '●' ||
        boxes(el)[i]?.querySelector('[data-kit-name=dot]')
          ? null
          : (boxes(el)[i] ?? null),
    ])
  );
const stateOf = (p: any, el: Element) => {
  const b = boxes(el),
    n = b.filter(x => x.textContent).length;
  return p.disabled || b.some(x => x.matches('.is-disabled'))
    ? 'disabled'
    : !n
      ? 'default'
      : n < b.length
        ? 'typing'
        : p.isMasked
          ? 'masked'
          : 'filled';
};
const draw = (v: Record<string, string>, n: number, more: object = {}) => (
  <PinInput
    aria-label="Code"
    length={n}
    color={val(v.color)}
    size={v.size ? size(v.size) : undefined}
    isMasked={v.state === 'masked'}
    disabled={v.state === 'disabled'}
    defaultValue={code(v.state, n)}
    {...more}
  />
);
const base = {
  of: PinInput,
  at: '.pin-input',
  root: (h: HTMLElement) => h.querySelector('.pin-input'),
  act: caret,
};
const fits = (p: any, el: Element, n: number) =>
  boxes(el).length === n && stateOf(p, el) !== 'typing';
const pin =
  (n: number): KitSet['code'] =>
  (v, p) => {
    const digit = Array.from({ length: n }, (_, i) => p.text(`digit ${i + 1}`));
    return {
      defaultValue:
        digit.slice(0, code(v.state, n).length).join('') || undefined,
    };
  };
export default kit({
  name: 'PinInput',
  group: 'Form',
  sets: [
    {
      ...base,
      name: 'Form/PinInput',
      code: pin(6),
      description: 'A six-character code, one character in each box.',
      axes: {
        color: C,
        size: ['normal', 'small', 'medium', 'large'],
        state: STATES,
      },
      text: digits(6),
      render: v => draw(v, 6),
      when: (p, el) => !p.isRounded && fits(p, el, 6),
      toVariant: (p, el) => ({ state: stateOf(p, el) }),
    },
    {
      ...base,
      name: 'Form/PinInput/Four',
      code: pin(4),
      description: 'The same with length={4}.',
      axes: { color: C, state: STATES },
      text: digits(4),
      render: v => draw(v, 4),
      when: (p, el) => !p.isRounded && !p.size && fits(p, el, 4),
      toVariant: (p, el) => ({ state: stateOf(p, el) }),
    },
    {
      ...base,
      name: 'Form/PinInput/Rounded',
      code: pin(6),
      description: 'The `isRounded` prop: round boxes.',
      axes: { color: C, state: STATES },
      text: digits(6),
      render: v => draw(v, 6, { isRounded: true }),
      when: (p, el) => !!p.isRounded && !p.size && fits(p, el, 6),
      toVariant: (p, el) => ({ state: stateOf(p, el) }),
    },
  ],
  examples: [
    {
      title: 'A code from a message',
      render: () => (
        <PinInput
          label="Enter the 6-digit code"
          defaultValue="493027"
          message="We sent it to the number ending in 14."
        />
      ),
    },
    {
      title: 'With an error',
      render: () => (
        <PinInput
          label="Enter the 6-digit code"
          color="danger"
          defaultValue="493021"
          message="That code does not match. Ask for a new one."
          messageColor="danger"
        />
      ),
    },
    {
      title: 'A PIN, hidden',
      render: () => (
        <PinInput
          label="Choose a 4-digit PIN"
          length={4}
          isMasked
          defaultValue="1234"
          message="You need it at the door."
        />
      ),
    },
  ],
  docs: {
    summary:
      'Takes a short code, such as the one sent to a phone, one character in each box.',
    anatomy: [
      ['box', 'One for each character. In code `length` sets how many.'],
      [
        'digit',
        'The character. Each box has its own text property, `digit 1` and so on.',
      ],
      ['caret', 'The line in the box that takes the next character.'],
    ],
    usage: [
      'Choose the set: PinInput for six characters, Four for four, Rounded for round boxes.',
      'For another length, copy a set of boxes and detach it.',
      'Put a label above and help text below with Field, as in the examples.',
      'The masked state is the `isMasked` prop.',
    ],
    dos: [
      'Say how long the code is, in the label.',
      'Say where the code was sent, and offer to send another.',
    ],
    donts: [
      "Don't use it for a password or a code of unknown length. Use PasswordInput or Input.",
    ],
    states: [
      'focused is an empty field that has focus. typing is a code that is half done.',
      'filled and masked hold a whole code. masked shows a dot in place of each character.',
      'disabled is the `disabled` prop.',
    ],
    a11y: [
      'The boxes are one text field for a screen reader, with the whole code as its value.',
      'Paste and the code a phone suggests fill all the boxes at once.',
      'A masked code is a password field, so it is not read out.',
      'With a message, the danger color also marks the field as invalid.',
    ],
  },
});
