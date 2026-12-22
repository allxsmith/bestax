## A month of events: month-calendar

`src/blocks/month-calendar/` shows a month to read. It picks no day and books nothing: for that, use
bestax's `Calendar` or `DateInput`.

- `MonthCalendar` takes `events` and `kinds`. A day is written `2026-12-17`, and an event that runs
  on takes an `end`, its last day, which draws one bar across them.
- `kinds` names each kind and gives it one of Bulma's colors. Each gets a chip that shows or hides
  its events. `legend={false}` drops the chips.
- `status` is `moved` or `cancelled` for an event that changed. The grid and the list both say so. A moved
  event's `time` is the one it had.
- `to` links an event's title to its page, by the router. `onDayClick` makes each day's number a
  button, and `selectedDay` marks the one the page has open.
- On a phone the month is dots over a list of its events. `agenda={false}` leaves the list to the
  page, `renderAgenda` draws another, and `phoneView="list"` shows the list alone.
- The block holds the month unless the page gives `month` and `onMonthChange`, as it holds the kinds
  unless the page gives `selectedKinds` and `onKindsChange`.
- `today` marks a day of your own, for a demo set on a fixed one.
- The day names and the month come from a `LocaleProvider`'s locale, or the browser's. The
  provider's locale also says which day the week starts on, and `weekStart` sets it by hand.
