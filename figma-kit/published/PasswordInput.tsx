import { PasswordInput } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
const C = ['default', ...COLORS] as const,
  STATES = [
    'default',
    'hovered',
    'focused',
    'disabled',
    'loading',
    'filled',
    'visible',
  ] as const;
const size = (v: string) => (v === 'normal' ? undefined : val(v));
const field = (el: Element) => el.querySelector('input');
/** Hidden characters stay dots: a property shared with the other states would put its own text in their place. */
const texts = {
  placeholder: (el: Element) => (field(el)?.value ? null : field(el)),
  value: (el: Element) =>
    field(el)?.value && field(el)?.type === 'text' ? field(el) : null,
};
const word = (w: string) => (el: Element) => {
  const b = el.querySelector('.password-input-toggle');
  return b?.textContent === w ? b : null;
};
const stateOf = (p: any, el: Element) => {
  const i = field(el);
  return i?.disabled
    ? 'disabled'
    : p.isLoading
      ? 'loading'
      : p.isFocused
        ? 'focused'
        : p.isHovered
          ? 'hovered'
          : i?.type === 'text'
            ? 'visible'
            : i?.value
              ? 'filled'
              : 'default';
};
const pick = (v: Record<string, string>) => ({
  'aria-label': 'Password',
  color: val(v.color),
  placeholder: 'Your password',
  isHovered: v.state === 'hovered',
  isFocused: v.state === 'focused',
  disabled: v.state === 'disabled',
  isLoading: v.state === 'loading',
  defaultVisible: v.state === 'visible',
  defaultValue:
    v.state === 'filled' || v.state === 'visible' ? 'sunflower7' : undefined,
});
const base = {
  of: PasswordInput,
  at: '.control',
  root: (h: HTMLElement) => h.querySelector('.control'),
  width: 280,
  toVariant: (p: any, el: Element) => ({ state: stateOf(p, el) }),
  text: texts,
};
export default kit({
  name: 'PasswordInput',
  group: 'Form',
  sets: [
    {
      ...base,
      name: 'Form/PasswordInput',
      code: (v, p) => {
        const typed = v.state === 'filled' || v.state === 'visible';
        return {
          placeholder: typed ? undefined : p.text('placeholder'),
          defaultValue: v.state === 'visible' ? p.text('value') : undefined,
          value: v.state === 'filled' ? () => {} : undefined,
          onChange: v.state === 'filled' ? () => {} : undefined,
        };
      },
      description: 'A password with a button that shows what was typed.',
      axes: {
        color: C,
        size: ['normal', 'small', 'medium', 'large'],
        state: STATES,
      },
      render: v => (
        <PasswordInput
          {...pick(v)}
          iconLeftName="lock"
          size={size(v.size)}
          controlSize={size(v.size)}
        />
      ),
      show: { hasIconLeft: { sel: '.icon.is-left', def: false } },
      swap: { iconLeft: '.icon.is-left' },
      ownSvg: true,
      when: p => p.variant !== 'text',
    },
    {
      ...base,
      name: 'Form/PasswordInput/Text',
      code: (v, p) => {
        const typed = v.state === 'filled' || v.state === 'visible';
        return {
          placeholder: typed ? undefined : p.text('placeholder'),
          defaultValue: v.state === 'visible' ? p.text('value') : undefined,
          value: v.state === 'filled' ? () => {} : undefined,
          onChange: v.state === 'filled' ? () => {} : undefined,
          labels: {
            show: p.text('show', 'Show'),
            hide: p.text('hide', 'Hide'),
          },
        };
      },
      description:
        'The text variant: the words Show and Hide in place of the eye.',
      axes: { color: C, state: STATES },
      render: v => <PasswordInput {...pick(v)} variant="text" />,
      text: { ...texts, show: word('Show'), hide: word('Hide') },
      when: p => p.variant === 'text' && !p.size,
    },
  ],
  examples: [
    {
      title: 'Signing in',
      render: () => (
        <PasswordInput label="Password" defaultValue="sunflower7" />
      ),
    },
    {
      title: 'Choosing one',
      note: 'Show the rules before someone types, not after.',
      render: () => (
        <PasswordInput
          label="New password"
          autoComplete="new-password"
          placeholder="At least 12 characters"
          message="Three random words work well."
        />
      ),
    },
    {
      title: 'With words, and an error',
      render: () => (
        <PasswordInput
          label="Password"
          variant="text"
          color="danger"
          defaultVisible
          defaultValue="sunflower7"
          message="That is not the password for this account."
          messageColor="danger"
        />
      ),
    },
  ],
  docs: {
    summary: 'Takes a password, and lets people check what they typed.',
    anatomy: [
      [
        'input',
        'The field. Its text is the `placeholder` property, and the `value` property in the visible state.',
      ],
      [
        'toggle',
        'Shows or hides the password. An eye, or the words `show` and `hide` in the Text set.',
      ],
      ['icon', 'Optional, on the left. Turn it on with `hasIconLeft`.'],
    ],
    usage: [
      'Choose the set: PasswordInput with the eye, or Text with Show and Hide. In code that is the `variant` prop.',
      'The visible state shows the password and a crossed eye.',
      'Put a label above and help text below with Field, as in the examples.',
      'In code it hides the password again when the form is sent.',
    ],
    dos: [
      'Say the rules for a new password next to the field.',
      'Let people paste, so password managers work.',
    ],
    donts: [
      "Don't ask for the password twice. The button lets people check it.",
      "Don't take the button away, on a phone most of all.",
    ],
    states: [
      'hovered, focused and loading are the `isHovered`, `isFocused` and `isLoading` props. disabled is `disabled`.',
      'loading shows the spinner where the button was.',
      'filled shows dots, always ten of them. visible shows the password itself.',
    ],
    a11y: [
      'The eye button is named "Show password", and a screen reader says when it is pressed.',
      'The word button changes its name with its word.',
      'The button comes right after the field in the tab order, and Enter or Space turns it.',
      'With a message, the danger color also marks the field as invalid.',
    ],
  },
});
