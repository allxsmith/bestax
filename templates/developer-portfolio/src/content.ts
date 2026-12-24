/*
 * Everything the site says: who Tamsin is, her projects and their case
 * studies, and her posts. Every page reads from here, so this is the file to
 * make yours.
 */

export const SITE = {
  name: 'Tamsin Okoro',
  role: 'Developer-tools engineer',
  about:
    'Developer-tools engineer. I build the tools other engineers reach for, and I keep them working.',
  email: 'hello@tamsin.example',
  hours: 'US Eastern, 9:00 AM to noon is best',
  open: 'Booking contract work from February',
};

export const NAV = [
  { label: 'Work', to: '/projects', within: '/projects/*' },
  { label: 'About', to: '/about' },
  { label: 'Writing', to: '/writing', within: '/writing/*' },
  { label: 'Uses', to: '/uses' },
  { label: 'Contact', to: '/contact' },
];

/** Which drawn preview a project's card shows (composites/ProjectPreview). */
export type Preview =
  | 'terminal'
  | 'bars'
  | 'editor'
  | 'panes'
  | 'lint'
  | 'graph'
  | 'diff'
  | 'shots'
  | 'log';

export type Kind = 'cli' | 'build' | 'editor' | 'library';

export const KINDS: Record<Kind, { one: string; many: string }> = {
  cli: { one: 'CLI', many: 'CLIs' },
  build: { one: 'Build', many: 'Build' },
  editor: { one: 'Editor', many: 'Editor' },
  library: { one: 'Library', many: 'Libraries' },
};

/** The dot beside each language, in the color people know it by. */
export const LANGUAGES = {
  TypeScript: '#3178c6',
  Rust: '#dea584',
  Go: '#00add8',
};

export interface Project {
  slug: string;
  line: string;
  /** How it started, under the name on its own page. */
  story: string;
  language: keyof typeof LANGUAGES;
  kind: Kind;
  stars: number;
  /** Downloads a week, or installs for an editor extension. */
  uses: { count: number; what: 'a week' | 'installs' };
  /** The year it was put away. */
  archived?: number;
  preview: Preview;
  tags: string[];
  install: string;
  contributors: number;
  since: number;
  problem: string;
  steps: { icon: string; title: string; text: string }[];
  config: { title: string; language: string; code: string };
  releases: { icon: string; title: string; time: string; text: string }[];
  role: string;
  lesson: string;
}

export const PROJECTS: Project[] = [
  {
    slug: 'changelark',
    line: 'Release notes people actually read, written from your commits.',
    story:
      'Release notes people actually read, written from your commits. I started it in 2021, after one too many Friday evenings spent writing changelogs by hand.',
    language: 'TypeScript',
    kind: 'cli',
    stars: 4200,
    uses: { count: 380_000, what: 'a week' },
    preview: 'terminal',
    tags: ['TypeScript', 'Node', 'CLI', 'MIT'],
    install: 'npm install --save-dev changelark',
    contributors: 140,
    since: 2021,
    problem:
      'Most changelogs are either a dump of commit titles nobody reads, or a page someone writes by hand the night before a release, which nobody updates the time after.',
    steps: [
      {
        icon: 'code-commit',
        title: 'Read',
        text: 'Reads the commits since the last tag, with their pull requests and labels.',
      },
      {
        icon: 'layer-group',
        title: 'Group',
        text: 'Sorts them into features, fixes and breaking changes, and folds the noise away.',
      },
      {
        icon: 'pen-nib',
        title: 'Write',
        text: 'Writes the notes in your voice, from a template you keep in the repo.',
      },
    ],
    config: {
      title: 'changelark.config.ts',
      language: 'ts',
      code: `export default {
  sections: ['Features', 'Fixes', 'Breaking'],
  skip: ['chore', 'docs'],
  thanks: true, // credit every contributor
};`,
    },
    releases: [
      {
        icon: 'rocket',
        title: 'v3.0: templates in your repo',
        time: 'March 2025',
        text: 'Notes follow a template you own, so a team’s release notes sound like the team.',
      },
      {
        icon: 'users',
        title: 'v2.0: credit for every contributor',
        time: 'June 2023',
        text: 'A thanks section, with first-time contributors called out.',
      },
      {
        icon: 'seedling',
        title: 'v1.0: the first release',
        time: 'April 2021',
        text: 'Commits in, Markdown out, nothing to configure.',
      },
    ],
    role: 'Creator, lead maintainer',
    lesson:
      'Ship the template system in v1. Half of v2’s issues were people asking to change the wording.',
  },
  {
    slug: 'kettlecache',
    line: 'A content-addressed build cache that took one team’s CI from 40 minutes to 6.',
    story:
      'A build cache keyed on what went in, not when. It began as a weekend rewrite of a cache that kept handing us yesterday’s build.',
    language: 'Rust',
    kind: 'build',
    stars: 2900,
    uses: { count: 61_000, what: 'a week' },
    preview: 'bars',
    tags: ['Rust', 'CI', 'Caching', 'MIT'],
    install: 'cargo install kettlecache',
    contributors: 52,
    since: 2022,
    problem:
      'CI rebuilt the same packages on every push, because its cache was keyed on the branch and the date. Nobody trusted a hit, so people learned to clear it first and wait.',
    steps: [
      {
        icon: 'fingerprint',
        title: 'Hash',
        text: 'Hashes each task’s inputs: its files, its flags and the versions it runs on.',
      },
      {
        icon: 'magnifying-glass',
        title: 'Look up',
        text: 'Asks the shared store for that hash before it runs anything.',
      },
      {
        icon: 'box-archive',
        title: 'Restore',
        text: 'Unpacks the output if it’s there, or runs the task and stores it once.',
      },
    ],
    config: {
      title: 'kettlecache.yml',
      language: 'yaml',
      code: `store: ./cache
tasks:
  build:
    inputs: [src/**, package.json]
    outputs: [dist/**]
  test:
    needs: [build]
    inputs: [src/**, test/**]`,
    },
    releases: [
      {
        icon: 'chart-line',
        title: 'v2.0: minutes, not hits',
        time: 'September 2026',
        text: 'Reports the minutes a run saved, and the slowest miss with what it rebuilt.',
      },
      {
        icon: 'share-nodes',
        title: 'v1.4: a store the team shares',
        time: 'February 2024',
        text: 'CI fills the cache, and laptops read from it.',
      },
      {
        icon: 'seedling',
        title: 'v1.0: the first release',
        time: 'October 2022',
        text: 'A local store, two commands and a very small config.',
      },
    ],
    role: 'Creator, maintainer',
    lesson:
      'Explain a miss from the first day. People forgive a slow run, and they stop trusting a cache that can’t say why.',
  },
  {
    slug: 'gutterglow',
    line: 'Test coverage in your editor’s gutter, updated every time you save.',
    story:
      'Coverage where you’re already looking. I built it for myself after noticing I only opened coverage reports when CI told me off.',
    language: 'TypeScript',
    kind: 'editor',
    stars: 1600,
    uses: { count: 48_000, what: 'installs' },
    preview: 'editor',
    tags: ['TypeScript', 'Editor extension', 'Testing', 'MIT'],
    install: 'npx gutterglow --install',
    contributors: 31,
    since: 2023,
    problem:
      'A coverage report is a separate page, a day late. By the time it says a branch was never tested, the person who wrote it is thinking about something else.',
    steps: [
      {
        icon: 'floppy-disk',
        title: 'Save',
        text: 'Watches for a save, and works out which tests reach that file.',
      },
      {
        icon: 'flask',
        title: 'Run',
        text: 'Runs only those tests, in the background, with coverage on.',
      },
      {
        icon: 'highlighter',
        title: 'Glow',
        text: 'Marks each line in the gutter: covered, missed, or half a branch.',
      },
    ],
    config: {
      title: 'settings.json',
      language: 'json',
      code: `{
  "gutterglow.runOnSave": true,
  "gutterglow.command": "npm test --",
  "gutterglow.missed": "bar"
}`,
    },
    releases: [
      {
        icon: 'bolt',
        title: 'v2.0: only the tests that matter',
        time: 'May 2025',
        text: 'Follows imports to run a handful of tests instead of all of them.',
      },
      {
        icon: 'code-branch',
        title: 'v1.3: half-covered branches',
        time: 'January 2024',
        text: 'A mark of its own for an if whose else never ran.',
      },
      {
        icon: 'seedling',
        title: 'v1.0: the first release',
        time: 'July 2023',
        text: 'Green bars, red bars, and nothing else.',
      },
    ],
    role: 'Creator, maintainer',
    lesson:
      'Pick shapes before colors. The red and green bars said nothing to some of the people who needed them most.',
  },
  {
    slug: 'quaywatch',
    line: 'Tail the logs and deploys of every service in one terminal window.',
    story:
      'One window for everything that’s running. It came out of an incident where four of us were watching four different tabs.',
    language: 'Go',
    kind: 'cli',
    stars: 1100,
    uses: { count: 9000, what: 'a week' },
    preview: 'panes',
    tags: ['Go', 'Terminal', 'Logs', 'MIT'],
    install: 'go install quaywatch.example/cmd/quaywatch@latest',
    contributors: 18,
    since: 2024,
    problem:
      'During an incident the question is always the same: did a deploy just go out? The logs were in one tab, the deploys in another, and the clocks didn’t agree.',
    steps: [
      {
        icon: 'plug',
        title: 'Connect',
        text: 'Reads your services from one small file, and finds their logs.',
      },
      {
        icon: 'clock',
        title: 'Line up',
        text: 'Puts logs and deploys on one clock, so cause sits above effect.',
      },
      {
        icon: 'filter',
        title: 'Narrow',
        text: 'Filters every pane at once by a word, a level or a request.',
      },
    ],
    config: {
      title: 'quaywatch.yml',
      language: 'yaml',
      code: `services:
  api: { logs: ./logs/api.log, deploys: main }
  web: { logs: ./logs/web.log, deploys: main }
  worker: { logs: ./logs/worker.log }
level: warn`,
    },
    releases: [
      {
        icon: 'backward',
        title: 'v1.2: replay',
        time: 'August 2026',
        text: 'Play an hour of last night back at ten times the speed.',
      },
      {
        icon: 'table-columns',
        title: 'v1.1: panes',
        time: 'November 2025',
        text: 'Split the window by service, and keep each one scrolling.',
      },
      {
        icon: 'seedling',
        title: 'v1.0: the first release',
        time: 'December 2024',
        text: 'Every log in one stream, with a color for each service.',
      },
    ],
    role: 'Creator, maintainer',
    lesson:
      'Start with the deploys. The log view got all the praise, and the deploy markers are what people open it for.',
  },
  {
    slug: 'fernlint',
    line: 'A linter for YAML, TOML and JSON config, with fixes your editor applies.',
    story:
      'A linter for the files nobody lints. A quoted number in a deploy file cost us an afternoon, so I made sure it couldn’t again.',
    language: 'Rust',
    kind: 'cli',
    stars: 880,
    uses: { count: 22_000, what: 'a week' },
    preview: 'lint',
    tags: ['Rust', 'YAML', 'Linting', 'MIT'],
    install: 'cargo install fernlint',
    contributors: 24,
    since: 2023,
    problem:
      'Code gets types, tests and review. The config that ships it gets a glance, and it fails in production, where the error message is about something else entirely.',
    steps: [
      {
        icon: 'file-lines',
        title: 'Parse',
        text: 'Reads YAML, TOML and JSON without losing your comments.',
      },
      {
        icon: 'list-check',
        title: 'Check',
        text: 'Checks each value against its schema, and says what it expected.',
      },
      {
        icon: 'wand-magic-sparkles',
        title: 'Fix',
        text: 'Writes the fix in place, in the style the file already has.',
      },
    ],
    config: {
      title: 'fernlint.toml',
      language: 'bash',
      code: `[rules]
no-duplicate-keys = "error"
number-as-string = "error"
sorted-keys = "off"

[files]
include = ["deploy/**/*.yml"]`,
    },
    releases: [
      {
        icon: 'wand-magic-sparkles',
        title: 'v1.5: fixes in the editor',
        time: 'April 2026',
        text: 'Every rule that can fix itself offers to, where you’re typing.',
      },
      {
        icon: 'file-code',
        title: 'v1.2: TOML',
        time: 'October 2024',
        text: 'A third language, and the end of three separate parsers.',
      },
      {
        icon: 'seedling',
        title: 'v1.0: the first release',
        time: 'September 2023',
        text: 'YAML, ten rules and readable errors.',
      },
    ],
    role: 'Creator, maintainer',
    lesson:
      'Ship fewer rules, all on. Forty optional checks meant every team spent a morning arguing about them.',
  },
  {
    slug: 'wickrun',
    line: 'Runs a monorepo’s scripts in dependency order, in parallel, with a cache.',
    story:
      'A small task runner for repos with more than one package. It does one thing: run what changed, in the right order, as fast as the machine allows.',
    language: 'TypeScript',
    kind: 'build',
    stars: 640,
    uses: { count: 14_000, what: 'a week' },
    preview: 'graph',
    tags: ['TypeScript', 'Monorepo', 'Node', 'MIT'],
    install: 'npm install --save-dev wickrun',
    contributors: 12,
    since: 2024,
    problem:
      'Running every package’s build in order is slow, and running them all at once breaks, because one of them always reads another’s output.',
    steps: [
      {
        icon: 'diagram-project',
        title: 'Map',
        text: 'Reads the workspace to learn which package needs which.',
      },
      {
        icon: 'arrows-split-up-and-left',
        title: 'Split',
        text: 'Runs everything that’s ready in parallel, up to the cores you give it.',
      },
      {
        icon: 'forward',
        title: 'Skip',
        text: 'Skips a script whose inputs haven’t changed since it last passed.',
      },
    ],
    config: {
      title: 'package.json',
      language: 'json',
      code: `{
  "scripts": {
    "build": "wickrun build",
    "test": "wickrun test --since main"
  }
}`,
    },
    releases: [
      {
        icon: 'code-compare',
        title: 'v1.3: only what a branch touched',
        time: 'July 2026',
        text: 'Run the tests of the packages a branch changed, and the ones that use them.',
      },
      {
        icon: 'gauge-high',
        title: 'v1.1: a cache',
        time: 'June 2025',
        text: 'A script that passed doesn’t run again until its inputs change.',
      },
      {
        icon: 'seedling',
        title: 'v1.0: the first release',
        time: 'March 2024',
        text: 'The right order, in parallel, with readable output.',
      },
    ],
    role: 'Creator, maintainer',
    lesson:
      'Print less. The first version showed every line of every package, and the one that mattered was never on screen.',
  },
  {
    slug: 'driftdiff',
    line: 'Readable lockfile diffs, so a review catches the dependency that matters.',
    story:
      'Four thousand changed lines, three changed packages. This says which three, and whether you should worry about any of them.',
    language: 'TypeScript',
    kind: 'library',
    stars: 520,
    uses: { count: 31_000, what: 'a week' },
    preview: 'diff',
    tags: ['TypeScript', 'Library', 'Dependencies', 'MIT'],
    install: 'npm install driftdiff',
    contributors: 9,
    since: 2025,
    problem:
      'Reviewers scroll past a lockfile, and they’re right to: nobody can read one. That’s also where a surprise dependency gets in.',
    steps: [
      {
        icon: 'code-compare',
        title: 'Compare',
        text: 'Reads both lockfiles, and ignores every line that only moved.',
      },
      {
        icon: 'scale-balanced',
        title: 'Weigh',
        text: 'Marks each change as a patch, a minor, a major, or something new.',
      },
      {
        icon: 'comment',
        title: 'Report',
        text: 'Returns plain data, or a comment ready for the pull request.',
      },
    ],
    config: {
      title: 'review.ts',
      language: 'ts',
      code: `import { diff } from 'driftdiff';

const changes = await diff('main', 'HEAD');
const majors = changes.filter(c => c.level === 'major');

if (majors.length > 0) {
  console.log(majors.map(c => c.name).join('\\n'));
}`,
    },
    releases: [
      {
        icon: 'circle-question',
        title: 'v1.1: who asked for it?',
        time: 'June 2026',
        text: 'Names the package that brought each new dependency in.',
      },
      {
        icon: 'seedling',
        title: 'v1.0: the first release',
        time: 'August 2025',
        text: 'Two lockfiles in, a short list out.',
      },
    ],
    role: 'Creator, maintainer',
    lesson:
      'Make it a library first and a command second. The command was easy to add, and the data was hard to take back out.',
  },
  {
    slug: 'snapwren',
    line: 'Screenshot tests for components, with diffs small enough to review.',
    story:
      'Screenshot tests you don’t learn to ignore. It compares one component at a time, so a change shows up as that component and nothing else.',
    language: 'TypeScript',
    kind: 'library',
    stars: 410,
    uses: { count: 7000, what: 'a week' },
    preview: 'shots',
    tags: ['TypeScript', 'Library', 'Testing', 'MIT'],
    install: 'npm install --save-dev snapwren',
    contributors: 7,
    since: 2025,
    problem:
      'Full-page screenshots fail for a blinking cursor. After the third false alarm people approve all of them, and then the real one goes through too.',
    steps: [
      {
        icon: 'camera',
        title: 'Shoot',
        text: 'Draws each component alone, with its fonts loaded and its motion off.',
      },
      {
        icon: 'eye',
        title: 'Compare',
        text: 'Counts the pixels a person would notice, not the ones that shimmer.',
      },
      {
        icon: 'check-double',
        title: 'Accept',
        text: 'Shows before and after side by side, and accepts one at a time.',
      },
    ],
    config: {
      title: 'button.test.tsx',
      language: 'tsx',
      code: `import { shoot } from 'snapwren';
import { Button } from './Button';

test('a primary button', async () => {
  const shot = await shoot(<Button color="primary">Save</Button>);
  expect(shot).toMatchLast({ tolerance: 0.001 });
});`,
    },
    releases: [
      {
        icon: 'moon',
        title: 'v0.9: light and dark in one test',
        time: 'October 2026',
        text: 'One call takes both, and a failure says which.',
      },
      {
        icon: 'seedling',
        title: 'v0.5: the first public release',
        time: 'November 2025',
        text: 'One component, one picture, one small diff.',
      },
    ],
    role: 'Creator, maintainer',
    lesson:
      'Don’t count pixels nobody can see. The strict version was correct, and nobody kept it switched on.',
  },
  {
    slug: 'lanternlog',
    line: 'A structured logger for Node. Archived now that the platform has its own.',
    story:
      'My first library that strangers used. Node can do this by itself now, so I put it away and wrote a guide for moving off it.',
    language: 'TypeScript',
    kind: 'library',
    stars: 1300,
    uses: { count: 3000, what: 'a week' },
    archived: 2025,
    preview: 'log',
    tags: ['TypeScript', 'Library', 'Logging', 'Archived'],
    install: 'npm install lanternlog',
    contributors: 44,
    since: 2018,
    problem:
      'Logs were sentences. You could read one and never search ten thousand, so finding a slow query meant guessing how somebody had worded it.',
    steps: [
      {
        icon: 'file-code',
        title: 'Structure',
        text: 'Writes each line as data, with a level, a message and your own fields.',
      },
      {
        icon: 'user-secret',
        title: 'Redact',
        text: 'Drops the fields you name before they’re written anywhere.',
      },
      {
        icon: 'terminal',
        title: 'Read',
        text: 'Prints the same data as something a person can read while they work.',
      },
    ],
    config: {
      title: 'log.ts',
      language: 'ts',
      code: `import { logger } from 'lanternlog';

export const log = logger({
  level: 'info',
  redact: ['password', 'token'],
});

log.warn('slow query', { ms: 412 });`,
    },
    releases: [
      {
        icon: 'box-archive',
        title: 'Archived, with a guide for leaving',
        time: 'June 2025',
        text: 'No more releases. The guide covers each option and what replaces it.',
      },
      {
        icon: 'shield-halved',
        title: 'v3.0: redaction',
        time: 'May 2021',
        text: 'Fields that never reach the log, by name.',
      },
      {
        icon: 'seedling',
        title: 'v1.0: the first release',
        time: 'August 2018',
        text: 'One function, five levels.',
      },
    ],
    role: 'Creator, former maintainer',
    lesson:
      'Plan the ending. Telling people a year ahead made archiving it the calmest release I’ve ever done.',
  },
];

export const projectAt = (slug: string | undefined) =>
  PROJECTS.find(project => project.slug === slug);

/** The project after this one, and the first after the last. */
export const nextProject = (project: Project) =>
  PROJECTS[(PROJECTS.indexOf(project) + 1) % PROJECTS.length];

/** `4200` as `4.2k`. */
export const short = (count: number) =>
  count < 1000 ? String(count) : `${Number((count / 1000).toFixed(1))}k`;

export const usesLine = ({ uses, archived }: Project) =>
  archived ? `Archived ${archived}` : `${short(uses.count)} ${uses.what}`;

/** A post's words, a piece at a time (composites/PostBody draws them). */
export type Piece =
  | { p: string }
  | { h: string; id: string }
  | { list: string[] }
  | { code: string; language: string; title: string }
  | { tip: string; title: string };

export type Topic = 'Build' | 'Open source' | 'Releases' | 'Editor' | 'Testing';

export const TOPICS: Topic[] = [
  'Build',
  'Open source',
  'Releases',
  'Editor',
  'Testing',
];

export interface Post {
  slug: string;
  title: string;
  /** `2026-11-28`. */
  date: string;
  minutes: number;
  topic: Topic;
  /** The first line, set larger. */
  lead: string;
  body: Piece[];
}

export const POSTS: Post[] = [
  {
    slug: 'your-ci-cache-is-lying-to-you',
    title: 'Your CI cache is lying to you',
    date: '2026-11-28',
    minutes: 9,
    topic: 'Build',
    lead: 'A cache that hits 90% of the time sounds great, until you find out the other 10% is every run that matters: the ones after a dependency changes.',
    body: [
      { h: 'What a hit rate hides', id: 'hides' },
      {
        p: 'Hit rate counts lookups, not minutes. A run that misses on the one package everything depends on rebuilds the world, and a dozen small hits around it don’t change that.',
      },
      {
        title: 'ci.log',
        language: 'bash',
        code: `cache: 412 hits, 38 misses (91.6%)
rebuilt: @app/core, then 211 dependents
wall time: 31m 04s`,
      },
      { h: 'Count minutes instead', id: 'minutes' },
      { p: 'Three numbers tell you more than the hit rate ever will:' },
      {
        list: [
          'Minutes saved per run, against a cold build.',
          'The slowest miss in each run, and what it rebuilt.',
          'How often the cache key changes when nothing that matters did.',
        ],
      },
      {
        title: 'Try this first',
        tip: 'Log the cache key’s inputs on every miss. Most surprise misses are a timestamp or an absolute path in the key.',
      },
      { h: 'Make misses cheap', id: 'cheap' },
      {
        p: 'Once you count minutes, the work picks itself: make the expensive misses rare, then make them cheap. Split the package everything depends on, so that changing a string in it doesn’t rebuild two hundred others.',
      },
      {
        p: 'We did that at one company over three weeks. The hit rate went down, and the median run went from 31 minutes to 9.',
      },
    ],
  },
  {
    slug: 'release-notes-are-a-product',
    title: 'Release notes are a product',
    date: '2026-10-14',
    minutes: 6,
    topic: 'Open source',
    lead: 'More people read your release notes than your README. They arrive with one question, and most notes never answer it.',
    body: [
      { h: 'The question is “do I have to do anything?”', id: 'question' },
      {
        p: 'Somebody upgrading wants to know whether it breaks them, and what to change if it does. Everything else is a bonus, so put that first and put it in one sentence.',
      },
      { h: 'Write for the person upgrading', id: 'upgrading' },
      {
        list: [
          'Say what they can do now, not what you did.',
          'Show the old line and the new line for anything that breaks.',
          'Leave out the refactor. Nobody upgrades for your refactor.',
        ],
      },
      { h: 'Let a tool draft it', id: 'draft' },
      {
        p: 'A tool can gather the changes, sort them and thank everyone by name. It can’t tell which one matters. Keep ten minutes for a person to move that one to the top.',
      },
      {
        title: 'A test that works',
        tip: 'Read only the first two lines out loud. If you still can’t tell whether to upgrade today, start again.',
      },
    ],
  },
  {
    slug: 'five-years-of-a-cli',
    title: 'What five years of maintaining a CLI taught me',
    date: '2026-08-30',
    minutes: 12,
    topic: 'Open source',
    lead: 'changelark turned five this year. Here’s what I’d tell the person who published it on a Tuesday night and went to bed.',
    body: [
      { h: 'Your errors are your interface', id: 'errors' },
      {
        p: 'People meet a command-line tool through what it says when something’s wrong. The best change I ever made was to print what I expected, what I got, and the command that fixes it.',
      },
      {
        title: 'before and after',
        language: 'bash',
        code: `# before
Error: ENOENT

# after
No changelark.config.ts here.
Run "npx changelark init" to make one.`,
      },
      { h: 'Every flag is forever', id: 'flags' },
      {
        p: 'A flag takes ten minutes to add and a major version to remove. I say no to most of them now, and I offer a hook instead.',
      },
      { h: 'Say no kindly, and quickly', id: 'no' },
      {
        p: 'A request that waits six months for a no feels like being ignored. A no the same week, with a reason, has never once started an argument.',
      },
      { h: 'Find your second maintainer early', id: 'second' },
      {
        p: 'I was the only person who could release for two years. The week I couldn’t, nothing shipped, and it turned out three people had been waiting to be asked.',
      },
    ],
  },
  {
    slug: 'content-addressed-caches',
    title: 'Content-addressed caches, drawn on a napkin',
    date: '2026-06-02',
    minutes: 8,
    topic: 'Build',
    lead: 'The whole idea fits on a napkin: name a thing after what’s in it, and you never have to ask whether it’s out of date.',
    body: [
      { h: 'Names that can’t go stale', id: 'names' },
      {
        p: 'Most caches are keyed on where a thing came from: a branch, a date, a build number. Two of those can hold the same bytes, and one of them can hold the wrong ones.',
      },
      {
        p: 'Hash the inputs and use the hash as the name. The same inputs give the same name, on any machine, on any day.',
      },
      {
        title: 'the napkin',
        language: 'bash',
        code: `inputs   src/ + package.json + node 24
hash     9f2c41
store    9f2c41 -> dist.tar`,
      },
      { h: 'What counts as an input', id: 'inputs' },
      {
        list: [
          'Every file the task reads.',
          'The flags and the variables it looks at.',
          'The version of the tool that runs it.',
        ],
      },
      { h: 'Where it gets hard', id: 'hard' },
      {
        p: 'The third one is what people forget. Upgrade a compiler without putting its version in the hash, and the cache will hand you the old compiler’s output with a straight face.',
      },
    ],
  },
  {
    slug: 'editor-extensions-without-the-pain',
    title: 'Editor extensions without the pain',
    date: '2026-03-19',
    minutes: 7,
    topic: 'Editor',
    lead: 'An editor extension runs in the one program your users have open all day. Slow it down by a tenth of a second and they’ll know by lunch.',
    body: [
      { h: 'Do nothing at startup', id: 'startup' },
      {
        p: 'Load when somebody opens a file you care about, not when the editor opens. Most of the slow extensions I’ve looked at were reading a config nobody had asked for yet.',
      },
      { h: 'Keep the logic out of the extension', id: 'logic' },
      {
        p: 'Put the work in a plain library with plain tests. The extension then only draws, and you can support a second editor without writing it twice.',
      },
      { h: 'Test it in the real editor, once', id: 'test' },
      {
        list: [
          'One test that opens the editor and checks that it loads.',
          'Everything else against the library, in milliseconds.',
        ],
      },
      {
        title: 'Worth an afternoon',
        tip: 'Turn off every extension but yours and time a cold start. Then turn yours off, and time it again.',
      },
    ],
  },
  {
    slug: 'boring-releases',
    title: 'The case for boring releases',
    date: '2025-12-07',
    minutes: 5,
    topic: 'Releases',
    lead: 'If a release needs a checklist, a call and somebody’s Friday, the problem isn’t the release. It’s how long you waited for it.',
    body: [
      { h: 'Small is what makes it safe', id: 'small' },
      {
        p: 'One change that goes wrong is a change you can name. Forty changes that go wrong is a night. Release after every merge, and the question of what broke answers itself.',
      },
      { h: 'Make the button do everything', id: 'button' },
      {
        list: [
          'Pick the version from the commits.',
          'Write the notes, tag it and publish it.',
          'Check that what was published actually installs.',
        ],
      },
      { h: 'Practice going back', id: 'back' },
      {
        p: 'Roll something back on a quiet Tuesday, on purpose. The first time you do it shouldn’t be the time you need it.',
      },
    ],
  },
  {
    slug: 'flaky-tests-are-a-queue',
    title: 'Flaky tests are a queue, not a mystery',
    date: '2025-09-22',
    minutes: 10,
    topic: 'Testing',
    lead: 'Nobody fixes flaky tests, because nobody knows which one to fix first. So count them.',
    body: [
      { h: 'Sort by minutes lost', id: 'sort' },
      {
        p: 'For each test that failed and then passed on a retry, add up the minutes people waited because of it. Three tests are usually most of the total.',
      },
      {
        title: 'flaky.txt',
        language: 'bash',
        code: `checkout.spec    212 min
search.spec       96 min
upload.spec       71 min
41 others         38 min`,
      },
      { h: 'Look for the usual causes', id: 'causes' },
      {
        list: [
          'It waits for a time, not for a thing.',
          'It shares a record with another test.',
          'It assumes an order nothing promises.',
        ],
      },
      { h: 'Take one a week', id: 'week' },
      {
        p: 'Fix the top one every week and delete the retry that hid it. In two months the list was short enough that a red run meant something again.',
      },
    ],
  },
];

export const postAt = (slug: string | undefined) =>
  POSTS.find(post => post.slug === slug);

/** `2026-11-28` as `Nov 28, 2026`. */
export function dayLine(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const all = (count: (project: Project) => number) =>
  PROJECTS.reduce((sum, project) => sum + count(project), 0);

export const FIGURES = [
  {
    icon: 'code-branch',
    value: '12 years',
    label: 'writing software for a living',
  },
  {
    icon: 'star',
    value: short(all(project => project.stars)),
    label: 'stars across my open source',
  },
  {
    icon: 'download',
    value: `${Math.round(all(({ uses }) => (uses.what === 'a week' ? uses.count : 0)) / 1000)}k`,
    label: 'downloads a week, all projects',
  },
  { icon: 'microphone', value: '40+', label: 'talks and workshops given' },
];

export const SERVICES = [
  {
    icon: 'gauge-high',
    title: 'Faster builds',
    text: 'I measure where the minutes go, then cache, split and parallelize until CI waits on your tests, not your tooling.',
  },
  {
    icon: 'tags',
    title: 'Calmer releases',
    text: 'Versioning, changelogs and release automation, so shipping is a button rather than an afternoon.',
  },
  {
    icon: 'wand-magic-sparkles',
    title: 'Tools people enjoy',
    text: 'Internal CLIs and editor extensions with good errors, good docs and nothing to memorize.',
  },
];

export const QUOTE = {
  quote:
    'Tamsin found eleven minutes of every CI run in a week, and wrote it all down so we could keep finding them after she left.',
  name: 'Joel Ambrose',
  role: 'Engineering manager, Quillwork',
};

export const JOBS = [
  {
    icon: 'briefcase',
    title: 'Staff engineer, developer experience, Quarrylight',
    time: '2023 to now',
    text: 'Build and release tooling for 140 engineers. Median CI time down from 22 minutes to 7.',
  },
  {
    icon: 'briefcase',
    title: 'Senior engineer, platform, Brindlework',
    time: '2019 to 2023',
    text: 'Wrote the internal CLI and the design system’s release pipeline, and started changelark.',
  },
  {
    icon: 'briefcase',
    title: 'Software engineer, Pebblewick Studio',
    time: '2014 to 2019',
    text: 'Web apps for clients, and the studio’s shared build setup.',
  },
  {
    icon: 'graduation-cap',
    title: 'BS in computer science',
    time: '2010 to 2014',
    text: 'Final project: a build cache for a university cluster, which is where this all started.',
  },
];

export const NOW = [
  { icon: 'hammer', text: 'Building changelark 4’s plugin system' },
  { icon: 'book-open', text: 'Reading about incremental computation' },
  { icon: 'person-hiking', text: 'Walking the coast path, a section a month' },
];

export const SKILLS = [
  { title: 'Languages', tags: ['TypeScript', 'Rust', 'Go', 'Shell'] },
  {
    title: 'Areas',
    tags: [
      'Build caching',
      'CI pipelines',
      'Release automation',
      'Editor extensions',
      'CLIs',
    ],
  },
];

export const TALKS = [
  { title: 'Your cache is a database', line: '2026, conference talk' },
  { title: 'Releases nobody notices', line: '2025, conference talk' },
  { title: 'Build a CLI in an afternoon', line: '2024, workshop' },
];

export const USES = [
  {
    icon: 'desktop',
    title: 'Desk',
    items: [
      ['Computer', 'A 14-inch laptop with 32 GB, docked most of the day'],
      ['Screen', 'One 27-inch 4K monitor, turned on its side for code review'],
      ['Keyboard', 'A 65% mechanical board with quiet linear switches'],
      ['Chair', 'Secondhand, very good, from an office that closed'],
    ],
  },
  {
    icon: 'code',
    title: 'Editor and terminal',
    items: [
      ['Editor', 'A modal editor, with fewer plugins every year'],
      ['Font', 'A monospace font with its ligatures turned off'],
      ['Terminal', 'A GPU-drawn terminal, split in three'],
      ['Shell', 'A short prompt: the folder, the branch and the exit code'],
    ],
  },
  {
    icon: 'toolbox',
    title: 'Every day',
    items: [
      ['Notes', 'Plain text files in a folder, synced'],
      ['Diagrams', 'A whiteboard app, then a photo of the real whiteboard'],
      ['Focus', 'A paper timer, 50 minutes on and 10 off'],
    ],
  },
];

export const SHORTCUTS = [
  { label: 'Find a file', keys: ['Ctrl', 'P'] },
  { label: 'Run the nearest test', keys: ['Ctrl', 'Shift', 'T'] },
  { label: 'Jump back', keys: ['Ctrl', 'O'] },
  { label: 'Rename a symbol', keys: ['F2'] },
  { label: 'Split the terminal', keys: ['Ctrl', 'Shift', '5'] },
];

export const SLOTS = [
  { when: 'February to April 2027', open: true },
  { when: 'May to July 2027', open: false },
];
