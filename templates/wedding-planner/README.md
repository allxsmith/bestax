# Bulma Wedding Planner Template, rebuilt with bestax

A wedding planner's one-page site, with an illustrated hero, client quotes, the steps of planning,
a gallery carousel of wedding pictures and a contact form, rebuilt as a React app with
[bestax-bulma](https://bestax.io).

The original is [restylianos](https://github.com/restylianos)'s
[Bulma Wedding Planner Template](https://github.com/restylianos/bulma-wedding-planner-template),
whose license names lizzli, and it is part of
[awesome-bulma-templates](https://github.com/aldi/awesome-bulma-templates), aldi's collection of
free Bulma templates. This port was made from commit
[`1b6a8b961b651ad75e0b0b23abfce362bc28549a`](https://github.com/restylianos/bulma-wedding-planner-template/tree/1b6a8b961b651ad75e0b0b23abfce362bc28549a),
and the original's [live demo](https://restylianos.github.io/bulma-wedding-planner-template/)
shows the page it started from.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev wedding-planner`, which writes the project out,
installs it and starts it.

## What's inside

- `src/App.tsx` lays out the page, and `Header.tsx`, `Testimonials.tsx`, `Steps.tsx`,
  `Gallery.tsx`, `Contact.tsx` and `SiteFooter.tsx` hold its sections, built from bestax
  components in place of the original's Bulma markup.
- `src/index.css` names the original's colors once, at the top, sets back the Bulma 0.9 defaults it
  was made on, and holds the rules that stay its own.
- The gallery is bestax's `Carousel` in place of bulma-carousel: several cards in view on a
  tablet or wider and one on a phone, stepping a card at a time and running round from the last
  to the first, as the original's did.
- The page's pictures are drawn by the scenes in `src/scenes/`, and `public/img/` holds the logo
  (see [Images](#images)).
- Icons are Font Awesome, from its npm package, with the original's Font Awesome 4 names moved
  to the current ones. The Nunito Sans font loads from Google Fonts in `index.html`.

## Changes from the original

- "Learn more" scrolls to the steps with `scrollIntoView`, and jQuery is gone. The original
  scrolled there from every button on the page, Submit and Cancel included.
- The menu's links point at the page's sections, and choosing one on a phone closes the menu.
  In the original they lead nowhere.
- The contact fields follow one another. The original leaves the Email field unclosed, so the
  fields after it sat inside it, without the space between fields. Each label now names its
  field, the checkbox is bestax's `Checkbox`, which draws its own box, and the fields sit in a
  form: Submit stays on the page, and Cancel clears it. Send the message from the form's
  `onSubmit` in `src/Contact.tsx`. The "terms and conditions" are plain words, which the original
  links nowhere: link them once you have a page. The text above the form and the gallery are the
  original's placeholders: replace them with your own, and give your photos alt text, which
  the original's leave empty.
- On a phone, the steps keep the margin the other sections have. In the original their text ran to
  the screen's edges, and their columns past them, which let the page pan sideways.
- The gallery's dots sit under the cards rather than over their bottom edge, and between a phone
  and a tablet it shows one card, where bulma-carousel showed more as the screen widened.
- Every picture is one made for bestax, where the original ships unDraw illustrations and avatars
  and hot-links its gallery's photos from Unsplash and its logo from Icons8 (see
  [Images](#images)). The two clients show as the initials of their names, in bestax's `Avatar`.
- The contact heading reads "Let's connect", with its apostrophe.
- `index.html` pins Bulma's light scheme, as the original's design is light only.
- Smooth scrolling to the page's sections is off for visitors who ask for reduced motion.

## Images

The page's pictures come from the bestax scene library: React components in `src/scenes/` that
draw SVG in the page.

- `save-the-date`, an invitation card rising from an envelope sealed with a heart, is the hero's
  picture.
- `wedding-spots` draws the four steps (a wedding plan on a clipboard, a gown on a hanger, an open
  photo album and two glasses in a toast), three of the gallery's pictures (a three-tier cake,
  two rings in an open box and a tied bouquet) and the mailbox beside the contact form, a kind of
  the scene for each.
- `wedding-arch`, a flowered arch over an aisle between rows of chairs by the water, is the
  gallery's ceremony.
- `garden-party`, a long table laid with candles, glasses and flowers under strings of lights on
  a terrace by the water, is its reception.

[`templates/_scenes`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes) in the
bestax repository holds each scene's source and its reference pictures. They take the place of the
original's unDraw illustrations and the Unsplash photos it hot-links. The two clients show as the
initials of their names, in place of the original's avatars, whose source it does not record, so
the page shows no faces. `public/img/logo.svg`, two interlocking rings, is an SVG written by hand
for this port, in the scenes' style, in place of the Icons8 logo the original hot-links. No photo,
illustration, stock image or image-generation model went into any of them, and none copies
existing artwork, so this port ships only images made for it.

`image-provenance.json` records each image with its SHA-256 hash, the scenes among them, so anyone
can check that the file shipped is the one described here.

## License

MIT, as the original is. [LICENSE](LICENSE) keeps lizzli's notice, followed by the notice for
this port.
