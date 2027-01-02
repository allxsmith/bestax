import {
  TreeView,
  Box,
  Title,
  Paragraph,
  Button,
  Buttons,
} from '@allxsmith/bestax-bulma';
import { kit, val, type V } from 'kit';
const Item = TreeView.Item as any;
const SIZES = ['normal', 'small', 'medium', 'large'] as const;
const sized = (v: V) => (v.size === 'normal' ? undefined : val(v.size));
const li = (el: Element) => el.closest('.tree-view-item')!;
/** A loading or failed row has no value of its own, so React gives it no Item. */
const isStatus = (el: Element) =>
  !!el.querySelector(':scope > .tree-view-toggle .loader, :scope > .button') ||
  li(el).getAttribute('data-status') !== null;
const sizeOf = (el: Element) =>
  SIZES.find(s => el.closest('.tree-view')?.classList.contains('is-' + s)) ??
  'normal';
const stateForce: Record<string, string[]> = {
  hovered: ['hover'],
  active: ['active'],
};
/** Hides what surrounds the part that is drawn. */
const alone = (h: HTMLElement, sel: string) => {
  h.style.visibility = 'hidden';
  h.querySelector<HTMLElement>(sel)!.style.visibility = 'visible';
};
const row = (v: V) => (
  <TreeView
    aria-label="Files"
    size={sized(v)}
    selectionMode={v.checked === 'none' ? 'single' : 'checkbox'}
    defaultSelected={v.state === 'selected' ? 'a' : null}
    defaultExpanded={v.expanded === 'true' ? ['a'] : []}
    defaultChecked={
      v.checked === 'true' ? ['a'] : v.checked === 'mixed' ? ['b'] : []
    }
  >
    <Item
      value="a"
      label="Documents"
      icon="folder"
      disabled={v.state === 'disabled'}
      hasChildren={v.expanded !== 'none'}
    >
      {v.checked === 'mixed'
        ? [
            <Item key="b" value="b" label="B" />,
            <Item key="c" value="c" label="C" />,
          ]
        : null}
    </Item>
  </TreeView>
);
// The mixed state needs children, so a leaf that is mixed cannot happen; it is drawn as a closed parent's box without its chevron.
const files = (
  <>
    <Item value="src" label="src" icon="folder">
      <Item value="components" label="components" icon="folder">
        <Item value="button" label="Button.tsx" icon="file" />
        <Item value="card" label="Card.tsx" icon="file" />
      </Item>
      <Item value="index" label="index.ts" icon="file" />
    </Item>
    <Item value="docs" label="docs" icon="folder">
      <Item value="intro" label="intro.md" icon="file" />
    </Item>
    <Item value="readme" label="README.md" icon="file" />
  </>
);
const rights = (
  <>
    <Item value="projects" label="Projects">
      <Item value="view" label="View projects" />
      <Item value="edit" label="Edit projects" />
      <Item value="delete" label="Delete projects" disabled />
    </Item>
    <Item value="billing" label="Billing">
      <Item value="invoices" label="View invoices" />
    </Item>
    <Item value="members" label="Members" />
  </>
);
const tree = (el: Element) =>
  el.matches('.tree-view') ? el : el.querySelector('.tree-view');
const group = (el: Element) =>
  el.matches('.tree-view-group') ? el : el.querySelector('.tree-view-group');
export default kit({
  name: 'TreeView',
  group: 'Components',
  sets: [
    {
      name: 'Components/TreeView/Item',
      code: (v, p) => (
        <Item
          value={() => {}}
          label={p.text('label')}
          icon={p.on('hasIcon') ? p.icon('icon') : undefined}
          disabled={v.state === 'disabled'}
        >
          {v.expanded === 'none' ? null : () => {}}
        </Item>
      ),
      of: Item,
      at: '.tree-view-row',
      when: (_p, el) => !isStatus(el),
      description:
        'One row of the tree. `expanded` is none for an item with nothing under it, and `checked` is none in a tree without boxes.',
      axes: {
        expanded: ['none', 'false', 'true'],
        checked: ['none', 'false', 'true', 'mixed'],
        size: SIZES,
        state: [
          'default',
          'hovered',
          'focused',
          'active',
          'selected',
          'disabled',
        ],
      },
      width: 260,
      render: row,
      root: h => h.querySelector('.tree-view-row'),
      act: (h, v) => {
        const it = h.querySelector('.tree-view-item')!;
        if (v.expanded === 'none') it.removeAttribute('aria-expanded');
        if (v.state === 'focused')
          it.setAttribute('data-kit-force', 'focus,focus-visible');
        for (const q of h.querySelectorAll<HTMLElement>('.tree-view-group'))
          q.style.display = 'none';
      },
      force: v =>
        stateForce[v.state]
          ? { '.tree-view-row': stateForce[v.state] }
          : undefined,
      toVariant: (_p, el) => {
        const i = li(el),
          c = i.getAttribute('aria-checked'),
          x = i.getAttribute('aria-expanded');
        return {
          expanded: x ?? 'none',
          checked: c ?? 'none',
          size: sizeOf(el),
          state: i.getAttribute('aria-disabled')
            ? 'disabled'
            : el.classList.contains('is-selected')
              ? 'selected'
              : 'default',
        };
      },
      text: { label: '.tree-view-label' },
      show: { hasIcon: '.tree-view-icon' },
      swap: { icon: '.tree-view-icon' },
      names: { '.tree-view-row': 'Item' },
    },
    {
      name: 'Components/TreeView/Status row',
      code: 'TreeView.Item draws it while `isLoading` is on, or for `loadError`.',
      of: Item,
      at: '.tree-view-row',
      when: (_p, el) => isStatus(el),
      description:
        'The row inside an open item while its children load, or after loading failed.',
      axes: {
        kind: ['loading', 'error'],
        size: SIZES,
        state: ['default', 'focused'],
      },
      width: 400,
      root: h => h.querySelector('.tree-view-group .tree-view-row'),
      render: v => (
        <TreeView aria-label="Files" size={sized(v)} defaultExpanded={['a']}>
          <Item
            value="a"
            label="Shared"
            icon="folder"
            hasChildren
            isLoading={v.kind === 'loading'}
            loadError={v.kind === 'error' ? 'Could not load.' : undefined}
            onRetry={() => {}}
          />
        </TreeView>
      ),
      act: (h, v) => {
        alone(h, '.tree-view-group .tree-view-row');
        const r = h.querySelector('.tree-view-group .tree-view-item')!;
        r.setAttribute('data-status', '');
        if (v.state === 'focused')
          r.setAttribute('data-kit-force', 'focus,focus-visible');
      },
      toVariant: (_p, el) => ({
        kind: el.querySelector('.loader') ? 'loading' : 'error',
        size: sizeOf(el),
        state: 'default',
      }),
      text: {
        loadingLabel: el =>
          el.querySelector('.loader')
            ? el.querySelector('.tree-view-label')
            : null,
        loadError: el =>
          el.querySelector('.loader')
            ? null
            : el.querySelector('.tree-view-label'),
        retryLabel: '.button',
      },
      names: { '.tree-view-row': 'Status row' },
    },
    {
      name: 'Components/TreeView/Group',
      code: (_v, p) => (
        <Item value={() => {}} label={() => {}}>
          {p.slot('children')}
        </Item>
      ),
      of: Item,
      at: '.tree-view-group',
      description:
        'The items under an open parent, with the guide line and the indent. Put it right after the parent, with items or more groups in its slot.',
      axes: { size: SIZES },
      width: 260,
      root: h => h.querySelector('[data-group]'),
      toVariant: (_p, el) => ({ size: sizeOf(el) }),
      render: v => (
        <TreeView aria-label="Files" size={sized(v)} defaultExpanded={['a']}>
          <Item value="a" label="Documents" icon="folder">
            <Item value="b" label="Brand guide.pdf" icon="file" />
            <Item value="c" label="Launch plan.docx" icon="file" />
          </Item>
        </TreeView>
      ),
      act: h => {
        const g = h.querySelector('.tree-view-group')!;
        const w = document.createElement('div');
        w.setAttribute('data-group', '');
        w.setAttribute('data-kit-name', 'Group');
        g.before(w);
        w.append(g);
        alone(h, '.tree-view-group');
      },
      // an instance takes in the margins on both sides, which are the padding of the drawn group
      inset: el => {
        const s = getComputedStyle(el);
        return [0, -parseFloat(s.marginRight), 0, -parseFloat(s.marginLeft)];
      },
      slots: { children: group },
    },
    {
      name: 'Components/TreeView',
      code: (_v, p) => ({
        defaultExpanded: undefined,
        defaultSelected: undefined,
        defaultChecked: undefined,
        children: p.slot('children'),
      }),
      of: TreeView,
      description:
        'A tree of items to browse and pick from, the way a file explorer works. Edit the items and groups in the slot.',
      axes: {
        selectionMode: ['none', 'single', 'checkbox', 'checkbox-independent'],
        size: SIZES,
      },
      width: 400 /* one for all sizes, so a tree keeps its width when the size changes */,
      render: v => (
        <div data-kit-name="TreeView">
          <TreeView
            aria-label="Files"
            size={sized(v)}
            selectionMode={v.selectionMode as 'none'}
            defaultExpanded={['src', 'components', 'projects']}
            defaultSelected="card"
            defaultChecked={[
              'view',
              ...(v.selectionMode === 'checkbox-independent'
                ? ['projects']
                : []),
            ]}
          >
            {v.selectionMode.startsWith('checkbox') ? rights : files}
          </TreeView>
        </div>
      ),
      slots: { children: tree },
      names: { '.tree-view': 'items', '.tree-view-item': 'item' },
    },
  ],
  examples: [
    {
      title: 'File browser',
      note: 'One item is picked at a time, and the panel beside the tree shows it.',
      width: 900,
      render: () => (
        <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start' }}>
          <div style={{ width: 280, flexShrink: 0 }}>
            <TreeView
              aria-label="Files"
              selectionMode="single"
              defaultSelected="card"
              defaultExpanded={['src', 'components']}
            >
              {files}
            </TreeView>
          </div>
          <Box style={{ flex: 1 }}>
            <Title size="5">Card.tsx</Title>
            <Paragraph>Changed on Tuesday. 214 lines.</Paragraph>
          </Box>
        </div>
      ),
    },
    {
      title: 'Permissions',
      note: 'Checking a parent checks everything under it. With only some checked, the parent is mixed.',
      render: () => (
        <>
          <TreeView
            aria-label="Permissions"
            selectionMode="checkbox"
            defaultChecked={['view', 'members']}
            defaultExpanded={['projects', 'billing']}
          >
            {rights}
          </TreeView>
          <Buttons mt="4">
            <Button color="primary">Save</Button>
            <Button>Cancel</Button>
          </Buttons>
        </>
      ),
    },
    {
      title: 'Folders that load as they open',
      note: 'A folder shows a loading row while its contents arrive, and a Retry button when they do not.',
      render: () => (
        <TreeView
          aria-label="Shared folders"
          defaultExpanded={['home', 'shared']}
        >
          <Item value="home" label="Home" icon="folder" hasChildren isLoading />
          <Item
            value="shared"
            label="Shared"
            icon="folder"
            hasChildren
            loadError="Could not load."
            onRetry={() => {}}
          />
          <Item value="archive" label="Archive" icon="folder" hasChildren />
        </TreeView>
      ),
    },
  ],
  docs: {
    summary:
      'A tree of items to browse and pick from, such as files, folders, permissions or categories.',
    anatomy: [
      [
        'item',
        'One row, as wide as the tree. The chevron keeps its space on every row, so labels line up.',
      ],
      [
        'chevron',
        'Points to the end of the line while closed and down while open. `expanded` none hides it.',
      ],
      [
        'box',
        'A Checkbox, in the two checkbox modes only. Set it with `checked`.',
      ],
      [
        'icon',
        'Optional. Turn it on with `hasIcon` and choose it with `icon`.',
      ],
      [
        'group',
        'The items under an open parent, with a guide line and an indent.',
      ],
      [
        'status row',
        'Takes the place of the items while they load or after loading failed.',
      ],
    ],
    usage: [
      'Build a tree from items and groups: an open item, then a Group with its children in the slot. Nest groups as deep as you need.',
      'Keep one `size` through the whole tree. The indent, the chevron and the padding follow it.',
      'In checkbox mode a parent is checked, unchecked or mixed by what is under it. In checkbox-independent each box stands for its own item and is never mixed.',
      'Use Menu for site navigation, where each item is a link.',
    ],
    dos: [
      'Keep labels short. They share the row with the indent.',
      'Open the branch that holds the selected item when the page loads.',
    ],
    donts: [
      "Don't use a tree for a list with one level.",
      "Don't mix items with boxes and items without in one tree.",
    ],
    states: [
      'hovered and active tint the row, and focused draws a ring around it.',
      'selected fills the row, in single mode only.',
      'A disabled item stays readable and reachable from the keyboard, but it cannot be picked, checked or opened. It is never mixed.',
      'loading and error are the `isLoading` and `loadError` props of the parent item.',
    ],
    a11y: [
      'The tree needs a name, from a visible heading or an `aria-label`.',
      'It is one tab stop. The arrow keys move between items, and Right and Left open and close them.',
      'Selecting never follows focus: Enter, Space or a click picks an item.',
      'Each item tells a screen reader its name, its level and its place among the items beside it, and whether it is open, selected or checked.',
      'Disabled items stay reachable from the keys, so a screen reader finds them.',
    ],
    props: [
      'selectionMode',
      'size',
      'loadingLabel',
      'retryLabel',
      'TreeView.Item.label',
      'TreeView.Item.icon',
      'TreeView.Item.hasChildren',
      'TreeView.Item.isLoading',
      'TreeView.Item.loadError',
      'TreeView.Item.disabled',
    ],
  },
});
