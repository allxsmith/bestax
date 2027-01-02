import {
  DataTable,
  EmptyState,
  Button,
  Icon,
  Tag,
} from '@allxsmith/bestax-bulma';
import { kit, type KitSet } from 'kit';
type Row = {
  id: string;
  customer: string;
  status: 'Paid' | 'Open' | 'Overdue';
  due: string;
  amount: number;
};
const NAMES = [
  'Harbor Books',
  'Lumen Studio',
  'Pine and Oak',
  'Blue Kettle Cafe',
  'Fern Street Yoga',
  'Copper Bakery',
  'North Pier Rentals',
  'Maple Court Dental',
  'Little Fox Toys',
  'Quiet Hours Press',
  'Sunday Market',
  'Tidewater Tools',
];
const rows: Row[] = Array.from({ length: 24 }, (_, i) => ({
  id: `INV-${1042 - i}`,
  customer: NAMES[i % NAMES.length],
  status: (['Open', 'Paid', 'Paid', 'Overdue', 'Open'] as const)[i % 5],
  due: `2026-12-${String(28 - i).padStart(2, '0')}`,
  amount: 120 + ((i * 743) % 1900),
}));
const tint = { Paid: 'success', Open: 'info', Overdue: 'danger' } as const;
const day = (v: unknown) =>
  new Date(String(v) + 'T12:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
const columns: any[] = [
  { id: 'id', header: 'Invoice', sortable: true, isRowHeader: true },
  { id: 'customer', header: 'Customer', sortable: true },
  {
    id: 'status',
    header: 'Status',
    cell: (r: Row) => (
      <Tag color={tint[r.status]} isLight>
        {r.status}
      </Tag>
    ),
  },
  { id: 'due', header: 'Due', sortable: true, format: day },
  {
    id: 'amount',
    header: 'Amount',
    sortable: true,
    align: 'right',
    format: (v: unknown) =>
      (v as number).toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
      }),
  },
];
// The sort arrow is a pseudo-element with its own opacity. Here it becomes a layer.
const act = (host: HTMLElement) => {
  for (const b of host.querySelectorAll<HTMLElement>('.data-table-sort')) {
    const p = getComputedStyle(b, '::after');
    const o = document.createElement('span'),
      i = document.createElement('span');
    o.className = 'sort-indicator';
    i.className = 'arrow';
    o.style.cssText = `display:flex;flex-shrink:0;width:${p.width};height:${p.height};opacity:${b.dataset.hover ? 1 : p.opacity}`;
    i.style.cssText = `display:block;width:${p.width};height:${p.height};background-color:${'currentColor'};-webkit-mask:${p.webkitMaskImage} center/contain no-repeat;mask:${p.maskImage} center/contain no-repeat`;
    o.append(i);
    b.setAttribute('data-kit-np', '');
    b.append(o);
  }
};
// A browser gives each column the width its text asks for. Figma can only share a row's width evenly, so here the columns are equal, next to a narrow one for
// the checkboxes, and every row grows with its text. A row draws the line below it. A checkbox in a selected row has colors of its own, so it is drawn as it is.
const table = (host: HTMLElement) => {
  act(host);
  for (const t of host.querySelectorAll<HTMLElement>('.data-table tbody tr')) {
    const c = getComputedStyle(t.lastElementChild!);
    const w = c.borderBottomWidth,
      line = c.borderBottomColor;
    for (const d of t.children)
      (d as HTMLElement).style.borderBottomWidth = '0';
    if (parseFloat(w)) t.style.borderBottom = `${w} solid ${line}`;
  }
  for (const t of host.querySelectorAll<HTMLElement>('.data-table table')) {
    const box = t
      .querySelector('thead input[type=checkbox]')
      ?.closest('th')
      ?.getBoundingClientRect().width;
    for (const e of [
      t,
      ...t.querySelectorAll<HTMLElement>('caption, thead, tbody'),
    ]) {
      e.style.display = 'block';
      e.style.width = '100%';
    }
    for (const r of t.querySelectorAll<HTMLElement>('tr')) {
      r.style.display = 'flex';
      [...r.children].forEach((c, i) => {
        (c as HTMLElement).style.cssText +=
          i === 0 && box && r.children.length > 1
            ? `;flex:none;width:${box}px`
            : ';flex:1 1 0;min-width:0';
      });
    }
    for (const r of t.querySelectorAll<HTMLElement>('thead tr'))
      r.style.height = `${r.getBoundingClientRect().height}px`; // the line is drawn by the header cells, so they fill their row
    // the room under a checkbox comes from the text line it sits in. As padding it holds up the row
    for (const b of t.querySelectorAll<HTMLElement>(
      'tbody td:first-child > .checkbox'
    )) {
      const c = b.parentElement!,
        h = c.getBoundingClientRect().height;
      b.style.display = 'flex';
      c.style.paddingBottom = `${h - b.getBoundingClientRect().height - parseFloat(getComputedStyle(c).paddingTop)}px`;
    }
  }
  for (const c of host.querySelectorAll(
    'tbody tr.is-selected .checkbox, .data-table-skeleton'
  ))
    c.setAttribute('data-kit-raw', '');
  // the caption without its sentence for screen readers, and the pages with the gap above them, so both go away together
  for (const c of host.querySelectorAll(
    '.data-table caption > span:not(:first-child)'
  ))
    c.remove();
  for (const n of host.querySelectorAll<HTMLElement>(
    '.data-table .pagination'
  )) {
    const d = document.createElement('div');
    d.className = 'pages';
    d.style.paddingTop = '12px';
    n.replaceWith(d);
    d.append(n);
    n.style.cssText += ';margin:0;gap:8px;justify-content:flex-start';
    n.querySelector<HTMLElement>('.pagination-list')!.style.gap = '8px';
    for (const c of n.querySelectorAll<HTMLElement>(
      'li, a, button, .pagination-ellipsis'
    ))
      c.style.margin =
        '0'; /* no margins that reach outside, so the row fills a wider table */
  }
  for (const t of host.querySelectorAll<HTMLElement>('.data-table > .table'))
    t.style.marginBottom = t.parentElement!.querySelector('.pages')
      ? '12px'
      : '0';
};
const B = ['false', 'true'] as const;
const T = {
  'aria-label': 'Cells',
  isFullwidth: true,
  data: [{ id: 'a', v: 'Harbor Books' }],
} as any;
const look = (el: Element) => ({
  align:
    { right: 'right', center: 'centered' }[getComputedStyle(el).textAlign] ??
    'left',
  isNarrow: String(!!el.closest('.table.is-narrow')),
  isBordered: String(!!el.closest('.table.is-bordered')),
});
const head: KitSet = {
  name: 'Components/DataTable/HeaderCell',
  code: 'DataTable draws its headers from `columns`.',
  of: DataTable,
  at: '.data-table thead th',
  when: (_, el) => !el.querySelector('input'),
  description:
    'One header of a DataTable. A sortable header holds a button, and the sorted one shows which way.',
  width: 180,
  gap: 24,
  axes: {
    isNarrow: B,
    isBordered: B,
    align: ['left', 'centered', 'right'],
    sort: ['none', 'ascending', 'descending', 'not sortable'],
    state: ['default', 'hovered', 'focused'],
  },
  cols: 'state',
  render: v => (
    <DataTable
      {...T}
      isNarrow={v.isNarrow === 'true'}
      isBordered={v.isBordered === 'true'}
      columns={[
        {
          id: 'v',
          header: 'Customer',
          sortable: v.sort !== 'not sortable',
          align: v.align === 'left' ? undefined : v.align,
        },
      ]}
      defaultSort={
        /scending/.test(v.sort) ? [{ id: 'v', direction: v.sort }] : []
      }
    />
  ),
  root: h => h.querySelector('thead th'),
  act: (h, v) => {
    h.querySelector('tbody')!.style.visibility = 'hidden';
    const b = h.querySelector<HTMLElement>('.data-table-sort');
    if (b && v.state === 'hovered') b.dataset.hover = '1';
    act(h);
  },
  force: v =>
    v.state === 'focused'
      ? { '.data-table-sort': ['focus-visible'] }
      : undefined,
  text: { header: el => el.querySelector('.data-table-sort') ?? el },
  toVariant: (_, el) => ({
    ...look(el),
    sort:
      el.getAttribute('aria-sort') ??
      (el.querySelector('.data-table-sort') ? 'none' : 'not sortable'),
    state: 'default',
  }),
};
const cell: KitSet = {
  name: 'Components/DataTable/Cell',
  code: 'DataTable draws its cells from `columns` and `data`.',
  of: DataTable,
  at: '.data-table tbody td, .data-table tbody th',
  when: (_, el) => !el.children.length && !!el.textContent,
  description:
    'One cell of text in a DataTable row. The row behind it draws the line and the hovered fill.',
  width: 180,
  gap: 24,
  axes: {
    isNarrow: B,
    isBordered: B,
    align: ['left', 'centered', 'right'],
    isRowHeader: B,
    selected: B,
  },
  cols: 'selected',
  render: v => (
    <DataTable
      {...T}
      isNarrow={v.isNarrow === 'true'}
      isBordered={v.isBordered === 'true'}
      columns={[
        {
          id: 'v',
          header: 'Customer',
          isRowHeader: v.isRowHeader === 'true',
          align: v.align === 'left' ? undefined : v.align,
        },
      ]}
      selectionMode="multiple"
      selected={v.selected === 'true' ? ['a'] : []}
    />
  ),
  root: h => h.querySelector('tbody tr > :last-child'),
  act: h => {
    h.querySelector('thead')!.style.display = 'none';
    const tr = h.querySelector<HTMLElement>('tbody tr')!;
    (tr.firstElementChild as HTMLElement).style.display = 'none';
    (tr.lastElementChild as HTMLElement).style.backgroundColor =
      getComputedStyle(tr).backgroundColor;
  },
  text: { children: ':root' },
  toVariant: (_, el) => ({
    ...look(el),
    isRowHeader: String(el.tagName === 'TH'),
    selected: String(!!el.closest('tr')?.classList.contains('is-selected')),
  }),
};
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
const content: KitSet = {
  name: 'Components/DataTable/Cell/Content',
  code: 'DataTable draws its cells from `columns` and `data`. The `cell` of a column puts components in them.',
  of: DataTable,
  at: '.data-table tbody td',
  when: (_, el) =>
    !!el.children.length &&
    [...el.childNodes].every(c =>
      (c as Element).matches?.(
        '.tag, .button, .dropdown, [data-kit-name="children"]'
      )
    ),
  description:
    'A cell of a DataTable row that holds components in place of text: a tag, buttons, a menu. Put them in the `children` slot.',
  width: 180,
  gap: 24,
  axes: {
    isNarrow: B,
    isBordered: B,
    align: ['left', 'centered', 'right'],
    selected: B,
  },
  cols: 'selected',
  render: v => (
    <DataTable
      {...T}
      isNarrow={v.isNarrow === 'true'}
      isBordered={v.isBordered === 'true'}
      columns={[
        {
          id: 'v',
          header: 'Status',
          cell: () => (
            <Tag color="success" isLight>
              Paid
            </Tag>
          ),
          align: v.align === 'left' ? undefined : v.align,
        },
      ]}
      selectionMode="multiple"
      selected={v.selected === 'true' ? ['a'] : []}
    />
  ),
  root: cell.root,
  act: cell.act,
  slots: { children: held },
  toVariant: (_, el) => ({
    ...look(el),
    selected: String(!!el.closest('tr')?.classList.contains('is-selected')),
  }),
};
const STATES = [
  'default',
  'sorted',
  'selected',
  'loading',
  'empty',
  'noResults',
] as const;
const Actions = ({ n }: { n: number }) => (
  <>
    {n > 0 && <span>{n} selected</span>}
    <Button>
      <Icon name="download" />
      <span>Export</span>
    </Button>
    {n > 0 && (
      <Button color="danger" isOutlined>
        Delete
      </Button>
    )}
  </>
);
const base = {
  caption: 'Invoices',
  columns,
  isFullwidth: true,
  hasSearch: true,
  selectionMode: 'multiple' as const,
  pageSize: 5,
};
export default kit({
  name: 'DataTable',
  group: 'Components',
  sets: [
    head,
    cell,
    content,
    {
      name: 'Components/DataTable',
      code: (v, p) => {
        const bar = p.on('hasToolbar');
        p.none('toolbar', 'columns', 'rows');
        return {
          data: () => {},
          hasSearch: bar && p.on('hasSearch'),
          toolbar: bar && p.on('hasActions') ? () => {} : undefined,
          pageSize: p.on('hasPagination') ? 5 : undefined,
          defaultSort:
            v.state === 'sorted'
              ? [{ id: 'amount', direction: 'descending' }]
              : undefined,
          selected: undefined,
          defaultSelected:
            v.state === 'selected' ? ['INV-1041', 'INV-1039'] : undefined,
          defaultSearch: undefined,
          empty: v.state === 'empty' ? () => {} : undefined,
          noResults: v.state === 'noResults' ? () => {} : undefined,
        };
      },
      of: DataTable,
      description:
        'A table of records people can sort, search, page through and select rows from.',
      width: 860,
      gap: 64,
      expose: false,
      act: table,
      axes: { isStriped: B, isNarrow: B, state: STATES },
      cols: 'isNarrow',
      render: v => (
        <DataTable<any>
          {...base}
          isStriped={v.isStriped === 'true'}
          isNarrow={v.isNarrow === 'true'}
          data={v.state === 'empty' ? [] : rows}
          loading={v.state === 'loading'}
          defaultSort={
            v.state === 'sorted'
              ? [{ id: 'amount', direction: 'descending' }]
              : []
          }
          selected={v.state === 'selected' ? ['INV-1041', 'INV-1039'] : []}
          defaultSearch={v.state === 'noResults' ? 'kraken' : ''}
          toolbar={() => <Actions n={v.state === 'selected' ? 2 : 0} />}
          empty={
            <EmptyState
              size="small"
              icon={<Icon name="file-invoice" />}
              title="No invoices yet"
              titleAs="h3"
              description="Invoices you send show up here."
            >
              <EmptyState.Actions>
                <Button color="primary">New invoice</Button>
                <Button>Import</Button>
              </EmptyState.Actions>
            </EmptyState>
          }
          noResults={
            <EmptyState
              size="small"
              icon={<Icon name="search" />}
              title="No invoices match “kraken”"
              titleAs="h3"
              description="Check the spelling, or clear the search."
            >
              <EmptyState.Actions>
                <Button>Clear search</Button>
                <Button>See all invoices</Button>
              </EmptyState.Actions>
            </EmptyState>
          }
        />
      ),
      text: { caption: 'caption' },
      show: {
        hasToolbar: '.data-table-toolbar',
        hasSearch: '.data-table-toolbar > .field',
        hasActions: '.data-table-actions',
        hasPagination: '.pages',
      },
      slots: {
        toolbar: '.data-table-actions',
        columns: 'thead',
        rows: 'tbody',
      },
      toVariant: p => ({ state: p.loading ? 'loading' : 'default' }),
    },
  ],
  examples: [
    {
      title: 'Invoices, with two rows selected',
      note: 'The actions for the selected rows show up in the toolbar, next to how many there are. The cells with a tag or a button are DataTable/Cell/Content.',
      width: 860,
      act: table,
      render: () => (
        <DataTable<any>
          {...base}
          columns={[
            ...columns,
            {
              id: 'send',
              header: 'Reminder',
              align: 'right',
              cell: () => <Button size="small">Send</Button>,
            },
          ]}
          data={rows}
          selected={['INV-1042', 'INV-1040']}
          defaultSort={[{ id: 'due', direction: 'descending' }]}
          toolbar={() => <Actions n={2} />}
        />
      ),
    },
    {
      title: 'A short list, without tools',
      note: 'Leave out the search and the pages when everything fits on one screen.',
      width: 860,
      act: table,
      render: () => (
        <DataTable<any>
          caption="Overdue"
          columns={columns.slice(0, 2).concat(columns.slice(3))}
          data={rows.filter(r => r.status === 'Overdue').slice(0, 4)}
          isFullwidth
          isNarrow
          defaultSort={[{ id: 'amount', direction: 'descending' }]}
        />
      ),
    },
  ],
  docs: {
    summary:
      'A table of records that people can sort, search, page through and pick rows from.',
    anatomy: [
      ['caption', 'Names the table.'],
      [
        'toolbar',
        'A search field at the start and your own controls at the end: filters, a download, actions on the selected rows.',
      ],
      [
        'header cells',
        'DataTable/HeaderCell. A sortable one is a button with an arrow.',
      ],
      [
        'rows',
        'Cells from DataTable/Cell, and DataTable/Cell/Content for a tag, a button or a menu. Edit them in the `rows` slot.',
      ],
      [
        'checkboxes',
        'One for each row, and one in the header for the whole page.',
      ],
      ['pagination', 'The page numbers, when there is more than one page.'],
    ],
    usage: [
      'Start from the `state` closest to your screen, then change the cells inside the `columns` and `rows` slots.',
      'Use DataTable when people have to sort, search or select. Use Table for a few rows people only read.',
      'Align numbers and money to the right, header and cells both, so the digits line up.',
      '`isBordered` is an axis on HeaderCell and Cell. Set it on every cell.',
      'The columns share the width evenly, and a row grows with its text. In the browser a column is as wide as its text asks for.',
      '`isHoverable` gives a row under the pointer the hovered fill, surface/background-hover.',
    ],
    dos: [
      'Sort by what people look for first, such as the newest or the largest.',
      'Say what the table holds in its caption.',
      'Show an EmptyState with a next step when there are no rows.',
    ],
    donts: [
      "Don't make every column sortable. Skip the ones nobody sorts by.",
      "Don't hide the actions for selected rows in a menu when there are only one or two.",
      "Don't put long text in a cell. Link to the record.",
    ],
    states: [
      'sorted: one header shows an arrow up or down. The other sortable ones show a faint double arrow.',
      'selected: the row is filled and its box is checked. The header box is mixed when only some rows are picked.',
      '`loading`: a page of skeleton rows under the header.',
      'empty: no records at all. noResults: the search let nothing through.',
    ],
    a11y: [
      'It is a native table. Headers are column headers, and one column can name each row.',
      'A sortable header is a real button, and the sorted one says which way it is sorted.',
      'Each checkbox is named for its row.',
      'After a search or a page change, a status message says how many rows match or which are shown.',
      'A wide table with `isResponsive` scrolls sideways from the keyboard too.',
    ],
    props: [
      'columns',
      'data',
      'caption',
      'isBordered',
      'isStriped',
      'isNarrow',
      'isHoverable',
      'isFullwidth',
      'isResponsive',
      'hasSearch',
      'toolbar',
      'loading',
      'empty',
      'noResults',
      'sort',
      'selectionMode',
      'selected',
      'pageSize',
      'page',
      'search',
    ],
  },
});
