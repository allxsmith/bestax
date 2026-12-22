## A whole page for an error: error-page

`src/blocks/error-page/` holds `ErrorPage`: a scene in a panel beside what happened, for a page
that is not found, private, broken, down for planned work or offline.

- `scene` is the picture, a scene from `src/scenes/` with `fit="cover"`, which fills the panel
  the block sizes: short over the words on a phone, as tall as the words on a desktop.
- `code` is the tag over the heading ("Error 404", "Planned maintenance"), with an `icon` and a
  `color`. `title` is the page's `h1`, and `titleAs` makes it an `h2` on a page that has one.
- `text` is a line under the heading, the block's children are what the page offers of its own
  (a search, a reference to copy, a countdown), `actions` are its Buttons, which take the full
  width on a phone, and `foot` is a last small line.
- `header` goes over the page, such as the site's navbar. The words are the page's `main`, so
  render nothing else as one, or give the block `as="div"` inside a layout that already has a
  `main`. `reversed` puts the scene on the right.
- The page fills the window. Its rules are in `error-page.css`.
