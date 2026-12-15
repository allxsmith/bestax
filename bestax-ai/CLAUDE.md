# bestax-ai: `@allxsmith/bestax-ai`

Components for building AI app interfaces with bestax-bulma: chat, a streaming markdown renderer, a
chat hook with its provider adapters, and the views that show what an agent is doing. #2459 holds
the plan, the decisions and the order. Rollup builds ESM (one file per module) + CJS + types, and
the kit's stylesheets (see Styles below), into `dist/`, reusing bulma-ui's build helpers (see
`rollup.config.js`).

## Layout

- `src/ai/`: one component per module, with its story (`<Name>.stories.tsx`) beside it and its
  tests in `__tests__/`. The API docs generator files a module's page under the folder it sits in,
  so a component here is documented in `docs/docs/api/ai/`.
- `src/ai/useChat.ts` and `src/ai/useConvos.ts`: the data layer's hooks. Their pages,
  `docs/docs/api/ai/usechat.md` and `useconvos.md`, are written by hand, as the helper hooks' are,
  and listed in `GENERATED_EXEMPT` (`scripts/lib/api-sources.mjs`).
- `src/ai/chat/`: what the hooks build on. The adapters (`anthropic.ts`, `openai.ts`, `aiSdk.ts`,
  `text.ts`) are each a request builder and a parser for one wire format, over the shared SSE
  framing in `sse.ts`, written to the HTML standard's event-stream rules; `request.ts` fetches and
  reads, `reply.ts` applies a stream's updates to a message, `tree.ts` reads branches, and
  `scripted.ts` streams a script with no server. Their tests' wire fixtures
  (`chat/__tests__/fixtures.ts`) are written by hand from each provider's documented format.
- `src/internal/`: what the components share and the package doesn't export. `markdown/` is
  Markdown's parser: the block phase (`blocks.ts`), the inline phase (`inlines.ts`), the tree they
  build (`ast.ts`), the streaming cache that keeps finished blocks (`stream.ts`) and the check every
  address passes before it renders (`urls.ts`).
- `src/scss/`: the kit's stylesheet, its entry points and each component's partial (see Styles).
- `src/index.ts`: the public API.
- `src/__tests__/manifest.test.ts`: holds `package.json` to the no-dependencies rule below.
- `conformance/`: the CommonMark conformance check, `pnpm --filter @allxsmith/bestax-ai run
test:conformance`. It downloads the spec's examples, which are CC BY-SA, at a pinned version
  checked by its SHA-256, so they're never committed, and holds the parser to the ratchet in
  `commonmark.json`: an example that passes must keep passing, and one it differs on is listed
  with the reason. A failure prints the example's number and link, never its text. CI runs it in
  the test leg that runs this package's suite.

A component is the same artifacts as a bulma-ui component: the component, its tests, its story, its
API page in `docs/docs/api/ai/`, its pill on the homepage's AI kit card
in `docs/src/data/componentCategories.js` (`check:conformance` fails while its page has no pill on
the homepage), and its export. Then `pnpm gen` writes the page's overview, import and props regions
from the TSDoc, as it does for bulma-ui, and carries every page in `docs/docs/api/ai/` into
bestax-mcp's index and the skill catalog, each under the AI kit's own package, so a change to a page
or its TSDoc commits what `pnpm gen` rewrites there too. `docs/docs/api/ai/overview.md` is written
by hand and holds the AI category's place in the API sidebar, which Docusaurus draws only around a
page. It documents no export, so neither catalog lists it (`CATALOG_EXCLUDED_PAGES` in
`scripts/lib/api-catalog.mjs`).

## The chat engine's two rules

`useChat`'s engine (`ChatEngine` in `src/ai/useChat.ts`) runs the app's code at many points: every
commit runs `onMessagesChange`, and `onFinish`, `onError`, `needsApproval`, `body`, `upload`,
`generateId`, a tool's `execute`, the adapter's `buildRequest`, fetch and parser, and the abort
listeners on every signal the engine hands out are the app's too. Any of them can stop the chat,
start a turn, replace the history or throw. Two rules hold wherever one runs:

- **Re-entry.** The step notes the epoch before the app's code and checks it after (`owns`, `holds`,
  or what `commit` returns). Once it's changed, the step does nothing more: no other callback, no id
  and no registration. Code that changes the history without taking the conversation leaves the
  epoch as it was, so a reply or question the step found before the code is found again after it,
  and a request is built from the list as it stands once the app's code before it (the turn's
  commit, `body`) has run, from the reply's own path. The adapter's `buildRequest` runs there too,
  and one that changes the history without taking the conversation builds again, once, on the
  history as it then stands. The question is checked after every build, the last one too: a bounded
  repeat around the app's code checks after its last run as after the others. A `setMessages`
  function that changes the history runs again the same way, and one that changes it on that run too
  throws, rather than undo that change with what it returns. A turn whose reply no longer answers
  the question it began with by then, because that code dropped the question or moved the reply off
  it, sends nothing and ends as stopped, the way a history change ends a turn. A reply with no
  question before it as its turn begins, such as a greeting the app opens with, had none to lose and
  goes on. The reply in flight is the engine's to write, but its `metadata` and its place in the
  tree (`parentId`) are the app's: a history the app sets, through `setMessages` or the messages it
  passes, sets them on the engine's copy, and settling takes them from there. `ids` makes a step's
  ids one at a time on that rule, all of them before anything shows as sent. The runner checks the
  signal before each try of the fetch and once it answers, after making the parser and before each
  call of it, all of which can be the app's, and reports a stop as one wherever it lands, an error
  response's body included, except that a fetch of the app's that stopped the request and then threw
  as it was called has its own error go on. A stop (`halt`), every new turn (`begin`) and a history
  change that drops or settles a reply something works on each take a new epoch.
- **Throw.** The step makes its own changes before it runs the app's code: the list, the status,
  what's registered and the calls it gives up on. So an error the code throws goes on to the step's
  caller with nothing of the engine's left undone. Whatever the step stops is taken out of the
  engine first and told last, in a `finally` (`halt`, and what `reconcile` returns to its caller).
  `launch` registers a turn before its commit, so a stop the commit's callback makes finds it, and
  fails that turn when the callback throws. Up to the request, `dispatch` runs synchronously and
  ends a turn outside any `try`, so an error the commit ending it throws reaches the action that
  started it. Code of the app's that took the conversation and then threw has had its reply settled
  by that, and its error goes on rather than failing a turn nobody holds. A tool's result goes on or
  ends its reply even when the commit that records it throws, when the id for the reply's next step
  throws (the reply fails with the result in), when telling the app about the stop of a reply it
  replaces throws, or when the app's code takes the conversation before it can go on (a call whose
  tool ran gets its result and the reply ends as stopped), so no reply is left waiting on nothing,
  and no call shows a tool running that isn't. A reply set aside like this, or failed, while another
  call in it still waits, waits on that call instead, and goes on once it's answered: a reply that
  ends, stopped or failed, holds no call that still looks answerable, since `halt` and settling give
  those up. A status a step sets for a reply that isn't the one in flight goes through `rest`, which
  leaves a request or upload in flight its own. Work the engine starts by itself, a tool's result
  going on or a frame of the stream, has no caller, so an error there is left unhandled, after the
  engine's own changes are made.

`addToolOutput` tells the tool it replaces before recording the output, then finds the call again.
The options a render passes reach the engine from an insertion effect, so only a render that commits
is ever seen, and before any layout effect of the tree.

A new step that runs the app's code follows both rules, and gets a row in the table in
`src/ai/__tests__/useChat.test.tsx` ("the app's code, wherever the engine runs it"). The table runs
each site re-entering with `send`, re-entering with `stop`, replacing the history, changing it
without settling anything (so the epoch stays), dropping the questions and keeping every reply, and
throwing, then checks that each reply still arriving has its own request open, that the status
agrees with what's in flight (`awaiting-action` only with nothing in flight), that a reply waiting
has a call to wait on, that a call shown running has its own tool running for it, that a reply that
ended holds no call still waiting, that `onFinish` gets the reply as the history holds it, that no
request goes out without the question its reply had as its turn began (or, for a reply with none,
such as a greeting, without the reply), that a throw ends up where the row says, that a change that
kept the epoch survives in the history and in every request after it, that no callback runs after a
stop, and that a final stop leaves nothing running. Below it, a seeded fuzz runs each site under
history changes that can keep the epoch, one at a time and in pairs, with the same checks plus one:
what the app's change made of the history holds unless the engine had to end a turn over it. It runs
each change once more with the commit that ends a turn throwing, and checks that the error reaches
the action. It also runs two misbehaviors on each site, a different one on its first call and on its
next (from touching, dropping the questions, moving the replies off them, stopping and throwing), so
a site the engine calls more than once in a step is checked after each call; a throw on the later
call must land as itself, at the caller or as the failure of the chat, a reply or a tool call. The
tool rows run again with a second call in their reply that still waits, where the row's site is
reached all the same. A new kind of history change an app can make gets a mutation there, and a new
shape of history, like the greeting rows, gets rows.

## No runtime dependencies

The package installs nothing of its own, by design. React, React DOM and bestax-bulma are peers,
the app's own copies, and the markdown renderer and the chat hook are written here rather than
pulled in. `src/__tests__/manifest.test.ts` fails on a `dependencies` or `optionalDependencies`
entry, and on a peer beyond React, React DOM and bestax-bulma, and the build fails on an import of
anything but the peers and their subpaths (`onwarn` in `rollup.config.js`). A piece that seems to
need a library is a question for its issue before it is a dependency.

## It builds on bestax-bulma

- Compose bestax-bulma's exported components and hooks rather than writing new ones: `TextArea`
  for the composer, `Collapse` for a disclosure. A piece that isn't specific to AI goes in
  bestax-bulma, as `TextArea`'s autosize and `CodeBlock` did, and so does a helper of bestax-bulma's
  that this package needs and the library does not export yet.
- Names follow bulma-ui's "Naming and reuse" rules (`bulma-ui/CLAUDE.md`): `open` / `defaultOpen` /
  `onOpenChange`, `value` / `defaultValue` / `onChange`, `x` / `defaultX` / `onXChange` for other
  state, `is*` and `has*` named after a Bulma or bestax modifier class, `show*` for showing text,
  Bulma's color names, `classPrefix` through `usePrefixedClassNames`, and anything locale-aware
  reads `LocaleProvider`. Text a reader sees is English by default and the app can replace it: a
  component takes it in a prop, as bulma-ui's pickers take `labels`, and a hook's errors carry a
  stable `code` (`ChatError`) for the app to word, with the English `message` as the default.
  `Message` and `Notification` are already Bulma's names, so the chat ones take others.
- Class names, Sass variables and CSS variables follow `bulma-ui/src/scss/CLAUDE.md`, and the
  styles go in this package's stylesheet (below).
- TSDoc is the docs source, as in bulma-ui: a reader-facing summary on the component and a `/** */`
  on every props member. A caveat that would surprise a caller goes in the prop's TSDoc.
- Peers on bestax-bulma are written as a range by hand, not `workspace:`, so raise the floor in the
  same change that starts using a newer bestax-bulma export.

## Styles

The kit ships a stylesheet of its own, and nothing of it goes into bestax-bulma's CSS (#2459's
"Styles" decision), so an app that doesn't use the kit downloads none of it.

- `src/scss/bestax-ai.scss` builds `dist/bestax-ai.css`, exported as
  `@allxsmith/bestax-ai/bestax-ai.css`, which an app loads after bestax-bulma's stylesheet. It holds
  none of Bulma. `src/scss/versions/bestax-ai-prefixed.scss` sets Bulma's `$class-prefix` to
  `bestax-` and builds `versions/bestax-ai-prefixed.css`, for an app with `classPrefix="bestax-"`
  beside bestax-bulma's prefixed build. The Sass ships as `@allxsmith/bestax-ai/scss` and
  `scss/*`. `STYLESHEETS` in `rollup.config.js` lists the builds, which go through bulma-ui's
  `stylesheetBuild`, so they're built the way bestax-bulma's are.
- A component that draws something of its own gets a partial in `src/scss/ai/`, named as
  bestax-bulma names its partials (`_codeblock.scss` for `CodeBlock`), and a `@use` in
  `src/scss/ai/_index.scss`: a partial left off that list ships nothing. It follows the pattern in
  `bulma-ui/src/scss/CLAUDE.md`, `_collapse.scss` included: the classes are the component's name
  in kebab case and its parts after it (`code-block`, `code-block-header`), each one written
  `.#{iv.$class-prefix}…`; every value comes from a Bulma token through `cv.getVar()`; and every
  themable value is registered on the component's root class. Nothing goes on `:root`.
- A partial loads bestax-bulma's Sass by its package path, as an app's Sass does:
  `@use '@allxsmith/bestax-bulma/scss/mixins-only' as *;` for `extras-focus-outline` and the
  rest. Vite and webpack resolve that path through bestax-bulma's exports, and the build maps it to
  the file (`libraryScss` in `rollup.config.js`). `mixins-only` writes no CSS, so the kit's
  stylesheet carries no copy of bestax-bulma's keyframes, which `bestax.css` already has and which
  an older kit's copy would override under the same names. `mixins` writes them, so a partial
  doesn't load it, and a mixin that runs one, such as `extras-loading-animation`, finds it in
  bestax-bulma's stylesheet. Bulma loads as `bulma/sass/…`: a dev dependency here, for the build,
  and an app that builds the kit's Sass lists `bulma` itself.
- The docs' live previews load the stylesheet after `bestax.css`, and the prefixed build in an
  example that imports it (`docs/src/components/ShadowPreview/shadowStyles.js`). Storybook loads
  both after the library's (`bulma-ui/.storybook/preview.ts`).
- A docs example's StackBlitz and CodeSandbox load the stylesheet when the example uses an export
  that draws with it: any export but those `needsNoStylesheet` lists in
  `docs/src/theme/CodeBlock/sandbox/packages.mjs`. A new export that draws nothing with it, such
  as a hook or an adapter, goes on that list. CodeSandbox imports the stylesheet from the package
  as well, so it stays ASCII, or Sass writes a byte-order mark CodeSandbox keeps, and has no
  `url()`, which CodeSandbox doesn't rewrite (`ChatEntry.styles.test.tsx` holds both).
- `scripts/bestax-ai-stylesheet.test.mjs` holds the exports map, the tarball and `sideEffects` to
  the builds, and checks that the prefixed build is the plain one with every class prefixed, on the
  built sheets, on a fixture partial run through the same build, and on each partial in
  `src/scss/ai` built alone, so a class left without the prefix names its partial. It also checks
  that each built sheet keeps the keyframes the kit's partials write and has none of bestax-bulma's
  stylesheet's.
- The tools that read bestax-bulma's partials read these too: `PARTIAL_FOLDERS` in
  `scripts/lib/scss-partials.mjs` lists `src/scss/ai` beside bestax-bulma's folders, and each tool
  reports a partial by its path from the repo (`bestax-ai/src/scss/ai/_filecard.scss`). So a
  partial here passes when it does what one of bestax-bulma's does:
  - Run `pnpm gen:api-sources`, then `pnpm gen`. The first claims the partial for the component
    whose root class it registers its variables on, in `SCSS_SOURCES`, and the second writes that
    component's CSS & Sass Variables section and its variables in the MCP index. `pnpm gen` doesn't
    run the first, and without it the entry stays `[]` and the section never appears.
  - `check:conformance --only=scss-conformance`: the partial is `@use`d in
    `src/scss/ai/_index.scss`, every top-level class is written `.#{iv.$class-prefix}…`, no
    declaration holds a literal color, a variable it reads whose name starts with the file's is
    registered in it unless Bulma registers it, and every variable it registers reaches its
    component's API page and the MCP index (the orphan rule, which reads the MCP data). The file's
    name counts with or without hyphens between its words, so `_filecard.scss` owns
    `file-card-*`. A variable it reads under any other name isn't checked, so one that is the
    partial's own, such as a second component's it styles, is registered there all the same.
  - `check:conformance --only=skills-sync`: each variable it registers is named in the theming
    skill's `references/css-variables.md`, and a component with a color modifier class of its own
    (`is-${color}`) is named in `references/themeable-components.md`. The check reads names only,
    so where they go is for review: the variables under their component in "AI kit component
    variables", and the component's row in the table, naming `@allxsmith/bestax-ai` in its notes,
    since that file's intro says the rest import from bestax-bulma.
- `Markdown` keeps its two inline rules, so it renders the same without the stylesheet.

## Model output renders as React elements, never HTML

Whatever a model writes is untrusted: a prompt injection can put anything in a reply. It reaches
the page only as React elements and text. Nothing here uses `dangerouslySetInnerHTML`, `innerHTML`
or another way of handing a string to the HTML parser, raw HTML inside a reply renders as text, and
a URL from a reply is checked before it becomes a link's `href` or an image's `src`.

## Other libraries

The AI kit's research reads other libraries more than most work here does. The repo-wide rule is
"Other libraries: what ships is ours; copy elsewhere only with a license and a credit" in the
root `CLAUDE.md`. Learn from any library. What `src/` builds ships (its `__tests__` folders and
stories don't), so copying into it needs the maintainer's approval first: ask, don't decide. A
test may copy public-domain, CC0 or permissively licensed code, credited where it's used, and
copyleft and unlicensed code stay out. Every copy is named in its commit message and in the PR,
and paid, commercial or unlicensed source is never opened.

A PR in this package says what it drew on and what it copied, in its body under an "Origin and
references" heading. In review, a PR without that section is a finding, and so is code that looks
copied without its credit or, in shipped code, without the maintainer's approval.

## Tests and stories

- Vitest + Testing Library on jsdom. Coverage threshold: 95% on every metric, as bestax-charts
  holds. The suite runs offline. `test:conformance` downloads the spec's examples, so it's a
  script of its own, outside the coverage run.
- jsdom has no web streams, so `vitest.setup.ts` makes Node's `ReadableStream`, the one its
  `Response` reads, the global one. The chat tests stream replies through real `Response`s, made
  with `createScriptedResponse`, rather than mocking the reader.
- A wire format change gets a fixture written from the provider's docs, and the byte-split tests
  (every split of each fixture gives the reply one chunk gives) cover it once it's in their lists.
- Markdown's parser cases are written for bestax. Don't copy the CommonMark or GFM spec's prose or
  examples into a test: they're CC BY-SA, and the conformance check covers them.
- A suite that imports `@allxsmith/bestax-bulma` reads its BUILD, so build it first
  (`pnpm --filter @allxsmith/bestax-bulma run build`); turbo orders that for `pnpm all`.
- Stories live here and are built by bulma-ui's Storybook (`bulma-ui/.storybook/main.ts` globs this
  package and points `@allxsmith/bestax-bulma` at bulma-ui's source), titled `AI/<Name>`. The same
  story checks apply: `tags: ['autodocs']`, a `description` on every argType, no inline
  `style={{}}`, and every story passes axe.
- Tests run on React 18 and 19, in CI's React compatibility legs.

## Releases

Independent semantic-release keyed off the `bestax-ai` commit scope (`release.config.js`, tag
`@allxsmith/bestax-ai@x.y.z`), published with `pnpm publish` like every package here. The first
release comes with the first `feat(bestax-ai)` commit. Until a tag exists, semantic-release reads
the whole history of main, so the config's catch-alls, which come before its own rules on purpose,
keep any other commit there from releasing it (`scripts/release-rules-ai.test.mjs`), and its release
notes, which the CHANGELOG and the GitHub release carry, list only commits scoped `bestax-ai`
(`scripts/release-notes.test.mjs`).
