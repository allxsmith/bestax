## A dashboard's heading: period-bar

`src/blocks/period-bar/` holds `PeriodBar`, the top of a dashboard page: the dates the page covers
over its title (`range`, with a `rangeTag` such as "Week 11 of 13"), the title as the page's `h1`,
a line under it, and the controls that set what every panel below shows.

- `periods` is a `SegmentedControl` of the spans a visitor can pick, such as a month, a quarter
  and a year, with `period` and `onPeriodChange`.
- `filters` are `Select`s, each with a `label` its select is named by, an `icon`, its `options`,
  and a `defaultValue`: the value that filters nothing, such as every region.
- `actions` go at the end, such as an Export button.
- On a phone the filters fold into one Filters button, which counts those set away from their
  default and opens them in a modal, with Reset to put them back. The period and the actions stay
  on the page.
- Reset calls each filter's `onChange` in turn. Filters kept together, in one state or the page's
  address, take `onReset`, which sets them all back in one update, since each `onChange` built
  from the same render's values would undo the one before.
- Keep the period and the filters in the page's state or its address, and read them where each
  panel loads its numbers, so every panel follows them.
