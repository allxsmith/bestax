## Saving a listing for later: saved-items

`src/blocks/saved-items/` holds what a listing site needs to let a visitor keep things: `store.ts`
remembers them and `index.tsx` draws the controls.

- **A store** holds ids and knows nothing of what they name. `createBrowserStore(key, initial)`
  keeps them in `localStorage`, shared by every tab, and in memory where there is no storage.
  Make one per kind of thing, outside any component. A site with accounts writes a `SavedStore`
  over its API (`get`, `toggle`, `clear`, `subscribe`) and nothing else changes.
- **`useSaved(store)`** gives `ids`, `count`, `has(id)`, `toggle(id)` and `clear()`, and every
  component that reads the store follows a change.
- **`SaveToggle`** is the button on a listing: `saved`, `onToggle`, the listing's `name`, and an
  `icon` (a heart, a bookmark or a star) that fills when on. It takes a Button's props.
- **`SavedCount`** is the link for a navbar, with a badge of how many are saved. Its `href` is
  the one the browser opens, from the router's `useHref`. `onNavigate` follows a plain click in
  the page's router, and `isInverted` draws it white for a navbar on a dark band.
- **`SavedSearches`** lists saved searches, each with a switch for its email alerts and a button
  to remove it. The searches are the page's state: the block draws them and reports changes. After
  a remove, focus goes to the next search's button. Once the last is gone there is none, so
  `onRemove` then moves focus itself, to the section's heading.
