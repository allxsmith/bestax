import { useId, type ReactNode } from 'react';
import {
  Tour,
  Button,
  Buttons,
  Icon,
  Table,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const T = Tour as any;
const Tb = Table as any;
const ROWS = [
  ['INV-1042', 'Harbor Books', '$120.00'],
  ['INV-1041', 'Lumen Studio', '$863.00'],
  ['INV-1040', 'Pine and Oak', '$1,606.00'],
  ['INV-1039', 'Blue Kettle Cafe', '$449.00'],
];
const STEPS = [
  [
    'filters',
    'Find an invoice',
    'Filter by customer, status or date. Your last filter is kept for next time.',
  ],
  [
    'export',
    'Take it with you',
    'Download what you see as a spreadsheet, filters included.',
  ],
  [
    'new',
    'Send your first invoice',
    'That is all. Start with a customer, and we fill in the rest.',
  ],
];
// a screen with a tour on it; `small` fits half the page
const Screen = ({
  height,
  at,
  overlay = true,
  mode,
  small,
}: {
  height: number;
  at?: number;
  overlay?: boolean;
  mode?: string;
  small?: boolean;
}) => {
  const id = useId();
  const steps = STEPS.filter(x => !small || x[0] !== 'export');
  return (
    <div
      className="tour-stage"
      style={{
        position: 'relative',
        height,
        overflow: 'hidden',
        transform: 'translate(0,0)',
        background: 'var(--bulma-scheme-main)',
      }}
    >
      <div
        style={{
          padding: small ? 20 : 32,
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Title size="4" mb="0">
            Invoices
          </Title>
          <Buttons mb="0">
            <Button data-t={id + 'filters'}>
              <Icon name="filter" />
              <span>Filters</span>
            </Button>
            {!small && (
              <Button data-t={id + 'export'}>
                <Icon name="download" />
                <span>Export</span>
              </Button>
            )}
            <Button data-t={id + 'new'} color="primary">
              New invoice
            </Button>
          </Buttons>
        </div>
        <Table isFullwidth data-kit-raw style={{ tableLayout: 'fixed' }}>
          <Tb.Thead>
            <Tb.Tr>
              {!small && <Tb.Th>Invoice</Tb.Th>}
              <Tb.Th>Customer</Tb.Th>
              <Tb.Th isAligned="right">Amount</Tb.Th>
            </Tb.Tr>
          </Tb.Thead>
          <Tb.Tbody>
            {ROWS.map(r => (
              <Tb.Tr key={r[0]}>
                {!small && <Tb.Td>{r[0]}</Tb.Td>}
                <Tb.Td>{r[1]}</Tb.Td>
                <Tb.Td isAligned="right">{r[2]}</Tb.Td>
              </Tb.Tr>
            ))}
          </Tb.Tbody>
        </Table>
      </div>
      <T
        open
        portal={false}
        overlay={overlay}
        mode={mode}
        value={at}
        onValueChange={() => {}}
        onOpenChange={() => {}}
      >
        {steps.map(([t, title, body]) => (
          <T.Step key={t} target={`[data-t="${id}${t}"]`} title={title}>
            {body}
          </T.Step>
        ))}
      </T>
    </div>
  );
};
// Tour measures from the top left of the window. Here everything moves to the corner of the page it is drawn in, and the overlay's mask becomes one shape with a hole.
let fixes = 0;
// A beacon goes away once its target scrolls out of view, and the docs page is taller than the window.
if (typeof window !== 'undefined')
  (window as any).IntersectionObserver = undefined;
const act = (h: HTMLElement) => {
  const st = h.querySelector<HTMLElement>('.tour-stage');
  if (!st) return;
  const o = st.getBoundingClientRect();
  if (st.querySelector('.tour-beacon'))
    Object.defineProperty(document.documentElement, 'clientHeight', {
      configurable: true,
      get: () => 1e5,
    });
  // in a style sheet, so a later measurement by Tour can't move them again
  // the targets keep to the right end of the page, and so does all that points at them
  const layer = st.querySelector<HTMLElement>('.tour');
  if (layer) layer.style.cssText += ';position:absolute;inset:0';
  const css: string[] = [];
  for (const e of st.querySelectorAll<HTMLElement>(
    '.tour-step, .tour-beacon'
  )) {
    e.dataset.kitPin = 'MAX MIN';
    const r = e.getBoundingClientRect(),
      p = getComputedStyle(e),
      x = parseFloat(p.left) - o.left,
      y = parseFloat(p.top) - o.top,
      id = 'fix' + ++fixes;
    e.setAttribute('data-fix', id);
    css.push(
      `[data-fix="${id}"]{left:${e.matches('.tour-step') ? Math.min(x, o.width - r.width - 8) : x}px!important;top:${y}px!important}`
    );
  }
  const tag = document.createElement('style');
  tag.textContent = css.join('');
  document.head.append(tag);
  const svg = st.querySelector('.tour-overlay');
  if (!svg) return;
  const b = svg.querySelector('.tour-spotlight');
  const shade = document.createElement('div'),
    [cr, cg, cb, ca = 1] = getComputedStyle(svg)
      .fill.match(/[\d.]+/g)!
      .map(Number),
    ink = `rgb(${cr},${cg},${cb})`;
  shade.className = 'tour-shade';
  shade.style.cssText = `position:fixed;inset:0;opacity:${ca}`;
  // three parts: the page before the hole, the corner with the hole, and the page under it. Only the corner keeps its size
  const part = (name: string, css: string, pin: string) => {
    const d = document.createElement('div');
    d.dataset.kitName = name;
    d.dataset.kitPin = pin;
    d.style.cssText = `position:absolute;${css}`;
    shade.append(d);
    return d;
  };
  if (b) {
    const c = getComputedStyle(b);
    const [x, y, w, k, r] = [c.x, c.y, c.width, c.height, c.rx].map(parseFloat);
    const from = Math.floor(x - o.left - 8),
      W = o.width - from,
      H = Math.ceil(y - o.top + k + 8),
      X = x - o.left - from,
      Y = y - o.top;
    part(
      'before',
      `left:0;top:0;bottom:0;right:${W}px;background:${ink}`,
      'STRETCH STRETCH'
    );
    part(
      'under',
      `right:0;top:${H}px;bottom:0;width:${W}px;background:${ink}`,
      'MAX STRETCH'
    );
    const hole = part(
      'spotlight',
      `right:0;top:0;width:${W}px;height:${H}px`,
      'MAX MIN'
    );
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    hole.append(svg);
    (svg as SVGElement).style.cssText =
      `position:absolute;inset:0;width:${W}px;height:${H}px`;
    svg.innerHTML = `<path fill-rule="evenodd" d="M0 0H${W}V${H}H0ZM${X + r} ${Y}H${X + w - r}A${r} ${r} 0 0 1 ${X + w} ${Y + r}V${Y + k - r}A${r} ${r} 0 0 1 ${X + w - r} ${Y + k}H${X + r}A${r} ${r} 0 0 1 ${X} ${Y + k - r}V${Y + r}A${r} ${r} 0 0 1 ${X + r} ${Y}Z" fill="${ink}"/>`;
    layer?.prepend(shade);
  } else {
    shade.style.background = ink;
    svg.replaceWith(shade);
  }
};
// The step or the beacon on its own, off the edge of its picture.
const place = (h: HTMLElement) => {
  for (const e of h.querySelectorAll<HTMLElement>('.tour-step, .tour-beacon')) {
    const id = 'fix' + ++fixes;
    e.setAttribute('data-fix', id);
    const tag = document.createElement('style');
    tag.textContent = `[data-fix="${id}"]{left:24px!important;top:24px!important}`;
    document.head.append(tag);
  }
  for (const b of h.querySelectorAll<HTMLElement>('[data-t="b"]'))
    b.style.visibility = 'hidden';
};
const LOOKS = {
  overlay: { at: 0 },
  last: { at: 2 },
  noOverlay: { at: 1, overlay: false },
  beacon: { mode: 'beacon' },
} as const;
const AT: Record<string, number> = { first: 0, middle: 1, last: 2 };
export default kit({
  name: 'Tour',
  group: 'Components',
  sets: [
    {
      name: 'Components/Tour/Step',
      code: (_v, p) => (
        <T.Step
          target={() => {}}
          title={p.text('title')}
          cover={p.on('hasCover') ? p.slot('cover') : undefined}
          {...p.none('footer')}
        >
          {p.text('children')}
        </T.Step>
      ),
      of: T.Step,
      at: '.tour-step',
      solo: true,
      width: 480,
      description: 'The box that explains one part of the page, Tour.Step.',
      axes: { step: ['first', 'middle', 'last'] },
      render: (v: V) => (
        <div
          style={{
            position: 'relative',
            height: 480,
            transform: 'translate(0,0)',
          }}
        >
          <T
            open
            portal={false}
            overlay={false}
            value={AT[v.step]}
            onValueChange={() => {}}
            onOpenChange={() => {}}
          >
            {['a', 'b', 'c'].map(k => (
              <T.Step
                key={k}
                title="Filter the list"
                cover={
                  <div
                    style={{
                      height: 180,
                      background: 'var(--bulma-background)',
                    }}
                  />
                }
              >
                Show only the orders that still need packing.
              </T.Step>
            ))}
          </T>
        </div>
      ),
      root: h => h.querySelector('.tour-step'),
      act: h => {
        place(h);
        h.querySelector<HTMLElement>('.tour-step-title')!.style.cssText =
          'flex:1 1 0;min-width:0';
        h.querySelector<HTMLElement>(
          '.tour-step-header > .delete'
        )!.style.marginInlineStart =
          '0'; /* a long title wraps before the close button */
      },
      text: { title: '.tour-step-title', children: '.tour-step-body' },
      show: { hasCover: { sel: '.tour-step-cover', def: false } },
      slots: { cover: '.tour-step-cover', footer: '.tour-step-footer' },
      toVariant: (_, el) => ({
        step: !el.querySelector('[data-tour-part="back"]')
          ? 'first'
          : /Done/.test(
                el.querySelector('[data-tour-part="next"]')?.textContent ?? ''
              )
            ? 'last'
            : 'middle',
      }),
    },
    {
      name: 'Components/Tour/Beacon',
      code: () => (
        <T open={() => {}} onOpenChange={() => {}} mode="beacon">
          {function steps() {}}
        </T>
      ),
      of: Tour,
      at: '.tour-beacon',
      solo: true,
      width: 480,
      description:
        'A dot that waits on the page until someone presses it, mode="beacon".',
      axes: { state: ['default', 'focused'] },
      render: () => (
        <div
          style={{
            position: 'relative',
            height: 120,
            transform: 'translate(0,0)',
          }}
        >
          <Button data-t="b">Filters</Button>
          <T open portal={false} mode="beacon" onOpenChange={() => {}}>
            <T.Step target='[data-t="b"]' title="Title">
              Body
            </T.Step>
          </T>
        </div>
      ),
      root: h => h.querySelector('.tour-beacon'),
      act: place,
      force: v =>
        v.state === 'focused'
          ? { '.tour-beacon': ['focus-visible'] }
          : undefined,
    },
    {
      name: 'Components/Tour',
      code: v => (
        <T
          open={() => {}}
          onOpenChange={() => {}}
          overlay={v.look !== 'noOverlay'}
          mode={v.look === 'beacon' ? 'beacon' : undefined}
        >
          {function steps() {}}
        </T>
      ),
      of: Tour,
      at: '.tour-stage',
      solo: true,
      width: 1000,
      expose: false,
      description: 'A walk through a page, one step at a time.',
      axes: { look: ['overlay', 'last', 'noOverlay', 'beacon'] },
      root: h => h.querySelector('.tour-stage'),
      render: (v: V) => <Screen height={480} {...LOOKS[v.look as 'last']} />,
      act,
    },
  ],
  examples: [
    {
      title: 'The first step of a welcome',
      place: 'fill',
      note: 'The page is dimmed, and the part the step talks about stays clear.',
      width: 480,
      act,
      render: () => <Screen height={290} small at={0} />,
    },
    {
      title: 'Beacons on a page people know',
      place: 'fill',
      width: 480,
      act,
      render: () => <Screen height={320} small mode="beacon" />,
    },
  ],
  docs: {
    props: [
      'overlay',
      'mode',
      'value',
      'titleAs',
      'labels',
      'footer',
      'Tour.Step.target',
      'Tour.Step.title',
      'Tour.Step.children',
      'Tour.Step.position',
      'Tour.Step.overlay',
      'Tour.Step.cover',
      'Tour.Step.footer',
    ],
    summary:
      'Walks people through a page, one step at a time, or leaves dots for them to press.',
    anatomy: [
      [
        'overlay',
        'Dims the page. Turn it off with `overlay={false}` and the page stays usable.',
      ],
      [
        'spotlight',
        'The clear hole around the target, 8px larger on every side.',
      ],
      ['step', 'Tour/Step, next to its target.'],
      ['cover', 'A picture above the title. Off by default, `hasCover`.'],
      [
        'progress',
        'Which step this is, out of how many. It sits in the `footer` slot with the buttons, so select the text there to change or hide it.',
      ],
      ['beacon', 'Tour/Beacon, a dot on the corner of a target.'],
    ],
    usage: [
      'Start from the `look` closest to yours, and draw your own screen under it.',
      'Place a step 16px from its target, on the side with the most room.',
      'The first step has no Back. The last one says Done in place of Next.',
      'Use beacons for small news on a page people know. Use the guided tour for a first visit.',
    ],
    dos: [
      'Keep a tour to three to five steps.',
      'Say what the part is for, not what it is called.',
      'Let people leave at any time. Keep Skip and the close button.',
    ],
    donts: [
      "Don't start a tour on every visit.",
      "Don't explain buttons whose label already says it.",
      "Don't put more than two sentences in a step.",
    ],
    states: [
      'overlay: a guided step over a dimmed page.',
      'noOverlay: the same step on a page people can still use.',
      'last: the final step, with Done.',
      'beacon: closed dots, one on each target.',
    ],
    a11y: [
      'Each step is a dialog named by its title.',
      'With the overlay, the page under it is out of reach, so the step has to say in words what it points at.',
      'Without the overlay, Tab moves from the step to its target.',
      'Focus starts on Next, and goes back to where it was when the tour ends.',
      'Each new step is announced with its number and title. Escape ends the tour.',
      'The beacon stands still for people who ask for less motion.',
    ],
  },
});
