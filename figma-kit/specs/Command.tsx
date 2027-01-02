import type { ReactNode } from 'react';
import {
  Command,
  Icon,
  Kbd,
  Tag,
  Button,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { kit, type KitSet } from 'kit';
const C = Command as any;
const K = Kbd as any;
const keys = (...k: string[]) =>
  k.length > 1 ? (
    <K.Group separator="then">
      {k.map(x => (
        <Kbd key={x}>{x}</Kbd>
      ))}
    </K.Group>
  ) : (
    <Kbd>{k[0]}</Kbd>
  );
type A = {
  v: string;
  label: string;
  icon: string;
  hint?: ReactNode;
  description?: string;
  disabled?: boolean;
};
const GO: A[] = [
  { v: 'dash', label: 'Go to dashboard', icon: 'home', hint: keys('G', 'D') },
  {
    v: 'inv',
    label: 'Go to invoices',
    icon: 'file-invoice',
    hint: keys('G', 'I'),
  },
  {
    v: 'people',
    label: 'Go to customers',
    icon: 'users',
    hint: keys('G', 'C'),
  },
];
const DO: A[] = [
  { v: 'new', label: 'New invoice', icon: 'plus', hint: keys('C') },
  {
    v: 'export',
    label: 'Export this month',
    icon: 'download',
    description: 'A CSV file of every invoice sent in December.',
  },
  { v: 'archive', label: 'Archive project', icon: 'folder', disabled: true },
];
const SET: A[] = [
  {
    v: 'dark',
    label: 'Dark mode',
    icon: 'moon',
    hint: (
      <Tag color="info" isLight>
        New
      </Tag>
    ),
  },
  { v: 'help', label: 'Help and feedback', icon: 'question-circle' },
];
const Item = (a: A) => (
  <C.Item
    key={a.v}
    value={a.v}
    disabled={a.disabled}
    icon={<Icon name={a.icon} />}
    hint={a.hint}
    description={a.description}
  >
    {a.label}
  </C.Item>
);
const Body = ({
  groups,
  query,
  loading,
}: {
  groups: [string, A[]][];
  query?: boolean;
  loading?: boolean;
}) => (
  <>
    <C.Input
      iconLeftName="search"
      placeholder="Search or run a command"
      isLoading={loading}
    />
    {groups.length ? (
      <C.List>
        {groups.map(([g, as]) => (
          <C.Group key={g} label={g}>
            <div className="items">{as.map(Item)}</div>
          </C.Group>
        ))}
      </C.List>
    ) : (
      <C.Empty>{query ? 'No command matches “refund”' : 'No results'}</C.Empty>
    )}
  </>
);
const ALL: [string, A[]][] = [
  ['Go to', GO],
  ['Actions', DO],
];
const FOUND: [string, A[]][] = [
  ['Go to', [GO[1]]],
  ['Actions', [DO[0], DO[1]]],
];
// The highlight follows the keyboard. Here it is put on the first item.
const light = (h: HTMLElement) => {
  h.querySelector('.command-item')?.classList.add('is-active');
  for (const m of h.querySelectorAll<HTMLElement>('.modal'))
    m.style.height = `${m.offsetHeight}px`;
};
const STATES = ['default', 'typed', 'loading', 'noResults'] as const;
const look = (s: string) =>
  s === 'noResults'
    ? { groups: [], query: true }
    : { groups: s === 'typed' ? FOUND : ALL, loading: s === 'loading' };
const typed = (s: string) =>
  s === 'noResults' ? 'refund' : s === 'typed' ? 'inv' : '';
const stage = (node: ReactNode, height: number) => (
  <div style={{ position: 'relative', height, transform: 'translate(0,0)' }}>
    {node}
  </div>
);
const sets: KitSet[] = [
  {
    name: 'Components/Command/Item',
    code: () => ({ value: () => {} }),
    of: C.Item,
    width: 560,
    gap: 24,
    description: 'One thing to do in a Command, Command.Item.',
    axes: { state: ['default', 'hovered', 'active', 'disabled'] },
    render: v => (
      <Command label="Commands">
        <C.List>
          <C.Item
            value="a"
            disabled={v.state === 'disabled'}
            icon={<Icon name="file-invoice" />}
            description="Everything you sent, and what is still open."
            hint={keys('G', 'I')}
          >
            Go to invoices
          </C.Item>
        </C.List>
      </Command>
    ),
    root: h => h.querySelector('.command-item'),
    act: (h, v) => {
      h.querySelector<HTMLElement>('.command')!.style.cssText +=
        ';border:0;padding:0';
      h.querySelector('.command-item')!.classList.toggle(
        'is-active',
        v.state === 'active'
      );
      /* the text already takes the room that is left */ h.querySelector<HTMLElement>(
        '.command-item-hint'
      )!.style.marginInlineStart = '0';
    },
    force: v =>
      v.state === 'hovered' ? { '.command-item': ['hover'] } : undefined,
    text: {
      children: '.command-item-label',
      description: '.command-item-description',
    },
    show: {
      hasIcon: '.command-item-icon',
      hasDescription: { sel: '.command-item-description', def: false },
      hasHint: '.command-item-hint',
    },
    swap: { icon: '.command-item-icon .icon' },
    slots: { hint: '.command-item-hint' },
    toVariant: (p, el) => ({
      state: p.disabled
        ? 'disabled'
        : el.classList.contains('is-active')
          ? 'active'
          : 'default',
    }),
  },
  {
    name: 'Components/Command/Group',
    of: C.Group,
    width: 560,
    description:
      'Items under a heading, Command.Group. Every group after the first has a line above it.',
    axes: { divider: ['false', 'true'] },
    render: v => (
      <Command label="Commands">
        <C.List>
          {v.divider === 'true' && (
            <C.Group label="Before">
              <C.Item value="z">Before</C.Item>
            </C.Group>
          )}
          <C.Group label="Actions">
            <div className="items">
              {DO.slice(0, 2).map(a => Item({ ...a, description: undefined }))}
            </div>
          </C.Group>
        </C.List>
      </Command>
    ),
    root: h => h.querySelector('.command-group:last-child'),
    act: h => {
      const c = h.querySelector<HTMLElement>('.command')!;
      c.style.cssText += ';border:0;padding:0';
      c.querySelector<HTMLElement>('.control')?.remove();
      const g = h.querySelectorAll<HTMLElement>('.command-group');
      if (g.length > 1) g[0].style.visibility = 'hidden';
      h.querySelectorAll('.is-active').forEach(e =>
        e.classList.remove('is-active')
      );
    },
    text: { label: '.command-group-label' },
    slots: { children: '.items' },
    toVariant: (_, el) => ({ divider: String(!!el.previousElementSibling) }),
  },
  {
    name: 'Components/Command',
    code: (v, p) => (
      <Command>
        <C.Input
          iconLeftName="search"
          placeholder="Search or run a command"
          isLoading={v.state === 'loading'}
        />
        {v.state === 'noResults' ? (
          <C.Empty>{p.text('empty')}</C.Empty>
        ) : (
          <C.List>{p.parts('children')}</C.List>
        )}
      </Command>
    ),
    of: Command,
    width: 560,
    description: 'A search field over a list of things to do.',
    axes: { state: STATES },
    cols: 'state',
    render: v => (
      <Command label="Commands" query={typed(v.state)} onQueryChange={() => {}}>
        <Body {...(look(v.state) as any)} />
      </Command>
    ),
    act: light,
    slots: { children: '.command-list' },
    text: { empty: '.command-empty' },
    toVariant: (p, el) => ({
      state: el.querySelector('.command-empty')
        ? 'noResults'
        : el.querySelector('.is-loading')
          ? 'loading'
          : p.query
            ? 'typed'
            : 'default',
    }),
  },
  {
    name: 'Components/Command/Dialog',
    code: () => (
      <C.Dialog
        shortcut="mod+k"
        placeholder="Search or run a command"
        actions={(() => {}) as any}
      />
    ),
    of: C.Dialog,
    solo: true,
    width: 1000,
    description:
      'The same Command in a box over the page, opened with a shortcut such as Ctrl K.',
    axes: { state: ['default', 'noResults'] },
    root: h => h.querySelector('.modal'),
    render: v =>
      stage(
        <C.Dialog
          open
          label="Commands"
          portal={false}
          query={typed(v.state)}
          onQueryChange={() => {}}
        >
          <Body {...(look(v.state) as any)} />
        </C.Dialog>,
        740
      ),
    act: light,
    toVariant: p => ({ state: p.query ? 'noResults' : 'default' }),
  },
];
export default kit({
  name: 'Command',
  group: 'Components',
  sets,
  examples: [
    {
      title: 'Opened over a page with Ctrl K',
      note: 'It stands near the top, so the field stays put while the list gets longer and shorter.',
      width: 900,
      act: light,
      render: () =>
        stage(
          <>
            <div
              style={{
                padding: 24,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Paragraph mb="0" textWeight="semibold">
                Invoices
              </Paragraph>
              <Button>Search</Button>
            </div>
            <C.Dialog open label="Commands" portal={false}>
              <Body groups={ALL} />
            </C.Dialog>
          </>,
          680
        ),
    },
    {
      title: 'On the page',
      note: 'Inline, it suits a start page or a side panel.',
      width: 480,
      act: light,
      render: () => (
        <Command label="Commands">
          <Body
            groups={[
              ['Actions', DO.slice(0, 2)],
              ['Settings', SET],
            ]}
          />
        </Command>
      ),
    },
  ],
  docs: {
    summary:
      'A search field over a list of things to do, on the page or in a dialog that a shortcut opens.',
    anatomy: [
      [
        'field',
        'An Input with a magnifier. Focus stays here while the arrow keys move through the list.',
      ],
      ['group', 'Command/Group, a heading over related items.'],
      [
        'item',
        'Command/Item. It has a label, and an icon, a description and a hint when you turn them on.',
      ],
      ['hint', 'A slot for the keys that do the same thing, or a Tag.'],
      ['empty', 'The line in place of the list when nothing matches.'],
    ],
    usage: [
      'Use Command for things to do and places to go. To pick a value for a form, use Combobox.',
      'Use Command/Dialog for a palette anyone can open from anywhere. Resize it to the screen, and select the Command inside it to change its items.',
      'Put items in the `children` slot. Use the group with `divider` on for every group after the first.',
      'In an item, set `state` before you change the `hint` slot. A hint you changed keeps the colors of the state it was changed in: reset it and change it again after switching the state.',
      'The list scrolls after 320px.',
    ],
    dos: [
      'Start each label with a verb: Go to, New, Export.',
      'Show the shortcut for an item in its hint, so people learn it.',
      'Say what was searched for when nothing matches.',
    ],
    donts: [
      "Don't make it the only way to reach something.",
      "Don't use more than one line of description.",
      "Don't show more than a few groups before anyone types.",
    ],
    states: [
      'hovered: the pointer is over an item.',
      'active: the item Enter will run. One item at most.',
      "disabled: the item shows but can't run.",
      'loading: a spinner in the field while results come in.',
      'noResults: nothing matches.',
    ],
    a11y: [
      'Focus stays in the field, and the active item is announced from there.',
      'An item is read by its label first, then its description and hint. Its icon is hidden.',
      'The arrow keys reach a disabled item, but it never runs.',
      'The no results line is announced when typing brings it up.',
      'The dialog takes focus when it opens, and Escape closes it.',
    ],
    props: [
      'actions',
      'placeholder',
      'empty',
      'children',
      'label',
      'query',
      'Command.Input.isLoading',
      'Command.Group.label',
      'Command.Item.icon',
      'Command.Item.description',
      'Command.Item.hint',
      'Command.Item.disabled',
      'Command.Dialog.open',
      'Command.Dialog.shortcut',
    ],
  },
});
