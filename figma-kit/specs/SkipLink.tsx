import { SkipLink, Navbar, Title, Paragraph } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import type { CSSProperties } from 'react';
/** The look it has with focus, since a picture of a page can't hold focus. */
const shown: CSSProperties = {
  position: 'absolute',
  insetBlockStart: 8,
  insetInlineStart: 8,
  zIndex: 50,
  width: 'max-content',
  height: 'auto',
  margin: 0,
  padding: '0.5em 1em',
  overflow: 'visible',
  clip: 'auto',
  clipPath: 'none',
  whiteSpace: 'nowrap',
  borderRadius: 'var(--bulma-radius)',
  background: 'var(--bulma-scheme-main)',
  color: 'var(--bulma-link-text)',
  boxShadow: 'var(--bulma-shadow)',
  outline:
    '2px solid hsl(var(--bulma-link-h), var(--bulma-link-s), var(--bulma-link-l))',
  outlineOffset: 2,
};
export default kit({
  name: 'SkipLink',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/SkipLink',
      of: SkipLink,
      when: (p, el) => el.getBoundingClientRect().width > 2,
      description:
        'A link for keyboard users that jumps past the menu. It shows only while it has focus.',
      gap: 40,
      axes: { state: ['focused', 'hovered', 'active'] },
      render: () => (
        <SkipLink
          style={{
            position: 'static',
            display: 'inline-block',
            width: 'max-content',
            maxInlineSize: 'none',
          }}
        >
          <span>Skip to main content</span>
        </SkipLink>
      ),
      force: v => ({
        ':root': [
          'focus',
          'focus-visible',
          ...(v.state === 'hovered'
            ? ['hover']
            : v.state === 'active'
              ? ['hover', 'active']
              : []),
        ],
      }),
      text: { children: el => el.querySelector('span') ?? el },
      toVariant: () => ({ state: 'focused' }),
    },
  ],
  examples: [
    {
      title: 'Over the top of a page',
      note: 'The first press of Tab shows it above the navbar.',
      width: 720,
      render: () => (
        <div style={{ position: 'relative' }}>
          <SkipLink style={shown} />
          <Navbar>
            <Navbar.Brand>
              <Navbar.Item href="#">Harbor</Navbar.Item>
            </Navbar.Brand>
            <Navbar.Menu>
              <Navbar.End>
                <Navbar.Item href="#">Products</Navbar.Item>
                <Navbar.Item href="#">Pricing</Navbar.Item>
                <Navbar.Item href="#">Help</Navbar.Item>
              </Navbar.End>
            </Navbar.Menu>
          </Navbar>
          <div style={{ padding: 24 }}>
            <Title size="4" mb="2">
              Boats for the weekend
            </Title>
            <Paragraph>Pick a harbor and a day. We do the rest.</Paragraph>
          </div>
        </div>
      ),
    },
    {
      title: 'Another target',
      note: 'A page with filters can skip to the results.',
      render: () => (
        <div style={{ position: 'relative', width: 155, height: 56 }}>
          <SkipLink href="#results" style={shown}>
            Skip to results
          </SkipLink>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'The first link on a page. It lets keyboard users jump past the menu to the content.',
    anatomy: [
      ['text', 'The `children` property. It says where the link goes.'],
      [
        'surface',
        'The page color, a shadow and round corners, so it reads over anything.',
      ],
      ['focus-ring', 'Always there, since the link only shows with focus.'],
    ],
    usage: [
      'Place it at the top start corner of a page, 8 pixels from both edges, above the navbar.',
      'Leave it out of most screens. Show it in the screen that explains keyboard use.',
      'The text is "Skip to main content" unless you change it.',
    ],
    dos: ['Put one on every page that starts with a menu.'],
    donts: [
      "Don't make it always visible.",
      "Don't give it another place or a fixed color.",
    ],
    states: [
      'Without focus it is not visible at all.',
      'focused is how it looks after the first press of Tab.',
      'hovered looks the same as focused.',
      '`active`, while it is pressed, has a ring of 1 pixel instead of 2.',
    ],
    a11y: [
      'It has to be the first thing the Tab key reaches.',
      'Screen readers find it even while it is not visible.',
      'It helps a page meet WCAG 2.4.1, Bypass Blocks.',
    ],
  },
});
