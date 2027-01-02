# Programmer's resume

A resume for someone who likes a command line, belonging to Imre Castellow, an invented platform
engineer. It's built with [bestax](https://bestax.io), React components for Bulma v1, with its
command line on bestax-forms.

- **It reads as a resume first:** work, projects, languages and school on one page, in plain HTML.
- **It prints for whoever is reading:** `resume --for tools --pages 1` gives a tools team the lines
  that are for them. Buttons under the command do the same, and the address keeps the choice, so you
  can send each company its own link.
- **It counts before you print:** the green display says how many lines the page has to spare, or how
  many are too many. It measures the copy that prints.
- **It's four things at once:** paper, a manual page, a log with branches, and the JSON behind it all.
- **Keys for everything:** `j` and `k` through the entries, `/` to find a word, `p` to print and `?`
  for the rest. Each one is a button too, and the single keys can be turned off.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev programmer-resume`, which writes the project out
with its blocks, installs it and starts it.

## Make it yours

Change the words in `src/data/resume.ts`. Every view comes from that one file, so there's no
component to touch.

- `READERS` names who you print for, in one word each. Rename them, or add one, and the buttons, the command and the
  JSON follow. Each line, project and talk says who it's `for`, and everyone gets them all.
- `spare: true` marks what goes first when it has to fit on one page.
- `flag` gives a line its option in the manual page.
- `url` on a project makes its name a link to its code. Without one it goes to the project's place in
  the log.
- `NOTICE` is the line under the paper that calls it a demo. Take it out.
- `NOW` is the year the language bars run up to, and `OPENS` is what the page shows first.

If the display says you have lines too many, take some out or mark them `spare`. The print size is
`--u` under `.print-copy` in `src/index.css`. If you change it, change `LINE` and `PAGE_LINES` in
`src/composites/PrintCopy.tsx` with it.

The colors are at the top of `src/index.css`, in Bulma's variables, with the printer's and the
paper's own beside them. In `index.html`, put your own name and description.

## Images

The favicon is an SVG drawn for this template, and so are the lines beside the log, which code draws.
`image-provenance.json` records the favicon. The icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
