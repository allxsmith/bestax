import {
  Box,
  Button,
  Center,
  Icon,
  Loader,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const GAPS = ['default', '0', '1', '2', '3', '4', '5', '6', '7', '8'] as const;
const Ph = ({ children = 'Item' }: { children?: string }) => (
  <div
    data-kit-name="placeholder"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: 40,
      width: 72,
      border: '1px dashed var(--bulma-border)',
      borderRadius: 6,
      fontSize: 12,
      color: 'var(--bulma-text-weak)',
    }}
  >
    {children}
  </div>
);
export default kit({
  name: 'Center',
  group: 'Layout',
  sets: [
    {
      name: 'Layout/Center',
      of: Center,
      axes: { gap: GAPS },
      cols: 'gap',
      width: 280,
      description:
        'Keeps what is in the slot in the middle, on both axes. Set its height, or let it fill a box that has one.',
      render: v => (
        <div
          data-kit-name="center"
          style={{ display: 'flex', flexDirection: 'column', height: 160 }}
        >
          <Center
            data-slot=""
            data-kit-name="children"
            style={{ flexGrow: 1 }}
            gap={val(v.gap)}
          >
            <Ph />
            <Ph />
          </Center>
        </div>
      ),
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
      when: (p, el) =>
        !p.bgColor &&
        !el.hasAttribute('data-slot') &&
        !/inline/.test(getComputedStyle(el).display) &&
        !/(^| )p[trblxy]?-/.test(el.className),
      toVariant: p => ({
        gap: (GAPS as readonly string[]).includes(String(p.gap))
          ? String(p.gap)
          : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'Loading',
      note: 'A loader in the middle of a card that is 160 pixels high.',
      render: () => (
        <Box>
          <Center style={{ height: 160 }}>
            <Loader ariaLabel="Loading invoices" />
          </Center>
        </Box>
      ),
    },
    {
      title: 'Nothing here yet',
      note: 'One child that holds the text, so its lines stay under each other.',
      render: () => (
        <Box>
          <Center style={{ height: 180 }}>
            <div style={{ textAlign: 'center' }}>
              <Title as="p" size="5">
                No invoices yet
              </Title>
              <SubTitle as="p" size="6">
                They show up here once you send one.
              </SubTitle>
              <Button color="primary">New invoice</Button>
            </div>
          </Center>
        </Box>
      ),
    },
  ],
  docs: {
    summary:
      'Puts its content in the middle of the space it has, across and down.',
    anatomy: [
      ['center', 'The box. It needs a height to center down the page.'],
      ['children', 'The slot. Several children sit in a row, `gap` apart.'],
    ],
    usage: [
      'Give the instance a fixed height, or set it to fill the height of its parent.',
      'Without a `gap` the children touch. Steps 0 to 8 run from 0 to 64 pixels.',
      'To keep lines under each other, put a Stack in it.',
      'To center something inside a line of text, code has `display="inline-flex"`. Figma does not need it.',
    ],
    dos: [
      'Use it for a loader, an icon or an empty state in a card or a pane.',
    ],
    donts: [
      "Don't center long text or a form with it.",
      "Don't use it to center the page content. Use Container.",
    ],
    states: ['A center has no states of its own.'],
    a11y: [
      'It adds nothing for a screen reader. A loader or an icon in it needs a name of its own.',
      'Several children are read in the order they are seen.',
    ],
    props: ['gap', 'display', 'as'],
  },
});
