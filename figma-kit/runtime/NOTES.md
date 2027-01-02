# Notes on build.js

Figma takes at most 50,000 characters in one call, and the whole script goes into each call. So its comments live here, and `node kit.mjs script build` writes a copy without spaces to `out/build.paste.js`. Keep that copy under 49,000, which leaves room for the PAYLOADS line.

| Near | Note |
| --- | --- |
| `looks` | what a placed component looks like that its variant does not give: colors, hidden texts, type sizes. Safe to run again |
| `widen` | wider than the kit's: the boxes in it that hug fill it |
| `retheme` | an instance on a template screen takes the template's own colors and fonts |
| `writes` | An existing variant keeps its layers: only what differs is written, because every write in a component runs through all its instances. |
| `writes` | patch() is false when the layer has to be drawn again; its parent then does that. |
| `fit` | the payload is measured with every optional part shown. Where one is off the parent is smaller, and an absolute layer keeps its distances |
| `RINGS` | Figma mirrors a stretched ring when its parent shrinks past the ring's width, as optional parts are hidden. |
| `fxOf` | CSS lays the first shadow on top, Figma the last |
| `soft` | An outline around a filled box that clips: a child would be cut off, so it is one more shadow, under the others. |
| `text` | room for an icon before a centered line |
| `text` | after the style, which has none |
| `svg` | a bound paint is solid, so the layer carries the opacity. A shape with a see-through fill and a line becomes two layers |
| `p` | first, as its layers get other ids in a slot |
| `kit` | room beyond the slot's own |
| `patch` | a slot is named after its property |
| `out` | a ring stretched while its parent was still growing |
| `out` | linking drops it |
| `out` | nested too deep |
| `text` | an underline on a linked text with a text style spreads to all texts of that property, so it goes without the style |
| `rings` | a spread shadow on a see-through box |
| `looks` | no such text here, nor the see-through box around it. A hidden layer can't be read, so its parents are read first |
| `kit` | a button with an icon alone is narrower |
| `drawn` | the dark screen is a copy, with the parts that look different drawn again |
| `run` | edits inside a set are slow, so an existing variant takes over layers drawn outside it |
| `run` | layers that came out another size than in the browser, innermost first |
| `space` | A template in a font of the system (`P.sys`) is drawn in Inter, which is wider: its letters move closer until each line is as wide as in the browser. The same holds justified text to its lines. |
| `hb` | the bar of a scroll area that the browser does not show |
| `fw` | the content of a slot that is as wide as the page makes it, not as wide as its parts |
| `draw` | a text breaks its lines where the browser does, and one line stays one line. The loops below it do the same for an instance. |
| `draw` | an instance lower than in the browser gets a least height |
| `patch` | a layer drawn again in the component takes its overrides with it, so `looks` runs again |
| `behind` | kids marked `back` lie behind the others, in a slot too. Call it only right after the kids were drawn into an empty layer |
| `tie` | corners, line widths and rings take the variable in `tv`. `-1` takes a variable off |
| `fam` | a text without a style takes its font from Typography, so it follows the theme. Not on template pages |
| `themed` | `n.tm` shows a part under a theme |
| `spread` | Figma draws the spread of a shadow only on a layer that clips, and Mono and Volt draw a box's edge with it. Not where something sticks out of the layer, such as a focus ring |
| `lined` | a line of no width stays on a copy: High Contrast gives it one |

## The other scripts for themes

- `links.js` ties what is already drawn to other variables, from the payload of `kit.mjs links`.
- `copies.js` gives a copy of a component the color of the place it stands in. In `DRY` its `kinds` say what it would change.
  `nothing there` means that the frame has another shape than the payload: draw it again.
- `fonts.js` and `clip.js` do for older drawings what `fam` and `spread` do while drawing. Both open one page after another,
  because Figma shows what is in the slots of a copy only on the open page. Keep `clip.js` to one section per call: Figma ends a
  call without a reason when it reads too many layers.
- Theme variables have the names of the ones they stand in for, so a script that looks a variable up by name has to look at its
  collection as well.

## PAYLOADS

`'6:16#0,1,f0'` draws two sets and a frame of one. What does not fit in the time budget comes back as `left`: pass it again as it
is. A recorded component updates in place, so its ids and instances hold. One that is not recorded yet is drawn from scratch,
which is much faster.

## Fluid screens

A spec whose screens set `fluid: true` (the Patterns) gives frames that can be resized. `lib/layout.mjs` then writes these
fields, and `P.fl` is 1:

- `mw`, `mn`: the most and the least width of a part that fills its row. A page container fills up to its `mw`, and columns share
  a narrower row in equal parts until they reach their `mn`.
- `mh`: the least height of a part that hugs its content, such as a hero.
- `L.w`: a row whose parts have no room in a narrow frame wraps, also where the CSS would not.
- `tr`: a name the CSS cuts with dots is cut with dots here too, as soon as it has no room.

Figma takes the padding of a part off first and then shares out the rest, so parts with unequal padding get unequal widths.
`level()` puts a plain `column` around such parts. A picture that is scaled, such as a phone, is laid out without these fields,
because its sizes would be scaled twice.

Where Figma breaks a line in another place, a text in a fluid screen keeps filling its box: its letters move closer, which takes
its text style off, or it gets a most width. An instance whose words fill it gets a text that fills it, so the words wrap.

## Underlines

Figma's automatic underline sits 2 to 3 px lower than a browser's. Measured in Chrome with Inter: the line starts 1 px under
the baseline up to 20 px text, 2 px at 24 and 32, 3 px at 48, and is 1 px thick up to 16 px, 2 px at 20 and 24, 3 px at 32.
`under()` sets both, and `uo` in a payload is a distance the CSS sets itself (LinkButton, some templates).

## Templates: repairs made by hand in Figma

The scripts can't draw these yet, so they were set in the file after drawing. Drawing one of these templates again loses them. Do them again then, or teach the scripts first. A repair the scripts have learned leaves this list.

| Template | What was set |
| --- | --- |
| hotel, rent, tropico | letter spacing by size and weight. They ask for a system font or one they never load, and Figma has Inter. Then look at tropico's Get a quote and credit line and hotel's first paragraph, which break early |
| login, wedding-planner | words inside fields and buttons back to Inter. A field inside a Field slot takes the template's font |
| wedding-planner | room for the heart at the end of its centered line, phone: two no-break spaces, the first with 15.2 px of letter spacing |
| developer-portfolio | the dark glow behind the hero title, desktop and dark |
| restaurant, salon | the hero title is narrower, so it breaks where the browser breaks it: restaurant desktop and dark, salon phone |
| waitlist | the frame `backdrop` in the page and in the closing box: grid, wash and fade |
| gym | the mask `fade` in the hero, desktop and dark |
| link-page | the mask `fade` over the stars, dark |
| hemlark, link-page, settlewood, tallypost, humbrook | "clip content" is on for swatches and a status dot. Figma draws an inner shadow with a spread only on a frame that clips |
| tallypost | "clip content" is off on the two tab rows. A clipping frame paints its line over its children |
| gableway, rolestead | 8 px on both sides of the heart and bookmark buttons |
| sales-analytics | the phone bar is 390 by 52 |
| newspaper | the line under the stops of the day, line heights of 22 in the day's heading and 21.5 in Most read, and the names of the layers. They are tags and classes otherwise |

Figma can't set how wide a font is drawn. `__kitWidth` in lib/page.tsx takes the narrow family where there is one (Archivo Narrow
for Archivo) and moves the letters closer together for the rest. So a headline of the newspaper is a little wider than in the browser.

`registry/template-copy.json` holds words the kit shows in place of a template's filler, such as lorem ipsum. `copy()` in
lib/page.tsx puts them on the page before it is read. The template itself keeps its words. A list gives each place its own
words, in the order of the page, and a key `a / b` is the text b right after a. `template` warns about words that are no longer there.

One mask per branch: a mask inside a masked frame switches the outer one off in Figma's pictures.
