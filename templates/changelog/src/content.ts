/**
 * Everything the changelog says. Pebblepath, its releases, its roadmap and
 * its votes are invented for this template.
 */

export const SITE = {
  name: 'Pebblepath',
  about: 'Plans, roadmaps and timelines for small product teams.',
};

export type Kind = 'new' | 'improved' | 'fixed' | 'api';

export const KINDS = {
  new: { label: 'New', icon: 'wand-magic-sparkles', color: 'success' },
  improved: { label: 'Improved', icon: 'arrow-trend-up', color: 'primary' },
  fixed: { label: 'Fixed', icon: 'wrench', color: 'warning' },
  api: { label: 'API', icon: 'code', color: 'info' },
} as const satisfies Record<Kind, object>;

export const AREAS = ['Timeline', 'Boards', 'Integrations', 'API'] as const;
export type Area = (typeof AREAS)[number];

/** What a release did of one kind, under its own heading on its page. */
export interface Change {
  kind: Kind;
  text?: string;
  points: string[];
  code?: { title: string; language: string; code: string };
  callout?: { kind: 'note' | 'warning'; title?: string; text: string };
}

export interface Release {
  version: string;
  /** The day it shipped, as `2026-12-10`. */
  day: string;
  title: string;
  /** The line or two the list shows, and the page opens with. */
  summary: string;
  areas: Area[];
  changes: Change[];
  /** Shows the drawn look at linked tasks. */
  hasPicture?: boolean;
}

/** Newest first, which is the order the list and a release's links follow. */
export const RELEASES: Release[] = [
  {
    version: '4.12',
    day: '2026-12-10',
    title: 'Dependencies on the timeline',
    summary:
      'Link one task to the next, and the timeline keeps the order for you. Move a task and everything after it moves too.',
    areas: ['Timeline', 'API'],
    hasPicture: true,
    changes: [
      {
        kind: 'new',
        text: 'Drag from the end of one bar to the start of another to link them. The later task can’t start before the earlier one ends, so moving the first moves the second.',
        points: [
          'The longest chain of linked tasks is marked, so you see what sets the date.',
          'Board cards show a small link when they’re waiting on something.',
          'Undo puts every moved task back at once.',
        ],
      },
      {
        kind: 'improved',
        points: [
          'Timelines with 500 tasks scroll smoothly on a phone.',
          'Zooming keeps the task under your cursor in place.',
        ],
      },
      {
        kind: 'api',
        text: 'Tasks have a new dependsOn field, a list of task ids. Set it when you create or update a task.',
        points: [],
        code: {
          title: 'create-task.ts',
          language: 'ts',
          code: `await pebblepath.tasks.create({
  title: 'Beta with 5 teams',
  dependsOn: ['tsk_93a'],
  estimateDays: 10,
});`,
        },
        callout: {
          kind: 'note',
          text: 'Linked tasks can’t form a loop. The API answers 409 if a new link would make one.',
        },
      },
    ],
  },
  {
    version: '4.11.2',
    day: '2026-12-03',
    title: 'Fixes for boards and exports',
    summary: 'A handful of small things you wrote to us about.',
    areas: ['Boards'],
    changes: [
      {
        kind: 'fixed',
        points: [
          'Cards dragged between columns on a phone no longer jump back.',
          'CSV exports keep the time zone you set, not the server’s.',
          'Mentions in comments notify people who joined after the task was made.',
          'The weekly summary email lists tasks in the right order.',
        ],
      },
    ],
  },
  {
    version: '4.11',
    day: '2026-11-26',
    title: 'Calendar sync, both ways',
    summary:
      'Due dates show up in your calendar, and moving them there moves them here.',
    areas: ['Integrations'],
    changes: [
      {
        kind: 'new',
        text: 'Turn it on for each project from its settings. The first sync takes a minute or two.',
        points: [
          'Pick which calendar each project writes to.',
          'A task you delete here leaves the calendar too.',
        ],
      },
    ],
  },
  {
    version: '4.10',
    day: '2026-11-12',
    title: 'Webhooks, version 2',
    summary:
      'Every event now carries the whole task, so you no longer need a second call to fetch it.',
    areas: ['API', 'Integrations'],
    changes: [
      {
        kind: 'api',
        text: 'Sign up for events on the /v2/hooks endpoint.',
        points: [],
        code: {
          title: 'task.moved',
          language: 'json',
          code: `{
  "event": "task.moved",
  "task": { "id": "tsk_93a", "due": "2027-01-19" }
}`,
        },
        callout: {
          kind: 'warning',
          title: 'Version 1 stops on March 1, 2027',
          text: 'Move your endpoints before then. Until that day both versions send every event.',
        },
      },
    ],
  },
  {
    version: '4.9',
    day: '2026-10-29',
    title: 'Boards that remember',
    summary:
      'A board opens the way you left it: the same filters, the same columns put away.',
    areas: ['Boards'],
    changes: [
      {
        kind: 'improved',
        points: [
          'Filters and collapsed columns are kept for each person.',
          'Cards load as you scroll, so a long column opens at once.',
        ],
      },
      {
        kind: 'fixed',
        points: ['The count over a column includes tasks still loading.'],
      },
    ],
  },
  {
    version: '4.8',
    day: '2026-10-08',
    title: 'Milestones',
    summary:
      'Mark the days that matter, and see what still stands before them.',
    areas: ['Timeline'],
    changes: [
      {
        kind: 'new',
        points: [
          'A milestone is a flag on the timeline with a name and a date.',
          'Its card lists the open tasks that end after it.',
        ],
      },
    ],
  },
  {
    version: '4.7.1',
    day: '2026-09-17',
    title: 'Fixes for the timeline',
    summary: 'Bars, dates and one stubborn scrollbar.',
    areas: ['Timeline'],
    changes: [
      {
        kind: 'fixed',
        points: [
          'A one-day task is wide enough to grab.',
          'Weeks start on the day your calendar does.',
          'The timeline no longer scrolls back to today when a task is saved.',
        ],
      },
    ],
  },
  {
    version: '4.7',
    day: '2026-09-03',
    title: 'Import from a spreadsheet',
    summary:
      'Paste rows from a sheet, match the columns, and they become tasks.',
    areas: ['Integrations'],
    changes: [
      {
        kind: 'new',
        points: [
          'Column names are matched for you, and you can change any of them.',
          'Rows it can’t read are listed, with the reason, before anything is saved.',
        ],
      },
      {
        kind: 'improved',
        points: [
          'Large imports run in the background and email you when done.',
        ],
      },
    ],
  },
];

/**
 * A release's page, `/releases/4-12`: a host may take an address with a dot
 * in it for a file.
 */
export const pathOf = (version: string): string =>
  `/releases/${version.replaceAll('.', '-')}`;

export const releaseAt = (path: string): Release | undefined =>
  RELEASES.find(release => pathOf(release.version) === path);

export const kindsOf = (release: Release): Kind[] =>
  release.changes.map(change => change.kind);

/** The day is one place's calendar day, so it's read and written as UTC. */
const dateOf = (day: string) => new Date(`${day}T00:00:00Z`);

export const longDay = (day: string): string =>
  dateOf(day).toLocaleDateString('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });

export const monthOf = (day: string): string =>
  dateOf(day).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

// Months need their year once the releases reach into a second one.
const SPANS_YEARS =
  new Set(RELEASES.map(({ day }) => day.slice(0, 4))).size > 1;

/** What shipped each month, oldest first, for the roadmap's chart. */
export const SHIPPED = [...new Set(RELEASES.map(({ day }) => monthOf(day)))]
  .reverse()
  .map(month => {
    const points = (kind: Kind) =>
      RELEASES.filter(({ day }) => monthOf(day) === month)
        .flatMap(({ changes }) => changes)
        .filter(change => change.kind === kind)
        // A change told in words and code counts as one.
        .reduce((sum, change) => sum + (change.points.length || 1), 0);
    return {
      month: SPANS_YEARS ? month : month.split(' ')[0],
      new: points('new'),
      improved: points('improved'),
      fixed: points('fixed'),
      api: points('api'),
    };
  });

export interface Idea {
  title: string;
  area: string;
  votes: number;
  comments: number;
  /** The release it shipped in. */
  version?: string;
}

export const ROADMAP: {
  id: string;
  title: string;
  icon: string;
  color: 'primary' | 'info' | 'success';
  ideas: Idea[];
}[] = [
  {
    id: 'planned',
    title: 'Planned',
    icon: 'lightbulb',
    color: 'primary',
    ideas: [
      { title: 'Recurring tasks', area: 'Boards', votes: 214, comments: 31 },
      {
        title: 'Time off on the timeline',
        area: 'Timeline',
        votes: 168,
        comments: 12,
      },
      {
        title: 'Two-way sync with spreadsheets',
        area: 'Integrations',
        votes: 97,
        comments: 8,
      },
    ],
  },
  {
    id: 'in-progress',
    title: 'In progress',
    icon: 'hourglass-half',
    color: 'info',
    ideas: [
      {
        title: 'Portfolio view across projects',
        area: 'Timeline',
        votes: 302,
        comments: 44,
      },
      {
        title: 'Guest access for clients',
        area: 'Sharing',
        votes: 141,
        comments: 19,
      },
    ],
  },
  {
    id: 'shipped',
    title: 'Shipped',
    icon: 'circle-check',
    color: 'success',
    ideas: [
      {
        title: 'Dependencies on the timeline',
        area: 'Timeline',
        votes: 412,
        comments: 63,
        version: '4.12',
      },
      {
        title: 'Calendar sync, both ways',
        area: 'Integrations',
        votes: 256,
        comments: 22,
        version: '4.11',
      },
      {
        title: 'Webhooks, version 2',
        area: 'API',
        votes: 88,
        comments: 9,
        version: '4.10',
      },
    ],
  },
];
