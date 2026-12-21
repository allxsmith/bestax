## A story's page: article

`src/blocks/article/` holds `Article`, a story or a news post from its section down to its last
word, and the pieces its words and its end are made of.

- The head is `kicker` (use `Kicker`, and wrap it in a router link to make it one), `meta` beside
  it, `title`, `dek`, then `byline` with `actions`, the IconButtons at its right. `align="start"`
  sets the head at the page's edge, as a news post has it.
- `cover` is any picture, drawn at the head's full width with rounded corners, and `caption` the
  line under it. Give the cover a box of the shape you want, such as a scene with `fit="cover"`.
- The words are the children, in bestax's `Content`: plain `<p>`, `<h2>` and lists. `size="medium"`
  is a long read, `dropCap` draws the first letter large, and `PullQuote` sets a line apart.
- `rail` is the column before the words on a desktop, hidden below it, for a `TableOfContents` of
  the story's headings. `aside` is the column after them, which drops under the words on a phone.
- `family="secondary"` sets the title, the standfirst and the words in Bulma's second family, with
  the family helper. bestax.css fixes that helper's font when it is built, so to use a font of your
  own, load it and give the helper one rule in your CSS:
  `.is-family-secondary { font-family: 'Your Font', serif !important; }`.
- `footer` goes under the words at their width: `ArticleTags` and `AuthorBox`.
- `article.css` holds the three rules no component sets: the long read's line height, the drop
  cap, and the pull quote's bar.
