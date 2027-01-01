# templates: Bulma templates rebuilt with bestax

Each folder here is a free Bulma template from aldi's
[awesome-bulma-templates](https://github.com/aldi/awesome-bulma-templates), ported to bestax: a
complete create-bestax `vite-ts` project that StackBlitz opens on its own. StackBlitz opens it
from a generated mirror of this folder rather than from here; CONTRIBUTING.md ("The
bestax-templates repository") says what the mirror holds and how it is published. The docs site
lists the templates in its template gallery (`docs/src/components/TemplateGallery`), from each
folder's manifest. #1118 is the epic, with one issue per template; #1121 specifies this folder.
The first porting pass's branches (`port/<slug>-template`), which #1118 keeps as references for
parity decisions, show the recipes below worked out.

## What a template folder is

- **A create-bestax scaffold without its lint setup, less what every template shares.** The port
  lives in `src/` (an `App` plus section components) and its images in `public/`. Its tsconfigs,
  Vite config, `.gitignore` and `package.json` aren't in the folder: the project a visitor gets
  takes them from `templates/_base/`, with the packages its manifest names (**Blocks, scenes and
  the base**, below).
- **Not a workspace package.** It stays out of `pnpm-workspace.yaml` and carries no lockfile, and
  every package it names takes a registry range, because StackBlitz imports the project and
  nothing else. Nothing in the folder runs on its own, since its config and its blocks live
  elsewhere, so you work on it as the project the reader writes:
  `pnpm --filter @allxsmith/bestax-docs template dev <slug>` writes it outside the repo, installs
  it and runs its dev server, and writes each file again as you change it here. An editor shows a
  template's `./blocks/...` imports as unresolved, for the same reason.
- **What git tracks.** A template is the files git tracks in its folder, which is what the
  checks read and the mirror publishes, so an image you have not added yet is missing from both.
- **`template.json`: the manifest**, what the template is (**The manifest and the taxonomy**,
  below). It describes the template to the gallery and every other tool, and stays out of the
  project a visitor gets.
- **`test/`: its own tests,** which stay out of the project a visitor gets, as the manifest does.
  Tests that drive its pages in a browser, such as measuring a page at a phone's width, go in
  `test/browser.mjs`, which `pnpm --filter @allxsmith/bestax-docs browser-test <slug>` runs
  against a build of that project, as it runs a part's (**Blocks, scenes and the base**, below).
- **`LICENSE`:** the upstream license notice verbatim, followed by the notice for the bestax
  port, which says the images were made for the port. The manifest's `license` names that
  upstream license.
- **`README.md`:** who made the original and where it lives, the upstream commit it was ported
  from, a mention of awesome-bulma-templates, how to run it (`npm install && npm run dev`, and
  inside this repository the `template dev` command above with its slug, which the check holds
  it to), any upstream bug the port fixed, and an **Images** section saying how its images were
  made and pointing at `image-provenance.json`.
- **Every image is made for the port, and drawn by code.** Companies that hold image libraries
  scan the web for their images and send a claim for each copy they find, or for a picture close
  enough to one, and a template is published twice, here and in the mirror. So a template ships
  only images drawn for it, in a style no photo resembles: smooth vector shapes, layered
  gradients and soft glow. The people in them are invented and resemble no one, and nothing in
  them comes from a game, a film or a brand.
  - **The page's pictures are scenes from the library** (**The scene library**, below), which
    the manifest's `scenes` names and the page renders as components, so the template ships no
    file for them. `scripts/template-scenes.test.mjs` holds each scene to the picture it draws.
  - **What a page needs as a file**, such as a favicon or a logo, is an SVG written by hand in
    the scenes' style, with an entry in `image-provenance.json`.
  - **An SVG a component draws inline** is held to the same rule. No check can read one, so the
    README says it was drawn for the port.

  Whatever the original ships or hot-links is drawn anew, licensed stock (Unsplash, unDraw,
  Icons8) included, since a license is one more thing to defend. A trademark such as Bulma's logo
  or its "made with Bulma" badge is not redrawn: a text wordmark, or a text link, takes its place.

- **`image-provenance.json` records each image**, an entry per image file git tracks in the
  folder, favicons included. Write a hand-written SVG's entry by hand. The export command below
  writes a PNG's:

  ```json
  {
    "template": "<slug>",
    "images": [
      {
        "path": "public/media/hero.svg",
        "sha256": "<the file's SHA-256, lowercase hex>",
        "origin": "original",
        "made": "YYYY-MM-DD",
        "madeBy": "<who drew it>, for this bestax port",
        "method": "<how it was made, and that no photo or other image was an input or a tracing reference>",
        "depicts": "<one plain sentence>",
        "license": "MIT, under this template's LICENSE",
        "replaces": "<optional: the upstream file or URL it stands in for, and why>"
      }
    ]
  }
  ```

  `shasum -a 256 <file>` prints the hash (`sha256sum` on Linux). It ties the entry to the file,
  so an image changed after its entry was written fails until the entry is written anew. An
  image that must stay someone else's, which the maintainer decides, takes
  `"origin": "third-party"` with `source`, `author`, `licenseName`, `licenseUrl` and `retrieved`
  in place of `made`, `madeBy` and `method`.

- **A raster image is exported from an SVG source in `design/`.** A page or a device that needs
  pixels, such as a phone's home-screen icon, gets a PNG rendered from an SVG the template keeps
  in its `design/` folder, which ships with it, so a visitor can change the source. Draw the
  source and record it, then
  `pnpm --filter @allxsmith/bestax-docs export:template-art <slug> design/<name>.svg public/<name>.png --scale <n>`
  renders it in headless Chromium, at the width and height its root `<svg>` declares times the
  scale, and writes the PNG's entry. That entry's `exportOf` names the source, the source's hash
  and the scale, and its maker, what it depicts and its license are the source's, which the check
  holds it to. After a change to a source and its entry, `export:template-art <slug>` renders
  again each export whose source changed or whose PNG is gone or isn't the one recorded, and
  writes every export's entry again from its source's. It renders no other, since Chromium's
  bytes differ from one machine to the next. `design/` holds only the sources of exports.
  saas-launch's `apple-touch-icon` shows the shape.

The docs site also publishes a template's main code as text, for AI models to learn from:
`/templates/<slug>.md`, listed in `llms.txt`, and `/templates/blocks/<name>.md` for a block. The
docs build writes both from what git tracks (`docs/plugins/template-text.mjs`), so neither needs
anything done here.

Its screenshot in `docs/static/img/templates/` belongs to it too. `scripts/templates.test.mjs`
holds the folder, the manifest and the screenshot to each other, and its failures name the file
and the fix.

## Built from bestax-bulma

#2720's standing rule, for every template, block and scene:

- **No Tailwind CSS and no shadcn:** not as a dependency, not as class names, and not as code or
  a design copied across. The reader refuses a manifest, a part's or the base's `package.json`
  among them, that names Tailwind, its plugins, shadcn, Radix or the class helpers shadcn's
  components use (`BANNED_PACKAGES` in `scripts/lib/templates.mjs`), and a stylesheet anywhere
  under `templates/` with a Tailwind directive (`@tailwind`, `@apply`, `@config`, or the
  `@import` that loads Tailwind 4).
- **bestax-bulma's components everywhere,** directly or composed, and their helper props before
  any CSS. A composite, a component a template builds from bestax components, goes in the
  template's `src/composites/`.
- **A form with several fields, or with rules between them, is built on `@allxsmith/bestax-forms`,**
  with a zod schema that holds each check and its words. The controls are bestax-bulma's own, each
  tied to a field with `bind={form.field('email')}`, which gives it the field's value and shows its
  problem. Use `FormField` only for something with no `bind`, such as `SegmentedControl`, or where
  the message says more than the problem. Name `@allxsmith/bestax-forms`, `react-hook-form` and
  `zod` in the manifest's `dependencies`. conference's `Speak.tsx` is the example, and its
  `Checkout.tsx` the one for rules between fields and for one control over several fields.
  - Where a list of what to fix takes the focus on a failed send, pass `shouldFocusError: false`
    and move the focus in an effect on `formState.submitCount`, inside `requestAnimationFrame`,
    since Safari's engine doesn't scroll to what was only just added. Keep a problem that turns up
    later out of the list, or its alert comes back while someone types: conference's `useListed`.
  - Where every send that passes the schema leads to another page, pass `FormSubmit` an `isLoading`
    from `formState.isSubmitSuccessful`, so a second press sends nothing. A card can be declined
    after it passes, so a checkout's button doesn't.
  - Trim an email before `z.email()`, since a phone can fill one in with a space after it.
  - One field on its own, such as a search or a newsletter's email, stays in `useState`, and a form
    a React Router action handles stays the router's.
- **Custom CSS only where no component or helper prop does the job,** and then in the library's
  own patterns (`bulma-ui/src/scss/CLAUDE.md`): colors from Bulma's variables (`--bulma-*`, which
  follow the color scheme), never a hard-coded hex for the UI, Bulma's class prefix, and the
  library's shared mixins, such as its focus outline, for Sass.
- **A pale tag or notice is the pale-tones block's,** `PaleTag` or `PaleNotice`, never a `Tag` or
  `Notification` with `isLight`, which stays pale on a dark page. The block's two look as `isLight`
  does on a light page and turn to a dark tint on a dark one. A solid tag stays a `Tag`, and a
  `Message` turns dark on its own. The AI templates (`ai-assistant`, `ai-assistant-web`,
  `ai-chat-app`) and the chat and page viewer blocks they are built with keep `isLight`.
- **Write `backdrop-filter` alone,** and the build adds `-webkit-backdrop-filter`. With the prefixed
  one written after it, as an original's CSS often has it, the build keeps only that one, and Chrome
  and Firefox lose the blur. `scripts/template-blur.test.mjs` builds each stylesheet to check.
- **Each custom piece is reviewed for whether it converts:** a composite, a CSS rule, or a
  hand-built control (a `<button>`, `<input>`, `<select>` or `<textarea>` written directly, or an
  `<a>` styled as a button). The PR that adds one says what it is and why no bestax component
  fits. The coverage report lists each template's custom pieces beside the components it uses
  (**The checks**), as does its page in the gallery, apart from its components, and #2744 reviews
  what can't convert, for the library.
- **A page says a change is made only once the change shows.** Await the router's `revalidate()`
  before setting the words, wait for `useNavigation().state` to be `idle` before speaking on an
  action's answer, and give `startApp` `useTransitions: false`, since React Router otherwise draws
  what it loaded in a transition that the words can overtake.
- A project's `CLAUDE.md` says the same to an agent working on it, from `_base/CLAUDE.project.md`.

## Served from a folder

A template runs from a folder of a host, `example.com/crm/`, as it does from the root. The live demos
share one address, a folder each, and a reader's own site may put an app in one. Vite's
`base` says which folder, and the template's code takes it from `import.meta.env.BASE_URL`, which
is `/` unless someone sets it. The lint of the templates refuses what would open the host's root
instead, and `scripts/template-folder.test.mjs` holds each of its rules to the fault it's for.

- **The router gets the folder:** `createBrowserRouter(routes, { basename: import.meta.env.BASE_URL })`,
  with the routes in a list of their own above it. It adds the folder to every path it's given, so
  a `Link`, a `redirect`, a `navigate` and a `Form`'s action are written without it.
- **An address the browser opens by itself has the folder in it:** `useHref('/saved')` for an
  `href`, and for one a block draws as a plain link, such as `ProductCard`'s and `SavedCount`'s.
- **A file in `public/`** is `` `${import.meta.env.BASE_URL}receipt.svg` ``. `index.html` needs
  nothing, since Vite rewrites it.
- **An address to copy, scan or send** is `new URL(useHref(path), window.location.href).href`,
  never the origin with a path after it. In the auth kit's mock it is `wholeAddress(path)`.
- **`useNavigation().location` holds the folder too,** though `useLocation()` doesn't, so compare
  its `pathname` with `useHref(path)`.
- **What a template keeps in the browser** goes by the names its code gives it. The demos' build
  adds each demo's own name to those (`scripts/lib/demo-storage.mjs`), so a template never does,
  and none of that is in the project a visitor gets.

`browser-test block:auth-kit folder` builds the kit into two folders of one host and checks both.

## Naming demo people

The people a template shows are invented, and so are their names. Two rules hold for them:

- **The signed-in person is one person.** The auth kit's demo owner is Casey Miller, initials CM
  (`_blocks/auth-kit/src/mocks/seed.ts`). A template that names them again, on a team page, an
  order or a letter, uses the same name and initials.
- **The name the owner had before Casey isn't used for anyone.** `scripts/templates.test.mjs`
  refuses it in any file here, tests and comments included, apart from the address the owner was
  first seeded with, which the auth kit's mock looks for in a returning visitor's browser. The
  mock renames that visitor's owner too (`renameDemoOwner` in the kit's `mocks/db.ts`).

## The manifest and the taxonomy

`templates/<slug>/template.json` says what a template is, and `templates/taxonomy.json` holds
every value a manifest may name. `scripts/lib/templates.mjs` is the one reader of both, and of the
folders: the gallery, the mirror, the screenshots and the checks all go through it, so none of
them parses a manifest or walks `templates/` on its own. A new tool that needs a template does the
same. A template ships as the standalone project the reader writes out (`materializeTemplate`),
so whatever builds, screenshots or publishes one starts from that.

- **The manifest's fields** are described in `templates/template.schema.json`, which editors read
  through each manifest's `$schema`, so an editor completes and checks one as you type. Copy a
  manifest from a template like yours and change it. The folder's name is the slug, so the
  manifest has none. A slug runs to 28 characters at most and is never `main`, so the template's
  live demo can take a branch, and an address, of its own (`demoSlugProblem` in `scripts/lib/template-demos.mjs`
  says why). It never starts with `block-` or `scene-`, which a part's captures go by.
- **Kind and industries.** One kind, what sort of site it is, and any number of industries, who
  it is for, none included. Each is a value or a value with its child (`store/storefront`,
  `food/hotel`). Pick the child that fits; the parent alone is for a template that fits none.
- **Facets** cut across both. A typed facet names the manifest field it reads (`field` in the
  taxonomy), such as `style`, `scheme` and `layout`. A generated one (`generated`) is worked out
  from the template's files, so no manifest types it: the page count from `pages`, the stack from
  `package.json`, and the Uses facet from the template's imports.
- **`pages`** lists every page a visitor can open, the home page first at `/`, each with a title.
  A template on a router names its paths (`/services`), and a hash-routed port names the hash its
  router reads after the home path (`/#/fruits`). A route whose path takes a parameter
  (`customers/:id`) gets a page at a real address of it (`/app/customers/cedar-analytics`), which
  the page viewer lists it at. The template's captures fail while a route like that, with a
  title, has no page here, so the two can't drift apart unseen. Every path stays inside the
  template's own folder of a host, so none starts `//` or climbs out with `..`.
- **The auth kit's own pages stay out of `pages`.** A template that mounts the kit gets all of its
  pages, and a visitor can open them, but the template lists only the ones that show something of
  its own: the sign-in and sign-up pages, which carry its art, brand and tagline, and the security
  center, which shows its app's frame around the kit's account pages. The rest, two-factor, the
  resets, the legal and error pages among them, are the same page in every template, and listing
  one adds a picture of it for each size and color scheme. `auth-kit-showcase` lists them instead:
  every page the kit has that opens on its own, without an emailed link or a sign-in under way. A
  test in `scripts/templates.test.mjs` reads the kit's pages from its `src/routes.tsx` and holds
  both sides. It names each exception with its reason, and a template that makes another of the
  kit's pages its own adds one there.
- **`card`** names the page the template's card shows, and its preview at the top of its own
  page, one of `pages`' paths; left out, it's the home page.
- **A page that only redirects is listed once, under the name of the page it opens.** Where `/`
  sends every visitor on to `/app`, as in a dashboard behind a sign-in, list `/` as the dashboard
  and leave `/app` out, since the two would be the same picture, and list the sign-in page at
  `/sign-in`. A test in `scripts/templates.test.mjs` reads the redirects written in a template's
  `src/App.tsx` and refuses a list that has both ends of one.
- **A template that holds the auth kit is captured as a visitor sees each page.** A page a
  signed-out visitor stays on, such as the sign-in page, is captured signed out. A page
  that sends them to the kit's sign-in page is captured signed in as the kit's first demo account,
  through the demo endpoints its mock API serves (`openSignedIn` in
  `scripts/lib/template-shots.mjs`), and one that still sends them there once signed in fails the
  capture.
- **A page has to draw to be captured.** The capture waits, in real time, for text, an image or a
  control outside a loading state (a progress indicator with no value, or a part marked
  `aria-busy`), and fails, naming the page, on one that never gets there or whose picture is all
  but blank (`untilDrawn` and `blankProblem` in `scripts/lib/template-shots.mjs`). So a loading
  state says what it is with one of those, as bestax's `Loader` does.
- **`flagship` and `skips`** feed the coverage check (**The checks**). A template marked
  `flagship` is held to the share of the library flagships aim for, and `skips` names each
  component the template leaves out on purpose, by its API page's title, with the reason, which
  the coverage report shows.
  An ordinary template needs neither.
- **`tags`** are free words for search and never a filter. A word worth filtering on becomes a
  facet value instead.
- **`origin`** says where the template comes from. A port keeps its upstream's credit there:
  `author`, `source`, `sourceSha`, `demo` (the upstream's live site, for checking parity, which
  nothing links) and `copyright`, which its LICENSE and README repeat.
- **A new taxonomy value** goes into `templates/taxonomy.json` before a manifest names it. The
  taxonomy started from the values the gallery's plan, #2700, sets out. A kind or industry beyond
  those is the maintainer's call, and a new child value goes in once five templates would carry
  it, so no landing page sits nearly empty.
- **Intros.** Each kind and industry has a landing page in the gallery once a template carries
  it, and the page opens with the value's `intro`: what this sort of site has to do well, or what
  a site for this industry needs, and the bestax components it leans on, in the voice of the
  charts gallery's genre pages. A value a template carries needs one, its parent included, and
  the check names the value that lacks it.
- **Collections.** `templates/collections.json` holds the gallery's hand-picked sets of templates,
  each with a page at `/templates/collections/<id>`: a title, a one-line description, the intro
  its page opens with, and its templates by slug. Its schema is `templates/collections.schema.json`,
  and the reader checks that each slug names a template here. A collection is the maintainer's
  pick, and names what no facet does, such as the source a set of ports came from. A set a facet
  already gives (every dark template, every one using bestax-charts) is that facet's link, not a
  collection.

## Blocks, scenes and the base

A thousand templates can't each keep a copy of a navbar, or of the same tsconfig, and take a fix
one copy at a time. So what templates share lives once, under a folder of `templates/` whose name
starts with `_`, and the reader copies it into each project it writes (`composeProject` in
`scripts/lib/templates.mjs`). No template keeps a copy, and the checks refuse one, so a fix lands
in every template that uses the piece, in one change.

- **`_base/`** holds what every project has at its root: the tsconfigs, the Vite config and the
  `.gitignore`, as the `vite-ts` scaffold writes them, which a test holds them to. Its
  `package.json` is the one every project's starts from. Its `preview/` is the page a part's own
  project renders (below), and its `scene-preview/` the one a scene without a preview of its own
  shows; no template gets either.
- **A block** is a section built only from bestax components, in `_blocks/<name>/`, and **a
  scene** is a drawing, a React component, in `_scenes/<name>/`. Both are parts, with the same
  folder:
  - `block.json`, its manifest, checked by `templates/block.schema.json`: a title and a
    description, the blocks and scenes it uses, the packages it needs, and what its own project
    adds. A scene that is a template's mascot gives the words its button says, a scene that
    draws a family of pictures names its `kinds`, and a part that is no piece of a template's
    own design says `internal`: plumbing other parts are built with, such as the scene kit, or
    the page viewer every template holds. A template's list of its custom pieces leaves such a
    part out, and so do its components used and its coverage. A part whose mock API answers the
    page viewer's demo paths (`/api/demo/*`), as the auth kit's does, says `demoApi`, and the
    viewer asks for them only in a project that holds one.
  - `src/`, what ships, with `src/index.ts` or `src/index.tsx` as its entry. A block's lands in a
    project at `src/blocks/<name>/` and a scene's at `src/scenes/<name>/`.
  - `root/`, rarely, files a project takes at its root. One may replace a base file, as a block
    that needs a Vite plugin brings its own `vite.config.ts`, which keeps the base's
    `rolldownOptions` (**Bulma's stylesheet first**).
  - `preview/`, the part shown on its own, as the `src/` of a project of its own: an `App.tsx`,
    and a `main.tsx` when the part has to start something before it renders. A scene needs none:
    without one it gets `_base/scene-preview/`'s `ScenePreview`, three of its seeds on a light
    page and a dark one, for each of its kinds when it has them, with an `App.tsx` written to
    hand it the scene, which exports a component named after its folder (`key-shield` exports
    `KeyShield`), and the names of its kinds. A mascot sits in the scene kit's `SceneButton`,
    with the words its manifest gives. At `#card` the same page shows the scene alone, at its
    first seed and its default kind with no words, across the window, which is the picture the
    gallery's Blocks page shows for it: a mascot whole on the page, any other scene covering the
    window. A scene whose props draw more than its seeds show, such as `card-art`'s designs, can
    have a `preview/` of its own, which answers `#card` too. A kit, which draws nothing, has no
    project.
  - `test/` for its tests, `CLAUDE.project.md` for its notes to the agent working in a project
    that holds it, and `image-provenance.json` for the images its tests or its preview keep, with
    `block` or `scene` naming it in place of `template`. A part ships no image file. Tests that
    drive the part in a browser go in `test/browser.mjs`, which
    `pnpm --filter @allxsmith/bestax-docs browser-test block:<name>` runs against a build of its
    own project, handing it the docs package's Playwright; the runner's header,
    `docs/scripts/part-browser-test.mjs`, says what the file exports.
- **A template names the parts it uses** in its manifest, under `blocks` and `scenes`, and gets
  the parts they use too. Its code imports them by plain relative paths, written as they resolve
  in the project: `./blocks/hero` from `src/App.tsx`, `../page-viewer` from one block to
  another, `../../scenes/key-shield` from a block to a scene.
- **The page viewer is in every template** (#2726): the button on the right edge that lists every
  page, the demo accounts and the messages the template would have sent. No template's manifest
  names it, and the reader refuses one that does. A part that uses it, as the auth kit does,
  names it in its `blocks` like any other part. The template's own code starts it, in the line
  its notes give (`_blocks/page-viewer/CLAUDE.project.md`), and the checks name a template whose
  code doesn't, so a visitor turns it off by deleting a line of their own copy, which has no
  manifest. The reader writes `src/blocks/page-viewer/template.ts` into each project that holds
  it, from the manifest and the parts: the title, the template's page in the gallery, which the
  viewer's "Built with bestax" links open, its folder as StackBlitz opens it, its schemes, its pages, whether a part it holds has a mock for the demo paths, and whether the
  viewer may switch the scheme, which it does only for a template that shows both and keeps its
  scheme in the color-scheme block's store. Routes give it their pages with `page()` from
  `./blocks/page-viewer`.
- **Focus after a change.** A page that takes away the button just pressed hands the focus on with
  the `lost-focus` block's `focusIfLost`, not with a check that `document.body` has it. Safari
  doesn't focus a button that is clicked, so the page's main has the focus there.
- **Scroll places on React Router.** A template on React Router names the `scroll-memory` block and
  renders its `ScrollMemory` in the layout every page shares, in place of the router's
  `ScrollRestoration`. The router alone keeps one place for the page a tab opened at and every
  page a plain `#section` link reaches, and Firefox and Safari move to the section before it has
  noted the place left. `browser-test block:scroll-memory` covers both. `scripts/templates.test.mjs`
  fails on a template or a part's preview that renders `ScrollRestoration` itself, and on a
  template on React Router without `ScrollMemory`. A one-page dashboard on the `dashboard-frame`
  block is the exception: Back and Forward work between its rows as it is, and `ScrollMemory`
  would send its search to the top of the page and not to a panel. A page that fills the app's
  frame scrolls inside it, so it takes the block's `useScrollPlace` too.
- **A project's `package.json` is written**, never copied: the base's, named after the template,
  with the packages of each part and of the template's manifest (`dependencies`,
  `devDependencies`, `overrides`). Two that name one package merge when both are carets on one
  major (one minor below 1.0.0), to the higher floor, and anything else is refused, naming both
  files. The highest of the parts' Node floors (`engines.node`) raises the base's. Overrides are
  written for npm and yarn in `package.json` and for pnpm in a `pnpm-workspace.yaml` beside it,
  the one such file a project may have, and never for a package the project depends on directly,
  which npm refuses.
- **Two layers never write one file**, but a part's `root/` over the base, a part's preview over
  the base's `preview/`, and a template's own `CLAUDE.project.md` over the base's. The check
  names both. Nor do two paths in a project differ only in case, which a disk that ignores case,
  as macOS and Windows do by default, takes for one file.
- **A part on its own.** `pnpm --filter @allxsmith/bestax-docs template dev block:<name>`, or
  `scene:<name>`, runs the project its preview is the `src/` of, with no template, as `dev` runs
  a template by its slug. `build` builds either one and `test` runs its `test` script, which
  `preview.scripts` in its manifest gives, with the packages only its own project gets
  (`preview.dependencies`, `preview.devDependencies`). A block only its preview imports goes in
  `preview.blocks`, and no template that uses the part gets it. One its `src/` imports goes in
  `blocks`.
  For a test that drives one in a browser, `buildTemplate` in `docs/scripts/template-build.mjs`
  takes a part's name as it takes a slug, and `serveBuild` serves the `dist/` it builds.
- **A project's `CLAUDE.md` is written** too (#2700's rule 4), the name the create-bestax
  scaffolds give theirs, from `_base/CLAUDE.project.md`, or from the template's own
  `CLAUDE.project.md` where it has notes of its own, which keeps every `bestax:generated` region
  of the base's. Each region is filled from the manifest and the parts: what the template is,
  how to run it, its pages, where its code and each part live, and each part's own
  `CLAUDE.project.md`, under a `##` of its own, with the notes' headings taken down beneath it,
  so a part writes its notes as a document of their own.
- **No template, block or scene folder, nor `_base/`, holds a `CLAUDE.md` or an `AGENTS.md`**,
  at any depth or in any case: an agent working in this repository loads one from the folder it
  works in as its own instructions, so their notes are `CLAUDE.project.md`, and the check refuses
  either name. This guide, at the top of `templates/`, is the one meant for that agent.
- **A scene's provenance reaches each template that draws it.** A scene draws inline, so the
  `image-provenance.json` a template ships gets an entry for each scene it holds that has a
  record, naming the file that draws it, the scene's entry (`src/scenes/<name>/index.tsx`), with
  that file's hash, and every other field of the scene's entry for its reference drawing,
  `test/<name>.svg`. That one file draws every kind of a scene with kinds, so its entry says what
  each kind shows, and takes the date the newest of their pictures was made. The project's
  `CLAUDE.md` names the kinds too. The scene kit, which draws nothing, has none.
- **A change to a part reaches every template that uses it**: their screenshots and demos are
  taken again (`touchedTemplates` in `scripts/lib/template-shots.mjs`), and the mirror publishes
  them with it. A change to the base reaches every template. Each part's own project is captured
  too, under its slug in the screenshot index (`block-hero`), and a change to it or to a part it
  needs takes it again. The gallery's Blocks page (`/templates/blocks`) shows each capture, with
  the templates that hold the part.

### Bulma's stylesheet first

A block's rule and Bulma's often have the same specificity, and then the one that loads last wins,
so Bulma's has to load first. Two things see to it, and `scripts/template-blocks.test.mjs` holds
every project to both:

- `src/main.tsx` imports `@allxsmith/bestax-bulma/bestax.css` ahead of any other stylesheet and of
  the project's own code, since a block's code brings the block's styles with it.
- `vite.config.ts` puts a build's CSS in one file (`rolldownOptions`, in `_base/vite.config.ts`),
  in the order the code imports it. Without that, a build that splits the app into parts, as the
  page viewer's `import()` makes it, can load a part's styles ahead of Bulma's. The dev server
  never shows this, so look at a build too.

`src/index.css` loads where `src/main.tsx` imports it, which is before the blocks' styles when it
comes before the app. So a rule there that changes how a block looks needs a more specific selector
than the block's, never `!important`.

## The scene library

The scenes in `_scenes/` are the pictures the templates use, drawn as React components in the
style #2700 sets out under "Art style": smooth vector shapes, layered gradients and soft glow, one
mascot or hero object per template, seeded scatters of small lights, still under reduced motion.
#2723 started the library.

- **A scene's folder** is a part's (**Blocks, scenes and the base**, above). Its `src/index.tsx`
  exports one component named after the folder (`city-skyline` exports `CitySkyline`), which takes
  the kit's `SceneProps` and imports the kit as `../scene-kit`. Its `test/<name>.svg` is its
  reference picture, the component's markup at its default props, and its `image-provenance.json`
  records that picture, and the picture of each other kind of a scene with kinds (below).
  A scene may take props of its own beside the kit's, for words a template sets in the drawing, as
  `book-cover` takes a book's `title` and `author`. Each is optional, and the reference picture
  is the scene without them.
- **Its description** in `block.json` is one plain sentence of what the picture shows, and the
  scene's default label says the same sentence, so a screen reader, the gallery, a template's
  `CLAUDE.md` and the provenance record all describe it alike. It names objects, never colors or
  the time of day, since every scene takes a palette. A scene with kinds has a sentence for each
  kind, and where it ships, the template's `CLAUDE.md` and record name every kind. A mascot's
  `mascot` gives the words its button says.
- **A family of pictures is one scene with kinds.** Where a template needs a set of pictures
  that share a look, such as homes, rooms or fruit, one scene draws them all, and its `kind`
  prop picks one. Its `block.json` gives `kinds`: each kind's name, as the prop takes it, with a
  sentence of what that picture shows, in the words a description keeps to. The first kind is
  the default, drawn when no kind is asked for, so its sentence is the scene's `description`,
  which the reader checks. The scene keeps the same sentences in its code, picks its kind with
  the kit's `kindOf`, takes that kind's sentence as its default label, and narrows `kind` in its
  own props to its names, so a template that asks for a kind it lacks fails to compile. Each kind
  has its own reference picture and record entry, `test/<name>.svg` for the default and
  `test/<name>-<kind>.svg` for each other, and the scene test holds every one to all a scene's
  picture is held to. The seed varies a kind's details, as it does a scene's. A scene without
  kinds ignores the prop.
- **`scene-kit`** is what every scene draws with, and draws nothing itself; a folder whose name
  ends in `-kit` is a kit. A kit's manifest says `internal`, and the reader refuses one that
  doesn't, so a picture never takes such a name. It gives:
  - `SceneFrame`, the root every scene renders: the `<svg>` with `role="img"` and its label, sized
    to its box by its viewBox, with `fit="cover"` to fill a box of another shape, whose height the
    template sets. `label=""` marks a scene as decoration, which hides it from screen readers. It
    carries the motion rules, scoped to `.bxs`, since a `<style>` inside an inline SVG reaches the
    whole page. A still scene's root carries `bxs-still` instead of `bxs` and `bxs-<name>`, so a
    moving scene's rules pass it by. Start every selector of a scene's own rules at `.bxs-<name>`,
    which the test checks.
  - `kindOf(kinds, kind)`, the kind a scene with kinds draws: the one asked for, or its first.
  - `useSceneIds(name, idPrefix)`, which gives `id('sky')` to define a gradient and `url('sky')`
    to paint with it. Each copy of a scene on a page gets ids of its own.
  - Palettes: `night`, `aurora`, `dusk`, `ember`, `slate`, `day`, `sunlit` and `blush`, each a
    deep or light field, a glow accent, a warm accent and pale highlights, written `#rrggbb`. A
    night scene keeps its own sky in both color modes, the way the art sits in its own panel. A day
    scene draws on a light field, and a template passes `palette="dusk"` on its dark pages.
    `ember`'s field starts at the deep brown a warm template's hero takes, so a firelit scene meets
    the hero's edge with no seam, and `slate`'s at an inky slate a sign-in panel can take, for the
    same reason. `blush` is a pale lavender that warms to pink, with a rose glow, for weddings and
    invitations.
  - Paint: `Linear` and `Radial` gradients of two or three stops, `Glow` for a soft halo, `rim()`
    for the thin luminous outline round a hero object, `Field` for a sky, and `Stars` and `Sparkle`
    for the small lights in it.
  - Seeds: `random(seed)` gives a stream of numbers, `subSeed(seed, part)` a seed for one part of
    a scene, and `scatter()` places specks clear of what they must avoid. The `seed` prop varies a
    scene's details and never what it shows, so its description holds for every seed.
  - `SceneButton`, which makes a mascot a real button: a glow on hover and focus, and a trick on
    click, which the scene's own motion rules play while the button carries `data-trick`. A
    status line tells screen readers what happened.
- **The same bytes everywhere.** A reference picture is compared byte for byte, so a scene never
  calls `Math.random`, takes every choice from its seed, and uses plain arithmetic and `Math.sqrt`
  for its shapes, with the kit's `sin` and `cos`: `Math.sin` and its kin, and `**`, may round
  differently between engines. Every number it prints has two decimals at most, so round what it
  computes with `n()`, or keep it whole.
- **Still under reduced motion.** All motion is CSS animation, and each element's own attributes
  draw the still frame, so a scene holds on a picture when its motion stops. A scene uses the
  kit's classes (`bxs-twinkle`, `bxs-bob`, `bxs-drift`, `bxs-rise`, `bxs-pulse`) or rules of its
  own passed to `SceneFrame` as `motion`, with every class and keyframe named after the scene. A
  trick starts hidden in the attributes (an `opacity` of 0, say), so the still frame leaves it
  out. A motion that moves an element replaces its `transform` attribute, so an element placed
  by one takes its motion from a group inside it.
- **Original, and readable.** Every shape is drawn for the library: no traced logo, brand, card
  network or stock art, and no real business. A picture reads on a light page and a dark one.
- **Adding or changing a scene.** Copy a scene like yours and rename its folder, its component and
  its class and keyframe names. Look at it on its own with
  `pnpm --filter @allxsmith/bestax-docs template dev scene:<name>`. Then `pnpm draw:scenes <name>`
  writes its reference pictures and its record, which keeps the day a picture was made while the
  picture stays the same, and takes out the picture of a kind the scene no longer has, so a
  `test/<name>-<kind>.svg` is only ever a kind's. Then `git add` the folder: the reader reads
  what git tracks, and refuses a scene whose tracked file is gone. A scene's commits are
  `feat(docs)`, as a template's are.

## Porting a template

1. **Get the original.** Clone the upstream repo into a scratch folder outside this repo and check
   out the commit you port from. Its full SHA goes in the README and the manifest.
2. **Scaffold, outside the workspace.** From a build of create-bestax, or `npm create bestax@latest`
   with the same arguments. Give it a path in the scratch folder that ends in the slug, which names
   the package:

   ```bash
   DO_NOT_TRACK=1 node <repo>/create-bestax/dist/index.js <scratch>/<slug> -t vite-ts -i fontawesome -y --no-skills
   ```

   The commands here run with `DO_NOT_TRACK=1` in the environment, which turns the CLIs'
   telemetry off for that run, asks nothing and saves nothing. `--no-telemetry` would turn it off
   too, but it also saves "off" as the choice of every bestax CLI on the machine, in
   `~/.config/bestax/telemetry.json`, and porting a template shouldn't change the porter's own
   setting. The docs' telemetry guide lists the controls.

   Then strip what the base gives every template: `.oxlintrc.json`, the tsconfigs,
   `vite.config.ts`, `.gitignore` and `package.json`. Name in the manifest's `dependencies` each
   package the port adds beyond the base's (`templates/_base/package.json`), such as an icon
   font, with its caret range. Drop the starter page the port replaces too: `src/App.css` and
   the logos in `public/`, with the favicon link that names one. The templates test refuses a
   bestax floor newer than bulma-ui's version (`bulma-ui/package.json`); npm still installs the
   newest release in the range. Copy the result into `templates/<slug>/` without `node_modules`.

3. **Convert.** Copy the upstream page into a scratch folder of its own, with the images it uses
   beside it at the same relative paths, so the codemod reports each relative URL to one as
   `html-url:relative` rather than `html-url:missing`. Put a `package.json` that depends on
   `typescript`, or a `tsconfig.json`, beside it too: the codemod writes a TypeScript module only
   for a TypeScript package, and a `.jsx` one otherwise. Then run it from a build of
   bestax-migrate, or `npx bestax-migrate@latest` with the same arguments, with `--dry` first and
   then without, and keep the report:

   ```bash
   DO_NOT_TRACK=1 node <repo>/bestax-migrate/dist/index.js bulma-classes <scratch>/index.html --css bestax
   ```

   `--css bestax` matters because `bulma-classes` defaults to `--css keep`, which leaves an app on
   its own Bulma and has the stylesheet TODO tell you to keep loading it, while a template loads
   bestax's stylesheet and declares no `bulma`. Under `--css bestax` the module imports
   `@allxsmith/bestax-bulma/bestax.css` in place of the page's Bulma `<link>`, which the
   scaffold's `src/main.tsx` already does, so that import goes when the module moves into
   `src/App.tsx`. The module it writes beside the page is the
   converted markup, with a `TODO(bestax-migrate)` for whatever it left. The `html-*` ones say
   where the page's head, stylesheets and scripts go, with a recipe for each in the bestax-migrate
   skill's `references/bulma-classes/unmappables.md`. Move the module into `src/App.tsx` and
   split it into section components, port the upstream stylesheet into `src/index.css` with what
   **Setting back the original's look** (below) lists, and put what `index.html` keeps of the
   upstream head (web fonts, the favicon, its meta tags) into the scaffold's, leaving out the
   Bulma and plugin `<link>` and `<script>` tags.

   An original with several pages converts every page, by name or with `-e html` over its folder.
   - Each module becomes a page component, and the parts the pages repeat become section
     components they share.
   - `src/App.tsx` renders the page the address names, and the links between the pages are among
     the `html-url:relative` TODOs.
   - Route on the URL's hash in a small module of the template's own, so it installs no router
     package and every page opens in StackBlitz's preview.

4. **Resolve every `TODO(bestax-migrate)`** with the skills (bestax-migrate,
   bestax-layout-scaffold, bestax-form, bestax-icons, bestax-theming) and the bestax MCP server
   (`lookup_bulma_classes`, `get_props`, `get_examples`).
   - Upstream scripts become React state.
   - bulma-carousel becomes `Carousel`, and jQuery goes away.
   - Bulma 0.x markup moves to v1.
   - bulma-social stays only where bestax has nothing equivalent.
   - An extension's stylesheet the port keeps is imported in `src/main.tsx` in the order the
     original loads it, with bestax's stylesheet in Bulma's place: after `./index.css` when the
     original's `<link>` comes after its own CSS, before it when before. Where the two give a rule
     the same weight, the order decides which one wins (on Coming Soon, a button's `box-shadow`
     while it is hovered and focused).
   - Some classes get no TODO, so look for them too:
     - A second component class on a converted element (`box` on a `Notification`) needs its
       own component.
   - Assets:
     - Give each picture the original ships or hot-links a scene from the library that suits the
       page, at the size and aspect ratio its layout gives it, in a palette near the page's
       colors. Name it in the manifest's `scenes` and import it from `./scenes/<name>`. A `kind`
       or a `seed` makes one scene several pictures. When none suits, add one to the library, or
       a kind to a scene there (**The scene library**, above), so the next template has it too.
     - Work from what the layout needs, never by tracing the original's image: a hero keeps calm
       space where its text sits, and a scene shown with `fit="cover"` keeps its subject inside
       what a phone's crop leaves. A placeholder service's image becomes a scene as well.
     - Write the favicon, and any logo, as an SVG in `public/`, and record it (**Every image is
       made for the port**, above).
     - A web font the original names but never loads stays unloaded: the original's real look is
       its fallback stack, so keep that, and say in the README how to load the font.
5. **Check parity.** Screenshot the original (the manifest's `origin.demo`) and the port side by
   side at phone and desktop widths, in light and dark (`prefers-color-scheme`), and check that
   the burger, modals, forms and theme toggles work. Fix upstream bugs minimally and note each one
   in the README.
   - **Links to `#`.** An original's placeholder links go to the top of the page. Point each at a
     section, or at the page it names, and leave the `href` off one whose page doesn't exist, so
     it stays put. Inside a checkbox's label, make it plain words, or a press on it ticks the box. `scripts/templates.test.mjs` fails on a bare `#`.
   - **The look.** Compare what **Setting back the original's look** (below) lists.
   - **Sideways panning.** A screenshot can't show a page that pans sideways under touch. At
     phone width, compare `document.documentElement.scrollWidth` with its `clientWidth` in the
     port and in the original: a wider scroll width pans. One cause: Bulma's `.columns` reaches
     past its parent by half a gap on each side, so with nothing padded around it (a section, a
     hero's body) it overflows the page.
   - **An original built for one scheme.** Bulma follows the visitor's color scheme, and such an
     original often looks the same in both, holding its colors with overrides of its own. When
     it does, pin the scheme it was built for on the `<html>` in `index.html`
     (`data-theme="light"` for a light-only original), so the first paint has it too, and leave
     those overrides out (the bestax-theming skill's contrast rules say why).
   - **An original with a light/dark toggle.** A tiny inline script in `index.html`'s `<head>`
     writes `data-theme` on `<html>` before the first paint, from the visitor's saved choice or
     else the OS preference. The app starts from that attribute, passes its state to
     `Theme colorMode` for the toggle, and saves each choice in `localStorage` under the key the
     script reads. `Theme` alone writes the attribute from an effect, so the OS scheme flashes
     first. The bestax-theming skill's `examples/dark-mode.tsx` has the script and the app's
     side.
6. **Finish up.**
   - Add a `replaces` to each new image's entry in `image-provenance.json` that stands in for
     an upstream one, saying which. For a scene, which has no entry in the folder, the README's
     **Images** section says it.
   - Write the template's `template.json` (**The manifest and the taxonomy**, above), and add
     its line to the Templates section of the root `NOTICE`.
   - `git add` the folder, manifest included. The screenshot builds what git tracks, as the
     checks read it (**What git tracks**, above).
   - Take the card's screenshot, which also proves the project the reader writes for it
     installs and builds: `pnpm --filter @allxsmith/bestax-docs screenshot:template <slug>`.
   - Run `pnpm gen:template-coverage`, which adds any component the template brings to the
     gallery to the coverage baseline (**The checks**, below).
   - Run `pnpm format`, then `pnpm test:scripts` and `pnpm lint`.
7. **File what the tools missed.** Anything the codemod should have converted, or a gap in the
   library, gets its own issue linked from #1118.

A template's commits are `feat(docs)`: `templates` is not a release scope, and the docs page is
what publishes it. The header reads
`feat(docs): add the <Name> template, ported from <owner>'s <repo>`, and commitlint caps its
length, so drop "the" when the repo's name is long.

## Setting back the original's look

Each line below says where its override goes, in `src/index.css` unless it names a prop. Bulma
declares many of its variables on a component's selector rather than `:root`, and an override on
`:root` loses to those. Copy each value rather than recalling it.

### bestax's blue primary

bestax's stylesheet builds Bulma with a blue primary, as the codemod's `html-asset` TODO says. An
original made for stock Bulma's turquoise sets it back on `:root`:

- `--bulma-primary-h`, `-s` and `-l`, with `--bulma-primary-invert-l` (the bestax-migrate skill's
  `references/css-migration.md` says why the invert goes with them).
- `--bulma-primary-on-scheme-l`, which Bulma's Sass build computes from the primary it is given,
  bestax's blue, so changing the trio alone does not recompute it. Text the original colors with
  `has-text-primary` takes that shade with `colorShade="on-scheme"` beside `textColor="primary"`.

Copy the values from stock Bulma v1's own `bulma.css` (the `bulma` package's `css/bulma.css`,
which bulma-ui installs). The on-scheme lightness differs between light and dark, and a `:root`
rule in `src/index.css` pins whatever it sets in both. A single-scheme original takes its own
scheme's value on `:root`; an original with a light/dark toggle sets each scheme's value under
`[data-theme='light']` and `[data-theme='dark']` instead.

### A Bulma 0.x original

Bulma v1 changed defaults a 0.x original relies on, and Bulma 0.9.3 had already changed some of
them, so which ones differ depends on the release the original loads. Compare each of these, and
set back the ones that differ, copying the value from the `bulma.css` the original loads or from
its own stylesheet:

- **On `:root`:**
  - the font, `--bulma-family-primary`;
  - the link color, `--bulma-link-h`, `-s` and `-l`, with the lightnesses v1 fixed for its own
    link, which the trio doesn't move: `--bulma-link-on-scheme-l` for a link's text, and
    `--bulma-link-light-invert-l` for the text of an `is-link is-light` button;
  - each other color the original uses, the way the primary is set back above:
    `--bulma-<color>-h`, `-s` and `-l`, with `--bulma-<color>-invert-l` for its label. v1 moved
    some of them (`success`'s hue, against a release before 0.9.3), and it picks each label for
    contrast where 0.x often put white, so keep v1's label where the original's reads at under
    4.5:1, and say so in the README (the bestax-theming skill's `references/css-variables.md`,
    "The lightnesses Bulma's build picks for contrast");
  - the corner radius, `--bulma-radius`, and `--bulma-radius-medium`, which v1's medium and
    large buttons take as their `--bulma-control-radius` where 0.x gave them the plain radius;
  - the greys, which v1 tints: the background takes `--bulma-scheme-h` and `-s`, and the text
    `--bulma-text-h` and `-s` of its own, so set both pairs;
  - the light color, which v1 tints with a hue and saturation of its own, `--bulma-light-h` and
    `-s`, so an `is-light` hero or button stays tinted after the scheme's pair changes. Its text
    takes `--bulma-light-invert-l`;
  - the burger's bars, `--bulma-burger-item-height` and `--bulma-burger-item-width`.
- **On `.title` and `.content`:** the heading weights, `--bulma-title-weight` and
  `--bulma-content-heading-weight`.
- **On a title with a subtitle after it,** `.title:not(.is-spaced):has(+ .subtitle)`, and a
  subtitle with a title after it, `.subtitle:not(.is-spaced):has(+ .title)`: a plain
  `margin-bottom`. v1 takes the first one's bottom margin away, where 0.x pulled the second one
  up with a negative margin that left a small gap.
- **On `.button`:** `--bulma-button-weight`, `--bulma-button-outer-shadow-a` for the outer
  shadow v1 gives an uncolored button, and `--bulma-button-padding-horizontal`, since v1 takes
  the border's width out of a button's side padding and 0.x didn't.
- **On `button`:** `font-family: var(--bulma-family-primary)`, where the original gives the page
  around its buttons a font of its own. 0.x set Bulma's font on the `<button>` element, and v1's
  `button { font-family: inherit }` hands it the parent's. An `<a class="button">` takes its
  parent's font in both, which is why the rule goes on the element.
- **On `.buttons`:** a plain `gap`, since v1 spaces a group's buttons wider than 0.x's margins
  did.
- **On `.label`:** a plain `font-weight`. `.label` reads `--bulma-weight-semibold` directly, so
  `--bulma-label-weight` changes nothing.
- **On `.box` and `.card`:** the radius and shadow, `--bulma-box-radius` and `--bulma-box-shadow`,
  `--bulma-card-radius` and `--bulma-card-shadow`.
- **On `.hero` and `.section`,** for an original on a release before 0.9.3, which widened their
  side padding: a medium and a large hero's, `--bulma-hero-body-padding-medium` and `-large`,
  and every hero's from the tablet breakpoint up, `--bulma-hero-body-padding-tablet`, on
  `.hero`; a section's from the desktop breakpoint up, and a medium and a large section's,
  `--bulma-section-padding-desktop`, `-medium` and `-large`, on `.section`.
- **On `.navbar`:** the burger's color, `--bulma-navbar-burger-color`.
- **On `.navbar-burger:hover`:** a plain `background-color`. v1 tints a hovered burger with
  `--bulma-burger-h`, `-s` and `-l`, the link color on an uncolored navbar, where 0.x used a
  faint black.
- **On `.navbar a.navbar-item.is-active`:** v1 fills the active item, and switches the fill on
  at `a.navbar-item.is-active`, so a less specific selector can't take it off. The fill is
  `--bulma-navbar-item-background-a`. bestax's navbar styles give the active item's text the
  color that reads on the fill, so a rule that takes the fill off sets `color` too.
- **On a `Navbar.Item` that holds other items:** the flex `gap` on `.navbar-item` spaces them,
  and `gap="0"` takes it off.
- **On a colored hero's navbar menu,** `.hero.is-light .navbar-menu` and the other colors',
  below the desktop breakpoint: a plain `background-color`. 0.x painted the menu the burger
  opens with the hero's color, and v1 gives it the navbar's own background.
- **On the grey text helpers,** `.has-text-grey-light` and the rest: the original's color, with
  `!important`. v1 writes each as a fixed color marked `!important`, with no variable to set, so
  `--bulma-scheme-h` and `-s` don't untint them.
- **An original's own button rules:**
  - A `.button { background-color }`: v1's colored buttons set variables rather than a color,
    and the `background-color` that reads them is on `.button` itself, so the original's rule
    now outranks the colored buttons too. Move the rule onto a class of the plain buttons' own.
  - A `font-size` on `.button` or `a.button` outranks the size modifiers the same way, since
    `is-medium` and the rest set `--bulma-control-size`: set that variable in its place.
  - A `border` the original draws on a colored button makes it taller, since v1 gives a colored
    button a `--bulma-button-border-width` of `0px` and so pads it for none: set that variable to
    the border's width beside it.

## A typed day a field refuses

A form that takes a typed day follows this rule, so a refusal is neither missed nor stuck:

- **Set** as the input is left with text that isn't a day, or with a day the form can't take, such as
  an end before its start. The line under the field says why, and the field has `aria-invalid`.
- **Said once** through a `StatusRegion` that is always on the page, since the focus has gone by then.
  It isn't said if the refusal goes first, or if a send moves the focus to something that gives the
  same reason. An alert that gives only one of two reasons leaves the other to be said.
- **Cleared** when that input is left with a day that reads, or takes one, typed or picked from the
  calendar, even the day it already had. Closing the calendar with nothing picked clears nothing.
- **A range keeps a refusal for each end.** It puts back the day it had, so the form stops while
  either end has one, however often it's sent. dashboard-shell's `RangePicker` is the example.
  `onChange` gives back the same `Date` for an end it left alone, which tells the two ends apart.

## The checks

- **`scripts/templates.test.mjs`**, in `pnpm test:scripts`: the taxonomy, each `template.json`
  against its schema and the taxonomy, the folder and the screenshot, each against the others,
  and the `package.json` its project ships against every package that project imports or its
  scripts run, since StackBlitz installs from it alone. It refuses Tailwind CSS and shadcn in any
  manifest or stylesheet (**Built from bestax-bulma**), and names a template whose code never
  starts the page viewer.
  It refuses the name the demo owner had before in any file (**Naming demo people**).
  It also names a project that can load its own styles ahead of Bulma's (**Bulma's stylesheet
  first**).
- **`scripts/template-blocks.test.mjs`**, in `pnpm test:scripts`: the base, each block and scene
  against its schema and the folder it holds, the merge of their packages, each project composed
  from them and each part's own, and the gate the gallery's second phase set: a change to one
  block changes every template that uses it, and nothing else.
- **`scripts/template-scenes.test.mjs`**, in `pnpm test:scripts`: each scene's reference
  pictures, one for each kind of a scene with kinds, are what its code draws, byte for byte, and
  its record says so; each picture is an image labelled with its description in words true in
  every palette, draws from its seed alone, holds still, and paints only with the ids it defines,
  and each scene keeps to arithmetic that prints the same bytes on every engine.
- **`scripts/template-images.test.mjs`**, in `pnpm test:scripts`, over each template and each
  part's folder: every image file has an entry in `image-provenance.json` whose hash matches it,
  every entry names an image the folder has, and every original is an `.svg` or `.svgz`, or a PNG
  exported from a source in `design/` that hasn't changed since, at its size times the scale. A template's code names no URL outside the
  template, wherever it sits, unless `ALLOWED_HOSTS` in `scripts/lib/template-images.mjs` lists
  its host, and even then not one that looks like an image. That list holds the few non-image
  uses the templates need (web fonts, a map embed, credit and social links), each with its
  reason; a new one goes there with its own, once it's checked to load no image. Prose (the
  README, LICENSE) may link anywhere but shows no outside image, no SVG draws anything from
  outside its own file (each `href`, `src` and `url()` points at a `#fragment` of it), and a
  `data:image/` URI fails in any of them.
- **`scripts/template-icons.test.mjs`**, in `pnpm test:scripts`: each icon a template, a part or
  the base names in its code is one Font Awesome Free draws, in the style it asks for. A wrong name
  draws nothing and fails nothing else. The names come from the installed package's stylesheet, and
  the header of `scripts/lib/template-icons.mjs` lists what it reads. A name built at run time isn't
  seen, so look at those on the page.
- **`scripts/template-file-save.test.mjs`**, in `pnpm test:scripts`: the file-save block's
  `saveFile` clicks its link in the page and keeps the file's address a minute, and no other
  template or part sets a link's `download` in its code. So every file a template saves goes
  through the block, and a fix to how files are saved lands in all of them.
- **`scripts/template-icon-text.test.mjs`**, in `pnpm test:scripts`: an `IconText` takes a leading
  icon through `iconProps`, never as an `<Icon>` child, since its children share one span and a
  wrapped line then starts under the icon. Add `display="inline-flex"` and `flexWrap="nowrap"`
  where the words can wrap.
- **`scripts/template-coverage.test.mjs`**, in `pnpm test:scripts`: which bestax components each
  template uses, read from its imports by `scripts/lib/template-imports.mjs`, whose header says
  what counts. `scripts/template-coverage.json` lists the components the gallery uses, and the
  check fails when the gallery stops using one of them, or uses one it doesn't list yet, which
  `pnpm gen` adds. `pnpm gen` never takes a component out, so dropping one on purpose is a hand
  edit of that file, with the reason in the PR. An ordinary template is never held to a share of
  the library. Each value of the Uses facet in `templates/taxonomy.json` carries the rule that
  gives a template that value (`from`), whose keys `scripts/lib/template-imports.mjs` defines and
  checks. `scripts/template-coverage.mjs`'s header lists the other failures, and running it prints
  each template's share and the components no template uses yet, and each template's custom
  pieces beside its components: the blocks and scenes it holds, its composites, its stylesheets
  with the rules in each, and the controls its own code writes by hand. A part marked `internal`
  counts for nothing, so the page viewer every template holds adds no component to any of them.
- **`scripts/skill-examples-typecheck.test.mjs`**: the code of every template's project, and of
  every part's own, compiles under the `vite-ts` template's compiler options against the built
  library. It resolves React and the library from this repo's install, so a project that imports
  another package, other than a stylesheet or an asset, is left to the `tsc -b` its own build
  runs. Template previews runs that build for each template and each part's own project a change
  reaches.
- **`pnpm lint`** lints each template's `src/`, and each part's `src/`, `preview/` and `test/`,
  with `templates/eslint.config.js`: the root rules plus the bestax ESLint plugin, with
  `no-bulma-component-class` at error so no raw Bulma component class ships. It loads the
  plugin's build, so build first.
- Prettier formats the TypeScript and the README with the rest of the repo.
