## The page round a dashboard: dashboard-frame

`src/blocks/dashboard-frame/` puts a one-page dashboard in the app shell. It sits inside the
page's `Dashboard`, since the rows' links follow the order a visitor has given the rows.

- `DashFrame` takes the app's `name` and `icon`, and its `rows`: each with the `id` of its
  `DashRow`, a `title`, an `icon` for the rail and the `panels` it holds, by id and title. The
  column counts them, and the search finds each by name and goes to it, opening its row.
- `alerts` fill the bell: `firing` ones count as new. `actions` adds to the search what the page
  does itself, such as switching to a host.
- `useVariables(defaults)` keeps the bar's variables in the page's address, so a copied link
  opens on the same choices. The address can hold anything, so check a value against its options.
