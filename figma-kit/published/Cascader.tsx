import { Cascader } from '@allxsmith/bestax-bulma';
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
};
const CITIES = [
  {
    value: 'norway',
    label: 'Norway',
    children: [
      {
        value: 'vestland',
        label: 'Vestland',
        children: [
          { value: 'bergen', label: 'Bergen' },
          { value: 'voss', label: 'Voss' },
        ],
      },
      {
        value: 'rogaland',
        label: 'Rogaland',
        children: [{ value: 'stavanger', label: 'Stavanger' }],
      },
    ],
  },
  {
    value: 'sweden',
    label: 'Sweden',
    children: [
      {
        value: 'skane',
        label: 'Skåne',
        children: [
          { value: 'malmo', label: 'Malmö' },
          { value: 'lund', label: 'Lund' },
        ],
      },
    ],
  },
  {
    value: 'denmark',
    label: 'Denmark',
    children: [
      {
        value: 'fyn',
        label: 'Fyn',
        children: [{ value: 'odense', label: 'Odense' }],
      },
    ],
  },
];
const KINDS = [
  {
    value: 'hardware',
    label: 'Hardware',
    icon: 'laptop',
    children: [
      { value: 'laptops', label: 'Laptops' },
      { value: 'screens', label: 'Screens' },
    ],
  },
  {
    value: 'software',
    label: 'Software',
    icon: 'code',
    children: [{ value: 'licenses', label: 'Licenses' }],
  },
  { value: 'travel', label: 'Travel', icon: 'plane' },
];
const sizeOf = (p: any) => p.size ?? 'normal';
// The rows of a column get a box of their own, so they can be a slot.
const box = (h: Element) =>
  h.querySelectorAll('.cascader-column').forEach(c => {
    const w = document.createElement('div');
    w.setAttribute('data-kit-name', 'items');
    w.append(...c.children);
    c.append(w);
  });
// The turned arrow takes more room than its box, which would push the label aside.
const arrow = (h: Element) =>
  h.querySelectorAll<HTMLElement>('.cascader-item-chevron').forEach(c => {
    const w = document.createElement('span'),
      r = getComputedStyle(c);
    w.setAttribute('data-kit-name', 'arrow');
    w.style.cssText = `position:relative;flex:none;display:block;width:${r.width};height:${r.height}`;
    c.replaceWith(w);
    w.append(c);
    c.style.position = 'absolute';
    c.style.left = '0';
    c.style.top = '0';
  });
// The chevron's drawing grows with the field, while Elements/Icon always holds a 16 px one. A copy React doesn't know stays a plain layer.
const glyph = (h: Element, at: string) =>
  h
    .querySelectorAll(at + ' .icon')
    .forEach(i => i.replaceWith(i.cloneNode(true)));
const ROW = [
    {
      value: 'a',
      label: 'Design files',
      icon: 'folder',
      children: [{ value: 'b', label: 'Logos' }],
    },
  ],
  LEAF = [{ value: 'a', label: 'Design files', icon: 'folder' }],
  LATE = (kind: string) => [
    {
      value: 'a',
      label: 'Shared',
      hasChildren: true,
      isLoading: kind === 'loading',
      loadError: kind === 'error' ? 'Could not load.' : undefined,
      onRetry: () => {},
    },
  ];
export default kit({
  name: 'Cascader',
  group: 'Form',
  sets: [
    {
      name: 'Form/Cascader/Item',
      code: 'Cascader draws a row for each item of `data`.',
      of: Cascader,
      at: '.cascader-item:not(.cascader-status)',
      description:
        'One choice in a column. `hasChildren` shows the arrow of a choice that opens another column. open is on the way to where people are, and picked is the value of the field.',
      axes: {
        hasChildren: [false, true],
        size: sizes,
        state: ['default', 'hovered', 'focused', 'open', 'picked', 'disabled'],
      },
      width: 176,
      solo: true,
      root: h => h.querySelector('.cascader-item'),
      render: v => (
        <Cascader
          aria-label="Place"
          size={size(v.size)}
          data={(v.hasChildren === 'true' ? ROW : LEAF).map(r => ({
            ...r,
            disabled: v.state === 'disabled',
          }))}
        />
      ),
      act: async (h, v) => {
        await open(h);
        const i = h.querySelector('.cascader-item')!;
        i.classList.toggle('is-active', v.state === 'open');
        i.classList.toggle('is-checked', v.state === 'picked');
        arrow(h);
        only(h, i);
      },
      force: v =>
        v.state === 'hovered'
          ? { '.cascader-item': ['hover'] }
          : v.state === 'focused'
            ? { '.cascader-item': ['focus', 'focus-visible'] }
            : undefined,
      toVariant: (p, el) => ({
        size: sizeOf(p),
        hasChildren: String(!!el.querySelector('.cascader-item-chevron')),
        state: el.matches('.is-disabled')
          ? 'disabled'
          : el.matches('.is-checked')
            ? 'picked'
            : el.matches('.is-active')
              ? 'open'
              : 'default',
      }),
      text: { label: '.cascader-label' },
      show: { hasIcon: { sel: '.cascader-icon', def: false } },
      swap: { icon: '.cascader-icon' },
    },
    {
      name: 'Form/Cascader/Status',
      code: 'Cascader draws it from an item of `data` with `isLoading` or `loadError`.',
      of: Cascader,
      at: '.cascader-status',
      description:
        'The row at the end of a column while its choices load, or after loading failed.',
      axes: { kind: ['loading', 'error'], size: sizes },
      cols: 'size',
      width: 240,
      solo: true,
      root: h => h.querySelector('.cascader-status'),
      render: v => (
        <Cascader
          aria-label="Place"
          size={size(v.size)}
          defaultExpanded={['a']}
          data={LATE(v.kind)}
        />
      ),
      act: async (h, v) => {
        await open(h);
        const l = h.querySelector<HTMLElement>(
          '.cascader-status .cascader-label'
        )!;
        if (v.kind === 'loading') l.style.textAlign = 'start';
        else if (v.size === 'large') {
          l.style.flex = 'none';
          l.style.width = '58px';
          l.style.marginInlineEnd = '-3.5px';
        }
        /* Figma's letters are a hair wider, and a word would break */ only(
          h,
          h.querySelector('.cascader-status')
        );
      },
      toVariant: (p, el) => ({
        size: sizeOf(p),
        kind: el.querySelector('.loader') ? 'loading' : 'error',
      }),
      text: {
        loading: '.loader ~ .cascader-label',
        loadError: '.cascader-label:first-child',
        retry: '.button',
      },
    },
    {
      name: 'Form/Cascader/Column',
      code: 'Cascader draws a column for each open level of `data`.',
      of: Cascader,
      at: '.cascader-column',
      description:
        'One level of the tree. Put Form/Cascader/Item in the `children` slot. Every column but the first has `divided` on, for the line beside it.',
      axes: { divided: [false, true], size: sizes },
      cols: 'size',
      width: 176,
      solo: true,
      root: h => h.querySelector('[data-root]'),
      render: v => (
        <Cascader
          aria-label="Place"
          size={size(v.size)}
          data={CITIES}
          defaultExpanded={v.divided === 'true' ? ['norway'] : []}
        />
      ),
      act: async (h, v) => {
        await open(h);
        box(h);
        const c = h.querySelectorAll('.cascader-column');
        if (v.divided !== 'true') [...c].slice(1).forEach(e => e.remove());
        const r = c[v.divided === 'true' ? 1 : 0];
        r.setAttribute('data-root', '');
        only(h, r);
      },
      toVariant: (p, el) => ({
        size: sizeOf(p),
        divided: String(el.matches(':not(:first-child)')),
      }),
      slots: {
        children: el => el.querySelector('[data-kit-name=items]') ?? el,
      },
    },
    {
      name: 'Form/Cascader',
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
      of: Cascader,
      at: '.control',
      when: (_, el) => !!el.querySelector('.cascader-chevron'),
      description:
        'The closed field. Its open panel is Form/Cascader/Panel. `clearable` shows its button only while `state` is filled.',
      axes: {
        color: ['default', ...COLORS],
        size: sizes,
        state: ['default', 'hovered', 'focused', 'open', 'disabled', 'filled'],
      },
      width: v => ({ medium: 360, large: 420 })[v.size] ?? 300, // room for the path
      render: v => (
        <Cascader
          aria-label="City"
          placeholder="Pick a city"
          data={CITIES}
          color={val(v.color)}
          size={size(v.size)}
          disabled={v.state === 'disabled'}
          clearable
          defaultValue={
            v.state === 'filled' || v.state === 'open' ? 'bergen' : null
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
        glyph(h, '.cascader-chevron');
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
      show: { clearable: { sel: '.cascader-clear', def: false } },
    },
    {
      name: 'Form/Cascader/Panel',
      code: (v, p) => ({
        data: () => {},
        defaultValue: undefined,
        searchable: p.on('searchable'),
        ...p.none('children'),
      }),
      of: Cascader,
      at: '.cascader-panel',
      when: (_, el) => !!el.querySelector('.cascader-columns'),
      description:
        'The panel the field opens. Put a Form/Cascader/Column in the `children` slot for each open level.',
      axes: { size: sizes },
      solo: true,
      root: h => h.querySelector('.cascader-panel'),
      render: v => (
        <Cascader
          aria-label="City"
          searchable
          size={size(v.size)}
          data={CITIES}
          defaultValue="bergen"
        />
      ),
      act: async h => {
        await open(h);
        box(h);
        h.querySelector('.cascader-search')?.setAttribute('data-kit-fill', '');
        only(h, h.querySelector('.cascader-panel'));
      },
      toVariant: p => ({ size: sizeOf(p) }),
      slots: { children: '.cascader-columns' },
      show: { searchable: { sel: '.cascader-search', def: false } },
    },
  ],
  examples: [
    {
      title: 'Picking a city',
      note: 'Each pick opens the next column. The panel opens 4 px under the field and closes after the last pick.',
      width: 700,
      render: () => (
        <div style={{ height: 215, width: 300 }}>
          <Cascader label="City" data={CITIES} defaultValue="bergen" />
        </div>
      ),
      act: async h => {
        await open(h);
        box(h);
      },
    },
    {
      title: 'On the way',
      note: 'Nothing is picked yet. The gray rows are the way to the open column.',
      width: 700,
      render: () => (
        <div style={{ height: 215, width: 300 }}>
          <Cascader
            label="City"
            data={CITIES}
            placeholder="Pick a city"
            defaultExpanded={['sweden', 'skane']}
          />
        </div>
      ),
      act: async h => {
        await open(h);
        box(h);
      },
    },
    {
      title: 'With icons',
      note: 'With `parentsSelectable` people can also stop at a parent, such as Hardware.',
      width: 700,
      render: () => (
        <div style={{ height: 220, width: 300 }}>
          <Cascader
            label="Expense type"
            parentsSelectable
            data={KINDS}
            defaultValue="hardware"
            clearable
          />
        </div>
      ),
      act: async h => {
        await open(h);
        box(h);
      },
    },
    {
      title: 'Searching',
      note: 'With `searchable` the panel starts with a search box, and the results are whole paths.',
      width: 700,
      render: () => (
        <div style={{ height: 215, width: 300 }}>
          <Cascader label="City" data={CITIES} searchable />
        </div>
      ),
      act: h => open(h, 'sk'),
    },
    {
      title: 'Columns that load',
      note: 'A column shows a loading row while its choices arrive.',
      width: 700,
      render: () => (
        <div style={{ height: 215, width: 300 }}>
          <Cascader
            label="Folder"
            placeholder="Pick a folder"
            defaultExpanded={['a']}
            data={[
              ...LATE('loading'),
              { value: 'team', label: 'Team' },
              { value: 'private', label: 'Private' },
            ]}
          />
        </div>
      ),
      act: async h => {
        await open(h);
        box(h);
      },
    },
    {
      title: 'With an error',
      render: () => (
        <Cascader
          label="City"
          data={CITIES}
          color="danger"
          messageColor="danger"
          placeholder="Pick a city"
          message="Pick the city you work in."
        />
      ),
    },
  ],
  docs: {
    summary:
      'A form field for something at the end of a path, such as a city picked by country, then region, then city.',
    anatomy: [
      [
        'field',
        "A box that shows the whole path and opens the panel. It can't be typed in.",
      ],
      ['chevron', 'Shows that the field opens.'],
      ['clear button', 'Optional. Turn on `clearable` in the filled state.'],
      ['panel', 'A box with a shadow that holds a column for each open level.'],
      [
        'column',
        'The choices of one level. It scrolls when it is taller than 240 px.',
      ],
      [
        'item',
        'One choice, with an optional icon, and an arrow when it opens another column.',
      ],
      [
        'search box',
        'Optional, at the top of the panel. Turn on `searchable`.',
      ],
    ],
    usage: [
      'Use Form/Cascader for the closed field and put Form/Cascader/Panel 4 px under it for the open one.',
      'In the filled and open states the path is the `value` property, with slashes between the levels. In every other state the text is `placeholder`.',
      '`clearable` adds a button that empties the field. It shows only with `state` at filled, since an empty field has nothing to clear.',
      'Add a Form/Cascader/Column to the panel for each level, and edit the items in its slot.',
      'Use the open state for the way to the last column, and picked for every row of the path in the field.',
      'Put a label above and help text below, as in the examples. In code the `label` and `message` props draw both.',
      'For `isRounded`, bind the corner radius of the field to `radius/rounded`.',
    ],
    dos: [
      'Use it when people know each level, such as a country and a region.',
      'Keep it to four levels or fewer, so the columns fit.',
    ],
    donts: [
      "Don't use it when people can pick several. Use TreeSelect.",
      "Don't use it for a flat list. Use Select or Combobox.",
    ],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own.",
      'open is the field while its panel is open. Focus is in the panel then, so the field has no ring, only a blue chevron.',
      'The clear button shows only while something is picked, so it is in the filled state.',
      'In code the open and picked rows have no prop. They follow `expanded` and `value`.',
    ],
    a11y: [
      'The label names the field, and the field says it opens a dialog.',
      'Opening the panel moves focus to the picked row. Escape or a pick moves it back to the field.',
      'Up and Down move in a column, Right opens the next one and Left goes back.',
      'A row that opens a column says so to screen readers. Its arrow is hidden from them.',
      'With a message, the danger color also marks the field as invalid for screen readers.',
    ],
  },
});
