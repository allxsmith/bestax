import type { ReactNode } from 'react';
import {
  TableOfContents,
  Box,
  Title,
  Paragraph,
  Columns,
  Column,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
type Entry = { id: string; label: string; children?: Entry[] };
const guide: Entry[] = [
  { id: 'spot', label: 'Choosing a spot' },
  {
    id: 'soil',
    label: 'Preparing the soil',
    children: [
      { id: 'test', label: 'Testing it' },
      { id: 'compost', label: 'Adding compost' },
    ],
  },
  { id: 'planting', label: 'Planting' },
  { id: 'watering', label: 'Watering' },
  { id: 'harvest', label: 'Harvest' },
];
const flat: Entry[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'limits', label: 'Limits' },
  { id: 'support', label: 'Support' },
];
const ids = (l: Entry[]): string[] =>
  l.flatMap(e => [e.id, ...ids(e.children ?? [])]);
/** The sections it watches: marks at the top of the window for what has been read, far below it for the rest. */
const Read = ({
  items,
  at,
  children,
}: {
  items: Entry[];
  at: string;
  children: ReactNode;
}) => {
  const all = ids(items);
  return (
    <>
      {children}
      {all.map((id, i) => (
        <span
          key={id}
          id={id}
          style={{
            position: 'fixed',
            top: i <= all.indexOf(at) ? 0 : 9999,
            visibility: 'hidden',
          }}
        />
      ))}
    </>
  );
};
const plain = (h: HTMLElement) =>
  h
    .querySelectorAll('.table-of-contents > .menu-label')
    .forEach(e => e.setAttribute('data-kit-raw', ''));
const nav = (h: Element) =>
  h.matches('.table-of-contents') ? h : h.querySelector('.table-of-contents');
export default kit({
  name: 'TableOfContents',
  group: 'Components',
  sets: [
    {
      name: 'Components/TableOfContents',
      code: (_v, p) => ({
        items: () => {},
        labels: { title: p.text('labels.title', 'On this page') },
        ...p.none('items'),
      }),
      of: TableOfContents,
      width: 240,
      solo: true,
      settle: 300,
      description:
        'The sections of a long page as links, with the one being read filled. Edit the slot to add Menu / Item links.',
      render: () => (
        <Read items={guide} at="soil">
          <TableOfContents items={guide} />
        </Read>
      ),
      root: nav,
      act: plain,
      text: { 'labels.title': '.table-of-contents > .menu-label' },
      slots: { items: '.table-of-contents > .menu-list' },
      names: {
        '.table-of-contents > .menu-label': 'title',
        '.table-of-contents > .menu-list': 'items',
      },
    },
  ],
  examples: [
    {
      title: 'Beside an article',
      note: 'In the last column, where it stays in view while the article scrolls.',
      width: 960,
      render: () => (
        <Read items={guide} at="test">
          <Columns>
            <Column>
              <Title>Growing tomatoes at home</Title>
              <Title size="4" as="h2">
                Preparing the soil
              </Title>
              <Paragraph mb="5">
                Tomatoes like loose soil that drains well. Dig it over a few
                weeks before you plant, and take out the stones.
              </Paragraph>
              <Title size="5" as="h3">
                Testing it
              </Title>
              <Paragraph>
                A kit from a garden shop tells you how acid the soil is. Aim for
                6 to 6.8.
              </Paragraph>
            </Column>
            <Column size="one-quarter">
              <TableOfContents items={guide} />
            </Column>
          </Columns>
        </Read>
      ),
    },
    {
      title: 'A short list',
      note: 'With a title of its own, in a box.',
      render: () => (
        <div style={{ maxWidth: 280 }}>
          <Read items={flat} at="pricing">
            <Box>
              <TableOfContents
                items={flat}
                labels={{ title: 'In this plan' }}
              />
            </Box>
          </Read>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A list of the sections of a long page. It marks the one being read, and a click jumps there.',
    anatomy: [
      [
        'title',
        'The small heading over the list. It says On this page unless you change it.',
      ],
      ['link', 'One section: an instance of Menu / Item.'],
      [
        'current link',
        'The section being read, filled with color. There is never more than one.',
      ],
      [
        'nested list',
        'The parts of a section, set in with a line on their left.',
      ],
    ],
    usage: [
      'Edit the `items` slot to add, remove or reword the links. Set one Menu / Item to active.',
      'Put it in a narrow column beside the text, about 240 px wide.',
      'Turn on `isSticky` in code so it stays in view. It sits 24 px from the top, and scrolls by itself when it is taller than the window.',
      'Under a sticky header the page needs room at the top of a jump. Name the height of the header when you hand the design over.',
      'Use Menu to move between pages, and Steps for the parts of a task.',
    ],
    dos: [
      'Use the headings of the page as the words of the links.',
      'Leave it out on a phone, or put it above the text.',
    ],
    donts: [
      "Don't list more than two levels.",
      "Don't use it on a page that fits in one window.",
    ],
    states: [
      'active marks the section being read. It moves as the page scrolls.',
      'Above the first section nothing is marked.',
      'hovered, focused and pressed are on Menu / Item.',
    ],
    a11y: [
      'It is a navigation landmark, and the title is its name.',
      'Each entry is a real link to its heading, so it opens in a new tab and can be shared.',
      'Only the current link is marked as the place the reader is in.',
      'It does not animate. Smooth scrolling is up to the page, for people who have not asked for less motion.',
    ],
    props: ['items', 'labels', 'isSticky', 'offset', 'onCurrentChange'],
  },
});
