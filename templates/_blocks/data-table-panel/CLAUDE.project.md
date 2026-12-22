## Lists: data-table-panel

`src/blocks/data-table-panel/` holds `DataTablePanel`, the list page of an admin: bestax's
`DataTable` in a section box, with a search field and `filters` over it, `views` as tabs above it
with their counts, a bar of `bulkActions` once rows are selected, and the range of rows shown
under it.

- Make the table with bestax's `useDataTable` (columns, rows, sort, selection, paging) and pass
  it as `table`. The panel reads its state, so a count, a filter or the selection can sit
  anywhere on the page too.
- A filter is a `Select` that calls `table.setFilter(columnId, value)`. A view is usually a
  filter too: kept in state, the tabs call `onViewChange`; kept in the address, each tab is a
  link (`renderViewLink`), such as a router's `Link` with `aria-current="page"` on the current
  one. A new view clears the selection, so a bulk action only reaches rows on show; a filter of
  the page's own that swaps the rows should call `table.setSelected([])` too.
- `empty` and `noResults` are what the table shows with no rows, and with none through the
  filters: an `EmptyState` with a way out, such as a button that clears the filters.
- `loading` shows skeleton rows while the rows are on their way.
- On a phone, keep fewer columns: pick the `columns` you pass `useDataTable` by the window's
  width. The pager there shows fewer page numbers round the current page, so they keep to one row.
