import { Box, Paragraph, Table, Title } from '@allxsmith/bestax-bulma';
import { DietKey, Menu, type DietMark, type MenuTab } from './blocks/menu';

const MARKS: DietMark[] = [
  { key: 'v', label: 'Vegetarian', short: 'V', icon: 'leaf', color: 'success' },
  {
    key: 'vg',
    label: 'Vegan',
    short: 'VG',
    icon: 'seedling',
    color: 'success',
  },
  {
    key: 'gf',
    label: 'Gluten-free',
    short: 'GF',
    icon: 'wheat-awn-circle-exclamation',
  },
  {
    key: 'n',
    label: 'Contains nuts',
    short: 'N',
    icon: 'circle-exclamation',
    color: 'warning',
  },
];

// An invented diner's menus: breakfast and lunch to filter, and drinks,
// which turns the filters off and adds a list of its own.
const TABS: MenuTab[] = [
  {
    value: 'breakfast',
    label: 'Breakfast',
    icon: 'mug-saucer',
    served: 'Every day, 7 to 11 AM',
    sections: [
      {
        title: 'From the griddle',
        note: 'With butter and maple',
        icon: 'bacon',
        dishes: [
          {
            name: 'Buttermilk pancakes',
            text: 'Three, with blueberries.',
            price: '$11',
            marks: ['v'],
          },
          {
            name: 'Oat waffles',
            text: 'Banana, toasted pecans.',
            price: '$12',
            marks: ['v', 'gf', 'n'],
          },
          {
            name: 'The full diner',
            text: 'Two eggs, bacon, toast, potatoes.',
            price: '$15',
          },
        ],
      },
      {
        title: 'Lighter',
        note: 'Ready in five minutes',
        icon: 'seedling',
        dishes: [
          {
            name: 'Overnight oats',
            text: 'Oat milk, berries, seeds.',
            price: '$8',
            marks: ['vg', 'v'],
          },
          {
            name: 'Fruit bowl',
            text: 'Whatever is ripe.',
            price: '$7',
            marks: ['vg', 'v', 'gf'],
          },
        ],
      },
    ],
  },
  {
    value: 'lunch',
    label: 'Lunch',
    icon: 'burger',
    served: 'Every day, 11 AM to 3 PM',
    sections: [
      {
        title: 'Sandwiches',
        note: 'With fries or a salad',
        icon: 'bread-slice',
        dishes: [
          { name: 'Patty melt', text: 'Rye, onions, cheddar.', price: '$14' },
          // A name long enough to wrap beside its price on a phone, and two
          // words as long as a menu's longest, which keep one line.
          {
            name: 'Smoked brisket on toasted sourdough',
            text: 'Pickles, horseradish cream.',
            price: '$16',
          },
          {
            name: 'Fire-charred sweetcorn',
            text: 'Lime butter, chili salt.',
            price: '$9',
            marks: ['v', 'gf'],
          },
          {
            name: 'Grilled cheese',
            text: 'Three cheeses, tomato soup.',
            price: '$12',
            marks: ['v'],
          },
        ],
      },
    ],
  },
  {
    value: 'drinks',
    label: 'Drinks',
    icon: 'mug-hot',
    served: 'All day',
    filters: false,
    sections: [
      {
        title: 'Coffee',
        icon: 'mug-hot',
        dishes: [
          { name: 'Drip coffee', text: 'Bottomless.', price: '$3' },
          { name: 'Cold brew', text: 'Steeped overnight.', price: '$5' },
        ],
      },
    ],
    extra: (
      <Box>
        <Title as="h3" textSize="4" textWeight="semibold">
          Shakes
        </Title>
        <Table isFullwidth isStriped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Shake</Table.Th>
              <Table.Th textAlign="right">Price</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            <Table.Tr>
              <Table.Td>Vanilla malt</Table.Td>
              <Table.Td textAlign="right">$7</Table.Td>
            </Table.Tr>
            <Table.Tr>
              <Table.Td>Chocolate</Table.Td>
              <Table.Td textAlign="right">$7</Table.Td>
            </Table.Tr>
          </Table.Tbody>
        </Table>
      </Box>
    ),
  },
];

// The block on its own, as an invented diner's menus.
export default function App() {
  return (
    <Menu
      tabs={TABS}
      marks={MARKS}
      filterBy={['v', 'vg', 'gf']}
      aside={() => (
        <DietKey marks={MARKS}>
          <Paragraph>Tell us about an allergy and we cook around it.</Paragraph>
        </DietKey>
      )}
    />
  );
}
