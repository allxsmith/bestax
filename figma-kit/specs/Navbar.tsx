import { Navbar, Button, Buttons, Input, Icon } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type V } from 'kit';
const colors = [
  'default',
  ...COLORS,
  'black',
  'dark',
  'light',
  'white',
] as const;
/** Lets a phone layout sit beside a desktop one: inside a .kit-mobile box the library's width queries answer as at 375 pixels, and as at 1440 outside it. */
let done = false;
function phoneRules() {
  if (done || typeof document === 'undefined') return;
  done = true;
  const PHONE = 375,
    px = (s: string) => parseFloat(s);
  const scope = (sel: string, add: string) =>
    sel
      .split(/,(?![^(]*\))/)
      .map(x => {
        const i = x.search(/::/);
        const [a, b] = i < 0 ? [x, ''] : [x.slice(0, i), x.slice(i)];
        return a.trim() + add + b;
      })
      .join(', ');
  const all = (rules: CSSRuleList, f: (r: CSSStyleRule) => void) => {
    for (const r of [...rules]) if (r instanceof CSSStyleRule) f(r);
  };
  for (const sheet of [...document.styleSheets])
    for (const r of [...sheet.cssRules])
      if (r instanceof CSSMediaRule) {
        const q = r.media.mediaText;
        if (/forced|motion|scheme|hover|pointer|contrast/.test(q)) continue;
        const min = q.match(/min-width:\s*([\d.]+)px/),
          max = q.match(/max-width:\s*([\d.]+)px/);
        if (!min && !max) continue;
        const phone =
            (!min || px(min[1]) <= PHONE) && (!max || px(max[1]) >= PHONE),
          wide = matchMedia(q).matches;
        if (phone === wide) continue;
        all(r.cssRules, s => {
          s.selectorText = scope(
            s.selectorText,
            phone ? ':where(.kit-mobile *)' : ':where(:not(.kit-mobile *))'
          );
        });
        r.media.mediaText = 'all';
      }
}
export const Phone = ({
  children,
  width = 375,
}: {
  children: React.ReactNode;
  width?: number;
}) => {
  phoneRules();
  return (
    <div className="kit-mobile" style={{ width }}>
      {children}
    </div>
  );
};
const phone = (el: Element) => !!el.closest('.kit-mobile') || innerWidth < 1024;
const inPanel = (el: Element) => !!el.closest('.navbar-dropdown');
const textOnly = (el: Element) =>
  /^(A|BUTTON)$/.test(el.tagName) && !el.children.length;
export const Desk = ({ children }: { children: React.ReactNode }) => {
  phoneRules();
  return children as React.ReactElement;
};
// at rest an item has no fill of its own. Here it gets the fill of its bar, so its text can be read on any board
const rest = (s: string) =>
  s === 'default' || s === 'open'
    ? { backgroundColor: 'var(--bulma-navbar-background-color)' }
    : undefined;
const force = (s: string) =>
  s === 'hovered'
    ? ['hover']
    : s === 'pressed'
      ? ['active', 'hover']
      : s === 'focused'
        ? ['focus', 'focus-within', 'focus-visible']
        : [];
// an item takes its colors from the navbar around it
const barColor = (_: any, el: Element): string =>
  colors.find(c => el.closest('.navbar')?.classList.contains('is-' + c)) ??
  'default';
const spaced = (el: Element) => String(!!el.closest('.navbar.is-spaced'));
const item = (p: any, el: Element): Partial<V> => ({
  color: barColor(p, el),
  state: p.active ? 'active' : 'default',
});
const barItem = (p: any, el: Element): Partial<V> => ({
  ...item(p, el),
  isSpaced: spaced(el),
});
const linkState = (el: Element) =>
  el.closest('.has-dropdown')?.classList.contains('is-active')
    ? 'open'
    : 'default';
const states = ['default', 'hovered', 'focused', 'pressed', 'active'] as const;
const Mark = () => (
  <span
    data-kit-name="logo"
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      fontWeight: 700,
      fontSize: 20,
    }}
  >
    <i className="fas fa-cubes" />
    Lumen
  </span>
);
// a slot is as tall as what is in it, so the parts that are not items carry the height of the bar
const tall = { height: 52 };
const Bar = ({ color, open, menu, ...p }: any) => (
  <Navbar color={color} {...p}>
    <Navbar.Brand
      style={menu === undefined ? undefined : { paddingInlineEnd: 6 }}
    >
      <Navbar.Item as="div" style={tall}>
        <Mark />
      </Navbar.Item>
      <Navbar.Burger
        active={menu}
        aria-label="menu"
        style={menu === undefined ? undefined : { marginInlineEnd: 0 }}
      />
    </Navbar.Brand>
    <Navbar.Menu active={menu}>
      <Navbar.Start>
        <Navbar.Item href="#" active>
          Home
        </Navbar.Item>
        <Navbar.Item href="#">Pricing</Navbar.Item>
        <Navbar.Item href="#">Docs</Navbar.Item>
        <Navbar.Dropdown active={!!open}>
          <Navbar.Link>More</Navbar.Link>
          <Navbar.DropdownMenu style={open ? { width: 200 } : undefined}>
            <Navbar.Item href="#">About</Navbar.Item>
            <Navbar.Item href="#">Jobs</Navbar.Item>
            <Navbar.Divider />
            <Navbar.Item href="#">Report an issue</Navbar.Item>
          </Navbar.DropdownMenu>
        </Navbar.Dropdown>
      </Navbar.Start>
      <Navbar.End>
        <Navbar.Item
          as="div"
          style={p.isSpaced || menu !== undefined ? undefined : tall}
        >
          <Buttons>
            <Button size="small" color={color ? undefined : 'primary'}>
              Sign up
            </Button>
            <Button size="small">Log in</Button>
          </Buttons>
        </Navbar.Item>
      </Navbar.End>
    </Navbar.Menu>
  </Navbar>
);
const slots = {
  brand: '.navbar-brand',
  start: '.navbar-start',
  end: '.navbar-end',
};
export default kit({
  name: 'Navbar',
  group: 'Components',
  sets: [
    {
      name: 'Components/Navbar/Item',
      of: Navbar.Item,
      when: (p, el) => textOnly(el) && !inPanel(el) && !phone(el),
      root: h => h.querySelector('a.navbar-item'),
      description: 'A link in the bar, on a desktop.',
      axes: { color: colors, isSpaced: ['false', 'true'], state: states },
      gap: 24,
      render: v => (
        <Desk>
          <Navbar
            color={val(v.color)}
            isSpaced={v.isSpaced === 'true'}
            style={
              v.isSpaced === 'true'
                ? { padding: 0, minHeight: 0, background: 'none' }
                : undefined
            }
          >
            <Navbar.Menu>
              <Navbar.Start>
                <Navbar.Item
                  href="#"
                  style={rest(v.state)}
                  active={v.state === 'active'}
                >
                  Pricing
                </Navbar.Item>
              </Navbar.Start>
            </Navbar.Menu>
          </Navbar>
        </Desk>
      ),
      force: v => ({ 'a.navbar-item': force(v.state) }),
      text: { children: ':root' },
      toVariant: barItem,
    },
    {
      name: 'Components/Navbar/Link',
      of: Navbar.Link,
      when: (p, el) => textOnly(el) && !phone(el),
      root: h => h.querySelector('.navbar-link'),
      description:
        'The item that opens a panel. Open is how it looks while its panel shows.',
      axes: {
        color: colors,
        isSpaced: ['false', 'true'],
        arrowless: ['false', 'true'],
        state: ['default', 'hovered', 'focused', 'open'],
      },
      gap: 24,
      render: v => (
        <Desk>
          <Navbar
            color={val(v.color)}
            isSpaced={v.isSpaced === 'true'}
            style={
              v.isSpaced === 'true'
                ? { padding: 0, minHeight: 0, background: 'none' }
                : undefined
            }
          >
            <Navbar.Menu>
              <Navbar.Start>
                <Navbar.Dropdown active={v.state === 'open'}>
                  <Navbar.Link
                    style={rest(v.state)}
                    arrowless={v.arrowless === 'true'}
                  >
                    More
                  </Navbar.Link>
                </Navbar.Dropdown>
              </Navbar.Start>
            </Navbar.Menu>
          </Navbar>
        </Desk>
      ),
      force: v => ({ '.navbar-link': force(v.state) }),
      text: { children: ':root' },
      toVariant: (p, el) => ({
        color: barColor(p, el),
        isSpaced: spaced(el),
        state: linkState(el),
      }),
    },
    {
      name: 'Components/Navbar/DropdownItem',
      of: Navbar.Item,
      when: (p, el) => textOnly(el) && inPanel(el) && !phone(el),
      width: 220,
      root: h => h.querySelector('.navbar-dropdown a'),
      description: 'A link in the panel of a navbar.',
      axes: { color: colors, state: states },
      render: v => (
        <Navbar color={val(v.color)}>
          <div
            className="navbar-dropdown"
            style={{
              position: 'static',
              display: 'block',
              width: '100%',
              padding: 0,
              border: 0,
              boxShadow: 'none',
              borderRadius: 0,
            }}
          >
            <Navbar.Item href="#" active={v.state === 'active'}>
              About
            </Navbar.Item>
          </div>
        </Navbar>
      ),
      force: v => ({ 'a.navbar-item': force(v.state) }),
      text: { children: ':root' },
      toVariant: item,
    },
    {
      name: 'Components/Navbar/DropdownMenu',
      of: Navbar.DropdownMenu,
      when: (p, el) => !phone(el),
      root: h => h.querySelector('.kit-panel'),
      description: 'The panel a Navbar.Dropdown opens.',
      axes: {
        color: colors,
        isSpaced: ['false', 'true'],
        up: ['false', 'true'],
      },
      render: v => (
        <Desk>
          <Navbar
            color={val(v.color)}
            isSpaced={v.isSpaced === 'true'}
            style={{ padding: 0, minHeight: 0, background: 'none' }}
          >
            <Navbar.Dropdown active up={v.up === 'true'}>
              <div className="kit-panel" style={{ width: 200 }}>
                <Navbar.DropdownMenu
                  up={v.up === 'true'}
                  style={{ position: 'static' }}
                >
                  <Navbar.Item href="#">About</Navbar.Item>
                  <Navbar.Item href="#">Jobs</Navbar.Item>
                  <Navbar.Divider />
                  <Navbar.Item href="#">Report an issue</Navbar.Item>
                </Navbar.DropdownMenu>
              </div>
            </Navbar.Dropdown>
          </Navbar>
        </Desk>
      ),
      slots: {
        children: el =>
          el.matches('.navbar-dropdown')
            ? el
            : el.querySelector('.navbar-dropdown'),
      },
      toVariant: (p, el) => ({
        color: barColor(p, el),
        isSpaced: spaced(el),
        up: String(!!el.closest('.has-dropdown-up')),
      }),
    },
    {
      name: 'Components/Navbar/Burger',
      of: Navbar.Burger,
      root: h => h.querySelector('.navbar-burger'),
      description: 'The button that opens the menu on a small screen.',
      axes: {
        active: ['false', 'true'],
        state: ['default', 'hovered', 'focused', 'pressed'],
      },
      render: v => (
        <Phone width={80}>
          <Navbar>
            <Navbar.Brand>
              <Navbar.Burger active={v.active === 'true'} aria-label="menu" />
            </Navbar.Brand>
          </Navbar>
        </Phone>
      ),
      force: v => ({ '.navbar-burger': force(v.state) }),
    },
    {
      name: 'Components/Navbar/Mobile/Item',
      of: Navbar.Item,
      when: (p, el) => textOnly(el) && !inPanel(el) && phone(el),
      root: h => h.querySelector('a.navbar-item'),
      description: 'A link of the open menu on a small screen.',
      axes: { color: colors, state: states },
      render: v => (
        <Phone>
          <Navbar color={val(v.color)} style={{ minHeight: 0 }}>
            <Navbar.Menu active style={{ padding: 0, boxShadow: 'none' }}>
              <Navbar.Start>
                <Navbar.Item
                  href="#"
                  style={rest(v.state)}
                  active={v.state === 'active'}
                >
                  Pricing
                </Navbar.Item>
              </Navbar.Start>
            </Navbar.Menu>
          </Navbar>
        </Phone>
      ),
      width: 375,
      force: v => ({ 'a.navbar-item': force(v.state) }),
      text: { children: ':root' },
      toVariant: item,
    },
    {
      name: 'Components/Navbar/Mobile/Link',
      of: Navbar.Link,
      when: (p, el) => textOnly(el) && phone(el),
      root: h => h.querySelector('.navbar-link'),
      description:
        'The heading of a group of links in the open menu on a small screen. The links under it always show.',
      axes: { color: colors, state: ['default', 'hovered', 'focused', 'open'] },
      render: v => (
        <Phone>
          <Navbar color={val(v.color)} style={{ minHeight: 0 }}>
            <Navbar.Menu active style={{ padding: 0, boxShadow: 'none' }}>
              <Navbar.Start>
                <Navbar.Dropdown active={v.state === 'open'}>
                  <Navbar.Link style={rest(v.state)}>More</Navbar.Link>
                </Navbar.Dropdown>
              </Navbar.Start>
            </Navbar.Menu>
          </Navbar>
        </Phone>
      ),
      width: 375,
      force: v => ({ '.navbar-link': force(v.state) }),
      text: { children: ':root' },
      toVariant: (p, el) => ({ color: barColor(p, el), state: linkState(el) }),
    },
    {
      name: 'Components/Navbar/Mobile/DropdownItem',
      of: Navbar.Item,
      when: (p, el) => textOnly(el) && inPanel(el) && phone(el),
      root: h => h.querySelector('.navbar-dropdown a'),
      description:
        'A link under a Navbar.Link in the open menu on a small screen.',
      axes: { color: colors, state: states },
      render: v => (
        <Phone>
          <Navbar color={val(v.color)} style={{ minHeight: 0 }}>
            <Navbar.Menu active style={{ padding: 0, boxShadow: 'none' }}>
              <Navbar.Start>
                <div className="navbar-dropdown" style={{ padding: 0 }}>
                  <Navbar.Item href="#" active={v.state === 'active'}>
                    About
                  </Navbar.Item>
                </div>
              </Navbar.Start>
            </Navbar.Menu>
          </Navbar>
        </Phone>
      ),
      width: 375,
      force: v => ({ 'a.navbar-item': force(v.state) }),
      text: { children: ':root' },
      toVariant: item,
    },
    {
      name: 'Components/Navbar',
      code: (v, p) => (
        <Navbar
          color={val(v.color)}
          isSpaced={v.isSpaced === 'true'}
          hasShadow={v.hasShadow === 'true'}
        >
          <Navbar.Brand>{p.slot('brand')}</Navbar.Brand>
          <Navbar.Menu>
            <Navbar.Start>{p.slot('start')}</Navbar.Start>
            <Navbar.End>{p.slot('end')}</Navbar.End>
          </Navbar.Menu>
        </Navbar>
      ),
      of: Navbar,
      when: (p, el) => !phone(el),
      width: 1100,
      description: 'The bar on a desktop, from 1024 pixels up.',
      axes: {
        color: colors,
        isSpaced: ['false', 'true'],
        hasShadow: ['false', 'true'],
      },
      cols: 'hasShadow',
      render: v => (
        <Desk>
          <Bar
            color={val(v.color)}
            isSpaced={v.isSpaced === 'true'}
            hasShadow={v.hasShadow === 'true'}
          />
        </Desk>
      ),
      slots,
    },
    {
      name: 'Components/Navbar/Mobile',
      code: (v, p) => (
        <Navbar color={val(v.color)}>
          <Navbar.Brand>{p.slot('brand')}</Navbar.Brand>
          <Navbar.Menu active={v.active === 'true'}>
            <Navbar.Start>{p.slot('start')}</Navbar.Start>
            <Navbar.End>{p.slot('end')}</Navbar.End>
          </Navbar.Menu>
        </Navbar>
      ),
      of: Navbar,
      when: (p, el) => phone(el),
      root: h => h.querySelector('.navbar'),
      description:
        'The bar below 1024 pixels. The menu sits behind the burger.',
      width: 375,
      gap: 48,
      axes: { color: colors, active: ['false', 'true'] },
      cols: 'active',
      render: v => (
        <Phone>
          <Bar color={val(v.color)} menu={v.active === 'true'} />
        </Phone>
      ),
      slots,
      toVariant: (p, el) => ({
        active: String(!!el.querySelector('.navbar-menu.is-active')),
      }),
    },
  ],
  examples: [
    {
      title: 'Site header',
      note: 'The current page is active, and the sign up button sits at the end.',
      width: 1000,
      render: () => (
        <div style={{ minHeight: 230 }}>
          <Bar open hasShadow />
        </div>
      ),
    },
    {
      title: 'App header',
      width: 1000,
      render: () => (
        <Navbar color="dark">
          <Navbar.Brand>
            <Navbar.Item as="div" style={tall}>
              <Mark />
            </Navbar.Item>
          </Navbar.Brand>
          <Navbar.Menu>
            <Navbar.Start>
              <Navbar.Item href="#">Projects</Navbar.Item>
              <Navbar.Item href="#" active>
                Reports
              </Navbar.Item>
              <Navbar.Item href="#">Team</Navbar.Item>
            </Navbar.Start>
            <Navbar.End>
              <Navbar.Item as="div" style={tall}>
                <Input
                  size="small"
                  aria-label="Search"
                  placeholder="Search projects"
                  iconLeftName="magnifying-glass"
                />
              </Navbar.Item>
            </Navbar.End>
          </Navbar.Menu>
        </Navbar>
      ),
    },
    {
      title: 'On a phone',
      note: 'Closed, and with the menu open.',
      width: 1000,
      render: () => (
        <div style={{ display: 'flex', gap: 48 }}>
          {[false, true].map(m => (
            <div
              key={String(m)}
              data-kit-name="phone"
              style={{
                height: 440,
                overflow: 'hidden',
                border: '1px solid var(--bulma-border-weak)',
                borderRadius: 12,
              }}
            >
              <Phone>
                <Bar menu={m} />
              </Phone>
            </div>
          ))}
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'The bar across the top of a site or an app: the brand, the main links and the account actions.',
    anatomy: [
      ['brand', 'The logo, and the burger on small screens.'],
      ['start', 'The links on the left.'],
      ['end', 'Actions on the right, such as sign in or search.'],
      [
        'item',
        'A link: Navbar / Item, or Navbar / Mobile / Item in the open menu of a phone.',
      ],
      [
        'dropdown',
        'A link with an arrow, Navbar / Link, and the panel it opens, Navbar / DropdownMenu.',
      ],
    ],
    usage: [
      'Use Navbar from 1024 pixels up and Navbar / Mobile below that. In code it is one component that switches on its own.',
      'Edit the `brand`, `start` and `end` slots, and keep the `color` of the items the same as the color of the bar.',
      'Navbar / Item and Navbar / Link carry the fill of the bar, so they can be read anywhere. In code they are see-through at rest.',
      'To show an open dropdown, set Navbar / Link to open and place a Navbar / DropdownMenu under it. In code the panel is as wide as its longest item, so resize it to fit.',
      '`transparent` takes the fill off the items when hovered, and `fixed` pins the bar to an edge of the window. Neither changes how the bar looks at rest.',
      'Any component can sit in an item: a button, a search field, an avatar. Small ones keep the bar at 52 pixels. When a taller one makes the bar grow, set the items to fill its height.',
    ],
    dos: [
      'Keep the bar to about seven links. Put the rest in a dropdown.',
      'Mark the page people are on with active.',
    ],
    donts: [
      "Don't put the main action of a page in the navbar.",
      "Don't hide the menu behind a burger on a desktop.",
    ],
    states: [
      'An item is hovered, focused, pressed or active, the current page. focused is for people who move with the keyboard: the hovered fill and a ring.',
      'open on Navbar / Link is the `active` prop of Navbar.Dropdown.',
      '`active` on the burger and the menu opens the menu on a small screen.',
    ],
    a11y: [
      'The bar is a navigation landmark. Give each one its own name when a page has two.',
      '`active` sets `aria-current="page"`, so the current page is not only a color.',
      'The burger needs a name and says whether the menu is open.',
      'Enter and Space open a dropdown, and Escape closes it.',
    ],
    props: [
      'color',
      'transparent',
      'isSpaced',
      'hasShadow',
      'fixed',
      'Navbar.Item.active',
      'Navbar.Link.arrowless',
      'Navbar.Burger.active',
      'Navbar.Menu.active',
      'Navbar.Dropdown.right',
      'Navbar.Dropdown.up',
      'Navbar.Dropdown.hoverable',
      'Navbar.Dropdown.active',
    ],
  },
});
void Icon;
