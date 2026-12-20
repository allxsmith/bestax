## Menus: menu

`src/blocks/menu/` holds `Menu`, a restaurant's menus in bestax `Tabs`: each tab says when it's
served, lists its dishes in sections, and offers ToggleButtons that keep only the dishes a diet
allows, with a count and an empty state when none is left.

- Give each dish its dietary marks by key (`marks: ['v', 'gf']`), and pass every mark the menu
  uses as `marks`. `filterBy` names the marks a guest can filter by; a dish stays while it carries
  every mark pressed.
- A tab turns the filters off with `filters: false`, as a drinks list does, and adds a list of its
  own after its sections with `extra`, such as a wine Table.
- `aside` renders the column beside the dishes for the tab on show, and `empty` replaces the plain
  empty state, with `clear` and `show` to lift the filters or open another tab.
- `DietTags` and `DietKey` show and explain the marks anywhere else on the site, such as on a home
  page's dishes.
