/**
 * Loaders for the generated index in `data/`.
 *
 * Everything here is lazy and cached. A stdio server is spawned fresh by every
 * client, so startup cost is paid on every session: the catalog (~76 KB) is the
 * only file read eagerly, and a component's own file is pulled the first time a
 * tool asks for it.
 *
 * Nothing in this module is written by hand — regenerate with `pnpm gen:mcp`.
 */
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BulmaClassTable } from './bulma-classes.js';

/** Bumped by the generator when the shape changes incompatibly. */
export const SUPPORTED_SCHEMA_VERSION = 3;

export interface PropRow {
  name: string;
  type: string;
  default: string | null;
  description: string;
  required: boolean;
  inherited: boolean;
  deprecated: boolean;
  deprecationNote?: string;
  /** Docs slug defining a value union too large to inline, e.g. Bulma colors. */
  valuesRef?: string;
}

export interface TypeDef {
  name: string;
  expansion: string;
  summary: string;
}

/** A field of an interface a props table names, as a props table row gives it. */
export interface TypeField {
  name: string;
  type: string;
  default: string | null;
  description: string;
  required: boolean;
  deprecated?: boolean;
  deprecationNote?: string;
  /** Docs slug defining a value union too large to inline, e.g. Bulma colors. */
  valuesRef?: string;
}

/**
 * A package type a props table names by name alone, such as `ChartBand` in
 * `bands: ChartBand[]`, as the API page footnotes it under **Types:**: an
 * alias with its definition, or an interface with its fields and the types
 * outside the packages it is built on (#2573).
 */
export type NamedTypeDef =
  | {
      name: string;
      kind: 'alias';
      definition: string;
      summary: string;
      /** Docs slug listing the values a label in the definition stands for. */
      valuesRef?: string;
    }
  | {
      name: string;
      kind: 'interface';
      summary: string;
      fields: TypeField[];
      extends?: string[];
    };

/**
 * What an export documented with another component is to it: the bare control
 * it renders (`InputBase`, for `Input`), or one its page imports beside it
 * (`CarouselItem`, for `Carousel`).
 */
export type Standalone = 'base' | 'companion';

export interface Part {
  /**
   * Dot-path: `Navbar`, `Navbar.Brand`. A standalone part is named as it is
   * exported: `InputBase`.
   */
  path: string;
  summary: string;
  /** Set when the sub-component is also exported standalone. */
  component: string | null;
  props: PropRow[];
  extraProps: PropRow[];
  catchAll: string | null;
  types: TypeDef[];
  /** The package types its props name by name alone, with their fields. */
  typeDefs?: NamedTypeDef[];
  /** It takes no props at all, not even its element's attributes. */
  noProps?: boolean;
  /** Set on an export of its own that the record documents; see `Standalone`. */
  standalone?: Standalone;
  /**
   * Where the helper props go, from the props type's `@helperProps`, when that
   * is not the element the catch-all's attributes go to: `Checkbox` puts them
   * on its outer `<label>` and the rest on the `<input>`.
   */
  helperPropsNote?: string;
}

/**
 * An export with no catalog entry of its own, and where its table is: a part of
 * another record, a standalone one (`InputBase`) or a sub-component that is also
 * exported on its own (`Thead`, as `Table.Thead`). A name an import line gives
 * beside its component that is no part at all, such as the hook `useDataTable`,
 * has no table and no `path` (#1465).
 */
export interface DocumentedWith {
  /** The record that documents it. */
  component: string;
  /** Its part in that record, unless it is no part. */
  path?: string;
  /** Its one-line purpose, for search. */
  purpose: string;
  /** Set when the part is a standalone one. */
  standalone?: Standalone;
  /**
   * The heading of the section of the record's page that documents a name
   * with no `path`, or the title of an example that calls it.
   */
  section?: string;
}

export interface CssVar {
  css: string;
  sass: string | null;
  default: string;
  /**
   * Where the default is declared, which decides where an override must go:
   * `root` — the component's own class (override there or via className);
   * `compound` — a compound selector like `.button.link-button` (a lone
   * className class loses at 0-1-0 vs 0-2-0);
   * `root-and-element`: the component's own class and, listed with it, one
   * of its elements that declares them again and takes nothing from it
   * (Combobox's portaled `.combobox-menu.is-portal`), so both need setting;
   * `element` — a constituent element like `.tooltip-content` (className and
   * the style prop are only inherited and lose);
   * `global` — `:root`, so the theme owns it.
   */
  scope: 'root' | 'root-and-element' | 'compound' | 'element' | 'global';
}

export interface Example {
  title: string;
  code: string;
  /**
   * What the code leaves to the reader, printed as its first comment line: a
   * picture from the docs site's `/img/`, which the reader's own app serves.
   * Kept out of `code` so search, which reads `code`, never matches its words.
   */
  note?: string;
}

export interface ComponentRecord {
  name: string;
  kind: 'component' | 'helper';
  category: string;
  slug: string;
  docsUrl: string;
  summary: string;
  /**
   * The package its import names: `@allxsmith/bestax-bulma`, or one beside it
   * such as `@allxsmith/bestax-charts`, which `Catalog.packages` describes.
   */
  package: string;
  import: string;
  examples: Example[];
  accessibility: string | null;
  related: string[];
  storybook: string | null;
  parts: Part[];
  cssVars: CssVar[];
  /**
   * The component whose element this one renders (`Button`, for LinkButton), so
   * that component's variables style this one too, for the colors and modifiers it
   * accepts. Absent when it renders its own.
   */
  cssVarsFrom?: string;
  /**
   * Its page's `## Theming` section, for a component whose variables no
   * stylesheet registers, so `cssVars` has none of them: a chart reads
   * `--bulma-chart-*` ones, which its page lists.
   */
  theming?: string;
  sourceFile?: string;
  rootClass?: string | null;
  /**
   * The whole page, for a page written as prose (`helpers/`). A hook's page is
   * all it has; a component documented there (Theme) has its props table too.
   */
  doc?: string;
  /** A hook's `## API` signature block, its answer to a props table. */
  api?: string | null;
  /**
   * The helper props most components take, with what each does, on the page
   * that documents them (useBulmaClasses), which search_bestax reads.
   */
  helperProps?: PropRow[];
}

export interface CatalogEntry {
  name: string;
  kind: 'component' | 'helper';
  category: string;
  purpose: string;
  slug: string;
  /** As on its record. */
  package: string;
  import: string;
  compound: boolean;
  propCount: number;
  exampleCount: number;
}

/** One package an app adds, or a peer of one. */
export interface InstallEntry {
  name: string;
  /** The range the package takes this peer over, from its manifest. */
  range?: string;
  /** The peer that takes this one, for a peer's peer (`react-is`, of `recharts`). */
  peerOf?: string;
  /**
   * A package the app has that `peerOf` takes over the same range, so the
   * version of this one at that package's major is one it takes (`react`).
   */
  follows?: string;
  /**
   * The majors of `follows` an app can have, lowest first, for a command to
   * pin this one to: an unpinned `react-is` is the newest, which misreads an
   * older React's elements.
   */
  majors?: number[];
}

/** A package the index documents, and what an app using the library adds to use it. */
export interface PackageInfo {
  name: string;
  /** Where its docs start, from its manifest's `homepage`. */
  homepage?: string;
  /** The package, then the peers an app using the library lacks. */
  install: InstallEntry[];
  /** Its peers an app using the library has, with the range it takes each over. */
  needs: { name: string; range: string }[];
}

export interface Catalog {
  schemaVersion: number;
  /** The library, the one package whose version the index is stamped with. */
  generatedFrom: { package: string; version: string };
  /** Every package the index documents, the library first. */
  packages: PackageInfo[];
  docsBase: string;
  categories: { id: string; label: string; components: string[] }[];
  components: CatalogEntry[];
  /**
   * Every component that declares a variable. The one the variable is named after
   * comes first when there is one (`--bulma-dateinput-*` is DateInput's, though
   * DateTimeInput declares it too), and the rest follow in code-point order.
   */
  cssVarIndex: Record<string, string[]>;
  /**
   * The exports a record documents that have no entry here, so a name an answer
   * hands out (an import line's `CarouselItem`, a lookup's `InputBase`) is a name
   * the tools answer for.
   */
  documentedWith: Record<string, DocumentedWith>;
}

export interface SkillFile {
  id: string;
  file: string;
}

export interface Skill {
  name: string;
  description: string;
  /** `bestax-theming` -> `theming`, the name an MCP client shows for the prompt. */
  promptName: string;
  dir: string;
  references: SkillFile[];
  examples: SkillFile[];
}

const HERE = dirname(fileURLToPath(import.meta.url));
/** `dist/data.js` and `src/data.ts` are both one level under the package root. */
export const DATA_DIR = join(HERE, '..', 'data');

const readJson = async <T>(path: string): Promise<T> =>
  JSON.parse(await readFile(path, 'utf8')) as T;

/**
 * The index and the server ship in the same tarball, so a mismatch here is a
 * broken build rather than a user running something stale. Fail loudly instead
 * of serving half of every field.
 */
export function assertSchema(catalog: Catalog): Catalog {
  if (catalog.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    throw new Error(
      `bestax-mcp: data/catalog.json is schema version ${catalog.schemaVersion}, ` +
        `but this server understands ${SUPPORTED_SCHEMA_VERSION}. Reinstall bestax-mcp.`
    );
  }
  return catalog;
}

let catalogPromise: Promise<Catalog> | null = null;

export function loadCatalog(): Promise<Catalog> {
  catalogPromise ??= readJson<Catalog>(join(DATA_DIR, 'catalog.json')).then(
    assertSchema
  );
  return catalogPromise;
}

const componentCache = new Map<string, Promise<ComponentRecord>>();

/**
 * A name as a model writes it, without the JSX around it: `<Button>`,
 * `<Button />` and ` Button ` are all `Button`. Trimmed again after the tag is
 * stripped, since the self-closing form leaves the space before `/>` behind,
 * and that space made `<Button />` an unknown component.
 */
function cleanName(input: string): string {
  return input
    .trim()
    .replace(/^<|\/?>$/g, '')
    .trim();
}

/**
 * Resolve a user-supplied name to a real component.
 *
 * Tolerant on purpose — a model asks for `navbar`, `<Button>` or
 * `Navbar.Brand`, and refusing any of those wastes a round trip when the
 * intent is unambiguous.
 */
export async function resolveName(input: string): Promise<string | null> {
  const root = cleanName(input).split('.')[0];
  return lookupName(await loadCatalog(), root)?.component ?? null;
}

/**
 * What a name is in the index: a component with an entry, or an export
 * documented with one, as the index spells it. A name spelled exactly as the
 * index has it wins over one that matches in another letter case, so `toast`
 * is the function documented with Toast and `Toast` is the component.
 */
function lookupName(
  catalog: Catalog,
  name: string
): {
  component: string;
  documented?: { name: string; entry: DocumentedWith };
} | null {
  const { components, documentedWith } = catalog;
  const documented = (key: string) => ({
    component: documentedWith[key].component,
    documented: { name: key, entry: documentedWith[key] },
  });
  const exact = components.find(c => c.name === name);
  if (exact) return { component: exact.name };
  if (Object.hasOwn(documentedWith, name)) return documented(name);
  const lower = name.toLowerCase();
  const ci = components.find(c => c.name.toLowerCase() === lower);
  if (ci) return { component: ci.name };
  const key = Object.keys(documentedWith).find(k => k.toLowerCase() === lower);
  return key ? documented(key) : null;
}

/**
 * The export a name asks for when it is documented with another record
 * (`InputBase`, `Thead`, `useDataTable`), as the index spells it, with the part
 * that is its table when it has one. Null for a dot-path and for a component
 * with an entry of its own, which the generator never lists there.
 */
export async function documentedExport(
  input: string
): Promise<{ name: string; entry: DocumentedWith } | null> {
  const cleaned = cleanName(input);
  if (cleaned.includes('.')) return null;
  return lookupName(await loadCatalog(), cleaned)?.documented ?? null;
}

/**
 * The part a dot-path names (`Navbar.Brand`), or null for a plain name. Cleaned
 * the way `resolveName` cleans, so `<Navbar.Brand>` names it too.
 */
export function dotPath(input: string): string | null {
  const cleaned = cleanName(input);
  return cleaned.includes('.') ? cleaned : null;
}

/**
 * This server's own version, from the manifest that ships beside `dist/`. It is
 * what `serverInfo.version` reports: the version of the implementation, as the
 * protocol defines it, while the library version the index documents is in the
 * instructions and in every drift warning.
 */
export async function loadServerVersion(): Promise<string> {
  const pkg = await readJson<{ version: string }>(
    join(HERE, '..', 'package.json')
  );
  return pkg.version;
}

export function loadComponent(name: string): Promise<ComponentRecord> {
  let cached = componentCache.get(name);
  if (!cached) {
    cached = readJson<ComponentRecord>(
      join(DATA_DIR, 'components', `${name}.json`)
    );
    componentCache.set(name, cached);
  }
  return cached;
}

let bulmaClassesPromise: Promise<BulmaClassTable> | null = null;

/**
 * bestax-migrate's bulma-classes table. Read the first time
 * lookup_bulma_classes is called, like a component file: it is larger than
 * the catalog, and most sessions never ask.
 */
export function loadBulmaClasses(): Promise<BulmaClassTable> {
  bulmaClassesPromise ??= readJson<BulmaClassTable>(
    join(DATA_DIR, 'bulma-classes.json')
  ).then(table => {
    if (table.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
      throw new Error(
        `bestax-mcp: data/bulma-classes.json is schema version ` +
          `${table.schemaVersion}, but this server understands ` +
          `${SUPPORTED_SCHEMA_VERSION}. Reinstall bestax-mcp.`
      );
    }
    return table;
  });
  return bulmaClassesPromise;
}

let skillsPromise: Promise<Skill[]> | null = null;

/**
 * Skill bodies, memoised like every other loader in this file. `inlineStyleRule()` slices a
 * section out of bestax-layout-scaffold on every `get_helper_props` call and `nearMissRule()`
 * does the same on every unfiltered `list_components`; without this each of those re-read a
 * 15 KB file from disk. The bodies are immutable for the life of a stdio session.
 */
const skillFileCache = new Map<string, Promise<string>>();

export function loadSkills(): Promise<Skill[]> {
  skillsPromise ??= readJson<{ skills: Skill[] }>(
    join(DATA_DIR, 'skills.json')
  ).then(d => d.skills);
  return skillsPromise;
}

/**
 * A skill's SKILL.md or one of its reference/example files.
 *
 * Bodies are copied into `data/skills/` at build time (see
 * `scripts/sync-skills.mjs`) rather than committed, so a source checkout that
 * has not been built has the manifest but no bodies. Say so rather than
 * surfacing an ENOENT — the fix is `pnpm --filter bestax-mcp build`.
 */
export async function loadSkillFile(
  dir: string,
  relative = 'SKILL.md'
): Promise<string> {
  // Defence in depth: `relative` reaches these loaders from tool arguments, and
  // the manifest is the only thing allowed to name a file.
  if (relative.includes('..') || relative.startsWith('/')) {
    throw new Error(`bestax-mcp: refusing to read "${relative}"`);
  }
  const cacheKey = `${dir}/${relative}`;
  const hit = skillFileCache.get(cacheKey);
  if (hit) return hit;
  const path = join(DATA_DIR, 'skills', dir, relative);
  if (!existsSync(path)) {
    throw new Error(
      `bestax-mcp: ${dir}/${relative} is not in this build. Skill bodies are ` +
        `synced by \`pnpm --filter bestax-mcp build\`; a published tarball ` +
        `always carries them.`
    );
  }
  const read = readFile(path, 'utf8');
  skillFileCache.set(cacheKey, read);
  return read;
}

/** Test seam — the loaders memoise for the life of a stdio session. */
export function resetCaches(): void {
  catalogPromise = null;
  bulmaClassesPromise = null;
  skillsPromise = null;
  componentCache.clear();
  skillFileCache.clear();
}
