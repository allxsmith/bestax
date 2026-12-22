import type { Release } from './blocks/changelog';
import type { Question } from './blocks/faq';
import type { SiteLink } from './blocks/site-navbar';
import type { Step } from './blocks/steps';
import { Command } from './composites/Command';
import { ExplainOutput } from './composites/ExplainOutput';
import { friday } from './dates';
import { MOST_FRIENDS, PLACES_A_FRIEND } from './line';

export const PRODUCT = {
  name: 'tapewright',
  title: 'Tapewright',
  tagline: 'replay real traffic before you merge',
  /** Where an invite link goes. Yours is your own site. */
  site: 'https://tapewright.example',
};

export const NAV: SiteLink[] = [
  { label: 'Build log', to: '/build-log' },
  { label: 'Why', to: '/why' },
];

/** A few of the people in line. */
export const PEOPLE = [
  { name: 'Kai Brennan', color: 'link' },
  { name: 'Ruth Adeyemi', color: 'success' },
  { name: 'Sol Mercer', color: 'info' },
  { name: 'Ivo Petrov', color: 'warning' },
  { name: 'Mei Tanaka', color: 'dark' },
] as const;

export const COMMANDS: Step[] = [
  {
    icon: 'circle-dot',
    title: 'Record what production sees',
    text: 'A sidecar keeps a sample of real requests and responses. Card numbers, emails and tokens are scrubbed before anything is written.',
    picture: <Command>tapewright record</Command>,
  },
  {
    icon: 'play',
    title: 'Replay it against your branch',
    text: 'On your laptop or in CI. Requests go to your branch’s build, and never back to production.',
    picture: <Command>tapewright replay</Command>,
  },
  {
    icon: 'code-compare',
    title: 'See only what changed',
    text: 'Responses are compared field by field. Timestamps, ids and other noise are ignored, so the diff stays short.',
    picture: <Command>tapewright diff</Command>,
  },
];

export const PROMISES = [
  {
    icon: 'bolt-lightning',
    title: 'Never in the request path',
    text: 'It records from a copy of traffic, so production adds no latency.',
  },
  {
    icon: 'eye-slash',
    title: 'Scrubbed by default',
    text: 'Forty kinds of secret are removed before a recording is written.',
  },
  {
    icon: 'database',
    title: 'Your storage',
    text: 'Recordings live in your own bucket, never on our servers.',
  },
  {
    icon: 'code-branch',
    title: 'Fails the build, kindly',
    text: 'In CI it exits non-zero on a changed route and posts a short summary.',
  },
];

export const RELEASES: Release[] = [
  {
    version: 'week 9',
    date: friday(0),
    title: 'Noise filters for the diff',
    text: 'Fields that change on every request, such as timestamps and request ids, are found on their own and left out of the diff.',
    children: <ExplainOutput />,
    changes: [
      {
        kind: 'new',
        text: 'tapewright diff --explain shows why a field counted as noise.',
      },
      {
        kind: 'improved',
        text: 'Replays of 20,000 requests finish in under a minute on a laptop.',
      },
      {
        kind: 'fixed',
        text: 'Chunked responses no longer show up as changed bodies.',
      },
    ],
  },
  {
    version: 'week 8',
    date: friday(1),
    title: 'A CI summary any CI can show',
    text: 'The CI step now writes its summary as plain Markdown, so any CI that shows a file can show it.',
    changes: [
      {
        kind: 'new',
        text: 'A summary file with the routes that changed and a link to each diff.',
      },
      {
        kind: 'fixed',
        text: 'Recordings with gzip bodies replay with the right length.',
      },
    ],
  },
  {
    version: 'week 7',
    date: friday(2),
    title: 'Wave 2 is in',
    text: 'Two hundred and fifty more teams joined the beta. Thank you for the bug reports, all 143 of them.',
    changes: [
      {
        kind: 'improved',
        text: 'The scrubber knows nine more kinds of secret, from the reports.',
      },
      {
        kind: 'fixed',
        text: 'Replays against HTTPS on localhost accept self-signed certificates.',
      },
    ],
  },
];

export const QUESTIONS: Question[] = [
  {
    question: 'When do I get in?',
    answer:
      'Invites go out in waves, oldest place first. The countdown shows when the next wave opens, and your spot shows which wave you are in.',
  },
  {
    question: 'Is the beta free?',
    answer:
      'Yes, for as long as it lasts, and beta teams keep half off for their first year after.',
  },
  {
    question: 'What does it record, exactly?',
    answer:
      'A sample of requests and their responses, after scrubbing. You pick the rate, the routes, and what counts as a secret.',
  },
  {
    question: 'Which languages does it support?',
    answer:
      'Any service that speaks HTTP. It records at the network, so the language and framework don’t matter.',
  },
  {
    question: 'Can we run it ourselves?',
    answer:
      'It already runs on your machines. Recordings stay in your bucket, and the CLI never phones home with them.',
  },
  {
    question: 'How do I leave the list?',
    answer:
      'Use the link in any email from us, or the Leave the waitlist page. We delete your email the same day.',
  },
];

/** What each friend who joins by a visitor's link earns them. */
export const REWARDS = Array.from({ length: MOST_FRIENDS }, (_, index) => ({
  label: index === 0 ? '1 friend' : `${index + 1} friends`,
  text: `up ${(index + 1) * PLACES_A_FRIEND} places`,
}));

export const BELIEFS = [
  {
    title: 'Nothing in the request path.',
    text: 'A tool that watches production must never slow it down.',
  },
  {
    title: 'Secrets never leave.',
    text: 'Scrubbing happens before writing, and recordings stay in your storage.',
  },
  {
    title: 'Short diffs or nothing.',
    text: 'If the noise isn’t filtered, nobody reads the output.',
  },
];

export const TEAM = [
  { name: 'Odile Varga', role: 'Founder, engineering' },
  { name: 'Tunde Bello', role: 'Recording and replay' },
  { name: 'Maren Holt', role: 'Design and docs' },
];

export const REASONS = [
  'I found another tool',
  'I don’t need it anymore',
  'The wait is too long',
  'Something else',
];
