import {
  UnorderedList,
  ListItem,
  Content,
  Box,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    s.display === 'block' &&
    s.backgroundColor === 'rgba(0, 0, 0, 0)' &&
    parseFloat(s.paddingLeft) + parseFloat(s.paddingTop) === 0 &&
    ['none', 'disc', 'circle', 'square'].includes(s.listStyleType)
  );
};
export default kit({
  name: 'UnorderedList',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/UnorderedList',
      code: (_v, p) => ({ children: p.parts('children') }),
      of: UnorderedList,
      when: asDrawn,
      description:
        'A list whose order does not matter. The slot holds ListItems.',
      width: 320,
      gap: 48,
      expose: false,
      axes: { marker: ['none', 'disc', 'circle', 'square'] },
      render: v => (
        <UnorderedList
          style={{
            listStyle: v.marker === 'none' ? 'none' : `${v.marker} outside`,
          }}
        >
          <div data-kit-slot="" data-kit-name="children">
            <ListItem>First item</ListItem>
            <ListItem>Second item</ListItem>
            <ListItem>Third item</ListItem>
          </div>
        </UnorderedList>
      ),
      slots: {
        children: el => el.querySelector(':scope > [data-kit-slot]') ?? el,
      },
      toVariant: (p, el) => ({ marker: getComputedStyle(el).listStyleType }),
    },
  ],
  examples: [
    {
      title: 'Bullets in an article',
      note: 'Bullets show when the list is inside Content.',
      render: () => (
        <Content>
          <UnorderedList>
            <ListItem>Works offline</ListItem>
            <ListItem>Syncs when you are back</ListItem>
            <ListItem>Keeps 30 days of history</ListItem>
          </UnorderedList>
        </Content>
      ),
    },
    {
      title: 'A plain list',
      note: 'Outside Content a list has no bullets, so it also suits menus and cards.',
      render: () => (
        <Box>
          <Title as="h3" size="6" mb="2">
            In this box
          </Title>
          <UnorderedList>
            <ListItem mb="1">One lamp</ListItem>
            <ListItem mb="1">Two screws</ListItem>
            <ListItem>A paper manual</ListItem>
          </UnorderedList>
        </Box>
      ),
    },
    {
      title: 'A list in a list',
      render: () => (
        <Content>
          <UnorderedList>
            <ListItem>
              Kitchen
              <UnorderedList>
                <ListItem>Plates</ListItem>
                <ListItem>Glasses</ListItem>
              </UnorderedList>
            </ListItem>
            <ListItem>Hall</ListItem>
          </UnorderedList>
        </Content>
      ),
    },
  ],
  docs: {
    summary: 'A list of items in no particular order.',
    anatomy: [
      ['children', 'The slot that holds the ListItems.'],
      ['ListItem', 'One line, with or without a bullet.'],
    ],
    usage: [
      'Add a line by copying a ListItem inside the slot. Give every item the same marker.',
      '`marker` is not a prop. In code bullets show inside Content, and the list is plain everywhere else.',
      'Bullets hang to the left of the list, so leave 32 pixels there.',
      'The space between lines is the gap of the slot: none by default, 4 pixels inside Content.',
    ],
    dos: ['Keep items short and alike.'],
    donts: [
      "Don't use bullets for steps. Use OrderedList.",
      "Don't write a list with one item.",
    ],
    a11y: [
      'Screen readers say that it is a list and how many items it has, also when there are no bullets.',
      'A list inside another list goes inside one of its items.',
    ],
  },
});
