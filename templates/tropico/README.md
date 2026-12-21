# Bulma Tropico Template, rebuilt with bestax

A fruit shop's site with a home page, fruits, services and contact pages, an opening carousel and
a testimonial carousel, rebuilt as a React app with [bestax-bulma](https://bestax.io).

The original is [restylianos](https://github.com/restylianos)'s
[Bulma Tropico Template](https://github.com/restylianos/bulma-tropico-template), whose license
names lizzli, part of [awesome-bulma-templates](https://github.com/aldi/awesome-bulma-templates),
aldi's collection of free Bulma templates. This port was made from commit
[`0f019f6ed36459d63f4466783f5c101f07a48490`](https://github.com/restylianos/bulma-tropico-template/tree/0f019f6ed36459d63f4466783f5c101f07a48490),
and the original's [live demo](https://restylianos.github.io/bulma-tropico-template/) shows the
pages it started from.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev tropico`, which writes the project out, installs
it and starts it.

## What's inside

- Each of the original's HTML pages is a component in `src/pages/`, and the sections they share,
  such as the navbar, the footer and the fruit list, are components in `src/sections/`.
- `src/router.ts` picks the page from the address's hash (`#/fruits`), so the pages link to each
  other with no router package, and `src/App.tsx` renders the page it names between the navbar
  and the footer.
- The carousels are bestax's `Carousel` in place of the original's bulma-carousel script, set up
  in `src/sections/TropicoCarousel.tsx` to stop at either end as bulma-carousel does.
- `src/index.css` is the original's stylesheet, ported, after the lines that set back the look of
  the Bulma 0.9 it was made for. The pictures are drawn by `src/scenes/fruit-bowl/`,
  `src/scenes/fresh-fruit/` and `src/scenes/fruit-slices/` (see [Images](#images)), and `public/`
  holds the favicon.
- The social buttons take their brand colors from aldi's
  [bulma-social](https://github.com/aldi/bulma-social), as the original does: its classes go on
  bestax's `Button` through `className`.
- Icons are Font Awesome, from its npm package.

## Changes from the original

- The orange buttons (SHOP NOW, Get a quote, Subscribe) take a deeper orange, so their white
  labels read at 4.5:1 or better. The original's read at 3.11:1.
- The burger opens the menu on narrow screens. The original has no script for it, so its menu
  can't be reached there.
- The fruits page's "Very tasty fruits" banner has its background picture, as on the home page.
  The original leaves out the id its photo hangs on, so the white title is lost on the white page.
- The navbar's brand is Bulma's name in text, linking to bulma.io, where the original shows
  Bulma's logo, loaded from bulma.io. The port ships no copy of the logo, which is Bulma's
  trademark.
- The carousels show one slide at every width. Between phone and tablet widths the original's
  squeeze in several, from bulma-carousel's default breakpoints.
- "Get a quote" opens the contact page, and the social buttons link to each network. The
  original's are links with no address, which a keyboard can't reach.
- The contact form's fields show which one has focus, with an orange line under it. The
  original's text inputs show no sign of focus.
- The form fields and social buttons have accessible names, the fresh fruits' pictures have
  alternative text, and the map has a title.
- The customer in the testimonials is shown by the initials of their name, in place of a photo.
- The port has a favicon, a pineapple drawn for it. The original has none.
- `index.html` pins Bulma's light scheme, as the original's design is light only.

## Color contrast

Two of the original's colors are kept as it draws them, though each reads under the 4.5:1 WCAG
asks of text:

- The orange buttons (SHOP NOW, Get a quote, Subscribe) put a white label on `#fc5d35`, which
  reads at 3.11:1. To raise it, darken the orange in the `.button.is-orange` rules in
  `src/index.css`, or give the label a dark color.
- The services cards' titles are `orange` (`#ffa500`) on white, which reads at 1.97:1. To raise
  it, darken the color in the `.title.card-product-description` rule.

## Images

The pictures come from the bestax scene library, as React components that draw their SVG in the
page:

- `src/scenes/fruit-bowl/` draws a wooden bowl heaped with tropical fruit, a pineapple standing
  tall among bananas, oranges, a mango and a halved papaya. It is the picture in each of the
  opening carousel's slides, and, half past the edge, the plate behind the contact form.
- `src/scenes/fresh-fruit/` draws a few pieces of one fruit, oranges or guavas, whole and halved,
  for the fresh fruits list. Its `kind` picks the fruit.
- `src/scenes/fruit-slices/` draws slices of fruit scattered round a calm band, behind the "Very
  tasty fruits" banner, where the white title sits on the band.

[`templates/_scenes`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes) in the bestax
repository holds their sources and their reference pictures. They take the place of the original's
images, whose sources the original does not record, and of the two photos it loads from
technext.github.io for the banner and the contact section. The services cards' fruit is Font
Awesome's lemon, an icon, and the customer in the testimonials is the initials of their made-up
name, George Ipsum, in an avatar. `public/favicon.svg`, a pineapple, is an SVG written by hand for
this port, in the scenes' style. No photo, illustration, stock image or image-generation model went
into any of them, and none copies existing artwork, so this port ships and loads only images made
for it.

`image-provenance.json` records each picture with its SHA-256 hash, so anyone can check that the
file shipped is the one described here.

Put your own customers' photos and names in the testimonials' place.

## License

MIT, as the original is. [LICENSE](LICENSE) keeps the original's notice, followed by the notice
for this port.
