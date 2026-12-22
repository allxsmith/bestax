// What Slatewing's demo starts with: an invented studio's projects, the
// models it offers, the four starting points of a new chat, and the chats
// already in the list, each with its history. Every name, file and line of
// code is made up.
import type {
  DemoAction,
  DemoPrompt,
  DemoReply,
  DemoTurn,
} from '../blocks/chat-demo';
import type { ProjectColor } from '../blocks/chat-sidebar';
import {
  BACKOFF,
  BADGE,
  CSV_TEST,
  GROUP_AFTER,
  GROUP_BEFORE,
  METER,
  METER_TEST,
  SEND_AFTER,
  SEND_BEFORE,
  TABLE_FIX,
  TOTALS_AFTER,
  TOTALS_BEFORE,
} from './code.ts';
import { fileChange, steps } from './parts.ts';

export const WORKSPACE = {
  name: 'Quillwren Studio',
  detail: 'Team · 3 projects',
};

export type ProjectId = 'orders' | 'web' | 'ui';

export interface Project {
  id: ProjectId;
  name: string;
  icon: string;
  color: ProjectColor;
  /** How many files Slatewing can read in it, for the new chat's line. */
  files: number;
}

export const PROJECTS: Project[] = [
  {
    id: 'orders',
    name: 'orders-service',
    icon: 'box',
    color: 'success',
    files: 214,
  },
  {
    id: 'web',
    name: 'web-dashboard',
    icon: 'chart-line',
    color: 'primary',
    files: 386,
  },
  { id: 'ui', name: 'ui-kit', icon: 'shapes', color: 'warning', files: 142 },
];

/** A model the picker offers: invented, each answering from the same script. */
export interface Model {
  id: string;
  name: string;
  icon: string;
  line: string;
  tag?: string;
}

export const MODELS: Model[] = [
  {
    id: 'kestrel',
    name: 'Kestrel',
    icon: 'bolt',
    line: 'Quick answers and small edits',
    tag: 'Fastest',
  },
  {
    id: 'heron',
    name: 'Heron',
    icon: 'feather',
    line: 'Balanced for everyday coding',
  },
  {
    id: 'condor',
    name: 'Condor',
    icon: 'mountain',
    line: 'Big refactors and hard bugs, slower',
    tag: 'Deepest',
  },
];

/**
 * The team's own endpoint: in an app, a server route of yours that calls a
 * model. The demo sends nothing anywhere, so it answers from the script too.
 */
export const ENDPOINT: Model = {
  id: 'gateway',
  name: 'Team gateway',
  icon: 'server',
  line: "Quillwren's own server route",
};

export const DEFAULT_MODEL = 'heron';

// ---- Actions: commands a reply waits on a yes to run --------------------

const sandbox = (project: string, changes: string) => [
  { label: 'Runs in', value: `A sandbox copy of ${project}` },
  { label: 'Changes', value: changes },
];

export const RUN_WEBHOOK_TESTS: DemoAction = {
  tool: 'run_webhook_tests',
  title: 'Run a command',
  icon: 'terminal',
  fields: sandbox(
    'orders-service',
    'Nothing. It reads files and runs the 9 webhook tests.'
  ),
  body: 'pnpm test src/webhooks',
  confirm: 'Run it',
  doneNote:
    'Ran pnpm test src/webhooks in the sandbox. In this demo, nothing really ran.',
  refusedNote: 'Not run. You said no, so nothing ran.',
  done: 'All **9 webhook tests pass**, including the two new ones: a 503 retries and then succeeds, and a 404 gives up at once.',
  refused:
    "Okay, I haven't run anything. The change is in the panel for you to try yourself.",
};

export const RUN_CSV_TESTS: DemoAction = {
  tool: 'run_csv_tests',
  title: 'Run a command',
  icon: 'terminal',
  fields: sandbox(
    'orders-service',
    'Nothing. It reads files and runs the 3 new tests.'
  ),
  body: 'pnpm test src/csv',
  confirm: 'Run it',
  doneNote:
    'Ran pnpm test src/csv in the sandbox. In this demo, nothing really ran.',
  refusedNote: 'Not run. You said no, so nothing ran.',
  done: 'All **3 tests pass**. The quoted comma was the case `parseCsv` already got right; the doubled quote is the one worth keeping an eye on.',
  refused:
    "Okay, I haven't run anything. The tests are in the panel when you want them.",
};

/**
 * The commands that change no file. Under "Ask for changes only" these run
 * without asking, and every other command still asks. A command missing
 * from here asks, so a new one that writes is safe until it's listed.
 */
export const READ_ONLY_TOOLS: ReadonlySet<string> = new Set([
  RUN_WEBHOOK_TESTS.tool,
  RUN_CSV_TESTS.tool,
]);

// ---- A new chat's starting points ----------------------------------------

/** A starting point: its card's icon, title and line, and what it asks. */
export interface Starter {
  icon: string;
  color: ProjectColor;
  title: string;
  line: string;
  prompt: DemoPrompt;
}

export const STARTERS: Starter[] = [
  {
    icon: 'wand-magic-sparkles',
    color: 'primary',
    title: 'Refactor a function',
    line: 'Paste it and say what bothers you',
    prompt: {
      icon: 'wand-magic-sparkles',
      prompt: 'Refactor sumOrderTotals so it reads more clearly',
      reply: {
        parts: [
          steps('Read 1 file, ran 6 tests', 7, [
            ['Read', 'Reading', 'src/orders/totals.ts'],
            ['Ran', 'Running', 'pnpm test totals (6 passed)'],
          ]),
          {
            text: "The loop does two jobs at once: it skips cancelled orders and it adds up the rest. Splitting them makes each one plain:\n\n```ts\nexport function sumOrderTotals(orders: Order[]) {\n  const counted = orders.filter(order => order.status !== 'cancelled');\n  return {\n    total: counted.reduce((sum, order) => sum + order.totalCents, 0),\n    count: counted.length,\n  };\n}\n```",
          },
          fileChange({
            path: 'src/orders/totals.ts',
            language: 'ts',
            versions: [TOTALS_BEFORE, TOTALS_AFTER],
          }),
          {
            text: 'It gives the same totals for every order, and the 6 tests in `totals` still pass.',
          },
        ],
      },
    },
  },
  {
    icon: 'bug',
    color: 'danger',
    title: 'Explain an error',
    line: 'Paste the message and the stack trace',
    prompt: {
      icon: 'bug',
      prompt:
        "Explain this error: TypeError: Cannot read properties of undefined (reading 'map')",
      reply: {
        parts: [
          steps('Searched 2 files', 4, [
            ['Searched for', 'Searching for', '.map( on data that loads'],
            ['Read', 'Reading', 'src/components/OrdersTable.tsx'],
          ]),
          {
            text: "Something called `.map` on a value that was `undefined` at the time. It's almost always data that hasn't arrived yet: the first render runs before the request comes back.\n\n### Where to look\n\n1. Find the `.map` the stack trace names, and the variable in front of it.\n2. See where that variable comes from: a hook that fetches, a prop, or a field of a response.\n3. Render something else until it's there:\n\n```tsx\nif (!data) return <TableSkeleton rows={8} />;\nreturn data.orders.map(order => <OrderRow key={order.id} order={order} />);\n```\n\nIf it only fails sometimes, check whether the API leaves the field out when the list is empty. Then `data.orders ?? []` is the fix.",
          },
        ],
      },
    },
  },
  {
    icon: 'cubes',
    color: 'success',
    title: 'Draft a component',
    line: 'Describe it, then watch the preview',
    prompt: {
      icon: 'cubes',
      prompt: "Draft a StatusBadge for an order's status",
      reply: {
        parts: [
          steps('Read 3 files', 5, [
            ['Read', 'Reading', 'src/orders/types.ts'],
            ['Read', 'Reading', 'src/components/Tag.stories.tsx'],
            ['Read', 'Reading', 'src/theme.ts'],
          ]),
          {
            text: "Here's `StatusBadge`: a soft, rounded Tag with an icon for each of the four statuses an order goes through. It's in the panel with a preview of all four.",
          },
          fileChange({
            path: 'src/orders/StatusBadge.tsx',
            language: 'tsx',
            versions: [BADGE],
            isNew: true,
            preview: 'StatusBadge',
          }),
          { text: 'Want a dot-only version for tight table rows too?' },
        ],
      },
    },
  },
  {
    icon: 'vial-circle-check',
    color: 'warning',
    title: 'Write tests',
    line: 'Pick a file, and Slatewing covers it',
    prompt: {
      icon: 'vial-circle-check',
      prompt: 'Write tests for parseCsv',
      reply: {
        parts: [
          steps('Read 2 files', 6, [
            ['Read', 'Reading', 'src/csv/parseCsv.ts'],
            ['Read', 'Reading', 'src/csv/fixtures/orders.csv'],
          ]),
          {
            text: 'Three tests cover what `parseCsv` promises: rows and cells, a comma inside quotes, and a doubled quote read as one.',
          },
          fileChange({
            path: 'src/csv/parseCsv.test.ts',
            language: 'ts',
            versions: [CSV_TEST],
            isNew: true,
          }),
          { text: "I'd like to run them to check." },
        ],
        action: RUN_CSV_TESTS,
      },
    },
  },
];

export const FALLBACK: DemoReply = {
  text: "Slatewing here is a scripted demo, so it only knows the chats in the list and a new chat's four starting points. In your app, `useChat` sends what you type to your own server route, which calls the model. The README says how.",
};

export const FILES_REPLY = (names: string[]): DemoReply => ({
  parts: [
    steps('Looked at the files', 3, [['Opened', 'Opening', names.join(', ')]]),
    {
      text: `I can see **${names.join(', ')}**. This demo answers from a script, so it can't read them, but in your app each file goes to your server with the question.`,
    },
  ],
});

// ---- The chats already in the list ----------------------------------------

const MINUTE = 60_000;
/** A time on a day before today, at a given hour and minute. */
function daysAgo(days: number, hour: number, minute: number) {
  const at = new Date();
  at.setDate(at.getDate() - days);
  at.setHours(hour, minute, 0, 0);
  return at.getTime();
}

export interface SeedChat {
  id: string;
  title: string;
  projectId: ProjectId;
  turns: DemoTurn[];
  /**
   * What it answers to, beside a new chat's starting points. Every question
   * in its turns gets the reply it had, so writing one again says the same;
   * give a prompt here for a reply that should differ from the one stored.
   */
  prompts?: DemoPrompt[];
}

/** Each question in a chat's turns, with the reply it had. */
const askedIn = (turns: DemoTurn[]): DemoPrompt[] =>
  turns.flatMap((turn, i) => {
    const next = turns[i + 1];
    return turn.role === 'user' && next?.role === 'assistant'
      ? [{ icon: 'rotate', prompt: turn.text, reply: next.reply }]
      : [];
  });

/** The chats, built when the app starts, so "today" is the visitor's today. */
export function seedChats(now = Date.now()): SeedChat[] {
  const ago = (minutes: number) => now - minutes * MINUTE;
  const WEBHOOK_ASK =
    'Failed webhook deliveries are just dropped. Add retries with backoff.';
  const INDEX_ASK =
    "Looking up a customer's orders by date takes about 2 seconds. What index would help?\n\n```sql\nselect * from orders\nwhere customer_id = $1\norder by placed_at desc\nlimit 20;\n```";
  // As far as the reply got before the connection dropped. A retry finishes it.
  const INDEX_REPLY =
    "An index on `(customer_id, placed_at desc)` matches that query exactly: Postgres can jump to the customer and read their 20 newest orders in order, with no sort. Build it concurrently so writes keep going while it builds:\n\n```sql\ncreate index concurrently orders_customer_placed_idx\n  on orders (customer_id, placed_at desc);\n```\n\nOnce it's built, run the query under explain analyze and look for";
  const webhookReply: DemoReply = {
    parts: [
      steps('Read 3 files', 9, [
        ['Read', 'Reading', 'src/webhooks/sendWebhook.ts'],
        ['Read', 'Reading', 'src/webhooks/types.ts'],
        ['Read', 'Reading', 'src/webhooks/sendWebhook.test.ts'],
      ]),
      {
        text: "`sendWebhook` now tries up to 5 times, waiting 1, 2, 4, 8 and 16 seconds between tries, plus up to 250 ms of random jitter so a burst of failures doesn't retry all at once. A 4xx other than 429 isn't retried, since sending it again won't help.",
      },
      fileChange({
        path: 'src/webhooks/sendWebhook.ts',
        language: 'ts',
        versions: [SEND_BEFORE, SEND_AFTER],
      }),
      fileChange({
        path: 'src/webhooks/backoff.ts',
        language: 'ts',
        versions: [BACKOFF],
        isNew: true,
      }),
      { text: "I'd like to run the webhook tests to check it." },
    ],
    action: RUN_WEBHOOK_TESTS,
    metadata: { model: 'Heron' },
  };
  const chats: SeedChat[] = [
    {
      id: 'refactor-group-orders',
      title: 'Refactor groupOrdersByDay',
      projectId: 'orders',
      turns: [
        {
          role: 'user',
          text: "This gets slow on busy days and it's hard to follow. Can you refactor it without changing what it returns?",
          files: [{ name: 'groupByDay.ts', size: 1_024 }],
          at: ago(9),
        },
        {
          role: 'assistant',
          reply: {
            parts: [
              steps('Read 2 files, ran 14 tests', 18, [
                ['Read', 'Reading', 'src/orders/groupByDay.ts'],
                ['Searched for', 'Searching for', 'groupOrdersByDay (3 uses)'],
                ['Ran', 'Running', 'pnpm test orders (14 passed)'],
              ]),
              {
                text:
                  'The slow part is `days.find` inside the loop: every order scans every day seen so far. Keying a `Map` by the day makes each order one lookup.\n\n```ts\n' +
                  GROUP_AFTER.split('\n').slice(3).join('\n').trimEnd() +
                  '\n```',
              },
              fileChange({
                path: 'src/orders/groupByDay.ts',
                language: 'ts',
                versions: [GROUP_BEFORE, GROUP_AFTER],
              }),
              {
                text: 'It returns the same days, in the same order, with the same totals, and the 14 tests in `orders` still pass.',
              },
            ],
            metadata: { model: 'Heron' },
          },
          at: ago(8),
        },
        {
          role: 'user',
          text: 'Nice. Should formatDay be memoized too?',
          at: ago(6),
        },
        {
          role: 'assistant',
          reply: {
            text: "Probably not. It's cheap next to the lookup you just removed, and a cache keyed by timestamp would grow with every order. If a profile ever points at it, keep one `Intl.DateTimeFormat` for each time zone instead, since building the formatter is the costly part.",
            metadata: { model: 'Heron' },
          },
          at: ago(6),
        },
      ],
    },
    {
      id: 'orders-table-crash',
      title: 'Why OrdersTable crashes on load',
      projectId: 'web',
      turns: [
        {
          role: 'user',
          text: "The orders page flashes and then shows our error screen. What's going on?\n\n```\nTypeError: Cannot read properties of undefined (reading 'orders')\n    at OrdersTable (OrdersTable.tsx:24:31)\n```",
          at: ago(37),
        },
        {
          role: 'assistant',
          reply: {
            parts: [
              steps('Read 3 files', 11, [
                ['Read', 'Reading', 'src/pages/OrdersPage.tsx'],
                ['Read', 'Reading', 'src/components/OrdersTable.tsx'],
                ['Read', 'Reading', 'src/hooks/useOrders.ts'],
              ]),
              {
                text:
                  "`OrdersTable` reads `data.orders` on its first render, but `useOrders` returns `data` as `undefined` until the request comes back, so the read throws and the error boundary takes over.\n\nRender a placeholder until the orders arrive, and handle a failed request while you're there:\n\n```tsx\n" +
                  TABLE_FIX.trimEnd() +
                  '\n```',
              },
            ],
            metadata: { model: 'Heron' },
          },
          at: ago(36),
        },
      ],
    },
    {
      id: 'usage-meter',
      title: 'Draft a UsageMeter card',
      projectId: 'ui',
      turns: [
        {
          role: 'user',
          text: 'Draft a UsageMeter card for the billing page: the plan, a bar for seats used, and a warning past 90%.',
          at: ago(82),
        },
        {
          role: 'assistant',
          reply: {
            parts: [
              steps('Read 4 files', 6, [
                ['Read', 'Reading', 'src/billing/Plan.ts'],
                ['Read', 'Reading', 'src/components/Card.tsx'],
                ['Read', 'Reading', 'src/components/Progress.tsx'],
                ['Read', 'Reading', 'src/components/Tag.tsx'],
              ]),
              {
                text: "Here's `UsageMeter`, built from your ui-kit's `Card`, `Progress` and `Tag`. Past 90% the bar turns amber and the card says how many seats are left, with a button to add more.",
              },
              fileChange({
                path: 'src/billing/UsageMeter.tsx',
                language: 'tsx',
                versions: [METER],
                isNew: true,
                preview: 'UsageMeter',
              }),
              fileChange({
                path: 'src/billing/UsageMeter.test.tsx',
                language: 'tsx',
                versions: [METER_TEST],
                isNew: true,
              }),
              {
                text: 'Both states are in the preview. Want a compact version for the sidebar too?',
              },
            ],
            metadata: { model: 'Heron' },
          },
          at: ago(80),
        },
      ],
    },
    {
      id: 'webhook-retries',
      title: 'Retry failed webhook deliveries',
      projectId: 'orders',
      turns: [
        { role: 'user', text: WEBHOOK_ASK, at: daysAgo(1, 16, 2) },
        { role: 'assistant', reply: webhookReply, at: daysAgo(1, 16, 3) },
      ],
    },
    {
      id: 'date-test-ci',
      title: 'Date test fails only on CI',
      projectId: 'web',
      turns: [
        {
          role: 'user',
          text: 'formatDueDate passes on my laptop but fails on CI. Any idea why?',
          at: daysAgo(1, 14, 10),
        },
        {
          role: 'assistant',
          reply: {
            text: "The usual cause is the time zone. CI runners use UTC, and `formatDueDate` calls `toLocaleDateString()` with no `timeZone`, so a due date near midnight lands on a different day there than on a laptop in Oslo.\n\nCan you attach the failing run? I'll check which assertion breaks and whether the fix is the test or the function.",
            metadata: { model: 'Heron' },
          },
          at: daysAgo(1, 14, 11),
        },
      ],
    },
    {
      id: 'order-lookup-index',
      title: 'Index for order lookups',
      projectId: 'orders',
      turns: [
        {
          role: 'user',
          text: INDEX_ASK,
          at: daysAgo(1, 11, 20),
        },
        {
          role: 'assistant',
          reply: {
            text: INDEX_REPLY,
            metadata: { model: 'Heron' },
          },
          error: {
            message:
              'The connection to the model dropped before the reply finished.',
            code: '503 upstream unavailable',
          },
          at: daysAgo(1, 11, 21),
        },
      ],
      prompts: [
        {
          icon: 'rotate',
          prompt: INDEX_ASK,
          reply: {
            text: `${INDEX_REPLY} \`Index Scan using orders_customer_placed_idx\`. If it still says \`Seq Scan\`, run \`analyze orders;\` so the planner sees the new index.`,
          },
        },
      ],
    },
    {
      id: 'debounce-search',
      title: 'Debounce the search box',
      projectId: 'web',
      turns: [
        {
          role: 'user',
          text: 'The search box fires a request on every key. Can you debounce it?',
          at: daysAgo(2, 15, 40),
        },
        {
          role: 'assistant',
          reply: {
            text: "Wait 250 ms after the last key, and clear the timer in the `useEffect` cleanup, so a fast typist sends one request, not ten:\n\n```tsx\nconst [query, setQuery] = useState('');\nconst [debounced, setDebounced] = useState(query);\n\nuseEffect(() => {\n  const timer = setTimeout(() => setDebounced(query), 250);\n  return () => clearTimeout(timer);\n}, [query]);\n```\n\nThen fetch on `debounced` instead of `query`.",
            metadata: { model: 'Kestrel' },
          },
          at: daysAgo(2, 15, 41),
        },
      ],
    },
    {
      id: 'eslint-flat-config',
      title: 'Move to ESLint flat config',
      projectId: 'ui',
      turns: [
        {
          role: 'user',
          text: 'How do I move our .eslintrc to the flat config?',
          at: daysAgo(2, 9, 15),
        },
        {
          role: 'assistant',
          reply: {
            text: "The flat config is one `eslint.config.js` that exports an array. Each old `extends` becomes an entry in it, and `overrides` become entries with `files`:\n\n```js\nimport js from '@eslint/js';\nimport react from 'eslint-plugin-react';\n\nexport default [\n  js.configs.recommended,\n  { files: ['**/*.tsx'], plugins: { react }, rules: { 'react/jsx-key': 'error' } },\n];\n```\n\nDelete `.eslintrc` and `.eslintignore` once it runs clean; `ignores` takes the ignore file's place.",
            metadata: { model: 'Heron' },
          },
          at: daysAgo(2, 9, 16),
        },
      ],
    },
    {
      id: 'sku-regex',
      title: 'Regex for SKU codes',
      projectId: 'orders',
      turns: [
        {
          role: 'user',
          text: 'Our SKUs are three letters, a dash, then five digits. Regex?',
          at: daysAgo(9, 10, 5),
        },
        {
          role: 'assistant',
          reply: {
            text: '`^[A-Z]{3}-\\d{5}$` matches `ABC-12345`. Add the `i` flag if lower-case letters should pass too, and keep the anchors, or `XABC-123456` would match in part.',
            metadata: { model: 'Kestrel' },
          },
          at: daysAgo(9, 10, 6),
        },
      ],
    },
  ];
  return chats.map(chat => ({
    ...chat,
    prompts: [...(chat.prompts ?? []), ...askedIn(chat.turns)],
  }));
}
