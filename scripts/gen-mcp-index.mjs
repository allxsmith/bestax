#!/usr/bin/env node
/**
 * Generate the data index the bestax MCP server serves.
 *
 * Same sources as the API reference, read the same way — this generator adds no
 * new extraction, it re-renders what `gen-api-docs.mjs` already derives into a
 * shape an MCP client can query:
 *
 *   props / types / defaults   props-extract.mjs, in `markdown: false` mode
 *   CSS + Sass variables       scss-vars.mjs, over the SCSS_SOURCES map
 *   usage examples             the hand-written ```tsx live blocks under ## Usage
 *   accessibility / related    the hand-written sections of the same page
 *   skills                     the skills/ directory, read (never listed)
 *
 * Output, all committed so the diff is reviewable and CI can gate staleness:
 *
 *   bestax-mcp/data/catalog.json          every component, one line each
 *   bestax-mcp/data/components/<Name>.json  one per documented component
 *   bestax-mcp/data/skills.json           skill manifest (bodies are synced at
 *                                         build time, see bestax-mcp/scripts)
 *   bestax-mcp/data/bulma-classes.json    the bestax-migrate bulma-classes
 *                                         table, for lookup_bulma_classes, with
 *                                         Bulma v1's own class names
 *
 * Split three ways on purpose: a stdio server pays the parse cost on every
 * client launch, so startup reads only the catalog and pulls a component file
 * when a tool actually asks for one.
 *
 * Design contract, inherited from gen-component-catalog.mjs: plain node, no
 * build step, deterministic output (code-point sort — never localeCompare,
 * whose ICU differences would flake the CI diff), CRLF tolerated. Like
 * gen-api-docs.mjs it READS node_modules/bulma for the stock SCSS, so
 * `pnpm install` must have run.
 *
 * Completeness guard: cross-checks every package's barrel (`API_PACKAGES`) and
 * FAILS if an exported component has no API page — a component an agent cannot
 * look up is a component it will reinvent. The index itself leaves out the
 * pages in `CATALOG_EXCLUDED_PAGES` (scripts/lib/api-catalog.mjs).
 *
 * It documents the library and the packages beside it, the charts and the AI
 * kit. Each record names its own package, which its import line imports from,
 * a hook's page as much as a component's, and the catalog says what an app
 * adds to use each package (`installOf`). Only the library's version is
 * stamped (`generatedFrom`): the release job restamps the index before some
 * of the packages beside it release, so a version of theirs here could be one
 * release behind on main (bestax-mcp/CLAUDE.md).
 *
 * Regenerate with `pnpm gen:mcp` (or `pnpm gen`, which runs all three).
 */
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, dirname, extname, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

import {
  frontmatter,
  sectionSpans,
  sectionBody,
  firstSentence,
  fenceMask,
} from './lib/api-page.mjs';
import {
  assertSkillsVetted,
  byCodePoint,
  failureText,
  readSkillNames,
  skillFiles,
  skillSlug,
} from './lib/skills.mjs';
import {
  CATALOG_EXCLUDED_PAGES,
  catalogCategories,
  categoryPackages,
  clipAtWord,
  firstProseLine,
  mdFiles,
  missingApiPagesMessage,
  missingPackagePages,
  readApiPages,
} from './lib/api-catalog.mjs';
import { docsRoute } from './lib/docs-url.mjs';
import { API_PACKAGES, LIBRARY, installOf } from './lib/api-packages.mjs';
import {
  SITE_IMAGES_NOTE,
  hasSiteImages,
  noteSiteImagesInFences,
} from '../docs/src/theme/CodeBlock/sandbox/site-images.mjs';
import {
  barrelExports,
  exportedModules,
  extractComponent,
  extractHelperProps,
  varRootCandidates,
} from './lib/props-extract.mjs';
import { componentVars } from './lib/scss-vars.mjs';
import {
  SCSS_SOURCES,
  IMPORT_COMPANIONS,
  GENERATED_EXEMPT,
  RENDERS_ELEMENT_OF,
} from './lib/api-sources.mjs';

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..');
const API_DIR = join(REPO, 'docs', 'docs', 'api');
const SKILLS_DIR = join(REPO, 'skills');
const OUT_DIR = join(REPO, 'bestax-mcp', 'data');
const CLASS_MAP = join(
  REPO,
  'bestax-migrate',
  'src',
  'sources',
  'bulma-classes',
  'class-map.ts'
);
/**
 * The walk bestax-migrate's vocabulary test reads Bulma's stylesheet with,
 * which the index's class names come from too, so the two cannot disagree
 * about which classes Bulma 1 has.
 */
const STYLESHEET_READER = join(
  REPO,
  'bestax-migrate',
  'e2e',
  'support',
  'bulma-stylesheet.ts'
);
/**
 * Where bestax-mcp's `get_helper_props` splits a guide into the sections it
 * serves, outside fenced code, so the notes this adds land where it serves
 * them (#2243).
 */
const { sections } = await importStripped(
  join(REPO, 'bestax-mcp', 'src', 'fences.ts')
);

/**
 * The library, whose version the index is stamped with, and whose stylesheet
 * `ownClasses` reads.
 */
const PACKAGE = LIBRARY.name;
/** A name a page can document as a component: an exported identifier, capitalised. */
const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]*$/;
const DOCS_BASE = 'https://bestax.io/docs';
/**
 * The page that documents the helper props, whose record carries them as rows
 * (`helperProps`). The server names the same page for `get_helper_props`
 * (`HELPER_PROPS_PAGE` in bestax-mcp's `format.ts`), and its tests fail on a
 * record without them, so a retitled page cannot drop them quietly.
 */
const HELPER_PROPS_PAGE = 'useBulmaClasses';

/**
 * Bumped when the shape below changes incompatibly. The server refuses an index
 * it does not understand rather than silently serving half a field — the two
 * ship in the same tarball, so a mismatch means a broken build, not a user
 * running something old.
 *
 * 2: `cssVarIndex` maps a variable to every component that declares it, its
 * owner first, rather than to one name (#964).
 * 3: a bulma-classes root carries `classNameSince`, the release from which
 * its component keeps its own class beside a `className`, in place of
 * `classNameReplaces` (#2178).
 */
const SCHEMA_VERSION = 3;

const collapse = s =>
  String(s ?? '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * A page's catalog one-liner: the frontmatter description, or else the first
 * prose line of its `## Overview` section, cut to its first sentence and
 * clipped at a word.
 */
function purposeOf(fm, sections, lines) {
  const overview = sections.find(s => /^Overview$/i.test(s.heading));
  const text =
    collapse(fm.description) ||
    firstProseLine(overview ? sectionBody(lines, overview) : '');
  return text ? clipAtWord(firstSentence(text)) : '';
}

/**
 * The hand-written ```tsx live blocks under `## Usage`, each tagged with the
 * `###` subheading it sits under, and the `####` inside that, when it sits
 * under one (`Several Items in View › Spacing between items`).
 *
 * These are the library's only curated examples — 897 of them, every one
 * executed by react-live on the docs site, so they are known to compile against
 * the current API. Storybook has more, but nothing extracts them yet.
 */
function usageExamples(lines, section) {
  if (!section) return [];
  const out = [];
  let heading = null;
  /** The `###` the current heading is under, which a `####` title starts with. */
  let section3 = null;
  let fence = null;
  let buf = [];
  for (const raw of lines.slice(section.start + 1, section.end)) {
    const open = raw.match(/^(\s*)(`{3,}|~{3,})\s*(.*)$/);
    if (fence) {
      // Only a fence of the same kind and at least the same length closes.
      if (open && open[2][0] === fence.char && open[2].length >= fence.len) {
        out.push({ title: heading ?? 'Usage', code: buf.join('\n') });
        fence = null;
        buf = [];
        continue;
      }
      buf.push(raw);
      continue;
    }
    if (open) {
      const lang = open[3].trim().split(/\s+/)[0];
      // `tsx live`, `tsx`, `jsx` — but not `bash`/`scss` install snippets.
      if (/^(tsx|jsx)$/.test(lang)) {
        fence = { char: open[2][0], len: open[2].length };
        buf = [];
      }
      continue;
    }
    // A `####` under the `###` names its examples too, after it: three of
    // Carousel's sat under one title, "Several Items in View" (#1236).
    const h = raw.match(/^(###|####)[ \t]+(.+?)[ \t]*$/);
    if (h?.[1] === '###') {
      section3 = h[2];
      heading = section3;
    } else if (h) {
      heading = section3 ? `${section3} › ${h[2]}` : h[2];
    }
  }
  return out;
}

/**
 * Component names linked from `## Related Components`, resolved via the page
 * index. A link to a page the index leaves out (`CATALOG_EXCLUDED_PAGES`, the
 * AI kit's overview) names nothing an answer could hand on, so it is skipped.
 */
export function relatedComponents(lines, section, pageByPath, relPath) {
  if (!section) return [];
  const dir = relPath.split('/').slice(0, -1);
  const names = new Set();
  for (const m of sectionBody(lines, section).matchAll(
    /\[([^\]]+)\]\(([^)]+?\.md)\)/g
  )) {
    // Resolve the relative target against this page's directory, so the name
    // comes from the target page's frontmatter rather than the link text (which
    // is sometimes pluralised or lower-cased).
    const parts = [...dir];
    for (const seg of m[2].split('/')) {
      if (seg === '.' || seg === '') continue;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    }
    const target = parts.join('/');
    if (CATALOG_EXCLUDED_PAGES.has(target)) continue;
    const title = pageByPath.get(target);
    const name = title ?? m[1].replace(/[`*]/g, '').trim();
    if (name) names.add(name);
  }
  return [...names].sort(byCodePoint);
}

/**
 * The import a page written as prose shows under `## Import`: its first code
 * block, when that block imports from `pkg`, the package of the page's
 * category (the library's for `helpers/`, the AI kit's for `useChat`).
 *
 * Built from the title instead, the constants page printed
 * `import { Valid value constants } from …`, which is not code (#935), and the
 * pages that pair a component with its hooks (`ConfigProvider, useConfig`) lost
 * the hooks. The title stands in only when it is an identifier, and a page with
 * neither stops the build rather than ship an import that cannot compile.
 *
 * A block that imports from another package the index documents stops the
 * build too: the page and its category disagree on where it comes from, and
 * the title's import from `pkg` would be made up.
 */
export function helperImport(name, lines, section, relPath, pkg = PACKAGE) {
  const body = section ? sectionBody(lines, section) : '';
  const block = body.match(
    /^(`{3,}|~{3,})[ \t]*[jt]sx?\b[^\n]*\n([\s\S]*?)\n\1/m
  );
  const code = block?.[2].trim();
  if (code && code.includes(`from '${pkg}'`)) return code;
  const other = API_PACKAGES.find(
    p => p.name !== pkg && code?.includes(`from '${p.name}'`)
  );
  if (other) {
    throw new Error(
      `[gen-mcp-index] ${relPath}: its ## Import block imports from ` +
        `${other.name}, and the index takes the page's category as ${pkg}'s. ` +
        `Move the page to the folder of the package that exports it, or the ` +
        `module to the folder its page sits in.`
    );
  }
  if (/^[A-Za-z_$][\w$]*$/.test(name)) {
    return `import { ${name} } from '${pkg}';`;
  }
  throw new Error(
    `[gen-mcp-index] ${relPath}: "${name}" is not an identifier, and the page ` +
      `has no ## Import code block importing from ${pkg} to show instead.`
  );
}

/** The Storybook deep link a page offers under `## Additional Resources`. */
function storybookLink(lines, section) {
  if (!section) return null;
  const m = sectionBody(lines, section).match(
    /https:\/\/bestax\.io\/storybook\/\?path=[^\s)]+/
  );
  return m ? m[0] : null;
}

let bulmaRoot = null;
function bulmaSassPath(rel) {
  if (!bulmaRoot) {
    try {
      bulmaRoot = dirname(require.resolve('bulma/package.json'));
    } catch {
      throw new Error(
        'Cannot resolve the `bulma` package. CSS/Sass variables are parsed from ' +
          'its SCSS source, so run `pnpm install --frozen-lockfile` before ' +
          '`pnpm gen:mcp`.'
      );
    }
  }
  const full = join(bulmaRoot, rel);
  if (!existsSync(full)) {
    throw new Error(
      `${rel} does not exist in the installed bulma package (${bulmaRoot}). ` +
        'If bulma was upgraded, update SCSS_SOURCES in scripts/lib/api-sources.mjs.'
    );
  }
  return full;
}

/**
 * A row's scope as the server's `CssVar.scope` union spells it, which has no
 * `mixin`. A mixin lands on the component's own element (`.delete`), so the
 * server's `root` advice (set it there or via className, an ancestor loses)
 * is true for most of those rows. Not where a modifier declares the variable
 * again: `.delete.is-small` out-ranks the lone class `root` advises, so a
 * sized Delete keeps Bulma's value. Those rows get `compound`, whose advice
 * (inline style, or a selector that out-ranks it) is the one that works.
 */
const mcpScope = row =>
  row.scope !== 'mixin'
    ? row.scope
    : row.modifiers?.length
      ? 'compound'
      : 'root';

/**
 * CSS variable triples for a component. Deliberately the same walk and the same
 * first-source-wins dedupe as `cssVarRows` in gen-api-docs.mjs — a component
 * can legitimately draw variables from more than one partial.
 */
async function cssVarsFor(info) {
  const sources = SCSS_SOURCES[info.name];
  if (!sources?.length) return [];
  // No per-entry override, same as gen-api-docs: gen-api-sources emits
  // only { pkg, path }, and a hand-added `root:` field is erased on the
  // next regenerate — honoring it here while the docs generator ignored it
  // would let the two surfaces ship contradicting tables (#544 review; the
  // old line also conflated a root CLASS with the var PREFIX, which
  // diverge exactly where VAR_PREFIX_OVERRIDES applies). Trying every
  // candidate from `varRootCandidates` (not just the primary root/prefix)
  // keeps this in step with gen-api-docs.mjs's cssVarRows for a
  // component that owns more than one of its own repo partials (#543).
  const candidates = varRootCandidates(
    info.name,
    info.rootClass,
    info.varPrefix
  );
  if (!candidates.some(c => c.root || c.prefix)) return [];
  const rows = [];
  const seen = new Set();
  for (const source of sources) {
    const file =
      source.pkg === 'bulma'
        ? bulmaSassPath(source.path)
        : join(REPO, source.path);
    const src = await readFile(file, 'utf8');
    for (const { root, prefix } of candidates) {
      if (!root && !prefix) continue;
      // An EXTRA root (differing from the primary rootClass) is a constituent
      // element the component owns — the pickers' calendar/wheel helpers on
      // `.dateinput`/`.timeinput`/`.datetimeinput`, not the primary `.input`.
      // componentVars scores them 'root' inside their own partial, but 'root'
      // advice names `.input`/`className` and loses (separate, portalable
      // element). Force 'element' so the MCP scope agrees with the docs page
      // (gen-api-docs.mjs cssVarRows), which does the same (#543).
      const isExtra = root !== info.rootClass;
      for (const row of componentVars(src, root, prefix)) {
        if (seen.has(row.cssVar)) continue;
        seen.add(row.cssVar);
        rows.push({
          css: row.cssVar,
          sass: row.sassVar || null,
          default: row.value,
          // The scope survives verbatim: collapsing 'compound' into
          // 'component' made the server give the className override advice
          // that silently loses at 0-2-0 — the exact #464 failure, on the
          // MCP surface, while the docs page said the opposite (#544 review).
          // The one exception is 'mixin', which the server has no advice
          // for; `mcpScope` says which of its scopes tells the truth about
          // one. The 'global' the parser used to report sent agents to
          // `:root`, which never reaches these (#1021).
          scope: isExtra ? 'element' : mcpScope(row),
        });
      }
    }
  }
  return rows;
}

/**
 * Every component that declares a CSS variable, the one it belongs to first.
 *
 * Several components read the same partial: DateTimeInput renders DateInput's
 * calendar, so it declares every `--bulma-dateinput-*` variable too, and the
 * form controls all read Bulma's `--bulma-input-*`. The index used to keep one
 * name per variable, whichever component the generator read last, so the
 * calendar's variables were "declared by DateTimeInput" and an agent theming
 * DateInput was sent to the wrong component (#964).
 *
 * A variable belongs to the declarer it is named after: the one whose name,
 * lower-cased with or without hyphens between its words, the variable continues
 * after `--bulma-`. The longest such name wins, so `--bulma-icon-text-*` goes
 * to IconText over Icon. The rest follow in code-point order. A variable named
 * after none of its declarers (`--bulma-picker-popover-*`, which the pickers
 * share) has no owner, and its declarers are all in code-point order.
 *
 * Every declarer stays in the list, since an override reaches each of them.
 */
export function orderDeclarers(cssVar, names) {
  const rest = cssVar.replace(/^--bulma-/, '');
  const named = name => {
    const keys = [
      name.toLowerCase(),
      name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase(),
    ];
    return Math.max(
      0,
      ...keys
        .filter(k => rest === k || rest.startsWith(`${k}-`))
        .map(k => k.length)
    );
  };
  const sorted = [...new Set(names)].sort(byCodePoint);
  const owner = sorted.reduce(
    (best, name) => (named(name) > (best ? named(best) : 0) ? name : best),
    null
  );
  return owner ? [owner, ...sorted.filter(n => n !== owner)] : sorted;
}

/**
 * The props of a component documented on a prose page (`helpers/`), read when
 * the page's title is capitalised like a component's. A lower-case title (a
 * hook) or one that is not an identifier (`Valid value constants`) is never
 * read.
 *
 * A capitalised title that names no export stops the build, rather than
 * shipping the page as prose. A typo in a real component's title would
 * otherwise take its prop table out of the index without a word, which is
 * what #933 was. The message names the page and the rule, since the
 * extractor's own points at the barrel, and a prose page's fix is usually its
 * title. `extract` is a test seam.
 */
export function proseComponentInfo(name, relPath, extract = extractComponent) {
  let info;
  try {
    info = extract(name, { markdown: false });
  } catch (err) {
    if (err?.code !== 'BESTAX_NOT_EXPORTED') throw err;
    throw new Error(
      `[gen-mcp-index] ${relPath}: the title "${name}" is capitalised like a ` +
        `component, so the MCP index reads its props, and bulma-ui/src/index.ts ` +
        `exports no such name. Title the page after the export it documents, ` +
        `or give it a title that is not a component's.`,
      { cause: err }
    );
  }
  // An export that is no component (a props type) resolves, and reads as empty.
  // Shipped as prose, get_props would call it "not a component". A component
  // whose props are all inherited still has its catch-all row.
  const hasProps = info.tables.some(
    t => t.rows?.length || t.extraProps?.length || t.catchAll
  );
  if (!hasProps) {
    throw new Error(
      `[gen-mcp-index] ${relPath}: the title "${name}" names ` +
        `${relative(REPO, info.sourceFile).split('\\').join('/')} but finds no ` +
        `props there, so the page would ship as prose and get_props would call ` +
        `it "not a component". Title the page after the component it documents.`
    );
  }
  return info;
}

/**
 * A page's markdown with every link made absolute, for markdown the index ships
 * on its own: a hook's API block, a prose page, an Accessibility section. On the
 * site `./valid-values.md` and `#scheme-backgrounds` resolve. Served away from
 * the page, the first names a file in the reader's own workspace and the second
 * a section the answer does not carry.
 *
 * A link to another page goes to the route Docusaurus serves for it, a link
 * within the page to the page's own URL, and a site-absolute one to bestax.io.
 * Fenced code is left as it is.
 */
export function absoluteLinks(markdown, relPath) {
  const page = posix.join('api', relPath);
  const origin = new URL(DOCS_BASE).origin;
  const urlOf = path =>
    `${DOCS_BASE}/${docsRoute(path.replace(/\.mdx?$/, ''))}`;
  const resolve = target => {
    if (target.startsWith('#')) return `${urlOf(page)}${target}`;
    if (target.startsWith('/')) return `${origin}${target}`;
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return target;
    const [path, fragment = ''] = target.split(/(?=#)/);
    if (!/\.mdx?$/.test(path)) return target;
    return `${urlOf(posix.join(posix.dirname(page), path))}${fragment}`;
  };
  // A fence may sit indented up to three spaces, as one in a list item does. A
  // target may sit in angle brackets, and may be followed by a title.
  return markdown
    .split(/^([ \t]{0,3}(?:```|~~~)[^\n]*\n[\s\S]*?^[ \t]*(?:```|~~~)[ \t]*)$/m)
    .map((part, i) =>
      i % 2
        ? part
        : part.replace(/\]\(\s*(<[^>]*>|[^)\s]+)/g, (_, t) =>
            t.startsWith('<')
              ? `](<${resolve(t.slice(1, -1))}>`
              : `](${resolve(t)}`
          )
    )
    .join('');
}

/**
 * A record made to read away from its page.
 *
 * `absoluteLinks` goes over every string but the examples, which are code.
 * Summaries come from TSDoc and purposes from frontmatter, and both were
 * written for the page too (`[Column](./column.md)`).
 *
 * An example's `/img/logo.svg` names a picture the docs site serves, and once
 * an agent copies it into an app, a file that app does not have. So an example
 * that uses one carries a `note` saying it stands for the reader's own, which
 * the server prints as the first line of its code. It is a field rather than
 * a comment in `code` because search reads `code`, for its scores, its
 * previews and `get_examples`' query, and the note's words would match there.
 * Each other string gets the note above its first such `jsx` or `tsx` fence in
 * each part the server may serve alone (`noteSiteImagesInSlices`).
 */
function awayFromPage(record, relPath) {
  return {
    ...awayFromPageIn(record, relPath),
    examples: record.examples.map(ex =>
      hasSiteImages(ex.code) ? { ...ex, note: SITE_IMAGES_NOTE } : ex
    ),
  };
}

/** `awayFromPage` over one value, leaving any `examples` as they are. */
function awayFromPageIn(value, relPath, key = '') {
  if (key === 'examples') return value;
  if (typeof value === 'string') {
    return noteSiteImagesInSlices(absoluteLinks(value, relPath));
  }
  if (Array.isArray(value)) return value.map(v => awayFromPageIn(v, relPath));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, awayFromPageIn(v, relPath, k)])
    );
  }
  return value;
}

/**
 * `noteSiteImagesInFences` over each part of `markdown` the server may serve
 * alone, the sections `get_helper_props` slices a guide into (`sections`), so
 * every such part that shows a site image says what it stands for.
 */
export function noteSiteImagesInSlices(markdown) {
  return sections(markdown).map(noteSiteImagesInFences).join('\n');
}

/** Strip the frontmatter block, leaving the page body. */
function withoutFrontmatter(src) {
  return src.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trimStart();
}

/**
 * One extractor table as a record's part. `standalone` marks a part that is no
 * sub-component but an export of its own documented with this component (see
 * `standaloneTables`), and `noProps` one that takes no props at all, not even
 * its element's attributes (`Dropdown.Divider`).
 */
function partOf(t, standalone = null) {
  return {
    path: t.path,
    summary: collapse(t.summary),
    // A sub-component re-exported standalone has its own page; naming
    // it lets the server point there instead of restating the table.
    component: t.component ?? null,
    // A sub with an inline DOM props type rather than a named
    // `*Props` interface (`Navbar.Divider`) has no table at all — it
    // still belongs in the list, with an empty one.
    props: (t.rows ?? []).map(propRow),
    extraProps: (t.extraProps ?? []).map(propRow),
    catchAll: t.catchAll?.text ?? null,
    // Where the helper props go, from the props type's `@helperProps`, where
    // that is not the element the catch-all's attributes go to (#1273).
    ...(t.catchAll?.helperPropsNote
      ? { helperPropsNote: t.catchAll.helperPropsNote }
      : {}),
    types: (t.types ?? []).map(a => ({
      name: a.name,
      expansion: a.expansion,
      summary: collapse(a.summary),
    })),
    // Every other package type the table names by name alone, such as
    // `ChartBand` in `bands: ChartBand[]`: its fields, or an alias's
    // definition, as the API page footnotes it under **Types:** (#2573).
    typeDefs: (t.typeDefs ?? []).map(typeDefOf),
    ...(t.noProps ? { noProps: true } : {}),
    ...(standalone ? { standalone } : {}),
  };
}

/**
 * The exports documented with a component rather than on a page of their own,
 * as extractor tables for its record: the bare control a convenience component
 * renders (`InputBase`, for `Input`), and what its page imports beside it
 * (`CarouselItem`, for `Carousel`, by its `## Import`). Both are names the
 * server hands out, in a lookup's answer and an import line, and neither has a
 * page for the index to read, so `get_props` could not answer for either
 * (#1150, #1174).
 *
 * A base goes with the component its name continues (`InputBase`, `Input`),
 * which must render it: the server says so. A name with a page of its own, or
 * one this component's parts already carry (`Table`'s `Thead`), is no extra.
 * `extract`, `exported` and `source` are test seams.
 */
export function standaloneTables(
  name,
  info,
  titles,
  {
    extract = extractComponent,
    exported = exportedModules(),
    source = file => readFileSync(file, 'utf8'),
  } = {}
) {
  const out = [];
  const base = `${name}Base`;
  if (exported.has(base)) {
    if (!source(info.sourceFile).includes(`<${base}`)) {
      throw new Error(
        `[gen-mcp-index] ${name} does not render <${base}>, and the index ` +
          `documents ${base} with ${name} as the control ${name} renders. Give ` +
          `${base} an API page of its own, or rename whichever of the two ` +
          `no longer belongs with the other.`
      );
    }
    out.push({
      table: extract(base, { markdown: false }).tables[0],
      role: 'base',
    });
  }
  // A sub that is a compound itself (`Card.Header`) has its table read off its
  // base, so the constant composing it (`CardHeader`) is carried too.
  const carried = new Set([
    ...info.tables.flatMap(t => [t.path, t.impl, t.component].filter(Boolean)),
    ...(info.compoundNames?.values() ?? []),
  ]);
  for (const companion of IMPORT_COMPANIONS[name] ?? []) {
    if (!COMPONENT_NAME.test(companion) || companion === name) continue;
    if (titles.has(companion) || carried.has(companion)) continue;
    out.push({
      table: extract(companion, { markdown: false }).tables[0],
      role: 'companion',
    });
  }
  return out;
}

/**
 * Stop the build on a name a record's import line gives that its package does
 * not export, `exported` being the package's value exports. The index hands
 * each such name out as documented with the record (`documentedWith`), so a
 * typo or a rename left in a hand-written `## Import` block would send an
 * agent to an import that cannot compile.
 */
export function assertImportsExported(record, exported, relPath) {
  const missing = importedNames(record.import).filter(id => !exported.has(id));
  if (missing.length) {
    throw new Error(
      `[gen-mcp-index] ${relPath}: its import line gives ${missing.join(', ')}, ` +
        `which ${record.package} does not export. Fix the page's ## Import ` +
        `block, since the index hands each name out as documented there.`
    );
  }
}

/** The identifiers an import line gives, in its order. */
export function importedNames(code) {
  return (code.match(/\{([^}]*)\}/)?.[1] ?? '')
    .split(',')
    .map(id => id.trim())
    .filter(id => /^[A-Za-z_$][\w$]*$/.test(id));
}

/**
 * The section of a page that documents a name its import line gives beside the
 * component, such as the hook `useDataTable` beside `DataTable`: the first `##`
 * or `###` heading that names it (`### The useDataTable Hook`), else the title
 * of the first usage example that calls it (`useAppFrame()`, under "A Toggle of
 * Your Own"), else the first `##` section whose code calls it (`toast.show()`,
 * under "Programmatic API"). Null when none does. A call rather than a mention,
 * since `toast` and `notification` are words an example's text uses too.
 */
export function importSection(lines, examples, name) {
  const id = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const named = new RegExp(`(?<![\\w$.])${id}(?![\\w$])`);
  const mask = fenceMask(lines);
  for (const [i, line] of lines.entries()) {
    const heading = !mask[i] && line.match(/^#{2,3}[ \t]+(.+?)[ \t]*$/);
    if (heading && named.test(heading[1])) return heading[1];
  }
  const called = new RegExp(`(?<![\\w$.])${id}(?:\\.\\w+)?\\(`);
  const example = examples.find(e => called.test(e.code));
  if (example) return example.title;
  let section = null;
  for (const [i, line] of lines.entries()) {
    if (!mask[i]) section = line.match(/^##[ \t]+(.+?)[ \t]*$/)?.[1] ?? section;
    else if (section && called.test(line)) return section;
  }
  return null;
}

/**
 * What a page says first under a section it documents a name in, as a purpose:
 * the first sentence of the first prose paragraph under the heading, before the
 * next heading, clipped the way a purpose is. A section from an example title
 * ("A › B") is the `B` heading after the `A` one, since a `####` title can
 * repeat under another `###`. '' when the section opens with no prose, so a
 * row keeps its plain "documented with" text (#1579).
 */
export function sectionPurpose(lines, section) {
  const mask = fenceMask(lines);
  const heading = (line, i) =>
    !mask[i] && line.match(/^#{1,6}[ \t]+(.+?)[ \t]*$/)?.[1];
  let at = -1;
  for (const title of section.split(' › ')) {
    at = lines.findIndex((line, i) => i > at && heading(line, i) === title);
    if (at < 0) return '';
  }
  const body = [];
  for (let i = at + 1; i < lines.length && !heading(lines[i], i); i++) {
    body.push(mask[i] ? '' : lines[i]);
  }
  const first = body.findIndex(line => firstProseLine(line));
  if (first < 0) return '';
  const blank = body.findIndex((line, i) => i > first && !line.trim());
  const paragraph = body.slice(first, blank < 0 ? undefined : blank).join(' ');
  // A section that leads into its code ("pass it as the first argument:") ends
  // as a sentence does.
  return clipAtWord(firstSentence(paragraph)).replace(/:$/, '.');
}

/**
 * Each export with no catalog entry of its own that a record documents, with
 * the record and the part that is its table: the standalone parts above, which
 * keep their `standalone` role, and a sub-component the barrel exports by name
 * too. That is one declared in a module of its own (`Thead`, as `Table.Thead`),
 * and one declared beside its parent (`NavbarItem`, as `Navbar.Item`), which no
 * part names, so only the barrel says it is exported (#1174). A sub that
 * another component borrows (ContextMenu's `DropdownItem`) goes to the one that
 * declares it (`Dropdown.Item`), whose part is the same component. `subs` maps
 * an implementation name to the part that declares it, and `exported` is every
 * value name the barrel exports.
 *
 * Last, what an import line gives beside its component that is no part of any
 * record: a hook (`useDataTable`), a function (`toast`) or a constant
 * (`validColors`). `imported` maps each to the record whose import line gives
 * it, the section of that page that documents it (`importSection`) and what
 * that section says first (`sectionPurpose`). It has no table, so no `path`,
 * and its `section` is left out when the page has none for it (#1465).
 */
export function documentedWith(
  components,
  titles,
  subs,
  exported,
  imported = new Map()
) {
  const out = {};
  const purposeOf = summary =>
    summary ? clipAtWord(firstSentence(summary)) : '';
  const claim = (name, component, path) => {
    if (titles.has(name) || Object.hasOwn(out, name)) return;
    const part = components.get(component).parts.find(p => p.path === path);
    out[name] = {
      component,
      path,
      purpose: purposeOf(part.summary),
      ...(part.standalone ? { standalone: part.standalone } : {}),
    };
  };
  for (const [name, record] of components) {
    for (const part of record.parts) {
      if (part.standalone) claim(part.path, name, part.path);
    }
  }
  for (const [name, record] of components) {
    for (const part of record.parts) {
      if (!part.component || titles.has(part.component)) continue;
      const home = subs.get(part.component) ?? {
        component: name,
        path: part.path,
      };
      claim(part.component, home.component, home.path);
    }
  }
  for (const [impl, home] of subs) {
    if (exported.has(impl)) claim(impl, home.component, home.path);
  }
  for (const [name, { component, section, purpose = '' }] of imported) {
    if (titles.has(name) || Object.hasOwn(out, name)) continue;
    out[name] = { component, purpose, ...(section ? { section } : {}) };
  }
  return Object.fromEntries(
    Object.entries(out).sort((a, b) => byCodePoint(a[0], b[0]))
  );
}

/**
 * One of a table's `typeDefs` as the index keeps it: an alias with its
 * definition, or an interface with its fields, each as a props table row
 * gives it, and the types outside the packages it's built on besides.
 */
function typeDefOf(d) {
  if (d.kind === 'alias') {
    return {
      name: d.name,
      kind: 'alias',
      definition: collapse(d.definition),
      summary: collapse(d.summary),
      ...(d.valuesRef ? { valuesRef: d.valuesRef } : {}),
    };
  }
  return {
    name: d.name,
    kind: 'interface',
    summary: collapse(d.summary),
    fields: d.fields.map(f => ({
      name: f.name,
      type: collapse(f.type),
      // On one line, as a list item holds it.
      default: f.default == null ? null : collapse(f.default),
      description: collapse(f.description),
      required: Boolean(f.required),
      ...(f.deprecated
        ? { deprecated: true, deprecationNote: collapse(f.deprecationNote) }
        : {}),
      ...(f.valuesRef ? { valuesRef: f.valuesRef } : {}),
    })),
    ...(d.extends?.length ? { extends: d.extends } : {}),
  };
}

function propRow(r) {
  return {
    name: r.name,
    type: r.type,
    default: r.default ?? null,
    description: collapse(r.description),
    required: Boolean(r.required),
    inherited: Boolean(r.inherited),
    deprecated: Boolean(r.deprecated),
    ...(r.deprecationNote ? { deprecationNote: r.deprecationNote } : {}),
    ...(r.valuesRef ? { valuesRef: r.valuesRef } : {}),
  };
}

// ---------------------------------------------------------------------------

/**
 * The skills roster, READ from the directory — never a hardcoded list. The
 * predicate (a directory holding a SKILL.md) lives in scripts/lib/skills.mjs,
 * shared with both sync scripts and check-conformance.
 *
 * The manifest lists what the sync scripts ship, so it reads the skills the
 * way they do: it refuses untracked files exactly as they refuse to bundle
 * them, and lists files through the same walk that leaves `.DS_Store` out.
 * Indexing every file on disk let a local run list a file that never ships.
 */
export async function readSkills(skillsDir = SKILLS_DIR) {
  const names = await readSkillNames(skillsDir);
  assertSkillsVetted(skillsDir, names, 'index');
  const out = [];
  for (const name of names) {
    // One walk per skill, from its root, so a symbolic link anywhere in it is
    // refused just as the sync scripts refuse it: the skill directory itself,
    // SKILL.md, or any file below. The listings below are cut from this walk.
    const shipped = await skillFiles(join(skillsDir, name));
    const skillFile = join(skillsDir, name, 'SKILL.md');
    const src = await readFile(skillFile, 'utf8');
    const fm = frontmatter(src);
    // Walks nested directories, not just the top level. A skill that serves
    // more than one subject groups its references per subject
    // (`references/rbx/component-map.md`), and a flat readdir dropped every
    // one of those from the index silently — the file simply stopped being
    // served, with `gen:mcp:check` still green because the output it compared
    // was consistently wrong.
    //
    // `id` is the lookup key behind `bestax://skills/{name}/references/{ref}`,
    // so it has to stay unique and free of slashes: a nested file is keyed by
    // its path with separators replaced (`rbx-component-map`). Top-level files
    // keep exactly the id they had.
    //
    // Moving a file INTO a subdirectory therefore changes its id — when
    // bestax-migrate's references were split per source, `component-map`
    // became `react-bulma-components-component-map`. That is unavoidable once
    // two subjects each have a `component-map`, and it is a real (small) break
    // for anyone who pinned the old resource URI. Nothing in this repo pins
    // one, and agents discover ids through `get_skill` rather than hardcoding
    // them, so the rename is accepted rather than aliased.
    const listing = sub => {
      const prefix = `${sub}/`;
      const files = [];
      for (const file of shipped) {
        if (!file.startsWith(prefix)) continue;
        const rel = file.slice(prefix.length);
        files.push({
          id: rel.replace(extname(rel), '').replace(/\//g, '-'),
          file,
        });
      }
      // `a-b/x.md` and `a/b-x.md` both flatten to `a-b-x`, and `id` is the
      // MCP resource lookup key — two files answering to one key would make
      // the served content depend on ordering. No such pair exists today;
      // fail loudly rather than let one appear silently.
      const seen = new Map();
      for (const f of files) {
        if (seen.has(f.id)) {
          throw new Error(
            `[gen-mcp-index] duplicate reference id "${f.id}" in ${name}/${sub}: ` +
              `${seen.get(f.id)} and ${f.file} flatten to the same key`
          );
        }
        seen.set(f.id, f.file);
      }
      return files.sort((a, b) => byCodePoint(a.id, b.id));
    };
    out.push({
      // Keyed off the directory, like every roster and install line. The
      // skills-roster check holds the frontmatter name to it, as the Agent
      // Skills spec requires.
      name,
      // The frontmatter description is already written as a trigger surface —
      // keyword-dense, ending in a "Use when…" clause. It is exactly what an
      // MCP tool/prompt description needs, so it ships verbatim.
      description: collapse(fm.description),
      // The prompt name an MCP client shows.
      promptName: skillSlug(name),
      dir: name,
      references: listing('references'),
      examples: listing('examples'),
    });
  }
  // In readSkillNames' order, which is code-point order.
  return out;
}

/**
 * Serialise through prettier, exactly as gen-api-docs.mjs does for markdown.
 *
 * `JSON.stringify(x, null, 2)` is NOT prettier-stable — prettier collapses a
 * short array onto one line and stringify never does. Committing raw stringify
 * output means the first person to run a formatter over the repo (or an editor
 * with format-on-save) rewrites 68 files and breaks `gen:mcp:check` until
 * someone works out why. Formatting here makes the committed output a fixpoint.
 */
async function json(value) {
  const prettier = require('prettier');
  const config = await prettier.resolveConfig(OUT_DIR);
  return prettier.format(JSON.stringify(value), {
    ...config,
    parser: 'json',
  });
}

/**
 * The codemod's own table, for `lookup_bulma_classes`: what bestax renders for
 * a Bulma class, read from the same file the codemod plans with, so the two
 * cannot disagree about a class. Imported rather than scraped (node strips its
 * types), the way check-conformance.mjs reads create-bestax's constants; it
 * imports nothing, so this pulls in no transform code.
 *
 * Only what a lookup reports goes into the index. What decides whether a
 * whole element converts (attributes, refs, spreads) stays the codemod's.
 */
/**
 * What the items of a list with this root become, when the table finds them
 * by where they sit (`PLACED`): the element each item holds, and where its
 * attributes go.
 */
function itemsOf(placed, token) {
  if (!placed || !Object.hasOwn(placed, token)) return null;
  const entry = placed[token];
  return {
    target: entry.target,
    tag: entry.tag,
    child: entry.absorbs.tag,
    itemProps: entry.absorbs.elementProps ?? [],
    modifiers: entry.absorbs.modifiers ?? {},
    after: entry.absorbs.after ?? null,
  };
}

/** A sibling package's TypeScript module, loaded with node's type stripping. */
async function importStripped(file) {
  try {
    return await import(pathToFileURL(file).href);
  } catch (err) {
    throw new Error(
      `could not import ${relative(REPO, file)}: ${err.message}. ` +
        `It is loaded with node's type stripping, which needs Node 22.18 or ` +
        `later and erasable TypeScript, any relative import naming a .ts file.`,
      { cause: err }
    );
  }
}

/**
 * What the lookup names for a plain tag the codemod leaves as markup though a
 * bestax component renders it (`BY_HAND`): that component, and the props its
 * record lists beside the helper props, read off the record so a prop the
 * library adds reaches the answer with no edit here (`isAligned` on `Th`).
 */
function byHandOf(map, records) {
  return Object.fromEntries(
    Object.entries(map.BY_HAND).map(([tag, target]) => {
      const part = [...records.values()]
        .flatMap(record => record.parts)
        .find(p => p.path === target);
      if (!part) {
        throw new Error(
          `BY_HAND names ${target} for a plain <${tag}>, and no record documents it`
        );
      }
      const props = part.props
        .map(p => p.name)
        .filter(name => name !== 'className' && name !== 'children');
      return [tag, { target, props }];
    })
  );
}

/**
 * The classes bestax's own stylesheet adds to Bulma's, each with the
 * component it is the root class of (`carousel`, `Carousel`): a record's
 * root class that Bulma 1's stylesheet has no rule for. A lookup that calls
 * one a class nothing styles sends a page that keeps it, under bestax's CSS,
 * into rules it never asked for.
 *
 * Where several components render the same root class (Stack and Group both
 * render `stack`), the one named after it owns it, and otherwise the first
 * by name. The key keeps the place the first of them gives it.
 *
 * Only the library's records count, since the stylesheet is the library's
 * (`bestax.css`, `extras.css`). A package beside it styles its parts with
 * Bulma's classes and ships no rule for a root class of its own: every chart
 * draws a `.chart` figure that no stylesheet styles, so calling it a class of
 * bestax's stylesheet would send a lookup to rules that are not there.
 */
export function ownClassesOf(records, vocabulary) {
  const sorted = [...records.values()]
    .filter(record => record.package === PACKAGE)
    .sort((a, b) => byCodePoint(a.name, b.name));
  const namesake = new Map();
  for (const record of sorted) {
    const root = record.rootClass;
    if (root && record.name.toLowerCase() === root) namesake.set(root, record);
  }
  const own = {};
  for (const record of sorted) {
    const root = record.rootClass;
    if (root && !vocabulary.has(root) && !Object.hasOwn(own, root)) {
      own[root] = (namesake.get(root) ?? record).name;
    }
  }
  return own;
}

export async function bulmaClassTable(records) {
  const map = await importStripped(CLASS_MAP);
  const { stylesheetClasses } = await importStripped(STYLESHEET_READER);
  const vocabulary = [
    ...stylesheetClasses(
      await readFile(bulmaSassPath('css/bulma.css'), 'utf8')
    ),
  ].sort(byCodePoint);
  const roots = Object.fromEntries(
    Object.entries(map.ROOTS).map(([token, entry]) => [
      token,
      {
        status: entry.status,
        target: entry.target ?? null,
        tag: entry.tag ?? null,
        as: entry.as ?? null,
        sizeDrivesTag: entry.sizeDrivesTag ?? false,
        textColor: entry.textColor ?? null,
        bgColor: entry.bgColor ?? null,
        part: entry.part ?? false,
        why: entry.why ?? null,
        modifiers: entry.modifiers ?? {},
        omits: entry.omits ?? {},
        wrapsChildren: entry.wrapsChildren ?? null,
        folds: entry.folds ?? null,
        absorbs: entry.absorbs ?? null,
        writes: entry.writes ?? null,
        countsChildren: entry.countsChildren ?? null,
        readsGlyph: entry.readsGlyph ?? null,
        buildsIcons: entry.buildsIcons ?? false,
        buildsFile: entry.buildsFile ?? false,
        noHelpers: entry.noHelpers ?? false,
        helpersLeftOut: entry.helpersLeftOut ?? {},
        topLevelOnly: entry.topLevelOnly ?? false,
        items: itemsOf(map.PLACED, token),
        parent: entry.parent ?? null,
        rendersText: entry.rendersText ?? null,
        classNameSince: entry.classNameSince ?? null,
        onAnother: entry.onAnother ?? null,
      },
    ])
  );
  return {
    schemaVersion: SCHEMA_VERSION,
    roots,
    precedence: map.PRECEDENCE,
    wrappers: map.WRAPPERS,
    helpers: Object.fromEntries(map.HELPER_TOKENS),
    legacy: map.LEGACY_09,
    replaced: map.REPLACED_IN_V1,
    removed: [...map.REMOVED_IN_V1].sort(byCodePoint),
    passthrough: map.PASSTHROUGH.map(group => ({
      why: group.why,
      match: group.match.source,
    })),
    // What tells a v1 class with no prop from one Bulma 1 has no rule for: a
    // passthrough pattern reaches past the stylesheet (`is-\d+x\d+` takes a
    // page's own `is-256x256` for an `.image` size), and a class nothing in
    // the table names fell to one note for both (#1174).
    vocabulary,
    // And of those Bulma 1 has no rule for, the ones another stylesheet the
    // page loads styles, bestax's own among them (#1236).
    elsewhere: map.ELSEWHERE.map(group => ({
      why: group.why,
      match: group.match.source,
      glyph: group.glyph ?? false,
    })),
    ownClasses: ownClassesOf(records, new Set(vocabulary)),
    byHand: byHandOf(map, records),
  };
}

export async function build() {
  // Category dirs in display order, each with its titled pages. The
  // completeness guard reads the same list, so a page it counts as
  // documented is a page this index serves, unless it is one of the pages
  // the index leaves out (CATALOG_EXCLUDED_PAGES).
  const allCategories = await readApiPages(API_DIR);
  const categories = catalogCategories(allCategories);
  // Each category's package, for a page written as prose, whose hook or
  // utility is read from no barrel: `useChat` is the AI kit's.
  const packageOf = await categoryPackages();

  // Page path -> frontmatter title, for resolving Related Components links.
  const pageByPath = new Map();
  for (const file of await mdFiles(API_DIR)) {
    const title = frontmatter(await readFile(file, 'utf8')).title;
    if (title) {
      pageByPath.set(relative(API_DIR, file).split('\\').join('/'), title);
    }
  }

  const catalogEntries = [];
  const components = new Map();
  const cssVarIndex = {};
  const categoryList = [];
  const subs = new Map();
  // What each page's import line gives beside its component, for
  // `documentedWith`, with the section of the page that documents it.
  const imported = new Map();
  // Every name with a page of its own, which is a catalog entry.
  const titles = new Set(
    categories.flatMap(({ pages }) => pages.map(({ fm }) => fm.title))
  );
  // Each package's exports by module, for the bases and companions a record
  // documents, which come from the record's own package.
  const exportedBy = new Map(
    API_PACKAGES.map(pkg => [pkg.name, exportedModules(pkg)])
  );
  // And the values each exports, which every name an import line gives must
  // be: the index hands each one out as documented with its page.
  const valuesOf = new Map(
    API_PACKAGES.map(pkg => [pkg.name, barrelExports(pkg)])
  );

  for (const { dir, label, pages } of categories) {
    const members = [];
    const pagePackage = (packageOf.get(dir) ?? LIBRARY).name;
    for (const { src, fm, relPath, slug } of pages) {
      const name = fm.title;

      const { lines, sections } = sectionSpans(src);
      const find = re => sections.find(s => re.test(s.heading));
      const purpose = absoluteLinks(purposeOf(fm, sections, lines), relPath);
      // `slug` stays the file-path identity; the URL takes the route
      // Docusaurus actually serves, which collapses `grid/grid` (#597).
      const docsUrl = `${DOCS_BASE}/api/${docsRoute(slug)}`;

      // `helpers/` pages are prose rather than generated tables, and most of
      // them document hooks and utilities with an `## API` signature block and
      // no props at all. Those ship as prose, with the signature on its own.
      // The AI kit's hooks (`ai/usechat.md`, `ai/useconvos.md`) are written
      // the same way, so they ship the same way, as the library's hooks do.
      //
      // The rest document components (Theme, ConfigProvider, Portal,
      // ClientOnly), and those get the props table every other component
      // gets, from their props interface (#933). Shipping them as prose too
      // left get_props with no table to give and pointed a builder at
      // get_helper_props, which describes none of them. Their page still
      // ships, for `include: ["reference"]`, since it carries prose the
      // table does not, such as the hooks a provider pairs with.
      const proseOnly =
        GENERATED_EXEMPT.has(dir) || GENERATED_EXEMPT.has(relPath);
      const info = !proseOnly
        ? extractComponent(name, { markdown: false })
        : COMPONENT_NAME.test(name)
          ? proseComponentInfo(name, relPath)
          : null;
      // A capitalised title that read no props has already stopped the build.
      const isHelper = proseOnly && !info;

      const common = {
        name,
        kind: isHelper ? 'helper' : 'component',
        category: dir,
        slug,
        docsUrl,
        examples: usageExamples(lines, find(/^Usage$/i)),
        accessibility: (() => {
          const s = find(/^Accessibility$/i);
          return s ? sectionBody(lines, s) : null;
        })(),
        related: relatedComponents(
          lines,
          find(/^Related Components$/i),
          pageByPath,
          relPath
        ),
        storybook: storybookLink(lines, find(/^Additional Resources$/i)),
      };

      // The whole page. These are reference prose, not tables, and an agent
      // asking "how do I do spacing without inline styles" needs all of it.
      const doc = proseOnly ? withoutFrontmatter(src).trimEnd() : null;

      let record;
      if (isHelper) {
        const api = find(/^API$/i);
        record = {
          ...common,
          summary: purpose,
          // A page written as prose is its category's package's, as its
          // import is: the library's for `helpers/`, the AI kit's for `ai/`.
          package: pagePackage,
          import: helperImport(
            name,
            lines,
            find(/^Import$/i),
            relPath,
            pagePackage
          ),
          // The signature block alone: what a hook takes and returns, at a
          // fraction of the page. It is the hook's answer to a props table.
          api: api ? sectionBody(lines, api) : null,
          doc,
          parts: [],
          cssVars: [],
          // The page that documents the helper props carries them as rows, with
          // what each does, so search_bestax can find one by that (#1273).
          ...(name === HELPER_PROPS_PAGE
            ? {
                helperProps: extractHelperProps({ markdown: false }).map(
                  propRow
                ),
              }
            : {}),
        };
      } else {
        // The sub-components this component declares itself, by their
        // implementation's name and, for one that is a compound too, the
        // name of the constant composing it, for `documentedWith`.
        for (const t of info.tables.slice(1)) {
          if (!t.component && t.impl) {
            subs.set(t.impl, { component: name, path: t.path });
          }
        }
        for (const [path, constant] of info.compoundNames ?? []) {
          subs.set(constant, { component: name, path });
        }
        const cssVars = await cssVarsFor(info);
        for (const v of cssVars) (cssVarIndex[v.css] ??= []).push(name);
        const themingSection = find(/^Theming$/i);
        const theming = themingSection
          ? sectionBody(lines, themingSection)
          : null;
        record = {
          ...common,
          summary: collapse(info.tsdoc),
          // The package whose barrel exports it, which its import names: a
          // chart's is `@allxsmith/bestax-charts`.
          package: info.package,
          // A prose page's own Import block, as for a hook: IMPORT_COMPANIONS
          // is generated from the generated pages only, so it would drop the
          // hook a provider pairs with (`ConfigProvider, useConfig`).
          import: proseOnly
            ? helperImport(
                name,
                lines,
                find(/^Import$/i),
                relPath,
                info.package
              )
            : `import { ${(IMPORT_COMPANIONS[name] ?? [name]).join(
                ', '
              )} } from '${info.package}';`,
          sourceFile: relative(REPO, info.sourceFile).split('\\').join('/'),
          rootClass: info.rootClass ?? null,
          parts: [
            ...info.tables.map(t => partOf(t)),
            ...standaloneTables(name, info, titles, {
              exported: exportedBy.get(info.package),
            }).map(({ table, role }) => partOf(table, role)),
          ],
          cssVars,
          // The component whose element this one renders, so its variables
          // style this one too, for the colors and modifiers it accepts. Present
          // only where RENDERS_ELEMENT_OF declares one, the way `doc` is present
          // only on a prose page.
          ...(Object.hasOwn(RENDERS_ELEMENT_OF, name)
            ? { cssVarsFrom: RENDERS_ELEMENT_OF[name] }
            : {}),
          // How a page with no stylesheet partial says to restyle its component,
          // from its `## Theming` section: a chart reads `--bulma-chart-*`
          // variables that no SCSS registers, so `cssVars` has none of them.
          ...(theming ? { theming } : {}),
          ...(doc ? { doc } : {}),
        };
      }

      record = awayFromPage(record, relPath);
      components.set(name, record);
      assertImportsExported(record, valuesOf.get(record.package), relPath);
      for (const id of importedNames(record.import)) {
        if (titles.has(id) || imported.has(id)) continue;
        const section = importSection(lines, record.examples, id);
        imported.set(id, {
          component: name,
          section,
          purpose: section
            ? absoluteLinks(sectionPurpose(lines, section), relPath)
            : '',
        });
      }
      members.push(name);
      // A family is its root and its sub-components. The exports documented
      // beside it (`InputBase`) are not, and `Input` is no compound for them.
      const family = record.parts.filter(p => !p.standalone);
      catalogEntries.push({
        name,
        kind: record.kind,
        category: dir,
        purpose,
        slug,
        package: record.package,
        import: record.import,
        compound: family.length > 1,
        propCount: family.reduce((n, p) => n + p.props.length, 0),
        exampleCount: record.examples.length,
      });
    }
    if (members.length) {
      categoryList.push({
        id: dir,
        label,
        components: members.sort(byCodePoint),
      });
    }
  }

  const version = JSON.parse(
    await readFile(join(REPO, 'bulma-ui', 'package.json'), 'utf8')
  ).version;

  // What an app adds to use each package the index documents, the library
  // first, for the server to say beside a component of a package of its own.
  const documented = new Set(catalogEntries.map(entry => entry.package));
  const packages = await Promise.all(
    API_PACKAGES.filter(pkg => documented.has(pkg.name)).map(pkg =>
      installOf(pkg)
    )
  );

  const catalog = {
    schemaVersion: SCHEMA_VERSION,
    generatedFrom: { package: PACKAGE, version },
    packages,
    docsBase: DOCS_BASE,
    categories: categoryList,
    components: catalogEntries.sort((a, b) => byCodePoint(a.name, b.name)),
    cssVarIndex: Object.fromEntries(
      Object.entries(cssVarIndex)
        .sort((a, b) => byCodePoint(a[0], b[0]))
        .map(([css, names]) => [css, orderDeclarers(css, names)])
    ),
    documentedWith: documentedWith(
      components,
      titles,
      subs,
      // What every package the index documents exports, so a chart's part
      // exported by a name of its own resolves as a library part's does.
      new Set(
        API_PACKAGES.filter(pkg => documented.has(pkg.name)).flatMap(pkg => [
          ...valuesOf.get(pkg.name),
        ])
      ),
      imported
    ),
  };

  return {
    catalog,
    components,
    missing: await missingPackagePages(allCategories),
    skills: { skills: await readSkills() },
    bulmaClasses: await bulmaClassTable(components),
  };
}

export async function main() {
  const { catalog, components, missing, skills, bulmaClasses } = await build();

  // Rewrite the component directory rather than overwriting in place: a
  // component that was removed must lose its file, or the staleness gate
  // passes while the server still answers for something that no longer exists.
  const componentDir = join(OUT_DIR, 'components');
  await rm(componentDir, { recursive: true, force: true });
  await mkdir(componentDir, { recursive: true });

  await writeFile(join(OUT_DIR, 'catalog.json'), await json(catalog));
  await writeFile(join(OUT_DIR, 'skills.json'), await json(skills));
  await writeFile(
    join(OUT_DIR, 'bulma-classes.json'),
    await json(bulmaClasses)
  );
  for (const [name, record] of [...components].sort((a, b) =>
    byCodePoint(a[0], b[0])
  )) {
    await writeFile(join(componentDir, `${name}.json`), await json(record));
  }

  // Completeness guard. Runs after writing so the failure names what to fix
  // rather than leaving a half-written index behind.
  if (missing.length) {
    console.error(missingApiPagesMessage(missing, 'the MCP index'));
    process.exit(1);
  }

  process.stdout.write(
    `Wrote ${relative(REPO, OUT_DIR)} (${catalog.components.length} components, ` +
      `${skills.skills.length} skills, bestax-bulma ${catalog.generatedFrom.version})\n`
  );
}

/**
 * The command line's failure handler: failureText, so a refusal prints its
 * message and anything else its stack, then exit 1. `error` and `exit` are
 * injectable so the tests can drive it.
 */
export function reportFailure(
  err,
  { error = console.error, exit = process.exit } = {}
) {
  error(failureText(err));
  exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch(err => reportFailure(err));
}
