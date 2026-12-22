## Times by room or by day: timetable

`src/blocks/timetable/` holds `Timetable`: times down the side, a column for each room, day or
coach, and your own items in the cells. It places things and draws none of them: the tabs,
filters and booking around a timetable, and every state of an item, stay in the page.

- `columns` are `{ id, label, note }`, `rows` are `{ id, label }`, usually times, and each of
  `items` names its `column` and its `row`. Items that share both stack in one cell. Extend
  `TimetableItem` with what your items carry, and `renderItem(item, { fold, column })` draws one.
- `spans` are rows that say one thing across every column, such as a break: `{ row, label, icon }`.
- An item longer than a row takes `rowSpan`. It stops short of a span's row and of a slot that
  holds another item. `fill` makes a lone item cover its cell to the edges.
- A column with `current` is shaded from its header down and tagged with `currentLabel`, "Today"
  unless you say otherwise.
- From a tablet up it is a `Table`, with a header for each column and each time, so give it a
  `label`. On a phone it folds into a list by time, each time a heading (`listHeading`, an `h3`
  unless you say otherwise) over the items that start then, and `fold` is `'list'`.
  `listUpTo="tablet"` gives a tablet the list too, for items too wide for a narrow column.
- In the list each item sits under its column's label. `hideColumnInList` leaves that off for a
  `renderItem` that writes the column inside the item. `phoneColumn` lists one column alone, for
  a column to a day where the visitor picks the day, and skips a time that column has nothing at.
- `empty` shows in place of the rows while there are no items, such as when a filter matches
  none. Filter the `items` you pass, never the rows. With `phoneColumn` the list shows it too
  while that column has nothing, so give it words for an empty day when no filter is set.
- `ruled` draws a rule under each row and leaves the headers plain, `centered` centers them, and
  `stickyTop` is where the headers stick as the page scrolls, such as a fixed navbar's height.
- An item's card fills its cell's height, so a row's cards end level. Leave the card's own
  height alone.
