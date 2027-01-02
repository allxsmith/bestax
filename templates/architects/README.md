# Eavesholt, an architects' site

A site for a small architects' practice, built with [bestax](https://bestax.io), React components for
Bulma v1. Everything they've built stands on one street at one scale, with people to show the size.
Visitors walk along it, then put their own building on it and see what it might cost.

- **The street:** every building, a small street to walk with, and three things people ask.
- **A building:** the front drawn large, its story, its rooms from above and what went wrong. Open
  `/buildings/saltmarsh-library` to see one that's also cut down the middle.
- **Put yours on the street:** how wide, how deep and how many floors, beside a house they've built,
  with about what it costs and a short form.
- **How it goes:** the steps, each as wide as it is long, with what it costs and what you do.
- **Who we are:** the people, what they won't do, and what they're taking on.

**It's a demo.** The practice, its people, its buildings and its prices are made up. Nothing you type
leaves your browser, and a reload forgets it.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev architects`, which writes the project out with its
blocks, installs it and starts it.

## Make it yours

**The buildings** are in `src/projects.ts`, in the order they stand on the street: sizes in feet,
rooms, doors, windows and a story for each. The street, the small street, the plans and the building
pages are all worked out from there.

**To add one,** put an entry there, and its front in `src/drawings/fronts.tsx` under the same id. A
front is drawn in feet with the ground at 0, from a few pieces in `src/drawings/parts.tsx`. A drawing
cut down the middle is optional: give the entry a `cut` line, and the drawing in
`src/drawings/cuts.tsx`. The trees and the people in the gaps are `AFTER`, in `src/composites/Street.tsx`.

**If you have photos,** put bestax's `Image` where `Front` is in `src/pages/Building.tsx`. The street
still needs the drawn fronts.

**The money** is in `src/costs.ts`. What a square foot costs comes from the homes in `projects.ts`,
so a new home moves it. The steps, their months and the practice's part are there too.

**The practice** is in `src/site.ts`: the name, the people, and what they're taking on. **The colors**
are at the top of `src/index.css`, the drawings' own included.

## Plug in the form

The form hands each message to an `Inquiries` object. Its type is in `src/inquiries/types.ts`, and
`src/inquiries/index.ts` says which one the site uses. Write an object of that type that posts to your
server or form service, and put it there. The page doesn't change.

In the demo a message from `fail@example.com` doesn't go through, so you can see what that looks like.
Check what you get on your server too: the form's own checks only help the person filling it in.

## Images

The buildings, plans and Eavesholt's mark are inline SVG drawn for this template, and the favicon is a
simpler copy of the mark in a hand-written file, which `image-provenance.json` records. The icons are
Font Awesome's free set.

## License

MIT, as `LICENSE` says.
