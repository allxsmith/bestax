# Spannerwick, a plumber's site

A site for a small plumbing firm, built with [bestax](https://bestax.io), React components for Bulma
v1. Somebody picks what's wrong, and the price is drawn as a run of copper pipe: each length is as
long as what it costs, and the total lands in the sink. Then they book a time.

- **Prices:** what's wrong, the pipe, how soon somebody can come, and what earlier visits were
  quoted and came to.
- **Water everywhere:** for a leak. Which wheel to turn, the number to call, and what to do while
  you wait.
- **Book a visit:** the free times, where you are, and the price again.
- **On the way:** how many stops away the van is, with the part of town of each stop and never
  somebody else's address. Open `/visit/posy` to see it.
- **What people said** and **Who we are**.

**It's a demo.** The firm, its people, its prices and the towns are made up. Nothing you type leaves
your browser, and a reload forgets every booking.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev plumber`, which writes the project out with its
blocks, installs it and starts it.

## Make it yours

**The prices** are in `src/prices.ts`: coming out, an hour, and for each job its hours, its part and
what to do before the plumber comes. The pipe, the booking and the emergency page work everything
out from there, so a price changes in one place. An electrician's or a locksmith's site is the same
list with other jobs.

**The firm** is in `src/site.ts`: the name, the number, the plumbers, the reviews, and the towns with
the days each one gets a visit.

**The colors** are at the top of `src/index.css`, and the drawings' own are in `src/palette.ts`.

**The clock.** The demo's morning is always the same one, and the van's round is always that
afternoon's. Return `new Date()` from `src/clock.ts` when the diary is real.

## Plug in a real diary

The pages ask a `Visits` object for the free times, the bookings and where the van is. Its type is
in `src/visits/types.ts`, and `src/visits/index.ts` says which one the site uses. Write an object of
that type that asks your server, and put it there. The pages don't change.

Somebody else can take a time while a form is being filled in, so `book` and `change` throw
`TimeGone`, and the page offers the times again. In the demo that always happens to Monday's 10 to
noon, so you can see it.

Your server should check the town and the time itself, and it shouldn't send a browser anything
about the other stops but the part of town. An address like `/visit/posy` opens for whoever has the
link, so give each visit an id nobody can guess.

## Images

The pipe, the sink, the wheel and Spannerwick's mark are inline SVG drawn for this template, and the
favicon is a simpler copy of the mark in a hand-written file, which `image-provenance.json` records.
The bars are drawn by bestax-charts from the reviews, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
