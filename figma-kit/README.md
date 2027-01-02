# figma-kit

Builds the bestax design system in Figma from the real components. Each catalog component has a spec in
`specs/`. The CLI renders it in a browser in light and dark, turns the result into auto layout, variables
and component properties, and a script run through Figma's plugin API draws it. Nothing is drawn by hand,
so a change to the library is a re-run away from a change to the kit.

## Steps for one component

```bash
node kit.mjs props <Name>             # its props, parts and accessibility notes from the catalog
# write specs/<Name>.tsx
node kit.mjs extract <Name>           # renders, walks, lays out. Fix every warning or know why it is fine
# look at out/<Name>/ref-0.png (each set) and out/<Name>/ref-doc-light.png, ref-doc-dark.png
node kit.mjs upload <A,B,C> <url> …   # sends payloads to the Build page, prints the PAYLOADS line
node kit.mjs script build             # makes runtime/build.js small enough for one call: out/build.paste.js
# run that through the plugin API with the PAYLOADS line on top; one call draws a whole batch
node kit.mjs record '<json>'          # the JSON it returned: keeps the ids, lets other specs reuse the components
node kit.mjs check <Name>:0=<screenshot url> <Name>:doc=<url> …   # compares Figma's picture with the browser's
```

`check` names a picture by set number (`0`), `doc`, or `screen0`. `0dark` compares a set switched to dark mode, `screen0dark`
a dark screen. It prints `SIZE` when the two pictures differ in size. A docs frame passes a pixel that matches light or
dark, so look at it as well.

`record` is the moment a component becomes shared. Before it, a push redraws the set from scratch, so get the diff right
first. After it, every id and instance holds:

- `upload` sends only the variants and frames that differ from the last push. `--all` sends everything.
- `build.js` keeps a layer that did not change and writes only what differs. `redrawn` in its result lists layers that had
  to be drawn again and why. Instances lose what they changed on such a layer (a color, a type size), in every frame that
  uses the component, until that frame is pushed again.
- A call draws for about a minute. What is left comes back as `left`: pass that string again in PAYLOADS.

## Documentation frames and the Assets panel

```bash
node kit.mjs doc <A,B,C>              # only looks: out/<Name>/look.png, and where each example was put
node kit.mjs assets [A,B,C]           # descriptions, what an icon swap offers first and what fits a slot: out/assets-1.paste.js …
node kit.mjs about                    # the head of each pattern and template page and the labels over its frames: out/about-1.paste.js …
```

- `lib/docpage.tsx` lays out the frame, from `docs` in the spec and the props in `registry/types.json`. `registry/prop-words.json`
  has the wording of a prop where the library's own is written for developers, and `null` for one a designer has no use for.
- `lib/arrange.ts` puts each example in its panel: a banner or an overlay fills it, anything smaller stands in the middle.
  `place: 'fill' | 'center' | 'start'` on an example decides it by hand.
- A layer named `link https://…` becomes a link.
- `registry/prefer.json` lists the icons a swap offers first and the components that fit each slot.
- `about` takes its words from `template.json` and `block.json` under `templates/`, `registry/pattern-pages.json`,
  `registry/pattern-notes.json` (where a block's own words speak to a developer, or an example shows one part) and
  `registry/page-names.json`, and counts both into `registry/counts.json`. Run its scripts after a frame on those pages got another
  height, since they also set the room between the rows.
- After `build.js` drew a new set or added variants, run `runtime/sheets.js` on its page: it lays the variants out as a sheet with
  the names of rows and columns beside it. `check` then needs to know where they are: `runtime/at.js`, and `node kit.mjs at '<json>'`.
- `runtime/pages/pickers.js` keeps the variables of one component or template out of Figma's pickers, and writes a line for
  each text style. Run it after `runtime/tokens.js` or `runtime/themes.js`. `runtime/pages/names.js` names the layers of
  imported drawings; run it last.
- `node icons.mjs` collects the icons that Figma lacks, from `registry/icon-names.txt` and its own lists. `registry/icons.json` has the
  id of each one that is there.
- `runtime/pages/icons.js` lays out the Icons page, `runtime/pages/colors.js` the boards on Colors, and `runtime/pages/finish.js`
  ties the samples on the guide pages to their variables.

## Names

- A property has the name of the React prop. What switches a part on is `has` and the part, such as `hasFooter` and `footer`, unless React
  has a prop for it, such as `triggerIcon` and `triggerIconName`.
- A name with a space in it, such as `digit 1`, is a part of the drawing that no prop stands for.

## Changing the converter

`node regress.mjs save` before an edit to `lib/`, `node regress.mjs check <Names|all>` after it: it extracts again and lists
every variant that came out different. It fails when one did.

```bash
pnpm -C .. exec vitest run --root figma-kit
```

runs the kit's tests. `kit.test.mjs` covers what would otherwise go wrong in silence: a change that is not seen, and a script that undoes another one's work.

## The spec

`lib/kit.ts` has every field with a comment. `specs/Button.tsx` is the fullest example, `specs/Input.tsx`
shows optional icons, `specs/Card.tsx` shows slots.

- **Names** are the React names. `Group/Component`, then `/Style` when one component needs several sets.
  Axes are prop names, and their values are prop values. `default` stands for an optional prop left out.
- **`state`** is the one shared axis for hovered, focused, active, disabled and loading.
- **Enum props** are axes. **Text** is `text`. **Parts that come and go** are `show`. **Icons** are `swap`.
  **Areas for other components** are `slots`. Behavior props are left out.
- The first value of each axis is the default variant.
- **Keep a set under about 300 variants.** Split by style, as Button does, or drop an axis that is only a
  recolor of one layer and say so in `docs.usage`.
- **`screens`** are whole frames for a page: foundations, patterns and template pages. A spec can have only those.
- **`data-kit-fill`** on a part makes it as wide as the box around it, also when that box is as wide as its content. Use it on
  every box between a control's root and the one that is drawn, or a wider copy only moves its edge. Boxes of the same
  size in such a chain become one layer, since in Figma a box can't be as wide as its words and as wide as its parent at once.
- **`data-kit-keep`** says how a part grows: `least-width` or `least-height` keeps the size it is drawn at as its smallest, and
  `most-width` lets a part grow with its words up to the room it has, or up to its own `max-width`, and wrap them there.
- **`words()`** in `specs/_field.tsx` gives a text field its two text properties: `value` in the states that hold something, and
  `placeholder` in the others. `ends()` does it for a field with a start and an end.
- **`data-kit-pin="SCALE SCALE"`** on an absolutely placed part sets how it follows a resize, horizontal then vertical, when the
  default (nearest edge, center or stretch) is wrong. Chart ticks use it to stay on their grid lines.
- **`data-kit-title`** marks words outside `.title` that take the font and weight of titles, as on the Typography page.
- **Tables are measured with separate borders and whole columns** (`lib/harness.tsx`). With Bulma's collapsed borders a cell has
  half of each line, so it would be 40.5 px high and its line would fall between pixels. Cells fill their row, so the line stays
  straight when one cell gets more words.
- **`docs.props`** lists the props to document when the component has many. A prop named there is shown even when the component
  inherits it, and it needs a sentence in `registry/prop-words.json`.
- **Every `show` part has to be rendered in every variant.** `def: false` hides it by default.
- **A kit component inside another** is drawn as an instance when it is published, and its properties are then reachable from
  the outer one. `expose: false` keeps them in.
- **A part the React element does not have** loses its slot in the instance, so no sample content shows.
- **Don't put text in a slot and a `text` property on the same layer.**
- Anything in `examples` is drawn in light and dark with instances of the kit's own components.
- `docs` text is for designers: short, plain, no code beyond prop names, no em dashes.

## Colors

Colors are mirrored exactly as the library ships them. Every color is matched to a variable by its light and
dark value together. One that matches nothing becomes `component/<name>/…` in the Semantic collection, and
`registry/<Name>.vars.json` keeps its name stable. Never change a color here to fix contrast.

## Themes

The ready-made themes are modes of two collections, `Theme` and `More themes`, because one collection holds ten modes on the
plan of this file. Semantic points to `Theme`, and its first mode, Bestax, points on to `More themes`, whose first mode, None,
holds the stock value. Corners, line widths, focus rings, shadows and fonts go the same way from Dimensions and Typography. So a
mode of either collection changes everything in a frame, and with neither set the kit looks as it does without themes.

```bash
node themes.mjs pull [commit]         # reads docs/static/themes, here or in a commit that is not merged
node themes.mjs tokens                # measures every shared color, size and font in each theme
node kit.mjs extract <Name>           # also reads the component under every theme, light and dark
node themes.mjs payload               # the variables of both collections: upload it, then run runtime/themes.js with its node id
node kit.mjs links <A,B,C> <url> …    # for what differs from the last push only in its variables
node kit.mjs script links             # run out/links.paste.js with the LINKS line that printed on top
node kit.mjs linked <A,B,C>           # when it returned no misses
node kit.mjs copies <A,B,C> <url> …   # colors that copies take from where they stand; then out/copies.paste.js, first with DRY = true
node kit.mjs picture <Name> <theme>   # the documentation frame in the browser under a theme, with its fonts
```

- After a change to a theme: `pull`, `tokens`, `extract` what it touches, `payload`, `runtime/themes.js`. The layers only need
  `links` when a part got a variable it did not have.
- `extract` matches a color to a shared variable when it is the same in light, in dark and in every theme. `registry/shared.json`
  holds the shared ones that only differ inside a theme, such as the border of a focused field in High Contrast. What is left
  becomes the component's own, with a value per theme in `th` of `registry/<Name>.vars.json`. Sizes do the same in
  `registry/<Name>.sizes.json`.
- Run `runtime/themes.js` before `links.js` or `build.js`: it creates the variables that they look for. `old` in its result lists
  theme variables that nothing points to any more.
- A copy of a component can take its color from the place it stands in, such as a label in a menu. `copies` lists every one of
  those, and `runtime/copies.js` sets the ones that show another variable. Run it after `links` or a redraw of many components.
- `node kit.mjs script frames` is `build.js` without the part that changes component sets. Use it for payloads that only have
  pages or documentation frames (`#f0,f1…`).
- `data-kit-theme="Theme/Fennel"` in a spec shows that part under a theme, as the Themes page does.
- Templates keep their own colors and fonts.

## Code in Dev Mode

`code-connect/` holds what a developer sees in Figma's Dev Mode after selecting a component of the kit: the bestax
code for that variant, with its texts, icons and slots. The files are
[Code Connect templates](https://developers.figma.com/docs/code-connect/template-files/). They are generated, all but `jsx.ts`, so never edit one.

```bash
node code-connect.mjs                 # writes every template, and removes those of sets that are gone
node code-connect.mjs <Name> …        # only these components
node code-connect.mjs --check         # fails, naming the component and the property, when a template is out of date
node code-connect.mjs --types         # type-checks the code of every set against the packages' sources
pnpm -C .. exec vitest run --root figma-kit code-connect.test.mjs
```

None of them needs a browser, Figma or a token. Run the first after a change to a spec, to the library's props
(once `pnpm gen:mcp` has run) or to a set's id in `registry/`.

- `<Component>.figma.ts` is the template of one set, `<Component>.<Set>.figma.ts` of a component's other sets, since
  [a template names one component](https://developers.figma.com/docs/code-connect/template-files/) in its `url` line. Its `In Figma only`
  comment lists the axes and values that change nothing in code.
- `Icons.figma.batch.ts` and `.json` are one template for all the icons, a [batch file](https://developers.figma.com/docs/code-connect/batch-files/).
- `figma-only.json` lists the sets without a template and why, mostly parts that a component draws itself.
- `jsx.ts` is what the templates share. The generator is in `lib/code-connect/`.

The code comes from the spec: what `render` returns for a variant, less every prop that is at its default. When that
is not what someone would write, the set has a `code` entry, described at `KitSet.code` in `lib/kit.ts`. It gives the
props that differ or a whole element, or, for a part that only Figma has, the reason as a string. The generator fails
on a prop or value the library does not have, and on a text, icon, switch or slot that no code shows.

### Publishing

None of the commands above publishes. That takes:

- **A plan and a seat.** A Dev or Full seat on a Professional, Organization or Enterprise plan. Professional has one active
  library and one active framework, which a team's first publish sets ([Code Connect](https://developers.figma.com/docs/code-connect)).
- **A library.** Code Connect in Figma's own interface asks for published components
  ([setup](https://developers.figma.com/docs/code-connect/code-connect-ui-setup/)). The CLI's
  [quickstart](https://developers.figma.com/docs/code-connect/quickstart-guide/) only asks for a library file, so publish the
  kit's library first to be safe.
- **A token.** A personal access token with the scopes Code Connect: Write and File content: Read, in `FIGMA_ACCESS_TOKEN`
  ([quickstart](https://developers.figma.com/docs/code-connect/quickstart-guide/)). Never commit it.
- **Figma's CLI.** `@figma/code-connect`, which is no dependency of this repo. The templates share `jsx.ts`, which needs 1.5.0
  or later ([changelog](https://github.com/figma/code-connect/blob/main/CHANGELOG.md)). They were read with 2.2.0.

Run these in this folder, where `figma.config.json` is ([its fields](https://developers.figma.com/docs/code-connect/api/config-file/),
[the commands](https://developers.figma.com/docs/code-connect/cli-reference/)):

```bash
npx --package=@figma/code-connect@2.2.0 figma connect parse     # reads the files, no token needed
npx --package=@figma/code-connect@2.2.0 figma connect publish --dry-run --exit-on-unreadable-files
npx --package=@figma/code-connect@2.2.0 figma connect publish --exit-on-unreadable-files
```

The templates point at the kit's own file. To connect a copy of it, such as a duplicate from Community, map the file's
address to the copy's with [`documentUrlSubstitutions`](https://developers.figma.com/docs/code-connect/api/config-file/).

## Folders

`registry/` ids and names that must stay stable · `published/` the last spec of each component that reached
Figma, used to recognise it inside others · `cache/` and `out/` are generated and ignored.

The pattern specs also read `cache/looks.json` and `cache/plain.ts`, which say what each component shows by itself. In a fresh
clone, extract the components first, then run `node lib/looks.mjs`. Run it again after a component changed.

## What comes from elsewhere

- **Icons** are Font Awesome Free, CC BY 4.0. The kit reads them from the installed package, so this folder holds only their names.
  The Icons page in Figma carries the credit. Keep it there.
- **Pictures** in `assets/img/scenes/` are the repository's own drawings, exported as JPEG because Figma takes no live scene: the probes from
  `templates/error-pages`, the others from `templates/_scenes`.
