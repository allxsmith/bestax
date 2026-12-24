## Looking after a card: card-dialogs

`src/blocks/card-dialogs/` holds the dialogs a page opens for a card: `LimitsDialog`, what it may
spend, `ReplaceDialog`, a new card for one that's lost, stolen or damaged, `TravelDialog`, where
its holder is going and when, and `NumberDialog`, its number to copy.

- The page renders a dialog while it's open, and takes it away in `onClose` and `onSaved`. All but
  `NumberDialog` need a React Router data router, since a save loads the page's figures again before `onSaved`
  runs. A new card's last four digits come to the page that way, from its own API.
- The API calls stay in the template: `onSave(limits)` and `onReplace({ reason, speed })` return
  its promise, and an `Error` it rejects with is what the dialog says went wrong.
- `LimitsDialog` asks for cash a day only when the saved `limits` have `cashDay`, and for kinds of
  shop to turn down only when `kinds` has any. A kind's `note` says what else holds for it now. `most` is the highest a month or a purchase may go,
  and `monthly`, `perPurchase` and `cashDay` give a field its own label, hint and range. A field with its own `min` takes any whole dollar
  unless you give its `step` too.
- Give `overMonthly` the words for a purchase limit that's over the month's, to say it under the
  field and hold the save. The API checks it either way.
- `ReplaceDialog` comes with a bank's three reasons and two speeds. Give `reasons` or `speeds` to
  change them, each with at least one. With one speed it doesn't ask how fast. `newNumber` says
  the old number stops, which shows the warning and `moves`, the line on what else follows.
- `TravelDialog` hands `onSave` the countries and the first and last day, as `YYYY-MM-DD`. A
  notice names 12 countries at most, each in 40 letters, and the field says so at the twelfth. Give it the saved `notice` to change that one, and `onRemove` to offer to take it back. `covers` is the
  line that says which cards it's for. The page's own row says what the notice does, and the API
  checks the days again, with `readNotice` in the mocks. `onRemoved` stands in for `onSaved` when a
  notice is taken back. `useToday` gives the visitor's day, for a row that goes once the trip is over.
- `NumberDialog` shows a number for a minute, each part with a copy button, and then calls
  `onClose`. Ask who it is first, as auth-kit's `withStepUp` does, and drop the number from the
  page's state in `onClose`, so it leaves the page with the dialog. Its children are the card's
  drawing. Use only a demo's own `0000` numbers.
- Every line has a bank's words to start with. The row that says a card is on its way is the
  page's own.
- They all render outside the page, at the end of the document, so put the project's colors on a
  `Theme` with `isRoot`, or the dialogs miss them.
