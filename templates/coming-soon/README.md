# Bulma Coming Soon Template, rebuilt with bestax

A full-screen "coming soon" page over a building going up, with round social buttons and an
email signup, rebuilt as a React app with [bestax-bulma](https://bestax.io).

The original is [aldi](https://github.com/aldi)'s
[Bulma Coming Soon Template](https://github.com/aldi/bulma-coming-soon-template), part of
[awesome-bulma-templates](https://github.com/aldi/awesome-bulma-templates), aldi's collection of
free Bulma templates. This port was made from commit
[`7a9d786fe0bc610ec174b2a0a11e994051339345`](https://github.com/aldi/bulma-coming-soon-template/tree/7a9d786fe0bc610ec174b2a0a11e994051339345),
and the original's [live demo](https://aldi.github.io/bulma-coming-soon-template/) shows the
page it started from.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev coming-soon`, which writes the project out,
installs it and starts it.

## What's inside

- `src/App.tsx` lays out the page, and `SocialLinks.tsx`, `NotifyForm.tsx` and `SiteFooter.tsx`
  hold its sections, built from bestax components in place of the original's Bulma markup.
- `src/index.css` names the original's colors once, at the top, and hands them to Bulma's own
  variables where Bulma has one. Change a color there and it changes everywhere. The rules below
  draw what no component does, such as the title's size on one line, the lift of the social
  buttons and the signup's glass field and gradient button. The page's picture is drawn by
  `src/scenes/building-site/` (see [Images](#images)), and `public/` holds the favicon.
- The social buttons take their brand colors from aldi's
  [bulma-social](https://github.com/aldi/bulma-social), as the original does: its classes go on
  bestax's `Button` through `className`. Point each link in `src/SocialLinks.tsx` at your own
  page.
- Icons are Font Awesome, from its npm package, and the Inter font loads from Google Fonts in
  `index.html`.

## Changes from the original

- The page's pieces fade up through bestax's `Reveal`, in place of the original's keyframes, at
  nearly the same times and over the same distance.
- The Notify me button's gradient starts from a deeper blue, so its white label reads at 4.5:1 or
  better all the way across. The original's read at 3.66:1 where the gradient starts.
- `index.html` pins Bulma's light scheme, as the original's design is light only.
- On a phone the title shrinks with the screen. The original keeps it on one line at a size
  wider than a phone, so the page scrolled sideways.
- Submitting the form stays on the page. The original posts to `/subscribe`, which a static host
  answers with an error page; send the address to your list from the form's `onSubmit` in
  `src/NotifyForm.tsx`.

## Images

The page's picture is the bestax scene library's building site, a React component in
`src/scenes/building-site/` that draws the SVG in the page: a tower crane lifting a beam beside a
half-built tower in scaffolding, a far skyline, clouds, and stacked beams and a work light on the
ground. It takes the place of the original's background photo, whose source the original does not
record, and sits fixed behind the page as that photo did.
[`templates/_scenes/building-site`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes/building-site)
in the bestax repository holds its source and its reference picture. `public/favicon.svg`, a tower
crane lifting a beam, is an SVG written by hand for this port, in the scenes' style; the original
has no favicon. No photo, illustration, stock image or image-generation model went into either, and
neither copies existing artwork, so this port ships no image of unknown origin.

`image-provenance.json` records each image with its SHA-256 hash, the scene among them, so anyone can check that the
file shipped is the one described here.

## License

MIT, as the original is. [LICENSE](LICENSE) keeps aldi's notice, followed by the notice for this
port.
