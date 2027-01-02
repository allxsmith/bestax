import { Dropdown } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
/** The panel and its items are as wide as the menu. */
const fill = (sel: string) => (h: HTMLElement) =>
  h.querySelectorAll<HTMLElement>(sel).forEach(e => {
    e.dataset.kitFill = '';
  });
const force = (s: string) =>
  s === 'hovered'
    ? ['hover']
    : s === 'focused'
      ? ['focus', 'focus-visible']
      : s === 'pressed'
        ? ['active']
        : [];
const items = [
  <Dropdown.Item key="1">Rename</Dropdown.Item>,
  <Dropdown.Item key="2">Duplicate</Dropdown.Item>,
  <Dropdown.Item key="3">Move to folder</Dropdown.Item>,
  <Dropdown.Divider key="4" />,
  <Dropdown.Item key="5">Delete</Dropdown.Item>,
];
export default kit({
  name: 'Dropdown',
  group: 'Components',
  sets: [
    {
      name: 'Components/Dropdown/Item',
      of: Dropdown.Item,
      width: 192,
      root: h => h.querySelector('.dropdown-item'),
      description: 'One choice in a dropdown or context menu.',
      axes: { state: ['default', 'hovered', 'focused', 'active', 'disabled'] },
      render: v => (
        <div className="dropdown is-active" style={{ display: 'block' }}>
          <div
            className="dropdown-menu"
            role="menu"
            style={{ position: 'static', display: 'block', padding: 0 }}
          >
            <Dropdown.Item
              active={v.state === 'active'}
              disabled={v.state === 'disabled'}
            >
              Rename
            </Dropdown.Item>
          </div>
        </div>
      ),
      force: v => ({ '.dropdown-item': force(v.state) }),
      text: { children: ':root' },
      toVariant: p => ({
        state: p.active ? 'active' : p.disabled ? 'disabled' : 'default',
      }),
    },
    {
      name: 'Components/Dropdown/Divider',
      of: Dropdown.Divider,
      width: 192,
      root: h => h.querySelector('.dropdown-divider'),
      description: 'The line between two groups of items.',
      render: () => (
        <div className="dropdown is-active" style={{ display: 'block' }}>
          <Dropdown.Divider />
        </div>
      ),
    },
    {
      name: 'Components/Dropdown/Menu',
      code: 'Dropdown draws it around its items.',
      of: Dropdown,
      at: '.dropdown-menu',
      root: h => h.querySelector('.dropdown-menu'),
      description: 'The open panel alone.',
      render: () => (
        <div style={{ height: 240, width: 240 }}>
          <Dropdown label="Actions" active>
            {items}
          </Dropdown>
        </div>
      ),
      slots: { children: '.dropdown-content' },
      act: h => {
        fill('.dropdown-content, .dropdown-content > *')(h);
        h.querySelector<HTMLElement>('.dropdown-menu')!.dataset.kitKeep =
          'least-width';
      },
    },
    {
      name: 'Components/Dropdown',
      code: (v, p) => ({
        children: function items() {},
        icon: v.trigger === 'icon' ? p.icon('icon') : undefined,
      }),
      of: Dropdown,
      gap: 320,
      axes: {
        trigger: ['label', 'icon'],
        up: ['false', 'true'],
        active: ['false', 'true'],
        right: ['false', 'true'],
      },
      description:
        'The button and the panel it opens. The panel hangs over whatever is next to the button, as it does in the browser.',
      render: v => (
        <Dropdown
          label="Actions"
          icon={v.trigger === 'icon' ? 'ellipsis' : undefined}
          up={v.up === 'true'}
          right={v.right === 'true'}
          active={v.active === 'true'}
        >
          {items}
        </Dropdown>
      ),
      text: {
        label: el =>
          el.querySelector(
            '.dropdown-trigger button > span:not(.icon):not([hidden])'
          ),
      },
      swap: { icon: el => el.querySelector('.dropdown-trigger .fa-ellipsis') },
      toVariant: p => ({ trigger: p.icon ? 'icon' : 'label' }),
      act: fill('.dropdown-trigger, .dropdown-trigger button'),
    },
  ],
  examples: [
    {
      title: 'Actions of a document',
      note: 'The dangerous choice comes last, after a divider.',
      render: () => (
        <div style={{ minHeight: 250 }}>
          <Dropdown label="Actions" active>
            {items}
          </Dropdown>
        </div>
      ),
    },
    {
      title: 'Row menu',
      note: 'With `icon`, the button is only the icon. The label still names it for screen readers.',
      width: 600,
      render: () => (
        <div style={{ minHeight: 270 }}>
          <table className="table is-fullwidth">
            <thead>
              <tr>
                <th>File</th>
                <th>Changed</th>
                <th className="has-text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="is-vcentered">Budget.xlsx</td>
                <td className="is-vcentered">Today</td>
                <td className="is-vcentered">
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Dropdown
                      icon="ellipsis"
                      label="Actions for Budget.xlsx"
                      right
                      active
                    >
                      {items}
                    </Dropdown>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ),
    },
  ],
  docs: {
    summary: 'A button that opens a short list of actions or choices.',
    anatomy: [
      ['trigger', 'The button, with a label and an arrow, or only an icon.'],
      [
        'menu',
        'The panel, Dropdown / Menu. It is at least 192 pixels wide. Make it wider for longer items, and they follow.',
      ],
      ['item', 'One choice: Dropdown / Item.'],
      ['divider', 'A line between groups: Dropdown / Divider.'],
    ],
    usage: [
      'Edit the `children` slot of the nested menu and add Dropdown / Item and Dropdown / Divider to build the list.',
      '`trigger` is not a prop: icon stands for a dropdown with the `icon` prop, and its label is there for screen readers only.',
      '`right` lines the panel up with the right edge of the button. `up` opens it above.',
    ],
    dos: [
      'Start each action with a verb.',
      'Put actions that delete last, after a divider.',
    ],
    donts: [
      "Don't use a dropdown to fill in a form field. Use Select or Combobox.",
      "Don't put form fields in the panel. Use Popover.",
    ],
    states: [
      'An item is hovered, focused, active (the current choice) or disabled.',
      '`active` on the dropdown itself opens the panel.',
    ],
    a11y: [
      'Down, Enter and Space on the button open the menu on its first item. The arrow keys move between items and Escape closes it.',
      'The label names both the button and the menu.',
      'An `active` item also says it is current to screen readers.',
    ],
    props: [
      'label',
      'icon',
      'active',
      'up',
      'right',
      'hoverable',
      'disabled',
      'Dropdown.Item.active',
      'Dropdown.Item.disabled',
    ],
  },
});
