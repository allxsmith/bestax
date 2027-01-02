# Hiring and HR

A demo of a small bakery's people office, from Trestleby, an invented app. The whole company sits at
one long table, each empty job is a yellow chair, and whoever would like it stands on the path up to
it until somebody answers them. It's built with [bestax](https://bestax.io), React components for
Bulma v1, its charts with bestax-charts and its forms with bestax-forms.

**It's a demo.** The bakery, the people who work there and everyone who applies are invented, and
nothing is sent to anybody.

- **The table:** who's here, who's away, which chairs are empty, and who has waited longest for an
  answer. Everyone is promised one in five days.
- **Hiring:** an empty chair's four steps, from new to an offer. Cards move by dragging or from their
  menu. Moving somebody tells them nothing, so their wait goes on until they're written to.
- **Somebody who applied:** what people wrote after a talk or a trial shift, question by question.
  Nobody reads the others' notes before they've sent their own.
- **People and one person:** everyone by where they sit, a change that needs a yes, what they're
  working toward and the last check-in.
- **First week:** who does what before somebody new starts, and who it's waiting for.
- **Time off:** who's away on each day of the next two weeks, and a request with its answer.
- **Numbers:** how long chairs stay empty, who came and went, and how long people wait.

People who apply are never scored, sorted or compared. In each column whoever came first is first,
every message is written by a person, and a no can't be sent before the application has been opened.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev trestleby`, which writes the project out
with its blocks, installs it and starts it.

## A company of your own

- `src/bakehouse/office.ts` has the `PeopleOffice` interface every page reads and changes the office
  through, and a demo of it that keeps everything in this browser. Put a server behind it, and the
  rest stays as it is.
- `src/bakehouse/opening.ts` holds the teams, the people, the jobs and the promise the demo opens on.
- `src/bakehouse/rules.ts` has each step as a plain function, such as what an offer needs.
- `src/bakehouse/days.ts` has the day, which stands still on February 10, 2027.

**Check it on a server.** Here the browser hides pay and other people's notes, which is only a
picture of it. A real one has to refuse to send them to anybody who may not see them, and has to
delete what applicants sent when you've said you would. Hiring law differs from place to place, so
have somebody who knows yours read the questions you ask.

The colors are in `src/index.css`, in Bulma's variables.

## Images

The favicon, and the mark in the header, are a hand-written SVG drawn for this template, and
`image-provenance.json` records it. The table is drawn from the office's people and jobs, and the
icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
