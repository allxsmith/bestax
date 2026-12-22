## Projects as cover cards: work-grid

`src/blocks/work-grid/` holds `WorkGrid` and the parts of a project's card. `WorkGrid` takes the
projects (`items`, with `itemKey`) and a function that renders one, and sets them two across, or
three with `columns={3}`, fewer on a tablet and one on a phone, counted by the grid's own width as
Bulma's fixed grid does.

- A card is `WorkCard`: its `cover`, then its words. `surface="bare"` sets them on the page, and
  `"card"` in a shadowed `Card` laid out as a column, so the footers along a row line up.
- `PaletteCover` is a poster on one palette color (`tone`): the client's `wordmark` with an
  `icon`, a `line`, and the icon again, large. `size="row"` gives the covers along a row of
  unequal columns one height, and `"hero"` is wide and short, for a case study's opening.
- `SlotCover` is a fixed-height band for a cover of the template's own, such as a preview.
- Under the cover, in any order and each optional: `WorkMeta` (the small line above the title),
  `WorkTitle` (with `to` a router link, and a `tag` or a round `arrow` at its right),
  `WorkTags`, `WorkDescription` (which takes the spare height), `WorkFigures` of `WorkFigure`s
  (an icon or a colored dot, then words) and `WorkFooter` for actions.
- `WorkCard`'s `to` makes a click anywhere on the card open that route. Pass the title the same
  `to`: the title is the link a keyboard and a screen reader meet, and the arrow is decoration.
  A link or a control anywhere in the card, such as in the title's `tag` or a `WorkFooter`, stays
  its own.
- Filtering is the page's. Keep the chosen kind in the page's state, hand `WorkGrid` the projects
  left, and put the controls, the "Showing n of m" line and the empty state above it.
- Fonts are the template's: `PaletteCover` and `WorkTitle` take a `className`.
