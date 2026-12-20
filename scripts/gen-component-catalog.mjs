#!/usr/bin/env node
/**
 * Generate the component catalog reference for the bestax-custom-component skill.
 *
 * Source of truth: the hand-written API reference pages under
 * `docs/docs/api/<category>/**.md`. Each page's frontmatter `title:` is the real
 * exported name (e.g. `ConfigProvider`), and the first sentence of its
 * `## Overview` is a curated one-line purpose. Walking these pages keeps the
 * catalog names accurate and in sync with the documented public surface.
 *
 * (We deliberately re-parse the api md rather than reuse docs/build/llms.txt:
 * llms.txt is a gitignored build artifact that requires a full docs build,
 * whereas this must run from source with no build and commit a tracked file.)
 *
 * Completeness guard: after writing, cross-check every package's barrel
 * (`API_PACKAGES`) and FAIL if any exported component lacks an API page — so a
 * new component can't be silently missing from the catalog (which would let an
 * agent reinvent it). The page walk and the guard live in
 * scripts/lib/api-catalog.mjs, shared with gen-mcp-index.mjs, so the two
 * catalogs agree on what counts as documented, and on the pages they leave
 * out (`CATALOG_EXCLUDED_PAGES`).
 *
 * A category whose components come from a package beside the library, the
 * charts and the AI kit, gets a line under its heading with the package to
 * import from and the command that adds it with its peers
 * (`categoryPackages`, `installOf`), since the header's import is the
 * library's (#2454, #2605).
 *
 * Output (committed, names + one-line purpose only — full props stay in the API
 * pages, loaded on demand):
 *   skills/bestax-custom-component/references/component-catalog.md
 *
 * The catalog is intentionally lean (~140 lines) so it can load into an agent's
 * context cheaply. Run via `pnpm gen:catalog`; CI fails if the committed file
 * is stale (regenerate + `git diff --exit-code`). The output MUST be
 * deterministic across machines/Node versions, so sorting is by code point (not
 * locale collation) and parsing tolerates CRLF. Like the other generators, it
 * formats its output with prettier before writing, so the committed bytes are
 * what `format:check` wants.
 */
import { writeFile } from 'node:fs/promises';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

import { docsRoute } from './lib/docs-url.mjs';
import { firstSentence } from './lib/api-page.mjs';
import {
  catalogCategories,
  categoryPackages,
  clipAtClause,
  firstProseLine,
  missingApiPagesMessage,
  missingPackagePages,
  readApiPages,
} from './lib/api-catalog.mjs';
import { LIBRARY, installOf } from './lib/api-packages.mjs';
import { byCodePoint } from './lib/skills.mjs';

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..');
const API_DIR = join(REPO, 'docs', 'docs', 'api');
const OUT = join(
  REPO,
  'skills',
  'bestax-custom-component',
  'references',
  'component-catalog.md'
);
const DOCS_BASE = 'https://bestax.io/docs/api';

/**
 * A page's catalog one-liner: the first sentence of the first prose line
 * after its `## Overview` (or `### Overview`) heading, clipped at a clause.
 */
export function overviewSentence(src) {
  const after = src.split(/^#{2,3}[ \t]+Overview[ \t]*$/m)[1];
  const line = after ? firstProseLine(after) : '';
  return line ? clipAtClause(firstSentence(line)) : '';
}

const code = text => `\`${text}\``;

/**
 * The line under a section whose components come from a package beside the
 * library, from `installOf`: the command that adds the package and the peers
 * an app using the library lacks, what a peer's own peer follows (`react-is`
 * at your `react`'s major), the library release it needs, and where to import
 * from. A peer that follows a major is pinned in the command to the highest
 * one (`react-is@19`), since an unpinned one is the newest, and the line names
 * the others (`react-is@18` with `react` 18).
 */
export function packageLine(pkg) {
  const follows = pkg.install
    .filter(entry => entry.follows)
    .map(
      entry =>
        `${code(entry.name)} at your ${code(entry.follows)}'s major` +
        (entry.majors ?? [])
          .slice(0, -1)
          .map(
            major =>
              `, ${code(`${entry.name}@${major}`)} with ` +
              `${code(entry.follows)} ${major}`
          )
          .join('')
    );
  const spec = entry =>
    entry.majors?.length ? `${entry.name}@${entry.majors.at(-1)}` : entry.name;
  const library = pkg.needs.find(need => need.name === LIBRARY.name);
  return (
    `From ${code(pkg.name)}, a package of its own: install it with ` +
    code(`npm install ${pkg.install.map(spec).join(' ')}`) +
    (follows.length ? ` (${follows.join(', ')})` : '') +
    (library ? `, beside ${code(library.name)} ${library.range}` : '') +
    `, and import from ${code(pkg.name)}.`
  );
}

/** The opening paragraph of a catalog of the library alone. */
const INTRO = `Every **documented** component of \`@allxsmith/bestax-bulma\`, so you **don't
reinvent one that already exists**. Import everything from the package root
(\`@allxsmith/bestax-bulma\`). Scan this list first; if a component fits, use it
instead of hand-writing markup.`;

/** `a`, `a and b`, `a, b and c`. */
const inWords = items =>
  items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

/** The opening paragraph of a catalog of the library and `packages` beside it. */
const intro = packages => `Every **documented** component of
${inWords(packages.map(code))}, so you
**don't reinvent one that already exists**. Import each from its package's root:
\`@allxsmith/bestax-bulma\`, unless its section names another package. Scan this
list first; if a component fits, use it instead of hand-writing markup.`;

/**
 * The catalog markdown for `categories` (from readApiPages), before
 * formatting, and how many components it lists. `beside` maps the dir of a
 * category whose components come from a package beside the library to that
 * package's `installOf`. Pure, so the tests can drive it with fixtures.
 */
export function renderCatalog(categories, beside = new Map()) {
  const sections = [];
  let total = 0;
  const packages = [LIBRARY.name];

  for (const { dir, label, pages } of categories) {
    const rows = pages.map(({ src, fm, slug }) => ({
      title: fm.title,
      purpose: overviewSentence(src),
      slug,
    }));
    rows.sort((a, b) => byCodePoint(a.title, b.title));
    if (!rows.length) continue;
    total += rows.length;
    const lines = rows.map(
      r =>
        `- [${r.title}](${DOCS_BASE}/${docsRoute(r.slug)})` +
        (r.purpose ? ` — ${r.purpose}` : '')
    );
    const pkg = beside.get(dir);
    if (pkg && !packages.includes(pkg.name)) packages.push(pkg.name);
    sections.push(
      `## ${label}\n\n` +
        (pkg ? `${packageLine(pkg)}\n\n` : '') +
        lines.join('\n')
    );
  }
  const others = packages.length > 1;

  const markdown = `<!-- GENERATED by scripts/gen-component-catalog.mjs — do not edit by hand. -->
<!-- Regenerate with \`pnpm gen:catalog\`. Source: docs/docs/api/**. -->

# Component catalog

${others ? intro(packages) : INTRO}

- **Full props are not listed here** (that would be too large to keep in context).
  Follow a component's link for its complete prop table, or see the per-skill
  references. Value unions (\`size\`, \`color\`, variants) differ per component —
  never reuse one by analogy (\`Tag size\` is \`normal|medium|large\`; \`Button\`
  adds \`small\`): the bestax-theming skill's
  \`references/themeable-components.md\` lists them verbatim. The installed
  types are at \`node_modules/@allxsmith/bestax-bulma/dist/types/\` (the
  symlink resolves under pnpm's isolated linker — go straight there, no
  \`find\` hunt), and when a \`.d.ts\` shows an opaque alias (\`size?: TagSize\`),
  grep the alias name in that same file for the literals instead of guessing.
  Top-level components accept the shared Bulma **helper props**
  (\`m\`/\`p\` spacing, \`textColor\`/\`bgColor\`, \`textAlign\`, \`display\`, flex, …) —
  documented once in \`references/api.md\` — with rare exceptions (\`Skeleton\`).
- **Compound components** expose sub-parts via dot access (e.g. \`Card.Header\`,
  \`Navbar.Item\`, \`Tabs.Tab\`, \`Hero.Body\`, \`Columns.Column\`, \`Table.Tr\`) and as
  named exports of the same component (\`CardHeader\`, \`NavbarItem\`). A Next.js
  Server Component imports the named export: the dotted name is \`undefined\`
  there (https://bestax.io/docs/guides/getting-started/react-setups#nextjs-specific).
  See the component's linked page for the full set. Sub-parts do **not** all take helper
  props: the \`Card.*\`, \`Table.*\`, \`Menu.*\`, and \`Hero.*\` families do (most
  \`Navbar.*\` too), but \`Modal.*\`, \`Tabs.*\`, and \`Message.*\` sub-parts take none —
  just \`className\`, HTML attributes, and their own few (\`Tabs.Tab\` requires
  \`index\` and has built-in \`icon\`/\`disabled\` props). Put helper props on the
  parent or on an element inside (\`Span\`, \`Paragraph\`, …) instead.
- **Composing these into your own reusable component?** Use the spine in this
  skill's \`SKILL.md\`: extend \`BulmaClassesProps\`, run your props through
  \`useBulmaClasses\`, merge its \`bulmaHelperClasses\` into \`className\`, and spread
  the \`rest\` it returns — so it takes the same helper props as the library
  components.
- Raw \`*Base\` form exports (\`InputBase\`, \`SelectBase\`, \`TextAreaBase\`, …) are
  escape-hatch variants of the convenience wrappers above them; see the Form docs.

${total} documented components. Generated from the API docs — every exported
component is guaranteed to appear (the generator fails if one lacks an API page).

${sections.join('\n\n')}
`;
  return { markdown, total };
}

/**
 * The catalog as it is committed, formatted through prettier, with the
 * exported components that have no API page. Category dirs come in display
 * order, each with its titled pages, and the guard reads the same list, so a
 * page it counts as documented is a page the catalog lists, unless it is one
 * of the pages the catalog leaves out (CATALOG_EXCLUDED_PAGES).
 */
export async function build() {
  const categories = await readApiPages(API_DIR);
  const listed = catalogCategories(categories);
  const packageOf = await categoryPackages();
  const beside = new Map();
  for (const { dir } of listed) {
    const pkg = packageOf.get(dir);
    if (pkg && pkg !== LIBRARY) beside.set(dir, await installOf(pkg));
  }
  const { markdown, total } = renderCatalog(listed, beside);
  const prettier = require('prettier');
  const text = await prettier.format(markdown, {
    ...(await prettier.resolveConfig(OUT)),
    filepath: OUT,
  });
  const missing = await missingPackagePages(categories);
  return { text, total, missing };
}

export async function main() {
  const { text, total, missing } = await build();
  await writeFile(OUT, text);
  process.stdout.write(`Wrote ${relative(REPO, OUT)} (${total} components)\n`);

  // Completeness guard: every exported component must have an API page.
  // Runs after writing so the failure names what to fix.
  if (missing.length) {
    console.error(missingApiPagesMessage(missing, 'the catalog'));
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
