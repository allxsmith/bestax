# Thistlebrook

An invented bank and its credit cards: the public site, a card application, and the banking app
behind a sign-in. It's built with [bestax](https://bestax.io), React components for Bulma v1, and
its charts with bestax-charts.

**It's a demo, with no real money.** Thistlebrook isn't a bank. Every name, person, rate and
figure is made up, nothing is an offer or advice, and nothing you type leaves your browser. Don't
type your own details: the application starts filled in with an invented applicant, and the one
form that takes a card accepts only the demo's test numbers, which start `0000`, a range no card
network issues from.

- **Home**, **the Everyday card** and **Apply:** what the bank offers, the card's demo rates beside
  a calculator of what it earns, and the three cards compared.
- **Checking**, **Savings** and **Rates:** what each account pays and costs, a calculator of what
  savings grow to, and how every rate moved this year.
- **Branches and ATMs:** a search over places in an invented town, on a drawn map. A real bank puts
  its map service's component in place of the drawing.
- **Security**, **Help** and the **legal pages:** what the bank does and never does, answers to
  search, and five sample documents that bind no one.
- **The application:** five steps, from a name to a card design. A mock decides from the income
  alone: under $15,000 is declined, $15,000 up to $30,000 gets a closer look, and anything from
  there is approved. A half-filled application waits in the tab.
- **The bank's home:** balances over 30 or 90 days, the card, when it's used, budgets, the latest
  payments and what's due next.
- **Checking** and **Savings:** what each holds, 90 days of its payments to search, filter and save
  as a file, and the demo account numbers.
- **Move money:** between the two accounts or to someone else, today or later, once or every month,
  with a review before it's sent and a list of what's still to go. Someone new takes a fresh check
  that it's you, and only an account number that starts `0000`.
- **Pay bills:** six invented billers, on autopay or not, with the month's bills on a calendar.
- **Cards:** freeze and unfreeze, spending limits, where the card works, a replacement, travel
  notices, and the virtual card's number, which shows after a fresh check that it's you and hides
  itself a minute later.
- **Rewards**, **Statements** and **Autopay:** points to redeem, where each month went, and how
  the card is paid.
- **Budgets** and **Alerts:** monthly limits by category with how each stands against the month,
  and what the bank tells you about in the app, by email or by text. No real message is sent.
- **Accounts:** sign up, sign in with a password or a passkey, the security center and the error
  pages, from the auth kit.

What you change stays in your browser, in IndexedDB, until **Reset the data** in the app's sidebar
puts it back. The demo's today is always December 16, 2026.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev thistlebrook`, which writes the project out with
its blocks and scenes, installs it and starts it.

The sign-in page offers the demo's accounts.

## A real backend

The app calls `/api/...` with `fetch`, through `src/api.ts`, and a mock answers in the browser:
the auth kit's handlers for accounts, `src/mocks/handlers.ts` for the bank, `src/mocks/money.ts`
for moving money and `src/mocks/plans.ts` for budgets and alerts. To use a server,
answer the same paths there, check the session on each, and set `VITE_API_MOCK=off` in a `.env`
file, which leaves the mock out of the build. The paths for the card's number, a new payee
and a new biller answer `step_up` until the session has confirmed it's its owner, as the auth kit's README, in `src/blocks/auth-kit/`,
describes. A real card form is a payment provider's: don't turn this one into it.

## Images

The cards are the card-art scene and the sign-in's picture is the shine-card scene, both from the
bestax scene library and drawn as code, as is the branch finder's town, the town-map scene. The favicon is a hand-written SVG drawn for this template.
`image-provenance.json` records them. The charts are drawn by bestax-charts from the data, and the
icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
