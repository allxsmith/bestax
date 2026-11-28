/**
 * The oldest @allxsmith/bestax-bulma release a migrated file can count on,
 * for the conversions that need a release newer than the first 5.x
 * (#2178: `Pagination.Ellipsis` keeps its class beside a `className` from
 * 5.78.4 on). Read once per run from every package.json the run touches.
 *
 * A file can count on a release when the package around it declares
 * bestax-bulma, where the manifest step reads it (`dependencies` or
 * `devDependencies`), with ranges that can't resolve below it, or declares
 * none there and is a package that step writes, which adds `BESTAX_RANGE`.
 * Anything else, a range or a manifest this can't read, `--no-deps`, a file
 * with no package around it, counts on nothing, and those conversions stay
 * refused. An override (`overrides`, `resolutions`, `pnpm.overrides`) that
 * pins bestax-bulma lower isn't read.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { ASTPath, Collection, JSCodeshift, JSXElement } from 'jscodeshift';
import { BESTAX_FLOOR } from './deps-common.js';
import { addTodo, jsxNameParts, type TransformContext } from './jsx-utils.js';
import { nameOf, namesRatherThanReads, patternNames } from './imports.js';
import {
  innermostAround,
  readManifests,
  type RunManifests,
} from './manifests.js';
import { compareVersions, rangeFloor } from './semver-range.js';

/* eslint-disable @typescript-eslint/no-explicit-any */

const NAME = '@allxsmith/bestax-bulma';
/** Where the manifest step looks for bestax-bulma (`addBestax`). */
const SECTIONS = ['dependencies', 'devDependencies'] as const;
/** The keys a package.json that only says how its files load holds. */
const FORMAT_KEYS = new Set([
  'type',
  'sideEffects',
  'main',
  'module',
  'browser',
  'types',
  'exports',
  'imports',
]);

export interface BestaxPackage {
  /** The package's directory, absolute. */
  dir: string;
  /**
   * The lowest release its declared bestax-bulma ranges admit, null when one
   * of them, or the manifest itself, can't be read, left out when it
   * declares none.
   */
  floor?: string | null;
  /** The run's manifest step writes this package.json. */
  written: boolean;
}

export function readBestaxPackages(targets: string[]): BestaxPackage[] {
  return bestaxPackagesOf(readManifests(targets));
}

/** The same, from the manifests a run has already found. */
export function bestaxPackagesOf({
  manifests,
  nearest,
}: RunManifests): BestaxPackage[] {
  const packages: BestaxPackage[] = [];
  for (const manifest of manifests) {
    const dir = path.dirname(manifest);
    const written = nearest.has(manifest);
    let pkg: Record<string, Record<string, unknown> | undefined>;
    try {
      // Read as the manifest step reads it, so one it can't update counts
      // on nothing.
      pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    } catch {
      packages.push({ dir, floor: null, written });
      continue;
    }
    // A package.json holding nothing but how its files load
    // (`{ "type": "module" }`) is no package: the one around it decides, and
    // a range the run writes into it installs nowhere.
    const keys = Object.keys(pkg);
    const formatOnly = keys.length > 0 && keys.every(k => FORMAT_KEYS.has(k));
    if (formatOnly && !written) continue;
    const declared = SECTIONS.map(section => pkg[section]?.[NAME]).filter(
      range => range !== undefined
    );
    const floors = declared.map(range =>
      typeof range === 'string' ? rangeFloor(range) : null
    );
    packages.push({
      dir,
      written: written && !formatOnly,
      ...(declared.length > 0 && {
        floor: floors.includes(null)
          ? null
          : (floors as string[]).sort(compareVersions)[0],
      }),
    });
  }
  return packages;
}

/**
 * Targets that keep their own class beside a `className` only from a
 * bestax-bulma release, by target. An older release writes the `className`
 * in place of the class that makes the element work. bulma-classes' class
 * map holds the same release as `classNameSince`.
 */
export const CLASSNAME_SINCE: Readonly<Record<string, string>> = {
  'Pagination.Ellipsis': '5.78.4',
};

/**
 * The release `target` keeps its class beside a `className` from, when
 * `floor` (`bestaxFloorFor`'s) doesn't reach it, or undefined when a
 * `className` is safe on it.
 */
export function classNameWaitsFor(
  target: string,
  floor: string | undefined
): string | undefined {
  const since = CLASSNAME_SINCE[target];
  if (since === undefined) return undefined;
  return floor && compareVersions(floor, since) >= 0 ? undefined : since;
}

/** What keeps an element off its bestax target (`heldForRelease`). */
export interface ReleaseHold {
  /** The release the target takes a `className` from. */
  since: string;
  /** A spread, rather than a `className` of its own, could replace its class. */
  spread: boolean;
}

/**
 * Why an element mapped onto `target` can't convert yet: the target keeps
 * its own class beside a `className` only from a release `floor` doesn't
 * reach, and the element carries a `className`, or a spread that may hold
 * one, which an older release writes in place of that class.
 */
export function heldForRelease(
  element: JSXElement,
  target: string | undefined,
  floor: string | undefined
): ReleaseHold | undefined {
  const since = target && classNameWaitsFor(target, floor);
  if (!since) return undefined;
  const attributes = element.openingElement.attributes ?? [];
  const spread = attributes.some(a => a.type === 'JSXSpreadAttribute');
  const own = attributes.some(
    a => a.type === 'JSXAttribute' && a.name.name === 'className'
  );
  return spread || own ? { since, spread } : undefined;
}

/** How a TODO opens about the release `target` takes a `className` from. */
export function releaseRaise(target: string, since: string): string {
  return `bestax \`${target}\` keeps its own class beside a \`className\` from @allxsmith/bestax-bulma ${since} on, and this project isn't sure to get ${since}`;
}

/**
 * The TODO on an element `heldForRelease` names: one that stays `source`'s,
 * or one that converted anyway when `source` is left out.
 */
export function releaseHoldMessage(
  target: string,
  { since, spread }: ReleaseHold,
  source?: string
): string {
  const carries = spread
    ? 'a spread whose contents the codemod cannot read, where a `className` would replace that class'
    : 'a `className`, which would replace that class';
  return `${releaseRaise(target, since)}, and this element carries ${carries}${releaseAsk(since, source)}`;
}

/**
 * How a release TODO ends: what to declare, and that the code stays
 * `source`'s until a re-run, or only what to declare when it converted.
 */
function releaseAsk(since: string, source?: string): string {
  const declare = `declare \`@allxsmith/bestax-bulma\` at \`^${since}\` or later`;
  return source
    ? `, so it stays ${source}'s: ${declare} and re-run`
    : `: ${declare}`;
}

/**
 * Decides, for a reference to a component as a value, whether it waits for
 * a release: where its `target` takes a `className` only from a release
 * `floor` doesn't reach (`classNameWaitsFor`), whatever renders the
 * reference can hand it one, which the codemod can't see. The returned
 * function then writes a `value-reference` TODO naming the release at `at`
 * and returns true when the reference stays `source`'s: `retain` is told
 * which import it keeps (the local's imported name, `'*'` for a namespace).
 * One reached through an alias stays only where the destructuring pass kept
 * the declaration it reads for it (it finds those with `heldAliasReaders`),
 * which the caller says with `canStay`; one that can't converts with the
 * TODO and gets false, since staying would leave it reading a declaration
 * that is gone. A reference in a type (`typeof X`)
 * renders nothing, so it converts with no TODO.
 */
export function makeReferenceHold(
  ctx: TransformContext,
  floor: string | undefined,
  source: string,
  retain: (imported: string) => void
): (
  at: ASTPath,
  target: string,
  imported: string,
  canStay?: boolean
) => boolean {
  return (at, target, imported, canStay = true) => {
    const since = classNameWaitsFor(target, floor);
    if (!since || at.parent?.node?.type === 'TSTypeQuery') return false;
    addTodo(
      ctx,
      at,
      'value-reference',
      `${releaseRaise(target, since)}, and whatever renders this reference can give it a \`className\`, which would replace that class${releaseAsk(since, canStay ? source : undefined)}`
    );
    if (!canStay) return false;
    retain(imported);
    return true;
  };
}

/** What `heldAliasReaders` found reading a destructured name. */
export interface HeldAliasReaders {
  /** The release the first of them waits for. */
  since: string;
  /**
   * Each element, and each identifier read as a value (both nodes of a
   * shorthand property), that stays the source's once the declaration is
   * kept, and each `typeof` of the name, which then stays as written too.
   */
  readers: object[];
}

/**
 * Where `binding`, a name the declarator at `declarator` destructures,
 * standing for the source path `aliasPath`, is read in a way a release holds
 * back: an element `heldForRelease` names, or a reference as a value whose
 * target waits for one (`makeReferenceHold`). Undefined when it is read
 * nowhere like that, a type alone included, since a type renders nothing.
 * The caller's destructuring pass then keeps the declaration, so each of
 * those readers can stay the source's, as one reached through the import
 * does, rather than convert to output the release renders wrong.
 * `targetOf` gives the bestax target a source path converts to, the way the
 * element and value passes read it, and `aliasOf` the source path those
 * passes resolve a reader's name to: a reader counts only where that is
 * `aliasPath`, so what this finds is what they hold. It runs before the
 * pass prunes anything, while the scope tables still name the declaration.
 */
export function heldAliasReaders(
  j: JSCodeshift,
  root: Collection,
  declarator: ASTPath<any>,
  binding: { name: string },
  aliasPath: string[],
  floor: string | undefined,
  targetOf: (parts: string[]) => string | undefined,
  aliasOf: (path: ASTPath<any>, name: string) => string[] | undefined
): HeldAliasReaders | undefined {
  const name = binding.name;
  const own = targetOf(aliasPath);
  if (!own) return undefined;
  const targetAt = (rest: string[]) =>
    rest.length === 0 ? own : targetOf([...aliasPath, ...rest]);
  // Nothing to find unless the target, or one under it, waits for a release
  // the floor doesn't reach.
  const waits = Object.keys(CLASSNAME_SINCE).some(
    target =>
      (target === own || target.startsWith(`${own}.`)) &&
      classNameWaitsFor(target, floor) !== undefined
  );
  if (!waits) return undefined;
  const home = blockAround(declarator);
  const aliased = aliasPath.join('.');
  // The scope tables put every block of a function in one scope, so a
  // reader also has to sit in the declaration's block, with nothing nearer
  // declaring the name between them.
  const readsBinding = (path: any): boolean => {
    const bound = path.scope?.lookup(name)?.getBindings()[name] ?? [];
    if (!bound.some((b: any) => b.node === binding)) return false;
    if (aliasOf(path, name)?.join('.') !== aliased) return false;
    for (let at = path.parent; at; at = at.parent) {
      if (at === home) return true;
      if (shadows(at.node, name)) return false;
    }
    return false;
  };
  let since: string | undefined;
  const readers: object[] = [];
  const types: object[] = [];
  root.find(j.JSXElement).forEach(path => {
    const parts = jsxNameParts(path.node.openingElement.name);
    if (parts?.[0] !== name || !readsBinding(path)) return;
    const held = heldForRelease(path.node, targetAt(parts.slice(1)), floor);
    if (!held) return;
    since ??= held.since;
    readers.push(path.node);
  });
  root.find(j.Identifier, { name }).forEach(path => {
    const node: any = path.node;
    if (node.type !== 'Identifier' || node === binding) return;
    const parent = path.parent?.node;
    const property =
      parent?.type === 'ObjectProperty' || parent?.type === 'Property';
    // A pattern's names are bindings, and a re-export keeps the declaration
    // already.
    if (
      namesRatherThanReads(path) ||
      parent?.type === 'ExportSpecifier' ||
      (property && path.parent?.parent?.node?.type === 'ObjectPattern') ||
      !readsBinding(path)
    ) {
      return;
    }
    if (parent?.type === 'TSTypeQuery') {
      types.push(node);
      return;
    }
    const rest: string[] = [];
    let outer: any = path;
    while (
      outer.parent?.node?.type === 'MemberExpression' &&
      outer.parent.node.object === outer.node &&
      !outer.parent.node.computed &&
      outer.parent.node.property?.type === 'Identifier'
    ) {
      outer = outer.parent;
      rest.push(nameOf(outer.node.property));
    }
    const target = targetAt(rest);
    const waitsFor = target && classNameWaitsFor(target, floor);
    if (!waitsFor) return;
    since ??= waitsFor;
    readers.push(node);
    if (property && parent.shorthand) readers.push(parent.key, parent.value);
  });
  return since ? { since, readers: [...readers, ...types] } : undefined;
}

/**
 * The TODO on a declaration kept for `names`, which `heldAliasReaders`
 * found read where the release `since` holds them back.
 */
export function heldAliasMessage(
  names: string[],
  since: string,
  source: string
): string {
  return `kept for ${names.join(', ')}, read where bestax-bulma ${since} is needed${releaseAsk(since, source)}`;
}

/** Nodes whose statements share one block of names. */
const BLOCKS = new Set([
  'Program',
  'BlockStatement',
  'StaticBlock',
  'SwitchStatement',
]);

/**
 * What holds the names the declarator at `path` declares: the loop whose
 * head it sits in, else the nearest block around it.
 */
function blockAround(path: ASTPath<any>): ASTPath<any> | undefined {
  let at: any = path.parent;
  const loop = at?.parent;
  if (
    LOOPS.has(loop?.node?.type) &&
    (loop.node.init === at.node || loop.node.left === at.node)
  ) {
    return loop;
  }
  while (at && !BLOCKS.has(at.node.type)) at = at.parent;
  return at;
}

/** Loops whose head can declare a name for their body. */
const LOOPS = new Set(['ForStatement', 'ForInStatement', 'ForOfStatement']);

/**
 * Whether `node` declares `name` for what it holds: a statement of a block
 * (a switch's cases share one), a loop's head, or a catch's parameter.
 */
function shadows(node: any, name: string): boolean {
  const declared = (declaration: any): boolean =>
    declaration?.type === 'VariableDeclaration'
      ? declaration.declarations.some((d: any) =>
          patternNames(d.id).includes(name)
        )
      : (declaration?.type === 'FunctionDeclaration' ||
          declaration?.type === 'ClassDeclaration' ||
          declaration?.type === 'TSEnumDeclaration') &&
        declaration.id?.name === name;
  const statements = (list: any[]): boolean =>
    list.some((statement: any) =>
      declared(
        statement.type === 'ExportNamedDeclaration'
          ? statement.declaration
          : statement
      )
    );
  switch (node.type) {
    case 'Program':
    case 'BlockStatement':
    case 'StaticBlock':
      return statements(node.body ?? []);
    case 'SwitchStatement':
      return statements(node.cases.flatMap((c: any) => c.consequent));
    case 'ForStatement':
      return declared(node.init);
    case 'ForInStatement':
    case 'ForOfStatement':
      return declared(node.left);
    case 'CatchClause':
      return patternNames(node.param).includes(name);
    default:
      return false;
  }
}

/**
 * The oldest bestax-bulma release `file` can count on, or undefined when it
 * can't count on one. `deps` is the run's manifest step, on unless false.
 */
export function bestaxFloorFor(
  file: string,
  packages: unknown,
  deps: unknown
): string | undefined {
  const around = innermostAround<BestaxPackage>(file, packages);
  if (!around) return undefined;
  if (around.floor !== undefined) return around.floor ?? undefined;
  return around.written && deps !== false ? BESTAX_FLOOR : undefined;
}
