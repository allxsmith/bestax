# Auth kit showcase

Keyfold, an invented account kit for React apps, showing every page it has. It's built with
[bestax](https://bestax.io), React components for Bulma v1, on the bestax auth kit.

- **The landing page:** what the kit does, with a way into each of its pages, every page in one
  list, the demo accounts to sign in as, the two calls that set it up in an app, and questions
  answered.
- **The kit's own pages:** sign up with an emailed code, sign in with a password, a passkey or an
  emailed link, single sign-on, two-factor, password resets, account recovery, a locked account,
  and the 401, 403 and 404 pages.
- **A small signed-in app** for the account pages to sit in: a dashboard of the session, the
  security center, two-factor setup, and a team page only owners and admins may open.

Every person, account and message is made up. A mock API answers the app's requests in your
browser and keeps the accounts, passkeys and sessions in IndexedDB, so nothing you type leaves it.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev auth-kit-showcase`, which writes the project out
with its blocks and scenes, installs it and starts it.

The landing page lists the demo accounts, with their passwords, and signs in as each in a click.
The page viewer, the round button on the right edge, lists them too, with the messages the mock would
have sent.

## A real backend

The pages call `/api/...` with `fetch`, and the auth kit's mock answers in the browser. To use a
server, answer the same paths there and set `VITE_API_MOCK=off` in a `.env` file, which leaves the
mock out of the build. The auth kit's README, in `src/blocks/auth-kit/`, lists every path and what
it answers. The landing page's demo accounts come from the mock's demo paths, which a real
backend doesn't have, so the page then says there are none.

## Images

The key shield is a scene from the bestax scene library, drawn in code, and
`image-provenance.json` records it with the favicon, a hand-written SVG drawn for this template.
The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
