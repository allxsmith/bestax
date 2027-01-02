# Package alerts

A dashboard for the alerts a scanner raises about the packages an app is built from, from Siftmere,
an invented security app. Skelderby Ferries, an invented company, has 168 of them. They fall through
four sieves, each with one plain question, and eight land in the bowl: the ones that need a fix. It's
built with [bestax](https://bestax.io), React components for Bulma v1, and its chart with
bestax-charts.

- **The sieves:** every stone is one alert, as big as the scanner said it was bad. Lift a sieve out
  of your view, and its stones fall to the next one or into the bowl. Under the lake, the eight, what
  moves each package past the fault, and by when.
- **What they caught:** every alert a sieve took out and why, what that sieve can't know, and a
  button that puts an alert back.
- **An alert:** how the package got in, its answer to each question, and what fixes it.
- **Packages:** how far behind each one is, the licenses, and which of the company's own packages
  bring the others in.
- **House rules:** the sieves in order, what each one saves, and what was put back by hand.

The company, its packages and its alerts are made up, and so is the moment: Monday, April 12, 2027,
09:00. An alert that was caught isn't proof that nothing is wrong.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev siftmere`, which writes the project out
with its blocks, installs it and starts it.

## Your own scanner

`src/scanner.ts` is all the app asks of a scanner, and its last line names the one in use. Write your
own beside it and name it there:

```ts
export const ourScanner: Scanner = {
  alerts: async () => (await get('/alerts')).map(toAlert),
  packages: async () => (await get('/packages')).map(toPackage),
  putBack: (id, isBack) => put(`/alerts/${id}/back`, { isBack }),
  sent: () => get('/planner/sent'),
  send: (finding, isSent) => put(`/planner/${finding}`, { isSent }),
};
```

`toAlert` fills in what the sieves ask about: whether it ships, whether your code calls the part that's
wrong, and how the outside gets to it. The alerts that became findings take their words from the
`skelderby-world` block, so put your own services and findings in `src/blocks/skelderby-world/world.ts`.

`src/data/mockScanner.ts` is the made-up one. What you put back and send stays in the browser, and so
do the sieves you lift out. "Undo all your changes", at the foot of each page, clears them. To see
how the app copes with a scanner that fails or takes its time, run
`localStorage.setItem('siftmere-scanner', 'down')`, or `'slow'`, in the browser's console, and
`localStorage.removeItem('siftmere-scanner')` to end it.

## Another sieve

A sieve is one file in `src/sieves/` and one line in its `index.ts`. This one waits a week for a
release to settle:

```ts
import type { Sieve } from './index.ts';

export const settled: Sieve = {
  id: 'settled',
  ask: 'Has it been a week?',
  no: 'Found this week',
  why: 'A new alert is often taken back within days.',
  noise: 'alerts from this week',
  blind: 'Some faults are used the day they’re found.',
  passes: alert => alert.age >= 7,
  caught: alert => `it was found ${alert.age} days ago`,
  yes: alert => `Yes. It was found ${alert.age} days ago.`,
};
```

```ts
export const SIEVES: Sieve[] = [shipped, twice, called, outside, settled];
```

The tower, the lists, the counts and the rules all read that list.

The colors are in `src/index.css`, in Bulma's variables, then the lake's, the wood's and the stones'.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it. The
heap, the sieves, the bowl and the mark in the bar across the top are SVGs drawn for it too, in
`src/composites/`, and the alerts set where each stone lies. The chart is drawn by bestax-charts from
the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
