# Book club

The site of Halfleaf, an invented neighborhood book club: what it's reading this month, when it
meets, what it has read, and the pages only its members open. It's built with
[bestax](https://bestax.io), React components for Bulma v1, and its charts with bestax-charts.

- **This month:** the month's read beside the next meeting, with an RSVP, the months coming up,
  the vote, and the last few picks.
- **Schedule:** the season's meetings on a timeline, each with its RSVP and a calendar file, and
  the past meetings in a table under a chart of who came.
- **Past picks:** the shelf, with a search, filters, sorting, a grid or a list, pages, and two
  charts of what it adds up to. Each book opens a page of its own.
- **A book:** the month's read has its discussion questions in parts, the members' notes, and a
  slider for the page you're on, which hides the questions and notes past it.
- **Vote:** the ballot for the book after next, and the results once you've voted.
- **Members:** the organizers, everyone else with how far they are through the month's read,
  and a chart of when they joined.
- **Join:** the form a newcomer fills in, which starts an account.
- **Accounts:** sign up, sign in with a password or a passkey, two-factor and account recovery,
  and the error pages, from the auth kit.

Every club, person, book, author and cover is made up. The site's "today" is fixed at Wednesday,
December 16, 2026, in `src/content.ts`, so the next meeting is always tomorrow.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev book-club`, which writes the project out with
its blocks and scenes, installs it and starts it.

Sign in as the demo member, `avery.okonjo@example.com` with the password `lantern-harbor-42`, or
ask to join and make an account of your own. Whoever signs in takes the club's twenty-fourth
seat, so the counts stay the same.

## A real backend

Accounts go through the auth kit, which calls `/api/...` with `fetch` while a mock answers in
the browser. Its README, in `src/blocks/auth-kit/`, says how to answer the same paths from a
server.

What a member does on the club's own pages (an RSVP, a vote, the page they're on, a rating, a
note, an agree) is kept in the browser's `localStorage`, a record for each account, by
`src/club.ts`. Every page reads and writes through its `useMember()`, so that one file is where
a club's API goes. The join form sends the auth kit the name and email, and its other answers
(the first meeting, the genres, what would help) have nowhere to go until there is one.

The club's content, its books, members, meetings and notes, is in `src/content.ts`.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records
it. The book covers are the `book-cover` scene, drawn in code with each book's own title, author
and colors, and the picture in the hero and beside the sign-in form is the `reading-nook` scene.
The charts are drawn by bestax-charts from the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
