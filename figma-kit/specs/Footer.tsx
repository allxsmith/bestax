import {
  Column,
  Columns,
  Container,
  Footer,
  Link,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const Ph = ({ children, h = 64 }: { children: string; h?: number }) => (
  <div
    data-kit-name="placeholder"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: h,
      border: '1px dashed var(--bulma-border)',
      borderRadius: 6,
      fontSize: 12,
      color: 'var(--bulma-text-weak)',
    }}
  >
    {children}
  </div>
);
const list = (title: string, links: string[]) => (
  <Column>
    <Title as="h3" size="6">
      {title}
    </Title>
    {links.map((l, i) => (
      <p key={l} style={{ marginBottom: i < links.length - 1 ? 8 : 0 }}>
        <Link href="#">{l}</Link>
      </p>
    ))}
  </Column>
);
export default kit({
  name: 'Footer',
  group: 'Layout',
  sets: [
    {
      name: 'Layout/Footer',
      of: Footer,
      width: 1440,
      description:
        'The band at the end of a page. Drop columns of links, a logo or the small print in the slot.',
      render: () => (
        <Footer>
          <div
            data-slot=""
            data-kit-name="children"
            style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
          >
            <Ph>Block</Ph>
            <Ph>Block</Ph>
          </div>
        </Footer>
      ),
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
      when: (p, el) =>
        !p.bgColor && !p.color && !/(^| )p[trblxy]?-/.test(el.className),
    },
  ],
  examples: [
    {
      title: 'Links in columns',
      width: 1000,
      render: () => (
        <Footer>
          <Container>
            <Columns mt="0">
              {list('Product', ['Features', 'Pricing', 'Changelog'])}
              {list('Company', ['About', 'Careers', 'Press'])}
              {list('Help', ['Guides', 'Status', 'Contact'])}
            </Columns>
            <p style={{ marginTop: 24, color: 'var(--bulma-text-weak)' }}>
              Fernhill, 12 Mill Lane. All prices include tax.
            </p>
          </Container>
        </Footer>
      ),
    },
    {
      title: 'One line',
      width: 1000,
      note: 'For an app, a centered line is enough.',
      render: () => (
        <Footer>
          <p style={{ textAlign: 'center' }}>
            <strong>Fernhill</strong> is made by a small team in the north.
            Version 4.2.
          </p>
        </Footer>
      ),
    },
  ],
  docs: {
    summary:
      'The last band of a page, for links, contact details and the small print.',
    anatomy: [
      [
        'footer',
        'The band. It has 48 pixels above, 96 below and 24 on each side. Set it to fill the width of the page.',
      ],
      [
        'children',
        'The slot. A Container in it keeps the content in line with the page.',
      ],
    ],
    usage: [
      'Put it last on the page, at full width. The fill is scheme/main-bis, a step away from the page.',
      'For another fill or text color, change it on the instance. In code that is `bgColor` and `textColor`.',
      'In phone frames set it to the width of the frame, and stack what is in it.',
    ],
    dos: ['Group links under short headings.', 'Keep the small print last.'],
    donts: [
      "Don't put the main action of the page in the footer.",
      "Don't use it for the buttons under a form. Use Group.",
    ],
    states: ['A footer has no states of its own. The links in it have theirs.'],
    a11y: [
      'It renders as a footer, which is a landmark when it belongs to the page. With `as="div"` it is not.',
      'Name icon links, such as a link to a social page, with words.',
    ],
    props: ['as', 'bgColor', 'textColor'],
  },
});
