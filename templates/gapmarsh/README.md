# Exposure map

A map of every way from the internet to a company's data, from Gapmarsh, an invented security app. It
shows Skelderby Ferries, an invented company, as a fen: anyone outside is on the shore, the data is on
islands at the far side, and a boardwalk joins whatever can reach whatever. Close a gate, and the ways
that pass it go under water. It's built with [bestax](https://bestax.io), React components for Bulma v1.

- **The map:** 17 ways in, and six gates. Each closes from the map or from the list beside it, which
  says how many ways it would cut. An island that can still be reached flies a flag, and one that
  can't has a heron.
- **What to close first:** the gate that cuts the most of what's left, each time, until no way is left.
- **Every way in:** each one step by step, by the data it leads to.
- **A place:** what's wrong there, how to close it, what it touches, and a button that hands it to
  the team.

The company, its places and its ways in are made up, and so is the moment: Monday, April 12, 2027,
09:00. The map shows what was looked at. A way nobody has drawn isn't a closed one.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev gapmarsh`, which writes the project out
with its blocks, installs it and starts it.

## Your own inventory

`src/inventory.ts` is all the app asks of an inventory, and its last line names the one in use. Write
your own beside it and name it there:

```ts
export const ourInventory: Inventory = {
  places: async () => (await get('/assets')).map(toPlace),
  ways: async () => (await get('/connections')).map(toWay),
  points: async () => (await get('/fixes')).map(toPoint),
  handed: () => get('/fixes/handed'),
  hand: (point, isHanded) => put(`/fixes/${point}`, { isHanded }),
};
```

A place is `outside`, an `edge` that faces it, something `inside`, or `data`. A way goes from one to
another, and a point lists the ways it would cut. The app walks the map from those (`src/walk.ts`) and
works out every count, the order to close things in and the sentences from the walk.

`src/fen/spots.ts` says where each place lies. A place it doesn't know puts the whole map in rows by
kind, which is a start until you give yours spots of their own. The map suits some dozens of places,
since it follows every route there is.

`src/data/mockInventory.ts` is the made-up one. Its open doors are findings from the `skelderby-world`
block. The gates you close and hand over stay in the browser, and nothing is really closed. "Undo all
your changes", at the foot of each page, clears them. To see how the app copes with an inventory that
fails or takes its time, run `localStorage.setItem('gapmarsh-inventory', 'down')`, or `'slow'`, in the
browser's console, and `localStorage.removeItem('gapmarsh-inventory')` to end it.

The colors are in `src/index.css`, in Bulma's variables, then the fen's.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it. The
map, its flags, herons and gates, and the mark in the bar across the top are SVGs drawn for it too, in
`src/fen/` and `src/composites/`. The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
