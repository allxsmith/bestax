## Lists of stories: post-list

`src/blocks/post-list/` holds `PostList`, a site's stories or news posts as cards in a grid or as
rows, each title a router link to the post's own page.

- A post is `{ to, title, category, dek, byline, meta, cover }`. `byline` reads as it's written,
  so "By the office" is the post's to say, and `meta` follows it in grey.
- `layout="cards"` is a grid, `columns` across from a tablet up, and `featured` runs the first
  post the grid's full width, cover beside its words. `layout="rows"` puts each cover at the
  left with a rule between rows, and on a phone a row with a cover drops the line.
- `cover` fills a 16 by 9 box: a scene with `fit="cover"`, or `TintCover`, a soft tint of one of
  Bulma's colors holding a quote or one large icon, for a post with no picture. Keep a quote to a short line, which shrinks to
  fit a narrow card. A row's cover is a thumbnail, so
  give it the icon alone.
- `categoryStyle="tag"` draws each category as a Tag in the color the post gives it, in place of
  small capitals. `family="secondary"` sets titles and lines in Bulma's second family.
- `headingLevel` is `h3` unless the list sits straight under the page's `h1`.
- `pagination` is bestax's `Pagination` under the list: `{ total, current, onPageChange }`, with
  `previousLabel` and `nextLabel` for "Newer" and "Older". The page slices its own posts.
- `PostCard` and `PostRow` are one post each, for a page that lays its own list out.
