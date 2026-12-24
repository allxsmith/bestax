## Looking after a card: card-dialogs

`src/blocks/card-dialogs/` holds the two dialogs a page opens for a card: `LimitsDialog`, what it
may spend, and `ReplaceDialog`, a new card for one that's lost, stolen or damaged.

- The page renders a dialog while it's open, and takes it away in `onClose` and `onSaved`. Both
  need a React Router data router, since a save loads the page's figures again before `onSaved`
  runs. A new card's last four digits come to the page that way, from its own API.
- The API calls stay in the template: `onSave(limits)` and `onReplace({ reason, speed })` return
  its promise, and an `Error` it rejects with is what the dialog says went wrong.
- `LimitsDialog` asks for cash a day only when the saved `limits` have `cashDay`, and for kinds of
  shop to turn down only when `kinds` has any. `most` is the highest a month or a purchase may go,
  and `monthly`, `perPurchase` and `cashDay` give a field its own label, hint and range. A field with its own `min` takes any whole dollar
  unless you give its `step` too.
- Give `overMonthly` the words for a purchase limit that's over the month's, to say it under the
  field and hold the save. The API checks it either way.
- `ReplaceDialog` comes with a bank's three reasons and two speeds. Give `reasons` or `speeds` to
  change them, each with at least one. With one speed it doesn't ask how fast. `newNumber` says
  the old number stops, which shows the warning and `moves`, the line on what else follows.
- Every line has a bank's words to start with. The row that says a card is on its way is the
  page's own.
- Both render outside the page, at the end of the document, so put the project's colors on a
  `Theme` with `isRoot`, or the dialogs miss them.
