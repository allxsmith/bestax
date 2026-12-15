/**
 * What a template uses, read from its imports (#2706): the bestax components
 * it renders, the hooks and helpers it calls, every package it imports, and
 * the values of the gallery's Uses facet those add up to, so neither a
 * template's Uses values nor its list of components is typed by hand. The
 * coverage check (scripts/template-coverage.mjs) reads it too.
 *
 * It reads the standalone project a visitor gets, as source files, so
 * whatever writes that project decides what is scanned, and code a template
 * takes from elsewhere counts once it is in the project.
 *
 * What counts as using a component:
 *
 * - **A component is an API page.** The MCP index
 *   (`bestax-mcp/data/catalog.json`, written by scripts/gen-mcp-index.mjs and
 *   kept current by `gen:mcp:check`) records each page under
 *   `docs/docs/api/` as a component or a helper. A template uses a component
 *   when it imports any name that page documents.
 * - **A name reaches one page:** its own, or the one the index's
 *   `documentedWith` names for it. So a part imported by name (`CardHeader`,
 *   `Tr`), a `*Base` escape hatch (`InputBase`), and a function or hook that
 *   drives its component (`toast`, `useDataTable`) count as that component.
 *   An export no page names reaches the component whose name it matches in
 *   any letter case (`NumberInput` is `Numberinput`), the rule the
 *   catalogs' completeness guard uses for page files.
 * - **A dotted part counts as its parent** (`Card.Header` is `Card`), since
 *   its import is the parent's. Nothing reads the JSX.
 * - **A subpath is its package:** a name imported from
 *   `@allxsmith/bestax-bulma/constants` is looked up as the library's. A
 *   stylesheet import (`@allxsmith/bestax-bulma/bestax.css`) uses the
 *   package and no component.
 * - **Types never count.** `import type` and `{ type X }` bring in nothing
 *   at run time, and the templates' `verbatimModuleSyntax` makes every type
 *   import say so.
 * - **What is not a component is a helper:** a name whose page the index
 *   records as a helper (hooks such as `useClipboard`, functions such as
 *   `classNames`, the valid-value constants), and an export no page
 *   documents. Helpers are listed, by the page's name or else their own, and
 *   never counted as coverage.
 * - A namespace import (`import * as B from …`) uses each name read off it
 *   (`B.Card`, `<B.Card>`, `B['Card']`, `const { Card } = B`). A dynamic
 *   `import()` and an `export *` use the package only, since no name is
 *   written down.
 *
 * The Uses facet: each value has a rule, `from`, naming the packages,
 * components, component categories and map embeds (an `<iframe src>` on a
 * listed host, the way ALLOWED_HOSTS in template-images.mjs writes a host;
 * the src is read when it is a string, or a constant the file sets to one)
 * that give a template that value. A template gets it when anything it uses
 * matches. `USES` holds the rules until the taxonomy carries them on its
 * values (#2702).
 *
 * TypeScript is loaded on the first scan rather than on import, so a script
 * that imports this module without scanning runs without an install.
 */
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isUrlOnHosts } from './template-images.mjs';
import { importedPackage } from './templates.mjs';
import { byCodePoint } from './skills.mjs';

const require = createRequire(import.meta.url);
const REPO = join(import.meta.dirname, '..', '..');

/** The MCP index, which records every API page and what each documents. */
export const INDEX = join(REPO, 'bestax-mcp', 'data', 'catalog.json');

/** A source file a template's code is in. */
export const SOURCE_FILE = /\.(?:[cm]?[jt]sx?)$/;

/** What a walk of a project leaves out: installs, builds and dot entries. */
const SKIPPED_DIRS = new Set(['node_modules', 'dist']);

/**
 * The Uses facet's values and the rule that gives each. Keys are the values'
 * ids; `from` lists `packages` (any package, by name), `components` (by
 * their API page's name), `categories` (an API category, such as the
 * library's `form`) and `embeds` (a host, with an optional path, that an
 * `<iframe src>` is on).
 */
export const USES = {
  charts: { from: { packages: ['@allxsmith/bestax-charts'] } },
  ai: { from: { packages: ['@allxsmith/bestax-ai'] } },
  forms: { from: { categories: ['form'] } },
  carousel: { from: { components: ['Carousel'] } },
  modal: { from: { components: ['Modal', 'Dialog'] } },
  'data-table': { from: { components: ['DataTable'] } },
  map: {
    from: { components: ['ChoroplethChart'], embeds: ['google.com/maps'] },
  },
};

let ts;
function loadTs() {
  ts ??= require('typescript');
  return ts;
}

/** How TypeScript parses a file, from its extension. */
function scriptKind(path) {
  const { ScriptKind } = loadTs();
  if (/\.[jt]sx$/.test(path)) return ScriptKind.TSX;
  if (/\.[cm]?js$/.test(path)) return ScriptKind.JS;
  return ScriptKind.TS;
}

/** The text of a string literal, or of a template literal with no `${}`. */
function literalText(node) {
  const t = loadTs();
  return node &&
    (t.isStringLiteral(node) || t.isNoSubstitutionTemplateLiteral(node))
    ? node.text
    : null;
}

/**
 * What an `<iframe>`'s `src` attribute holds: the attribute's string, or
 * the expression in its braces. Null for any other element, or an iframe
 * with no `src`.
 */
function iframeSrc(node) {
  const t = loadTs();
  if (!t.isJsxOpeningElement(node) && !t.isJsxSelfClosingElement(node)) {
    return null;
  }
  if (!t.isIdentifier(node.tagName) || node.tagName.text !== 'iframe') {
    return null;
  }
  for (const attr of node.attributes.properties) {
    if (!t.isJsxAttribute(attr) || attr.name.getText() !== 'src') continue;
    const value = attr.initializer;
    return value && t.isJsxExpression(value) ? value.expression : value;
  }
  return null;
}

/**
 * What one file imports and embeds: `imports` maps each module specifier to
 * the names it takes from it (the exported name, not a local alias), and
 * `embeds` lists each `<iframe src>` written as a literal, or as a constant
 * the file sets to one.
 */
export function fileImports(path, source) {
  const t = loadTs();
  const sf = t.createSourceFile(
    path,
    source,
    t.ScriptTarget.Latest,
    true,
    scriptKind(path)
  );
  const imports = new Map();
  const embeds = [];
  const namespaces = new Map();
  const take = (specifier, names = []) => {
    if (!imports.has(specifier)) imports.set(specifier, new Set());
    for (const name of names) imports.get(specifier).add(name);
  };
  // No package here has a default export, so `{ default as X }` names none.
  const named = elements =>
    elements
      .filter(element => !element.isTypeOnly)
      .map(element => (element.propertyName ?? element.name).text)
      .filter(name => name !== 'default');

  for (const statement of sf.statements) {
    const specifier = literalText(statement.moduleSpecifier);
    if (specifier === null) continue;
    if (t.isImportDeclaration(statement)) {
      const clause = statement.importClause;
      if (clause?.isTypeOnly) continue;
      // A default import names nothing, as above, but uses the package.
      const names = [];
      const bindings = clause?.namedBindings;
      if (bindings && t.isNamedImports(bindings)) {
        names.push(...named(bindings.elements));
      } else if (bindings && t.isNamespaceImport(bindings)) {
        namespaces.set(bindings.name.text, specifier);
      }
      take(specifier, names);
    } else if (t.isExportDeclaration(statement) && !statement.isTypeOnly) {
      const clause = statement.exportClause;
      take(
        specifier,
        clause && t.isNamedExports(clause) ? named(clause.elements) : []
      );
    }
  }

  // The namespace an expression is, by its import's specifier, or null.
  const namespaceOf = node =>
    t.isIdentifier(node) ? (namespaces.get(node.text) ?? null) : null;
  const constants = new Map();
  const srcs = [];
  const visit = node => {
    if (
      t.isCallExpression(node) &&
      node.expression.kind === t.SyntaxKind.ImportKeyword
    ) {
      const specifier = literalText(node.arguments[0]);
      if (specifier !== null) take(specifier);
    } else if (
      t.isPropertyAccessExpression(node) &&
      namespaceOf(node.expression)
    ) {
      take(namespaceOf(node.expression), [node.name.text]);
    } else if (
      t.isElementAccessExpression(node) &&
      namespaceOf(node.expression) &&
      literalText(node.argumentExpression) !== null
    ) {
      take(namespaceOf(node.expression), [
        literalText(node.argumentExpression),
      ]);
    } else if (t.isVariableDeclaration(node) && node.initializer) {
      if (
        t.isIdentifier(node.name) &&
        t.getCombinedNodeFlags(node) & t.NodeFlags.Const
      ) {
        const text = literalText(node.initializer);
        if (text !== null) constants.set(node.name.text, text);
      } else if (
        t.isObjectBindingPattern(node.name) &&
        namespaceOf(node.initializer)
      ) {
        take(
          namespaceOf(node.initializer),
          node.name.elements
            .filter(element => !element.dotDotDotToken)
            .map(element => element.propertyName ?? element.name)
            .filter(name => t.isIdentifier(name))
            .map(name => name.text)
        );
      }
    }
    const src = iframeSrc(node);
    if (src) srcs.push(src);
    t.forEachChild(node, visit);
  };
  visit(sf);
  for (const src of srcs) {
    const text = t.isIdentifier(src)
      ? (constants.get(src.text) ?? null)
      : literalText(src);
    if (text !== null) embeds.push(text);
  }
  return { imports, embeds };
}

/**
 * What a project's `files`, `[path, source]` pairs, import, by package:
 * `imports` maps each package to the names taken from it or any of its
 * subpaths, and `embeds` lists every `<iframe src>`. A relative import, a
 * Node builtin and a protocol such as `virtual:` name no package, so they are
 * left out. Only source files (SOURCE_FILE) are read.
 */
export function scanSources(files) {
  const imports = new Map();
  const embeds = new Set();
  for (const [path, source] of files) {
    if (!SOURCE_FILE.test(path)) continue;
    const found = fileImports(path, source);
    for (const [specifier, names] of found.imports) {
      const pkg = importedPackage(specifier);
      if (!pkg) continue;
      if (!imports.has(pkg)) imports.set(pkg, new Set());
      for (const name of names) imports.get(pkg).add(name);
    }
    for (const src of found.embeds) embeds.add(src);
  }
  return { imports, embeds: [...embeds].sort(byCodePoint) };
}

/**
 * The source files of the project in `dir`, as `[path, source]` pairs with
 * `path` relative to it, leaving out installs, builds, dot entries and
 * symbolic links.
 */
export function projectSources(dir) {
  const out = [];
  const walk = rel => {
    const entries = readdirSync(join(dir, rel), { withFileTypes: true });
    for (const entry of entries.sort((a, b) => byCodePoint(a.name, b.name))) {
      if (entry.name.startsWith('.')) continue;
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!SKIPPED_DIRS.has(entry.name)) walk(path);
      } else if (entry.isFile() && SOURCE_FILE.test(entry.name)) {
        out.push([path, readFileSync(join(dir, path), 'utf8')]);
      }
    }
  };
  walk('');
  return out;
}

/**
 * The index's pages, readable by any name a package exports: `pages` lists
 * every page as the index records it (`name`, `kind`, `package`,
 * `category`), and `lookup(pkg, name)` gives the page `name` reaches in
 * `pkg`, or null for a name no page documents and none matches.
 *
 * A name is looked up alone, since no two packages export the same one:
 * gen-api-docs stops on such a name (`exportOwners` in props-extract.mjs).
 * So a name that reaches a page of another package reaches none in `pkg`.
 *
 * @param {object} catalog The MCP index's catalog.json, parsed.
 */
export function componentIndex(catalog) {
  const pages = catalog.components.map(
    ({ name, kind, package: pkg, category }) => ({
      name,
      kind,
      package: pkg,
      category,
    })
  );
  const byName = new Map(pages.map(page => [page.name, page]));
  const reach = new Map(byName);
  for (const [name, { component }] of Object.entries(
    catalog.documentedWith ?? {}
  )) {
    if (!reach.has(name) && byName.has(component)) {
      reach.set(name, byName.get(component));
    }
  }
  const lookup = (pkg, name) => {
    const page = reach.get(name);
    if (page) return page.package === pkg ? page : null;
    const lower = name.toLowerCase();
    return (
      pages.find(
        candidate =>
          candidate.package === pkg &&
          candidate.kind === 'component' &&
          candidate.name.toLowerCase() === lower
      ) ?? null
    );
  };
  return { pages, lookup };
}

/** The index at INDEX, read with componentIndex. */
export function readComponentIndex(path = INDEX) {
  return componentIndex(JSON.parse(readFileSync(path, 'utf8')));
}

/**
 * What a scan (scanSources) adds up to: every package imported, the
 * components and helpers it uses from the packages the index documents,
 * and the Uses values `rules` give it. Each list is sorted by code point.
 */
export function templateUsage(scan, index, rules = USES) {
  const documented = new Set(index.pages.map(page => page.package));
  const components = new Map();
  const helpers = new Set();
  for (const [pkg, names] of scan.imports) {
    if (!documented.has(pkg)) continue;
    for (const name of names) {
      const page = index.lookup(pkg, name);
      if (page?.kind === 'component') components.set(page.name, page);
      else helpers.add(page?.name ?? name);
    }
  }
  const packages = [...scan.imports.keys()].sort(byCodePoint);
  const uses = Object.entries(rules)
    .filter(([, { from }]) =>
      [
        (from.packages ?? []).some(pkg => scan.imports.has(pkg)),
        (from.components ?? []).some(name => components.has(name)),
        [...components.values()].some(page =>
          (from.categories ?? []).includes(page.category)
        ),
        scan.embeds.some(src => isUrlOnHosts(src, from.embeds ?? [])),
      ].some(Boolean)
    )
    .map(([id]) => id);
  return {
    packages,
    components: [...components.keys()].sort(byCodePoint),
    helpers: [...helpers].sort(byCodePoint),
    uses: uses.sort(byCodePoint),
  };
}

/**
 * Problems with `rules` against `index`: a rule that names a component, or
 * a category, the index has no component for, which would never match.
 */
export function usesRuleProblems(rules, index) {
  const components = index.pages.filter(page => page.kind === 'component');
  const problems = [];
  for (const [id, { from }] of Object.entries(rules)) {
    for (const name of from.components ?? []) {
      if (!components.some(page => page.name === name)) {
        problems.push(
          `the Uses value "${id}" names the component ${name}, which no API ` +
            'page documents; name the component as its page is titled'
        );
      }
    }
    for (const category of from.categories ?? []) {
      if (!components.some(page => page.category === category)) {
        problems.push(
          `the Uses value "${id}" names the category ${category}, which ` +
            'holds no component; name a folder under docs/docs/api/'
        );
      }
    }
  }
  return problems;
}
