import { Input } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
import { words } from './_field';
const field = (el: Element) =>
  el.matches('input') ? el : el.querySelector('input');
export default kit({
  name: 'Input',
  group: 'Form',
  sets: [
    {
      name: 'Form/Input',
      code: (v, p) => ({
        ...(v.state === 'filled'
          ? { placeholder: undefined, defaultValue: p.text('value') }
          : { placeholder: p.text('placeholder') }),
        iconRightName:
          v.state !== 'loading' && p.on('hasIconRight')
            ? p.icon('iconRight')
            : undefined,
      }),
      of: Input,
      axes: {
        color: ['default', ...COLORS],
        size: ['normal', 'small', 'medium', 'large'],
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
        <Input
          aria-label="Input"
          color={val(v.color)}
          size={v.size === 'normal' ? undefined : val(v.size)}
          controlSize={v.size === 'normal' ? undefined : val(v.size)}
          isHovered={v.state === 'hovered'}
          isFocused={v.state === 'focused'}
          disabled={v.state === 'disabled'}
          isLoading={v.state === 'loading'}
          iconLeftName="envelope"
          iconRightName={v.state === 'loading' ? undefined : 'check'}
          placeholder="you@example.com"
          defaultValue={v.state === 'filled' ? 'ana@example.com' : undefined}
        />
      ),
      // an input whose icons come from a Control around it stays plain layers: its own text would sit under them
      at: '.control, .input',
      when: (_, el) =>
        !el.matches(
          '.is-loading > *, .has-icons-left > .input, .has-icons-right > .input'
        ),
      root: h => h.querySelector('.control'),
      text: words(),
      show: {
        hasIconLeft: { sel: '.icon.is-left', def: false },
        hasIconRight: { sel: '.icon.is-right', def: false },
      },
      swap: { iconLeft: '.icon.is-left', iconRight: '.icon.is-right' },
      toVariant: (p, el) => ({
        state:
          p.disabled || field(el)?.disabled
            ? 'disabled'
            : p.isLoading
              ? 'loading'
              : p.isFocused
                ? 'focused'
                : p.isHovered
                  ? 'hovered'
                  : p.value || p.defaultValue
                    ? 'filled'
                    : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'With a label and help',
      render: () => (
        <Input
          label="Email"
          placeholder="you@example.com"
          message="We only use it to sign you in."
        />
      ),
    },
    {
      title: 'With an error',
      render: () => (
        <Input
          label="Username"
          color="danger"
          defaultValue="ana ruiz"
          message="Use letters and numbers only, with no spaces."
          messageColor="danger"
        />
      ),
    },
    {
      title: 'With icons',
      render: () => (
        <Input
          label="Search projects"
          iconLeftName="magnifying-glass"
          placeholder="Name or owner"
        />
      ),
    },
  ],
  docs: {
    summary: 'One line of text: a name, an email address, a search.',
    anatomy: [
      ['control', 'The box that holds the field and its icons.'],
      [
        'input',
        'The field. Its text is the `placeholder` property, and the `value` property in the filled state.',
      ],
      [
        'icon',
        'Optional, on either side. Turn it on with `hasIconLeft` or `hasIconRight`, and swap it with `iconLeft` or `iconRight`.',
      ],
    ],
    usage: [
      'Put a label above and help text below with Field, as in the examples. In code the `label` and `message` props draw both.',
      'For `isRounded`, bind the corner radius of the input layer to radius/rounded.',
      'The loading spinner takes the place of the right icon.',
    ],
    dos: [
      'Give every input a label that stays visible.',
      'Say how to fix an error, under the field.',
      'Match the width to the length of the answer.',
    ],
    donts: [
      "Don't use the placeholder as the label. It goes away as soon as someone types.",
      "Don't use color alone to mark an error. Add a message.",
    ],
    states: [
      'hovered, focused and loading are the `isHovered`, `isFocused` and `isLoading` props. disabled is `disabled`.',
      'filled shows typed text, in the darker text color.',
    ],
    a11y: [
      'The label names the input, and clicking it moves focus there.',
      'The message is read out when the input takes focus.',
      'With a message, the danger color also marks the input as invalid for screen readers.',
    ],
  },
});
