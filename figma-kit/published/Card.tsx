import {
  Card,
  CardHeaderIcon,
  Button,
  Icon,
  Tag,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
export default kit({
  name: 'Card',
  group: 'Components',
  sets: [
    {
      name: 'Components/Card',
      code: (_v, p) => ({ image: p.on('hasImage') ? () => {} : undefined }),
      of: Card,
      axes: { hasShadow: ['true', 'false'] },
      width: 360,
      render: v => (
        <Card
          hasShadow={v.hasShadow === 'true'}
          header="Autumn walks"
          headerIcon={
            <CardHeaderIcon>
              <Icon name="angle-down" />
            </CardHeaderIcon>
          }
          footer={['Save', 'Edit', 'Delete']}
          image={
            <div
              style={{
                height: 180,
                background: 'var(--bulma-background-active)',
              }}
            />
          }
        >
          Six easy routes along the river, all under two hours.
        </Card>
      ),
      text: { header: '.card-header-title' },
      show: {
        hasHeader: '.card-header',
        hasHeaderIcon: '.card-header-icon',
        hasImage: { sel: '.card-image', def: false },
        hasFooter: '.card-footer',
      },
      slots: { children: '.card-content', footer: '.card-footer' },
    },
  ],
  examples: [
    {
      title: 'Project',
      note: 'The Tag and the text sit in the children slot.',
      render: () => (
        <Card header="Apollo" footer={['Open', 'Share']}>
          <Tag color="success" isSoft>
            Active
          </Tag>
          <p style={{ marginTop: 12 }}>
            Six people are working on this project. The next milestone is on
            Friday.
          </p>
        </Card>
      ),
    },
    {
      title: 'Only content',
      render: () => (
        <Card>
          <p style={{ fontWeight: 600 }}>3 of 5 seats used</p>
          <p style={{ marginTop: 8 }}>
            Invite two more people before your plan renews.
          </p>
        </Card>
      ),
    },
  ],
  docs: {
    summary:
      'A box that groups one subject: a title, an image, some content and its actions.',
    anatomy: [
      [
        'card-header',
        'The title and an optional icon. Turn it on with `hasHeader` and `hasHeaderIcon`.',
      ],
      [
        'card-image',
        'A picture across the full width. Turn it on with `hasImage`.',
      ],
      ['card-content', 'The `children` slot. Put anything here.'],
      [
        'card-footer',
        'Up to three actions of equal width, in the `footer` slot. Turn it on with `hasFooter`.',
      ],
    ],
    usage: [
      'Replace what is in a slot with your own content, and the card grows with it.',
      'Lay out several cards in Columns or Grid so they line up.',
    ],
    dos: [
      'Keep one subject per card.',
      'Use the same parts in every card of a group.',
    ],
    donts: [
      "Don't put a card inside a card.",
      "Don't use a card to box a whole page section. Use Box or Section.",
    ],
    states: [
      'A card has no states of its own. Its buttons and links have theirs.',
    ],
    a11y: [
      'Say what a picture shows in its alt text, or leave it empty when it is decoration.',
      'A card header is text, not a heading, so add a Title inside when the page outline needs one.',
    ],
  },
});
