/**
 * Shared types for the bestax-migrate codemod platform.
 *
 * Each source library (e.g. react-bulma-components) contributes a declarative
 * mapping table plus a jscodeshift transform that consumes it. Everything the
 * transform cannot convert safely is annotated with a `TODO(bestax-migrate)`
 * comment and collected into the run report.
 */

import type { API, FileInfo } from 'jscodeshift';

/**
 * How completely a source-library component converts to bestax-bulma.
 *
 * - `mapped`  — converts fully; no follow-up expected.
 * - `partial` — converts, but some props or structures are left as TODOs.
 * - `todo`    — no bestax equivalent; usage is annotated and left in place.
 */
export type MappingStatus = 'mapped' | 'partial' | 'todo';

/** A declarative action to apply to a single JSX prop. */
export interface PropAction {
  /** Rename the attribute, keeping its value. */
  rename?: string;
  /** Remap literal string values (applied after `numberToString`). */
  valueMap?: Record<string, string>;
  /**
   * Changes `valueMap` semantics: matched literal values become bare boolean
   * prop(s) named by the mapped value (space-separated for several), and the
   * original attribute is removed. Unmatched literal values are left as-is
   * unless listed in `valueTodo`; non-literal values get a TODO.
   */
  valueToProp?: boolean;
  /** Convert a numeric literal value to its string form ({4} → "4"). */
  numberToString?: boolean;
  /**
   * Remove the attribute when its literal value is falsy (`0`, `false`,
   * `''`), for a helper the source wrote no class for with one. After a
   * spread, whose own value it overrides, it becomes `{undefined}` instead,
   * where the prop keeps its name in bestax. A dynamic value stays as
   * written, and a `numberToString` TODO says to leave the prop off where the
   * value is falsy.
   */
  dropFalsy?: boolean;
  /**
   * Replace a boolean (valueless) attribute with `name="value"`, or with a
   * bare boolean `name` when `value` is omitted.
   */
  booleanToProp?: { name: string; value?: string };
  /**
   * Replace a boolean (valueless / `true`) attribute with this Bulma class,
   * merged into `className` — for a modifier bestax has no prop for but
   * Bulma v1 still ships. A `false` value is dropped; a dynamic one is a TODO.
   */
  toClass?: string;
  /**
   * Replace a literal string attribute with `prefix + value` merged into
   * `className` (`isSize="large"` → `is-large`). A dynamic value is a TODO.
   */
  toClassPrefix?: string;
  /**
   * The string values bestax takes for this prop. One of them passes through
   * unchanged; any other value, or one the codemod cannot read, stays as
   * written with a TODO that lists these. For a source that types the prop as
   * any string where bestax has a closed union.
   */
  allowed?: readonly string[];
  /** Remove the attribute entirely. */
  drop?: boolean;
  /** Leave the attribute as-is and attach a TODO with this hint. */
  todo?: string;
  /**
   * TODO hints keyed by specific literal values; other values convert
   * normally. Takes precedence over `valueMap` for the listed values.
   */
  valueTodo?: Record<string, string>;
}

/** Mapping for one source-library component (or compound sub-component). */
export interface ComponentMapping {
  status: MappingStatus;
  /**
   * Target bestax-bulma JSX name, dotted for compounds (`Card.FooterItem`).
   * The first segment is the import added to `@allxsmith/bestax-bulma`.
   * Omitted when `status` is `todo` or a `special` handler chooses the target.
   */
  target?: string;
  /** Hint attached to the TODO comment when `status` is `todo`. */
  todo?: string;
  /** Key of a structural handler in the transform (align-based targets etc.). */
  special?: string;
  /** Per-prop actions, applied before the universal modifier-prop pass. */
  props?: Record<string, PropAction>;
  /** Compound sub-components keyed by their source-library name. */
  subs?: Record<string, ComponentMapping>;
}

/** One annotation left in the code, mirrored into the run report. */
export interface TodoEntry {
  file: string;
  line: number | null;
  rule: string;
  message: string;
}

/** Per-file outcome of a transform run. */
export interface FileResult {
  file: string;
  changed: boolean;
  todos: TodoEntry[];
  /** Why the file could not be parsed or transformed, when it couldn't. */
  error?: string;
}

/** Collects TODO entries for the file currently being transformed. */
export interface TodoCollector {
  add(entry: TodoEntry): void;
}

/**
 * Which stylesheet target CSS/SCSS rewrites aim at:
 * - `bestax` (default): the recommended `@allxsmith/bestax-bulma/bestax.css`
 *   combined bundle (Bulma v1 + extras; bulma comes as a transitive dep).
 * - `bulma`: plain `bulma/css/bulma.min.css` plus a separate extras import.
 * - `keep`: leave existing bulma stylesheet imports untouched.
 */
export type CssMode = 'bestax' | 'bulma' | 'keep';

/** Options threaded through to transforms by the CLI and the tests. */
export interface TransformOptions {
  collector?: TodoCollector;
  cssMode?: CssMode;
  /**
   * Whether the run also updates package.json (false under `--no-deps`).
   * The stylesheet transform's messaging depends on it: it may only claim a
   * dependency was removed when the manifest step actually runs. A transform
   * counts on the bestax-bulma that step adds only while it runs
   * (`_shared/bestax-floor.ts`). Undefined is treated as the CLI default
   * (deps on).
   */
  deps?: boolean;
  [key: string]: unknown;
}

/** Options for the package.json dependency updater. */
export interface DepsOptions {
  cssMode?: CssMode;
  /** True when migrated sources still reference `bulma/…` specifiers. */
  bulmaReferenced?: boolean;
  /**
   * True when a file under the run's paths still imports the SOURCE library:
   * a trimmed, TODO-annotated import the transform kept, one it couldn't
   * rewrite, or a file it couldn't parse or doesn't read (`.vue`, `.astro`).
   * Removing the package from the
   * manifest while those remain leaves them unresolvable after the install
   * step the report tells the user to run.
   */
  sourceStillImported?: boolean;
}

/** The standard jscodeshift transform contract. */
export type Transform = (
  fileInfo: FileInfo,
  api: API,
  options: TransformOptions
) => string | undefined;

/** Text-level transform for stylesheet files (.scss/.sass). */
export type StylesTransform = (
  filePath: string,
  source: string,
  collector: TodoCollector | undefined,
  options: TransformOptions
) => string | null;

/** What converting one HTML page came to. */
export interface HtmlResult {
  /** Where its module goes: beside the page, which stays as it was. */
  outputPath: string;
  /** The module, or null when nothing is written. */
  output: string | null;
}

/** An HTML page → a new module beside it. */
export type HtmlTransform = (
  filePath: string,
  source: string,
  collector: TodoCollector | undefined,
  options: TransformOptions
) => HtmlResult;

/** package.json updater; returns the changed manifest or null. */
export type DependenciesUpdate = (
  filePath: string,
  pkg: Record<string, unknown>,
  collector: TodoCollector | undefined,
  options: DepsOptions
) => Record<string, unknown> | null;

/** A migration source registered with the CLI. */
export interface MigrationSource {
  /** CLI name, e.g. `react-bulma-components`. */
  name: string;
  /** Human-readable label for the report header. */
  label: string;
  /**
   * The npm package this source migrates away from, when it is not `name`.
   * `null` for a source with no package to move off: nothing is looked for
   * in imports, and the manifest pass is never told the source is still
   * imported.
   */
  packageName?: string | null;
  /**
   * Facts about the project, read once from the run's targets and passed to
   * every transform call as options.
   */
  analyzeProject?: (targets: string[]) => object;
  /** The `--css` mode when the run names none; `bestax` when omitted. */
  defaultCssMode?: CssMode;
  /**
   * For a source with no package: the 1-based line of the first thing in an
   * unparseable file (`.mdx`, `.vue`, …) that the source would have converted,
   * or null. Such files are reported, never rewritten.
   */
  findUnsupportedReference?: (text: string) => number | null;
  /**
   * Which of the unparseable formats `findUnsupportedReference` scans; all
   * of them when omitted.
   */
  unsupportedExtensions?: readonly string[];
  transform: Transform;
  transformStyles?: StylesTransform;
  /**
   * The HTML page extensions the source converts (`html`, `htm`), without
   * the dot. A page named on the command line always converts; a folder
   * walk takes one only when `--extensions` lists its extension.
   */
  htmlExtensions?: readonly string[];
  /** Converts a page, for a source with `htmlExtensions`. */
  transformHtml?: HtmlTransform;
  /**
   * For a page a folder walk found but `--extensions` left out: a report
   * entry when it carries what the source would convert, else null.
   */
  excludedHtml?: (filePath: string, source: string) => TodoEntry | null;
  updateDependencies?: DependenciesUpdate;
}
