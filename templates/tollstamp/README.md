# Release security checklist dashboard

A release as a passport, from Tollstamp, an invented app. Skelderby Ferries, an invented ferry
company, asks eight things of everything it releases, and each has a box. Whoever did the check stamps
it, by hand or by machine, and a release can't leave until every box is filled. It's built with
[bestax](https://bestax.io), React components for Bulma v1.

- **Next release:** the passport of the one on its way, who the empty box is waiting on, and why one
  was waived. Stamp the last box and it's cleared. It still waits for a person to send it, and until
  then you can take your stamp back.
- **Evidence:** the same stamps as a page to print, or a spreadsheet to save. Nobody types it up.
- **Past:** every release, with a box for each check. Each opens its own evidence.
- **Waivers:** the ones that haven't ended, each with a reason, who asked, who allowed it and when it
  ends.

Each check's stamp has its own outline, so they can be told apart without color. A waived box counts as
filled, and is always dashed and labelled "Waived". The evidence is a company's own checks: it isn't a
certificate, and a stamp says a check was done, not that nothing is wrong. The company, its releases
and its people are made up, and so is the moment: Monday, April 12, 2027, 9:00 AM. Nothing is released.
What you do is kept in your browser.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev tollstamp`, which writes the project out
with its blocks, installs it and starts it.

## Your own releases

Everything the app reads and changes goes through the `ReleaseStore` interface in `src/data/store.ts`.
Write one over your own build tool and hand it to `ReleaseProvider` in `src/Layout.tsx`, in place of
`browserStore`:

```ts
import type { Check, Release, ReleaseStore } from './data/store';

/** The fields that JSON carries as text and the app reads as dates. */
const DATES = new Set(['wanted', 'left', 'at', 'ends', 'settled']);

async function call<T>(
  path: string,
  method = 'GET',
  body?: unknown
): Promise<T> {
  const answer = await fetch(`/api/${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!answer.ok) throw new Error(`${path} answered ${answer.status}`);
  const text = await answer.text();
  if (!text) return undefined as T;
  return JSON.parse(text, (key, value) =>
    DATES.has(key) && value ? new Date(value) : value
  ) as T;
}

export const store: ReleaseStore = {
  checks: () => call<Check[]>('checks'),
  releases: () => call<Release[]>('releases'),
  stamp: (release, stamp) =>
    call(`releases/${release}/stamps/${stamp.check}`, 'PUT', stamp),
  unstamp: (release, check) =>
    call(`releases/${release}/stamps/${check}`, 'DELETE'),
  send: (release, at, by) =>
    call(`releases/${release}/sent`, 'PUT', { at, by }),
};
```

The demo's visitor and its moment go on every stamp, and with every release that's sent. Before you use
your own store, put your signed-in user's name and `new Date()` in place of `ME.name` and `NOW` in
`src/composites/ReleaseProvider.tsx`. Better still, have your service set both itself, since anyone can
change what a browser sends. `NOW` is also what the pages count days from, and `ME` is who "Waiting on
you" is for.

A change shows at once, and changes reach your service one at a time. If it turns one down, the page
reads everything again and says so. Keep the time limit: a change waits for the one before it, so one
that never ends would hold up the rest. The page only offers to send a release whose boxes are all filled,
and your service should check that too, along with who may stamp what and that nobody allows a waiver
they asked for.

The checks are data: change their names, their order or how many there are. A check's outline is in
`src/composites/Stamps.tsx`, by its `id`, and one without an outline there gets a plain one. Times are
shown in UTC, which the demo's made-up day is set in. The teams and services come from
`src/blocks/skelderby-world`, which also holds the visitor's name and the moment the demo is set at.

The colors are in `src/index.css`, in Bulma's variables, with Tollstamp's own for the paper and the inks.

## Images

The favicon, the mark in the bar across the top, the stamps, the lines on the paper and the rosettes are
SVG drawn for this template, and `image-provenance.json` records the favicon. A release's rosette is
worked out from its number. The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
