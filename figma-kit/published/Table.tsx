import { Button, Table, Tag } from '@allxsmith/bestax-bulma';
import { kit, COLORS, type V } from 'kit';
const T = Table as any;
const on = (v: V, k: string) => v[k] === 'true' || undefined;
const people = [
  ['Ana Ruiz', 'Owner', '128'],
  ['Ben Cole', 'Editor', '64'],
  ['Chi Wen', 'Viewer', '7'],
];
// a cell that holds only text is one instance, and a cell with a tag, a button or a menu in it another, with those in its slot. Anything else stays a frame
const textOnly = (_: any, el: Element) =>
  !el.children.length && !!el.textContent?.trim();
/** What a cell with components holds, in one box, so the slot is that box. */
const held = (el: Element) => {
  const old = el.querySelector(':scope > [data-kit-name="children"]');
  if (old) return old;
  const d = document.createElement('div');
  d.dataset.kitName = 'children';
  d.style.cssText = `display:flex;align-items:center;gap:8px;justify-content:${getComputedStyle(el).textAlign}`;
  d.append(...el.childNodes);
  el.append(d);
  return d;
};
const partsOnly = (p: any, el: Element) =>
  el.matches('td') &&
  !p.color &&
  !!el.children.length &&
  [...el.childNodes].every(c =>
    (c as Element).matches?.(
      '.tag, .button, .dropdown, [data-kit-name="children"]'
    )
  );
const look = (_: any, el: Element) => {
  const t = el.closest('table')!.classList;
  return {
    kind: el.tagName.toLowerCase(),
    isNarrow: String(t.contains('is-narrow')),
    isBordered: String(t.contains('is-bordered')),
    isSelected: String(!!el.closest('tr.is-selected')),
  };
};
const aligned = (p: any) => p.isAligned ?? 'left';
const cell = (v: V, row: any, td: any) => (
  <Table
    isFullwidth
    isNarrow={on(v, 'isNarrow')}
    isBordered={on(v, 'isBordered')}
  >
    {v.kind === 'th' ? (
      <T.Thead>
        <T.Tr {...row}>
          <T.Th {...td}>Ana Ruiz</T.Th>
        </T.Tr>
      </T.Thead>
    ) : (
      <T.Tbody>
        <T.Tr {...row}>
          <T.Td {...td}>Ana Ruiz</T.Td>
        </T.Tr>
        <T.Tr>
          <T.Td>Next</T.Td>
        </T.Tr>
      </T.Tbody>
    )}
  </Table>
);
const body = (v: V) => (
  <Table
    isFullwidth
    isStriped={on(v, 'isStriped')}
    isBordered={on(v, 'isBordered')}
    isNarrow={on(v, 'isNarrow')}
  >
    <T.Thead>
      <T.Tr>
        <T.Th>Name</T.Th>
        <T.Th>Role</T.Th>
        <T.Th isAligned="right">Logins</T.Th>
      </T.Tr>
    </T.Thead>
    <T.Tbody>
      {people.map(r => (
        <T.Tr key={r[0]}>
          <T.Td>{r[0]}</T.Td>
          <T.Td>{r[1]}</T.Td>
          <T.Td isAligned="right">{r[2]}</T.Td>
        </T.Tr>
      ))}
    </T.Tbody>
  </Table>
);
/** The left line of a bordered table is the table's own. */
const wide = (v: V) => (on(v, 'isBordered') ? 181 : 180);
const common = {
  width: wide,
  root: (h: HTMLElement) => h.querySelector('th,td'),
  text: { children: ':root' },
};
export default kit({
  name: 'Table',
  group: 'Elements',
  sets: [
    {
      ...common,
      name: 'Elements/Table/Cell',
      code: (v, p) => {
        const C = v.kind === 'th' ? T.Th : T.Td;
        return (
          <C isAligned={v.isAligned === 'left' ? undefined : v.isAligned}>
            {p.text('children')}
          </C>
        );
      },
      of: [T.Td, T.Th],
      act: (h: HTMLElement) =>
        h.querySelectorAll<HTMLElement>('tr.is-selected > *').forEach(c => {
          c.style.backgroundColor =
            'var(--bulma-table-row-active-background-color)';
        }),
      /* the row's color, which a cell on its own needs for its white text */ when: (
        p,
        el
      ) => textOnly(p, el) && !p.color,
      description:
        'One cell, Table.Td or Table.Th. Tables are built from copies of it.',
      axes: {
        kind: ['td', 'th'],
        isAligned: ['left', 'centered', 'right'],
        isNarrow: ['false', 'true'],
        isBordered: ['false', 'true'],
        isSelected: ['false', 'true'],
      },
      cols: 'isAligned',
      render: v =>
        cell(
          v,
          { isSelected: on(v, 'isSelected') },
          { isAligned: v.isAligned === 'left' ? undefined : v.isAligned }
        ),
      toVariant: (p, el) => ({ ...look(p, el), isAligned: aligned(p) }),
    },
    {
      ...common,
      name: 'Elements/Table/Cell/Color',
      of: T.Td,
      when: (p, el) => textOnly(p, el) && !!p.color,
      description: 'A colored cell, the `color` prop of Table.Td.',
      axes: {
        color: [...COLORS, 'white', 'light', 'dark', 'black'],
        isAligned: ['left', 'centered', 'right'],
      },
      render: v =>
        cell(
          { kind: 'td' },
          {},
          {
            color: v.color,
            isAligned: v.isAligned === 'left' ? undefined : v.isAligned,
          }
        ),
      toVariant: p => ({ isAligned: aligned(p) }),
    },
    {
      name: 'Elements/Table/Cell/Content',
      width: wide,
      root: h => h.querySelector('td'),
      code: (v, p) => (
        <T.Td isAligned={v.isAligned === 'left' ? undefined : v.isAligned}>
          {p.slot('children')}
        </T.Td>
      ),
      of: T.Td,
      act: (h: HTMLElement) =>
        h.querySelectorAll<HTMLElement>('tr.is-selected > *').forEach(c => {
          c.style.backgroundColor =
            'var(--bulma-table-row-active-background-color)';
        }),
      when: partsOnly,
      description:
        'A cell that holds components in place of text: a tag, buttons, a menu. Put them in the `children` slot.',
      axes: {
        isAligned: ['left', 'centered', 'right'],
        isNarrow: ['false', 'true'],
        isBordered: ['false', 'true'],
        isSelected: ['false', 'true'],
      },
      cols: 'isAligned',
      render: v => (
        <Table
          isFullwidth
          isNarrow={on(v, 'isNarrow')}
          isBordered={on(v, 'isBordered')}
        >
          <T.Tbody>
            <T.Tr isSelected={on(v, 'isSelected')}>
              <T.Td
                isAligned={v.isAligned === 'left' ? undefined : v.isAligned}
              >
                <Tag color="success" isLight>
                  Paid
                </Tag>
              </T.Td>
            </T.Tr>
            <T.Tr>
              <T.Td>Next</T.Td>
            </T.Tr>
          </T.Tbody>
        </Table>
      ),
      slots: { children: held },
      toVariant: (p, el) => {
        const { kind, ...rest } = look(p, el);
        return { ...rest, isAligned: aligned(p) };
      },
    },
    {
      name: 'Elements/Table',
      code: (_v, p) => ({
        children: (
          <>
            <T.Thead>{p.slot('thead')}</T.Thead>
            <T.Tbody>{p.slot('children')}</T.Tbody>
          </>
        ),
      }),
      of: Table,
      width: 560,
      expose: false,
      axes: {
        isStriped: ['false', 'true'],
        isBordered: ['false', 'true'],
        isNarrow: ['false', 'true'],
      },
      render: body,
      slots: { thead: 'thead', children: 'tbody' },
    },
  ],
  examples: [
    {
      title: 'Team members',
      note: 'The cells with a tag or a button are Table/Cell/Content. One row is selected.',
      render: () => (
        <Table isFullwidth isHoverable>
          <T.Thead>
            <T.Tr>
              <T.Th>Name</T.Th>
              <T.Th>Role</T.Th>
              <T.Th isAligned="right">Logins</T.Th>
              <T.Th isAligned="right">Access</T.Th>
            </T.Tr>
          </T.Thead>
          <T.Tbody>
            {people.map((r, i) => (
              <T.Tr key={r[0]} isSelected={i === 1 || undefined}>
                <T.Td>{r[0]}</T.Td>
                <T.Td>
                  <Tag color="info" isLight>
                    {r[1]}
                  </Tag>
                </T.Td>
                <T.Td isAligned="right">{r[2]}</T.Td>
                <T.Td isAligned="right">
                  <Button size="small">Change</Button>
                </T.Td>
              </T.Tr>
            ))}
          </T.Tbody>
        </Table>
      ),
    },
    {
      title: 'Invoices',
      render: () => (
        <Table isFullwidth isStriped isNarrow>
          <T.Thead>
            <T.Tr>
              <T.Th>Invoice</T.Th>
              <T.Th>Due</T.Th>
              <T.Th isAligned="right">Amount</T.Th>
            </T.Tr>
          </T.Thead>
          <T.Tbody>
            {[
              ['1042', '4 January', '$120.00'],
              ['1043', '11 January', '$48.50'],
              ['1044', '18 January', '$310.00'],
            ].map(r => (
              <T.Tr key={r[0]}>
                <T.Td>{r[0]}</T.Td>
                <T.Td>{r[1]}</T.Td>
                <T.Td isAligned="right">{r[2]}</T.Td>
              </T.Tr>
            ))}
          </T.Tbody>
        </Table>
      ),
    },
  ],
  docs: {
    summary: 'Rows and columns of related facts.',
    anatomy: [
      [
        'thead',
        'The `thead` slot. It holds the header row, made of cells with `kind` set to th.',
      ],
      ['tbody', 'The `children` slot. It holds the rows.'],
      [
        'tr',
        'A row: a horizontal frame that fills the width. Copy one to add a row.',
      ],
      [
        'cell',
        'Elements/Table/Cell, with its text in the `children` property, or Elements/Table/Cell/Content, with a tag, a button or a menu in its `children` slot.',
      ],
    ],
    usage: [
      'Set a column width by resizing the cells of that column.',
      'To add a row, copy the first one and keep the last where it is: the last row has no line under it.',
      'For a tag, a button or a menu in a cell, use Table/Cell/Content and change what is in its `children` slot.',
      'With `isBordered` the table draws the line at the top and on the left, and each cell the other two.',
      'For sorting, filters and pages, use DataTable.',
    ],
    dos: [
      'Align numbers to the right, with their header.',
      'Keep headers to one or two words.',
    ],
    donts: [
      "Don't use a table to lay out a page. Use Columns or Grid.",
      "Don't stripe and border the same table. One is enough to guide the eye.",
    ],
    states: [
      '`isSelected` marks the cells of a picked row.',
      '`isHoverable` tints the row under the pointer in the browser.',
    ],
    a11y: [
      'Header cells name their column for screen readers.',
      'A table wider than its space scrolls sideways with `isResponsive`, and the keyboard can reach and scroll it.',
    ],
  },
});
