# Security fix planner

Which security fixes get done in time, from Darnwick, an invented app. Five teams at Skelderby
Ferries, an invented ferry company, have twenty-five findings to fix and a few hours a week each to
fix them in. Darnwick works out when each one is done, shows which run late, and says what lending
hours from one team to another would change. It's built with [bestax](https://bestax.io), React
components for Bulma v1, and its charts with bestax-charts.

- **The plan:** a strip of cloth for each team, with every fix darned onto it, as wide as the days it
  takes. A red pin is a due date the fix runs past. Change a team's hours, or lend some, and the cloth
  and every sentence on the page follow.
- **Findings:** all of them, by where they came from, and a page for each: what's wrong, how to fix
  it, when it's done, and what more hours would do. Mark one done and it leaves the plan.
- **Teams:** the hours of fixes due by each date, against the hours the team will have had.
- **Looking back:** what finished fixes were guessed to take and what they took, and how many were in
  time.
- **Promises:** how many days each severity gets, which you can change, and what the plan can't know.

The dates are worked out from guesses at hours, and the pages say so. Hours and lateness are always a
team's, never one person's. The company, its people, its findings and the packages they name are made
up, and so is the moment: Monday, April 12, 2027, 9:00 AM. What you change is kept in your browser.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev darnwick`, which writes the project out
with its blocks, installs it and starts it.

## Your own tracker

Everything the app reads and changes goes through the `Tracker` interface in `src/data/tracker.ts`.
Write one over your own service and hand it to `DeskProvider` in `src/Layout.tsx`, in place of
`browserTracker`:

```ts
import type { Tracker } from './data/tracker';

async function call<T>(path: string, body?: unknown): Promise<T> {
  const answer = await fetch(`/api/${path}`, {
    method: body === undefined ? 'GET' : 'PUT',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!answer.ok) throw new Error(`${path} answered ${answer.status}`);
  const text = await answer.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const tracker: Tracker = {
  teams: () => call('teams'),
  findings: () => call('findings'),
  promises: () => call('promises'),
  usualPromises: () => call('promises/usual'),
  history: async () => {
    const past = await call<{ weeks: string[]; found: number[]; fixes: [] }>(
      'history'
    );
    return { ...past, weeks: past.weeks.map(week => new Date(week)) };
  },
  setHours: (team, hours) => call(`teams/${team}/hours`, hours),
  markDone: (id, isDone) => call(`findings/${id}/done`, isDone),
  setPromise: (severity, days) => call(`promises/${severity}`, days),
};
```

A change shows at once, and changes reach your service one at a time, in the order they were made. If
it turns one down, the page reads everything again and says so. Keep the time limit: a change waits
for the one before it, so one that never ends would hold up the rest.

`src/data/plan.ts` works out the dates: one fix at a time for each team, soonest due first, at its
weekly hours over five days. The teams, services and findings come from
`src/blocks/skelderby-world`, which also holds the moment the demo is set at. The sentences are
written in `src/data/write.ts` and on the pages.

The colors are in `src/index.css`, in Bulma's variables, with Darnwick's own for thread and for what's
late.

## Images

The favicon, the mark in the bar across the top, the spools and the cloth are SVG drawn for this
template, and `image-provenance.json` records the favicon. The charts are drawn by bestax-charts from
the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
