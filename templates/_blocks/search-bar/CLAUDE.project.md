## A listing site's search: search-bar

`src/blocks/search-bar/` holds `SearchBar`, the search a listing site opens with: a few fields
side by side and a button, in a `form` with the `search` role.

- `fields` are the page's: each has an `id`, a `label`, an `icon`, its `value` and `onChange`.
  One with `options` is a select, and any other a text box, which offers its `suggestions` as
  the visitor types. `grow` gives a field a bigger share of the row.
- `onSearch` gets every field's value by its id when the visitor searches. Keep the values in
  the page's state or its address, and run the search there.
- `variant="card"` is for a hero: a box, with each field's label showing, `head` over the fields
  (tabs for Buy and Rent, say) and `foot` under them. The default, `band`, lies over the results
  and names its controls for a screen reader only.
- A band with a `summary`, what was searched for and a line under it, folds to one button on a
  phone, which opens the fields in a dialog. Write it from the values `onSearch` last handed over,
  not from the fields, which a visitor can change and then close without searching.
