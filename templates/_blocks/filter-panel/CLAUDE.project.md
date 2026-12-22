## Filters for a page of results: filter-panel

`src/blocks/filter-panel/` holds a page's filters: the facets it declares, the controls that set
them, and the hook that narrows a list by them. `filters.ts` is what the filters mean, with no
React beyond the hook, and `index.tsx` draws them.

- **A facet** is one thing to filter on, with an `id`, a `title` and a `kind`: `checks` and `cards`
  take any number of choices, `radios`, `select` and `segmented` take one (their `defaultValue` is
  the choice that filters nothing, such as "Any time"), `switch` is one condition, and `range` is
  a number, at least a value or, with `range: true`, between two. Its `accessor` reads from an
  item what the facet filters on. Type the list `Facet<YourItem>[]`.
- **`useFilters({ items, facets, search, sorts })`** keeps the values, a search and a sort, and
  returns the `results`, the `total`, the filters in force (`active`), and the `facets` with a
  count on each choice: how many items it would leave with every other filter as it stands. Hand
  those facets to the components. A page that keeps its values elsewhere, such as its address,
  calls `filterItems` and `countFacets` itself.
- **`FilterPanel`** takes `facets`, `values` and `onChange`, which receives every value at once.
  - `layout="column"` stands beside the results on a desktop. Below it the column is gone and the
    same facets open in a sheet: put a `FiltersButton` with `displayDesktop="none"` over the
    results and tie it to the panel's `open` and `onOpenChange`. Hide the column's own `Column`
    below a desktop too. `showLabel` is what the sheet's button says, such as "Show 38 jobs".
  - `layout="bar"` lies over the results. `inline` names the facets in the bar itself: one of
    segments shows its counts and turns into a select on a phone, and any other opens under a
    button that says what is set (`asButton` does that to a facet of segments too). The rest wait
    behind More filters. `search` adds a search box and `end` a sort at the far end.
- **`ActiveFilters`** is the row of tags for what is set, each with a button that takes it off,
  and Clear all. Taking one off moves focus to the button that takes its place, or to a hidden
  line that says no filters are set. It renders nothing visible while no filter is set.
- **`FacetGroup` and `FacetControl`** draw one facet, with and without its title, for a page that
  lays its filters out its own way.
- A value its facet can't take, such as a number past a range's bounds, counts as not set, so
  values read from an address need no checking first.
- `filter-panel.css` holds what no prop sets: the legend's row, the wider sheet, and the search
  box's width.
