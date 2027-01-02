import type { ReactNode } from 'react';
import {
  Sidebar,
  Menu,
  Button,
  Buttons,
  Field,
  Input,
  Checkbox,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const calm = () => {
  (document.activeElement as HTMLElement | null)?.blur();
};
const S = Sidebar as any,
  MI = Menu.Item as any;
const inSidebar = (el: Element) => !!el.closest('.sidebar');
/** The page under an open sidebar. */
const Page = ({
  children,
  height = 560,
}: {
  children: ReactNode;
  height?: number;
}) => (
  <div
    data-kit-name="Sidebar"
    style={{
      position: 'relative',
      height,
      overflow: 'hidden',
      transform: 'translate(0,0)',
      background: 'var(--bulma-scheme-main)',
    }}
  >
    {children}
  </div>
);
const body = (
  <Menu>
    <Menu.Label>General</Menu.Label>
    <Menu.List>
      <MI active href="#" icon="house">
        Dashboard
      </MI>
      <MI href="#" icon="users">
        Customers
      </MI>
      <MI href="#" icon="receipt">
        Invoices
      </MI>
    </Menu.List>
    <Menu.Label>Settings</Menu.Label>
    <Menu.List>
      <MI href="#" icon="user-group">
        Team
      </MI>
      <MI href="#" icon="credit-card">
        Billing
      </MI>
    </Menu.List>
  </Menu>
);
const panel = (v: V, over = false) => (
  <S
    isOpen
    inline
    aria-label="Menu"
    overlay={over}
    onClose={() => {}}
    position={v.position as 'left'}
    isFullwidth={v.isFullwidth === 'true'}
  >
    <S.Header>
      <S.Title>Menu</S.Title>
      <S.Close />
    </S.Header>
    <S.Body>{body}</S.Body>
    <S.Footer>
      <Buttons>
        <Button isFullwidth>Sign out</Button>
      </Buttons>
    </S.Footer>
  </S>
);
export default kit({
  name: 'Sidebar',
  group: 'Components',
  sets: [
    {
      name: 'Components/Sidebar/Item',
      of: MI,
      when: (_p, el) => inSidebar(el),
      description:
        'One link in a sidebar: a Menu.Item, which the sidebar gives more padding and a rounder corner.',
      axes: { state: ['default', 'hovered', 'focused', 'pressed', 'active'] },
      width: 260,
      root: h => h.querySelector('li'),
      render: v => (
        <div
          className="sidebar is-active"
          style={{
            position: 'static',
            width: 'auto',
            transform: 'none',
            boxShadow: 'none',
            overflow: 'visible',
            background: 'none',
          }}
        >
          <Menu>
            <Menu.List>
              <MI href="#" icon="house" active={v.state === 'active'}>
                Dashboard
              </MI>
            </Menu.List>
          </Menu>
        </div>
      ),
      force: v =>
        (
          ({
            hovered: { a: ['hover'] },
            focused: { a: ['focus', 'focus-visible'] },
            pressed: { a: ['active'] },
          }) as Record<string, Record<string, string[]>>
        )[v.state],
      toVariant: p => ({ state: p.active ? 'active' : 'default' }),
      names: { li: 'Item', a: 'link' },
      text: {
        children: el =>
          [...el.querySelectorAll('a *')].find(
            e => !e.children.length && e.textContent?.trim()
          ) ?? el.querySelector('a'),
      },
      show: { hasIcon: { sel: '.menu-item-icon', def: true } },
      swap: { icon: '.menu-item-icon' },
    },
    {
      name: 'Components/Sidebar/Label',
      of: Menu.Label,
      when: (_p, el) => inSidebar(el),
      description:
        'The small heading over a group of links: a Menu.Label, which the sidebar gives more room.',
      width: 260,
      root: h => h.querySelector('.menu-label'),
      render: () => (
        <div
          className="sidebar is-active"
          style={{
            position: 'static',
            width: 'auto',
            transform: 'none',
            boxShadow: 'none',
            background: 'none',
          }}
        >
          <Menu>
            <Menu.Label>General</Menu.Label>
          </Menu>
        </div>
      ),
      names: { '.menu-label': 'Label' },
      text: { children: ':root' },
    },
    {
      name: 'Components/Sidebar/Close',
      of: Sidebar.Close,
      description: 'The cross in the header.',
      axes: { state: ['default', 'hovered'] },
      render: () => (
        <div
          className="sidebar is-active"
          style={{
            position: 'static',
            width: 'auto',
            transform: 'none',
            boxShadow: 'none',
          }}
        >
          <S.Close />
        </div>
      ),
      root: h => h.querySelector('.sidebar-close'),
      force: v =>
        v.state === 'hovered' ? { '.sidebar-close': ['hover'] } : undefined,
      names: { '.sidebar-close': 'Close' },
    },
    {
      name: 'Components/Sidebar/Panel',
      code: (v, p) => (
        <S
          isOpen={(() => {}) as any}
          onClose={() => {}}
          position={v.position as 'left'}
          isFullwidth={v.isFullwidth === 'true'}
        >
          {p.on('hasHeader') && (
            <S.Header>
              <S.Title>{p.text('title')}</S.Title>
              {p.on('hasClose') && <S.Close />}
            </S.Header>
          )}
          <S.Body>{p.slot('children')}</S.Body>
          {p.on('hasFooter') && <S.Footer>{p.slot('footer')}</S.Footer>}
        </S>
      ),
      of: Sidebar,
      at: '.sidebar',
      when: (_p, el) => el.matches('.is-active'),
      description:
        'The panel on its own, for building a screen around it. `position` is the side it slides in from.',
      axes: { position: ['left', 'right'], isFullwidth: ['false', 'true'] },
      solo: true,
      width: v => (v.isFullwidth === 'true' ? 390 : 260),
      root: h => h.querySelector('.sidebar'),
      // the content fills the panel, written so that it keeps filling it when an instance gets taller
      act: h => {
        const p = h.querySelector<HTMLElement>('.sidebar')!,
          c = h.querySelector<HTMLElement>('.sidebar-content')!;
        Object.assign(p.style, {
          display: 'flex',
          flexDirection: 'column',
          height: '560px',
        });
        Object.assign(c.style, { flex: '1 1 0', height: 'auto' });
      },
      render: v => <Page>{panel(v)}</Page>,
      toVariant: p => ({
        position: p.position ?? 'left',
        isFullwidth: String(!!p.isFullwidth),
      }),
      text: { title: '.sidebar-title' },
      show: {
        hasHeader: '.sidebar-header',
        hasClose: '.sidebar-close',
        hasFooter: '.sidebar-footer',
      },
      slots: { children: '.sidebar-body', footer: '.sidebar-footer' },
    },
    {
      name: 'Components/Sidebar',
      code: v => (
        <S
          isOpen={(() => {}) as any}
          onClose={() => {}}
          overlay={v.overlay === 'true'}
          position={v.position as 'left'}
        >
          {(() => {}) as any}
        </S>
      ),
      description:
        'An open sidebar over the page it came from. With `overlay` on, the page is dimmed and waits.',
      axes: { overlay: ['true', 'false'], position: ['left', 'right'] },
      solo: true,
      width: 960,
      render: v => <Page height={620}>{panel(v, v.overlay === 'true')}</Page>,
    },
  ],
  examples: [
    {
      title: 'Main menu',
      note: 'A menu button opens the sidebar from the left. The page behind it is dimmed.',
      width: 900,
      act: calm,
      render: () => (
        <Page height={440}>
          <div style={{ padding: '24px 24px 24px 300px' }}>
            <Title>Dashboard</Title>
            <Paragraph>Sales are up 12% on last week.</Paragraph>
          </div>
          {panel({ position: 'left' }, true)}
        </Page>
      ),
    },
    {
      title: 'Filters',
      note: 'From the right, without an overlay, so the list behind it stays in use.',
      width: 900,
      act: calm,
      render: () => (
        <Page height={440}>
          <div style={{ padding: 24 }}>
            <Title>Orders</Title>
            <Paragraph>248 orders this month.</Paragraph>
          </div>
          <S
            isOpen
            inline
            aria-label="Filters"
            overlay={false}
            onClose={() => {}}
            position="right"
            width="320px"
          >
            <S.Header>
              <S.Title>Filters</S.Title>
              <S.Close />
            </S.Header>
            <S.Body>
              <Input label="Customer" placeholder="Name or email" />
              <Field label="Status">
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                >
                  <Checkbox defaultChecked>Paid</Checkbox>
                  <Checkbox>Waiting</Checkbox>
                  <Checkbox>Refunded</Checkbox>
                </div>
              </Field>
            </S.Body>
            <S.Footer>
              <Buttons>
                <Button color="primary">Show orders</Button>
                <Button>Clear</Button>
              </Buttons>
            </S.Footer>
          </S>
        </Page>
      ),
    },
  ],
  docs: {
    summary:
      'A panel that slides in from the left or right, over the page. It holds a menu, filters or a short form.',
    anatomy: [
      [
        'overlay',
        'Dims the page while the sidebar is open. Leave it off to keep the page in use.',
      ],
      ['header', 'The title and the close button, over a line.'],
      [
        'body',
        'The `children` slot. It scrolls when it is taller than the panel.',
      ],
      ['footer', 'The `footer` slot, for actions that stay in view.'],
      ['item', 'A link of a Menu inside the sidebar.'],
    ],
    usage: [
      'Use Sidebar for a whole screen with the panel open, and Panel to place one on your own screen.',
      'The panel is 260 px wide, which is the `width` prop. Resize the instance for another width.',
      'Build a menu from Label and Item instances in the slot, with one item active.',
      'Use `isFullwidth` on a phone.',
      'For navigation that is always in view, use AppFrame or a Menu in a column.',
    ],
    dos: [
      'Give it a title, so people know what opened.',
      'Keep the close button in the header.',
    ],
    donts: [
      "Don't open one sidebar from inside another.",
      "Don't put a message that needs an answer here. Use Dialog.",
    ],
    states: [
      'Open and closed are the `isOpen` prop. Closed draws nothing.',
      'A menu item is default, hovered, focused, pressed or active. Active marks the current page.',
      'The close button has a hovered state.',
    ],
    a11y: [
      'It is a dialog to a screen reader, and it needs a name: point it at the title, or give it an `aria-label`.',
      'With an overlay it is modal. Tab stays inside it, and the page behind it does not scroll.',
      'Focus moves into the sidebar when it opens and goes back to where it was when it closes.',
      'Escape and a click on the overlay close it, unless `escapeClose`, `overlayClose` or `canCancel` say otherwise.',
    ],
    props: [
      'isOpen',
      'position',
      'width',
      'isFullwidth',
      'overlay',
      'overlayClose',
      'escapeClose',
      'canCancel',
      'children',
    ],
  },
});
