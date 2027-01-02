import { Button, Buttons, Icon } from '@allxsmith/bestax-bulma';
import { kit, state, val, COLORS, type KitSet, type V } from 'kit';
const all = ['default', ...COLORS, 'white', 'light', 'dark', 'black'] as const;
const body = (
  <>
    <Icon name="star" />
    <span>Button</span>
    <Icon name="arrow-right" />
  </>
);
const set = (
  name: string,
  description: string,
  colors: readonly string[],
  when: (p: any) => boolean,
  extra: (v: V) => object,
  sizes = ['normal', 'small', 'medium', 'large']
): KitSet => ({
  name: 'Elements/Button/' + name,
  of: Button,
  when: (p, el) => when(p) && !!el.textContent?.trim(),
  description,
  axes: {
    color: colors,
    size: sizes,
    state: ['default', 'hovered', 'focused', 'active', 'disabled', 'loading'],
  },
  cols: 'state',
  render: v => (
    <Button
      color={val(v.color)}
      size={v.size as 'small'}
      {...state(v.state)}
      {...extra(v)}
    >
      {body}
    </Button>
  ),
  text: {
    children: el =>
      el.querySelector(':scope > span:not(.icon)') ??
      (el.children.length ? null : el),
  },
  show: {
    hasIconLeft: { sel: '.icon:first-child', def: false },
    hasIconRight: { sel: '.icon:last-child:not(:first-child)', def: false },
  },
  swap: {
    iconLeft: '.icon:first-child',
    iconRight: '.icon:last-child:not(:first-child)',
  },
  // Buttons sizes its buttons from outside
  toVariant: (p, el) =>
    p.size
      ? {}
      : {
          size:
            ['small', 'medium', 'large'].find(s =>
              el.closest('.buttons.are-' + s)
            ) ?? 'normal',
        },
});
const plain = (p: any) => !['text', 'ghost'].includes(p.color) && !p.isStatic;
export default kit({
  name: 'Button',
  group: 'Elements',
  sets: [
    set(
      'Solid',
      'The filled button. One solid button in a group marks the main action.',
      all,
      p => plain(p) && !p.isLight && !p.isOutlined && !p.isInverted,
      () => ({})
    ),
    set(
      'Light',
      'The soft-tinted button, `isLight`, for secondary actions.',
      COLORS,
      p => plain(p) && p.isLight && !p.isOutlined && !p.isInverted,
      () => ({ isLight: true })
    ),
    set(
      'Outlined',
      'The bordered button, `isOutlined`, that fills in on hover.',
      COLORS,
      p => plain(p) && p.isOutlined && !p.isInverted,
      () => ({ isOutlined: true })
    ),
    set(
      'Inverted',
      'The inverted button, `isInverted`, for colored backgrounds.',
      COLORS,
      p => plain(p) && p.isInverted,
      () => ({ isInverted: true })
    ),
    set(
      'Text',
      'Buttons with no fill: `color="text"` and `color="ghost"`.',
      ['text', 'ghost'],
      p => ['text', 'ghost'].includes(p.color),
      () => ({})
    ),
  ],
  examples: [
    {
      title: 'Form actions',
      note: 'One solid button for the main action, a light or plain one beside it.',
      render: () => (
        <Buttons>
          <Button color="primary">Save changes</Button>
          <Button isLight color="primary">
            Save draft
          </Button>
          <Button>Cancel</Button>
        </Buttons>
      ),
    },
    {
      title: 'With icons',
      render: () => (
        <Buttons>
          <Button color="link">
            <Icon name="download" />
            <span>Download</span>
          </Button>
          <Button isOutlined color="danger">
            <Icon name="trash" />
            <span>Delete</span>
          </Button>
        </Buttons>
      ),
    },
    {
      title: 'Sizes',
      render: () => (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Button size="small" color="primary">
            Small
          </Button>
          <Button color="primary">Normal</Button>
          <Button size="medium" color="primary">
            Medium
          </Button>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'Starts an action: save, send, delete. Built in every Bulma color, size and state.',
    anatomy: [
      [
        'button',
        'The clickable box. Its padding, border and corner radius come from the Dimensions variables.',
      ],
      [
        'icon',
        'Optional, on either side. Turn it on with `hasIconLeft` or `hasIconRight` and swap it with `iconLeft` or `iconRight`.',
      ],
      ['label', 'The `children` property.'],
    ],
    usage: [
      'Choose the set by style: Solid, Light, Outlined, Inverted or Text. In code these are the `isLight`, `isOutlined` and `isInverted` props.',
      'For `isRounded`, bind the corner radius of the instance to radius/rounded.',
      'For `isFullWidth`, set the instance to fill its container.',
    ],
    dos: [
      'Start the label with a verb that says what happens.',
      'Use one solid color button per view for the main action.',
      'Use danger for actions that delete or cannot be undone.',
    ],
    donts: [
      "Don't use a button to go to another page. Use Link.",
      "Don't put two solid color buttons side by side.",
    ],
    states: [
      'hovered, focused, active, disabled and loading are the `isHovered`, `isFocused`, `isActive`, `isDisabled` and `isLoading` props.',
      'A loading button keeps its width and hides its label behind the spinner.',
    ],
    a11y: [
      'A button with only an icon needs a name. Use IconButton, which requires one.',
      'The focus ring shows on keyboard focus and is part of the focused variant.',
    ],
    props: [
      'color',
      'size',
      'isLight',
      'isOutlined',
      'isInverted',
      'isRounded',
      'isFullWidth',
      'isHovered',
      'isFocused',
      'isActive',
      'isDisabled',
      'isLoading',
      'isStatic',
      'children',
    ],
  },
});
