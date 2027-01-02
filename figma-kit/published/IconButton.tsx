import { Buttons, IconButton, Notification } from '@allxsmith/bestax-bulma';
import { kit, state, val, COLORS, type KitSet, type V } from 'kit';
const all = ['default', ...COLORS, 'white', 'light', 'dark', 'black'] as const;
const sizes = ['normal', 'small', 'medium', 'large'] as const;
const states = [
  'default',
  'hovered',
  'focused',
  'active',
  'disabled',
  'loading',
] as const;
const plain = (p: any) => !['text', 'ghost'].includes(p.color) && !p.isStatic;
const set = (
  name: string,
  description: string,
  axes: KitSet['axes'],
  when: (p: any) => boolean,
  extra: (v: V) => object
): KitSet => ({
  name: 'Elements/IconButton/' + name,
  of: IconButton,
  when,
  description,
  axes: { ...axes, size: sizes, state: states },
  cols: 'state',
  render: v => (
    <IconButton
      icon="star"
      aria-label="Favorite"
      color={val(v.color)}
      size={v.size as 'small'}
      isRounded={v.isRounded === 'true'}
      {...state(v.state)}
      {...extra(v)}
    />
  ),
  swap: { icon: '.icon' },
});
const round = [false, true] as const;
export default kit({
  name: 'IconButton',
  group: 'Elements',
  sets: [
    set(
      'Solid',
      'The filled icon button, square at every size.',
      { color: all },
      p =>
        plain(p) &&
        !p.isLight &&
        !p.isOutlined &&
        !p.isInverted &&
        !p.isRounded,
      () => ({})
    ),
    set(
      'Rounded',
      'The filled icon button as a circle, `isRounded`.',
      { color: all },
      p =>
        plain(p) && !p.isLight && !p.isOutlined && !p.isInverted && p.isRounded,
      () => ({ isRounded: true })
    ),
    set(
      'Light',
      'The soft-tinted icon button, `isLight`.',
      { color: COLORS, isRounded: round },
      p => plain(p) && p.isLight && !p.isOutlined && !p.isInverted,
      () => ({ isLight: true })
    ),
    set(
      'Outlined',
      'The bordered icon button, `isOutlined`, that fills in on hover.',
      { color: COLORS, isRounded: round },
      p => plain(p) && p.isOutlined && !p.isInverted,
      () => ({ isOutlined: true })
    ),
    set(
      'Inverted',
      'The inverted icon button, `isInverted`, for colored backgrounds.',
      { color: COLORS, isRounded: round },
      p => plain(p) && p.isInverted,
      () => ({ isInverted: true })
    ),
    set(
      'Text',
      'Icon buttons with no fill: `color="text"` and `color="ghost"`.',
      { color: ['text', 'ghost'], isRounded: round },
      p => ['text', 'ghost'].includes(p.color),
      () => ({})
    ),
  ],
  examples: [
    {
      title: 'Row actions',
      note: 'Quiet icon buttons at the end of a table row or a list item.',
      render: () => (
        <Buttons>
          <IconButton color="text" icon="pen" aria-label="Edit invoice" />
          <IconButton color="text" icon="copy" aria-label="Duplicate invoice" />
          <IconButton color="text" icon="trash" aria-label="Delete invoice" />
        </Buttons>
      ),
    },
    {
      title: 'Player controls',
      note: 'Circles with one filled button for the main action.',
      render: () => (
        <Buttons>
          <IconButton isRounded icon="backward" aria-label="Previous track" />
          <IconButton isRounded color="primary" icon="play" aria-label="Play" />
          <IconButton isRounded icon="forward" aria-label="Next track" />
        </Buttons>
      ),
    },
    {
      title: 'On a color',
      render: () => (
        <Notification color="link">
          <Buttons>
            <IconButton
              color="link"
              isInverted
              icon="download"
              aria-label="Download report"
            />
            <IconButton
              color="link"
              isInverted
              icon="share-nodes"
              aria-label="Share report"
            />
          </Buttons>
        </Notification>
      ),
    },
  ],
  docs: {
    summary:
      'A button that shows only an icon. It always has a name, for the people who cannot see the icon.',
    anatomy: [
      [
        'button',
        'A square box the height of a Button of the same size, or a circle with `isRounded`.',
      ],
      ['icon', 'The glyph. Swap it with the `icon` property.'],
    ],
    usage: [
      'Choose the set by style: Solid, Rounded, Light, Outlined, Inverted or Text. In code these are the `isRounded`, `isLight`, `isOutlined` and `isInverted` props.',
      'Write the name of the action next to the design, such as Delete invoice. It becomes the `aria-label`.',
      'Put a Tooltip around it when the icon alone may not be clear.',
      'For a switch that stays on, use ToggleButton.',
    ],
    dos: [
      'Use icons people know: a pen for edit, a bin for delete, a cross for close.',
      'Name the action, not the picture: Delete, not Bin.',
    ],
    donts: [
      "Don't use an icon alone for an action people rarely see. Use a Button with a label.",
      "Don't put text inside it. A button with text is a Button.",
    ],
    states: [
      'hovered, focused, active, disabled and loading are the `isHovered`, `isFocused`, `isActive`, `isDisabled` and `isLoading` props.',
      'A loading icon button keeps its size and hides the icon behind the spinner.',
    ],
    a11y: [
      'The name is required: `aria-label`, or `aria-labelledby` in its place.',
      'The smallest size is 30 by 30 pixels, above the 24 by 24 that WCAG 2.5.8 asks for.',
      'A Tooltip around it is a description. Give it something to add, not the name again.',
    ],
    props: [
      'icon',
      'color',
      'size',
      'isRounded',
      'isLight',
      'isOutlined',
      'isInverted',
      'isHovered',
      'isFocused',
      'isActive',
      'isDisabled',
      'isLoading',
    ],
  },
});
