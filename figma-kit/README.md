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
# run runtime/build.js through the plugin API with that PAYLOADS line on top; one call draws a whole batch
node kit.mjs record '<json>'          # the JSON it returned: keeps the ids, lets other specs reuse the components
node kit.mjs check <Name>:0=<screenshot url> <Name>:doc=<url> …   # compares Figma's picture with the browser's
```

`record` is the moment a component becomes shared. Before it, a push redraws the set from scratch, which is
fast, so get the diff right first. After it, a push updates in place: slower, but every id and instance holds.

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
- **`data-kit-pin="SCALE SCALE"`** on an absolutely placed part sets how it follows a resize, horizontal then vertical, when the
  default (nearest edge, center or stretch) is wrong. Chart ticks use it to stay on their grid lines.
- **Every `show` part has to be rendered in every variant.** `def: false` hides it by default.
- **Don't put text in a slot and a `text` property on the same layer.**
- Anything in `examples` is drawn in light and dark with instances of the kit's own components.
- `docs` text is for designers: short, plain, no code beyond prop names, no em dashes.

## Colors

Colors are mirrored exactly as the library ships them. Every color is matched to a variable by its light and
dark value together. One that matches nothing becomes `component/<name>/…` in the Semantic collection, and
`registry/<Name>.vars.json` keeps its name stable. Never change a color here to fix contrast.

## Folders

`registry/` ids and names that must stay stable · `published/` the last spec of each component that reached
Figma, used to recognise it inside others · `cache/` and `out/` are generated and ignored.
