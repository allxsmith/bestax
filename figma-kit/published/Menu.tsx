import { Menu, Icon } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const own = (el: Element) =>
  [...el.childNodes].some(c => c.nodeType === 3 && c.textContent?.trim());
export default kit({
  name: 'Menu',
  group: 'Components',
  sets: [
    {
      name: 'Components/Menu/Item',
      of: Menu.Item,
      at: '.menu-list li > a, .menu-list li > button',
      root: h => h.querySelector('a'),
      width: 240,
      description: 'One link of a menu, with an optional icon.',
      axes: { state: ['default', 'hovered', 'focused', 'active', 'pressed'] },
      render: v => (
        <Menu>
          <Menu.List>
            <Menu.Item
              href="#"
              icon={<Icon name="house" />}
              active={v.state === 'active'}
            >
              Dashboard
            </Menu.Item>
          </Menu.List>
        </Menu>
      ),
      force: v => ({
        a:
          v.state === 'hovered'
            ? ['hover']
            : v.state === 'focused'
              ? ['focus', 'focus-visible']
              : v.state === 'pressed'
                ? ['active']
                : [],
      }),
      text: {
        children: el =>
          el.querySelector('.menu-item-label') ?? (own(el) ? el : null),
      },
      show: { hasIcon: { sel: '.menu-item-icon', def: false } },
      swap: { icon: '.menu-item-icon' },
      toVariant: p => ({ state: p.active ? 'active' : 'default' }),
    },
    {
      name: 'Components/Menu/Label',
      of: Menu.Label,
      width: 240,
      description: 'The heading over a group of links.',
      render: () => (
        <Menu>
          <Menu.Label>General</Menu.Label>
        </Menu>
      ),
      root: h => h.querySelector('.menu-label'),
      text: { children: ':root' },
    },
    {
      name: 'Components/Menu/SectionToggle',
      code: () => ({ children: <Menu.List>{(() => {}) as any}</Menu.List> }),
      of: Menu.Section,
      at: '.menu-section-toggle',
      root: h => h.querySelector('button'),
      width: 240,
      description:
        'The heading of a Menu.Section: a button that opens and closes the links under it.',
      axes: { open: ['false', 'true'], state: ['default', 'focused'] },
      render: v => (
        <Menu>
          <Menu.Section
            label="Reports"
            icon={<Icon name="chart-line" />}
            defaultOpen={v.open === 'true'}
          >
            <Menu.List className="is-hidden">
              <Menu.Item href="#">Sales</Menu.Item>
            </Menu.List>
          </Menu.Section>
        </Menu>
      ),
      force: v =>
        v.state === 'focused'
          ? { button: ['focus', 'focus-visible'] }
          : undefined,
      text: { label: '.menu-section-label' },
      show: { hasIcon: { sel: '.menu-section-icon', def: false } },
      swap: { icon: '.menu-section-icon' },
      toVariant: (p, el) => ({
        open: el.getAttribute('aria-expanded') ?? 'false',
        state: 'default',
      }),
    },
    {
      name: 'Components/Menu',
      of: Menu,
      width: 240,
      render: () => (
        <div>
          <Menu>
            <Menu.Label>General</Menu.Label>
            <Menu.List>
              <Menu.Item href="#">Dashboard</Menu.Item>
              <Menu.Item href="#" active>
                Customers
              </Menu.Item>
            </Menu.List>
            <Menu.Label>Administration</Menu.Label>
            <Menu.List>
              <Menu.Item href="#">
                Team settings
                <Menu.List>
                  <Menu.Item href="#">Members</Menu.Item>
                  <Menu.Item href="#">Plugins</Menu.Item>
                </Menu.List>
              </Menu.Item>
              <Menu.Item href="#">Invitations</Menu.Item>
            </Menu.List>
          </Menu>
        </div>
      ),
      slots: {
        children: el => (el.matches('.menu') ? el : el.querySelector('.menu')),
      },
    },
  ],
  examples: [
    {
      title: 'Sidebar',
      note: 'Icons on every item of a level, or on none.',
      render: () => (
        <div style={{ maxWidth: 260 }}>
          <Menu>
            <Menu.Label>Shop</Menu.Label>
            <Menu.List>
              <Menu.Item href="#" icon={<Icon name="house" />} active>
                Dashboard
              </Menu.Item>
              <Menu.Item href="#" icon={<Icon name="box" />}>
                Orders
              </Menu.Item>
              <Menu.Item href="#" icon={<Icon name="users" />}>
                Customers
              </Menu.Item>
            </Menu.List>
          </Menu>
        </div>
      ),
    },
    {
      title: 'Sections that open and close',
      render: () => (
        <div style={{ maxWidth: 260 }}>
          <Menu>
            <Menu.Section label="Getting started" defaultOpen>
              <Menu.List>
                <Menu.Item href="#">Installation</Menu.Item>
                <Menu.Item href="#" active>
                  Quick start
                </Menu.Item>
                <Menu.Item href="#">Theming</Menu.Item>
              </Menu.List>
            </Menu.Section>
            <Menu.Section label="Components">
              <Menu.List>
                <Menu.Item href="#">Button</Menu.Item>
              </Menu.List>
            </Menu.Section>
            <Menu.Section label="Helpers">
              <Menu.List>
                <Menu.Item href="#">Spacing</Menu.Item>
              </Menu.List>
            </Menu.Section>
          </Menu>
        </div>
      ),
    },
    {
      title: 'Nested links',
      render: () => (
        <div style={{ maxWidth: 260 }}>
          <Menu>
            <Menu.Label>Administration</Menu.Label>
            <Menu.List>
              <Menu.Item href="#">Team settings</Menu.Item>
              <Menu.Item href="#" active>
                Manage your team
                <Menu.List>
                  <Menu.Item href="#">Members</Menu.Item>
                  <Menu.Item href="#">Plugins</Menu.Item>
                  <Menu.Item href="#">Add a member</Menu.Item>
                </Menu.List>
              </Menu.Item>
              <Menu.Item href="#">Invitations</Menu.Item>
            </Menu.List>
          </Menu>
        </div>
      ),
    },
  ],
  docs: {
    summary: 'A vertical list of links for a sidebar, in groups.',
    anatomy: [
      ['label', 'The small heading over a group: Menu / Label.'],
      ['item', 'A link that fills the width: Menu / Item. It takes an icon.'],
      ['nested list', 'Links under an item, set in with a line on their left.'],
      [
        'section toggle',
        'A heading that opens and closes its links: Menu / SectionToggle.',
      ],
    ],
    usage: [
      'Build the menu in the `children` slot from Label, SectionToggle and Item.',
      'To add an item, duplicate one in its list. An item placed straight in the slot gets the space of a new group.',
      'Use Menu.Label for groups that are always open and Menu.Section for groups people can close.',
      'The menu fills the column it sits in. About 240 to 300 pixels reads well.',
    ],
    dos: [
      'Mark the current page with active, and only that one.',
      'Give icons to all the items of a level or to none of them.',
    ],
    donts: [
      "Don't nest more than two levels. Use TreeView for deep trees.",
      "Don't use a menu for actions. Use Dropdown.",
    ],
    states: [
      'hovered, focused and pressed change the fill of the row.',
      'active is the current page, the `active` prop.',
      'open on the section toggle turns its arrow.',
    ],
    a11y: [
      'Put the menu in a navigation landmark with a name.',
      'Give Menu.Label a heading role when people should be able to jump to it.',
      '`active` sets `aria-current="page"`, so the current page is not only a color.',
      'The links of a closed section are skipped by Tab and by screen readers.',
    ],
    props: [
      'Menu.Item.icon',
      'Menu.Item.active',
      'Menu.Section.label',
      'Menu.Section.icon',
      'Menu.Section.open',
      'Menu.Section.defaultOpen',
    ],
  },
});
