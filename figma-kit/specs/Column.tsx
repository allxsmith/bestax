import { Box, Card, Column, Columns, Title } from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const isPhone = (el: Element) => innerWidth < 769 || !!el.closest('.kit-phone');
const FR: Record<string, number> = {
  default: 1 / 3,
  narrow: 0,
  full: 1,
  'four-fifths': 0.8,
  'three-quarters': 0.75,
  'two-thirds': 2 / 3,
  'three-fifths': 0.6,
  half: 0.5,
  'two-fifths': 0.4,
  'one-third': 1 / 3,
  'one-quarter': 0.25,
  'one-fifth': 0.2,
  ...Object.fromEntries(
    Array.from({ length: 12 }, (_, i) => [String(i + 1), (i + 1) / 12])
  ),
};
const SIZES = [
  'default',
  'narrow',
  'full',
  'four-fifths',
  'three-quarters',
  'two-thirds',
  'three-fifths',
  'half',
  'two-fifths',
  'one-third',
  'one-quarter',
  'one-fifth',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
];
const px = (v: V) =>
  v.size === 'narrow' ? 160 : Math.round((FR[v.size] * 1368 - 24) * 100) / 100;
const Ph = ({ children, h = 96 }: { children: string; h?: number }) => (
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
const pad = (el: Element) => {
  const s = getComputedStyle(el);
  return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(
    parseFloat
  ) as [number, number, number, number];
};
export default kit({
  name: 'Column',
  group: 'Columns',
  sets: [
    {
      name: 'Columns/Column',
      of: Column,
      axes: { size: SIZES },
      width: px,
      board: 1500,
      inset: pad,
      description:
        'One column of a Columns row. The width shown is the one it has in a row of 1344 pixels with the default gap.',
      render: v => (
        <Column
          size={
            v.size === 'default' || v.size === 'narrow'
              ? undefined
              : (v.size as 'half')
          }
          isNarrow={v.size === 'narrow'}
          style={{ padding: 0, flex: 'none', width: px(v) }}
        >
          <div
            data-slot=""
            data-kit-name="children"
            style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
          >
            <Ph>Column</Ph>
          </div>
        </Column>
      ),
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
      when: p => !p.bgColor,
      toVariant: (p, el) => ({
        size: isPhone(el)
          ? 'default'
          : p.isNarrow || p.isNarrowTablet || p.isNarrowDesktop
            ? 'narrow'
            : String(
                p.sizeWidescreen ??
                  p.sizeDesktop ??
                  p.sizeTablet ??
                  p.size ??
                  'default'
              ),
      }),
    },
  ],
  examples: [
    {
      title: 'A quarter and the rest',
      width: 1000,
      note: 'The first column has the size one-quarter. The second has no size, so it fills what is left.',
      render: () => (
        <Columns>
          <Column size="one-quarter">
            <Box>Filters</Box>
          </Column>
          <Column>
            <Box>128 results, newest first</Box>
          </Column>
        </Columns>
      ),
    },
    {
      title: 'Three cards',
      width: 1000,
      note: 'No sizes: the columns share the row equally.',
      render: () => (
        <Columns>
          {[
            ['Plan', 'Collect ideas and sort them by effort.'],
            ['Build', 'Turn a plan into tasks with owners.'],
            ['Ship', 'Release, then tell people what changed.'],
          ].map(([t, d]) => (
            <Column key={t}>
              <Card>
                <Title as="h3" size="5">
                  {t}
                </Title>
                <p>{d}</p>
              </Card>
            </Column>
          ))}
        </Columns>
      ),
    },
  ],
  docs: {
    summary:
      'One column in a Columns row. Give it a size, or leave it without one to share the space that is left.',
    anatomy: [
      ['column', 'The box. It has no background, border or text of its own.'],
      [
        'children',
        'The slot for what goes in the column: a card, text, a form.',
      ],
    ],
    usage: [
      'Put it in the slot of Columns. With size `default`, set it to fill. The other sizes keep the width they have in a row of 1344 pixels, so change the width by hand in a narrower row.',
      'Sizes are names, such as half and one-quarter, or twelfths from 1 to 12.',
      'With `narrow` the column is as wide as its content. In code that is `isNarrow`.',
      'In code the 12 pixels on each side of a column are padding. Here the column is the content box, and the space between two columns is the gap of the row.',
      'On a phone every column is as wide as the page, unless it has a mobile size.',
    ],
    dos: [
      'Leave one column without a size so the row always fills.',
      'Keep the sizes in a row to 12 twelfths or less.',
    ],
    donts: [
      "Don't use a column outside Columns.",
      "Don't add padding to a column. Put a Box or a Card in it.",
    ],
    states: ['A column has no states of its own.'],
    a11y: [
      'It renders as a plain div, which adds nothing for a screen reader.',
      'Columns are read from left to right, so put them in reading order. An offset only adds room before a column.',
    ],
    props: [
      'size',
      'sizeMobile',
      'sizeTablet',
      'sizeDesktop',
      'offset',
      'isNarrow',
    ],
  },
});
