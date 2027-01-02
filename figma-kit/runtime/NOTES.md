# Notes on build.js

Figma takes at most 50,000 characters in one call, and the whole script goes into each call. So its comments live here. Keep build.js under 49,000, which leaves room for the PAYLOADS line.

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

## Underlines

Figma's automatic underline sits 2 to 3 px lower than a browser's. Measured in Chrome with Inter: the line starts 1 px under
the baseline up to 20 px text, 2 px at 24 and 32, 3 px at 48, and is 1 px thick up to 16 px, 2 px at 20 and 24, 3 px at 32.
`under()` sets both, and `uo` in a payload is a distance the CSS sets itself (LinkButton, some templates).
