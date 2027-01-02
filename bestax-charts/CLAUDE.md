# bestax-charts — `@allxsmith/bestax-charts`

React charts for bestax-bulma, wrapping Recharts. Rollup builds ESM (one file per module) + CJS +
types into `dist/`, reusing bulma-ui's build helpers (see `rollup.config.js`). It ships no
stylesheet.

## Layout

- `src/charts/` — one component per chart, with its story (`<Name>.stories.tsx`) beside it and
  its tests in `__tests__/`. A chart Recharts has at the top level keeps Recharts' own name, and
  one it lacks, such as `CandlestickChart`, is built from its parts. `ChoroplethChart` draws a map,
  which Recharts has nothing for, so it draws its own SVG inside `ChartFrame`, with `d3-geo`'s
  projections (`src/internal/geo.ts`), the shared tooltip and the color scale `Heatmap` uses.
  `Gauge` draws one reading against a scale in its own SVG too: `src/internal/gauge.ts` settles
  its input and its status, and `src/internal/gaugeLayout.ts` places its parts for the width the
  browser gives it. Its drawing takes `currentColor` from an HTML parent, which is what an SVG
  follows in forced colors
- `src/internal/` — what the charts share and the package does not export: the `<figure>` frame,
  legend, tooltip and data table, colors, number formatting, and each family's helpers
- `src/types.ts` — the public props every chart builds on (`ChartBaseProps`, `ChartLegendProps`,
  `CartesianChartProps`...)
- `src/index.ts` — the public API

A chart is the same artifacts as a bulma-ui component: the component, its tests, its story, its
API page in `docs/docs/api/charts/`, its pill on the homepage's Charts card
in `docs/src/data/componentCategories.js` (`check:conformance` fails while its page has no pill on
the homepage), and its export. Then `pnpm gen` writes the page's overview,
import and props regions from the TSDoc, as it does for bulma-ui, and the MCP index and the skill
catalog list the chart from the same page and TSDoc. Both also read this package's peers from
`package.json` to say what an app installs with it (`installOf` in
`scripts/lib/api-packages.mjs`), so a change to the peers wants `pnpm gen` too.

## The design every chart keeps

- It renders through `ChartFrame`: a `<figure>` named by the required `label`, its caption
  (visually hidden unless `showLabel`), the description, the legend, the Recharts chart, and a
  **data table** of the chart's data, visually hidden unless `showTable`. The table is what a
  screen reader reads, so a value the drawing can show and the table leaves out is a bug. It
  lists the data rather than the view: a series or slice the legend hides stays in it, and a
  slice's share there is of every slice, where the drawing and its tooltip give a share of the
  slices shown.
- Colors are `ChartColor`s: a Bulma name or palette shade draws with Bulma's own CSS variable,
  so charts follow `Theme` and dark mode. The chart's own lines and text read the
  `--bulma-chart-*` variables in `chartTokens`, which fall back to Bulma's tokens. HTML parts are
  styled with Bulma classes through `usePrefixedClassNames`, so `ConfigProvider classPrefix`
  works, and nothing needs a stylesheet of ours.
- Values are written through `useChartFormat`, which follows bestax-bulma's `LocaleProvider`.
- Each Recharts part a caller would style or tune takes a pass-through props object, applied
  after the chart's own, and `children` draw inside the Recharts chart. A part the chart only
  uses for its own arithmetic, such as the hidden angle axis that scales a radial bar, takes
  none.
- A chart with a Recharts series spreads `useSteadyAnimation`'s `animate`
  (`src/internal/animation.tsx`) on it after the caller's props, so a parent that renders with
  equal values doesn't animate it again and hide its labels, and draws the hook's `watch` inside
  the Recharts chart. The hook has to be given every prop that places the series: a change to one
  left out moves the marks without animating them. `ScatterChart` goes without, since Recharts'
  `Scatter` never says its animation ended, which the hook waits for.
- Names follow bulma-ui's "Naming and reuse" rules: `has*` for built-in parts, `show*` for
  showing text, `is*` for appearance, `x` / `defaultX` / `onXChange` for state, and a prop
  BarChart or `types.ts` already names is reused with the same meaning.
- TSDoc is the docs source, as in bulma-ui: a reader-facing summary on the component and a
  `/** */` on every props member.

## Tests and stories

- Vitest + Testing Library on jsdom. `vitest.setup.ts` asks for reduced motion, so Recharts draws
  every mark at its final size; drive the tooltip with the keyboard (focus the
  `svg.recharts-surface`, then arrow keys). Charts are given a pixel `width` and `height` in
  tests, since jsdom has no ResizeObserver to size a percentage. Coverage threshold: 95% on every
  metric.
- The suites import the BUILT `@allxsmith/bestax-bulma`, so build it first
  (`pnpm --filter @allxsmith/bestax-bulma run build`); turbo orders that for `pnpm all`.
- Stories live here and are built by bulma-ui's Storybook (`bulma-ui/.storybook/main.ts` globs
  this package and aliases `@allxsmith/bestax-bulma` to bulma-ui's source). The same story checks
  apply: `tags: ['autodocs']`, a `description` on every argType, no inline `style={{}}`, and
  every story passes axe.

## Releases

Independent semantic-release keyed off the `bestax-charts` commit scope (`release.config.js`, tag
`@allxsmith/bestax-charts@x.y.z`), published with `pnpm publish` like every package here. Each
release also patches bestax-mcp, so its index ships with the charts (VERSIONING.md, "bestax-mcp
releases with the packages it documents"). Its peer
range on `@allxsmith/bestax-bulma` is written by hand rather than `workspace:`, so raise its floor
in the same change that starts using a newer bestax-bulma export. Recharts is a peer with one caret
arm per major, as bulma-ui's peer ranges are (`bulma-ui/CLAUDE.md`).

`d3-geo`, which `ChoroplethChart` lays its maps out with, is a dependency rather than a peer, and
it ships only as an ES module, so the CommonJS build `require`s an ES module. Jest needs `umd` in
`customExportConditions` to load the package, whichever chart a test imports, and Node needs
20.19 or 22.12 to `require` it; the Charts guide says both. Alex took that on 2026-12-10 over
d3-geo 2.x, which still ships CommonJS but gets no more releases, so don't move it back to 2.x,
and don't bundle it into the build without his yes, since that puts its code in what the package
ships (#2516).

Recharts 3 marks `Cell` deprecated, to be removed in 4.0, and the charts still color some of their
marks one by one with it. A 4.x arm on the peer range means moving them to Recharts' `shape` prop
or a color on each data entry first.
