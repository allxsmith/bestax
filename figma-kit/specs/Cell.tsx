import { Box, Cell, Grid, Title } from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const w = (v: V) => +v.colSpan * 327 + (+v.colSpan - 1) * 12,
  h = (v: V) => +v.rowSpan * 96 + (+v.rowSpan - 1) * 12;
const Ph = ({ children, h }: { children: string; h: number }) => (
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
export default kit({
  name: 'Cell',
  group: 'Grid',
  sets: [
    {
      name: 'Grid/Cell',
      code: v => ({
        rowSpan: v.rowSpan === '1' ? undefined : Number(v.rowSpan),
        colSpan: v.colSpan === '1' ? undefined : Number(v.colSpan),
      }),
      of: Cell,
      axes: { rowSpan: ['1', '2', '3'], colSpan: ['1', '2', '3', '4'] },
      cols: 'colSpan',
      width: w,
      board: 3600,
      description:
        'One cell of a Grid. The size shown is the one it has in a grid of 4 columns that is 1344 pixels wide, with rows of 96 pixels.',
      render: v => (
        <Cell>
          <div
            data-slot=""
            data-kit-name="children"
            style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
          >
            <Ph h={h(v)}>Cell</Ph>
          </div>
        </Cell>
      ),
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
      when: p => !p.bgColor,
      toVariant: p => ({
        colSpan: String(Math.min(4, p.colSpan ?? 1)),
        rowSpan: String(Math.min(3, p.rowSpan ?? 1)),
      }),
    },
  ],
  examples: [
    {
      title: 'A wide cell',
      width: 1000,
      note: 'The first cell has a colSpan of 2 in a grid of 4 columns.',
      render: () => (
        <Grid isFixed fixedCols={4}>
          <Cell colSpan={2}>
            <Box>
              <Title as="h3" size="5">
                This week
              </Title>
              <p>Two releases, one on Tuesday and one on Thursday.</p>
            </Box>
          </Cell>
          <Cell>
            <Box>
              <Title as="h3" size="5">
                Open
              </Title>
              <p>12 tasks</p>
            </Box>
          </Cell>
          <Cell>
            <Box>
              <Title as="h3" size="5">
                Done
              </Title>
              <p>31 tasks</p>
            </Box>
          </Cell>
        </Grid>
      ),
    },
    {
      title: 'Equal cells',
      width: 1000,
      render: () => (
        <Grid isFixed fixedCols={3}>
          {['Design', 'Build', 'Launch'].map(t => (
            <Cell key={t}>
              <Box>{t}</Box>
            </Cell>
          ))}
        </Grid>
      ),
    },
  ],
  docs: {
    summary: 'One cell in a Grid. It can be wider or taller than the others.',
    anatomy: [
      ['cell', 'The box. It has no background, border or padding of its own.'],
      ['children', 'The slot for what goes in the cell.'],
    ],
    usage: [
      'Put it in the slot of a Grid. A cell that spans is as wide as its columns and the gaps between them.',
      'Change the width by hand when the grid has another number of columns than 4.',
      'Code goes up to 12 columns and rows, and can also set where a cell starts and ends. In Figma, the order in the slot decides the place.',
    ],
    dos: ['Use a span to give one cell more weight.'],
    donts: [
      "Don't span more columns than the grid has on a narrow screen.",
      "Don't add padding to a cell. Put a Box or a Card in it.",
    ],
    states: ['A cell has no states of its own.'],
    a11y: [
      'It renders as a plain div, which adds nothing for a screen reader.',
      'Cells are read in the order they are written. Starts and ends in code can show them in another order, so keep the two the same.',
    ],
    props: [
      'colSpan',
      'rowSpan',
      'colStart',
      'colFromEnd',
      'rowStart',
      'rowFromEnd',
    ],
  },
});
