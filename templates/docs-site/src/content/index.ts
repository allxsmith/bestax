/**
 * Everything Ferrylight's docs say. Ferrylight, its library, its command
 * line and its people are invented for this template.
 */
import type { DocSection } from '../blocks/docs-sidebar';
import type { SearchEntry } from '../blocks/site-search';
import { GUIDES } from './guides';
import { REFERENCE } from './reference';
import type { Doc, Piece } from './types';

export type { Doc, DocPart, Piece } from './types';

export const SITE = {
  name: 'Ferrylight',
  line: 'Queue work, run it on your own workers, and see every run. Guides and references for Node, Python and Go.',
  version: 'v3.4',
  email: 'support@ferrylight.example',
};

/** The site's parts, across the top. */
export const TOP = [
  { label: 'Guides', to: '/guides/introduction', under: '/guides' },
  { label: 'API', to: '/api/overview', under: '/api' },
  { label: 'CLI', to: '/cli', under: '/cli' },
  { label: 'Examples', to: '/examples', under: '/examples' },
];

const DOCS = [...GUIDES, ...REFERENCE];

export const docAt = (path: string): Doc | undefined =>
  DOCS.find(doc => doc.to === path.replace(/(.)\/+$/, '$1'));

/** A page as the sidebar lists it. */
function at(to: string) {
  const doc = docAt(to);
  if (!doc) throw new Error(`There is no page at ${to}`);
  return { to, label: doc.label ?? doc.title };
}

/** The guides' sidebar, whose order the previous and next links follow. */
const GUIDE_NAV: DocSection[] = [
  {
    label: 'Get started',
    items: ['introduction', 'install', 'quick-start'].map(page =>
      at(`/guides/${page}`)
    ),
  },
  {
    label: 'Concepts',
    items: [
      at('/guides/jobs'),
      at('/guides/queues'),
      at('/guides/workers'),
      {
        label: 'Reliability',
        pages: ['retries', 'dead-letter-queue', 'idempotency-keys'].map(page =>
          at(`/guides/${page}`)
        ),
      },
    ],
  },
  {
    label: 'Guides',
    items: ['schedules', 'deploy', 'watch', 'testing'].map(page =>
      at(`/guides/${page}`)
    ),
  },
  {
    label: 'Reference',
    items: [
      { to: '/api/overview', label: 'API' },
      at('/cli'),
      at('/guides/configuration'),
      at('/examples'),
    ],
  },
];

const API_NAV: DocSection[] = [
  {
    label: 'API reference',
    items: [
      at('/api/overview'),
      {
        label: 'queue',
        pages: ['define', 'enqueue', 'schedule', 'cancel'].map(page =>
          at(`/api/queue-${page}`)
        ),
      },
      at('/api/job'),
      at('/api/worker'),
      at('/api/errors'),
    ],
  },
  {
    label: 'Types',
    items: [at('/api/job-options'), at('/api/retry-policy')],
  },
];

/** The sidebar an address goes with. */
export const navFor = (path: string): DocSection[] =>
  path.startsWith('/api') ? API_NAV : GUIDE_NAV;

/** Words with their backticks and links taken off, for the search. */
export const plain = (text: string): string =>
  text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/`/g, '');

function wordsOf(piece: Piece): string {
  switch (piece.kind) {
    case 'text':
    case 'callout':
      return plain(piece.text);
    case 'list':
      return plain(piece.items.join(' '));
    case 'table':
      return plain(piece.rows.flat().join(' '));
    case 'fields':
      return plain(
        piece.fields.map(field => `${field.name}: ${field.text}`).join(' ')
      );
    case 'code':
      return `${piece.title ?? ''} ${piece.code}`;
    case 'tabs':
      return piece.samples.map(sample => sample.code).join(' ');
    case 'chart':
      return '';
  }
}

const groupOf = (to: string) =>
  to.startsWith('/api') ? 'API' : to === '/cli' ? 'CLI' : 'Guides';

const ICONS: Record<string, string> = {
  API: 'code',
  CLI: 'terminal',
  Guides: 'file-lines',
};

export const RELEASES = [
  {
    id: 'v3-4',
    version: 'v3.4',
    date: 'December 9, 2026',
    note: 'Latest',
    changes: [
      'Scheduled jobs: `queue.schedule()` runs a job on a cron, with no extra process.',
      '`ferry queues stats` prints the age of the oldest waiting job.',
      'Workers keep their locks through a short database failover.',
    ],
    link: { to: '/guides/schedules', label: 'Read about schedules' },
  },
  {
    id: 'v3-3',
    version: 'v3.3',
    date: 'September 15, 2026',
    note: 'Supported',
    changes: [
      'A dashboard you run yourself, with `ferry dashboard`.',
      '`job.signal` aborts when a job is cancelled.',
    ],
    link: { to: '/guides/watch', label: 'Read about the dashboard' },
  },
  {
    id: 'v2',
    version: 'v2.x',
    date: 'June 3, 2025',
    note: 'Supported until June 2027',
    changes: [
      'Gets security fixes only.',
      'Move to v3 by running `ferry migrate` first, then the new workers.',
    ],
    link: { to: '/guides/deploy#roll-out', label: 'Roll out a change' },
  },
  {
    id: 'v1',
    version: 'v1.x',
    date: 'February 20, 2024',
    note: 'No longer supported',
    changes: ['Its tables can’t be moved to v3. Move to v2 first.'],
  },
];

/** What the search looks through: each page, then each part of a page. */
export const ENTRIES: SearchEntry[] = [
  ...DOCS.map(doc => ({
    to: doc.to,
    title: doc.title,
    group: groupOf(doc.to),
    text: plain(doc.summary),
    keywords: doc.keywords,
    icon: ICONS[groupOf(doc.to)],
  })),
  ...DOCS.flatMap(doc =>
    doc.parts.map(part => ({
      to: `${doc.to}#${part.id}`,
      title: part.title,
      group: groupOf(doc.to),
      body: part.pieces.map(wordsOf).join(' ').replace(/\s+/g, ' ').trim(),
      icon: 'hashtag',
      hint: doc.label ?? doc.title,
    }))
  ),
  {
    to: '/releases',
    title: 'Release notes',
    group: 'Releases',
    text: 'What changed in each version, and how long we look after it.',
    keywords: ['changelog', 'versions'],
    icon: 'tag',
  },
  ...RELEASES.map(release => ({
    to: `/releases#${release.id}`,
    title: release.version,
    group: 'Releases',
    text: `${release.date}. ${release.note}.`,
    body: plain(release.changes.join(' ')),
    icon: 'hashtag',
    hint: 'Release notes',
  })),
  {
    to: '/help',
    title: 'Get help',
    group: 'Help',
    text: 'Search first, or write to us.',
    keywords: ['support', 'contact', 'email'],
    icon: 'circle-question',
  },
  {
    to: '/help#status',
    title: 'Service status',
    group: 'Help',
    text: 'The hosted dashboard’s uptime by month.',
    icon: 'hashtag',
    hint: 'Get help',
  },
];

/** Each wait in seconds, by strategy, from a base of two seconds. */
export const WAITS = [1, 2, 3, 4, 5, 6, 7].map(retry => ({
  retry: `Retry ${retry}`,
  fixed: 2,
  linear: 2 * retry,
  exponential: 2 ** retry,
}));

/** The hosted dashboard's uptime, by month, in percent. */
export const UPTIME = [
  { month: 'Jul', uptime: 99.98 },
  { month: 'Aug', uptime: 99.99 },
  { month: 'Sep', uptime: 99.91 },
  { month: 'Oct', uptime: 100 },
  { month: 'Nov', uptime: 99.97 },
  { month: 'Dec', uptime: 100 },
];
