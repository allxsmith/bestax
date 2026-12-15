/**
 * What a template uses, read from its imports (#2706): the bestax components
 * it renders, the hooks and helpers it calls, every package it imports, and
 * the values of the gallery's Uses facet those add up to, so neither a
 * template's Uses values nor its list of components is typed by hand. The
 * coverage check (scripts/template-coverage.mjs) reads it too.
 *
 * It reads the standalone project a visitor gets (projectFiles in
 * templates.mjs), so whatever writes that project decides what is scanned,
 * and code a template takes from elsewhere counts once it is in the project.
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
 *   (`B.Card`, `<B.Card>`, `B['Card']`, `const { Card } = B`), anywhere in
 *   the file, so a local of the same name would count too. A dynamic
 *   `import()` and an `export *` use the package only, since no name is
 *   written down.
 *
 * The Uses facet: each of its values in templates/taxonomy.json has a rule,
 * `from`, whose keys this module defines (RULE_KEYS) and checks
 * (usesRuleProblems): the packages, components, API categories (any page in
 * that folder, a hook's included) and map embeds that give a template that
 * value. An embed is an
 * `<iframe src>` on a listed host, written the way ALLOWED_HOSTS in
 * template-images.mjs writes one, and read when the src is a string or a
 * constant the file sets to one. A template gets the value when anything it
 * uses matches.
 *
 * A part its manifest marks `internal` is no piece of the template's own
 * design (the scene kit, the page viewer every template holds), and nor is a
 * part the template holds only through one (designParts in templates.mjs),
 * so their code counts for nothing here: not their components, helpers or
 * packages, nor the Uses values they would give.
 *
 * Custom pieces: what a template is made of besides bestax components, by
 * #2720's standing rule, so each can be reviewed for whether it converts
 * (customOf): the blocks and scenes its project holds, but the plumbing a
 * part's manifest marks `internal`, the composites in its
 * own `src/composites/`, its own stylesheets with the rules in each, and the
 * controls its own code writes as HTML (CONTROLS), read from the JSX the
 * same scan parses. A block's or scene's code is the part's, so a part's
 * controls and stylesheets count for the part, never for the template.
 *
 * `templateUsage(root, slug)` is the entry point, for the gallery's pages
 * and the coverage check alike. It reads the template through the reader in
 * templates.mjs, which never imports this module, so the mirror's generator
 * stays free of it.
 *
 * TypeScript is loaded on the first scan rather than on import, so a script
 * that imports this module without scanning runs without an install.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isUrlOnHosts } from './template-images.mjs';
import {
  LINE_COMMENT,
  LINE_COMMENTS,
  PART_KINDS,
  STYLE_FILE,
  TAXONOMY,
  designParts,
  importedPackage,
  parsePartId,
  partId,
  projectFiles,
  readShared,
  readTaxonomy,
  trackedTemplates,
} from './templates.mjs';
import { byCodePoint } from './skills.mjs';

const require = createRequire(import.meta.url);
const REPO = join(import.meta.dirname, '..', '..');

/** The MCP index, which records every API page and what each documents. */
export const INDEX = join(REPO, 'bestax-mcp', 'data', 'catalog.json');

/**
 * A source file a template's code is in. A declaration file (`.d.ts`) runs
 * nothing, so its imports use nothing either.
 */
export const SOURCE_FILE = /(?<!\.d)\.(?:[cm]?[jt]sx?)$/;

/** The taxonomy's facet whose values this module works out. */
export const USES_FACET = 'uses';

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
 * The HTML elements a template's own code may write in place of a bestax
 * component, which the custom pieces list: a form control, and an `<a>`
 * made to look or act like a button (Bulma's `button` class, or
 * `role="button"`), listed as `a`. A hidden input draws nothing and is left
 * out.
 */
export const CONTROLS = ['button', 'input', 'select', 'textarea', 'a'];

/** An attribute of a JSX element, by name, or undefined. */
function jsxAttribute(node, name) {
  const t = loadTs();
  return node.attributes.properties.find(
    attr => t.isJsxAttribute(attr) && attr.name.getText() === name
  );
}

/** Every string an attribute's value holds, a literal anywhere in it. */
function attributeStrings(attr) {
  const t = loadTs();
  const strings = [];
  const visit = node => {
    const text = literalText(node);
    if (text !== null) strings.push(text);
    else if (t.isTemplateExpression(node)) {
      strings.push(
        node.head.text,
        ...node.templateSpans.map(span => span.literal.text)
      );
    }
    t.forEachChild(node, visit);
  };
  if (attr?.initializer) visit(attr.initializer);
  return strings;
}

/** The control (CONTROLS) a JSX element writes, or null. */
function controlOf(node) {
  const t = loadTs();
  if (!t.isJsxOpeningElement(node) && !t.isJsxSelfClosingElement(node)) {
    return null;
  }
  if (!t.isIdentifier(node.tagName)) return null;
  const tag = node.tagName.text;
  if (!CONTROLS.includes(tag)) return null;
  if (tag === 'input') {
    const type = attributeStrings(jsxAttribute(node, 'type'));
    return type.length === 1 && type[0] === 'hidden' ? null : tag;
  }
  if (tag !== 'a') return tag;
  const classes = attributeStrings(jsxAttribute(node, 'className'))
    .join(' ')
    .split(/\s+/);
  const role = attributeStrings(jsxAttribute(node, 'role'));
  return classes.includes('button') || role.includes('button') ? tag : null;
}

/**
 * The one value in `values`, or null for none or several. The constants a
 * file sets are read by name alone, so a name set to two strings in two
 * places could be either.
 */
const only = values => (values?.size === 1 ? [...values][0] : null);

/**
 * What one file imports and embeds: `imports` maps each module specifier to
 * the names it takes from it (the exported name, not a local alias),
 * `embeds` lists each `<iframe src>` written as a literal, or as a constant
 * the file sets to one string, and `controls` each control (CONTROLS) it
 * writes, once for each time it writes one.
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
  const controls = [];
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
        if (text !== null) {
          if (!constants.has(node.name.text)) {
            constants.set(node.name.text, new Set());
          }
          constants.get(node.name.text).add(text);
        }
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
    const control = controlOf(node);
    if (control) controls.push(control);
    t.forEachChild(node, visit);
  };
  visit(sf);
  for (const src of srcs) {
    const text = t.isIdentifier(src)
      ? only(constants.get(src.text))
      : literalText(src);
    if (text !== null) embeds.push(text);
  }
  return { imports, embeds, controls };
}

/**
 * What a project's `files`, `[path, source]` pairs, import, by package:
 * `imports` maps each package to the names taken from it or any of its
 * subpaths, `embeds` lists every `<iframe src>`, and `controls` maps each
 * file that writes a control (CONTROLS) to the ones it writes. A relative
 * import, a Node builtin and a protocol such as `virtual:` name no package,
 * so they are left out. Only source files (SOURCE_FILE) are read.
 */
export function scanSources(files) {
  const imports = new Map();
  const embeds = new Set();
  const controls = new Map();
  for (const [path, source] of files) {
    if (!SOURCE_FILE.test(path)) continue;
    const found = fileImports(path, source);
    if (found.controls.length) controls.set(path, found.controls);
    for (const [specifier, names] of found.imports) {
      const pkg = importedPackage(specifier);
      if (!pkg) continue;
      if (!imports.has(pkg)) imports.set(pkg, new Set());
      for (const name of names) imports.get(pkg).add(name);
    }
    for (const src of found.embeds) embeds.add(src);
  }
  return { imports, embeds: [...embeds].sort(byCodePoint), controls };
}

/**
 * The categories of a template's custom pieces (customOf), each by its key
 * in `custom` and its label, in the order the report and the gallery list
 * them.
 */
export const CUSTOM_CATEGORIES = [
  { key: 'blocks', label: 'Blocks' },
  { key: 'scenes', label: 'Scenes' },
  { key: 'composites', label: 'Composites' },
  { key: 'styles', label: 'Custom styles' },
  { key: 'controls', label: 'Hand-built controls' },
];

/** A control (CONTROLS) as a reader names it: `<button>`, or `<a>` as a button. */
export const controlLabel = element =>
  element === 'a' ? '<a> as a button' : `<${element}>`;

/**
 * How many style rules a stylesheet holds: each rule with a selector,
 * nested ones and those inside an at-rule such as `@media` included, and
 * no at-rule itself (`@font-face`, `@keyframes` and its frames). Comments
 * and strings are left out first, so a brace in either counts nothing, and
 * in Sass and Less (by the file's `path`) line comments and interpolations
 * too. Sass's indented syntax has no braces, so it counts none.
 */
export function ruleCount(css, path = '') {
  let text = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, '""');
  // Sass and Less: a line comment is no code, and an interpolation (`#{…}`,
  // Less's `@{…}`) is part of a name or a value, not a block. Strings went
  // first, so a `//` in one is gone already.
  if (LINE_COMMENTS.test(path)) {
    text = text.replace(LINE_COMMENT, '$1').replace(/[#@]\{[^{}]*\}/g, 'x');
  }
  const open = [];
  let count = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '{') {
      const prelude = text.slice(start, i).trim();
      const kind = prelude.startsWith('@')
        ? /^@(?:-[a-z]+-)?keyframes\b/.test(prelude)
          ? 'keyframes'
          : 'at-rule'
        : open.at(-1) === 'keyframes'
          ? 'frame'
          : 'rule';
      if (kind === 'rule') count++;
      open.push(kind);
      start = i + 1;
    } else if (char === '}') {
      open.pop();
      start = i + 1;
    } else if (char === ';') start = i + 1;
  }
  return count;
}

/**
 * A template's custom pieces (#2720's standing rule), from its project's
 * `files` (`{ path, content }`, as projectFiles gives them), the paths that
 * are the template's own (`own`, a Set), the `controls` of a scan of the
 * project (scanSources) and the parts that are no piece of its design
 * (`internal`, part ids such as `scene:scene-kit`, as designParts in
 * templates.mjs leaves them out):
 *
 * - `blocks` and `scenes`: the name of each part the project holds, sorted,
 *   but those in `internal`;
 * - `composites`: each file in the template's own `src/composites/`;
 * - `styles`: each of the template's own stylesheets, as `{ path, rules }`
 *   (ruleCount);
 * - `controls`: each control (CONTROLS) the template's own code writes, as
 *   `{ element, count, files }`, in CONTROLS' order.
 */
export function customOf(files, own, controls, internal = new Set()) {
  const parts = kind => {
    const into = `${PART_KINDS[kind].into}/`;
    const names = new Set();
    for (const { path } of files) {
      if (!path.startsWith(into)) continue;
      const name = path.slice(into.length).split('/')[0];
      if (!internal.has(partId(kind, name))) names.add(name);
    }
    return [...names].sort(byCodePoint);
  };
  const mine = files.filter(file => own.has(file.path));
  const found = new Map();
  for (const [path, elements] of controls) {
    if (!own.has(path)) continue;
    for (const element of elements) {
      if (!found.has(element)) found.set(element, { count: 0, files: [] });
      const entry = found.get(element);
      entry.count++;
      if (!entry.files.includes(path)) entry.files.push(path);
    }
  }
  return {
    blocks: parts('block'),
    scenes: parts('scene'),
    composites: mine
      .map(file => file.path)
      .filter(path => path.startsWith('src/composites/'))
      .sort(byCodePoint),
    styles: mine
      .filter(file => STYLE_FILE.test(file.path))
      .map(file => ({
        path: file.path,
        rules: ruleCount(file.content.toString('utf8'), file.path),
      }))
      .sort((a, b) => byCodePoint(a.path, b.path)),
    controls: CONTROLS.filter(element => found.has(element)).map(element => ({
      element,
      count: found.get(element).count,
      files: found.get(element).files.sort(byCodePoint),
    })),
  };
}

/**
 * The index's pages, readable by any name a package exports: `pages` lists
 * every page as the index records it (`name`, `kind`, `package`,
 * `category`, `slug`), and `lookup(pkg, name)` gives the page `name` reaches
 * in `pkg`, or null for a name no page documents and none matches.
 *
 * A name is looked up alone, since no two packages export the same one:
 * gen-api-docs stops on such a name (`exportOwners` in props-extract.mjs).
 * So a name that reaches a page of another package reaches none in `pkg`.
 *
 * @param {object} catalog The MCP index's catalog.json, parsed.
 */
export function componentIndex(catalog) {
  const pages = catalog.components.map(
    ({ name, kind, package: pkg, category, slug }) => ({
      name,
      kind,
      package: pkg,
      category,
      slug,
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
 * The Uses facet's rules, from the taxonomy: each value's id, in the
 * taxonomy's order, with its `from` (undefined where it has none, which
 * usesRuleProblems reports). Empty for a taxonomy with no Uses facet.
 */
export function usesRules(taxonomy) {
  const facet = taxonomy?.facets?.find(({ id }) => id === USES_FACET);
  return Object.fromEntries(
    (facet?.values ?? []).map(value => [value.id, value.from])
  );
}

/**
 * The names a rule lists under `key`, or none when it lists them in any
 * other shape, which usesRuleProblems reports.
 */
const ruleList = (from, key) =>
  Array.isArray(from?.[key])
    ? from[key].filter(name => typeof name === 'string' && name !== '')
    : [];

/** How an embed is written: a host with a dot, then an optional path. */
const EMBED = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s?#:]*)?$/;

/** A component or helper as a usage lists it: its page, or its own name. */
const entryOf = (page, pkg, name) =>
  page
    ? { name: page.name, package: page.package, slug: page.slug }
    : { name, package: pkg, slug: null };

/**
 * What a scan (scanSources) adds up to, by `rules` (usesRules) and `index`
 * (componentIndex):
 *
 * - `packages`: every package imported, sorted;
 * - `components`: each component used from a package the index documents,
 *   as `{ name, package, slug }`, `slug` being its API page's
 *   (`components/card`), sorted by name;
 * - `helpers`: each hook, function or constant used, the same way, with a
 *   null `slug` for an export no page documents;
 * - `uses`: the Uses values whose rule matches, in the rules' order.
 */
export function usageOf(scan, index, rules) {
  const documented = new Set(index.pages.map(page => page.package));
  const components = new Map();
  const helpers = new Map();
  const pages = new Map();
  for (const [pkg, names] of scan.imports) {
    if (!documented.has(pkg)) continue;
    for (const name of names) {
      const page = index.lookup(pkg, name);
      const entry = entryOf(page, pkg, name);
      if (page) pages.set(page.name, page);
      if (page?.kind === 'component') components.set(entry.name, page);
      else helpers.set(entry.name, entry);
    }
  }
  const matches = from =>
    [
      ruleList(from, 'packages').some(pkg => scan.imports.has(pkg)),
      ruleList(from, 'components').some(name => components.has(name)),
      [...pages.values()].some(page =>
        ruleList(from, 'categories').includes(page.category)
      ),
      scan.embeds.some(src => isUrlOnHosts(src, ruleList(from, 'embeds'))),
    ].some(Boolean);
  const sorted = map =>
    [...map.keys()]
      .sort(byCodePoint)
      .map(name => entryOf(map.get(name), null, name));
  return {
    packages: [...scan.imports.keys()].sort(byCodePoint),
    components: sorted(components),
    helpers: [...helpers.keys()]
      .sort(byCodePoint)
      .map(name => helpers.get(name)),
    uses: Object.entries(rules)
      .filter(([, from]) => matches(from))
      .map(([id]) => id),
  };
}

/** The keys a Uses rule may have, each a list of names. */
export const RULE_KEYS = ['packages', 'components', 'categories', 'embeds'];

/**
 * Problems with `rules` (usesRules) against `index`, each a rule that could
 * never match, or one that reads other than it is written: a value with no
 * rule, or one that names nothing; a key the rule may not have, or one that
 * is not a list of names; a component or category no API page has; a
 * package written as no import names one, or a bestax package the index
 * does not document; and an embed that is no host.
 */
export function usesRuleProblems(rules, index) {
  const components = index.pages.filter(page => page.kind === 'component');
  const bestax = new Set(index.pages.map(page => page.package));
  const problems = [];
  for (const [id, from] of Object.entries(rules)) {
    const at = `the Uses value "${id}" in ${TAXONOMY}`;
    if (from === undefined) {
      problems.push(
        `${at} has no \`from\`, so no template ever gets it; give it the ` +
          `rule its value comes from (${RULE_KEYS.join(', ')})`
      );
      continue;
    }
    if (!RULE_KEYS.some(key => ruleList(from, key).length)) {
      problems.push(
        `${at} has a \`from\` that names nothing, so no template ever gets ` +
          `it; name what gives it (${RULE_KEYS.join(', ')})`
      );
    }
    for (const [key, names] of Object.entries(from)) {
      if (!RULE_KEYS.includes(key)) {
        problems.push(
          `${at} has \`from.${key}\`, which no rule reads; use ` +
            RULE_KEYS.join(', ')
        );
      } else if (
        !Array.isArray(names) ||
        !names.every(name => typeof name === 'string' && name !== '')
      ) {
        problems.push(`${at}: \`from.${key}\` must be a list of names`);
      }
    }
    for (const name of ruleList(from, 'components')) {
      if (!components.some(page => page.name === name)) {
        problems.push(
          `${at} names the component ${name}, which no API page documents; ` +
            'name the component as its page is titled'
        );
      }
    }
    for (const category of ruleList(from, 'categories')) {
      if (!index.pages.some(page => page.category === category)) {
        problems.push(
          `${at} names the category ${category}, which holds no API page; ` +
            'name a folder under docs/docs/api/'
        );
      }
    }
    for (const name of ruleList(from, 'packages')) {
      if (importedPackage(name) !== name) {
        problems.push(
          `${at} names the package ${name}, which no import names that way; ` +
            'give the name npm installs it under'
        );
      } else if (name.startsWith('@allxsmith/') && !bestax.has(name)) {
        problems.push(
          `${at} names the package ${name}, which is no bestax package the ` +
            `MCP index documents (${[...bestax].join(', ')})`
        );
      }
    }
    for (const embed of ruleList(from, 'embeds')) {
      if (!EMBED.test(embed)) {
        problems.push(
          `${at} has the embed ${embed}, which is no host; write a host and ` +
            'an optional path, as ALLOWED_HOSTS in ' +
            'scripts/lib/template-images.mjs does (`google.com/maps`)'
        );
      }
    }
  }
  return problems;
}

/**
 * A project's `files` less those of the parts `ids` name (part ids, such as
 * `block:page-viewer`), each part's folder in the project (`<into>/<name>/`).
 */
export function withoutParts(files, ids) {
  const folders = [...ids].map(id => {
    const { kind, name } = parsePartId(id);
    return `${PART_KINDS[kind].into}/${name}/`;
  });
  return files.filter(
    file => !folders.some(folder => file.path.startsWith(folder))
  );
}

/** A template's project files, as projectFiles gives them, as source text. */
export const sourcesOf = files =>
  files
    .filter(file => SOURCE_FILE.test(file.path))
    .map(file => [file.path, file.content.toString('utf8')]);

/**
 * What the template `slug` in the checkout at `root` uses (usageOf), read
 * from the standalone project projectFiles gives, in memory. Pass `tracked`
 * (trackedTemplates), `taxonomy` (readTaxonomy's), `index`
 * (readComponentIndex) and `shared` (readTemplates') to reuse them across
 * templates; each is read when left out. A taxonomy that cannot be read
 * gives no Uses values.
 *
 * The usage also carries the template's custom pieces, as `custom`
 * (customOf).
 *
 * @returns {Promise<{packages: string[], components: Array<{name: string,
 *   package: string, slug: string}>, helpers: Array<{name: string, package:
 *   string, slug: string|null}>, uses: string[], custom: object}>}
 */
export async function templateUsage(
  root,
  slug,
  {
    tracked = trackedTemplates(root),
    taxonomy = readTaxonomy(root, { tracked }).taxonomy,
    index = readComponentIndex(),
    shared = readShared(root, tracked),
  } = {}
) {
  const files = await projectFiles(root, slug, { tracked, shared });
  // The parts the project holds that are no piece of the template's own
  // design: the internal ones, and what it holds only through them.
  const design = designParts(root, slug, shared);
  const chrome = new Set(
    [...shared.parts.keys()].filter(id => !design.has(id))
  );
  const scan = scanSources(sourcesOf(withoutParts(files, chrome)));
  // The template's own files sit at the same paths in its project, which
  // projectFiles has just found the template's folder for.
  const own = new Set(shared.own.get(slug).map(file => file.path));
  return {
    ...usageOf(scan, index, usesRules(taxonomy)),
    custom: customOf(files, own, scan.controls, chrome),
  };
}
