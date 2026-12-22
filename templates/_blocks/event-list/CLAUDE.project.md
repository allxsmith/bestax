## Events by date: event-list

`src/blocks/event-list/` lists what's coming up, and holds the dialog a sign-up opens.

- `EventList` takes `items`, or `groups` of them under headings, such as months, or the shifts of one
  event. A day is written `2026-12-17`, and an event that runs on takes an `end`.
- `layout` is `rows`, a Box each, `cards`, a grid, or `lines`, short ones for a sidebar. `boxed` puts
  each group of lines in a Box. `tile={false}` leaves the date tile out, for shifts of one day.
- `tag` is the kind of event, and its color is the date tile's too. `note` is a second mark, such as
  "Volunteers needed". Lines show neither.
- `spots` draws how many are left. `signUp` adds the button. A full event says Full, or offers what
  `whenFull` names, such as a waitlist. `for` says which events take a sign-up, for ones that count
  no spots. With a `signUp` and no `whenFull`, the list reads as shifts to fill, and a full one says
  All filled.
- `actions` returns buttons of the page's own for an event, such as one that adds it to a calendar.
  Name each after its event.
- `SignUpDialog` opens while it has an `event`. The page holds its fields as children, checks them in
  `onSubmit`, and hands back `error` or `sent`. The dialog moves focus to either.
- `to` links an event's title to its page, by the router.
