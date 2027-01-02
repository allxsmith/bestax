import { Button, Buttons, Icon, LinkButton } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type KitSet } from 'kit';
const body = (
  <>
    <Icon name="star" />
    <span>Link button</span>
    <Icon name="arrow-right" />
  </>
);
const pseudo: Record<string, string[]> = {
  hovered: ['hover'],
  focused: ['focus', 'focus-visible'],
  active: ['hover', 'active'],
};
const set = (
  name: string,
  variant: 'text' | 'ghost' | 'underline',
  description: string
): KitSet => ({
  name: 'Elements/LinkButton/' + name,
  of: LinkButton,
  when: p => (p.variant ?? 'text') === variant,
  description,
  axes: {
    color: ['default', ...COLORS, 'white', 'light', 'dark', 'black'],
    size: ['normal', 'small', 'medium', 'large'],
    state: ['default', 'hovered', 'focused', 'active', 'disabled', 'loading'],
  },
  cols: 'state',
  render: v => (
    <LinkButton
      variant={variant}
      color={val(v.color)}
      size={v.size as 'small'}
      isDisabled={v.state === 'disabled'}
      isLoading={v.state === 'loading'}
    >
      {body}
    </LinkButton>
  ),
  force: v => ({ ':root': pseudo[v.state] ?? [] }),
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
});
export default kit({
  name: 'LinkButton',
  group: 'Elements',
  sets: [
    set(
      'Text',
      'text',
      'The default link button: a word that gets a soft background on hover.'
    ),
    set(
      'Ghost',
      'ghost',
      'The ghost link button, `variant="ghost"`: no background in any state.'
    ),
    set(
      'Underline',
      'underline',
      'The underline link button, `variant="underline"`: the line appears on hover and focus.'
    ),
  ],
  examples: [
    {
      title: 'A quiet second action',
      note: 'Beside a solid button, for the way out.',
      render: () => (
        <Buttons>
          <Button color="primary">Publish post</Button>
          <LinkButton>Save as draft</LinkButton>
        </Buttons>
      ),
    },
    {
      title: 'Below a form',
      render: () => (
        <div>
          <p>We sent a code to your phone.</p>
          <Buttons mt="2">
            <LinkButton variant="underline" color="link">
              Send a new code
            </LinkButton>
            <LinkButton variant="underline" color="link">
              Use email instead
            </LinkButton>
          </Buttons>
        </div>
      ),
    },
    {
      title: 'Remove',
      note: 'Danger for an action that deletes, when a solid red button would shout.',
      render: () => (
        <Buttons>
          <LinkButton color="danger">
            <Icon name="trash" />
            <span>Remove from cart</span>
          </LinkButton>
        </Buttons>
      ),
    },
  ],
  docs: {
    summary: 'A button that looks like text, for the actions that matter less.',
    anatomy: [
      [
        'button',
        'The clickable box. It has the height and padding of a Button, with no border.',
      ],
      [
        'icon',
        'Optional, on either side. Turn it on with `hasIconLeft` or `hasIconRight`.',
      ],
      ['label', 'The `children` property.'],
    ],
    usage: [
      'Choose the set by `variant`: Text, Ghost or Underline.',
      'Use it for the less important action beside a Button, such as Cancel, Skip or Undo.',
      'To go to another page, use Link. In code, `as` can also make a LinkButton a link.',
    ],
    dos: ['Start the label with a verb.', 'Use one variant across a product.'],
    donts: [
      "Don't use it for the main action of a page.",
      "Don't put it inside a sentence. Its padding opens gaps in the line.",
    ],
    states: [
      'hovered, focused and active are drawn as the pointer and the keyboard show them.',
      'disabled and loading are the `isDisabled` and `isLoading` props.',
      'The Underline variant shows its line on hover and on focus.',
    ],
    a11y: [
      'It is a real button, so Enter and Space press it and a screen reader says button. With `as` set to a link, it is read as a link.',
      'While it loads it keeps focus and ignores presses.',
      'With only an icon inside, it needs an `aria-label`.',
    ],
    props: ['variant', 'color', 'size', 'isDisabled', 'isLoading', 'children'],
  },
});
