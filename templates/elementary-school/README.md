# Elementary school

The site of Thimbleberry Elementary, an invented school for kindergarten through fifth grade. It's
built with [bestax](https://bestax.io), React components for Bulma v1.

- **Home:** the notice of the day, links to what families look for most, the news, what's coming
  up, today's lunch and a word from the principal.
- **News:** the stories by category, with a search, and a page for each.
- **Calendar:** the month, with events, days off, early releases and the PTA's plans, each kind
  shown or hidden, and a calendar file of any event or all of them.
- **Lunch menu:** breakfast and lunch, a week at a time.
- **Before and after care:** hours, an afternoon's plan, rates and questions.
- **Family resources:** the bell schedule and the office's forms.
- **Staff directory:** everyone by name, grade or room.
- **Enroll and Contact:** two forms, each with its errors and its thank-you.

Every school, town and person is made up, and there are no pictures of children. The site's
"today" is fixed at Wednesday, December 16, 2026, in `src/content.ts`, so the notice, the menu and
the calendar always agree.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev elementary-school`, which writes the project out
with its blocks and scenes, installs it and starts it.

## A real backend

The site sends nothing. The two forms wait a moment and thank the sender: `send` in
`src/pages/Enroll.tsx` and in `src/pages/Contact.tsx` are where your requests go. Both check their
fields in the browser only, so check them again on the server.

The news, the calendar, the menu and the staff are in `src/content.ts`. The calendar files, the
menu and the office's forms are made in the browser by `src/composites/files.ts`.

## Images

The favicon, which is also the school's mark, is a hand-written SVG drawn for this template, and
`image-provenance.json` records it. The picture in the hero is the `schoolhouse-hill` scene, drawn
in code. The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
