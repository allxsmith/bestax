# Event Participation Template, rebuilt with bestax

An invitation to an anniversary event, where guests pick the talks they will attend from a
program on a frosted gold panel, with a light and dark toggle, rebuilt as a React app with
[bestax-bulma](https://bestax.io).

The original is [aldi](https://github.com/aldi)'s
[Event Participation Template](https://github.com/aldi/bulma-event-participation-template),
part of [awesome-bulma-templates](https://github.com/aldi/awesome-bulma-templates), aldi's
collection of free Bulma templates. This port was made from commit
[`836934566b51c595b76c0c7d7ef524edf593e46d`](https://github.com/aldi/bulma-event-participation-template/tree/836934566b51c595b76c0c7d7ef524edf593e46d),
and the original's [live demo](https://aldi.github.io/bulma-event-participation-template/) shows
the page it started from.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev event-participation`, which writes the project
out, installs it and starts it.

## What's inside

- `src/App.tsx` lays out the page, and `EventIntro.tsx`, `ParticipationForm.tsx`,
  `ThemeToggle.tsx` and `SiteFooter.tsx` hold its sections, built from bestax components in
  place of the original's Bulma markup.
- The original's scripts are React state now. `ParticipationForm.tsx` keeps the picked talks,
  drives the "Select All" box and its mixed state, and says what the confirm button did.
- The light or dark choice is on the gallery's color scheme block, in `src/blocks/color-scheme/`,
  which keeps it between visits and hands it to bestax's `Theme`. A small script in `index.html`
  writes a saved choice before the first paint. Until the visitor makes one, the page follows
  their system.
- `src/index.css` names the original's colors once, at the top, each with its light and its dark
  value, and sets the rest of its look through Bulma's variables where Bulma has one. The logo and the drifting lights behind
  the page are drawn by `src/scenes/medal/` and `src/scenes/gala-lights/` (see [Images](#images)),
  and `public/` holds the favicon.
- Icons are Font Awesome, from its npm package, and the Inter font loads from Google Fonts in
  `index.html`.

## Changes from the original

- The page's pieces fade up through bestax's `Reveal`, in place of the original's keyframes, at the
  same times and over the same distance.
- The confirm button shows an outline when the keyboard reaches it. The original's glow replaces
  the ring it would have.
- Confirming again with the same result is read out again by a screen reader. The original writes the
  same words over themselves, which can go unread.
- The talks' boxes are bestax's `Checkbox`, which draws its own box in place of the
  original's restyled native one. It is a little larger, and its border stands out from the
  panel in both schemes.
- "Select All" sits beside its box. The original's markup aligns it right too, but its stylesheet
  centers every cell, which leaves it a column away, like one more talk.
- "Select All" shows a dash while only some talks are picked. The original sets that mixed
  state but draws nothing for it.
- The theme button is named "Dark mode", and says whether it's on as a pressed button. The
  original renamed it "Switch to light mode" while pressed, which a screen reader reads as the
  opposite of what is on.
- With no choice saved, the page follows the visitor's system scheme as it changes, and where the
  browser blocks storage the toggle still works. The original's scripts stop with an error there,
  so it starts light, and the toggle switches the scheme without changing its icon or pressed
  state.
- At phone width the time and select columns narrow, so a talk's title no longer wraps a word
  to a line.
- With reduced motion on, the background lights hold still at the strength they are drawn with.
  The original stops their drift, and with it the fade that dims them, so they show at full
  strength.
- Hovering the footer link turns it the page's text color. The original turns it black, which
  vanishes on the dark scheme.
- The footer's heart is hidden from screen readers, as a decorative icon.
- The program's "Program" title is a heading, and names the panel it heads, so a screen reader
  can move to it by heading or by landmark. The original's is a plain paragraph.

## Images

The logo and the lights behind the page come from the bestax scene library, as React components
that draw their SVG in the page. `src/scenes/medal/` draws a medal hanging from a short ribbon, a
laurel wreath round its face and a star at its center; it takes the place of the original's logo
image, whose source the original does not record, and draws no number, so the page's title says
which anniversary it is. `src/scenes/gala-lights/` draws soft round lights drifting at different
depths, in place of the lights the original draws with CSS, and takes a palette for each color
scheme. [`templates/_scenes`](https://github.com/allxsmith/bestax/tree/main/templates/_scenes) in
the bestax repository holds their sources and their reference pictures. `public/favicon.svg`, a
gold medal under a ribbon, is an SVG written by hand for this port, in the scenes' style; the
original has no favicon. No photo, illustration, stock image or image-generation model went into
any of them, and none copies existing artwork, so this port ships no image of unknown origin.

`image-provenance.json` records each picture with its SHA-256 hash, so anyone can check that the
file shipped is the one described here.

## License

MIT, as the original is. [LICENSE](LICENSE) keeps aldi's notice, followed by the notice for this
port.
