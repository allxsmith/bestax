import { Buttons, Icon, ToggleButton } from '@allxsmith/bestax-bulma';
import { kit, COLORS, type KitSet, type V } from 'kit';
const body = (
  <>
    <Icon name="star" />
    <span>Toggle</span>
  </>
);
const words = (el: Element) => !!el.textContent?.trim();
const set = (
  name: string,
  description: string,
  when: KitSet['when'],
  body: JSX.Element,
  rest: Partial<KitSet>
): KitSet => ({
  name: 'Elements/ToggleButton/' + name,
  of: ToggleButton,
  when,
  description,
  axes: {
    color: ['link', ...COLORS.filter(c => c !== 'link')],
    pressed: [false, true],
    size: ['normal', 'small', 'medium', 'large'],
    state: ['default', 'hovered', 'focused', 'active', 'disabled', 'loading'],
  },
  cols: 'state',
  render: (v: V) => (
    <ToggleButton
      aria-label={name === 'Icon' ? 'Favorite' : undefined}
      color={v.color as 'link'}
      pressed={v.pressed === 'true'}
      size={v.size as 'small'}
      isHovered={v.state === 'hovered'}
      isFocused={v.state === 'focused'}
      isDisabled={v.state === 'disabled'}
      isLoading={v.state === 'loading'}
    >
      {body}
    </ToggleButton>
  ),
  force: v => ({ ':root': v.state === 'active' ? ['active'] : [] }),
  toVariant: (p, el) => ({
    pressed: String(el.getAttribute('aria-pressed') === 'true'),
    color: p.color ?? 'link',
  }),
  ...rest,
});
export default kit({
  name: 'ToggleButton',
  group: 'Elements',
  sets: [
    set(
      'Text',
      'A button with a label that stays pressed until it is pressed again.',
      (p, el) => words(el),
      body,
      {
        text: {
          children: el =>
            el.querySelector(':scope > span:not(.icon)') ??
            (el.children.length ? null : el),
        },
        show: { hasIconLeft: { sel: '.icon:first-child', def: false } },
        swap: { iconLeft: '.icon:first-child' },
      }
    ),
    set(
      'Icon',
      'A toggle with only an icon, for toolbars.',
      (p, el) => !words(el),
      <Icon name="star" />,
      { swap: { icon: '.icon' }, code: () => ({ 'aria-label': 'Favorite' }) }
    ),
  ],
  examples: [
    {
      title: 'Text style',
      note: 'Each one turns on and off on its own.',
      render: () => (
        <Buttons hasAddons role="group" aria-label="Text style">
          <ToggleButton aria-label="Bold" defaultPressed>
            <Icon name="bold" />
          </ToggleButton>
          <ToggleButton aria-label="Italic">
            <Icon name="italic" />
          </ToggleButton>
          <ToggleButton aria-label="Underline" defaultPressed>
            <Icon name="underline" />
          </ToggleButton>
          <ToggleButton aria-label="Strikethrough">
            <Icon name="strikethrough" />
          </ToggleButton>
        </Buttons>
      ),
    },
    {
      title: 'Filters',
      render: () => (
        <Buttons role="group" aria-label="Filters">
          <ToggleButton defaultPressed>In stock</ToggleButton>
          <ToggleButton>On sale</ToggleButton>
          <ToggleButton defaultPressed>Free delivery</ToggleButton>
        </Buttons>
      ),
    },
    {
      title: 'In a call',
      render: () => (
        <Buttons>
          <ToggleButton color="danger" defaultPressed>
            <Icon name="microphone" />
            <span>Mute</span>
          </ToggleButton>
          <ToggleButton color="danger">
            <Icon name="video" />
            <span>Stop video</span>
          </ToggleButton>
        </Buttons>
      ),
    },
  ],
  docs: {
    summary:
      'A button that stays pressed until you press it again, such as Bold or Mute.',
    anatomy: [
      [
        'button',
        'A plain Button while it is off. It fills with `color` while it is on.',
      ],
      [
        'icon',
        'Optional. Turn it on with `hasIconLeft`, or use the Icon set for an icon alone.',
      ],
      ['label', 'The `children` property.'],
    ],
    usage: [
      '`pressed` is the on state.',
      '`color` shows only while it is pressed. The default is link.',
      'Put toggles that belong together in Buttons, joined with `hasAddons` for a toolbar.',
      'For `isRounded`, bind the corner radius of the instance to radius/rounded.',
    ],
    dos: [
      'Keep the label the same in both states. Mute stays Mute.',
      'Use it for things that change at once.',
    ],
    donts: [
      "Don't use it for a setting saved with a form. Use Checkbox or Switch.",
      "Don't use it where only one of the set can be on. Use SegmentedControl.",
    ],
    states: [
      '`pressed` true and false each have default, hovered, focused, active, disabled and loading.',
      'A loading toggle holds its state until the work is done.',
    ],
    a11y: [
      'A screen reader says toggle button, and whether it is pressed.',
      'With only an icon, it needs an `aria-label` that stays the same when it is pressed.',
      'The pressed fill is a change in lightness and not only in hue, so it is easy to see.',
    ],
    props: ['pressed', 'defaultPressed', 'color', 'isLoading', 'children'],
  },
});
