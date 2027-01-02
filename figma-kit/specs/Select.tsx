import { Select } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
export default kit({
  name: 'Select',
  group: 'Form',
  sets: [
    {
      name: 'Form/Select',
      code: (_v, p) => ({ children: <option>{p.text('value')}</option> }),
      of: Select,
      axes: {
        color: ['default', ...COLORS],
        size: ['normal', 'small', 'medium', 'large'],
        state: ['default', 'hovered', 'focused', 'disabled', 'loading'],
      },
      render: v => (
        <Select
          aria-label="Select"
          color={val(v.color)}
          size={v.size === 'normal' ? undefined : val(v.size)}
          controlSize={v.size === 'normal' ? undefined : val(v.size)}
          isHovered={v.state === 'hovered'}
          isFocused={v.state === 'focused'}
          disabled={v.state === 'disabled'}
          isLoading={v.state === 'loading'}
          iconLeftName="globe"
        >
          <option>Choose one</option>
        </Select>
      ),
      at: '.control, .select',
      when: (_, el) => !el.matches('.has-icons-left > .select'),
      root: h => h.querySelector('.control'),
      act: h =>
        h.querySelectorAll<HTMLElement>('.select, select').forEach(e => {
          e.dataset.kitFill = '';
        }), // wider, as `isFullwidth` makes it
      text: { value: el => el.querySelector('select') },
      show: { hasIconLeft: { sel: '.icon.is-left', def: false } },
      swap: { iconLeft: '.icon.is-left' },
      toVariant: (p, el) =>
        p.disabled || el.querySelector('select')?.disabled
          ? { state: 'disabled' }
          : {},
    },
  ],
  examples: [
    {
      title: 'With a label',
      render: () => (
        <Select label="Country" message="Where we ship your order.">
          <option>Canada</option>
        </Select>
      ),
    },
    {
      title: 'With an icon',
      render: () => (
        <Select label="Language" iconLeftName="globe">
          <option>English</option>
        </Select>
      ),
    },
  ],
  docs: {
    summary: 'Picks one option from a list the browser draws.',
    anatomy: [
      ['control', 'The box that holds the field and its icon.'],
      [
        'select',
        'The field. Its text is the `value` property, the chosen option.',
      ],
      [
        'arrow',
        'The chevron at the end. The loading state turns it into a spinner.',
      ],
      [
        'icon',
        'Optional, at the start. Turn it on with `hasIconLeft` and swap it with `iconLeft`.',
      ],
    ],
    usage: [
      'The open list is drawn by the browser and the system, so the kit has no open variant. Use Combobox or Autocomplete when you need to design the list.',
      'For `isFullwidth`, set the instance to fill its container.',
      'For `isRounded`, bind the corner radius of the select layer to radius/rounded.',
    ],
    dos: [
      'Use it for five options or more that people already know.',
      'Put the most likely option first, or sort by name.',
    ],
    donts: [
      "Don't use it for two or three options. Radios show them all at once.",
      "Don't use it for long lists people need to search. Use Autocomplete.",
    ],
    states: [
      'hovered, focused and loading are the `isHovered`, `isFocused` and `isLoading` props. disabled is `disabled`.',
    ],
    a11y: [
      'The label names the field, and clicking it moves focus there.',
      'It opens and moves with the keyboard as the browser does it.',
      'The message is read out when the field takes focus.',
    ],
  },
});
