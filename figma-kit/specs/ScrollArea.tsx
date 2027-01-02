import {
  ScrollArea,
  Box,
  Title,
  Paragraph,
  Menu,
  Card,
  Strong,
} from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const MI = Menu.Item as any;
/** The browser draws the bars, and not at all in a picture. These are layers in their place, as macOS draws them. The fade is a mask in the browser and a layer in the color of the page here. */
const dress = (a: HTMLElement, v: V) => {
  const vp = a.querySelector<HTMLElement>(':scope > .scroll-area-viewport')!;
  Object.assign(a.style, {
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
  });
  Object.assign(vp.style, {
    flex: '1 1 0',
    minHeight: '0',
    overflow: 'hidden',
    maskImage: 'none',
  });
  const add = (name: string, css: string) => {
    const d = document.createElement('div');
    d.setAttribute('data-kit-name', name);
    d.style.cssText = 'position:absolute;' + css;
    a.append(d);
  };
  const down = v.orientation !== 'horizontal',
    across = v.orientation !== 'vertical',
    clear = 'rgb(from var(--bulma-scheme-main) r g b / .05)',
    page = 'var(--bulma-scheme-main)';
  if (v.hasFade === 'true') {
    if (down)
      add(
        'fade',
        `left:0;right:0;bottom:0;height:32px;background:linear-gradient(to bottom, ${clear}, ${page})`
      );
    if (across)
      add(
        'fade',
        `top:0;bottom:0;right:0;width:32px;background:linear-gradient(to right, ${clear}, ${page})`
      );
  }
  const lit = v.state === 'hovered' || v.showScrollbars === 'hover';
  if (v.showScrollbars === 'hover' && !['hovered', 'focused'].includes(v.state))
    return;
  const bar = `border-radius:3px;background:var(--bulma-scroll-area-thumb-${lit ? 'hover-' : ''}color);`;
  if (down) add('scrollbar', bar + 'right:2px;top:2px;width:6px;height:72px');
  if (across)
    add('scrollbar', bar + 'left:2px;bottom:2px;height:6px;width:120px');
};
const all = (v: Partial<V>) => (h: HTMLElement) => {
  h.querySelectorAll<HTMLElement>('.scroll-area').forEach(a =>
    dress(a, {
      orientation: a.matches('.is-vertical')
        ? 'vertical'
        : a.matches('.is-horizontal')
          ? 'horizontal'
          : 'both',
      showScrollbars: a.matches('.has-hover-scrollbars') ? 'hover' : 'auto',
      state: 'default',
      hasFade: String(a.matches('.has-fade')),
      ...v,
    } as V)
  );
};
const NOTES: [string, string][] = [
  [
    'Version 4.2',
    'Search finds orders by customer name. Filters stay on when you come back to the list.',
  ],
  [
    'Version 4.1',
    'Invoices can be sent to more than one address, and the totals round the way your bank does.',
  ],
  ['Version 4.0', 'A new home page shows what needs an answer today.'],
];
const notes = (
  <div style={{ paddingRight: 16 }}>
    {NOTES.map(([t, p], i) => (
      <div key={t} style={{ paddingTop: i ? 16 : 0 }}>
        <Strong>{t}</Strong>
        <Paragraph>{p}</Paragraph>
      </div>
    ))}
  </div>
);
const LOG = [
  '08:12:04  Build started on main by the nightly job',
  '08:12:31  Installed 1,204 packages in 27 seconds',
  '08:13:02  Checked types in 214 files, no errors',
  '08:14:40  Ran 312 tests in 41 files, all passed',
  '08:15:07  Uploaded 18 files to the staging server',
  '08:15:22  Smoke test answered in 180 milliseconds',
  '08:15:23  Waiting for someone to approve production',
  '08:31:55  Approved, and the rollout has started',
  '08:33:10  Half of the servers run the new version',
  '08:35:48  All of the servers run the new version',
];
const log = (
  <div>
    {LOG.map(l => (
      <div
        key={l}
        style={{
          width: 'max-content',
          whiteSpace: 'pre',
          fontFamily: 'var(--bulma-family-monospace)',
          fontSize: 14,
          lineHeight: '24px',
        }}
      >
        {l}
      </div>
    ))}
  </div>
);
const HOURS = [
  ['9:00', '11'],
  ['10:00', '12'],
  ['11:00', '14'],
  ['12:00', '15'],
  ['13:00', '16'],
  ['14:00', '16'],
  ['15:00', '15'],
  ['16:00', '13'],
  ['17:00', '12'],
  ['18:00', '10'],
  ['19:00', '9'],
];
const hours = (n = HOURS.length) => (
  <div
    style={{ display: 'flex', gap: 8, paddingBottom: 16, width: 'max-content' }}
  >
    {HOURS.slice(0, n).map(([t, d]) => (
      <div
        key={t}
        style={{
          width: 64,
          padding: '12px 0',
          textAlign: 'center',
          borderRadius: 6,
          background: 'var(--bulma-background)',
        }}
      >
        <div style={{ fontSize: 12, lineHeight: '18px' }}>{t}</div>
        <div style={{ fontSize: 20, lineHeight: '30px', fontWeight: 600 }}>
          {d}&deg;
        </div>
      </div>
    ))}
  </div>
);
const WHAT = { both: log, vertical: notes, horizontal: hours() } as const;
export default kit({
  name: 'ScrollArea',
  group: 'Components',
  sets: [
    {
      name: 'Components/ScrollArea',
      of: ScrollArea,
      description:
        'A box whose content scrolls inside it. Put the content in the slot, and resize the instance for height.',
      axes: {
        orientation: ['both', 'vertical', 'horizontal'],
        showScrollbars: ['auto', 'hover', 'always'],
        hasFade: ['false', 'true'],
        state: ['default', 'hovered', 'focused'],
      },
      width: 320,
      render: v => (
        <ScrollArea
          aria-label="Notes"
          height={v.orientation === 'horizontal' ? 96 : 176}
          orientation={v.orientation as 'both'}
          showScrollbars={v.showScrollbars as 'auto'}
          hasFade={v.hasFade === 'true'}
        >
          {WHAT[v.orientation as 'both']}
        </ScrollArea>
      ),
      act: (h, v) => dress(h.querySelector<HTMLElement>('.scroll-area')!, v),
      force: v =>
        v.state === 'hovered'
          ? { '.scroll-area': ['hover'] }
          : v.state === 'focused'
            ? {
                '.scroll-area-viewport': [
                  'focus',
                  'focus-visible',
                  'focus-within',
                ],
              }
            : undefined,
      toVariant: p => ({
        orientation: p.orientation ?? 'both',
        showScrollbars: p.showScrollbars ?? 'auto',
        hasFade: String(!!p.hasFade),
        state: 'default',
      }),
      slots: { children: '.scroll-area-viewport' },
      names: { '.scroll-area-viewport': 'viewport' },
    },
  ],
  examples: [
    {
      title: 'Release notes',
      note: 'The fade at the bottom says that there is more.',
      act: all({}),
      render: () => (
        <Box style={{ maxWidth: 420 }}>
          <Title size="5">What is new</Title>
          <ScrollArea
            aria-label="What is new"
            height={200}
            orientation="vertical"
            hasFade
          >
            {notes}
          </ScrollArea>
        </Box>
      ),
    },
    {
      title: 'A long menu',
      note: 'With `showScrollbars` hover the bar shows only under the pointer. The cut off item gives it away.',
      act: all({}),
      render: () => (
        <div style={{ maxWidth: 260 }}>
          <ScrollArea
            aria-label="Documentation"
            height={236}
            orientation="vertical"
            showScrollbars="hover"
          >
            <Menu>
              <Menu.Label>Guides</Menu.Label>
              <Menu.List>
                <MI href="#">Installation</MI>
                <MI href="#" active>
                  First report
                </MI>
                <MI href="#">Sharing a report</MI>
                <MI href="#">Scheduled exports</MI>
                <MI href="#">Roles and access</MI>
                <MI href="#">Audit log</MI>
                <MI href="#">Limits</MI>
              </Menu.List>
            </Menu>
          </ScrollArea>
        </div>
      ),
    },
    {
      title: 'Sideways',
      note: 'The hours of a day in one row.',
      act: all({}),
      width: 900,
      render: () => (
        <Card style={{ maxWidth: 560 }}>
          <Title size="5">Today in Bergen</Title>
          <ScrollArea
            aria-label="Hours"
            height={96}
            orientation="horizontal"
            hasFade
          >
            {hours()}
          </ScrollArea>
        </Card>
      ),
    },
  ],
  docs: {
    summary:
      'A box with a height of its own. When its content is taller or wider, it scrolls inside the box.',
    anatomy: [
      ['viewport', 'The `children` slot. What does not fit is cut off.'],
      [
        'scrollbar',
        'Thin, in the color of weak text. The browser draws it, so its shape differs from one system to another.',
      ],
      [
        'fade',
        'The content fades out at each edge that has more past it. Turn it on with `hasFade`.',
      ],
    ],
    usage: [
      'Put the content in the slot, and resize the instance to the `height` you want. `maxHeight` lets it stay shorter when there is little in it.',
      'Use orientation vertical for text and lists, horizontal for a row, and both for a log or a wide table.',
      'In this file the fade is a layer in the color of the page. On another background, change its fill.',
      'On phones, and on a Mac by default, the bar shows only while someone scrolls. The fade does not depend on it.',
      '`hasStableGutter` keeps room for the bar, so text does not move when the bar appears. It has no variant.',
    ],
    dos: [
      'Cut a line or an item in half at the edge, so people see that there is more.',
      'Keep the page itself as the main thing that scrolls.',
    ],
    donts: [
      "Don't put one inside another that scrolls the same way.",
      "Don't hide the bar with hover where nothing else tells that it scrolls.",
    ],
    states: [
      'hovered makes the bar stand out more, and shows it when `showScrollbars` is hover.',
      'focused draws a ring around the box. It can be focused only while it has more to show.',
      'always keeps the bar even when everything fits.',
    ],
    a11y: [
      'While it has more to show it is a tab stop, so the arrow keys, Page Up, Page Down, Home and End scroll it.',
      'Give it a name, such as Release notes. A screen reader says it when the box takes focus.',
      'The bar has 3:1 against the page in light and dark.',
      'The fade is off for people who ask for more contrast.',
    ],
    props: [
      'children',
      'height',
      'maxHeight',
      'orientation',
      'showScrollbars',
      'hasFade',
      'hasStableGutter',
      'onEdgeReach',
    ],
  },
});
