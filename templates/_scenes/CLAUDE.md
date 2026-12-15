# templates/\_scenes: the scene library

The pictures the gallery's templates use, drawn as React components in the style #2700 sets out
under "Art style": smooth vector shapes, layered gradients and soft glow, one mascot or hero object
per template, seeded scatters of small lights, still under reduced motion. A template names the
scenes it uses, and each one is copied into the visitor's project at `src/scenes/<name>/`, so the
art is plain code they own. #2723 is the issue that started the library.

## What a scene folder holds

- **`block.json`**, the same manifest a block has (`templates/block.schema.json`). Its
  `description` is one plain sentence of what the picture shows, and the scene's default label
  says the same sentence, so a screen reader, the gallery, a template's `AGENTS.md` and the
  picture's provenance record all describe it alike. It names objects, never colors or the time of
  day, since every scene takes a palette. Every scene names the kit in `scenes`, and a mascot adds
  `mascot`: the `label` its button takes (what a click does) and what its status line `says` after
  the trick.
- **`src/index.tsx`**, exporting one component named after the folder: `city-skyline` exports
  `CitySkyline`. It takes the kit's `SceneProps` and draws with the kit, imported as `../scene-kit`,
  which is where the kit sits beside it in a visitor's `src/scenes/`.
- **`preview/App.tsx`**, the scene on its own on a light page and a dark one.
- **`test/<name>.svg`**, the scene's reference picture: its markup at its default props.
- **`image-provenance.json`**, the record of that picture, in the format `templates/CLAUDE.md` gives
  ("Every image is made for the port"), keyed by `scene` where a template's is keyed by `template`.

`scene-kit` is the one folder that draws nothing itself. A folder whose name ends in `-kit` is a
kit.

## What the kit gives a scene

- **`SceneFrame`**, the root every scene renders: the `<svg>` with `role="img"` and its label,
  sized to its box by its viewBox, with `fit="cover"` to fill a box of another shape, whose height
  the template sets. It carries the motion rules, scoped to `.bxs`, since a `<style>` inside an
  inline SVG reaches the whole page.
- **Ids.** `useSceneIds(name, idPrefix)` gives `id('sky')` to define a gradient and `url('sky')` to
  paint with it. Each copy of a scene on a page gets ids of its own.
- **Palettes.** `night`, `aurora`, `dusk`, `day` and `sunlit`, each a deep or light field, a glow
  accent, a warm accent and pale highlights. A night scene keeps its own sky in both color modes,
  the way the art sits in its own panel. A day scene draws on a light field, and a template passes
  `palette="dusk"` on its dark pages. A day scene dims its white surfaces when its palette is dark.
- **Paint.** `Linear` and `Radial` gradients of two or three stops, `Glow` for a soft halo, and
  `rim()` for the thin luminous outline round a hero object. `Field` paints a sky, and `Stars` and
  `Sparkle` scatter the small lights in it.
- **Seeds.** `random(seed)` gives a stream of numbers, `subSeed(seed, part)` a seed for one part of
  a scene, and `scatter()` places specks clear of what they must avoid. The `seed` prop varies a
  scene's details and never what it shows, so its `description` holds for every seed.
- **`SceneButton`** makes a mascot a real button: a glow on hover and focus, and a trick on click,
  which the scene's own motion rules play while the button carries `data-trick`. A status line
  tells screen readers what happened.

## Rules every scene keeps

- **The same bytes everywhere.** Its reference picture is compared byte for byte, so a scene never
  calls `Math.random`, takes every choice from its seed, and uses plain arithmetic and `Math.sqrt`
  for its shapes, with the kit's `sin` and `cos`. `Math.sin` and its kin, and `**`, may round
  differently between engines. Every number it prints has two decimals at most: round what it
  computes with `n()`, or keep it whole.
- **Still under reduced motion.** All motion is CSS animation, and each element's own attributes
  draw the still frame, so the scene holds on a picture when its motion stops. Use the kit's
  classes (`bxs-twinkle`, `bxs-bob`, `bxs-drift`, `bxs-rise`, `bxs-pulse`) or a scene's own rules
  passed to `SceneFrame` as `motion`, with every class and keyframe named after the scene. A trick
  starts hidden in the attributes (an `opacity` of 0, say), so the still frame leaves it out. A
  motion that moves an element replaces its `transform` attribute, so an element placed by one
  gets its motion from a group inside it.
- **Original, and readable.** Every shape is drawn for the library. No traced logo, brand, card
  network or stock art, and no real business. A picture reads on a light page and a dark one, and
  its label says plainly what it shows.

## Adding or changing a scene

1. Copy a scene like yours, rename the folder, the component and its class and keyframe names, and
   write its `block.json`.
2. Draw it, and look at it on its own: `preview/App.tsx` shows it at a few seeds, light and dark.
3. `pnpm draw:scenes <name>` writes its reference picture and its record. The record keeps the
   day a picture was made while the picture stays the same.
4. `pnpm test:scripts` runs `scripts/template-scenes.test.mjs`, which holds each picture to its
   code and its record, and the kit's arithmetic to the engine's.
5. A scene's commits are `feat(docs)`, as a template's are.
