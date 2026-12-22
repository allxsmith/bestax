## A page of docs: doc-parts

`src/blocks/doc-parts/` holds the parts a page of docs, help or release notes is made of. Each is on
its own, and a page takes the ones it needs.

- `Callout` is something to know before going on: `kind` is `note`, `tip`, `warning` or `danger`,
  and `title` replaces the kind's own word.
- `CodeTabs` is one piece of code in each language it comes in, over bestax's `CodeBlock`. The
  language a reader picks is kept and used by every `CodeTabs` on the site. Set the highlighter
  once, on `ConfigProvider`.
- `DocHeading` is an `h2`, or an `h3` with `level={3}`, with an `id` and a link to itself. Pass the
  same ids to `OnThisPage`, which lists them beside the page and marks the one being read.
- `DocTable` is a small table in a panel, and `FieldList` a function's parameters or an object's
  fields, each with its type.
- `Feedback` asks whether the page helped, and what was missing when it didn't. It sends nothing:
  `onAnswer` gets the answer. Give it the page's address as its `key`.
- `PageNav` is the previous and next pages. `previousLabel` and `nextLabel` word it for a
  changelog.
- `doc-parts.css` holds what no component sets: the hairline panel (`doc-panel`), the heading's
  link, and the sticky column.
