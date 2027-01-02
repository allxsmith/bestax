import {
  OrderedList,
  UnorderedList,
  ListItem,
  Content,
  Box,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const TYPE: Record<string, string> = {
  decimal: 'default',
  'lower-alpha': 'a',
  'lower-latin': 'a',
  'upper-alpha': 'A',
  'upper-latin': 'A',
  'lower-roman': 'i',
  'upper-roman': 'I',
};
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    s.display === 'block' &&
    s.backgroundColor === 'rgba(0, 0, 0, 0)' &&
    parseFloat(s.paddingLeft) + parseFloat(s.paddingTop) === 0 &&
    s.listStyleType in TYPE
  );
};
export default kit({
  name: 'OrderedList',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/OrderedList',
      code: (_v, p) => ({ children: p.parts('children') }),
      of: OrderedList,
      when: asDrawn,
      description:
        'A numbered list. The slot holds ListItems. type picks numbers, letters or Roman numerals.',
      width: 320,
      gap: 48,
      expose: false,
      axes: { type: ['default', 'a', 'A', 'i', 'I'] },
      render: v => (
        <OrderedList type={val(v.type)}>
          <div data-kit-slot="" data-kit-name="children">
            <ListItem>First step</ListItem>
            <ListItem>Second step</ListItem>
            <ListItem>Third step</ListItem>
          </div>
        </OrderedList>
      ),
      slots: {
        children: el => el.querySelector(':scope > [data-kit-slot]') ?? el,
      },
      toVariant: (p, el) => ({
        type: TYPE[getComputedStyle(el).listStyleType],
      }),
    },
  ],
  examples: [
    {
      title: 'Steps in a box',
      render: () => (
        <Box>
          <Title as="h3" size="6" mb="3">
            Connect the printer
          </Title>
          <OrderedList ml="5">
            <ListItem mb="2">Plug it in and turn it on.</ListItem>
            <ListItem mb="2">Open Settings, then Devices.</ListItem>
            <ListItem>Choose the printer from the list.</ListItem>
          </OrderedList>
        </Box>
      ),
    },
    {
      title: 'Letters',
      note: '`type="a"` suits answers and clauses people refer to.',
      render: () => (
        <Content style={{ width: 270 }}>
          <OrderedList type="a">
            <ListItem>Keep the current plan</ListItem>
            <ListItem>Move to the yearly plan</ListItem>
            <ListItem>Cancel at the end of the month</ListItem>
          </OrderedList>
        </Content>
      ),
    },
    {
      title: 'Steps with details',
      render: () => (
        <Content>
          <OrderedList>
            <ListItem>
              Pack the room
              <UnorderedList>
                <ListItem>Books first</ListItem>
                <ListItem>Lamps last</ListItem>
              </UnorderedList>
            </ListItem>
            <ListItem>Label every box</ListItem>
          </OrderedList>
        </Content>
      ),
    },
  ],
  docs: {
    summary: 'A list whose order matters: steps, a ranking, clauses.',
    anatomy: [
      ['children', 'The slot that holds the ListItems.'],
      [
        'number',
        'The `value` property of each item. It hangs to the left of the text.',
      ],
    ],
    usage: [
      'Add a step by copying a ListItem inside the slot, then type its number in `value`.',
      '`type` changes the numbers in code. In the kit, type the letters or numerals in `value` when you add items.',
      'Numbers hang to the left of the list, so leave 32 pixels there. Outside Content, developers add that space with `ml`.',
      'The space between lines is the gap of the slot.',
    ],
    dos: ['Start every step with a verb.', 'Keep one action in each step.'],
    donts: ["Don't number items that can go in any order. Use UnorderedList."],
    a11y: [
      'Screen readers say how many items there are and, in most cases, the number of each.',
      'What they say for letters and numerals varies, so the text should not depend on them.',
    ],
  },
});
