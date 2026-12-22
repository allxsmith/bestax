## The frame: app-shell

`src/blocks/app-shell/` holds `AppShell`, the frame every signed-in page sits in, on bestax's
`AppFrame`: a header across the top, a nav column down the side, and the page on the scheme's
second shade. On a wide screen the burger folds the column to a rail of icons. On a phone the
column is a drawer.

- `nav` is the column's links in groups, each with an `icon`, which the rail keeps, and an
  optional `count`. The current item comes from the address, whatever the nav's order: the item
  whose path matches most closely, so `/orders/new` is current on its own page and `/orders` on
  `/orders/123`. `end` keeps a path from matching the paths under it, and `search` makes an item
  current only with that query, for a view of a list, which wins over the list's own item.
- The header takes the `brand`, a `search` and the `actions`. The block gives the usual ones:
  `SearchButton`, which opens a command palette (Ctrl or ⌘ K), `Notifications`, the bell with its
  list, and `AccountMenu`. The color-scheme block's `SchemeToggle` is the light and dark switch.
- The header's row gives way to fit the window. From a tablet up the search takes the room the
  brand and the actions leave, and its hint ends in an ellipsis, so the row fits while the brand
  and the actions do. On a phone the search is an icon beside the actions and the account is its
  avatar alone, which leaves the brand room for its mark and a short name: hide anything more
  there with `displayMobile="none"`, as a tag beside the name. A brand too long for what's left is
  cut at its end. `app-shell.css` holds the rules for this that no helper prop gives.
  A page's title in `search` keeps its own width on a phone, so one that may run long asks for
  none and grows: `flexGrow="1"` with a `width` and `minWidth` of 0, and its line clipped.
- A page renders its content straight into the frame, which pads it and centers it in a
  `Container`.
- An app that is one long page, such as a dashboard's rows of panels, gives `rows` in place of
  `nav`: a link per row, each with the `id` of the row's element, an `icon`, and a `count` or an
  `alert`. They're in-page links, so the browser scrolls the row under the header and the address
  keeps its `#id`. The current one is the row at the top of the window, marked
  `aria-current="location"`. An `alert`, such as "1 firing", shows in the danger color in place of
  the count and puts a dot on the row's icon, which the rail keeps. `rowsLabel` is the heading over
  them. The current row follows the document's scroll, through the library's `useScrollSpy`, so
  `rows` is for a page that scrolls as a whole and not for a `fill` page.
- An app whose column holds something else, such as a chat's conversations, gives it as
  `navContent` in place of `nav`, with `navLabel` naming the column. That content draws its own
  rail: while the column is folded on a wide screen, it renders a `Menu` whose items each have an
  `icon`, and hides the rest.
- `fill` makes the page fill the frame under the header, with no Section or Container round it,
  for a page that lays itself out and scrolls its own parts, as a chat's thread does over its
  composer. `aside` puts an `AppFrame.Aside`, or a component that renders one, beside it.
- The fold is the shell's own unless you pass `collapsed` with `onCollapsedChange`, as an app
  that folds the column to make room for a side panel does.
- `resizable` puts a handle on the column's edge, which a drag moves, and the arrow keys, Home and
  End once it has focus. A double click puts the width back, and Enter, or a drag most of the way
  in, folds the column. The column takes at most 30% of the window, worked out again as the window's
  size changes, and the browser remembers the width a visitor picks. The rail and the drawer keep
  their own widths. It's off unless you ask for it, and `ResizableNav.tsx` holds the limits.
