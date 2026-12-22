## A list of documents: doc-list

`src/blocks/doc-list/` lists files to download and pages to open, one a row.

- `DocList` takes `documents`. `kind` picks the tile's icon and what the button does: a `link` opens,
  and the rest download.
- The button is named after its document, "Download Budget for the year", so give each its own name.
- `href` is a file in `public/` or an address. A browser downloads only from the site's own address,
  so a file on another site opens unless its server sends it as an attachment. For a file the page makes itself, give `onOpen`
  instead.
- `status` is a small tag, such as Draft or Approved.
- `surface` is `box`, `bordered` or `bare`, for a list inside a box of the page's own. Without a
  `heading`, give the list a `label`.
