import {
  HoverCard,
  Avatar,
  Button,
  Link,
  Paragraph,
  Tag,
  Tags,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { wrap } from './_wrap';
const A = Avatar as any;
/** The trigger has no element of its own in React, so it gets one here. */
const trigger = (el: Element) => wrap(el, 'trigger', '.hover-card-content');
/** A panel that would leave the window lines up with the other edge of its trigger, so there is room on the left while it is measured. */
const Room = ({ children }: any) => (
  <div style={{ paddingLeft: 400 }}>{children}</div>
);
const Person = () => (
  <div style={{ width: 260, display: 'flex', gap: 12 }}>
    <A initials="AR" alt="" color="primary" />
    <div>
      <strong>Ana Ruiz</strong>
      <p style={{ fontSize: 14 }}>
        Design lead, in the product team since 2021.
      </p>
    </div>
  </div>
);
export default kit({
  name: 'HoverCard',
  group: 'Components',
  sets: [
    {
      name: 'Components/HoverCard',
      of: HoverCard,
      root: h => h.querySelector('.hover-card'),
      when: (_, el) => !!el.querySelector(':scope > .hover-card-content'),
      gap: 220,
      pad: 250,
      description:
        'A link or button and the card that previews what is behind it. The card hangs over whatever is next to it, as it does in the browser.',
      cols: 'position',
      axes: {
        open: ['false', 'true'],
        position: ['bottom-left', 'top-right', 'top-left', 'bottom-right'],
      },
      render: v => (
        <Room>
          <HoverCard
            trigger={<Button>Ana Ruiz</Button>}
            defaultOpen={v.open === 'true'}
            position={v.position as 'top-left'}
          >
            <Person />
          </HoverCard>
        </Room>
      ),
      slots: { trigger, children: '.hover-card-content' },
      toVariant: p => ({ open: 'true', position: p.position ?? 'bottom-left' }),
    },
  ],
  examples: [
    {
      title: 'Who is this',
      render: () => (
        <div style={{ minHeight: 140 }}>
          <HoverCard defaultOpen trigger={<Link href="#">Ana Ruiz</Link>}>
            <Person />
          </HoverCard>
        </div>
      ),
    },
    {
      title: 'What is behind a link',
      render: () => (
        <div style={{ minHeight: 170 }}>
          <HoverCard defaultOpen trigger={<Button>Spring campaign</Button>}>
            <div style={{ width: 260 }}>
              <strong>Spring campaign</strong>
              <Paragraph mb="3">12 tasks, due on March 20.</Paragraph>
              <Tags>
                <Tag>Marketing</Tag>
                <Tag color="success" isLight>
                  On track
                </Tag>
              </Tags>
            </div>
          </HoverCard>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A card that previews what is behind a link or a button while people point at it.',
    anatomy: [
      ['trigger', 'The link or button. It sits in the `trigger` slot.'],
      [
        'card',
        'The box with the preview, in the `children` slot. It is at least 192 pixels wide and at most 320.',
      ],
    ],
    usage: [
      'Edit the `children` slot for the preview. It has 16 pixels of padding.',
      '`position` is the corner it lines up with. In code, auto picks a side with room.',
      'In code it opens after 600 milliseconds and closes 300 after people leave. `openDelay` and `closeDelay` change that.',
      'In Figma the card is placed for a trigger 40 pixels high, such as a button. Under a text link it stands 16 pixels lower than in the browser.',
      'For a few words, use Tooltip. For controls, use Popover.',
    ],
    dos: [
      'Show what helps people decide if they want to follow the link.',
      'Keep everything in it on the page behind the link too.',
    ],
    donts: [
      "Don't put a form in it.",
      "Don't rely on it on a phone. Touch screens do not open it by default.",
    ],
    states: ['It is open or closed. `open` is the prop.'],
    a11y: [
      'Keyboard focus opens it, as pointing at it does.',
      'The pointer can move onto the card, and Escape closes it.',
      'Nothing moves focus when it opens. Tab goes from the trigger into its links.',
    ],
    props: [
      'trigger',
      'open',
      'position',
      'openDelay',
      'closeDelay',
      'openOnTap',
    ],
  },
});
