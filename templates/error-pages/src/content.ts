// Everything Driftwire's pages say. Driftwire is an invented event and
// webhook delivery service, and every system, incident, person and address
// here is made up. A real status page would read all of this from its API.

export const SITE = {
  name: 'Driftwire',
  home: 'driftwire.example',
  status: 'https://status.driftwire.example',
  support: 'support@driftwire.example',
};

/** How a system is doing, or how a day went. */
export type Level = 'ok' | 'warn' | 'bad' | 'maint';

export const LEVELS: Record<
  Level,
  {
    label: string;
    icon: string;
    color: 'success' | 'warning' | 'danger' | 'link';
  }
> = {
  ok: { label: 'Operational', icon: 'circle-check', color: 'success' },
  warn: { label: 'Degraded', icon: 'triangle-exclamation', color: 'warning' },
  bad: { label: 'Outage', icon: 'circle-xmark', color: 'danger' },
  maint: { label: 'Maintenance', icon: 'screwdriver-wrench', color: 'link' },
};

export const LEVEL_ORDER: Level[] = ['ok', 'warn', 'bad', 'maint'];

export interface System {
  id: string;
  name: string;
  /** Where the system lives, said under its name. */
  info?: string;
  level: Level;
  uptime: string;
  /**
   * The days of the last 90 that weren't operational, 89 being today, 16
   * December. They match HISTORY's dates.
   */
  days: Partial<Record<number, Level>>;
  children?: System[];
}

/** The systems, during the incident (`live`) or with everything running. */
export const systems = (live: boolean): System[] => {
  const today: Level = live ? 'warn' : 'ok';
  return [
    {
      id: 'dashboard',
      name: 'Dashboard',
      info: 'app.driftwire.example',
      level: 'ok',
      uptime: '100%',
      days: { 52: 'maint' },
    },
    {
      id: 'api',
      name: 'REST API',
      info: 'api.driftwire.example',
      level: 'ok',
      uptime: '99.97%',
      days: { 87: 'bad' },
    },
    {
      id: 'webhooks',
      name: 'Webhook delivery',
      level: today,
      uptime: live ? '99.97%' : '99.99%',
      days: { 5: 'warn', 85: 'maint', 89: today },
      children: [
        {
          id: 'us-east',
          name: 'US East',
          level: 'ok',
          uptime: '99.96%',
          days: { 5: 'warn', 85: 'maint' },
        },
        {
          id: 'eu-west',
          name: 'EU West',
          level: today,
          uptime: live ? '99.95%' : '100%',
          days: { 85: 'maint', 89: today },
        },
        {
          id: 'asia-pacific',
          name: 'Asia Pacific',
          level: 'ok',
          uptime: '100%',
          days: { 85: 'maint' },
        },
      ],
    },
    {
      id: 'streams',
      name: 'Event streams',
      level: 'ok',
      uptime: '100%',
      days: {},
    },
    {
      id: 'sso',
      name: 'Sign-in and SSO',
      level: 'ok',
      uptime: '99.94%',
      days: { 70: 'warn' },
    },
    {
      id: 'docs',
      name: 'Docs',
      info: 'docs.driftwire.example',
      level: 'ok',
      uptime: '100%',
      days: {},
    },
  ];
};

/** The REST API's response times in milliseconds, by range. */
export const RESPONSE: Record<
  string,
  {
    label: string;
    summary: string;
    figures: Array<[label: string, value: string, key: string]>;
    points: Array<{ at: string; p50: number; p95: number }>;
  }
> = {
  day: {
    label: '24 hours',
    summary: 'steady, with a rise near 09:00',
    figures: [
      ['Median', '86 ms', 'p50'],
      ['Slowest 5%', '212 ms', 'p95'],
      ['Slowest 1%', '480 ms', 'p99'],
    ],
    points: [
      [82, 198],
      [80, 190],
      [79, 186],
      [84, 204],
      [88, 212],
      [86, 207],
      [83, 201],
      [81, 196],
      [85, 208],
      [90, 224],
      [94, 238],
      [92, 230],
      [87, 216],
      [84, 207],
      [83, 203],
      [86, 210],
      [89, 218],
      [96, 244],
      [104, 282],
      [98, 260],
      [90, 231],
      [86, 214],
      [84, 210],
      [84, 212],
    ].map(([p50, p95], hour) => ({
      at: `${String((15 + hour) % 24).padStart(2, '0')}:00`,
      p50,
      p95,
    })),
  },
  week: {
    label: '7 days',
    summary: 'level through the week, slowest on Sunday',
    figures: [
      ['Median', '84 ms', 'p50'],
      ['Slowest 5%', '209 ms', 'p95'],
      ['Slowest 1%', '512 ms', 'p99'],
    ],
    points: [
      ['Thu', 82, 201],
      ['Fri', 85, 207],
      ['Sat', 80, 196],
      ['Sun', 91, 248],
      ['Mon', 84, 206],
      ['Tue', 86, 212],
      ['Wed', 83, 204],
    ].map(([at, p50, p95]) => ({
      at: at as string,
      p50: p50 as number,
      p95: p95 as number,
    })),
  },
  month: {
    label: '30 days',
    summary: 'a slow fall over the month, with two spikes',
    figures: [
      ['Median', '88 ms', 'p50'],
      ['Slowest 5%', '221 ms', 'p95'],
      ['Slowest 1%', '540 ms', 'p99'],
    ],
    points: [
      94, 93, 95, 92, 91, 93, 90, 92, 104, 91, 89, 90, 88, 89, 87, 88, 86, 87,
      88, 86, 85, 87, 86, 84, 85, 86, 84, 91, 84, 86,
    ].map((p50, day) => ({
      at: `${day < 14 ? day + 17 : day - 13} ${day < 14 ? 'Nov' : 'Dec'}`,
      p50,
      p95: Math.round(p50 * 2.45),
    })),
  },
};

export interface Update {
  state: string;
  icon: string;
  color: 'info' | 'warning' | 'danger' | 'success';
  time: string;
  dateTime: string;
  text: string;
}

/** The incident every page points at. */
export const INCIDENT = {
  id: '7Q2K',
  title: 'Delayed webhook deliveries in EU West',
  state: 'Monitoring',
  impact: 'Minor impact',
  started: '13:42 UTC',
  startedOn: 'Wednesday, December 16',
  running: '1 hour 11 minutes',
  affects: 'Webhooks · EU West',
  latest:
    'A fix is in place and the backlog is draining. New deliveries arrive within 30 seconds again. No events were lost: every delayed one is being delivered, in order.',
  updated: '14:51 UTC',
  facts: [
    ['Started', '13:42 UTC'],
    ['Longest delay', '9 minutes'],
    ['Events lost', 'None'],
  ] as Array<[string, string]>,
  updates: [
    {
      state: 'Monitoring',
      icon: 'eye',
      color: 'info',
      time: '14:51 UTC',
      dateTime: '2026-12-16T14:51Z',
      text: 'A fix is in place and the backlog is draining. New deliveries arrive within 30 seconds again. We’ll keep watching until the queue is empty, in about 20 minutes.',
    },
    {
      state: 'Identified',
      icon: 'magnifying-glass-location',
      color: 'warning',
      time: '14:10 UTC',
      dateTime: '2026-12-16T14:10Z',
      text: 'One queue node in EU West slowed down after a routine restart and stopped taking its share of deliveries. We’re moving its work to healthy nodes.',
    },
    {
      state: 'Update',
      icon: 'circle-info',
      color: 'warning',
      time: '13:58 UTC',
      dateTime: '2026-12-16T13:58Z',
      text: 'Deliveries to endpoints in EU West are up to 9 minutes late. No events have been lost: every delivery will arrive, in order.',
    },
    {
      state: 'Investigating',
      icon: 'magnifying-glass',
      color: 'danger',
      time: '13:42 UTC',
      dateTime: '2026-12-16T13:42Z',
      text: 'We’re looking into slower webhook deliveries for apps in EU West.',
    },
  ] as Update[],
  /** How late a delivery in EU West was, in minutes, through the incident. */
  delay: [
    ['13:30', 0.4],
    ['13:40', 0.5],
    ['13:45', 3.1],
    ['13:50', 6.2],
    ['13:55', 8.4],
    ['14:00', 9],
    ['14:05', 8.8],
    ['14:10', 8.1],
    ['14:15', 6.6],
    ['14:20', 5],
    ['14:25', 3.6],
    ['14:30', 2.4],
    ['14:35', 1.5],
    ['14:40', 0.9],
    ['14:45', 0.6],
    ['14:50', 0.5],
  ].map(([at, minutes]) => ({ at: at as string, minutes: minutes as number })),
};

export const MAINTENANCE = {
  title: 'Database upgrade',
  when: 'Sunday, December 20, 02:00–03:00 UTC',
  window: '02:00–03:00 UTC',
  text: 'The dashboard and the API will be off. Events are queued, and webhooks go out once we’re back.',
};

/** The last five days, for the status page: an incident, or nothing. */
export const recentDays = (
  live: boolean
): Array<{
  day: string;
  title?: string;
  text?: string;
  note?: string;
  level?: Level;
  to?: string;
}> => [
  live
    ? {
        day: 'Wednesday, December 16',
        title: INCIDENT.title,
        note: 'Monitoring · started 13:42 UTC',
        level: 'warn',
        to: `/incidents/${INCIDENT.id}`,
      }
    : { day: 'Wednesday, December 16' },
  { day: 'Tuesday, December 15' },
  {
    day: 'Monday, December 14',
    title: 'Errors on some REST API requests',
    text: 'From 09:12 to 09:50 UTC about 2% of requests failed with a 503 after a bad deploy. We rolled it back. Requests that failed can be retried safely.',
    note: 'Resolved · lasted 38 minutes',
  },
  { day: 'Sunday, December 13' },
  {
    day: 'Saturday, December 12',
    title: 'Planned: queue failover test',
    note: 'Completed · no effect on deliveries',
  },
];

export interface Past {
  day: string;
  title: string;
  state: 'Monitoring' | 'Resolved' | 'Completed';
  level: Level;
  lasted: string;
  /** Ids of the systems it touched, for the filter. */
  systems: string[];
  where: string;
  to?: string;
}

/** Incidents and planned work by month, newest first, with the minutes lost. */
export const HISTORY: Array<{ month: string; short: string; items: Past[] }> = [
  {
    month: 'December 2026',
    short: 'Dec',
    items: [
      {
        day: '16',
        title: INCIDENT.title,
        state: 'Monitoring',
        level: 'warn',
        lasted: 'Ongoing',
        systems: ['webhooks'],
        where: 'Webhooks · EU West',
        to: `/incidents/${INCIDENT.id}`,
      },
      {
        day: '14',
        title: 'Errors on some REST API requests',
        state: 'Resolved',
        level: 'bad',
        lasted: '38 min',
        systems: ['api'],
        where: 'REST API',
      },
      {
        day: '12',
        title: 'Planned: queue failover test',
        state: 'Completed',
        level: 'maint',
        lasted: '25 min',
        systems: ['webhooks'],
        where: 'Webhook delivery',
      },
    ],
  },
  {
    month: 'November 2026',
    short: 'Nov',
    items: [
      {
        day: '27',
        title: 'Slow sign-in through SSO for some teams',
        state: 'Resolved',
        level: 'warn',
        lasted: '1 h 12 min',
        systems: ['sso'],
        where: 'Sign-in and SSO',
      },
      {
        day: '09',
        title: 'Planned: dashboard upgrade',
        state: 'Completed',
        level: 'maint',
        lasted: '40 min',
        systems: ['dashboard'],
        where: 'Dashboard',
      },
    ],
  },
  { month: 'October 2026', short: 'Oct', items: [] },
];

/** Minutes of unplanned trouble and of planned work, by month. */
export const DISRUPTION = [
  { month: 'Jul', incidents: 22, planned: 30 },
  { month: 'Aug', incidents: 0, planned: 45 },
  { month: 'Sep', incidents: 51, planned: 0 },
  { month: 'Oct', incidents: 0, planned: 0 },
  { month: 'Nov', incidents: 72, planned: 40 },
  { month: 'Dec', incidents: 109, planned: 25 },
];

/** The systems a visitor can ask to hear about, the top level only. */
export const SUBSCRIBABLE = systems(false).map(({ id, name }) => ({
  id,
  name,
}));
