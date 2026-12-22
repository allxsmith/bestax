# CRM

Cairnway, the CRM of an invented consulting firm: who to call next, and why. It's built with
[bestax](https://bestax.io), React components for Bulma v1, and its charts with bestax-charts.

- **Home:** the open pipeline and what's signed, your tasks and meetings for the day, who has gone
  quiet, and the team's latest activity.
- **Pipeline:** every deal on a board, a column for each stage. Drag a card, or pick a stage from
  its menu, which works from the keyboard and on a phone. The same deals show as a list too.
- **A deal:** its stage, figures and next steps, what's happened on it, its people and its files.
- **Contacts:** everyone the firm knows, with views, a search, filters and actions for the rows you
  select. Each has a page with a timeline, and a form that logs a call, an email, a meeting or a
  note, with Undo.
- **Companies and tasks:** how each client is doing, and what's due, yours and the team's.
- **Accounts:** sign up, sign in with a password or a passkey, two-factor and account recovery,
  and the error pages, from the auth kit.

Every person, business and number is made up. A mock API answers the app's requests in your
browser, keeping what you change in IndexedDB, and **Reset the data**, in the sidebar, puts it back.
The demo's day is always Wednesday, December 16, 2026.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev crm`, which writes the project out with its
blocks and scene, installs it and starts it.

Sign in as the demo's first account, `demo@example.com` with the password `demo1234`, or make an
account of your own. Whoever signs in takes the seat of the partner whose deals and tasks are "yours".

## A real backend

The app calls `/api/...` with `fetch`, through `src/api.ts`, and a mock answers in the browser:
the auth kit's handlers for accounts and `src/mocks/handlers.ts` for the CRM's data. To use a
server, answer the same paths there, check the session on each, and set `VITE_API_MOCK=off` in a
`.env` file, which leaves the mock out of the build. Then set `TODAY` in `src/data/seed.ts` to the
real day. The auth kit's README, in `src/blocks/auth-kit/`, says the same for the account side.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it,
with the scene on the sign-in page, which the bestax scene library draws. The charts are drawn by
bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
