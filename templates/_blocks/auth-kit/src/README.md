# The auth kit

Accounts for a React app: sign up, sign in with a password or a passkey, and the pages around
them, built with [bestax](https://bestax.io) components on React Router in data mode. The flows
are real. Only the backend is mocked: the app calls `fetch('/api/…')`, and an
[MSW](https://mswjs.io) mock answers in the browser, keeping accounts, passkeys and sessions in
IndexedDB so they survive a reload. Passkeys use the real WebAuthn API through
[SimpleWebAuthn](https://simplewebauthn.dev), with the mock checking them the way a server would.

## How an app uses it

`src/main.tsx` names the app and starts it. `startApp` starts the mock API, then makes the router,
then renders, in that order, because the router runs the first page's loaders straight away and
they call the API. It returns the router, which the page viewer takes to list the app's pages.

```tsx
import '@allxsmith/bestax-bulma/bestax.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App.tsx';

configureAuth({
  appId: 'larkspur',
  appName: 'Larkspur',
  signedInPath: '/app',
  tagline: 'Shared notes for small teams.',
});
const router = await startApp(createAppRouter);
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
```

`tagline` is optional: one line on what the app is, which the signed-out pages show beside their
art. So is `art`, the picture beside them: the kit's mascot by default, a button that plays its
trick, or the template's own (a scene from `src/scenes/`), or `false` for none, which centers the
pages on their own. `artFit` says how that art fills its panel: `'contain'`, the default, sets it in
a box in the middle, as the mascot is, and `'cover'` fills the whole panel behind the brand and the
pitch, for a landscape scene. With `'cover'` the kit hands the art `fit="cover"`, as scenes take it,
unless it gives its own, and on a phone the art runs the band's full width, in a band twice as wide
as it is tall. A covering art is a backdrop under the panel's text, so it's a scene rather than a
control (a `SceneButton` stays `'contain'`), and its top and bottom stay dark, as the night palettes
keep them, so the text over it reads. And `brand` sets the app's mark beside its name: `{ icon }`
puts the template's own icon on the kit's tile in place of its key, and `{ logo }` puts the
template's logo in place of the tile, with `logoOnNight` for the dark art panel when the logo is
dark itself. The name sits beside the mark, so the mark is hidden from screen readers.
`idleTimeoutMinutes` sets how long the mock keeps a session with no activity, 15 minutes unless
the template says otherwise, or `false` for no limit (**The idle timeout**, below).

A page that says a change is made after the router reloads its data needs `useTransitions: false`:
`startApp(createAppRouter, { useTransitions: false })`. By default React Router draws what it loaded
in a React transition, and the words can come first. Then await `revalidate()` before setting the
words, or, for an action's answer, wait for `useNavigation().state` to be `idle`, as `PageResult`
does.

`src/App.tsx` puts the kit's routes beside the app's own under `authRoot`, whose middleware asks
the API who is signed in on every navigation:

```tsx
export function createAppRouter() {
  return createBrowserRouter([
    authRoot([
      { index: true, Component: Home, ...page('Home', 'Public') },
      ...authRoutes,
      {
        path: 'app',
        middleware: [requireSignedIn],
        Component: AppLayout,
        children: [
          { index: true, Component: Dashboard, ...page('Dashboard', 'App') },
          ...accountRoutes,
        ],
      },
      ...errorRoutes,
    ]),
  ]);
}
```

- `requireSignedIn` sends a signed-out visitor to `/sign-in?next=…` and back afterwards.
  `requireRole('owner', 'admin')` also shows the 403 page to anyone else.
- `accountRoutes` are the signed-in account's own pages: the security center and two-factor.
  They go among the children of the app's signed-in route, so they sit in its layout: under
  `/app`, the security center is at `/app/account/security`.
- `configureAuth({ teamPath: '/app/team' })` names the app's team page, where the security
  center sends the team's only owner to make someone else an owner before deleting the account.
  Leave it out of an app with no team page, and the security center says only that a team always
  keeps an owner.
  `teamName: 'Harbor Team'` names the team in invitations; without it they say "the team".
  `securityPath: '/app/account/security'` says where those account routes are mounted, so the
  page a new member lands on can link to the security center.
- `configureAuth({ personalAccounts: true })` is for an app whose accounts are each their own, as at
  a bank or a shop. There's no team, so no account is its only owner and anyone may delete theirs,
  after the same fresh check and the same phrase, and no page speaks of a team or a role. Left out,
  the accounts make up one team. A real backend decides this itself: it answers `lastOwner: false`.
- `authRoot` puts the idle timeout's warning beside every page, whatever root `Component` the
  template gives it.
- `useSession()` gives a page the signed-in user, or null.
- `page(title, group)` gives a route its handle: the tab's title, and the group the page viewer
  lists it under (`Public`, `App`, `Account` or `Errors`). Every page route has one, so the viewer
  builds its page list from the router itself.

## The look

Every signed-out page sits in `AuthLayout`: the art on one side and the page on the other from the
tablet breakpoint up, or the art as a band above it on a phone. The art is the key-shield scene from
`src/scenes/key-shield/`, on a night sky that `NightSky` paints in both color schemes, with a scoped
`Theme`, so the app's own colors stay its own. `AuthLayout` takes an `icon` and a `tone` for the
tile over its heading. `Brand` is the app's mark and name, `BrandMark` the mark alone, `OrDivider`
the line with a word in it between two ways in, `IconTile` an icon on a tinted tile, `Callout` a
tinted panel with an icon (the form's errors and notices are ones), `AccountRow` an account's
avatar, name and email, and `BackLink` a link with an arrow. All of them are exported for the app's
own pages. Icons come from Font Awesome through bestax's `Icon`, and `startApp` loads its
stylesheet.

## The pages

| Path                                     | What it does                                                             |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| `/sign-up`                               | Name, email and the terms, then a code is emailed                        |
| `/sign-up/verify`                        | The six-digit code, and a new one on request                             |
| `/sign-up/finish`                        | A passkey, or a password, which makes the account                        |
| `/sign-in`                               | A password, the passkey button, or a passkey from email autofill         |
| `/sign-in/link`, `/sign-in/link/confirm` | A sign-in link by email; opening it asks before it signs in              |
| `/sign-in/sso`, `/sso/callback`          | Single sign-on: a work email finds the organization's provider           |
| `/sso/authorize`                         | The demo's stand-in for an organization's identity provider              |
| `/forgot-password`, `/reset-password`    | A reset link by email, then a new password, which signs out elsewhere    |
| `/sign-in/two-factor`                    | The second step: an authenticator code, a texted code or a recovery code |
| `/sign-in/locked`                        | Too many wrong passwords: they're paused, and a passkey still signs in   |
| `/sign-in/unlock`                        | The link a lock emails, which lifts it; it works signed in or out        |
| `/account-recovery`                      | When every way in is lost: an emailed code, a day's hold, a new password |
| `/account-recovery/cancel`               | The link the recovery email carries, to stop a recovery that isn't yours |
| `/email/undo`                            | The link an email change sends the old address, which puts it back       |
| `/account-deleted`                       | Where deleting the account lands, signed out                             |
| `account/security` (signed in)           | Passkeys, two-factor, the password, signed-in devices and activity       |
| `account/two-factor` (signed in)         | Set up an authenticator app and a backup phone, keep recovery codes      |
| `/legal/terms`, `/legal/privacy`         | What the sign-up form's terms box links to                               |
| `/errors/401`, `/errors/403`, any other  | The 401 and 403 pages, and the 404 for an address nothing matches        |

**Two-factor.** A password or an emailed link signs in only after a second factor when the
account has two-factor on: a code from an authenticator app (TOTP, the six-digit codes every app
reads from an `otpauth://` link), a code texted to a backup phone, or one of ten recovery codes,
each used once. Setting up the app shows its link as a QR code to scan, with the key beside it
for anyone who can't. A passkey counts as two factors on its own, and single sign-on leaves the
second factor to the organization's provider, so neither asks.

**Account recovery** is for someone who has lost every factor. The code goes to the account's
email, then the request waits a day while a warning with a link to cancel it goes to that email and
to the backup phone, if the account has one, and the owner signing in cancels it too. The hold
gives the owner a day to see the warning and stop someone who took over the mailbox. It can't make
sure they do: without a backup phone the warning goes only to that mailbox, and the recovery
finishes after the day whether or not anyone read it. Finishing sets a new password and takes off
two-factor and every passkey.

**The security center** lists the account's passkeys, with when each was added and last used, to
add, rename or remove; the email and the password, to change; whether two-factor is on; each
device signed in, to sign out; the 20 latest events of the last 30 days; and deleting the account.
Adding or removing a passkey, a new password, a new email, deleting the account and signing out
everywhere else first ask the visitor to confirm it's them: with a
passkey, or an authenticator code when two-factor is on and the password when it's off. A new
password's dialog opens after the check, so the password is typed once the check has passed. Wrong
codes count against the account as a sign-in's second step does, and wrong passwords toward the
password lock. A check covers the
next five minutes. An account single sign-on made takes no password or passkey of its own, so its
organization's sign-in is its check, for five minutes after, unless it has turned two-factor on,
when it confirms with a code like any other. The last way in can't be removed, and
a new password signs out every other device and ends the links already emailed. `PageHeading` and
`CardTitle` are its heading and its cards' titles, and the app's own pages can use them too.

**A fresh check for the app's own changes.** An app page asks for the same check before something
of its own, showing a card's number or adding a payee, say. Its mock handler calls
`requireFreshCheck(cookies)` from `mocks/freshCheck.ts`, which hands back who is asking, or the
answer to send instead: 401 signed out, or 403 with the code `step_up`. Its route action wraps the
request in `withStepUp(request, change)`, which calls `change` with the form's fields and answers
`{ done }` with what it returned, `{ stepUp }` when the API asked for the check, or `{ error }`
when something else went wrong, for the page to show.
The page shows `StepUpDialog` with the `stepUp` it got, and the dialog posts back to the same
action, which runs the check and then the change, with the fields the first try had:

```tsx
export const cardAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, fields => cardApi.reveal(fields.id));

export function CardCheck() {
  const result = useActionData<typeof cardAction>();
  // Shown until it's put away; the next answer opens it anew.
  const [closed, setClosed] = useState<typeof result>(undefined);
  if (!result || result === closed || !('stepUp' in result)) return null;
  return (
    <StepUpDialog
      {...result.stepUp}
      what="Showing the card number"
      error={result.error}
      onClose={() => setClosed(result)}
    />
  );
}
```

The check covers the security center's changes and the app's alike, for the same five minutes.
Cancel in the dialog stops the change up to the moment the check passes, and so does leaving the
page. The API may have taken the check by then, and it would cover the next change. A change already
sent when the visitor leaves finishes. An action that calls `confirmItsYou` itself passes it
`request.signal`, which is how it hears that they left.
A field named `password` isn't carried through the check, so a change that takes one asks for it
after. The preview's Dashboard shows its export key this way.

**Changing the email.** After the check, a six-digit code goes to the new address, and the code
makes the change, from the session that asked for it, in one transaction with the check that no
other account has the address. A change gets five tries, each taken before its code is checked, so
codes sent at once can't all be. An address that already has an account looks the same: it gets an
email saying so, and no code works, so the dialog tells nobody who has an account. The change ends
the links already sent to the old address, and the old address gets a notice with a link that
undoes the change, once, for 7 days. Undoing puts the old address back, ends every session and
takes the password away, since whoever made the change had a session and may know it: until a new
password is set, only a passkey, an emailed link or single sign-on gets in, and the undo goes
straight on to choosing one. Meanwhile the old address is held for the account, so sign-up, single
sign-on and other accounts' changes treat it as taken and nobody can claim it to break the undo.
An undo ends only the undo links sent after its own, so a second change can't take away the first
one's undo. A new password ends every other link the account has, but not these, so whoever holds
the new address can't reset its password to take the undo away. An account single sign-on made can't change its email, since its organization finds it
by that address.

**Deleting the account.** After the check, typing "delete my account" arms the button. The account
goes with its passkeys, sessions, links and activity, in one transaction; the browser is told to
forget its passkeys; and the visitor lands, signed out, on a page that says so. The address gets a
last email, in case it wasn't them. The team's only owner can't delete their account: the security
center says why, and links to `teamPath`, when the app gives one, to make someone else an owner
first.

**The team.** The mock keeps no team record: every account is on the one team, and its role
(owner, admin or member) says what it may do there. `teamApi.members()` lists the team for owners
and admins, and `teamApi.setRole(id, role)` lets an owner set anyone's role but their own, checked
in one transaction, so the team always keeps an owner. `teamApi.removeMember(id)` lets an owner
take anyone but themselves off the team. Their account goes with everything it holds, as if they
had deleted it themselves, and so do the invitations they sent. They get an email, and wherever
they were signed in, the next request sends them to the sign-in page, which says they were removed:
`GET /api/session` answers `removed: true` with its `user: null`, and `GET /api/session/idle` the
same with its `idleMs: 0`. With `personalAccounts` there is no team, so nobody is removed. For a team page the kit exports `RemoveButton`, `RemoveDialog`, which
asks first, and `removeAction(form)`, which the page's own action calls and which answers undefined
for any other form. The preview's Team page uses all of these.

**How a change went.** `FormError` and `FormNotice` say it where the form is, and scroll into view
when the answer comes. A long page whose changes are spread down it, such as the security center or
a team page, renders one `PageResult` instead, with its action data as `answer`: a toast that shows
wherever the page is scrolled, and a live region that says it to screen readers.

**Invitations.** Owners and admins invite people by email, as a member, an admin or, from an owner
only, an owner (`teamApi.invite`). It takes a note too, which goes in the email. An invitation is
for a new person: an address that has an account is on the team already and is refused, so an invitation never changes anyone's role, and
an address has one invitation at a time. An invitation stands only while whoever sent it could
still send it: once they are demoted below its role or their account is gone, its link stops
working. If its address gets an account another way, the link makes nothing and the team page
lists it as having an account, so it can still be revoked. The emailed link (`/invitation?token=…`) works once, for
7 days, and the mock stores only its hash. Opening it spends nothing. Accepting takes a name and
the terms, then goes to sign-up's last step for a passkey or a password, with no emailed code,
since the link proved the address. The account is made for the invitation's address with the
invitation's role, in the same transaction that spends the link, so a link revoked, sent again or
expired meanwhile makes no account. Declining spends the link and emails whoever sent it.
`teamApi.revokeInvitation` ends a link at once, and `teamApi.resendInvitation` sends a new link,
with 7 more days, in the resender's name, and ends the old one, at most once a half-minute. Someone signed in as another
account is asked to sign out first. For a team page the kit exports `InviteButton`,
`InviteDialog`, `PendingInvitations` and `inviteAction(form)`, which the page's own action calls
first and which answers undefined for a form that isn't an invitation's. `teamApi.members()`
gives the page `inviteRoles` and the pending `invitations`. `configureAuth({ demoInvitations })`
seeds the demo with some already out. The preview's Team page shows all of
it.

Wrong second factors count against the account, not one sign-in, so starting again doesn't buy
more guesses, and texts and recovery emails go out at most once a half-minute.

**A locked account.** Ten wrong passwords in a row, at sign-in or in the security center's check,
pause passwords for 15 minutes, whoever is typing them. The sign-in form shows the locked page, and
the account's email gets a link that lifts the lock now, which shows whose account it is and waits
for a press. Only guessing stops: a passkey, an emailed link and single sign-on still sign in, and a
new password ends the lock, since the guesses were at the old one. An email with no account locks
the same way, and its email says there's no account, so a lock tells a stranger nothing. Anyone can
lock an account's passwords by guessing at them, which is why every other way in stays open. Wrong
codes keep a lock of their own, which the link doesn't lift, so someone holding the mailbox and the
password can't buy more guesses at the code with it.

**The idle timeout.** The API ends a session that has seen no activity for its limit, and a request
after that answers as signed out. A navigation is activity, and so are keys, clicks and scrolls on
a page, which `SessionTimeout` passes on at most once a minute. A minute before the end it asks the
API how long is really left, so the account in use in another tab puts it off, and then shows
"Still there?" with a countdown, "Stay signed in" and "Sign out now". Left alone, it signs out to
the sign-in page, which says why and goes back to the same page after. A session that ended
another way, signed out from another device, say, signs the page out without saying it went idle, and
so does "Stay signed in" when the API can't be reached to take it.

No form tells a stranger who has an account. A sign-up, a sign-in link or a reset for an email
that has one gets the same next page as one that doesn't, and only the email it receives differs.
An emailed link shows what it's for and waits for a press of its button, so a mail scanner that
follows links can't use one up.

## The mock API

`mocks/` is the whole backend: `handlers/` answers each request, `db.ts` is its IndexedDB, and
`rp.ts` says who the passkeys belong to. Only the mock opens that database; the app reaches it over
`fetch` like any server. The session is an `HttpOnly` cookie the app never reads, set host-only so
a demo on a shared host keeps it to itself.

msw normally answers from its service worker, which its Vite plugin writes into the build. Where a
page can't register one, the same handlers run behind a patched `fetch` instead. StackBlitz keeps
its own service worker in charge of its preview, so there that is the only path.

**The demo account.** The first demo account is `demo@example.com` with the password `demo1234`,
short so a visitor can type it. The sign-in page reads the demo accounts from
`GET /api/demo/accounts` and offers the first whose seeded password still signs in and that has no
two-factor on (`hasTwoFactor`), in a "Try the demo" notice with a button that fills the form. A
real backend has no such endpoint, so the notice isn't there. Single sign-on's page offers
`demo@sso.example`. A database seeded when the owner's address was longer has that account moved
to the new one as the mock opens it, with the new password only if the seeded one was still in
use.

`/api/demo/*` exists only in the mock, for the page viewer: `GET /api/demo/accounts` lists the
demo accounts (invented people, with their passwords) the database still has, `POST /api/demo/sign-in-as` signs in as
one, `GET /api/demo/outbox` lists the emails and texts the API would have sent (`?to=` for one
address), and `POST /api/demo/reset` puts everything back. `/api/demo/sso/authorize` plays the
identity provider behind "Continue with SSO", for an invented organization: try
`demo@sso.example`. `GET /api/demo/authenticator` is the demo's authenticator app,
the current code for the account signing in or setting up (or `?email=`), and
`POST /api/demo/recovery/skip-hold` ends an account recovery's hold at once. One demo account has
two-factor on, with one of its recovery codes in the list. `api/demo.ts` reads a missing endpoint
as "nothing to show", so a real backend needs none of them.

**Serving it from a folder.** Vite's `base` says which, `/portal/` say, and the router, the mock's
worker and the addresses in emails follow it. Write a path without the folder wherever the router
reads it, and use `withFolder` from `address.ts` where only the browser does.

A template's own data API goes beside the kit's handlers:
`startApp(createAppRouter, { mockHandlers: () => import('./mocks.ts').then(m => m.handlers) })`.

## Passkeys

- The relying party ID is the page's hostname, never a parent domain, so the same build works on
  `localhost`, a demo's own subdomain and StackBlitz's preview.
- A passkey made or used in a cross-origin frame reports the top-level site, and the mock accepts
  only the ones `allowedTopOrigins` in `mocks/rp.ts` lists. It lists `https://stackblitz.com`,
  whose editor shows the preview in such a frame.
- The algorithms are pinned to ES256, EdDSA and RS256, so a passkey made in one browser verifies in
  every other.
- After each sign-in the app tells the browser which passkeys the account still has, and when the
  API refuses a passkey it no longer knows (after a reset, say), the app tells the browser to stop
  offering it. These are WebAuthn signals; a browser without them skips them. An app served from a
  folder doesn't send the second, since passkeys belong to the host and the one it doesn't know may
  be another app's there. It names itself on each passkey for the same reason.
- Autofill starts again after every failed try, so the list is there for the next one.
- A passkey prompt closes when the visitor leaves its page or signs in another way: the action
  hands `signInWithPasskey` or `signUpWithPasskey` its `request.signal`. Autofill waits in the
  background, so a prompt opening ends it, and nothing else on the page does.

To try passkeys without saving a real one, use a virtual authenticator. In Chrome: DevTools, the ⋮
menu, More tools, WebAuthn. Tick "Enable virtual authenticator environment", then add one with
protocol ctap2, transport internal, and both "Supports resident keys" and "Supports user
verification" ticked. Passkeys made while it's on live only in that panel.

## Moving to a real backend

1. Point `/api` at your server: in development, `server.proxy` in `vite.config.ts`; in production,
   the same origin as the app, so the session cookie stays first-party.
2. Set `VITE_API_MOCK=off` (in `.env`, say). `startApp` then skips the mock, and the build leaves it
   out.
3. Make your server answer the paths in `api/auth.ts`, `api/account.ts` and `api/team.ts` with the same JSON, and errors as
   `{ "error": { "code", "message" } }`. A change that needs a fresh check answers 403 with the code
   `step_up` until `POST /api/account/step-up` has passed in the last five minutes. `GET /api/session` answers `{ "user": null }` when
   signed out, and `GET /api/recovery` answers `{ "recovery": null }` when no account recovery is
   in progress and `{ "recovery": { "email", "verified", "readyAt" } }` while one is.
   `mocks/handlers/` is a working reference for each one,
   including the SimpleWebAuthn server calls. For single sign-on, `POST /api/sign-in/sso` answers
   with your identity provider's address, which sends the visitor back to `/sso/callback`. The
   demo's own provider can then go: the `sso/authorize` route and its imports in `routes.tsx`,
   `SsoAuthorize` with its loader and action in `pages/Sso.tsx`, with the imports only they use,
   and `ssoRequest` and `approveSso` in `api/demo.ts`. For the idle timeout, `GET /api/session`
   answers `session.idleMs`, how long the session lasts with no more activity, and the warning
   stays away when that's `null` or missing.
4. Delete `mocks/`, and in `start.tsx` the block that starts it and the `mockHandlers` option.
   Take `mockHandlers` out of the app's own `startApp` call in `main.tsx` too, if it passes any,
   and delete the file those handlers are in: in the kit's starter, `src/mocks.ts`, which answers
   for the Dashboard's export key. Then remove the packages only the mock used (`msw`,
   `@mswjs/interceptors`, `@simplewebauthn/server`, `idb`), the `msw` plugin in
   `vite.config.ts`, and the `@levischuck/tiny-cbor` override.

That override pins a library SimpleWebAuthn's server code uses to 0.4.2. Its 0.2.13 reads
`SharedArrayBuffer` without checking for it, which a browser only defines on a cross-origin
isolated page, so every passkey failed in the mock. It can go once SimpleWebAuthn no longer
resolves to that release.
