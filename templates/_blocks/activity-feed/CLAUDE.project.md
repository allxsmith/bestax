## What just happened: activity-feed

`src/blocks/activity-feed/` holds `ActivityFeed`, the events of a dashboard newest first: a deal
won, a demo booked, a grade posted, a payment that failed. It draws them two ways:

- `variant="timeline"`, the default, on bestax's `Timeline`: each event on the rail with its icon
  in the marker, for what one person or one record did.
- `variant="list"`, rows divided edge to edge for a flush section box: each with an avatar of its
  `subject`, the initials of who or what it's about (or its icon when it has none), and its figure
  over its time at the end, for a stream of the same kind of event, such as deals won. On a phone
  the avatar, or the icon, steps aside, so the event and its figure have the row and the figures
  share an edge.

- Each event has an `icon`, a `color` by the kind of event it is, a `title` saying what happened,
  a `detail` line, an optional `value` such as an amount, and a `time` written for people, with
  `dateTime` for machines.
- The titles are plain lines, not headings, so a busy feed doesn't crowd the page's outline.
- `live` is for a feed that grows on its own: each new event at the top is announced to screen
  readers, by its `announce` words or its title, and a list tints its newest row. Keep a way to
  pause anything that moves on its own, such as the live-data block's `LiveToggle`.
- `loading` shows skeleton events, and `empty` is what shows with no events, such as an
  `EmptyState`.
