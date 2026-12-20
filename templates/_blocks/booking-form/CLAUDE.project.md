## Booking: booking-form

`src/blocks/booking-form/` holds `BookingForm`, an appointment form: a reason and who with, a day on
a Calendar and an open time, and the visitor's details, in three numbered sections beside a summary
that fills in. The template hands it the open times and gets the booking back in `onSubmit`;
sending it to a server, or a mock, is the template's.

- For a booking of another shape, such as a table or a class, build a form of its own from the
  parts the block exports rather than adding options to `BookingForm`: `BookingSection` for each
  numbered section, `useDayAndTime` with `DayAndTime` for the day and its open times, `TimeSlots`
  for the times alone, `BookingSummary` for the summary and its button, and `problemProps` for a
  field's problem. `isEmail` and `isPhone` check the usual details.
- Pass a day and time picked on another page to `useDayAndTime` as its `initial`. A day that
  can't be booked, because it has passed, is past the last day or is closed, starts unpicked, and
  a time counts only while it's a free slot on the picked day.
- Call the state's `recheck()` before a form of your own sends, as `BookingForm` and the
  reservation-form block do: a page left open keeps a time that has gone by, or a day midnight
  has passed, and `recheck()` drops it, says so in `DayAndTime`, and returns `false`. Leave out a
  time on today that has started in `openTimes`, as a real schedule does, so it isn't offered
  again.
- `calendarFile` and `downloadCalendarFile` give the visitor an `.ics` of the booking for their
  calendar. They take any booking with an `id`, a `day`, a `time` and its length as
  `reason.minutes`, so a form of another shape can offer one too.
