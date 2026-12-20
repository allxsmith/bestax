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
- `src/index.css` is the original's stylesheet, ported. The page's picture is drawn by
  `src/scenes/lighthouse/` (see [Images](#images)), and `public/` holds the favicon.
- The social buttons take their brand colors from aldi's
  [bulma-social](https://github.com/aldi/bulma-social), as the original does: its classes go on
  bestax's `Button` through `className`, and `src/main.tsx` imports the file for each brand the
  page shows.
- Icons are Font Awesome, from its npm package, and the Quicksand font loads from Google Fonts in
  `index.html`.

## Changes from the original

- The "Remember me" box is bestax's `Checkbox`, which draws its own, larger box in place of the
  browser's.
- `index.html` pins Bulma's light scheme, which the original is designed for. The original held
  its inputs light in a dark system scheme with rules of its own, which the port leaves out.
- Submitting the form stays on the page. The original posts to `#`, which a static host answers
  with an error page; send the sign-in from the form's `onSubmit` in `src/LoginForm.tsx`.
- The original's canonical link named its own demo site, so it's left out. Add your own where you
  deploy.

## Color contrast

The Login button keeps the original's white label on its amber gradient, which reads at 2.15:1 at
the gradient's light end and 3.19:1 at its dark end, under the 4.5:1 WCAG asks of text. It is kept
as the original draws it. To raise it, give the label a dark color, or deepen the gradient's light
end.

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
