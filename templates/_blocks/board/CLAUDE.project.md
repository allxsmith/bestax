## Columns of cards: board

`src/blocks/board/` holds `Board`, work in columns by where it stands: deals by stage, homework by
what's left to do.

- `columns` are the page's own state, each with its `items` in the order they show. `renderCard`
  returns what's on a card, and `Board` draws the card around it. Start it with a line of small
  text, such as a company's name, since the menu button sits at its end.
- `onMove(item, to)` moves a card. The page takes it out of its column and puts it in `to`, most
  often at the top. Without `onMove` nothing moves, and the cards have no "Move to" menu.
- Dragging and the menu do the same thing, and the menu is the way there by keyboard, by touch and
  with a screen reader. Keep it: don't leave a move that only a pointer can make. The board says
  each move aloud once the page has made it. Return `false` from `onMove`, or a promise of it, for a
  move the page turns down, so the board doesn't wait for it. A move that takes time, such as a
  save, returns its promise, so the board says nothing until it's done.
- `renderActions` adds to a card's menu, in `Dropdown.Item`s: a link to its page, or "Mark as lost".
- `count` is for a column that shows only some of its cards, with a button in `footer` for the rest.
- `minColumnWidth` is where the columns stop shrinking and the board scrolls sideways.
- On a phone the columns become tabs. Pass `phoneColumn` and `onPhoneColumnChange` to keep the one
  on show in the address, or `defaultPhoneColumn` to say where it starts.
