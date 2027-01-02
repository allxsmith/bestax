import { EventCalendar } from '@allxsmith/bestax-bulma';
import { kit, COLORS, val } from 'kit';
const at = (d: number, h = 0, m = 0) => new Date(2026, 11, d, h, m);
const ev = (
  id: string,
  title: string,
  start: Date,
  end: Date,
  color?: string,
  allDay?: boolean
) => ({ id, title, start, end, color, allDay }) as any;
const events = [
  ev('plan', 'Plan the month', at(1, 9), at(1, 10)),
  ev('launch', 'Winter launch', at(2), at(4), 'success', true),
  ev('photos', 'Photo shoot', at(4, 13), at(4, 16), 'info'),
  ev('budget', 'Budget review', at(8, 14), at(8, 15, 30), 'danger'),
  ev('fair', 'Book fair', at(9), at(12), 'warning', true),
  ev('demo1', 'Demo', at(10, 11), at(10, 12), 'link'),
  ev('stand14', 'Standup', at(14, 9, 30), at(14, 10), 'success'),
  ev('train', 'Training week', at(14), at(16), 'warning', true),
  ev('interview', 'Interview', at(14, 13), at(14, 14, 30), 'info'),
  ev('stand15', 'Standup', at(15, 9, 30), at(15, 10), 'success'),
  ev('review', 'Design review', at(15, 11), at(15, 12, 30)),
  ev('call', 'Supplier call', at(15, 11, 30), at(15, 12, 30), 'danger'),
  ev('lunch', 'Team lunch', at(15, 13), at(15, 14), 'link'),
  ev('copy', 'Write the newsletter', at(15, 15), at(15, 17), 'info'),
  ev('stand16', 'Standup', at(16, 9, 30), at(16, 10), 'success'),
  ev('stock', 'Stock count', at(16, 14), at(16, 17), 'danger'),
  ev('demo2', 'Demo', at(17, 10), at(17, 11), 'link'),
  ev('retro', 'Retro', at(18, 15), at(18, 16)),
  ev('party', 'Year end party', at(18, 17), at(18, 18), 'warning'),
  ev('closed', 'Office closed', at(24), at(26), 'danger', true),
  ev('inventory', 'Inventory', at(29, 10), at(29, 12), 'info'),
  ev('goals', 'Goals for 2027', at(30, 13), at(30, 15)),
];
const day = { minTime: '08:00', maxTime: '18:00', defaultDate: at(15) } as any;
// one event in a calendar of its own, with everything around it hidden
const one = (v: Record<string, string>) => (
  <EventCalendar
    aria-label="Calendar"
    {...day}
    defaultView={/lock/.test(v.layout) ? 'week' : 'month'}
    onEventClick={() => {}}
    events={[
      v.layout === 'bar'
        ? ev('e', 'Team lunch', at(15, 9), at(16, 21), val(v.color))
        : ev('e', 'Team lunch', at(15, 9), at(15, 10, 30), val(v.color)),
    ]}
  />
);
// a fixed height for each week and for the all day row, so they stay as tall in Figma as in the browser
const rows = (h: HTMLElement) => {
  for (const w of h.querySelectorAll<HTMLElement>(
    '.event-calendar-week, .event-calendar-all-day'
  ))
    w.style.height = `${w.offsetHeight}px`;
  // a block leaves out the time when there is no whole line for it
  for (const e of h.querySelectorAll('.is-event-block')) {
    const t = e.querySelector('.event-calendar-event-time'),
      c = e.querySelector('.event-calendar-event-content')!;
    if (
      t &&
      t.getBoundingClientRect().top > c.getBoundingClientRect().bottom - 3
    )
      t.remove();
  }
  // the days of the time grid share its width, with the same lines and gaps, and events side by side keep their part of a day
  for (const c of h.querySelectorAll<HTMLElement>('.event-calendar-columns')) {
    c.style.cssText += ';display:flex;column-gap:9px;padding-inline:1px 8px';
    for (const k of c.children)
      (k as HTMLElement).style.cssText += ';flex:1 1 0;min-width:0;margin:0';
  }
  for (const e of h.querySelectorAll<HTMLElement>('.is-event-block'))
    if (parseFloat(e.style.width) < 99) e.dataset.kitPin = 'SCALE MIN';
};
// does the text of a block take more than one line?
const narrow = (e: Element) => {
  const t = e.querySelector('.event-calendar-event-title')?.getClientRects(),
    m = e.querySelector('.event-calendar-event-time')?.getClientRects();
  return (
    !!t?.length && (t.length > 1 || (!!m?.length && m[0].top > t[0].top + 3))
  );
};
// one event without its calendar, with a fixed height: its see-through edge is not drawn in Figma, and the box would be smaller
const alone = (h: HTMLElement, v: Record<string, string>) => {
  h.querySelector<HTMLElement>('.event-calendar')!.style.visibility = 'hidden';
  const e = h.querySelector<HTMLElement>('.event-calendar-event')!;
  e.style.visibility = 'visible';
  e.style.height = `${e.offsetHeight}px`;
  // the title takes the room that is left, so a long one ends in dots
  if (v.layout === 'narrowBlock') {
    const t = e.querySelector<HTMLElement>('.event-calendar-event-time')!;
    t.style.cssText = 'overflow:hidden;text-overflow:ellipsis';
    t.parentElement!.style.cssText += ';display:flex;flex-direction:column';
  } else if (v.layout !== 'block') {
    const t = e.querySelector<HTMLElement>('.event-calendar-event-title')!;
    t.style.cssText =
      'flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    t.parentElement!.style.cssText += ';display:flex;column-gap:3.37px';
  }
  // the focus ring lies over the stripe, and in Figma an edge is always on top, so here the stripe is part of the background
  if (v.state === 'focused' && v.layout !== 'chip') {
    const c = getComputedStyle(e),
      x = (3 / e.offsetWidth) * 100;
    e.style.background = `linear-gradient(90deg, ${c.borderInlineStartColor} ${x}%, ${c.backgroundColor} ${x}%) border-box`;
    e.style.borderInlineStartColor = 'transparent';
  }
};
export default kit({
  name: 'EventCalendar',
  group: 'Components',
  sets: [
    {
      name: 'Components/EventCalendar/Event',
      code: 'EventCalendar draws one for each item of `events`.',
      of: EventCalendar,
      at: '.event-calendar-event',
      gap: 24,
      width: 1120,
      expose: false,
      description:
        'One event: a bar across days, a chip with a dot in the month, or a block in the week and the day. In a narrow block the time is below the title.',
      axes: {
        layout: ['bar', 'chip', 'block', 'narrowBlock'],
        color: ['default', ...COLORS],
        state: ['default', 'hovered', 'focused'],
      },
      cols: 'state',
      render: one,
      root: h => h.querySelector('.event-calendar-event'),
      act: alone,
      force: v =>
        v.state === 'hovered'
          ? { '.event-calendar-event': ['hover'] }
          : v.state === 'focused'
            ? { '.event-calendar-event': ['focus-visible'] }
            : undefined,
      text: {
        title: '.event-calendar-event-title',
        time: '.event-calendar-event-time',
      },
      show: { hasTime: '.event-calendar-event-time' },
      toVariant: (_, el) => ({
        layout: el.classList.contains('is-event-block')
          ? narrow(el)
            ? 'narrowBlock'
            : 'block'
          : el.classList.contains('is-event-chip')
            ? 'chip'
            : 'bar',
        color: COLORS.find(c => el.classList.contains('is-' + c)) ?? 'default',
        state: 'default',
      }),
    },
    {
      name: 'Components/EventCalendar',
      code: (_v, p) => ({
        defaultDate: undefined,
        onEventClick: undefined,
        ...p.none('header'),
      }),
      of: EventCalendar,
      width: 1000,
      gap: 64,
      expose: false,
      description:
        'Events on a month, a week or a day, with a header that moves between them.',
      axes: { view: ['month', 'week', 'day'], loading: ['false', 'true'] },
      cols: 'loading',
      render: v => (
        <EventCalendar
          aria-label="Team schedule"
          {...day}
          defaultView={v.view as any}
          events={events}
          loading={v.loading === 'true'}
          onEventClick={() => {}}
        />
      ),
      act: rows,
      slots: { header: '.event-calendar-header' },
      toVariant: p => ({
        view: p.view ?? p.defaultView ?? 'month',
        loading: String(!!p.loading),
      }),
    },
  ],
  examples: [
    {
      title: "A team's month",
      note: 'Bars run across the days an event lasts. Events with a time show as a dot and a title.',
      width: 1000,
      act: rows,
      render: () => (
        <EventCalendar aria-label="Team schedule" {...day} events={events} />
      ),
    },
    {
      title: 'One day, in a side panel',
      note: 'Events that overlap stand side by side.',
      width: 440,
      act: rows,
      render: () => (
        <EventCalendar
          aria-label="Today"
          data-kit-raw=""
          {...day}
          defaultView="day"
          minTime="09:00"
          maxTime="16:00"
          events={events}
          headerTemplate={(p: any) => (
            <>
              {p.title}
              {p.today}
            </>
          )}
        />
      ),
    },
  ],
  docs: {
    summary: 'Shows events on a month, a week or a day.',
    anatomy: [
      [
        'header',
        'Previous and next, Today, the title and the view switch. It is a slot, `headerTemplate` in code.',
      ],
      [
        'day',
        'One square of the month, with its number. Today has a filled circle.',
      ],
      ['bar', 'An event that lasts all day or for several days.'],
      [
        'chip',
        'An event with a time, in the month view: a dot, the time and the title.',
      ],
      ['block', 'An event in the week or day view, as tall as it is long.'],
      ['more', 'A button for what did not fit in a day. It opens that day.'],
      ['current time', 'A line across today in the week and day views.'],
    ],
    usage: [
      'Pick the `view` first, then change the events inside. Each is an EventCalendar/Event.',
      "Use the `narrowBlock` layout when a title and its time don't fit on one line, and turn the time off when there is no room for it.",
      'For a list of what comes next, use Timeline or a Table. EventCalendar has no list view.',
      'To pick a date, use Calendar or DateInput.',
      '`color` sets the color of today and of events with none of their own.',
      'Without `onEventClick` an event is plain text, and has no hovered or focused look.',
    ],
    dos: [
      'Give each kind of event one color, and keep it everywhere.',
      'Keep titles to two or three words.',
      'Show only the hours people work, with `minTime` and `maxTime`.',
    ],
    donts: [
      "Don't rely on color alone. The title has to say what it is.",
      "Don't use the month view on a phone when days hold many events. Start with the day.",
    ],
    states: [
      'hovered and focused: an event that can be pressed gets an outline.',
      '`loading`: the events fade while new ones come in.',
      'today: the number has a filled circle, and a line marks the time.',
    ],
    a11y: [
      'Each day is read with its date, how many events it has and their names.',
      'One day is in the tab order, and the arrow keys move by a day or a week.',
      'Each event is a button named by its title, day and times.',
      'Moving to another month, week or day is announced.',
      'The view switch works like a group of radio buttons.',
    ],
    props: [
      'events',
      'view',
      'date',
      'firstDayOfWeek',
      'maxEventsPerDay',
      'minTime',
      'maxTime',
      'slotMinutes',
      'maxHeight',
      'hourFormat',
      'loading',
      'color',
      'onEventClick',
      'onSlotClick',
      'eventTemplate',
      'headerTemplate',
    ],
  },
});
