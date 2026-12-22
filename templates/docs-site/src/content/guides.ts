import type { Doc } from './types';

/** The guides, in no order: the sidebar's order is in index.ts. */
export const GUIDES: Doc[] = [
  {
    to: '/guides/introduction',
    title: 'Introduction',
    summary:
      'Ferrylight runs work outside the request that asked for it: emails, invoices, imports, anything a visitor shouldn’t wait for.',
    minutes: 3,
    updated: 'November 18, 2026',
    keywords: ['overview', 'what is', 'background jobs'],
    parts: [
      {
        id: 'how-it-fits',
        title: 'How it fits together',
        pieces: [
          {
            kind: 'text',
            text: 'Your app puts a [job](/guides/jobs) on a [queue](/guides/queues). A [worker](/guides/workers) takes it off and runs it. The two only share a database, so they can live in one process on your laptop and on different machines in production.',
          },
          {
            kind: 'list',
            items: [
              'A job is stored before `enqueue` resolves, so a crash never loses it.',
              'A job that fails runs again on its own, [a little later each time](/guides/retries).',
              'Every run is kept, with its input, its error and how long it took.',
            ],
          },
        ],
      },
      {
        id: 'when-to-use-it',
        title: 'When to use it',
        pieces: [
          {
            kind: 'text',
            text: 'Reach for a job when the work is slow, when it talks to something that can fail, or when it has to happen later. Leave it in the request when the visitor needs the answer on the next page.',
          },
          {
            kind: 'callout',
            tone: 'note',
            text: 'Ferrylight needs Postgres 14 or later. It brings its own tables and never touches yours.',
          },
        ],
      },
      {
        id: 'where-next',
        title: 'Where to go next',
        pieces: [
          {
            kind: 'text',
            text: '[Install the library](/guides/install), then follow the [quick start](/guides/quick-start) to run your first job. It takes about seven minutes.',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/install',
    title: 'Install',
    summary:
      'Add the library, point it at a database, and check that a worker can start.',
    minutes: 2,
    updated: 'December 2, 2026',
    keywords: ['npm', 'pip', 'go get', 'setup'],
    parts: [
      {
        id: 'add-the-library',
        title: 'Add the library',
        pieces: [
          {
            kind: 'tabs',
            samples: [
              {
                label: 'Node',
                language: 'bash',
                code: 'npm install ferrylight',
              },
              {
                label: 'Python',
                language: 'bash',
                code: 'pip install ferrylight',
              },
              {
                label: 'Go',
                language: 'bash',
                code: 'go get ferrylight.example/go',
              },
            ],
          },
        ],
      },
      {
        id: 'create-the-tables',
        title: 'Create the tables',
        pieces: [
          {
            kind: 'text',
            text: 'Set `FERRY_DATABASE_URL`, then let the command line make what it needs. It is safe to run again: it only adds what is missing.',
          },
          {
            kind: 'code',
            language: 'bash',
            code: 'export FERRY_DATABASE_URL="postgres://localhost/shop"\nferry migrate',
          },
        ],
      },
      {
        id: 'check-it',
        title: 'Check it works',
        pieces: [
          {
            kind: 'text',
            text: '`ferry doctor` starts a worker, runs one job on it and stops.',
          },
          {
            kind: 'code',
            title: 'Terminal',
            language: 'bash',
            code: '$ ferry doctor\ndatabase   ok\ntables     ok (3.4)\nworker     ok, ran 1 job in 41 ms',
          },
          {
            kind: 'callout',
            tone: 'warning',
            text: 'A pooler in transaction mode breaks the lock a worker holds. Give workers a direct connection.',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/quick-start',
    title: 'Quick start',
    summary: 'Define a job, queue it, and watch it run.',
    minutes: 5,
    updated: 'December 2, 2026',
    keywords: ['first job', 'tutorial', 'hello world'],
    parts: [
      {
        id: 'define-a-job',
        title: 'Define a job',
        pieces: [
          {
            kind: 'text',
            text: 'A job is a name and a function. The function gets the data the job was queued with.',
          },
          {
            kind: 'tabs',
            numbers: true,
            samples: [
              {
                label: 'Node',
                language: 'ts',
                code: 'import { queue } from "ferrylight";\n\nexport const greet = queue.define("greet", {\n  async run(job) {\n    console.log(`Hello, ${job.data.name}`);\n  },\n});',
              },
              {
                label: 'Python',
                language: 'python',
                code: 'from ferrylight import queue\n\n@queue.define("greet")\nasync def greet(job):\n    print(f"Hello, {job.data[\'name\']}")',
              },
              {
                label: 'Go',
                language: 'go',
                code: 'ferry.Define("greet", func(ctx context.Context, job *ferry.Job) error {\n\tfmt.Println("Hello,", job.Data["name"])\n\treturn nil\n})',
              },
            ],
          },
        ],
      },
      {
        id: 'queue-it',
        title: 'Queue it',
        pieces: [
          {
            kind: 'text',
            text: 'Call [`queue.enqueue()`](/api/queue-enqueue) from anywhere in your app. It resolves as soon as the job is stored.',
          },
          {
            kind: 'tabs',
            samples: [
              {
                label: 'Node',
                language: 'ts',
                code: 'await queue.enqueue("greet", { name: "Ines" });',
              },
              {
                label: 'Python',
                language: 'python',
                code: 'await queue.enqueue("greet", {"name": "Ines"})',
              },
              {
                label: 'Go',
                language: 'go',
                code: 'ferry.Enqueue(ctx, "greet", ferry.Data{"name": "Ines"})',
              },
            ],
          },
        ],
      },
      {
        id: 'run-a-worker',
        title: 'Run a worker',
        pieces: [
          {
            kind: 'code',
            title: 'Terminal',
            language: 'bash',
            code: '$ ferry work ./jobs\nwatching 1 queue: default\ngreet  job_7Kq2  Hello, Ines\ngreet  job_7Kq2  done in 3 ms',
          },
          {
            kind: 'callout',
            tone: 'tip',
            text: 'In development, `ferry work --watch` starts again each time a file changes.',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/jobs',
    title: 'Jobs',
    summary:
      'A unit of work with a name, the data it needs, and what to do when it fails.',
    minutes: 4,
    updated: 'October 27, 2026',
    keywords: ['payload', 'state'],
    parts: [
      {
        id: 'what-a-job-holds',
        title: 'What a job holds',
        pieces: [
          {
            kind: 'text',
            text: 'A job’s data is stored as JSON. Keep it small: pass an id and look the record up when the job runs, so it works on the record as it is then.',
          },
          {
            kind: 'code',
            title: 'job',
            language: 'json',
            code: '{\n  "id": "job_7Kq2",\n  "name": "send-invoice",\n  "data": { "invoiceId": "inv_8421" },\n  "state": "waiting",\n  "attempt": 0\n}',
          },
        ],
      },
      {
        id: 'states',
        title: 'The states it moves through',
        pieces: [
          {
            kind: 'table',
            label: 'Job states',
            columns: ['State', 'What it means'],
            rows: [
              ['`waiting`', 'On its queue, ready for a worker.'],
              [
                '`delayed`',
                'Not due yet, from a delay, a schedule or a retry.',
              ],
              ['`running`', 'A worker has it and is keeping its lock.'],
              ['`done`', 'It finished. Its run is kept for 14 days.'],
              ['`dead`', 'It ran out of tries and waits for you to look.'],
            ],
          },
        ],
      },
      {
        id: 'cancel',
        title: 'Cancel one',
        pieces: [
          {
            kind: 'text',
            text: '[`queue.cancel()`](/api/queue-cancel) takes a waiting or delayed job off its queue. A running one is asked to stop through `job.signal`, and it’s up to the job to listen.',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/queues',
    title: 'Queues',
    summary: 'Where jobs wait, in order, until a worker is free.',
    minutes: 3,
    updated: 'October 27, 2026',
    keywords: ['priority', 'order', 'rate limit'],
    parts: [
      {
        id: 'one-or-many',
        title: 'One queue or many',
        pieces: [
          {
            kind: 'text',
            text: 'Everything goes to `default` until you say otherwise. Split a queue when one kind of job holds up another: a nightly import shouldn’t make a password reset wait.',
          },
          {
            kind: 'code',
            title: 'jobs/import.ts',
            language: 'ts',
            code: 'queue.define("import-catalog", {\n  queue: "slow",\n  concurrency: 2,\n  async run(job) {\n    await importCatalog(job.data.file);\n  },\n});',
          },
        ],
      },
      {
        id: 'order',
        title: 'The order jobs run in',
        pieces: [
          {
            kind: 'text',
            text: 'The oldest job goes first. Give a job a higher `priority` to move it ahead of the rest of its queue. Two workers on one queue finish jobs in any order, so chain jobs that depend on each other instead of counting on it.',
          },
        ],
      },
      {
        id: 'pause',
        title: 'Pause a queue',
        pieces: [
          {
            kind: 'text',
            text: 'A paused queue still takes jobs and hands none out, which is what you want while a service you depend on is down.',
          },
          {
            kind: 'code',
            language: 'bash',
            code: 'ferry queues pause slow\nferry queues resume slow',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/workers',
    title: 'Workers',
    summary: 'Processes that take jobs off queues and run them.',
    minutes: 4,
    updated: 'December 2, 2026',
    keywords: ['concurrency', 'process', 'shutdown', 'sigterm'],
    parts: [
      {
        id: 'start-one',
        title: 'Start one',
        pieces: [
          {
            kind: 'code',
            language: 'bash',
            code: 'ferry work ./jobs --queues default,mail --concurrency 10',
          },
          {
            kind: 'text',
            text: '`concurrency` is how many jobs one worker runs at once. Start at ten for jobs that wait on the network, and at one per core for jobs that compute.',
          },
        ],
      },
      {
        id: 'locks',
        title: 'Locks and lost workers',
        pieces: [
          {
            kind: 'text',
            text: 'A worker renews a lock on each job it holds. If the process dies, the lock runs out after 30 seconds and another worker takes the job, which counts as one of its tries.',
          },
          {
            kind: 'callout',
            tone: 'danger',
            text: 'A job that blocks the event loop for longer than its lock looks dead to the others and runs twice. Move heavy work to a thread.',
          },
        ],
      },
      {
        id: 'shut-down',
        title: 'Shut down cleanly',
        pieces: [
          {
            kind: 'text',
            text: 'On `SIGTERM` a worker stops taking jobs and gives the ones it has 25 seconds to finish. Whatever is left goes back on its queue.',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/retries',
    title: 'Retries and backoff',
    summary:
      'Jobs fail: a mail server times out, a rate limit kicks in. Ferrylight runs a failed job again, waiting a little longer each time, so a short outage costs you a delay instead of a lost job.',
    minutes: 6,
    updated: 'December 2, 2026',
    keywords: ['retry', 'backoff', 'fail', 'error'],
    parts: [
      {
        id: 'how-retries-work',
        title: 'How retries work',
        pieces: [
          {
            kind: 'text',
            text: 'Give a job an `attempts` count and a `backoff`. When `run` throws, Ferrylight puts the job back on its queue with a delay, and a worker picks it up again once the delay has passed.',
          },
          {
            kind: 'tabs',
            numbers: true,
            samples: [
              {
                label: 'Node',
                language: 'ts',
                highlightLines: [4, 5],
                code: 'import { queue } from "ferrylight";\n\nexport const sendInvoice = queue.define("send-invoice", {\n  attempts: 5,\n  backoff: { type: "exponential", base: "2s", max: "10m" },\n  async run(job) {\n    await mailer.send(job.data.invoiceId);\n  },\n});',
              },
              {
                label: 'Python',
                language: 'python',
                highlightLines: [5, 6],
                code: 'from ferrylight import queue, Exponential\n\n@queue.define(\n    "send-invoice",\n    attempts=5,\n    backoff=Exponential(base="2s", max="10m"),\n)\nasync def send_invoice(job):\n    await mailer.send(job.data["invoice_id"])',
              },
              {
                label: 'Go',
                language: 'go',
                highlightLines: [2, 3],
                code: 'ferry.Define("send-invoice", sendInvoice,\n\tferry.Attempts(5),\n\tferry.Exponential(2*time.Second, 10*time.Minute),\n)',
              },
            ],
          },
          {
            kind: 'callout',
            tone: 'tip',
            text: 'Throw `new Permanent(error)` for failures a retry can’t fix, such as a deleted invoice. The job goes straight to the [dead-letter queue](/guides/dead-letter-queue).',
          },
        ],
      },
      {
        id: 'backoff-strategies',
        title: 'Backoff strategies',
        pieces: [
          {
            kind: 'text',
            text: 'The strategy decides how long to wait before each new attempt. Pick the one that matches what the job talks to.',
          },
          {
            kind: 'table',
            label: 'Backoff strategies',
            columns: ['Strategy', 'Waits', 'Use it for'],
            rows: [
              [
                '`fixed`',
                '2s, 2s, 2s, 2s',
                'Quick jobs against a service you own',
              ],
              [
                '`linear`',
                '2s, 4s, 6s, 8s',
                'Jobs that queue behind each other',
              ],
              [
                '`exponential`',
                '2s, 4s, 8s, 16s',
                'Anything over the network (the default)',
              ],
            ],
          },
        ],
      },
      {
        id: 'compared',
        title: 'The three compared',
        level: 3,
        pieces: [
          {
            kind: 'text',
            text: 'Added up over seven retries, a fixed wait gives a service 14 seconds to come back, and an exponential one gives it more than four minutes.',
          },
          { kind: 'chart' },
        ],
      },
      {
        id: 'jitter',
        title: 'Jitter',
        pieces: [
          {
            kind: 'text',
            text: 'When a service comes back after an outage, every waiting job retries at once and knocks it over again. Jitter spreads them out by adding a random part to each wait. Exponential backoff adds it unless you turn it off.',
          },
          {
            kind: 'callout',
            tone: 'warning',
            text: 'Turning off jitter with `jitter: false` makes retries line up. Only do it in tests, where you want the waits to be exact.',
          },
        ],
      },
      {
        id: 'out-of-tries',
        title: 'When a job runs out of tries',
        pieces: [
          {
            kind: 'text',
            text: 'After the last attempt, the job moves to its queue’s [dead-letter queue](/guides/dead-letter-queue) with every error it threw. You can look through them in the dashboard and send any of them back with [`ferry jobs retry`](/cli#jobs-retry).',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/dead-letter-queue',
    title: 'Dead-letter queue',
    summary:
      'Where a job goes once it has run out of tries, with every error it threw.',
    minutes: 3,
    updated: 'November 18, 2026',
    keywords: ['dead', 'failed', 'dlq'],
    parts: [
      {
        id: 'look-through-it',
        title: 'Look through it',
        pieces: [
          {
            kind: 'code',
            title: 'Terminal',
            language: 'bash',
            code: '$ ferry jobs list --state dead\njob_2Rm8  send-invoice  5 tries  connect ETIMEDOUT\njob_9Xa1  send-invoice  5 tries  connect ETIMEDOUT',
          },
        ],
      },
      {
        id: 'send-back',
        title: 'Send jobs back',
        pieces: [
          {
            kind: 'text',
            text: 'Once you’ve fixed the cause, put them back on their queue. Each starts over with a full count of tries.',
          },
          {
            kind: 'code',
            language: 'bash',
            code: 'ferry jobs retry job_2Rm8\nferry jobs retry --name send-invoice --since 2h',
          },
        ],
      },
      {
        id: 'hear-about-it',
        title: 'Hear about it',
        pieces: [
          {
            kind: 'text',
            text: 'Listen for the `dead` event to page someone, or to open a ticket.',
          },
          {
            kind: 'code',
            title: 'alerts.ts',
            language: 'ts',
            code: 'queue.on("dead", async (job, error) => {\n  await pager.notify(`${job.name} gave up: ${error.message}`);\n});',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/idempotency-keys',
    title: 'Idempotency keys',
    summary: 'Queue the same job twice by accident, and run it once.',
    minutes: 3,
    updated: 'October 27, 2026',
    keywords: ['duplicate', 'exactly once', 'dedupe'],
    parts: [
      {
        id: 'drop-duplicates',
        title: 'Drop duplicates as they’re queued',
        pieces: [
          {
            kind: 'text',
            text: 'Give a job a `key`. While one with that key is waiting, running or less than a day done, another is dropped and `enqueue` hands back the first.',
          },
          {
            kind: 'code',
            title: 'checkout.ts',
            language: 'ts',
            code: 'await queue.enqueue(\n  "send-invoice",\n  { invoiceId: order.invoiceId },\n  { key: order.invoiceId }\n);',
          },
        ],
      },
      {
        id: 'make-the-job-safe',
        title: 'Make the job itself safe to run twice',
        pieces: [
          {
            kind: 'text',
            text: 'A key stops doubles at the door. A worker can still die after the email goes out and before the job is marked done, so pass `job.id` to any service that takes an idempotency key of its own.',
          },
          {
            kind: 'callout',
            tone: 'note',
            text: 'Every retry of a job keeps its id. Only a job you queue again gets a new one.',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/schedules',
    title: 'Schedules and cron',
    summary:
      'Run a job every morning, every five minutes, or once next Tuesday.',
    minutes: 4,
    updated: 'December 9, 2026',
    keywords: ['cron', 'recurring', 'timer', 'every'],
    parts: [
      {
        id: 'on-a-cron',
        title: 'On a cron',
        pieces: [
          {
            kind: 'code',
            title: 'jobs/report.ts',
            language: 'ts',
            code: 'queue.schedule("daily-report", {\n  cron: "0 7 * * *",\n  timezone: "Europe/Lisbon",\n});',
          },
          {
            kind: 'text',
            text: 'One worker queues each run, however many you have. The schedule lives in your code: take it out, deploy, and it stops.',
          },
        ],
      },
      {
        id: 'once-later',
        title: 'Once, later',
        pieces: [
          {
            kind: 'text',
            text: 'Pass `runAt` a date, or `delay` a length of time such as `"3d"`, to [`queue.enqueue()`](/api/queue-enqueue).',
          },
        ],
      },
      {
        id: 'missed-runs',
        title: 'Runs you miss',
        pieces: [
          {
            kind: 'text',
            text: 'If every worker is down at seven, the report runs when the first one is back. If it missed several, it runs once, not once for each.',
          },
          {
            kind: 'callout',
            tone: 'warning',
            text: 'Twice a year a clock change skips an hour or repeats it. Keep jobs that must run every day out of the hours between one and three.',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/deploy',
    title: 'Deploy workers',
    summary: 'Run workers next to your app, or on machines of their own.',
    minutes: 10,
    updated: 'November 18, 2026',
    keywords: ['docker', 'production', 'container', 'scale'],
    parts: [
      {
        id: 'same-image',
        title: 'Use the same image',
        pieces: [
          {
            kind: 'text',
            text: 'Build your app once and start it with a different command, so a job always runs the code it was queued by.',
          },
          {
            kind: 'code',
            title: 'compose.yaml',
            language: 'yaml',
            code: 'services:\n  web:\n    image: shop\n    command: npm start\n  worker:\n    image: shop\n    command: ferry work ./jobs\n    stop_grace_period: 30s',
          },
        ],
      },
      {
        id: 'how-many',
        title: 'Decide how many',
        pieces: [
          {
            kind: 'text',
            text: 'Scale on how long the oldest job has waited, not on how many are waiting. A thousand quick jobs clear in a second. One job that has waited ten minutes is a problem.',
          },
          {
            kind: 'code',
            language: 'bash',
            code: 'ferry queues stats default --json',
          },
        ],
      },
      {
        id: 'roll-out',
        title: 'Roll out a change',
        pieces: [
          {
            kind: 'list',
            ordered: true,
            items: [
              'Deploy workers that understand the old data and the new.',
              'Deploy the app that queues the new data.',
              'Once the old jobs are done, take the old path out.',
            ],
          },
        ],
      },
    ],
  },
  {
    to: '/guides/watch',
    title: 'Watch your jobs',
    summary: 'See what is waiting, what is slow and what failed.',
    minutes: 4,
    updated: 'November 18, 2026',
    keywords: ['metrics', 'monitoring', 'dashboard', 'events', 'logs'],
    parts: [
      {
        id: 'dashboard',
        title: 'The dashboard',
        pieces: [
          {
            kind: 'code',
            language: 'bash',
            code: 'ferry dashboard --port 4600',
          },
          {
            kind: 'text',
            text: 'It reads the same tables your workers do and needs nothing else. Put it behind your own sign-in before you open it to anyone.',
          },
        ],
      },
      {
        id: 'events',
        title: 'Events',
        pieces: [
          {
            kind: 'text',
            text: 'A hook for each thing that happens to a job, in the worker it happens in.',
          },
          {
            kind: 'table',
            label: 'Events',
            columns: ['Event', 'When'],
            rows: [
              ['`start`', 'A worker takes the job.'],
              ['`success`', '`run` resolved.'],
              ['`failure`', '`run` threw, and the job will be tried again.'],
              ['`dead`', 'It threw on its last try.'],
            ],
          },
        ],
      },
      {
        id: 'numbers',
        title: 'Numbers worth an alert',
        pieces: [
          {
            kind: 'list',
            items: [
              'The age of the oldest waiting job, per queue.',
              'Jobs that went dead in the last hour.',
              'Time to run, at the 95th percentile, per job.',
            ],
          },
        ],
      },
    ],
  },
  {
    to: '/guides/testing',
    title: 'Testing jobs',
    summary: 'Run jobs inside a test, with no worker and no waiting.',
    minutes: 4,
    updated: 'October 27, 2026',
    keywords: ['test', 'mock', 'vitest', 'pytest'],
    parts: [
      {
        id: 'run-inline',
        title: 'Run them inline',
        pieces: [
          {
            kind: 'code',
            title: 'invoice.test.ts',
            language: 'ts',
            code: 'import { testQueue } from "ferrylight/test";\n\nit("sends the invoice once it is paid", async () => {\n  const queue = testQueue();\n  await payInvoice("inv_8421");\n  await queue.drain();\n  expect(mailer.sent).toHaveLength(1);\n});',
          },
          {
            kind: 'text',
            text: '`drain` runs everything waiting, then everything those jobs queued, until nothing is left.',
          },
        ],
      },
      {
        id: 'skip-ahead',
        title: 'Skip ahead',
        pieces: [
          {
            kind: 'text',
            text: '`queue.advance("10m")` moves the clock, so you can test a [retry](/guides/retries) or a [schedule](/guides/schedules) without sitting through it.',
          },
        ],
      },
    ],
  },
  {
    to: '/guides/configuration',
    title: 'Configuration',
    summary: 'Every setting, in a file or in the environment.',
    minutes: 3,
    updated: 'December 9, 2026',
    keywords: ['env', 'environment variables', 'settings', 'options'],
    parts: [
      {
        id: 'the-file',
        title: 'The file',
        pieces: [
          {
            kind: 'code',
            title: 'ferry.config.ts',
            language: 'ts',
            code: 'import { defineConfig } from "ferrylight";\n\nexport default defineConfig({\n  database: process.env.FERRY_DATABASE_URL,\n  concurrency: 10,\n  keep: "14d",\n});',
          },
        ],
      },
      {
        id: 'settings',
        title: 'The settings',
        pieces: [
          {
            kind: 'table',
            label: 'Settings',
            columns: ['Setting', 'Default', 'What it does'],
            rows: [
              ['`database`', 'required', 'A Postgres address.'],
              ['`concurrency`', '`10`', 'Jobs one worker runs at once.'],
              ['`lock`', '`"30s"`', 'How long a silent worker keeps a job.'],
              ['`grace`', '`"25s"`', 'Time to finish on shutdown.'],
              ['`keep`', '`"14d"`', 'How long a finished run is kept.'],
            ],
          },
          {
            kind: 'callout',
            tone: 'note',
            text: 'Each has a variable of its own, such as `FERRY_CONCURRENCY`, and the variable wins.',
          },
        ],
      },
    ],
  },
];
