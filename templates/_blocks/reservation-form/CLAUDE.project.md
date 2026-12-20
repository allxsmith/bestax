## Reservations: reservation-form

`src/blocks/reservation-form/` holds `ReservationForm`, a table reservation built from the
booking-form block's parts: the party and a day with its open tables, where to sit and the
occasion, then the guest's details and dietary needs, beside a summary of the table that fills in.
The template hands it the open tables and gets the reservation back in `onSubmit`; sending it to a
server, or a mock, is the template's.

- `openTimes(day)` gives a day's tables in groups, each time marked `taken` when it's gone, and
  `isClosed(day)` the days the Calendar won't offer.
- A day with no table left shows what `noTimes(day)` returns, such as the nearest open tables and
  a waitlist. A party above `maxParty` sees `bigParty` in place of the Calendar.
- A seat with `closed` set shows why and can't be picked.
- Pass a party, day and time picked on another page as `initial`. To start the form again with a
  new pick on the same page, give it a `key` that changes with it, such as the location's key.
- A table whose time has gone by while the page stood open, or whose day midnight has passed, is
  dropped when the form is sent, and the form says so above the times. Leave out a time on today
  that has started in `openTimes`, as a real schedule does, so it isn't offered again.
- Offer a calendar file with the booking-form block's `downloadCalendarFile`, giving the
  reservation a length as `reason.minutes`.
