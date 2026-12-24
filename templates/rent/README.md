# Bulma Rent Template, rebuilt with bestax

A rental listings landing page, with a search box, a grid of listing cards, rentals by state
and neighborhood, and a call to action for landlords, rebuilt as a React app with
[bestax-bulma](https://bestax.io).

The original is [aldi](https://github.com/aldi)'s
[Bulma Rent Template](https://github.com/aldi/bulma-rent-template), part of
[awesome-bulma-templates](https://github.com/aldi/awesome-bulma-templates), aldi's collection of
free Bulma templates. This port was made from commit
[`3d6bff06730d7274ab11f29f9b1c663819125dab`](https://github.com/aldi/bulma-rent-template/tree/3d6bff06730d7274ab11f29f9b1c663819125dab),
and the original's [live demo](https://aldi.github.io/bulma-rent-template/) shows the page it
started from.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev rent`, which writes the project out, installs it
and starts it.

## What's inside

- `src/App.tsx` lays out the page, and `SearchHero.tsx` (with `SiteNavbar.tsx`),
  `Listings.tsx`, `Marketplaces.tsx`, `Browse.tsx`, `Landlords.tsx` and `SiteFooter.tsx` hold
  its sections, built from bestax components in place of the original's Bulma markup.
  `ListingCard.tsx` is the card they share.
- `src/index.css` names the original's colors once, at the top, sets back the look it had on Bulma
  0.8 through Bulma's variables, and holds the rules that stay its own. `src/composites/Picture.tsx`
  is the rounded box each section's scene sits in. The page's pictures are drawn by `src/scenes/`
  (see [Images](#images)), and `public/` holds the favicon.
- Icons are Font Awesome, from its npm package.
- The headings and buttons name Montserrat, as the original's do, without loading it, so they
  show it only where it is installed. To have it everywhere, load it from Google Fonts in
  `index.html`.

## Changes from the original

- The logo is the site's name in type, and the "Made with Bulma" badge is a text link to
  bulma.io. The original shows Bulma's logo and badge, a trademark the port draws no copy of,
  hot-linked from bulma.io addresses that no longer exist, so both show as broken images there.
- The listing photos are homes drawn by the scene library, a different kind or seed on each card,
  in place of the placeholder the original hot-links from a placeholder service. Put each
  listing's photo in its place: `src/ListingCard.tsx` says how.
- The page has a favicon, a house with a lit door. The original has none.
- "Sign in" opens the demo of aldi's
  [Bulma Login Template](https://github.com/aldi/bulma-login-template). The original links a
  login page awesome-bulma-templates no longer has.
- The logo links to the home page, and "Apartments", "Houses" and "Post a listing" to their
  sections of this one. The listing titles and the page's other links have no `href` yet, so they
  don't send a visitor back to the top: give each one its page. The original links pages it never
  shipped.
- The state cards' photo descriptions come from what each card says. The original describes
  the Denver card's photo as houses on a card for apartments.
- The search box's icon is Font Awesome's glyph. The original draws Font Awesome's SVG with
  no Font Awesome script to size it, so it fills the box's corner.
- Pressing Enter in the search box stays on the page, where the original reloads it; run the
  search from the form's `onSubmit` in `src/SearchHero.tsx`.
- The labels on the turquoise buttons and the green tag are dark, as Bulma 1 draws them, and
  the footer's links take the darker turquoise Bulma 1 makes for text. The original's white
  labels and bright links fall well short of the contrast text needs.
- `index.html` pins Bulma's light scheme, as the original's design is light only.

## Images

The page's pictures come from the bestax scene library, React components in `src/scenes/` that
draw SVG in the page:

- `home-street`, homes along a street that curves away between low hills, under the search box in
  place of the original's `property_image.png`, and again at dusk over the landlords' call to
  action in place of its `cartoon_city.png`.
- `home-front`, one home seen across its lawn, in each listing card's photo, a different kind (a
  house, a cottage, a row of townhouses, a block of flats or a modern home) or seed on each card,
  in place of the 640x360 placeholder the original hot-links, and beside "All marketplaces" in
  place of its `house_for_rent.png`.
- `town-map`, a map of an invented town, its streets, river, park and shore, under the listings
  in place of the original's `city_clipart.png`.

The original does not record where its illustrations came from.
[`templates/_scenes`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes) in the bestax
repository holds their source and reference pictures. `public/favicon.svg`, a house with a lit
door, is an SVG written by hand for this port, in the scenes' style. No photo, illustration, stock
image or image-generation model went into any of them, and none copies existing artwork, so this
port ships no image of unknown origin.

`image-provenance.json` records each image with its SHA-256 hash, the scenes among them, so anyone
can check that the file shipped is the one described here.

## License

MIT, as the original is. [LICENSE](LICENSE) keeps aldi's notice, followed by the notice for this
port.
