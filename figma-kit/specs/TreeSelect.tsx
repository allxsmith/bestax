import { TreeSelect } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
import { typed, words } from './_field';
const size = (v?: string) =>
  v === 'normal' || v === undefined ? undefined : (v as 'small');
const sizes = ['normal', 'small', 'medium', 'large'];
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const only = (host: HTMLElement, el: Element | null) => {
  host.style.visibility = 'hidden';
  (el as HTMLElement | null)?.style.setProperty('visibility', 'visible');
};
const type = (i: HTMLInputElement, text: string) => {
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value'
  )!.set!.call(i, text);
  i.dispatchEvent(new Event('input', { bubbles: true }));
};
// The tree sticks out 4 px at both sides for a focus ring. Without that it is as wide as the rows, which Figma can lay out.
const flat = (h: Element) => {
  const t = h.querySelector<HTMLElement>('.tree-select-panel > .tree-view');
  if (t) {
    t.style.marginInline = '0';
    t.style.paddingInline = '0';
  }
};
const open = async (h: Element, text?: string) => {
  h.querySelector<HTMLElement>('input.input[role=combobox]')?.click();
  await wait(80);
  const s = h.querySelector<HTMLInputElement>(
    '.picker-popover input[type=search]'
  );
  if (text && s) {
    type(s, text);
    await wait(80);
  }
  (document.activeElement as HTMLElement | null)?.blur();
  flat(h);
};
const PLACES = [
  {
    value: 'docs',
    label: 'Documents',
    icon: 'folder',
    children: [
      { value: 'invoices', label: 'Invoices', icon: 'folder' },
      { value: 'contracts', label: 'Contracts', icon: 'folder' },
    ],
  },
  {
    value: 'photos',
    label: 'Photos',
    icon: 'folder',
    children: [{ value: 'events', label: 'Events', icon: 'folder' }],
  },
  { value: 'archive', label: 'Archive', icon: 'folder' },
];
const REGIONS = [
  {
    value: 'europe',
    label: 'Europe',
    children: [
      { value: 'france', label: 'France' },
      { value: 'norway', label: 'Norway' },
      { value: 'spain', label: 'Spain' },
    ],
  },
  {
    value: 'africa',
    label: 'Africa',
    children: [{ value: 'kenya', label: 'Kenya' }],
  },
];
// The open panel covers the tags, so they come before the field, in the same place.
const under = (h: HTMLElement) => {
  const t = h.querySelector<HTMLElement>('.tags'),
    f = h.querySelector<HTMLElement>('.tree-select'),
    c = f?.parentElement;
  if (!t || !f || !c) return;
  const a = t.getBoundingClientRect(),
    b = f.getBoundingClientRect(),
    row = t.parentElement!;
  c.style.height = c.getBoundingClientRect().height + 'px';
  f.style.position = 'relative';
  f.prepend(t);
  if (row !== c) row.remove();
  Object.assign(t.style, {
    position: 'absolute',
    zIndex: '0',
    left: a.left - b.left + 'px',
    top: a.top - b.top + 'px',
    width: a.width + 'px',
  });
  t.style.setProperty('margin', '0', 'important');
};
// The chevron's drawing grows with the field, while Elements/Icon always holds a 16 px one. A copy React doesn't know stays a plain layer.
const glyph = (h: Element, at: string) =>
  h
    .querySelectorAll(at + ' .icon')
    .forEach(i => i.replaceWith(i.cloneNode(true)));
export default kit({
  name: 'TreeSelect',
  group: 'Form',
  sets: [
    {
      name: 'Form/TreeSelect',
      code: (v, p) => {
        const picked = v.state === 'filled' || v.state === 'open',
          field = p.text(picked ? 'value' : 'placeholder');
        return picked
          ? {
              placeholder: undefined,
              defaultValue: undefined,
              value: () => {},
              onChange: () => {},
              defaultOpen: v.state === 'open',
            }
          : { placeholder: field, defaultValue: undefined };
      },
      of: TreeSelect,
      at: '.control',
      when: (_, el) => !!el.querySelector('.tree-select-chevron'),
      description:
        'The closed field. Its open panel is Form/TreeSelect/Panel. `clearable` shows its button only while `state` is filled.',
      axes: {
        color: ['default', ...COLORS],
        size: sizes,
        state: ['default', 'hovered', 'focused', 'open', 'disabled', 'filled'],
      },
      width: 280,
      render: v => (
        <TreeSelect
          aria-label="Save to"
          placeholder="Pick a folder"
          data={PLACES}
          color={val(v.color)}
          size={size(v.size)}
          disabled={v.state === 'disabled'}
          clearable
          defaultValue={
            v.state === 'filled' || v.state === 'open' ? 'invoices' : null
          }
        />
      ),
      root: h => h.querySelector('.control'),
      act: async (h, v) => {
        if (v.state === 'open') {
          await open(h);
          h.querySelector<HTMLElement>('.picker-popover')!.style.display =
            'none';
        }
        glyph(h, '.tree-select-chevron');
      },
      force: v =>
        v.state === 'hovered'
          ? { 'input.input': ['hover'] }
          : v.state === 'focused'
            ? { 'input.input': ['focus', 'focus-visible'] }
            : undefined,
      toVariant: (p, el) => ({
        state: p.disabled
          ? 'disabled'
          : el.querySelector('[aria-expanded=true]')
            ? 'open'
            : el.querySelector<HTMLInputElement>('input.input')?.value
              ? 'filled'
              : 'default',
      }),
      text: words(
        (el, i) => !!el.querySelector('[aria-expanded=true]') || typed(el, i)
      ),
      show: { clearable: { sel: '.tree-select-clear', def: false } },
    },
    {
      name: 'Form/TreeSelect/Panel',
      code: (_v, p) => ({
        data: () => {},
        defaultExpanded: undefined,
        defaultValue: undefined,
        empty: p.text('emptyMessage'),
        searchable: p.on('searchable'),
        ...p.none('query', 'children'),
      }),
      of: TreeSelect,
      at: '.tree-select-panel',
      description:
        'The panel the field opens, as wide as the field. Put Components/TreeView/Item and Components/TreeView/Group in the `children` slot.',
      axes: { empty: [false, true], size: sizes },
      width: 300,
      cols: 'size',
      solo: true,
      root: h => h.querySelector('.tree-select-panel'),
      render: v => (
        <TreeSelect
          aria-label="Save to"
          data={v.size === 'large' ? [PLACES[0], PLACES[2]] : PLACES}
          searchable
          size={size(v.size)}
          defaultExpanded={['docs']}
          defaultValue="invoices"
          empty="No folders match"
        />
      ),
      act: async (h, v) => {
        await open(h, v.empty === 'true' ? 'inv0' : undefined);
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          'value'
        )!.set!.call(h.querySelector('input[type=search]'), 'inv');
        only(h, h.querySelector('.tree-select-panel'));
      },
      toVariant: (p, el) => ({
        size: p.size ?? 'normal',
        empty: String(!el.querySelector('.tree-view')),
      }),
      text: { query: 'input[type=search]', emptyMessage: '.tree-select-empty' },
      show: { searchable: { sel: '.tree-select-search', def: false } },
      slots: { children: '.tree-view' },
    },
  ],
  examples: [
    {
      title: 'Picking one',
      note: 'The panel opens 4 px under the field, on the picked item, and closes after a pick.',
      render: () => (
        <div style={{ height: 310 }}>
          <TreeSelect
            label="Save to"
            data={PLACES}
            defaultExpanded={['docs']}
            defaultValue="invoices"
          />
        </div>
      ),
      act: h => open(h),
    },
    {
      title: 'Picking several',
      note: 'With `selectionMode` at checkbox, checking a parent checks everything under it, and the picks are tags under the field. The open panel covers them.',
      render: () => (
        <div style={{ height: 310 }}>
          <TreeSelect
            label="Ships to"
            selectionMode="checkbox"
            data={REGIONS}
            defaultExpanded={['europe']}
            defaultValue={['france', 'norway', 'kenya']}
            placeholder="Pick countries"
          />
        </div>
      ),
      act: async h => {
        await open(h);
        under(h);
      },
    },
    {
      title: 'After picking',
      note: 'Set `checkedStrategy` to parent to show Africa in place of every country in it.',
      render: () => (
        <TreeSelect
          label="Ships to"
          selectionMode="checkbox"
          checkedStrategy="parent"
          data={REGIONS}
          defaultValue={['france', 'norway', 'africa']}
          placeholder="Pick countries"
        />
      ),
    },
    {
      title: 'Searching',
      note: 'With `searchable` the panel starts with a search box. It keeps the parents of what matches.',
      render: () => (
        <div style={{ height: 230 }}>
          <TreeSelect label="Save to" data={PLACES} searchable />
        </div>
      ),
      act: h => open(h, 'inv'),
    },
    {
      title: 'Nothing matches',
      render: () => (
        <div style={{ height: 180 }}>
          <TreeSelect
            label="Save to"
            data={PLACES}
            searchable
            empty="No folders match"
          />
        </div>
      ),
      act: h => open(h, 'zz'),
    },
    {
      title: 'With an error',
      render: () => (
        <TreeSelect
          label="Team"
          data={REGIONS}
          color="danger"
          messageColor="danger"
          placeholder="Pick a team"
          message="Pick the team that owns this project."
        />
      ),
    },
  ],
  docs: {
    summary:
      'A form field whose options are a tree, such as folders, places or teams.',
    anatomy: [
      [
        'field',
        "A box that shows the picked item and opens the panel. It can't be typed in.",
      ],
      ['chevron', 'Shows that the field opens.'],
      ['clear button', 'Optional. Turn on `clearable` in the filled state.'],
      [
        'panel',
        'A box with a shadow that holds the tree. The tree scrolls when it is taller than 240 px.',
      ],
      [
        'search box',
        'Optional, at the top of the panel. Turn on `searchable`.',
      ],
      [
        'tags',
        'With `selectionMode` at checkbox, the picks, each with a button that removes it.',
      ],
    ],
    usage: [
      'Use Form/TreeSelect for the closed field and put Form/TreeSelect/Panel 4 px under it for the open one.',
      'In the filled and open states the picked item is the `value` property. In every other state the text is `placeholder`.',
      '`clearable` adds a button that empties the field. It shows only with `state` at filled, since an empty field has nothing to clear.',
      'Edit the items in the `children` slot of the panel. They are Components/TreeView/Item, and Components/TreeView/Group for what is under an open one.',
      'When people can pick several, the field keeps its placeholder and the picks are tags 8 px under it. Use Form/Combobox/Tag in Elements/Tags.',
      'With `selectionMode` at checkbox-independent, checking a parent leaves its children alone.',
      'Put a label above and help text below, as in the examples. In code the `label` and `message` props draw both.',
      'For `isRounded`, bind the corner radius of the field to `radius/rounded`.',
    ],
    dos: [
      'Use it when people know where something sits in the tree.',
      'Turn on search when the tree has more than about 20 items.',
    ],
    donts: [
      "Don't use it for a flat list. Use Select or Combobox.",
      "Don't use it when every level matters on its own, such as country, then region, then city. Use Cascader.",
    ],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own.",
      'open is the field while its panel is open. Focus is in the panel then, so the field has no ring, only a blue chevron.',
      'The clear button shows only while something is picked, so it is in the filled state.',
    ],
    a11y: [
      'The label names the field, and the field says it opens a dialog.',
      'Opening the panel moves focus to the picked item, or to the search box. Escape or a pick moves it back to the field.',
      'In the tree the arrow keys move, open and close, and typing jumps to an item.',
      "Each tag's button is called Remove and the item's name.",
      'With a message, the danger color also marks the field as invalid for screen readers.',
    ],
    props: [
      'data',
      'label',
      'selectionMode',
      'value',
      'checkedStrategy',
      'parentsSelectable',
      'closeOnSelect',
      'expanded',
      'open',
      'searchable',
      'query',
      'empty',
      'placeholder',
      'required',
      'disabled',
      'clearable',
      'color',
      'size',
      'isRounded',
      'position',
      'labels',
      'horizontal',
      'message',
      'messageColor',
    ],
  },
});
