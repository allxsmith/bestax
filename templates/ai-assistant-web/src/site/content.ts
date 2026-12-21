// What the public site says. Every claim, person, price and date here is
// invented, as Skimstone is.
import type { SiteLink } from '../blocks/site-navbar';
import type { FooterColumn } from '../blocks/site-footer';
import type { Feature } from '../blocks/feature-grid';
import type { CompareGroup, Plan } from '../blocks/pricing';
import type { Question } from '../blocks/faq';

export const SIGN_IN = '/sign-in';
export const SIGN_UP = '/sign-up';
export const SUPPORT = 'mailto:help@skimstone.example';

export const TAGLINE =
  'An assistant that thinks out loud, works with your files and remembers only what you let it.';

export const NAV: SiteLink[] = [
  { label: 'What it does', to: '/features' },
  { label: 'Plans', to: '/pricing' },
  { label: 'Apps', to: '/apps' },
  { label: 'API', to: '/developers' },
  { label: 'Help', to: '/help' },
];

export const FOOTER: FooterColumn[] = [
  {
    title: 'Product',
    items: [...NAV.slice(0, 4), { label: 'Changelog', to: '/changelog' }],
  },
  {
    title: 'Company',
    items: [
      { label: 'Security and privacy', to: '/security' },
      { label: 'Help center', to: '/help' },
      { label: 'Terms and privacy', to: '/legal' },
      { label: 'Contact us', href: SUPPORT },
    ],
  },
  {
    title: 'Get the apps',
    items: [
      { label: 'For your computer', icon: 'laptop', to: '/apps' },
      { label: 'For your phone', icon: 'mobile-screen', to: '/apps' },
      { label: 'In your browser', icon: 'puzzle-piece', to: '/apps' },
    ],
  },
];

/* ------------------------------ Home ------------------------------ */

export const PROMPTS: { icon: string; label: string }[] = [
  { icon: 'suitcase-rolling', label: 'Plan a weekend away' },
  { icon: 'table', label: 'Explain my spreadsheet' },
  { icon: 'envelope', label: 'Draft a tricky reply' },
  { icon: 'code', label: 'Fix my formula' },
];

export const FEATURES: Feature[] = [
  {
    icon: 'brain',
    title: 'Thinking you can read',
    text: 'Every reply shows how it got there. Open the thinking to check it, or leave it folded.',
  },
  {
    icon: 'paperclip',
    title: 'Your files and images',
    text: 'Drop in a spreadsheet, a PDF or a photo. Get back tables, charts and images you can download.',
  },
  {
    icon: 'bookmark',
    title: 'Memory you control',
    text: 'It remembers what you tell it to, shows you the list, and forgets anything with one click.',
  },
  {
    icon: 'folder-open',
    title: 'Projects',
    text: 'Group chats with their own files and instructions, so a project starts where you left it.',
  },
  {
    icon: 'microphone',
    title: 'Talk instead of type',
    text: 'Speak your question and watch the words appear, then send it when it reads right.',
  },
  {
    icon: 'link',
    title: 'Share a chat',
    text: 'Send a read-only link to a conversation as it was, and stop sharing whenever you like.',
  },
];

export const THINKING_POINTS = [
  'Shown on every model and every plan',
  'Kept with the chat, and in shared links if you choose',
  'Holds still if your device asks for less motion',
];

export const THINKING_TEXT = `The loaf spreads and the top tears in big holes. That pattern fits over-proofing more than a weak starter.

I should still ask about the kitchen's temperature, since a warm room speeds everything up.`;

/** The figures under the home page's hero. */
export const FIGURES: {
  label: string;
  value: number;
  format?: Intl.NumberFormatOptions;
  description: string;
}[] = [
  {
    label: 'People each week',
    value: 48200,
    description: 'asking at least one question',
  },
  {
    label: 'Files read a day',
    value: 121000,
    description: 'spreadsheets, PDFs and photos',
  },
  {
    label: 'To the first word',
    value: 0.8,
    format: { style: 'unit', unit: 'second', unitDisplay: 'short' },
    description: 'median, on Ripple',
  },
  {
    label: 'Replies with thinking',
    value: 1,
    format: { style: 'percent' },
    description: 'on every model and plan',
  },
];

export interface SiteQuote {
  quote: string;
  name: string;
  role: string;
  stars: number;
}

export const QUOTES: SiteQuote[] = [
  {
    quote:
      'I can see why it suggested what it did, so I trust it with the boring parts of my week.',
    name: 'Ines Valdecasas',
    role: 'Freelance translator',
    stars: 5,
  },
  {
    quote:
      'Our team keeps one project per client. New hires open it and have every brief and decision.',
    name: 'Omari Lindholm',
    role: 'Studio lead, Fernway Design',
    stars: 5,
  },
  {
    quote:
      'I upload the club’s accounts as a spreadsheet and get the treasurer’s report back in a minute.',
    name: 'Beatrix Nwosu',
    role: 'Treasurer, Harrowby Rowing Club',
    stars: 5,
  },
  {
    quote:
      'It told me it had saved my dietary notes, and I could see the list. Nothing happens behind my back.',
    name: 'Tavish Okonjo',
    role: 'Home cook',
    stars: 4,
  },
  {
    quote:
      'I dictate site notes on the walk back to the van and they are a tidy report by the time I sit down.',
    name: 'Marisol Etxeberria',
    role: 'Building surveyor',
    stars: 5,
  },
];

/* ---------------------------- Features ---------------------------- */

export interface FeatureRow {
  id: 'files' | 'memory' | 'projects' | 'voice';
  icon: string;
  eyebrow: string;
  title: string;
  text: string;
  points: string[];
}

export const ROWS: FeatureRow[] = [
  {
    id: 'files',
    icon: 'paperclip',
    eyebrow: 'Files and images',
    title: 'Bring your files. Get real things back.',
    text: 'Spreadsheets, PDFs, slides and photos go in. Tables, charts, images and documents come out, ready to download.',
    points: [
      'Up to 20 files a chat on Plus',
      'Images it draws, with a download button',
      'Tables you can copy straight into a sheet',
    ],
  },
  {
    id: 'memory',
    icon: 'bookmark',
    eyebrow: 'Memory',
    title: 'It remembers what you ask it to',
    text: 'Tell Skimstone what matters once, and every new chat starts with it. See the whole list, edit it, or switch memory off.',
    points: [
      'A note when it saves something',
      'Edit or forget any memory',
      'Temporary chats leave nothing behind',
    ],
  },
  {
    id: 'projects',
    icon: 'folder-open',
    eyebrow: 'Projects',
    title: 'Keep a project’s chats together',
    text: 'A project holds its chats, its files and instructions that every chat in it follows. Share it with your team on Team.',
    points: [
      'Instructions every chat follows',
      'Files every chat can read',
      'Shared with your workspace on Team',
    ],
  },
  {
    id: 'voice',
    icon: 'microphone',
    eyebrow: 'Voice',
    title: 'Say it instead',
    text: 'Press the microphone and talk. Your words appear as you speak, so you can fix a word before you send.',
    points: [
      'Works in the browser, nothing to install',
      'Stop, edit, then send',
      'Your voice is turned to text and not kept',
    ],
  },
];

export const MEMORIES = [
  'Prefers metric units and 24-hour times',
  'Writes for a team of five designers',
  'Vegetarian, cooks for two',
];

/** How long each model takes on three kinds of question, in seconds. */
export const THINK_TIMES = [
  { task: 'A quick fact', ripple: 1, current: 2, headwater: 6 },
  { task: 'A page of writing', ripple: 4, current: 7, headwater: 14 },
  { task: 'A hard problem', ripple: 6, current: 12, headwater: 38 },
];

/* ----------------------------- Pricing ---------------------------- */

export const PLANS: Plan[] = [
  {
    name: 'Free',
    icon: 'seedling',
    price: 0,
    unit: 'forever',
    note: 'No card needed',
    blurb: 'To try it out and for light use.',
    features: [
      'Ripple and Current',
      '30 messages every 5 hours',
      '3 files a chat',
      'Memory and shared chats',
    ],
  },
  {
    name: 'Plus',
    icon: 'star',
    price: 18,
    blurb: 'For people who use it every day.',
    features: [
      'Everything in Free',
      'Headwater, 40 every 5 hours',
      '150 Current messages every 5 hours',
      '20 files a chat, projects, voice',
    ],
    popular: true,
  },
  {
    name: 'Pro',
    icon: 'bolt',
    price: 40,
    blurb: 'For heavy, long, hard work.',
    features: [
      'Everything in Plus',
      '5× the messages of Plus',
      'Longest thinking on Headwater',
      'Early features',
    ],
  },
  {
    name: 'Team',
    icon: 'users',
    price: 25,
    unit: '/ seat / month',
    blurb: 'For teams of 2 to 150.',
    features: [
      'Plus for every seat',
      'Shared projects',
      'Admin, roles and seats',
      'Single sign-on',
    ],
  },
];

export const COMPARE: CompareGroup[] = [
  {
    icon: 'gauge',
    title: 'Models and limits',
    rows: [
      { label: 'Ripple and Current', values: [true, true, true, true] },
      {
        label: 'Headwater',
        values: [false, '40 / 5 h', '200 / 5 h', '40 / 5 h'],
      },
      {
        label: 'Current messages',
        values: ['30 / 5 h', '150 / 5 h', '750 / 5 h', '150 / 5 h'],
      },
      { label: 'Files a chat', values: ['3', '20', '50', '20'] },
    ],
  },
  {
    icon: 'layer-group',
    title: 'Features',
    rows: [
      { label: 'Thinking shown', values: [true, true, true, true] },
      { label: 'Memory and instructions', values: [true, true, true, true] },
      { label: 'Projects', values: [false, true, true, 'Shared'] },
      { label: 'Voice input', values: [false, true, true, true] },
    ],
  },
  {
    icon: 'shield-halved',
    title: 'Admin and security',
    rows: [
      { label: 'Roles and seats', values: [false, false, false, true] },
      { label: 'Single sign-on', values: [false, false, false, true] },
      { label: 'Retention controls', values: [false, false, false, true] },
    ],
  },
];

export const PLAN_QUESTIONS: Question[] = [
  {
    question: 'What is a message cap?',
    answer:
      'Each model allows a number of messages every 5 hours. When you reach it, switch to another model or wait for it to refill. The app shows when.',
  },
  {
    question: 'Can I change plans later?',
    answer:
      'Yes, up or down at any time. Going up starts now; going down starts at your next renewal.',
  },
  {
    question: 'Do you train on my chats?',
    answer:
      'Not unless you switch it on in Settings. Team and Enterprise chats are never used.',
  },
  {
    question: 'How do I cancel?',
    answer:
      'Settings, then Billing, then Cancel plan. You keep your plan until the period ends.',
  },
];

/* ------------------------------ Apps ------------------------------ */

export interface AppKind {
  id: 'computer' | 'phone' | 'browser';
  icon: string;
  title: string;
  text: string;
  action: string;
  steps: { label: string; text: string }[];
  facts: { label: string; value: string }[];
}

export const APPS: AppKind[] = [
  {
    id: 'computer',
    icon: 'laptop',
    title: 'For your computer',
    text: 'A window of its own, with a shortcut that opens it over whatever you’re doing.',
    action: 'Download for your computer',
    steps: [
      {
        label: 'Download',
        text: 'Sign in and pick the download for your computer.',
      },
      {
        label: 'Open it',
        text: 'Open the file you downloaded and follow its two screens.',
      },
      {
        label: 'Sign in',
        text: 'Your chats, projects and memory are there when you do.',
      },
    ],
    facts: [
      { label: 'Size', value: '84 MB' },
      { label: 'Updates', value: 'By itself, when you close it' },
      {
        label: 'Works offline',
        value: 'Reads old chats; answers need a connection',
      },
    ],
  },
  {
    id: 'phone',
    icon: 'mobile-screen',
    title: 'For your phone',
    text: 'Talk to it on a walk, snap a photo of a page, pick up a chat you started at your desk.',
    action: 'Get the phone app',
    steps: [
      {
        label: 'Find it',
        text: 'Search your phone’s app store for Skimstone, or scan the code from your computer.',
      },
      {
        label: 'Install',
        text: 'It asks for the microphone and camera only when you first use them.',
      },
      {
        label: 'Sign in',
        text: 'Use the same account, and the chat you left at your desk is on top.',
      },
    ],
    facts: [
      { label: 'Size', value: '46 MB' },
      { label: 'Updates', value: 'Through your phone’s app store' },
      { label: 'Works offline', value: 'Keeps your draft until you’re back' },
    ],
  },
  {
    id: 'browser',
    icon: 'puzzle-piece',
    title: 'In your browser',
    text: 'Ask about the page you’re reading, or select text and rewrite it in place.',
    action: 'Add to your browser',
    steps: [
      {
        label: 'Add it',
        text: 'Add the extension from your browser’s own extension gallery.',
      },
      {
        label: 'Pin it',
        text: 'Pin the pebble to your toolbar so it’s one click away.',
      },
      {
        label: 'Ask',
        text: 'Open it on any page. It reads the page only when you ask.',
      },
    ],
    facts: [
      { label: 'Size', value: '2 MB' },
      { label: 'Updates', value: 'With your browser' },
      { label: 'Reads a page', value: 'Only when you ask it to' },
    ],
  },
];

export const IN_STEP: { icon: string; text: string }[] = [
  { icon: 'rotate', text: 'Chats and projects sync the moment you send' },
  { icon: 'bookmark', text: 'One memory, the same on every device' },
  { icon: 'bell', text: 'A quiet note when a long answer finishes' },
];

/* --------------------------- Developers --------------------------- */

export const API_SAMPLES: {
  label: string;
  language: string;
  title: string;
  code: string;
}[] = [
  {
    label: 'JavaScript',
    language: 'javascript',
    title: 'reply.js',
    code: `const reply = await fetch('https://api.skimstone.example/v1/replies', {
  method: 'POST',
  headers: {
    authorization: \`Bearer \${process.env.SKIMSTONE_KEY}\`,
    'content-type': 'application/json',
  },
  body: JSON.stringify({
    model: 'current',
    thinking: 'show',
    messages: [{ role: 'user', content: 'Sum up this week in three lines' }],
  }),
});`,
  },
  {
    label: 'Python',
    language: 'python',
    title: 'reply.py',
    code: `import os, requests

reply = requests.post(
    "https://api.skimstone.example/v1/replies",
    headers={"authorization": f"Bearer {os.environ['SKIMSTONE_KEY']}"},
    json={
        "model": "current",
        "thinking": "show",
        "messages": [{"role": "user", "content": "Sum up this week in three lines"}],
    },
)`,
  },
  {
    label: 'Shell',
    language: 'bash',
    title: 'reply.sh',
    code: `curl https://api.skimstone.example/v1/replies \\
  -H "authorization: Bearer $SKIMSTONE_KEY" \\
  -H "content-type: application/json" \\
  -d '{
    "model": "current",
    "thinking": "show",
    "messages": [{"role": "user", "content": "Sum up this week in three lines"}]
  }'`,
  },
];

export const API_INSTALL = 'npm install skimstone';

export const API_POINTS: { icon: string; title: string; text: string }[] = [
  {
    icon: 'brain',
    title: 'Thinking as its own stream',
    text: 'Show it, fold it or leave it out.',
  },
  {
    icon: 'paperclip',
    title: 'Files and images',
    text: 'Upload once, refer to them by id.',
  },
  {
    icon: 'shield-halved',
    title: 'Keys per project',
    text: 'Spend limits and a log for each key.',
  },
];

/** Dollars per million tokens. */
export const API_PRICES = [
  {
    model: 'Ripple',
    best: 'Short, fast replies',
    input: 0.4,
    output: 1.6,
    context: '128k',
  },
  {
    model: 'Current',
    best: 'Everyday work',
    input: 2,
    output: 8,
    context: '256k',
  },
  {
    model: 'Headwater',
    best: 'Hard problems',
    input: 9,
    output: 36,
    context: '256k',
  },
];

/** Seconds to the first word of a reply, the median of each day. */
export const API_LATENCY = [
  { day: 'Mon', ripple: 0.42, current: 0.71, headwater: 1.52 },
  { day: 'Tue', ripple: 0.4, current: 0.69, headwater: 1.48 },
  { day: 'Wed', ripple: 0.45, current: 0.74, headwater: 1.61 },
  { day: 'Thu', ripple: 0.41, current: 0.7, headwater: 1.5 },
  { day: 'Fri', ripple: 0.44, current: 0.76, headwater: 1.66 },
  { day: 'Sat', ripple: 0.38, current: 0.66, headwater: 1.41 },
  { day: 'Sun', ripple: 0.37, current: 0.65, headwater: 1.39 },
];

/* ------------------------------ Help ------------------------------ */

export interface HelpTopic {
  id: string;
  icon: string;
  title: string;
  text: string;
  count: number;
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'start',
    icon: 'rocket',
    title: 'Getting started',
    text: 'Your first chat, models and the thinking',
    count: 12,
  },
  {
    id: 'billing',
    icon: 'credit-card',
    title: 'Plans and billing',
    text: 'Caps, upgrades, invoices and refunds',
    count: 9,
  },
  {
    id: 'memory',
    icon: 'bookmark',
    title: 'Memory and privacy',
    text: 'What it keeps and how to clear it',
    count: 7,
  },
  {
    id: 'files',
    icon: 'paperclip',
    title: 'Files and images',
    text: 'What it reads, sizes and downloads',
    count: 8,
  },
  {
    id: 'teams',
    icon: 'users',
    title: 'Teams',
    text: 'Seats, roles, shared projects, sign-on',
    count: 11,
  },
  {
    id: 'api',
    icon: 'code',
    title: 'API',
    text: 'Keys, limits, streaming and errors',
    count: 14,
  },
];

export interface HelpArticle {
  id: string;
  topic: string;
  title: string;
  body: string[];
  steps?: string[];
}

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'cap',
    topic: 'billing',
    title: 'Why did I hit a message cap?',
    body: [
      'Each model allows a number of messages every 5 hours, and the number depends on your plan. The notice above the message box says when the cap refills.',
      'While you wait, switch to another model from the picker beside the message box. Your chat carries on with it.',
    ],
  },
  {
    id: 'thinking',
    topic: 'start',
    title: 'Reading, hiding and sharing the thinking',
    body: [
      'The thinking streams in above each reply and folds away when the answer starts. Select the "Thought for" line to open it again.',
    ],
    steps: [
      'Open Settings, then General.',
      'Turn "Keep thinking open" on to leave it unfolded.',
      'When you share a chat, tick "Include the thinking" to send it too.',
    ],
  },
  {
    id: 'forget',
    topic: 'memory',
    title: 'Turn memory off, or forget one thing',
    body: [
      'Memory holds short notes Skimstone saved because you asked it to, or because you told it something about yourself.',
    ],
    steps: [
      'Open Settings, then Memory.',
      'Select the bin beside a note to forget it.',
      'Turn "Remember things" off to stop saving new ones.',
    ],
  },
  {
    id: 'move',
    topic: 'start',
    title: 'Move a chat into a project',
    body: [
      'Open the chat’s menu in the sidebar and choose "Move to project". The chat keeps its messages and starts following the project’s instructions.',
    ],
  },
  {
    id: 'seats',
    topic: 'teams',
    title: 'Add or remove seats on Team',
    body: [
      'An admin changes seats from Settings, then Billing. A new seat is charged for the rest of the month, and a removed one stops at the next renewal.',
    ],
  },
  {
    id: 'sizes',
    topic: 'files',
    title: 'Which files can it read, and how big?',
    body: [
      'Spreadsheets, PDFs, slides, text and images, up to 30 MB each. A spreadsheet is read whole, however many rows it has.',
    ],
  },
  {
    id: 'keys',
    topic: 'api',
    title: 'Make, limit and revoke an API key',
    body: [
      'Keys belong to a project. Give each one a spend limit, and revoke it from the same page when you no longer need it.',
    ],
  },
  {
    id: 'invoice',
    topic: 'billing',
    title: 'Find an invoice or a receipt',
    body: [
      'Settings, then Billing, lists every payment with a receipt you can download.',
    ],
  },
];

/* ---------------------------- Changelog --------------------------- */

export type ChangeKind = 'New' | 'Improved' | 'Fixed';

export interface Change {
  date: string;
  dateTime: string;
  title: string;
  kind: ChangeKind;
  text: string;
  points: string[];
}

export const CHANGES: Change[] = [
  {
    date: 'Dec 15, 2026',
    dateTime: '2026-12-15',
    title: 'Thinking you can read',
    kind: 'New',
    text: 'Every reply now shows its thinking above the answer, folded once the answer starts.',
    points: [
      'Open it again with one click',
      'Included in shared links if you choose',
      'Holds still when your device asks for less motion',
    ],
  },
  {
    date: 'Dec 2, 2026',
    dateTime: '2026-12-02',
    title: 'Headwater',
    kind: 'New',
    text: 'Our deepest model, for problems that need a long think. On Plus, Pro and Team.',
    points: ['40 messages every 5 hours on Plus', 'Longest thinking on Pro'],
  },
  {
    date: 'Nov 20, 2026',
    dateTime: '2026-11-20',
    title: 'Projects take instructions',
    kind: 'Improved',
    text: 'A project’s instructions now apply to every chat in it, including old ones.',
    points: [],
  },
  {
    date: 'Nov 6, 2026',
    dateTime: '2026-11-06',
    title: 'Long spreadsheets',
    kind: 'Fixed',
    text: 'Spreadsheets with more than 10,000 rows no longer stop partway through.',
    points: [],
  },
  {
    date: 'Oct 22, 2026',
    dateTime: '2026-10-22',
    title: 'Voice input',
    kind: 'New',
    text: 'Press the microphone and talk. Your words appear as you speak.',
    points: [
      'On Plus, Pro and Team',
      'Your voice is turned to text and not kept',
    ],
  },
  {
    date: 'Oct 8, 2026',
    dateTime: '2026-10-08',
    title: 'Faster first word on Ripple',
    kind: 'Improved',
    text: 'Ripple now starts answering in under half a second for most questions.',
    points: [],
  },
  {
    date: 'Sep 24, 2026',
    dateTime: '2026-09-24',
    title: 'Shared links',
    kind: 'New',
    text: 'Send a read-only link to a chat as it was, and stop sharing whenever you like.',
    points: [],
  },
  {
    date: 'Sep 9, 2026',
    dateTime: '2026-09-09',
    title: 'Copying tables',
    kind: 'Fixed',
    text: 'A copied table now pastes into a sheet with its columns in place.',
    points: [],
  },
];

/* ---------------------------- Security ---------------------------- */

export const SECURITY_CARDS: Feature[] = [
  {
    icon: 'user-lock',
    title: 'Your chats stay yours',
    text: 'We don’t train on your chats unless you switch it on. Team and Enterprise chats are never used.',
  },
  {
    icon: 'lock',
    title: 'Encrypted everywhere',
    text: 'In transit and at rest, with keys we rotate on a schedule.',
  },
  {
    icon: 'clock-rotate-left',
    title: 'You choose how long',
    text: 'Keep chats until you delete them, or for 30 or 90 days.',
  },
  {
    icon: 'file-export',
    title: 'Take it with you',
    text: 'Export every chat, project and memory as one file, any time.',
  },
  {
    icon: 'user-shield',
    title: 'Admin controls on Team',
    text: 'Roles, single sign-on, retention and an audit log.',
  },
  {
    icon: 'bug',
    title: 'Found a problem?',
    text: 'Write to security@skimstone.example. We answer within two days.',
  },
];

export const KEPT: {
  what: string;
  icon: string;
  why: string;
  howLong: string;
  tip: string;
}[] = [
  {
    what: 'Chats and files',
    icon: 'comments',
    why: 'So you can come back to them',
    howLong: 'Until you delete them',
    tip: 'Or 30 or 90 days, if you set a limit in Settings',
  },
  {
    what: 'Memory',
    icon: 'bookmark',
    why: 'So new chats start with it',
    howLong: 'Until you forget it',
    tip: 'Each note has its own bin in Settings, under Memory',
  },
  {
    what: 'Voice',
    icon: 'microphone',
    why: 'Turned to text, then dropped',
    howLong: 'Not kept',
    tip: 'The sound never leaves the page that hears it',
  },
  {
    what: 'Billing details',
    icon: 'credit-card',
    why: 'To charge your plan',
    howLong: 'As the law asks',
    tip: 'Held by our payment processor, never on our servers',
  },
];

/** Each week's uptime, in percent, and median time to the first word, in seconds. */
export const UPTIME = [
  { week: 'Sep 28', uptime: 99.98, response: 0.74 },
  { week: 'Oct 5', uptime: 99.99, response: 0.72 },
  { week: 'Oct 12', uptime: 99.97, response: 0.75 },
  { week: 'Oct 19', uptime: 100, response: 0.71 },
  { week: 'Oct 26', uptime: 99.99, response: 0.7 },
  { week: 'Nov 2', uptime: 99.91, response: 0.83 },
  { week: 'Nov 9', uptime: 99.99, response: 0.72 },
  { week: 'Nov 16', uptime: 100, response: 0.69 },
  { week: 'Nov 23', uptime: 99.98, response: 0.7 },
  { week: 'Nov 30', uptime: 99.99, response: 0.68 },
  { week: 'Dec 7', uptime: 100, response: 0.69 },
  { week: 'Dec 14', uptime: 99.99, response: 0.67 },
];

/* ------------------------------ Legal ----------------------------- */

export interface LegalDoc {
  id: string;
  title: string;
  updated: string;
  sections: { id: string; title: string; text: string; list?: string[] }[];
}

export const LEGAL: LegalDoc[] = [
  {
    id: 'terms',
    title: 'Terms of use',
    updated: 'December 1, 2026',
    sections: [
      {
        id: 'who-we-are',
        title: 'Who we are',
        text: 'Skimstone Labs makes Skimstone, an assistant you use on the web, on your computer and on your phone. These terms are the agreement between you and us.',
      },
      {
        id: 'your-account',
        title: 'Your account',
        text: 'You need to be 16 or older. Keep your sign-in safe, and tell us if you think someone else has used your account.',
      },
      {
        id: 'using-skimstone',
        title: 'Using Skimstone',
        text: 'Use Skimstone for lawful things. Check what it writes before you rely on it: it can be wrong, even when it sounds sure.',
      },
      {
        id: 'what-you-own',
        title: 'What you own',
        text: 'What you put in is yours, and so is what it writes for you. You give us only the rights we need to run the service for you.',
      },
      {
        id: 'paying',
        title: 'Paying for a plan',
        text: 'A paid plan renews each month or year until you cancel. Prices are shown before you pay, and a change to them is announced a month ahead.',
      },
      {
        id: 'ending',
        title: 'Ending your account',
        text: 'You can delete your account at any time from Settings. We may close an account that breaks these terms, after telling you why.',
      },
      {
        id: 'changes',
        title: 'Changes to these terms',
        text: 'When we change these terms we say so in the app and by email, at least two weeks before the change applies.',
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy policy',
    updated: 'December 1, 2026',
    sections: [
      {
        id: 'what-we-collect',
        title: 'What we collect',
        text: 'Your account details, the chats and files you give Skimstone, and a little about how the app is used, such as which pages are opened.',
      },
      {
        id: 'how-we-use-it',
        title: 'How we use it',
        text: 'To answer you, to keep the service running and safe, and to bill a paid plan. We don’t sell it, and we don’t train on your chats unless you switch that on.',
      },
      {
        id: 'who-sees-it',
        title: 'Who sees it',
        text: 'The companies that host and bill for us, under contract, and no one else unless the law requires it.',
      },
      {
        id: 'your-choices',
        title: 'Your choices',
        text: 'You can do each of these from Settings, without asking us:',
        list: [
          'Export every chat, project and memory as one file.',
          'Set how long chats are kept.',
          'Forget a memory, or switch memory off.',
          'Delete your account and everything in it.',
        ],
      },
    ],
  },
  {
    id: 'use',
    title: 'Acceptable use',
    updated: 'November 12, 2026',
    sections: [
      {
        id: 'the-short-version',
        title: 'The short version',
        text: 'Use Skimstone as you would want a careful colleague to. The rules below say where that stops.',
      },
      {
        id: 'not-allowed',
        title: 'What is not allowed',
        text: 'Do not use Skimstone to:',
        list: [
          'Break the law, or help someone else to.',
          'Harm, harass or deceive another person.',
          'Pass off what it writes as a named person’s own words.',
          'Get around a cap by sharing an account or automating the app.',
        ],
      },
      {
        id: 'if-we-act',
        title: 'If we act',
        text: 'We tell you what we saw and what we did, and you can ask a person to look again.',
      },
    ],
  },
];
