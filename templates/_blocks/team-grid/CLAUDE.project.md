## People as initials: team-grid

`src/blocks/team-grid/` holds `TeamGrid`, a group of people, each an initials `Avatar` with a name
and a role. It shows no photos: the Avatar draws the initials from the name.

- `layout` sets the density. `full` puts the Avatar beside the name in a card, with everything
  else under it. `stacked` puts the Avatar above the name, `align` start or center. `compact` is
  one bordered box of small rows, with `heading` as its label, and shows the Avatar, name and
  role only.
- `surface` is what each person sits on: `bare`, `card` (shadowed) or `bordered`. `columns` says
  how many across on a phone, a tablet and a desktop, counted by the grid's own width as Bulma's
  fixed grid does, and `avatarSize` is 40, 64 or 96.
- A page with several groups, such as staff and then a board, renders `TeamGrid` once per group,
  each with its own `heading` and layout. A search or a filter over the people is the page's: it
  hands each `TeamGrid` the people left. Give two people of one name an `id` each.
- A person's `avatar` sets its color, a `shade` of it such as `soft`, the initials' color and
  shade, and a round or square shape. Left out, the Avatar picks a color from the name.
- Each of the rest is optional and shows in full and stacked alike: `roleColor` for the role
  line, `meta` (a small line under it), `tags` (each with a color and an icon), `bio`, `groups`
  (labelled rows of Tags), `detail` (under a thin rule, two rows at most), `footer` (pinned to the
  foot, so the feet along a row line up) and `end` (the head's far end, for a Tag or a small
  action).
- `to` makes the name a router link to the person's page. The link is the name alone, never the
  whole card, so a `detail` or a `footer` can hold links of its own.
- Fonts are the template's: `className` lands on the block's root for a rule of the template's.
