# School PTA

The site of the Thimbleberry PTA, the parents and teachers of an invented elementary school. It's
built with [bestax](https://bestax.io), React components for Bulma v1.

- **Home:** the Read-a-thon's progress, the next events, three ways to help and the next meeting.
- **Events:** the year's events by month, by kind, with a calendar file of any one or all of them.
- **Volunteer:** the open shifts, each with the spots it has left, and a dialog to sign up. A shift
  you're on says so, and takes somebody else while it has a spot.
- **Join:** three memberships and a short form, with its errors and its welcome.
- **Fundraisers:** the Read-a-thon, a gift form, and where the money goes.
- **Meetings and minutes:** the next agenda, the minutes, the budget and the bylaws.
- **About us:** what the PTA does, the board and the committee chairs.

Every person, school and figure is made up. The site's "today" is Wednesday, December 16, 2026,
and its dates in `src/content.ts` follow from that.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev elementary-pta`, which writes the project out
with its blocks and scenes, installs it and starts it.

## A real backend

The site sends nothing and takes no payment. The three forms wait a moment and thank the sender:
`send` in `src/composites/form.ts` is where your request goes. They check their fields in the
browser only, so check them again on the server, and hand the gift and the dues to a payment
provider. A shift you sign up for keeps its spot until the page is left.

The events, the shifts, the money and the people are in `src/content.ts`. The calendar files, the
minutes and the reports are made in the browser.

## Images

The favicon, which is also the school's mark, is a hand-written SVG drawn for this template, and
`image-provenance.json` records it. The picture in the hero is the `fair-tent` scene, drawn in
code. The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
