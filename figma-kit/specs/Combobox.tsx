import { Combobox, Tag } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const size = (v?: string) =>
  v === 'normal' || v === undefined ? undefined : (v as 'small');
const sizes = ['normal', 'small', 'medium', 'large'];
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const only = (host: HTMLElement, el: Element | null) => {
  host.style.visibility = 'hidden';
  (el as HTMLElement | null)?.style.setProperty('visibility', 'visible');
};
// The list closes when the field loses focus, and the kit drops focus before it draws. So the field doesn't hear of it here.
const hold = () =>
  ['blur', 'focusout'].forEach(t =>
    window.addEventListener(t, e => e.stopImmediatePropagation(), true)
  );
const field = (h: Element) => h.querySelector<HTMLInputElement>('input.input')!;
// The choices of a group get a box of their own, so they can be a slot.
const box = (h: Element) =>
  h.querySelectorAll('.combobox-group').forEach(g => {
    if (g.querySelector('[data-kit-name=items]')) return;
    const w = document.createElement('div');
    w.setAttribute('data-kit-name', 'items');
    w.append(
      ...[...g.children].filter(c => !c.matches('.combobox-group-label'))
    );
    g.append(w);
  });
// The open list covers the tags, so they come before it, in the same place.
const under = (h: HTMLElement) => {
  const t = h.querySelector<HTMLElement>('.tags'),
    f = h.querySelector<HTMLElement>('.combobox'),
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
const open = async (h: Element, text?: string) => {
  hold();
  const i = field(h);
  i.focus();
  i.click();
  if (text) {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    )!.set!.call(i, text);
    i.dispatchEvent(new Event('input', { bubbles: true }));
  }
  await wait(80);
  box(h);
};
const sizeOf = (el: Element) => {
  const r = el.closest('.combobox-menu, .combobox');
  return (
    ['small', 'medium', 'large'].find(s => r?.classList.contains('is-' + s)) ??
    'normal'
  );
};
const COUNTRIES = ['Iceland', 'India', 'Ireland', 'Italy'];
const LABELS = [
  { value: 'bug', label: 'Bug', group: 'Type' },
  { value: 'feature', label: 'Feature', group: 'Type' },
  { value: 'docs', label: 'Docs', group: 'Area' },
  { value: 'tests', label: 'Tests', group: 'Area' },
];
const Part = ({ s, children }: { s?: string; children: any }) => (
  <Combobox aria-label="Country" size={size(s)} defaultOpen>
    <Combobox.Input placeholder="Pick a country" />
    <Combobox.Menu>
      <Combobox.List>{children}</Combobox.List>
    </Combobox.Menu>
  </Combobox>
);
// only the part on show, without the highlight the open list puts on its first item
const show =
  (sel: string, keep?: (v: any) => boolean) =>
  async (h: HTMLElement, v: any) => {
    hold();
    await wait(60);
    if (!keep?.(v))
      h.querySelectorAll('.combobox-item.is-active').forEach(e =>
        e.classList.remove('is-active')
      );
    box(h);
    only(h, h.querySelector(sel));
  };
export default kit({
  name: 'Combobox',
  group: 'Form',
  sets: [
    {
      name: 'Form/Combobox/Item',
      code: () => ({ value: () => {} }),
      of: Combobox.Item,
      description:
        'One choice in the list. A check mark shows the picked one. Once something in a list is picked, or when `multiple` is on, give the other items `checked` at false indented, so all the text lines up.',
      axes: {
        checked: ['false', 'true', 'false indented'],
        size: sizes,
        state: ['default', 'hovered', 'highlighted', 'disabled'],
      },
      width: 280,
      solo: true,
      render: v => (
        <Part s={v.size}>
          <Combobox.Item
            value="is"
            checked={v.checked === 'true'}
            disabled={v.state === 'disabled'}
          >
            Iceland
          </Combobox.Item>
          {v.checked === 'false indented' ? (
            <Combobox.Item value="it" checked>
              Italy
            </Combobox.Item>
          ) : null}
        </Part>
      ),
      root: h => h.querySelector('.combobox-item'),
      act: async (h, v) => {
        await show('.combobox-item', () => false)(h, v);
        if (v.state === 'highlighted')
          h.querySelector('.combobox-item')?.classList.add('is-active');
      },
      force: v =>
        v.state === 'hovered' ? { '.combobox-item': ['hover'] } : undefined,
      toVariant: (p, el) => ({
        size: sizeOf(el),
        checked: p.checked
          ? 'true'
          : el
                .closest('.combobox-list')
                ?.matches(
                  '[aria-multiselectable=true], :has(.combobox-item.is-checked)'
                )
            ? 'false indented'
            : 'false',
        state: p.disabled
          ? 'disabled'
          : el.classList.contains('is-active')
            ? 'highlighted'
            : 'default',
      }),
      text: { children: ':root' },
    },
    {
      name: 'Form/Combobox/Group',
      of: Combobox.Group,
      at: '.combobox-group',
      description:
        'Choices under a heading. Put Form/Combobox/Item in the `children` slot. Every group but the first has `divided` on, for the line above it.',
      axes: { divided: [false, true], size: sizes },
      width: 280,
      solo: true,
      cols: 'size',
      root: h =>
        [...h.querySelectorAll<HTMLElement>('.combobox-group')].pop() ?? null,
      render: v => (
        <Part s={v.size}>
          {v.divided === 'true' ? (
            <Combobox.Group label="First">
              <Combobox.Item value="first">First</Combobox.Item>
            </Combobox.Group>
          ) : null}
          <Combobox.Group label="Type">
            <Combobox.Item value="bug">Bug</Combobox.Item>
            <Combobox.Item value="feature">Feature</Combobox.Item>
          </Combobox.Group>
        </Part>
      ),
      act: async h => {
        hold();
        await wait(60);
        h.querySelectorAll('.combobox-item.is-active').forEach(e =>
          e.classList.remove('is-active')
        );
        box(h);
        only(h, [...h.querySelectorAll('.combobox-group')].pop() ?? null);
      },
      toVariant: (_, el) => ({
        size: sizeOf(el),
        divided: String(el.matches(':not(:first-child)')),
      }),
      text: { label: '.combobox-group-label' },
      slots: { children: '[data-kit-name=items]' },
    },
    {
      name: 'Form/Combobox/Tag',
      code: 'Combobox and TreeSelect draw one for each pick.',
      of: Tag,
      at: '.tag',
      when: (_, el) => !!el.querySelector(':scope > span[id] + .delete'),
      description:
        'One pick under a field that takes several, with a button that removes it. Combobox and TreeSelect use it. Put these in Elements/Tags, 8 px under the field.',
      axes: {},
      render: () => (
        <Combobox
          aria-label="Labels"
          multiple
          data={LABELS}
          defaultValue={['docs']}
        />
      ),
      root: h => h.querySelector('.tag'),
      act: h => only(h, h.querySelector('.tag')),
      solo: true,
      text: { children: 'span' },
    },
    {
      name: 'Form/Combobox/Menu',
      code: (v, p) => (
        <Combobox.Menu>
          {v.empty === 'true' ? (
            <Combobox.Empty>No countries match</Combobox.Empty>
          ) : (
            <Combobox.List>{p.parts('children')}</Combobox.List>
          )}
        </Combobox.Menu>
      ),
      of: Combobox.Menu,
      at: '.combobox-menu > .dropdown-content',
      description:
        'The list under the field. Put items and groups in the `children` slot.',
      axes: { empty: [false, true], size: sizes },
      width: 280,
      solo: true,
      render: v => (
        <Combobox
          aria-label="Country"
          size={size(v.size)}
          data={COUNTRIES}
          defaultValue="Ireland"
          empty="No countries match"
        />
      ),
      root: h => h.querySelector('.combobox-menu > .dropdown-content'),
      act: async (h, v) => {
        await open(h, v.empty === 'true' ? 'Iz' : undefined);
        await show('.combobox-menu > .dropdown-content')(h, v);
      },
      toVariant: (_, el) => ({
        size: sizeOf(el),
        empty: String(!el.querySelector('.combobox-list')),
      }),
      slots: { children: el => el.querySelector('.combobox-list') ?? null },
    },
    {
      name: 'Form/Combobox',
      of: Combobox,
      at: '.combobox',
      when: (p, el) => !p.inline && !el.querySelector('.combobox-menu'),
      description:
        'The closed field, an instance of Form/Input. With `multiple` the field looks the same and the picks go under it, a Form/Combobox/Tag in Elements/Tags for each. Its open list is Form/Combobox/Menu.',
      axes: { multiple: [false, true], size: sizes, disabled: [false, true] },
      width: 300,
      cols: 'size',
      render: v =>
        v.multiple === 'true' ? (
          <Combobox
            aria-label="Labels"
            size={size(v.size)}
            disabled={v.disabled === 'true'}
            multiple
            data={LABELS}
            defaultValue={['bug', 'docs']}
            placeholder="Find a label"
          />
        ) : (
          <Combobox
            aria-label="Country"
            size={size(v.size)}
            disabled={v.disabled === 'true'}
            data={COUNTRIES}
            placeholder="Pick a country"
          />
        ),
      root: h => h.querySelector('.combobox'),
      toVariant: p => ({
        size: p.size ?? 'normal',
        multiple: String(!!p.multiple),
        disabled: String(!!p.disabled),
      }),
    },
  ],
  examples: [
    {
      title: 'Picking one',
      note: 'The list opens 4 px under the field. Typing filters it, and the field goes back to the picked country when people leave without picking.',
      render: () => (
        <div style={{ height: 250 }}>
          <Combobox label="Country" data={COUNTRIES} defaultValue="Ireland" />
        </div>
      ),
      act: h => open(h),
    },
    {
      title: 'Picking several',
      note: 'Each pick becomes a tag under the field. The open list covers the tags.',
      render: () => (
        <div style={{ height: 340 }}>
          <Combobox
            label="Labels"
            multiple
            data={LABELS}
            defaultValue={['docs']}
            placeholder="Find a label"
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
      render: () => (
        <Combobox
          label="Labels"
          multiple
          data={LABELS}
          defaultValue={['bug', 'docs', 'tests']}
          placeholder="Find a label"
        />
      ),
    },
    {
      title: 'Nothing matches',
      render: () => (
        <div style={{ height: 130 }}>
          <Combobox
            label="Country"
            data={COUNTRIES}
            empty="No countries match"
          />
        </div>
      ),
      act: h => open(h, 'Atl'),
    },
    {
      title: 'Always open',
      note: 'With `inline` the list stays on the page under the field.',
      render: () => (
        <Combobox
          label="Country"
          inline
          data={COUNTRIES}
          defaultValue="Italy"
        />
      ),
      act: () => hold(),
    },
    {
      title: 'With an error',
      render: () => (
        <Combobox
          label="Country"
          data={COUNTRIES}
          placeholder="Pick a country"
          messageColor="danger"
          message="Pick the country you live in."
        />
      ),
    },
  ],
  docs: {
    summary:
      'A text field with a list to pick from. Use it in place of a Select when the list is long enough to search.',
    anatomy: [
      ['field', 'An instance of Form/Input.'],
      [
        'menu',
        'The list under the field. It scrolls when it is taller than 240 px.',
      ],
      ['item', 'One choice, with a check mark while it is picked.'],
      ['group', 'Choices under a heading, with a line between groups.'],
      [
        'tags',
        'With `multiple`, the picks, each with a button that removes it.',
      ],
      ['empty message', 'What the list says when nothing matches.'],
    ],
    usage: [
      'Put Form/Combobox/Menu 4 px under the field for the open list.',
      'Set the color, the state and the icons of the field on the nested Form/Input.',
      'Add items and groups in the `children` slot of the menu.',
      'Put a label above and help text below, as in the examples. In code the `label` and `message` props draw both.',
      'With `multiple`, put a Form/Combobox/Tag in Elements/Tags for each pick.',
      'The empty message is one line of text. Type over it in the `empty` variant.',
    ],
    dos: [
      'Say what can be searched in the placeholder.',
      'Group the choices when there are natural groups, such as countries by continent.',
    ],
    donts: [
      "Don't use it for fewer than about 7 choices. Use Select or Radios.",
      "Don't use it when people may write something that isn't listed. Use Autocomplete.",
    ],
    states: [
      "highlighted is the item the arrow keys are on. hovered is the pointer's own state.",
      'A checked item keeps its check mark in every state.',
    ],
    a11y: [
      'The label names the field and the list.',
      'Focus stays in the field. The arrow keys move the highlight, and Enter picks it.',
      "The pick shows as a check mark, so it doesn't rely on color.",
      'Each tag\'s button is named "Remove" and its label.',
    ],
    props: [
      'data',
      'multiple',
      'value',
      'children',
      'placeholder',
      'empty',
      'disabled',
      'required',
      'label',
      'open',
      'keepFirst',
      'inline',
      'position',
      'size',
      'horizontal',
      'message',
      'messageColor',
      'Combobox.Input.iconLeft',
      'Combobox.Input.isLoading',
      'Combobox.Input.color',
      'Combobox.Input.isRounded',
      'Combobox.Item.checked',
      'Combobox.Item.disabled',
      'Combobox.Group.label',
    ],
  },
});
