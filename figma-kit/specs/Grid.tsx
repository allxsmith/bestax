import { Box, Button, Card, Cell, Grid, Title } from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const GAPS = ['default', '0', '1', '2', '3', '4', '5', '6', '7', '8'];
const ROW = 1344;
const gap = (v: V) => (v.gap === 'default' ? 12 : +v.gap * 8);
const Ph = () => (
  <div
    data-kit-name="placeholder"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: 64,
      border: '1px dashed var(--bulma-border)',
      borderRadius: 6,
      fontSize: 12,
      color: 'var(--bulma-text-weak)',
    }}
  >
    Cell
  </div>
);
const grid = (el: Element) =>
  el.classList.contains('fixed-grid') ? el.querySelector('.grid') : el;
const COLS = ['auto', '1', '2', '3', '4', '5', '6', '8', '12'];
export default kit({
  name: 'Grid',
  group: 'Grid',
  sets: [
    {
      name: 'Grid/Grid',
      code: (v, p) => (
        <Grid
          isFixed={v.fixedCols !== 'auto'}
          fixedCols={
            v.fixedCols === 'auto' ? undefined : (Number(v.fixedCols) as 3)
          }
          gap={v.gap === 'default' ? undefined : (v.gap as '3')}
        >
          {p.parts('children')}
        </Grid>
      ),
      of: Grid,
      axes: { fixedCols: COLS, gap: GAPS },
      cols: 'fixedCols',
      width: ROW,
      description:
        'Cells in even columns that move on to the next row. Drop Cell instances in the slot, as wide as the placeholders.',
      render: v => {
        const n =
            v.fixedCols === 'auto'
              ? Math.floor((ROW + gap(v)) / (144 + gap(v)))
              : +v.fixedCols,
          w = Math.floor((ROW - (n - 1) * gap(v)) / n);
        return (
          <div data-kit-name="grid">
            <div
              data-slot=""
              data-kit-name="children"
              style={{ display: 'flex', flexWrap: 'wrap', gap: gap(v) }}
            >
              {Array.from({ length: n * 2 }, (_, i) => (
                <div
                  key={i}
                  data-kit-name="cell"
                  style={{ flex: 'none', width: w }}
                >
                  <Ph />
                </div>
              ))}
            </div>
          </div>
        );
      },
      slots: {
        children: el => el.querySelector(':scope > [data-slot]') ?? grid(el),
      },
      when: (p, el) => !p.bgColor && !!grid(el),
      toVariant: p => ({
        gap: GAPS.includes(String(p.gap)) ? String(p.gap) : 'default',
        fixedCols: p.isFixed
          ? COLS.includes(String(p.fixedCols ?? 2))
            ? String(p.fixedCols ?? 2)
            : 'auto'
          : 'auto',
      }),
    },
  ],
  examples: [
    {
      title: 'A dashboard',
      width: 1000,
      note: '`fixedCols=3`, with cards of the same height.',
      render: () => (
        <Grid isFixed fixedCols={3}>
          {[
            ['Revenue', '48,200'],
            ['Orders', '1,204'],
            ['Returns', '36'],
            ['Visits', '92,410'],
            ['Signups', '318'],
            ['Tickets', '11'],
          ].map(([t, n]) => (
            <Cell key={t}>
              <Box>
                <p>{t}</p>
                <Title as="p" size="4">
                  {n}
                </Title>
              </Box>
            </Cell>
          ))}
        </Grid>
      ),
    },
    {
      title: 'A picture wall',
      width: 1000,
      note: 'With `auto` the grid makes as many columns as fit, each at least 144 pixels wide.',
      render: () => (
        <Grid gap="2">
          {Array.from({ length: 12 }, (_, i) => (
            <Cell key={i}>
              <div
                data-kit-name="image"
                style={{
                  height: 96,
                  borderRadius: 6,
                  background: 'var(--bulma-background-active)',
                }}
              />
            </Cell>
          ))}
        </Grid>
      ),
    },
  ],
  docs: {
    summary:
      'Lays cells out in columns of the same width, over as many rows as they need.',
    anatomy: [
      ['grid', 'The area. Set it to fill the width of the section.'],
      [
        'children',
        'The slot for Cell instances. They run from left to right and then to the next row.',
      ],
    ],
    usage: [
      'With `auto` there are as many columns as fit, each at least 144 pixels wide. In code `minCol` changes that minimum.',
      'With a number, the grid always has that many columns. In code that is `isFixed` with `fixedCols`, which also takes 7, 9, 10 and 11.',
      'The gap is 12 pixels by default. Steps 0 to 8 run from 0 to 64 pixels. Code can set `rowGap` and `columnGap` apart.',
      'In Figma the slot is a row that wraps, so give every cell its width: copy it from a placeholder.',
    ],
    dos: [
      'Use a grid for many items of the same kind: cards, pictures, figures.',
      'Keep the cells in a row the same height.',
    ],
    donts: [
      "Don't use a grid for the main split of a page. Use Columns.",
      "Don't keep four fixed columns on a phone. Use `auto` or two.",
    ],
    states: ['A grid has no states of its own.'],
    a11y: [
      'It renders as plain divs, which add nothing for a screen reader.',
      'Cells are read in the order they are written, so keep that the order they are seen in.',
    ],
    props: ['isFixed', 'fixedCols', 'minCol', 'gap', 'columnGap', 'rowGap'],
  },
});
