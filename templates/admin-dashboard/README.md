# Admin dashboard

The admin of Mossgate, an invented SaaS: the team's view of every workspace that signs up, what
each one pays, and how the service is doing. It's built with
[bestax](https://bestax.io), React components for Bulma v1, and its charts with bestax-charts.

- **Dashboard:** key figures in tiles, revenue by plan, the plan mix, signups and cancellations,
  the API's health, the newest workspaces and the latest activity. The live figures tick every
  few seconds, and the Live switch in the header pauses them.
- **Customers:** every workspace in a table with views by status, a search, filters, sorting,
  pages and actions for the rows you select. Each opens a page of its own, with its usage,
  contacts and notes, and its invoices, which download as text files.
- **Settings:** the workspace's details and alerts, and the team: the accounts that can
  sign in, their roles, and invitations to join. An owner sets roles and removes people; an admin
  invites.
- **Accounts:** sign up, sign in with a password or a passkey, two-factor and account recovery,
  and the error pages, from the auth kit. Security, under Settings, is each account's security
  center, and the way to its two-factor setup.

Every person, business and number is made up. The data is generated from a seed in your browser,
and a mock API answers the app's requests there too, keeping what you change in IndexedDB.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev admin-dashboard`, which writes the project out
with its blocks and scene, installs it and starts it.

Sign in as the demo owner, `demo@example.com` with the password `demo1234`, or
make an account of your own.

## A real backend

The app calls `/api/...` with `fetch`, through `src/api.ts`, and a mock answers in the browser:
the auth kit's handlers for accounts and `src/mocks/handlers.ts` for the admin's data. To use a
server, answer the same paths there, check the session on each, and set `VITE_API_MOCK=off` in a
`.env` file, which leaves the mock out of the build. The auth kit's README, in
`src/blocks/auth-kit/`, says the same for the account side.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records
it. The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free
set.

## License

MIT, as `LICENSE` says.
