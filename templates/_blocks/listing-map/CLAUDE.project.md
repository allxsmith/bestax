## Listings on a map: listing-map

`src/blocks/listing-map/` holds `ListingMap`, a page's listings as pins on a drawn town.

- `pins` each have an `id`, a `label` such as "$649k", a `name` for a screen reader, and `x` and
  `y`, how far across and down the map they lie, in percent. `labels` writes the neighborhoods'
  names on it the same way.
- `selected` and `onSelect` hold the picked pin, which the page keeps, so a card in its list can
  pick one too and the map brings it to the middle. `children` is what the card over the map's
  foot shows for it, on the side away from the pin. Escape lets it go, and focus goes back to
  its place on the map.
- Pins too close to tell apart gather into one that says how many, and pressing it zooms in. At the
  closest zoom, where they can't part, each press picks the next of them, and its name says which. `gatherPins` in
  `gather.ts` does the gathering.
- The town is the `town-map` scene, a picture of no real place, and `seed` varies it. On
  the dark scheme, from the `color-scheme` block, it is painted at dusk. A site with
  real addresses puts its map service's component in place of the scene and keeps the rest.
