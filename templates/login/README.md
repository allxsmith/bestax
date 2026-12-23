# Bulma Login Template, rebuilt with bestax

A sign-in page on a frosted glass card, with social login buttons and a language picker,
rebuilt as a React app with [bestax-bulma](https://bestax.io).

The original is [aldi](https://github.com/aldi)'s
[Bulma Login Template](https://github.com/aldi/bulma-login-template), part of
[awesome-bulma-templates](https://github.com/aldi/awesome-bulma-templates), aldi's collection of
free Bulma templates. This port was made from commit
[`4f6c09947e045152ce73bc6a184d22f42f8493e9`](https://github.com/aldi/bulma-login-template/tree/4f6c09947e045152ce73bc6a184d22f42f8493e9),
and the original's [live demo](https://aldi.github.io/bulma-login-template/) shows the page it
started from.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev login`, which writes the project out, installs it
and starts it.

## What's inside

- `src/App.tsx` lays out the page, and `LoginForm.tsx`, `AccountLinks.tsx` and `SiteFooter.tsx`
  hold its sections, built from bestax components in place of the original's Bulma markup.
- `src/index.css` names the original's colors once, at the top, and hands them to Bulma's own
  variables where Bulma has one. Change a color there and it changes everywhere. The few rules
  below draw what no component does: the frosted panel, the Login button's gradient, the links on
  the picture and the skip link. The page's picture is drawn by
  `src/scenes/lighthouse/` (see [Images](#images)), and `public/` holds the favicon.
- The social buttons take their brand colors from aldi's
  [bulma-social](https://github.com/aldi/bulma-social), as the original does: its classes go on
  bestax's `Button` through `className`, and `src/main.tsx` imports the file for each brand the
  page shows.
- Icons are Font Awesome, from its npm package, and the Quicksand font loads from Google Fonts in
  `index.html`.

## Changes from the original

- The Login button's amber is deeper than the original's, at rest, hovered and pressed, so its
  white label reads at 4.5:1 or better across the gradient. The original's read at 2.15:1 at the
  gradient's light end.
- The "Remember me" box is bestax's `Checkbox`, which draws its own, larger box in place of the
  browser's.
- The focus ring on links, buttons and fields is Bulma's own, in the amber the original's fields
  focus with, in place of the original's dark ring, which is hard to see on this picture.
- `index.html` pins Bulma's light scheme, which the original is designed for. The original held
  its inputs light in a dark system scheme with rules of its own, which the port leaves out.
- Submitting the form stays on the page. The original posts to `#`, which a static host answers
  with an error page; send the sign-in from the form's `onSubmit` in `src/LoginForm.tsx`.
- The original's canonical link named its own demo site, so it's left out. Add your own where you
  deploy.

## Images

The page's picture is the bestax scene library's lighthouse, a React component in
`src/scenes/lighthouse/` that draws the SVG in the page: a lighthouse on a headland above the sea,
its beam reaching across pages and chat bubbles under the stars, in the library's dusk palette for
the original's sunset. It takes the place of the original's background photo, whose source the
original does not record, and sits fixed behind the page as that photo did.
[`templates/_scenes/lighthouse`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes/lighthouse)
in the bestax repository holds its source and its reference picture. `public/favicon.svg`, a gold
padlock, is an SVG written by hand for this port, in the scenes' style. No photo, illustration,
stock image or image-generation model went into either, and neither copies existing artwork, so
this port ships no image of unknown origin.

`image-provenance.json` records each image with its SHA-256 hash, the scene among them, so anyone
can check that the file shipped is the one described here.

## License

MIT, as the original is. [LICENSE](LICENSE) keeps aldi's notice, followed by the notice for this
port.
