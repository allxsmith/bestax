import {
  Timeline,
  Box,
  Title,
  Paragraph,
  Card,
  Columns,
  Column,
} from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type KitSet, type V } from 'kit';
const Item = Timeline.Item as any;
const STATUS = [
  'record',
  'completed',
  'active',
  'upcoming',
  'pending',
] as const;
const colors = ['default', ...COLORS] as const;
const markers = ['dot', 'icon', 'dot beside icons'] as const;
const gone = { visibility: 'hidden' } as const;
const list = (el: Element) => el.closest('.timeline')!;
const wide = (el: Element) => !!el.closest('.timeline.is-alternate');
/** The item that is drawn, in a real Timeline. What comes before it only sets its place, its state or the width of the rail. */
const one = (align: 'start' | 'end' | 'alternate') => (v: V) => {
  const body = {
    title: 'Order shipped',
    time: '14 October, 08:12',
    dateTime: '2026-10-14T08:12',
  };
  const s = v.status;
  const icon = v.marker === 'icon' && s !== 'pending' ? 'truck' : undefined; // what is pending never has an icon
  const even = v.side === 'start';
  const before =
    s === 'upcoming' ||
    even ||
    v.marker === 'dot beside icons' ||
    (s === 'pending' && v.marker === 'icon');
  const n = !before ? 0 : even || align !== 'alternate' ? 1 : 2;
  const last = (
    <Item key="it" {...body} icon={icon} data-it="">
      <Paragraph data-kit-raw="">Left the warehouse in Denver.</Paragraph>
    </Item>
  );
  return (
    <Timeline
      titleAs="h3"
      align={align}
      color={val(v.color)}
      active={
        s === 'completed' || s === 'pending'
          ? n + 1
          : s === 'active'
            ? n
            : s === 'upcoming'
              ? n - 1
              : undefined
      }
    >
      {[...Array(n)].map((_, i) => (
        <Item
          key={i}
          title="A"
          style={gone}
          icon={v.marker === 'dot' ? undefined : 'box'}
        />
      ))}
      {last}
    </Timeline>
  );
};
/** The line to the next item is a pseudo element in the browser. Here it is a layer, so it can be dashed or turned off. */
const act = (h: HTMLElement, v: V) => {
  const it = h.querySelector<HTMLElement>('[data-it]')!;
  if (v.status === 'pending') {
    it.classList.remove('is-completed');
    it.classList.add('is-pending');
  }
  const c =
    v.status === 'completed'
      ? 'var(--bulma-timeline-active-color)'
      : 'var(--bulma-timeline-line-color)';
  for (const k of ['dashed', 'solid']) {
    const d = document.createElement('div');
    d.setAttribute('data-line', k);
    d.setAttribute('data-kit-name', k === 'solid' ? 'line' : 'dashed line');
    d.style.cssText =
      `position:absolute;top:12px;bottom:-36px;width:${k === 'solid' ? 2 : 0}px;inset-inline-start:calc(var(--bulma-timeline-rail-center) - 1px);` +
      (k === 'solid'
        ? `background:${c}`
        : `border-inline-start:2px dashed ${c}`);
    it.prepend(d);
  }
  // the two sides of a middle rail are halves that stretch, where the browser has padding of 50%
  if (wide(it)) {
    const rail = 'calc(var(--bulma-timeline-rail-size) / 2)',
      end = v.side === 'end',
      body = it.querySelector<HTMLElement>('.timeline-content')!,
      time = it.querySelector<HTMLElement>('.timeline-time')!,
      half = document.createElement('div');
    half.setAttribute('data-kit-name', 'across');
    it.style.cssText += ';display:flex;padding-inline:0';
    half.append(time);
    if (end) body.before(half);
    else body.after(half);
    body.style.cssText = `flex:1 1 0;min-width:0;padding-inline-${end ? 'start' : 'end'}:${rail}`;
    half.style.cssText = `flex:1 1 0;min-width:0;text-align:${end ? 'end' : 'start'};padding-inline-${end ? 'end' : 'start'}:${rail}`;
    time.style.lineHeight = 'calc(1.5em / 0.875)';
  }
};
const next = (el: Element) => el.nextElementSibling;
const own = (el: Element, k: string) =>
  el.querySelector(`:scope > [data-line=${k}]`);
const set = (
  name: string,
  align: 'start' | 'alternate',
  extra: KitSet
): KitSet =>
  ({
    of: Item,
    width: align === 'alternate' ? 640 : 360,
    root: h => h.querySelector('[data-it]'),
    act,
    toVariant: (_p, el) =>
      ({
        status: STATUS.find(s => el.classList.contains('is-' + s)) ?? 'record',
        color:
          COLORS.find(c => el.classList.contains('is-' + c)) ??
          COLORS.find(c => list(el).classList.contains('is-' + c)) ??
          'default',
        marker: el.querySelector(':scope > .timeline-marker.is-icon')
          ? 'icon'
          : list(el).querySelector('.timeline-marker.is-icon')
            ? 'dot beside icons'
            : 'dot',
        ...(align === 'alternate'
          ? {
              side:
                [...el.parentElement!.children].indexOf(el) % 2
                  ? 'start'
                  : 'end',
            }
          : { align: list(el).classList.contains('is-end') ? 'end' : 'start' }),
      }) as V,
    inset: el => [0, 0, parseFloat(getComputedStyle(el).paddingBottom) || 0, 0],
    text: {
      title: '.timeline-title',
      time: '.timeline-time',
      children: '.timeline-content > p:not(.timeline-title)',
    },
    show: {
      hasTime: { sel: '.timeline-time', def: true },
      hasChildren: {
        sel: '.timeline-content > p:not(.timeline-title)',
        def: false,
      },
      hasLine: el =>
        own(el, 'solid') ??
        (next(el) && !next(el)!.matches('.is-pending') ? el : null),
      hasDashedLine: {
        sel: el =>
          own(el, 'dashed') ?? (next(el)?.matches('.is-pending') ? el : null),
        def: false,
      },
    },
    // `status` comes from the `active` and `pending` of Timeline, and so does the line to the next item
    code: (v, p) => (
      <Item
        title={p.text('title')}
        time={p.on('hasTime') ? p.text('time') : undefined}
        icon={
          v.marker === 'icon' && v.status !== 'pending'
            ? p.icon('icon')
            : undefined
        }
        color={val(v.color)}
        {...p.none('hasLine', 'hasDashedLine')}
      >
        {p.on('hasChildren') && <Paragraph>{p.text('children')}</Paragraph>}
      </Item>
    ),
    swap: { icon: '.timeline-marker .icon' },
    names: {
      '[data-it]': 'Item',
      '.timeline-marker': 'marker',
      '.timeline-content': 'content',
    },
    ...extra,
    name,
  }) as KitSet;
const root = (el: Element) =>
  el.matches('.timeline') ? el : el.querySelector('.timeline');
const order = [
  {
    title: 'Order placed',
    time: '12 October, 09:30',
    dateTime: '2026-10-12T09:30',
  },
  { title: 'Packed', time: '13 October, 14:05', dateTime: '2026-10-13T14:05' },
  { title: 'Shipped', time: '14 October, 08:12', dateTime: '2026-10-14T08:12' },
];
export default kit({
  name: 'Timeline',
  group: 'Components',
  sets: [
    set('Components/Timeline/Item', 'start', {
      description:
        'One event on the rail. `status` is record in a plain history, and the other four show progress.',
      when: (_p: any, el: Element) => !wide(el),
      axes: {
        color: colors,
        align: ['start', 'end'],
        marker: markers,
        status: STATUS,
      },
      render: v => one(v.align as 'start')(v),
    } as any),
    set('Components/Timeline/Item/Alternate', 'alternate', {
      description:
        'One event on a rail down the middle, with the time across from the title. `side` is where the title goes: end for the first item, start for the second, and so on.',
      when: (_p: any, el: Element) => wide(el),
      axes: {
        color: colors,
        side: ['end', 'start'],
        marker: markers,
        status: STATUS,
      },
      render: one('alternate'),
    } as any),
    {
      name: 'Components/Timeline',
      code: (_v, p) => ({
        titleAs: undefined,
        active: () => {},
        pending: undefined,
        children: p.parts('children'),
      }),
      of: Timeline,
      description:
        'Events in the order they happened. Add, remove or edit the items in the slot.',
      axes: { align: ['start', 'end', 'alternate'], color: colors },
      width: v => (v.align === 'alternate' ? 640 : 360),
      render: v => (
        <div data-kit-name="Timeline">
          <Timeline
            titleAs="h3"
            align={v.align as 'start'}
            color={val(v.color)}
            active={2}
            pending="Out for delivery"
          >
            {order.map(o => (
              <Item key={o.title} {...o} />
            ))}
          </Timeline>
        </div>
      ),
      slots: { children: root },
      names: { '.timeline': 'items' },
    },
  ],
  examples: [
    {
      title: 'Order history',
      note: 'A record, newest first. Nothing is marked as current.',
      render: () => (
        <Box>
          <Title size="5">Order 2048</Title>
          <Timeline titleAs="h3">
            <Item
              title="Delivered"
              time="16 October 2026, 11:40"
              dateTime="2026-10-16T11:40"
              color="success"
            >
              <Paragraph>Signed for at the front desk.</Paragraph>
            </Item>
            <Item
              title="Shipped"
              time="14 October 2026, 08:12"
              dateTime="2026-10-14T08:12"
            >
              <Paragraph data-kit-raw="">
                Left the warehouse in Denver.
              </Paragraph>
            </Item>
            <Item
              title="Order placed"
              time="12 October 2026, 09:30"
              dateTime="2026-10-12T09:30"
            />
          </Timeline>
        </Box>
      ),
    },
    {
      title: 'On its way',
      note: 'Progress, oldest first. The last item is what is under way, and the line to it is dashed.',
      render: () => (
        <Timeline titleAs="h3" active={2} pending="Out for delivery">
          {order.map(o => (
            <Item key={o.title} {...o} />
          ))}
        </Timeline>
      ),
    },
    {
      title: 'Release',
      note: 'Icons in the markers, in one color.',
      width: 900,
      render: () => (
        <Columns>
          <Column>
            <Card header="Deployment">
              <Timeline titleAs="h3" color="success" active={1}>
                <Item title="Build" time="10:02" icon="hammer">
                  <Paragraph>All 312 tests passed.</Paragraph>
                </Item>
                <Item title="Deploy to staging" time="10:15" icon="server">
                  <Paragraph>Two of four servers are done.</Paragraph>
                </Item>
                <Item title="Deploy to production" icon="globe" />
              </Timeline>
            </Card>
          </Column>
          <Column>
            <Card header="Activity">
              <Timeline titleAs="h3" color="primary">
                <Item title="Rolled back" time="10:15" color="danger">
                  <Paragraph>The health check failed.</Paragraph>
                </Item>
                <Item title="Deployed" time="10:12" />
                <Item title="Started" time="10:02" />
              </Timeline>
            </Card>
          </Column>
        </Columns>
      ),
    },
    {
      title: 'Company milestones',
      note: 'With `align` alternate the items take turns on either side.',
      width: 900,
      render: () => (
        <Timeline titleAs="h3" align="alternate" color="link">
          <Item
            title="Founded"
            time="March 2019"
            dateTime="2019-03"
            icon="flag"
          >
            <Paragraph>Two people and a spare room.</Paragraph>
          </Item>
          <Item
            title="First office"
            time="June 2021"
            dateTime="2021-06"
            icon="building"
          >
            <Paragraph>Twelve of us, in Leeds.</Paragraph>
          </Item>
          <Item
            title="The mobile app"
            time="October 2026"
            dateTime="2026-10"
            icon="mobile"
          />
        </Timeline>
      ),
    },
  ],
  docs: {
    summary:
      'A list of events in the order they happened, each with a marker on a line down the side.',
    anatomy: [
      [
        'rail',
        'The line that joins the markers. The part below a completed item takes the color.',
      ],
      [
        'marker',
        'A dot, or an icon in a circle. Each status has its own shape as well as its color.',
      ],
      ['title', 'What happened, in one line.'],
      ['time', 'When it happened. Turn it off with `hasTime`.'],
      [
        'children',
        'Optional text about the event. Turn it on with `hasChildren`.',
      ],
    ],
    usage: [
      'Start from Timeline and edit its slot. Items sit 24 px apart, and each one draws the line to the next.',
      'On the last item turn `hasLine` off. Before a pending item turn `hasLine` off and `hasDashedLine` on.',
      'For a record use status record everywhere. For progress use completed, one active, upcoming, and pending at the end.',
      'A timeline with icons has a wider rail. For an item without an icon in it, use marker dot beside icons.',
      'Below the tablet width, alternate items look like start items with the time under the title.',
      'For smaller or larger type, scale the whole instance. In code that is the `textSize` helper.',
      'Use Steps for a journey people move through themselves.',
    ],
    dos: [
      'Write titles as things that happened: Shipped, not Shipping status.',
      'Pick one order, newest first or oldest first, and keep it.',
    ],
    donts: [
      "Don't make it clickable. It is a record, not a control.",
      "Don't rely on the color of a marker alone. Say it in the title.",
    ],
    states: [
      'record is a plain event. The marker is grey unless it has a color.',
      'completed, active and upcoming come from `active`, the number of the current item.',
      'pending is the `pending` prop: what is under way now, as the last item. Its ring turns in the browser.',
    ],
    a11y: [
      'It is an ordered list, so a screen reader says how many events there are.',
      'Each title is a heading. Set its level with `titleAs`, under the heading above the timeline.',
      'The states are read as words: completed, upcoming and in progress, and the active item is marked as the current step.',
      'Grey markers and some colors fall short of 3:1 on a light page, so the title has to say what happened.',
      'A timeline that changes on screen needs a status message beside it.',
    ],
    props: [
      'active',
      'pending',
      'align',
      'titleAs',
      'color',
      'Timeline.Item.title',
      'Timeline.Item.time',
      'Timeline.Item.icon',
      'Timeline.Item.color',
      'Timeline.Item.children',
    ],
  },
});
