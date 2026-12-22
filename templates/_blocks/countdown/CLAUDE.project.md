## The time left until a moment: countdown

`src/blocks/countdown/` holds `Countdown`, a row of tiles that count down to `to`, a `Date` or a
string `Date` reads, and `fromToday({ days, hours, minutes })`, a target a demo can count down to
so the page never shows a date long past.

- `units` picks the tiles: days, hours and minutes by default, with `'seconds'` when the last
  stretch matters. The largest tile shown holds what the others don't, so hours without days can
  read 36, and the smallest rounds up, so the tiles read zero only once the time is up.
- `labels` replaces the word under a figure (`{ minutes: 'min' }`). Four tiles in a card on a
  phone want short words. `caps={false}` writes the words as given.
- `size="large"` is for a hero, `tiles` is `muted`, `raised` or `flat`, and `mono` sets the
  figures in the code family. A figure shrinks to fit a narrow tile.
- `label` is a heading over the tiles and `boxed` wraps both in a `Box`.
- Once `to` has passed, `reached` shows in the tiles' place and `onReached` runs once. It also
  runs at once for a `to` already past, so a page can show its open state from it. Give `to` a
  new value to start over.
- To assistive tech the row is a timer named by a sentence, "12 days, 4 hours and 37 minutes
  left", which changes once a minute at most. `until` ends the sentence in place of "left":
  `until="until doors open"`.
- A visitor who asked for reduced motion gets no seconds tile, and the rest change once a minute.
- `now` gives it a clock of your own, in milliseconds. A fixed one holds the tiles still for a
  test or a screenshot.
- Keep `to` out of the render: a `fromToday()` or `new Date()` written inline is a new moment on
  every render, which starts the countdown over. Set it once, in a constant or in state.
