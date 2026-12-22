## A standing notice: notice-bar

`src/blocks/notice-bar/` holds `NoticeBar`, a thin band across the page for a notice that stands
on every page, such as "Demo site": an icon, a bold `lead`, the line as its children, and a
`link` after it (`to` for a route, which needs the template's router above the bar, `href` for
anything else).

- `short` is the line a phone shows in the full one's place. Give one whenever the full line
  would wrap to three rows at a phone's width.
- `tone` is the color whose soft shade the band takes, with its bold shade for the words, which
  follows the color scheme. `icon` is a Font Awesome name.
- The band is a note, not an alert: nothing announces it, and it is no landmark. A message that
  has to interrupt is a `Notification` or a toast instead.
- It stays by default. `onDismiss` adds a close button and calls back; the block keeps no state,
  so the template hides the bar and remembers the choice (in `sessionStorage`, say). The focus
  was on the button that goes with the bar, so the template also moves it to what comes after the
  bar, such as the navbar's brand or `main`.
- Render it where the template wants it, above the navbar or under it, outside any `Container`:
  it brings its own, the navbar's width.
