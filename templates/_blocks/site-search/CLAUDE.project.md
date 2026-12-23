## Searching the site: site-search

`src/blocks/site-search/` holds `SiteSearch`, a search over the site's own pages in a dialog, the
`SearchButton` that opens it, and the search itself.

- Wrap the site in `SiteSearch` once, inside the router, with its `entries`: each has `to`, `title`
  and `group`, and may have a `text` line, the page's `body`, `keywords` it is found by, an `icon`
  and a `hint`. An address may end in a heading's `#id`.
- ⌘K and Ctrl K open it from anywhere but a field. `useSiteSearch().open('retries')` opens it with
  a search in place, for a link such as "Popular".
- `suggested` lists the addresses it shows before anything is typed. `tries` are the searches it
  offers when nothing matches, and `help` goes under them.
- `SearchButton` is drawn as a field, with `size="medium"` for a page's main search, and `compact`
  is an icon for a phone.
- For a page of results, call `searchEntries(entries, query)` and mark each line with
  `<Marked text={...} query={...} />`. To use a search service, replace `searchEntries`.
- A search can be a question. Where no entry has every word of it, the small words in `SMALL_WORDS`
  in `search.ts` are left out, which are English, and the entries with the most others come first.
- `site-search.css` sets the highlighted result to primary and draws the match's mark.
