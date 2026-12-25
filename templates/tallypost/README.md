# Shared inbox

Tallypost, a shared inbox as the four people of an invented canoe outfitter use it: one address,
and nobody answers the same email twice. It's built with [bestax](https://bestax.io), React
components for Bulma v1.

- **Inbox:** a list beside the conversation that's open, with a divider to drag between them.
  Sort it, narrow it to open, waiting or done, and pick several to change at once. A phone shows
  one at a time, and Back finds the list and the conversation where they were left.
- **A conversation:** who has it, its status and labels, snoozing, a reply box, and notes only the
  team sees, with who wrote and what's happened so far beside it.
- **Drafts:** a message saves as it's written. One that didn't go out says why and can be tried
  again, and one left half done picks up where it was.
- **Search:** by words, month, status, label, who has it and whether it holds a file. A search can
  be saved to the sidebar.
- **Rules, labels and saved replies:** rules sort new mail from the top down. The round arrow over
  the inbox's list brings in a new email, so you can watch them work.
- **Time away:** the team page says who's away and until when, and sets your own time away, ended
  early with one button. While somebody is away the rules leave their new mail for the team, and
  the menus that assign say so. What they already had stays theirs.
- **Keys:** `J` and `K` move, `E` marks done, `Z` undoes, `?` lists the rest, and Cmd or Ctrl with
  `K` finds anything by name. Single keys can be turned off.
- **Accounts:** sign up, sign in with a password or a passkey, two-factor and account recovery,
  and the error pages, from the auth kit.

**It sends nothing.** Every person, business and message is made up, and every address uses a
domain reserved for examples. A mock API answers the app's requests in your browser, keeping what
you change in IndexedDB, and **Reset the demo's mail**, in the menu beside your name, puts it back.
A file you attach stays on your computer: only its name and size are kept. The demo's day is
always Monday, March 16, 2026, so a conversation snoozed past it stays that way until you mark it
open.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev tallypost`, which writes the project out with
its blocks and scene, installs it and starts it.

Sign in as the demo's first account, `demo@example.com` with the password `demo1234`, or make an
account of your own. Whoever signs in is the person whose mail is under "Mine".

## A real backend

The app calls `/api/...` with `fetch`, through `src/api.ts`, and a mock answers in the browser:
the auth kit's handlers for accounts and `src/mocks/handlers.ts` for the mail. To use a server,
answer the same paths there, check the session on each, and set `VITE_API_MOCK=off` in a `.env`
file, which leaves the mock out of the build. Sending, receiving and storing files is then the
server's work. Set `TODAY` in `src/data/seed.ts` to the real day. The auth kit's README, in
`src/blocks/auth-kit/`, says the same for the account side.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it,
with the scene on the sign-in page, which the bestax scene library draws. The mark beside the name,
in `src/composites/Mark.tsx`, is the same tally drawn in code. The icons are Font Awesome's free
set.

## License

MIT, as `LICENSE` says.
