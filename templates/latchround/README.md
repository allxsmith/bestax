# Site scan coverage

A website as a floor plan, from Latchround, an invented security app that scans a running site. Each
room is a part of the site, and the tiles on its floor are pages. A room last night's scan walked into
is lit, and one it never reached is dark, with a lock on the door that stopped it. The site belongs to
Skelderby Ferries, an invented company. It's built with [bestax](https://bestax.io), React components
for Bulma v1.

- **Last night:** the plan, and what stopped the scan. Give it a customer sign-in, and the rooms behind
  it light up: 40 of 66 pages missed becomes 23.
- **Never reached:** the same in words, every missed page by what kept the scan out.
- **Scans:** how far each one got, and a button that asks for another now.
- **Findings:** what the scans found, and when each was last looked at. An old finding in a dark room
  has a question mark, since not seeing it again doesn't mean it's fixed.
- **A finding:** where it is, how to fix it, and every scan that looked for it.

The company, its pages and its scans are made up, and so is the moment: Monday, April 12, 2027, 09:00.
A page a scan didn't reach isn't a safe one, and a page that isn't on the plan can't be listed as
missed.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev latchround`, which writes the project out
with its blocks, installs it and starts it.

## Your own scanner

`src/scanner.ts` is all the app asks of a scanner, and its last line names the one in use. Write your
own beside it and name it there:

```ts
export const ourScanner: Scanner = {
  rooms: async () => toRooms(await get('/sitemap')),
  keys: () => get('/access'),
  scans: async () => (await get('/runs')).map(toScan),
  findings: async () => (await get('/findings')).map(toFinding),
  next: () => get('/runs/next'),
  ask: isAsked => put('/runs/asked', { isAsked }),
};
```

A page lists the keys it needs, such as a sign-in, and a scan lists the ones it had and the findings it
saw. The app works out every count, what stopped each scan and when a finding was last looked at from
those (`src/reach.ts`).

`src/plan/spots.ts` says where each room and door goes, once across a page and once down a phone. For
any other set of rooms it draws them in even rows, without doors, which is a start until you give yours
places of their own.

`src/data/mockScanner.ts` is the made-up one. Its findings come from the `skelderby-world` block. The
keys you give and the scan you ask for stay in the browser, and nothing is really scanned. "Undo all
your changes", at the foot of each page, clears them. To see how the app copes with a scanner that
fails or takes its time, run `localStorage.setItem('latchround-scanner', 'down')`, or `'slow'`, in the
browser's console, and `localStorage.removeItem('latchround-scanner')` to end it.

The colors are in `src/index.css`, in Bulma's variables, then the plan's.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it. The
floor plan and the mark in the bar across the top are SVGs drawn for it too, in `src/plan/` and
`src/composites/`. The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
