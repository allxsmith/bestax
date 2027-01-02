import { ContextMenu, Box } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const M = ContextMenu as any;
/** The open menu. In React it sits at the end of the page, where the pointer was, so the kit draws its box in place. */
const Open = ({ children }: any) => (
  <div
    className="dropdown is-active context-menu-content"
    style={{
      position: 'static',
      width: 'auto',
      height: 'auto',
      display: 'inline-block',
    }}
  >
    <div className="dropdown-menu" style={{ position: 'static' }}>
      <div className="dropdown-content">{children}</div>
    </div>
  </div>
);
const items = [
  <M.Item key="1">Open</M.Item>,
  <M.Item key="2">Rename</M.Item>,
  <M.Item key="3">Copy link</M.Item>,
  <M.Divider key="4" />,
  <M.Item key="5">Delete</M.Item>,
];
const At = ({ x, y, children }: any) => (
  <div style={{ position: 'absolute', left: x, top: y, zIndex: 2 }}>
    <Open>{children}</Open>
  </div>
);
export default kit({
  name: 'ContextMenu',
  group: 'Components',
  sets: [
    {
      name: 'Components/ContextMenu',
      code: (_v, p) => <M trigger={(() => {}) as any}>{p.parts('children')}</M>,
      of: Open,
      root: h => h.querySelector('.dropdown-menu'),
      at: '.dropdown-menu',
      description:
        'The menu a right-click or a long press opens. It is made of Dropdown / Item and Dropdown / Divider.',
      render: () => <Open>{items}</Open>,
      slots: { children: '.dropdown-content' },
      act: h => {
        h.querySelectorAll<HTMLElement>(
          '.dropdown-content, .dropdown-content > *'
        ).forEach(e => {
          e.dataset.kitFill = '';
        });
        h.querySelector<HTMLElement>('.dropdown-menu')!.dataset.kitKeep =
          'least-width';
      },
    },
  ],
  examples: [
    {
      title: 'On a file',
      note: 'The row stays highlighted while its menu is open.',
      width: 560,
      render: () => (
        <div style={{ position: 'relative', minHeight: 270 }}>
          <table className="table is-fullwidth">
            <thead>
              <tr>
                <th>Name</th>
                <th>Changed</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Brand guide.pdf</td>
                <td>Yesterday</td>
              </tr>
              <tr className="is-selected">
                <td>Budget.xlsx</td>
                <td>Today</td>
              </tr>
              <tr>
                <td>Launch plan.docx</td>
                <td>Monday</td>
              </tr>
            </tbody>
          </table>
          <At x={150} y={92}>
            {items}
          </At>
        </div>
      ),
    },
    {
      title: 'On a card',
      width: 560,
      render: () => (
        <div style={{ position: 'relative', minHeight: 220 }}>
          <div style={{ width: 260 }}>
            <Box>
              <strong>Spring campaign</strong>
              <p>12 tasks, due Friday</p>
            </Box>
          </div>
          <At x={222} y={64}>
            <M.Item>Open</M.Item>
            <M.Item>Duplicate</M.Item>
            <M.Item>Move to folder</M.Item>
            <M.Divider />
            <M.Item>Archive</M.Item>
          </At>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A menu of actions that opens where people right-click or long press.',
    anatomy: [
      [
        'trigger',
        'Anything on the page: a row, a card, a picture. It looks the same with or without a menu.',
      ],
      [
        'menu',
        'The panel. Its top left corner sits at the pointer. Make it wider for longer items, and they follow.',
      ],
      ['item', 'One action: Dropdown / Item.'],
      ['divider', 'A line between groups: Dropdown / Divider.'],
    ],
    usage: [
      'Edit the `children` slot and add Dropdown / Item and Dropdown / Divider to build the list.',
      'Place the menu over the page, with its corner where the pointer would be.',
      'Highlight what the menu belongs to while it is open.',
    ],
    dos: [
      'Offer the same actions somewhere people can see, such as a menu button in the row.',
      'Put actions that delete last, after a divider.',
    ],
    donts: [
      "Don't make it the only way to do something.",
      "Don't put it on things that do nothing else, people will not find it.",
    ],
    states: ['An item is hovered, focused, active or disabled. See Dropdown.'],
    a11y: [
      'Shift and F10, or the menu key, open it from the keyboard on Windows and Linux.',
      'The arrow keys move between items, typing a letter jumps to one, and Escape closes the menu.',
      'Focus goes back to where it was when the menu closes.',
      'Name the menu with `aria-label`.',
    ],
    props: [
      'trigger',
      'closeOnClick',
      'disabled',
      'ContextMenu.Item.active',
      'ContextMenu.Item.disabled',
    ],
  },
});
