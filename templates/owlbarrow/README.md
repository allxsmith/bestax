# Threat monitoring dashboard

A day of logs, and the hours when one of them went silent, from Owlbarrow, an invented app. Twelve
sources at Skelderby Ferries, an invented ferry company, send their lines to it, and twelve watches
read them. When a source stops, the watches that read it say nothing, which looks just like a quiet
night. Owlbarrow shows the difference. It's built with [bestax](https://bestax.io), React components
for Bulma v1, and its chart with bestax-charts.

- **The last day:** a hill for each source, as high as it was busy. Where one went silent the ground is
  cut away to night sky, at the height it usually has. Press "What came in" to see the same day as it
  looks without that.
- **Alerts:** the day's alerts, and for each one what the logs say, what would settle it, and which
  source was silent at the time. Take one, or close it with how it ended.
- **Sources:** when each was last heard, how long it can be quiet before that means something, and a
  page for each with what came against the usual.
- **What covers what:** which watch reads which source. Press a source to silence it, and see which
  watches go blind.

"Usual" is a guess from the days before, and the pages say so. A silence whose lines never came stays
drawn, and a day with one is never called calm. The company, its logs, its alerts and the addresses in
them are made up, and so is the moment: Monday, April 12, 2027, 9:00 AM. What you change is kept in
your browser.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev owlbarrow`, which writes the project out
with its blocks, installs it and starts it.

## Your own logs

Everything the app reads and changes goes through the `LogStore` interface in `src/data/store.ts`.
Write one over your own service and hand it to `WatchProvider` in `src/Layout.tsx`, in place of
`browserStore`:

```ts
import type { Alert, Count, LogStore, PastSilence } from './data/store';

/** A field that JSON carries as text and the app reads as a date. */
const DATES = new Set(['time', 'day', 'due']);

async function call<T>(path: string, body?: unknown): Promise<T> {
  const answer = await fetch(`/api/${path}`, {
    method: body === undefined ? 'GET' : 'PUT',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!answer.ok) throw new Error(`${path} answered ${answer.status}`);
  const text = await answer.text();
  if (!text) return undefined as T;
  return JSON.parse(text, (key, value) =>
    DATES.has(key) ? new Date(value) : value
  ) as T;
}

export const store: LogStore = {
  sources: () => call('sources'),
  counts: source => call<Count[]>(`sources/${source}/counts`),
  watches: () => call('watches'),
  alerts: () => call<Alert[]>('alerts'),
  pastSilences: () => call<PastSilence[]>('silences'),
  taken: () => call('silences/mine'),
  takeAlert: (id, isTaken) => call(`alerts/${id}/mine`, isTaken),
  closeAlert: (id, ended) => call(`alerts/${id}/ended`, { ended }),
  takeSilence: (source, isTaken) => call(`sources/${source}/mine`, isTaken),
};
```

`counts` is the last day in steps of ten minutes, oldest first, with a row for every step, also the
ones in which nothing came. A change shows at once, and changes reach your service one at a time. If it
turns one down, the page reads everything again and says so. Keep the time limit: a change waits for
the one before it, so one that never ends would hold up the rest.

`src/data/day.ts` finds the silences: no lines for as long as the source's `quiet`. Times are shown in
UTC, which the demo's made-up day is set in. The teams and services come from
`src/blocks/skelderby-world`, which also holds the moment the demo is set at.

The colors are in `src/index.css`, in Bulma's variables, with Owlbarrow's own for the hills and for
night, which is only ever something missing.

## Images

The favicon, the mark in the bar across the top, the owl and the hills are SVG drawn for this template,
and `image-provenance.json` records the favicon. The chart on a source's page is drawn by bestax-charts
from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
