## What changed: changelog

`src/blocks/changelog/` holds `Changelog`, a product's releases down a page.

- `releases` are drawn in the order given, so put the newest first. Each has a `version`, a `date`
  as `2026-03-03`, a `title`, an optional `text`, and its `changes`, each `new`, `improved` or
  `fixed`. `children` go over the changes, such as a note or a code sample.
- Each release has an id, which `releaseId(version)` gives, so a link such as
  `/whats-new#release-3-2` opens at it.
- `isCode` sets the versions in the code font. `headingLevel` is each title's level.
