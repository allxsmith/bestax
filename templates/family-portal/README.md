# Family portal

Thimbleberry Elementary's portal for families: two children's school day, in one place. The school
is the one in the gallery's Elementary school template, with the same teachers, rooms and dates.
It's built with [bestax](https://bestax.io), React components for Bulma v1, and its chart with
bestax-charts.

- **Today:** what each child is doing now and next, what's due, and what's coming up. Report an
  absence, or write to a teacher.
- **Timetable:** a child's week, by day and time. On a phone it's one day at a time.
- **Homework:** what's to do, started, handed in and returned, on a board or in a list. Each piece
  has a page, and the diorama's takes files.
- **Progress:** each standard with its marks, words read aloud month by month, and attendance.
- **Messages, calendar and forms:** conversations with the school, the month with each child's
  dates, and a permission slip to sign.
- **Accounts:** sign up, sign in with a password or a passkey, two-factor and account recovery, and
  the error pages, from the auth kit. Each account is its own.

The school, the town, the family and everyone in it are invented. The children are names, classes and
initials: no photos, no birthdays, no addresses and no health details. A mock API answers the app's
requests in your browser, keeping what you change in IndexedDB, and **Reset the data**, in the
sidebar, puts it back. The demo's time is always 10:40 AM on Wednesday, December 16, 2026.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev family-portal`, which writes the project out with
its blocks and scene, installs it and starts it.

Sign in as the demo's first account, `demo@example.com` with the password `demo1234`, or make an
account of your own. Whoever signs in is the children's parent.

## A real backend

The app calls `/api/...` with `fetch`, through `src/api.ts`, and a mock answers in the browser: the
auth kit's handlers for accounts and `src/mocks/handlers.ts` for the portal's data. To use a server,
answer the same paths there, check on each that the children belong to whoever is signed in, and set
`VITE_API_MOCK=off` in a `.env` file, which leaves the mock out of the build. Then, in
`src/data/seed.ts`, set `TODAY` and `NOW` to the real day and time, `LAST_DAY` to the end of your
school year, and the days off in `EVENTS` to yours: an absence can be reported on any school day from
`TODAY` to `LAST_DAY`. The auth kit's README, in `src/blocks/auth-kit/`, says the same for the
account side.

## Images

The favicon is a hand-written SVG drawn for the school, and `image-provenance.json` records it, with
the scene on the sign-in page, which the bestax scene library draws. The chart is drawn by
bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
