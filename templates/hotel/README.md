# Bulma Hotel Template, rebuilt with bestax

A one-page hotel site: a full-height welcome over the hotel and its pool, rooms with a details
modal, the reception and location, a gallery carousel, a contact form beside a map, and a footer
with a newsletter sign-up, rebuilt as a React app with [bestax-bulma](https://bestax.io).

The original is [aldi](https://github.com/aldi)'s
[Bulma Hotel Template](https://github.com/aldi/bulma-hotel-template), part of
[awesome-bulma-templates](https://github.com/aldi/awesome-bulma-templates), aldi's collection of
free Bulma templates. This port was made from commit
[`2f7a1cfdcd96e97dd084aaf27a92ef98ed14bc28`](https://github.com/aldi/bulma-hotel-template/tree/2f7a1cfdcd96e97dd084aaf27a92ef98ed14bc28),
and the original's [live demo](https://aldi.github.io/bulma-hotel-template/) shows the page it
started from.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev hotel`, which writes the project out, installs it
and starts it.

## What's inside

- `src/App.tsx` lays out the page, and `WelcomeHero.tsx` (with `SiteNavbar.tsx`), `Rooms.tsx`
  (with `RoomDetailsModal.tsx`), `About.tsx`, `Gallery.tsx`, `Contact.tsx` and `SiteFooter.tsx`
  hold its sections, built from bestax components in place of the original's Bulma markup.
- The navbar's burger is bestax's `Navbar.Burger`, and the gallery is bestax's `Carousel`, several
  pictures in view on wider screens and one at a time on a phone, in place of the original's script
  and bulma-carousel.
- `src/index.css` names the original's colors once, at the top, sets back what Bulma 1 changed from
  the Bulma 0.9 the original was made for, and holds the rules that stay its own. What it sets back
  is the turquoise primary, the font, the radius, the neutral greys, the heading and button weights,
  and the navbar's colors. `src/scenes/` holds the pictures, scenes from the bestax scene library,
  and `public/` the favicon (see [Images](#images)).
- The social buttons take their brand colors from aldi's
  [bulma-social](https://github.com/aldi/bulma-social), as the original does: its classes go on
  bestax's `Button` through `className`.
- Icons are Font Awesome, from its npm package. The phone icons take the names that draw the
  original's glyphs, since Font Awesome 6 swapped `phone` and `phone-alt`.

## Changes from the original

- The rooms' "View Details" buttons open the hotel's details in a modal. In the original nothing
  opens it, so the buttons do nothing.
- The navbar's brand and the room details show the hotel's name in text, where the original shows
  Bulma's logo. The original loads the logo from an address on bulma.io that no longer serves it,
  so it shows a broken image, and the port ships no copy of the logo, which is Bulma's trademark.
- The newsletter field and button show a focus ring for keyboard users. The original takes the
  outline off both and puts nothing in its place.
- The newsletter button's orange and the reception buttons' cyan under the pointer are deeper than
  the original's, so the white on them reads at 4.5:1 or better.
- "Home" in the navbar links to the top of the page, and the Facebook and social buttons link to
  addresses such as `facebook.com/your-hotel`, in `src/SiteNavbar.tsx` and `src/SiteFooter.tsx`:
  put the hotel's own there. In the original they link nowhere.
- Typos in the text are fixed: "he Premier Diamond Double rooms" and "destinaiton".
- Submitting the contact form or the newsletter sign-up stays on the page and sends nothing. The
  original sends the
  sign-up as a POST to `#`, which a static host answers with an error page; send each one from its
  form's `onSubmit` in `src/Contact.tsx` and `src/SiteFooter.tsx`.
- The labels on the turquoise, cyan and green buttons are Bulma 1's dark ones, picked to read on
  those colors, where Bulma 0.9 put white on them. The Facebook and Twitter buttons take
  bulma-social's current brand colors.
- The contact form's labels name their fields, the map has a title, and the icon-only links and
  buttons have names, for screen readers.
- The phone numbers agree: the original's mobile "Call Us" dialed a different number from the
  desktop one and the footer, and the reservation link showed a digit fewer than it dialed.
- "Welcome to Bulma Hotel" is an `h1`, with the same look; the original made it a `<p>`, so it
  was missing from the page's headings.
- The gallery's pictures have alt text that says what each shows; give your own photos the same.
- The welcome's picture is a resort at dusk, so the white title reads over its sky and sea, and the
  navbar's text over it is light: the brand and its icons always, and the menu's links from the
  desktop up, where an underline marks the current page's. Below that the menu opens on a white
  panel, as in the original, and keeps its dark links.
- `index.html` pins Bulma's light scheme, as the original's design is light only.

## Images

The page's pictures are scenes from the bestax scene library, React components in `src/scenes/`
that draw SVG in the page. [`templates/_scenes`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes)
in the bestax repository holds each one's source and its reference picture.

- [`seaside-resort`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes/seaside-resort),
  a resort hotel's two wings round a glowing pool, behind the welcome, in the library's dusk
  palette. The gallery's pool is the same scene by day, at another seed.
- [`home-room`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes/home-room), a
  bedroom, for the four rooms: sunlit for the gold rooms and at dusk for the diamond ones, with a
  single bed or a double by its seed.
- [`front-desk`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes/front-desk), the
  hotel's reception, beside its phone numbers.
- [`hearth-dining`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes/hearth-dining),
  [`spa-stones`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes/spa-stones),
  [`garden-party`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes/garden-party)
  and [`cocktail-bar`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes/cocktail-bar),
  the gallery's restaurant, spa, terrace and bar.

They take the place of the original's welcome photo, whose source the original does not record,
and the Unsplash photos it loads for the rooms, the reception and the gallery. `public/favicon.svg`,
a brass service bell, is an SVG written by hand for this port, in the scenes' style; the original
has no favicon. The blocky mouse under the welcome, an icon `src/WelcomeHero.tsx` draws inline,
was drawn for this port as a few squares, in place of the original's. No photo, illustration,
stock image or image-generation model went into any of them, and none copies existing artwork, so
this port ships no image of unknown origin.

`image-provenance.json` records each image with its SHA-256 hash, the scenes among them, so anyone
can check that the file shipped is the one described here.

## License

MIT, as the original is. [LICENSE](LICENSE) keeps aldi's notice, followed by the notice for this
port.
