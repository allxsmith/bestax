## The head of a team's page: team-header

`src/blocks/team-header/` holds `TeamHeader`, the top of a team's own page, built on the league
kit: the team's mark at its largest, its name as the page's `h1`, and what a visitor wants first.

- `team` is the kit's `LeagueTeam`. The heading is its name unless `title` says otherwise, as when
  the town goes in `eyebrow`, the line over the heading ("Kettle Bend · U12"), and the heading is
  the nickname alone. It is a `Title`, so the template's title font reaches it. Give a page one
  `TeamHeader`, since it holds the page's `h1`.
- `tags` are `Tag`s under the heading (division, seed, record). `facts` are a line of words behind
  Font Awesome icons, `{ icon: 'location-dot', text: 'Kettle Bend Community Rink' }`, and the
  block's children are a few words about the team under them.
- `actions` are `Button`s at the right, over the panel. `next` fills the panel with the team's
  next game: a `label` ("Next game"), the words before the opponent (`lead`: "at", "vs"), the
  `opponent` as a `LeagueTeam`, `when`, and a `venue` that `renderVenue` can make a link. `aside`
  puts any node in the panel's place.
- Left as it is, the header is a `Box` for the page's column. `banded` makes it a band of the
  team's `tone` across the window, so put it outside the page's `Container`: it brings its own.
  A filled tone (`info`) takes that color's own text color on both schemes, and a soft one
  (`info-soft`) follows the scheme. `crumbs` puts a `Breadcrumb` inside the band, over the rest.
- On a band the mark takes another shade of the team's color so it stands off it: the color
  itself on a soft band, its soft shade on a filled one. `markTone` picks a color instead.
- A link's own color doesn't follow a filled band. Give a `Link` in `crumbs` the band's text
  color, `textColor="info" colorShade="invert"` on an `info` band. The panel is a box in the
  page's own colors, so links inside it need nothing.
- The block has no stylesheet: every piece is a bestax component and its helper props.
