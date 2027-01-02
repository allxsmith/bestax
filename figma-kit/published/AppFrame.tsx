import {
  AppFrame,
  Box,
  Column,
  Columns,
  Footer,
  Icon,
  Menu,
  Navbar,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
/** Lets one page show a phone layout: rules for narrow windows apply inside .kit-phone, rules for wide ones do not. */
function phone() {
  const w = window as any;
  if (w.__phone) return;
  w.__phone = 1;
  const fit = (list: string, px: number) =>
    list.split(',').some(q => {
      const min = q.match(/min-width:\s*([\d.]+)px/),
        max = q.match(/max-width:\s*([\d.]+)px/);
      return (
        /width/.test(q) && (!min || px >= +min[1]) && (!max || px <= +max[1])
      );
    });
  const split = (s: string) => {
    const o: string[] = [];
    let d = 0,
      c = '';
    for (const ch of s) {
      if (ch === '(') d++;
      if (ch === ')') d--;
      if (ch === ',' && !d) {
        o.push(c.trim());
        c = '';
      } else c += ch;
    }
    return [...o, c.trim()];
  };
  const go = (rules: CSSRuleList, f: (s: string) => string) => {
    for (const r of [...rules] as any[]) {
      if (r.selectorText)
        r.selectorText = split(r.selectorText).map(f).join(', ');
      else if (r.cssRules) go(r.cssRules, f);
    }
  };
  for (const sh of [...document.styleSheets]) {
    let n = 0;
    try {
      n = sh.cssRules.length;
    } catch {
      continue;
    }
    for (let i = n - 1; i >= 0; i--) {
      const r = sh.cssRules[i] as CSSMediaRule;
      const q = r.conditionText ?? '';
      if (!(r instanceof CSSMediaRule) || !/width/.test(q)) continue;
      const small = fit(q, 390),
        big = fit(q, 1440);
      if (small && !big) {
        const k = sh.insertRule(
          r.cssText.replace(/^@media[^{]+/, '@media all '),
          i + 1
        );
        go(
          (sh.cssRules[k] as CSSMediaRule).cssRules,
          s => `:where(.kit-phone) ${s}`
        );
      }
      if (big && !small)
        go(r.cssRules, s => {
          const m = s.match(/^(.*?)(::[\w-]+)?$/s)!;
          return `${m[1]}:where(:not(.kit-phone *))${m[2] ?? ''}`;
        });
    }
  }
}
/** The frame picks its drawer from the window's width. With breakpoint=widescreen it is told the window is narrow. */
function narrow() {
  const w = window as any;
  if (w.__narrow) return;
  w.__narrow = 1;
  const mm = window.matchMedia.bind(window);
  window.matchMedia = (q: string) =>
    /1216px/.test(q)
      ? ({
          matches: false,
          media: q,
          onchange: null,
          addEventListener() {},
          removeEventListener() {},
          addListener() {},
          removeListener() {},
          dispatchEvent: () => false,
        } as MediaQueryList)
      : mm(q);
}
const isPhone = (el: Element) =>
  innerWidth < 1024 || !!el.closest('.kit-phone');
const Ph = ({
  children,
  h,
  grow,
}: {
  children: string;
  h?: number;
  grow?: boolean;
}) => (
  <div
    data-kit-name="placeholder"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: h,
      flexGrow: grow ? 1 : undefined,
      border: '1px dashed var(--bulma-border)',
      borderRadius: 6,
      fontSize: 12,
      color: 'var(--bulma-text-weak)',
    }}
  >
    {children}
  </div>
);
const col = { display: 'flex', flexDirection: 'column' } as const;
const header = (
  <AppFrame.Header data-kit-name="header" style={{ position: 'relative' }}>
    <Navbar aria-label="Site">
      <Navbar.Brand style={{ height: 52 }}>
        <Navbar.Item href="#" style={{ height: 52 }}>
          <strong>Fernhill</strong>
        </Navbar.Item>
        <AppFrame.Burger />
      </Navbar.Brand>
      <Navbar.Menu>
        <Navbar.Start />
        <Navbar.End>
          <Navbar.Item href="#">Help</Navbar.Item>
        </Navbar.End>
      </Navbar.Menu>
    </Navbar>
  </AppFrame.Header>
);
const menu = (at = 'Overview') => (
  <Menu>
    <Menu.Label>Work</Menu.Label>
    <Menu.List>
      <Menu.Item
        href="#"
        icon={<Icon name="house" />}
        active={at === 'Overview'}
      >
        Overview
      </Menu.Item>
      <Menu.Item href="#" icon={<Icon name="box" />} active={at === 'Orders'}>
        Orders
      </Menu.Item>
      <Menu.Item href="#" icon={<Icon name="users" />}>
        Customers
      </Menu.Item>
    </Menu.List>
    <Menu.Label>Account</Menu.Label>
    <Menu.List>
      <Menu.Item href="#" icon={<Icon name="gear" />}>
        Settings
      </Menu.Item>
    </Menu.List>
  </Menu>
);
/** The CSS grid has the menu and the aside beside two rows. Figma needs that nested: a row of the menu, a column of page and footer, and the aside. */
const nest = (host: HTMLElement) => {
  const f = host.querySelector('.app-frame') as HTMLElement,
    q = (n: string) => f.querySelector<HTMLElement>('.app-frame-' + n),
    [nav, main, aside, footer] = ['nav', 'main', 'aside', 'footer'].map(q);
  if (nav && getComputedStyle(nav).visibility === 'hidden')
    nav.style.display = 'none';
  const row = document.createElement('div'),
    col = document.createElement('div');
  row.className = f.className;
  row.style.cssText = 'display:flex;min-height:0';
  col.style.cssText =
    'display:flex;flex-direction:column;flex:1 1 0;min-width:0';
  row.dataset.kitName = 'body';
  col.dataset.kitName = 'page';
  if (main) col.append(main);
  if (footer) col.append(footer);
  if (nav) row.append(nav);
  row.append(col);
  if (aside) row.append(aside);
  f.style.display = 'flex';
  f.style.flexDirection = 'column';
  f.append(row);
};
const H = 800;
const fits = (el: Element) => {
  const w = (s: string) => {
    const x = el.querySelector(s);
    return x && getComputedStyle(x).visibility !== 'hidden'
      ? Math.round(x.getBoundingClientRect().width)
      : 0;
  };
  return (
    [0, 64, 256].includes(w('.app-frame-nav')) &&
    [0, 320].includes(w('.app-frame-aside'))
  );
};
// the rail only shows once the menu is collapsed. Before that, rail wraps each item in a Tooltip, which would leave loose layers here
/** A page shorter than the window is held open by min-height, which an instance that hugs cannot show. */
const full = (el: Element) =>
  el.getBoundingClientRect().height -
    (parseFloat(getComputedStyle(el).minHeight) || 0) >
  1;
const part = (n: string) => (el: Element) =>
  el.querySelector(`.app-frame-${n}`);
const shown = {
  hasAside: { sel: '.app-frame-aside', def: false },
  hasFooter: { sel: '.app-frame-footer', def: false },
};
const rows = [
  ['Harbor Cafe', '12 items', 'Packed'],
  ['Lindqvist Books', '3 items', 'Shipped'],
  ['North Pier Studio', '48 items', 'Waiting'],
];
const phoneFrame = (v: V, main: any, at?: string) => {
  phone();
  narrow();
  return (
    <div className="kit-phone kit-mobile">
      <AppFrame
        breakpoint="widescreen"
        navOpen={v.navOpen === 'true'}
        skipLink={false}
        style={{ contain: 'layout', minHeight: 0, overflow: 'hidden' }}
      >
        {header}
        <AppFrame.Nav>
          <div data-slot="" data-kit-name="nav" style={col}>
            {menu(at)}
          </div>
        </AppFrame.Nav>
        {main}
      </AppFrame>
    </div>
  );
};
export default kit({
  name: 'AppFrame',
  group: 'Layout',
  sets: [
    {
      name: 'Layout/AppFrame/Desktop',
      code: (v, p) => (
        <AppFrame navCollapsed={v.navCollapsed === 'true'}>
          <AppFrame.Header>{p.slot('header')}</AppFrame.Header>
          <AppFrame.Nav rail={v.rail === 'true'}>{p.slot('nav')}</AppFrame.Nav>
          <AppFrame.Main>{p.slot('main')}</AppFrame.Main>
          {p.on('hasAside') && (
            <AppFrame.Aside>{p.slot('aside')}</AppFrame.Aside>
          )}
          {p.on('hasFooter') && (
            <AppFrame.Footer>{p.slot('footer')}</AppFrame.Footer>
          )}
        </AppFrame>
      ),
      of: AppFrame,
      act: nest,
      axes: { navCollapsed: ['false', 'true'], rail: ['false', 'true'] },
      cols: 'rail',
      width: 1440,
      description:
        'The frame of an app on a wide screen: a header, a menu on the left and the page. Turn on the aside and the footer when you need them.',
      render: v => {
        const c = v.navCollapsed === 'true',
          r = v.rail === 'true';
        return (
          <AppFrame navCollapsed={c} skipLink={false} style={{ minHeight: 0 }}>
            {header}
            <AppFrame.Nav
              rail={c && r}
              data-kit-name="nav"
              {...(c && r ? { 'data-kit-raw': '' } : {})}
              style={{
                blockSize: 'auto',
                minBlockSize: 0,
                alignSelf: 'stretch',
                position: 'static',
                flex: 'none',
              }}
            >
              {menu()}
            </AppFrame.Nav>
            <AppFrame.Main
              data-kit-name="main"
              data-kit-keep="least-height"
              style={col}
            >
              <Ph h={H - 52}>Page</Ph>
            </AppFrame.Main>
            <AppFrame.Aside
              data-kit-name="aside"
              style={{ ...col, flex: 'none' }}
            >
              <Ph grow>Aside</Ph>
            </AppFrame.Aside>
            <AppFrame.Footer data-kit-name="footer">
              <Ph h={64}>Footer</Ph>
            </AppFrame.Footer>
          </AppFrame>
        );
      },
      slots: {
        header: part('header'),
        nav: el => {
          const n = el.querySelector('.app-frame-nav');
          return n && getComputedStyle(n).visibility !== 'hidden' ? n : null;
        },
        main: part('main'),
        aside: part('aside'),
        footer: part('footer'),
      },
      show: shown,
      when: (p, el) => !p.bgColor && !isPhone(el) && fits(el) && full(el),
      toVariant: (p, el) => {
        const n = el.querySelector(':scope > .app-frame-nav'),
          c = el.classList.contains('is-nav-collapsed');
        return {
          navCollapsed: String(c),
          rail: String(!!n?.classList.contains('is-rail')),
        };
      },
    },
    {
      name: 'Layout/AppFrame/Mobile',
      code: (v, p) => (
        <AppFrame defaultNavOpen={v.navOpen === 'true'}>
          <AppFrame.Header>{p.slot('header')}</AppFrame.Header>
          <AppFrame.Nav>{p.slot('nav')}</AppFrame.Nav>
          <AppFrame.Main>{p.slot('main')}</AppFrame.Main>
          {p.on('hasAside') && (
            <AppFrame.Aside>{p.slot('aside')}</AppFrame.Aside>
          )}
          {p.on('hasFooter') && (
            <AppFrame.Footer>{p.slot('footer')}</AppFrame.Footer>
          )}
        </AppFrame>
      ),
      of: AppFrame,
      axes: { navOpen: ['false', 'true'] },
      cols: 'navOpen',
      width: 390,
      solo: true,
      root: h => h.querySelector('.app-frame'),
      description:
        'The frame on a phone. The menu is a drawer behind the burger, and the aside moves under the page.',
      render: v =>
        phoneFrame(
          v,
          <>
            <AppFrame.Main
              data-kit-name="main"
              data-kit-keep="least-height"
              style={col}
            >
              <Ph h={648}>Page</Ph>
            </AppFrame.Main>
            <AppFrame.Aside data-kit-name="aside">
              <Ph h={120}>Aside</Ph>
            </AppFrame.Aside>
            <AppFrame.Footer data-kit-name="footer">
              <Ph h={64}>Footer</Ph>
            </AppFrame.Footer>
          </>
        ),
      slots: {
        header: part('header'),
        nav: el =>
          el.querySelector('.app-frame-nav.is-active > [data-slot]') ??
          el.querySelector('.app-frame-nav.is-active > .menu'),
        main: part('main'),
        aside: part('aside'),
        footer: part('footer'),
      },
      show: shown,
      when: (p, el) => !p.bgColor && isPhone(el),
      toVariant: p => ({ navOpen: String(!!p.navOpen) }),
    },
    {
      name: 'Layout/AppFrame/ResizeHandle',
      code: v => (
        <AppFrame.Nav resizable stepButtons={v.stepButtons === 'true'} />
      ),
      axes: {
        stepButtons: ['false', 'true'],
        state: ['default', 'hovered', 'focused'],
      },
      cols: 'state',
      width: 24,
      gap: 48,
      solo: true,
      root: h => h.querySelector('.app-frame'),
      description:
        'The handle of a `resizable` menu. Center it on the right edge of the menu. At rest, without the step buttons, nothing shows.',
      force: v =>
        v.state === 'default'
          ? undefined
          : {
              '.app-frame-handle':
                v.state === 'hovered' ? ['hover'] : ['focus', 'focus-visible'],
            },
      act: host => {
        const f = host.querySelector('.app-frame') as HTMLElement;
        f.style.cssText =
          'display:block;position:relative;width:24px;height:320px;min-height:0';
        for (const c of [...f.children] as HTMLElement[]) {
          if (c.classList.contains('app-frame-handle'))
            c.style.cssText =
              'position:absolute;inset:0 6px;margin:0;block-size:auto;inline-size:auto;align-self:stretch;justify-self:stretch';
          else if (c.classList.contains('app-frame-buttons'))
            c.style.cssText =
              'position:absolute;inset:0;block-size:auto;inline-size:24px;margin:0;align-self:stretch';
          else c.style.display = 'none';
        }
      },
      render: v => (
        <AppFrame skipLink={false} data-kit-name="resize-handle">
          {header}
          <AppFrame.Nav resizable stepButtons={v.stepButtons === 'true'}>
            {menu()}
          </AppFrame.Nav>
          <AppFrame.Main>Page</AppFrame.Main>
        </AppFrame>
      ),
    },
  ],
  examples: [
    {
      title: 'An orders page',
      width: 1000,
      act: nest,
      note: 'The header holds a Navbar with the burger, and the menu marks the page you are on.',
      render: () => (
        <div style={{ border: '1px solid var(--bulma-border)' }}>
          <AppFrame skipLink={false} style={{ minHeight: 0 }}>
            {header}
            <AppFrame.Nav
              style={{
                blockSize: 'auto',
                minBlockSize: 0,
                alignSelf: 'stretch',
                position: 'static',
                flex: 'none',
              }}
            >
              {menu('Orders')}
            </AppFrame.Nav>
            <AppFrame.Main style={{ minHeight: H - 52 }}>
              <Section>
                <Title size="4">Orders</Title>
                <Columns>
                  {rows.map(([a, b, c]) => (
                    <Column key={a}>
                      <Box>
                        <p>
                          <strong>{a}</strong>
                        </p>
                        <p>{b}</p>
                        <p>{c}</p>
                      </Box>
                    </Column>
                  ))}
                </Columns>
              </Section>
            </AppFrame.Main>
            <AppFrame.Footer>
              <Footer as="div">
                <p style={{ textAlign: 'center' }}>Fernhill, 12 Mill Lane</p>
              </Footer>
            </AppFrame.Footer>
          </AppFrame>
        </div>
      ),
    },
    {
      title: 'On a phone',
      width: 900,
      note: 'Closed and open. The drawer leaves a strip of the page in view, and a close button sits at its top.',
      render: () => (
        <div style={{ display: 'flex', gap: 24 }}>
          {['false', 'true'].map(o => (
            <div
              key={o}
              style={{ width: 390, border: '1px solid var(--bulma-border)' }}
            >
              {phoneFrame(
                { navOpen: o },
                <AppFrame.Main>
                  <div style={{ height: 648 }}>
                    <Section>
                      <Title size="4">Orders</Title>
                      {rows.map(([a, b]) => (
                        <Box key={a}>
                          <p>
                            <strong>{a}</strong>
                          </p>
                          <p>{b}</p>
                        </Box>
                      ))}
                    </Section>
                  </div>
                </AppFrame.Main>,
                'Orders'
              )}
            </div>
          ))}
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'The frame around every page of an app: a header, a menu at the side, the page, and if you need them an aside and a footer.',
    anatomy: [
      [
        'header',
        'The slot for a Navbar, which stays at the top while the page scrolls.',
      ],
      [
        'nav',
        'The slot for a Menu. It is 256 pixels wide, or 64 as a rail of icons.',
      ],
      ['main', 'The slot for the page. Start with a Section.'],
      ['aside', 'Optional, 320 pixels wide. Turn it on with `hasAside`.'],
      ['footer', 'Optional, under the page. Turn it on with `hasFooter`.'],
      [
        'ResizeHandle',
        'For a menu people can make wider, with `resizable` in code.',
      ],
    ],
    usage: [
      'Use Desktop from 1024 pixels up and Mobile below. In code `breakpoint` can move that to 769 or 1216 pixels.',
      '`navCollapsed` takes the menu away. With `rail` it shrinks to its icons instead, so give every menu item an icon.',
      'On a phone the burger opens the drawer, `navOpen` here. It covers the page with a backdrop.',
      'In the rail the labels are gone. In code they come back as tooltips.',
      'The frame is at least 800 pixels high, and 700 on a phone, also while `main` is empty. It grows with the page. For a taller one, resize the copy and set `body` to Fill container.',
      '`main` has no padding of its own, as in code. Put a Section in it, or give the slot a padding.',
    ],
    dos: [
      'Use one frame for the whole app and change only what is in `main`.',
      'Mark the current page in the menu.',
    ],
    donts: [
      "Don't use the rail for items without icons.",
      "Don't put page actions in the menu. Keep them in `main`.",
      "Don't use it for a marketing page. Use a Navbar, Sections and a Footer.",
    ],
    states: [
      'navCollapsed: the menu is away, or down to icons with `rail`. The burger turns it back on.',
      'navOpen: the drawer over the page, on a phone.',
      'The resize handle shows a line in the primary color when hovered, and the focus ring when focused.',
    ],
    a11y: [
      'The header, menu, page, aside and footer are landmarks, so screen reader users can jump between them.',
      'A skip link comes first on the page and shows when it has focus. It moves focus to the page.',
      'The open drawer keeps focus inside. Escape, the close button and the backdrop close it, and focus goes back to the burger.',
      'The labels in the rail stay the names of the links.',
    ],
    props: ['navOpen', 'navCollapsed', 'breakpoint', 'skipLink'],
  },
});
