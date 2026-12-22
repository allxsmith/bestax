import type { Doc } from './types';

/** The API reference, the command line and the examples. */
export const REFERENCE: Doc[] = [
  {
    to: '/api/overview',
    title: 'API overview',
    label: 'Overview',
    summary:
      'Everything the library exports, in Node. Python and Go have the same names, spelled the way each language spells them.',
    updated: 'December 9, 2026',
    keywords: ['reference', 'sdk', 'import'],
    parts: [
      {
        id: 'exports',
        title: 'What it exports',
        pieces: [
          {
            kind: 'table',
            label: 'Exports',
            columns: ['Export', 'What it is'],
            rows: [
              [
                '[`queue`](/api/queue-define)',
                'Defines jobs, queues them, schedules them and cancels them.',
              ],
              ['[`job`](/api/job)', 'What `run` is given.'],
              [
                '[`worker`](/api/worker)',
                'Starts and stops a worker from your own code.',
              ],
              [
                '[`Permanent`](/api/errors)',
                'An error that says not to try again.',
              ],
            ],
          },
        ],
      },
      {
        id: 'times',
        title: 'Lengths of time',
        pieces: [
          {
            kind: 'text',
            text: 'Anywhere a length of time goes, use a number of milliseconds or a string: `"500ms"`, `"30s"`, `"10m"`, `"2h"` or `"3d"`.',
          },
        ],
      },
    ],
  },
  {
    to: '/api/queue-define',
    title: 'queue.define()',
    code: true,
    tags: ['Node', 'Since v2.0'],
    summary:
      'Names a job and says how to run it, on which queue, and how often to try.',
    updated: 'November 18, 2026',
    parts: [
      {
        id: 'signature',
        title: 'Signature',
        pieces: [
          {
            kind: 'code',
            title: 'ferrylight',
            language: 'ts',
            code: 'queue.define(name: string, definition: JobDefinition): JobType',
          },
        ],
      },
      {
        id: 'parameters',
        title: 'Parameters',
        pieces: [
          {
            kind: 'fields',
            fields: [
              {
                name: 'name',
                type: 'string',
                required: true,
                text: 'What `enqueue` calls the job by. Two jobs with one name throw as the worker starts.',
              },
              {
                name: 'definition',
                type: 'JobDefinition',
                required: true,
                text: '`run`, and any of the options below.',
              },
            ],
          },
        ],
      },
      {
        id: 'definition',
        title: 'definition',
        level: 3,
        pieces: [
          {
            kind: 'table',
            label: 'Fields of a job’s definition',
            columns: ['Field', 'Default', 'What it does'],
            rows: [
              [
                '`run`',
                'required',
                'The function a worker calls with the job.',
              ],
              ['`queue`', '`"default"`', 'The queue it goes to.'],
              [
                '`attempts`',
                '`5`',
                'How many times to try, the first one included.',
              ],
              [
                '`backoff`',
                'exponential',
                'A [`RetryPolicy`](/api/retry-policy)’s wait.',
              ],
              ['`timeout`', '`"5m"`', 'Stops a run that takes longer.'],
            ],
          },
        ],
      },
      {
        id: 'returns',
        title: 'Returns',
        pieces: [
          {
            kind: 'text',
            text: 'A `JobType`, which queues itself: `sendInvoice.enqueue({ invoiceId })` checks the data’s type against what `run` takes.',
          },
        ],
      },
    ],
  },
  {
    to: '/api/queue-enqueue',
    title: 'queue.enqueue()',
    code: true,
    tags: ['Node', 'Since v2.0'],
    summary:
      'Adds a job to a queue. The promise resolves once the job is stored, before any worker runs it.',
    updated: 'December 9, 2026',
    keywords: ['add', 'push', 'delay'],
    parts: [
      {
        id: 'signature',
        title: 'Signature',
        pieces: [
          {
            kind: 'code',
            title: 'ferrylight',
            language: 'ts',
            code: 'queue.enqueue(name: string, data: unknown, options?: JobOptions): Promise<Job>',
          },
        ],
      },
      {
        id: 'parameters',
        title: 'Parameters',
        pieces: [
          {
            kind: 'fields',
            fields: [
              {
                name: 'name',
                type: 'string',
                required: true,
                text: 'The job’s name, as given to [`queue.define()`](/api/queue-define).',
              },
              {
                name: 'data',
                type: 'unknown',
                required: true,
                text: 'What the job needs. Stored as JSON, so keep it small: an id rather than the whole record.',
              },
              {
                name: 'options',
                type: 'JobOptions',
                text: 'When and how to run it. Every field is optional.',
              },
            ],
          },
        ],
      },
      {
        id: 'options',
        title: 'options',
        level: 3,
        pieces: [
          {
            kind: 'table',
            label: 'Fields of options',
            columns: ['Field', 'Default', 'What it does'],
            rows: [
              [
                '`delay`',
                '`0`',
                'Wait this long before the first run, as `"30s"` or milliseconds.',
              ],
              [
                '`priority`',
                '`0`',
                'Higher runs sooner within the same queue.',
              ],
              [
                '`key`',
                'none',
                'An [idempotency key](/guides/idempotency-keys): a second job with the same key is dropped.',
              ],
              [
                '`attempts`',
                'from `define()`',
                'Overrides the job’s retry count for this run only.',
              ],
            ],
          },
        ],
      },
      {
        id: 'returns',
        title: 'Returns',
        pieces: [
          {
            kind: 'text',
            text: 'A [`Job`](/api/job) with its `id`, its `state` (`"waiting"` or `"delayed"`) and when it will first run.',
          },
        ],
      },
      {
        id: 'errors',
        title: 'Errors',
        pieces: [
          {
            kind: 'text',
            text: 'Throws [`UnknownJob`](/api/errors) for a name nothing defines, and `DataTooLarge` past 256 KB.',
          },
        ],
      },
      {
        id: 'example',
        title: 'Example',
        pieces: [
          {
            kind: 'code',
            title: 'checkout.ts',
            language: 'ts',
            code: 'const job = await queue.enqueue(\n  "send-invoice",\n  { invoiceId: "inv_8421" },\n  { delay: "30s", key: "inv_8421" }\n);',
          },
          {
            kind: 'code',
            title: 'job',
            language: 'json',
            code: '{\n  "id": "job_7Kq2",\n  "state": "delayed",\n  "runAt": "2026-12-16T18:30:30Z"\n}',
          },
        ],
      },
    ],
  },
  {
    to: '/api/queue-schedule',
    title: 'queue.schedule()',
    code: true,
    tags: ['Node', 'New in v3.4'],
    summary:
      'Runs a job on a cron, once per tick however many workers you have.',
    updated: 'December 9, 2026',
    keywords: ['cron', 'recurring'],
    parts: [
      {
        id: 'signature',
        title: 'Signature',
        pieces: [
          {
            kind: 'code',
            title: 'ferrylight',
            language: 'ts',
            code: 'queue.schedule(name: string, schedule: Schedule): void',
          },
        ],
      },
      {
        id: 'schedule',
        title: 'schedule',
        pieces: [
          {
            kind: 'fields',
            fields: [
              {
                name: 'cron',
                type: 'string',
                required: true,
                text: 'Five fields: minute, hour, day of the month, month, day of the week.',
              },
              {
                name: 'timezone',
                type: 'string',
                text: 'The clock it goes by, such as `Europe/Lisbon`. UTC without one.',
              },
              {
                name: 'data',
                type: 'unknown',
                text: 'What each run is given.',
              },
            ],
          },
        ],
      },
      {
        id: 'example',
        title: 'Example',
        pieces: [
          {
            kind: 'code',
            title: 'jobs/report.ts',
            language: 'ts',
            code: 'queue.schedule("daily-report", { cron: "0 7 * * 1-5" });',
          },
          {
            kind: 'text',
            text: 'The guide to [schedules](/guides/schedules) covers missed runs and clock changes.',
          },
        ],
      },
    ],
  },
  {
    to: '/api/queue-cancel',
    title: 'queue.cancel()',
    code: true,
    tags: ['Node', 'Since v2.3'],
    summary: 'Takes a job off its queue, or asks a running one to stop.',
    updated: 'October 27, 2026',
    parts: [
      {
        id: 'signature',
        title: 'Signature',
        pieces: [
          {
            kind: 'code',
            title: 'ferrylight',
            language: 'ts',
            code: 'queue.cancel(id: string): Promise<boolean>',
          },
        ],
      },
      {
        id: 'returns',
        title: 'Returns',
        pieces: [
          {
            kind: 'text',
            text: '`true` if the job was waiting and is now gone, or was running and has been asked to stop. `false` if it had already finished.',
          },
        ],
      },
      {
        id: 'stop-a-run',
        title: 'Stop a run',
        pieces: [
          {
            kind: 'code',
            language: 'ts',
            code: 'async run(job) {\n  for (const row of rows) {\n    if (job.signal.aborted) return;\n    await importRow(row);\n  }\n}',
          },
        ],
      },
    ],
  },
  {
    to: '/api/job',
    title: 'job',
    code: true,
    tags: ['Node'],
    summary: 'What a job’s `run` is given, and what `enqueue` hands back.',
    updated: 'October 27, 2026',
    parts: [
      {
        id: 'fields',
        title: 'Fields',
        pieces: [
          {
            kind: 'fields',
            fields: [
              {
                name: 'id',
                type: 'string',
                required: true,
                text: 'The same through every retry.',
              },
              {
                name: 'data',
                type: 'unknown',
                required: true,
                text: 'What the job was queued with.',
              },
              {
                name: 'attempt',
                type: 'number',
                required: true,
                text: 'Which try this is, from 1.',
              },
              {
                name: 'signal',
                type: 'AbortSignal',
                text: 'Aborts when the job is cancelled or its worker is stopping.',
              },
            ],
          },
        ],
      },
      {
        id: 'job-retry',
        title: 'job.retry()',
        pieces: [
          {
            kind: 'text',
            text: 'Puts a failed job back on its queue now, skipping the wait.',
          },
          {
            kind: 'code',
            language: 'ts',
            code: 'const job = await queue.get("job_2Rm8");\nawait job.retry();',
          },
        ],
      },
    ],
  },
  {
    to: '/api/worker',
    title: 'worker',
    code: true,
    tags: ['Node'],
    summary:
      'Starts and stops a worker from your own code, instead of `ferry work`.',
    updated: 'November 18, 2026',
    parts: [
      {
        id: 'start',
        title: 'worker.start()',
        pieces: [
          {
            kind: 'code',
            title: 'worker.ts',
            language: 'ts',
            code: 'import { worker } from "ferrylight";\nimport "./jobs";\n\nawait worker.start({ queues: ["default", "mail"], concurrency: 10 });',
          },
        ],
      },
      {
        id: 'stop',
        title: 'worker.stop()',
        pieces: [
          {
            kind: 'text',
            text: 'Stops taking jobs and resolves once the ones it holds are done, or after `grace`.',
          },
        ],
      },
    ],
  },
  {
    to: '/api/errors',
    title: 'Errors',
    summary: 'What the library throws, and the one you throw yourself.',
    updated: 'November 18, 2026',
    keywords: ['exception', 'permanent'],
    parts: [
      {
        id: 'thrown',
        title: 'Errors it throws',
        pieces: [
          {
            kind: 'table',
            label: 'Errors',
            columns: ['Error', 'Why'],
            rows: [
              ['`UnknownJob`', 'Nothing defines a job by that name.'],
              ['`DataTooLarge`', 'The job’s data is over 256 KB as JSON.'],
              [
                '`LockLost`',
                'The run outlived its lock, so another worker has the job.',
              ],
              ['`Timeout`', 'The run took longer than its `timeout`.'],
            ],
          },
        ],
      },
      {
        id: 'permanent',
        title: 'Permanent',
        pieces: [
          {
            kind: 'text',
            text: 'Throw it from `run` when another try can’t help. The job goes to the [dead-letter queue](/guides/dead-letter-queue) at once.',
          },
          {
            kind: 'code',
            language: 'ts',
            code: 'if (!invoice) throw new Permanent("That invoice was deleted");',
          },
        ],
      },
    ],
  },
  {
    to: '/api/job-options',
    title: 'JobOptions',
    code: true,
    tags: ['Type'],
    summary: 'When and how one job runs, as given to `enqueue`.',
    updated: 'December 9, 2026',
    parts: [
      {
        id: 'type',
        title: 'The type',
        pieces: [
          {
            kind: 'code',
            title: 'ferrylight',
            language: 'ts',
            code: 'interface JobOptions {\n  delay?: number | string;\n  runAt?: Date;\n  priority?: number;\n  key?: string;\n  attempts?: number;\n}',
          },
          {
            kind: 'text',
            text: 'What each does is on [`queue.enqueue()`](/api/queue-enqueue#options).',
          },
        ],
      },
    ],
  },
  {
    to: '/api/retry-policy',
    title: 'RetryPolicy',
    code: true,
    tags: ['Type'],
    summary: 'How many times to try a job, and how long to wait between tries.',
    updated: 'December 2, 2026',
    keywords: ['backoff', 'jitter'],
    parts: [
      {
        id: 'type',
        title: 'The type',
        pieces: [
          {
            kind: 'code',
            title: 'ferrylight',
            language: 'ts',
            code: 'interface RetryPolicy {\n  attempts?: number;\n  backoff?: {\n    type: "fixed" | "linear" | "exponential";\n    base: number | string;\n    max?: number | string;\n    jitter?: boolean;\n  };\n}',
          },
          {
            kind: 'text',
            text: 'The guide to [retries](/guides/retries) says which to pick.',
          },
        ],
      },
    ],
  },
  {
    to: '/cli',
    title: 'Command line',
    label: 'CLI',
    summary:
      'The `ferry` command comes with the library. It reads the same settings your app does.',
    updated: 'December 9, 2026',
    keywords: ['ferry', 'terminal', 'shell'],
    parts: [
      {
        id: 'work',
        title: 'ferry work',
        pieces: [
          {
            kind: 'text',
            text: 'Starts a [worker](/guides/workers) on the jobs in a folder.',
          },
          {
            kind: 'code',
            language: 'bash',
            code: 'ferry work ./jobs --queues default,mail --concurrency 10',
          },
          {
            kind: 'table',
            label: 'Options of ferry work',
            columns: ['Option', 'Default', 'What it does'],
            rows: [
              ['`--queues`', 'all', 'The queues to take jobs from.'],
              ['`--concurrency`', '`10`', 'Jobs to run at once.'],
              ['`--watch`', 'off', 'Starts again when a file changes.'],
            ],
          },
        ],
      },
      {
        id: 'jobs-list',
        title: 'ferry jobs list',
        pieces: [
          {
            kind: 'text',
            text: 'Lists jobs, the newest first. Narrow it with `--state`, `--name` and `--since`.',
          },
          {
            kind: 'code',
            language: 'bash',
            code: 'ferry jobs list --state dead --since 1d',
          },
        ],
      },
      {
        id: 'jobs-retry',
        title: 'ferry jobs retry',
        pieces: [
          {
            kind: 'text',
            text: 'Sends dead-lettered jobs back to their queue, by id or by name.',
          },
          {
            kind: 'code',
            language: 'bash',
            code: 'ferry jobs retry --name send-invoice --since 2h',
          },
        ],
      },
      {
        id: 'queues',
        title: 'ferry queues',
        pieces: [
          {
            kind: 'text',
            text: '`pause` and `resume` hold a queue and let it go. `stats` prints how much is waiting and for how long.',
          },
          {
            kind: 'code',
            language: 'bash',
            code: 'ferry queues stats default --json',
          },
        ],
      },
      {
        id: 'migrate',
        title: 'ferry migrate',
        pieces: [
          {
            kind: 'text',
            text: 'Adds the tables a new version needs. Run it before you deploy that version’s workers.',
          },
          { kind: 'code', language: 'bash', code: 'ferry migrate --dry-run' },
        ],
      },
    ],
  },
  {
    to: '/examples',
    title: 'Examples',
    summary: 'Small, whole programs to copy from.',
    updated: 'December 2, 2026',
    keywords: ['sample', 'recipe', 'copy'],
    parts: [
      {
        id: 'send-email',
        title: 'Send an email after sign-up',
        pieces: [
          {
            kind: 'text',
            text: 'The visitor sees their account right away, and the email goes out a moment later.',
          },
          {
            kind: 'tabs',
            samples: [
              {
                label: 'Node',
                language: 'ts',
                code: 'const welcome = queue.define("welcome-email", {\n  queue: "mail",\n  async run(job) {\n    const user = await users.find(job.data.userId);\n    await mailer.send(user.email, "welcome", { name: user.name });\n  },\n});\n\napp.post("/signup", async (req, res) => {\n  const user = await users.create(req.body);\n  await welcome.enqueue({ userId: user.id });\n  res.redirect("/home");\n});',
              },
              {
                label: 'Python',
                language: 'python',
                code: '@queue.define("welcome-email", queue="mail")\nasync def welcome(job):\n    user = await users.find(job.data["user_id"])\n    await mailer.send(user.email, "welcome", name=user.name)\n\n@app.post("/signup")\nasync def signup(form):\n    user = await users.create(form)\n    await welcome.enqueue({"user_id": user.id})\n    return redirect("/home")',
              },
            ],
          },
        ],
      },
      {
        id: 'import-file',
        title: 'Import a file in pieces',
        pieces: [
          {
            kind: 'text',
            text: 'One job reads the file and queues a job for every hundred rows, so a bad row costs you one piece and not the whole import.',
          },
          {
            kind: 'code',
            title: 'jobs/import.ts',
            language: 'ts',
            code: 'queue.define("import-catalog", {\n  async run(job) {\n    for await (const rows of readRows(job.data.file, 100)) {\n      await queue.enqueue("import-rows", { rows });\n    }\n  },\n});',
          },
        ],
      },
      {
        id: 'nightly-cleanup',
        title: 'Clean up every night',
        pieces: [
          {
            kind: 'code',
            title: 'jobs/cleanup.ts',
            language: 'ts',
            code: 'queue.define("cleanup", {\n  async run() {\n    await carts.deleteOlderThan("30d");\n  },\n});\n\nqueue.schedule("cleanup", { cron: "30 4 * * *" });',
          },
          { kind: 'text', text: 'More on [schedules](/guides/schedules).' },
        ],
      },
    ],
  },
];
