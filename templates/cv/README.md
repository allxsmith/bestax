# Bulma CV Template, rebuilt with bestax

A one-page CV with a full-height illustration, social profile buttons and a light and dark toggle,
rebuilt as a React app with [bestax-bulma](https://bestax.io).

The original is [aldi](https://github.com/aldi)'s
[Bulma CV Template](https://github.com/aldi/bulma-cv-template), part of
[awesome-bulma-templates](https://github.com/aldi/awesome-bulma-templates), aldi's collection of
free Bulma templates. This port was made from commit
[`29108ebb52030480ee40c8224d2f6f8a3587926d`](https://github.com/aldi/bulma-cv-template/tree/29108ebb52030480ee40c8224d2f6f8a3587926d),
and the original's [live demo](https://aldi.github.io/bulma-cv-template/) shows the page it
started from.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev cv`, which writes the project out, installs it
and starts it.

## What's inside

- `src/App.tsx` lays out the page's two halves. `Intro.tsx` holds the words, with `ThemeToggle.tsx`
  and `SocialLinks.tsx` in it, built from bestax components in place of the original's Bulma markup.
- The light and dark toggle is a button on the gallery's color scheme block, in
  `src/blocks/color-scheme/`, which keeps the visitor's choice between visits and hands it to
  bestax's `Theme`. A small script in `index.html` writes a saved choice before the first paint.
  Until the visitor makes one, the page follows their system.
- `src/index.css` names the original's colors once, at the top, and sets the rest of its look
  through Bulma's variables where Bulma has one. The art half's picture is drawn by
  `src/scenes/drafting-compass/` (see [Images](#images)), and `public/` holds the favicon.
- The social buttons take their brand colors from aldi's
  [bulma-social](https://github.com/aldi/bulma-social), as the original does: its classes go on
  bestax's `IconButton` through `className`.
- Icons are Font Awesome, from its npm package, and the Quicksand font loads from Google Fonts in
  `index.html`.
- `index.html` keeps the original's description, social cards and structured data (JSON-LD),
  which name Kate Woodman. The profile links there and in `src/SocialLinks.tsx` are
  placeholders. Put your own in their place.

## Changes from the original

- The page's pieces come in through bestax's `Reveal`, in place of the original's keyframes, in the
  same order and at nearly the same times, but for the theme toggle, below.
- The theme toggle slides down first, as the original's own rule for it asks. There, the rules for
  the social buttons also match the toggle and win, so it slides up with them, most of a second
  after the page opens.
- The skip link's orange is deeper than the page's accent, so its white text reads at 4.5:1 or
  better. The original's read at 3.41:1.
- At phone and tablet widths the heading starts below the theme toggle. The original pads the
  column by a share of its width, which leaves the toggle on top of the heading there.
- On a phone the page no longer pans sideways. Bulma's columns reach past their parent by half a
  gap on each side, for a padded container the original doesn't have, so `main` clips that
  overflow.
- The theme toggle keeps one name, "Dark mode", and says whether dark mode is on with
  `aria-pressed`. The original changed its name to "Switch to light mode" while pressed, so a
  screen reader heard a name and a state that disagree.
- With no choice saved, the page follows the system's scheme as it changes, and where a browser
  blocks storage the toggle still works. The original's scripts stopped with an error there, so the
  page started light whatever the system preferred, and the toggle switched the scheme without
  changing its icon or its pressed state.
- The original's Content Security Policy `<meta>` is left out. It was written for the files the
  original loads from CDNs, and Vite's dev server needs an inline script and a socket it doesn't
  allow. Send a policy of your own as a response header where you deploy.
- The original's canonical link, its `og:url`, `og:image` and `twitter:image`, and the `url` in
  its JSON-LD all named its own demo site, so they're left out. Add your own where you deploy.
  With no image to show, `twitter:card` is `summary` rather than the original's
  `summary_large_image`; switch it back once you add your own `twitter:image`.

## Images

The art half's picture is the bestax scene library's drafting compass, a React component in
`src/scenes/drafting-compass/` that draws the SVG in the page: a compass drawing a glowing arc
across a sheet on a studio table, among a browser window, code brackets, swatch cards and a pencil,
under sparkles. It keeps its aurora palette, a night sky, in both color modes, as art in a panel of
its own does. It takes the place of the original's portrait photo, whose source the original does not
record, and fills the right column as that photo did.
[`templates/_scenes/drafting-compass`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes/drafting-compass)
in the bestax repository holds its source and its reference picture. `public/favicon.svg`, a white
K on an orange rounded square, is an SVG written by hand for this port, in the scenes' style. No
photo, illustration, stock image or image-generation model went into either, and neither copies
existing artwork, so this port ships no image of unknown origin.

Kate Woodman is a made-up name. Put your own name in its place, and your own photo in the art half
if you want one.

`image-provenance.json` records each image with its SHA-256 hash, the scene among them, so anyone
can check that the file shipped is the one described here.

## License

MIT, as the original is. [LICENSE](LICENSE) keeps aldi's notice, followed by the notice for this
port.
