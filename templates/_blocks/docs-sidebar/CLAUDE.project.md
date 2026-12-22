## A docs site's pages: docs-sidebar

`src/blocks/docs-sidebar/` holds `DocsSidebar`, the site's pages as a bestax `Menu` of router
links, and the helpers that read the same list.

- `sections` is the whole site in order: each section has a `label` and `items`, and an item is a
  page (`{ to, label }`) or a folder of pages (`{ label, pages }`). A page takes a `tag` after its
  label, such as "New".
- The page whose `to` is the address is filled and marked as the current page. A folder opens
  when the reader arrives at one of its pages.
- `pagesAround(sections, path)` gives the previous and next pages, and `trailTo(sections, path)`
  the labels a page sits under, for a breadcrumb. Write the order once, in `sections`.
- The sidebar isn't a landmark of its own. Put it in one with a name, such as `AppFrame.Nav`,
  which also makes it a drawer on a phone.
- On a column with `bgColor="scheme-main-bis"`, pass `onMuted` so the items take that shade.
