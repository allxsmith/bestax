/**
 * Import-rewriting mechanics shared by every source transform: collecting the
 * names a file already binds, and handing out non-colliding local names for
 * the bestax imports a transform wants to add.
 *
 * Source-agnostic: nothing here knows which library is being migrated.
 */

import type { ASTPath, Collection, JSCodeshift } from 'jscodeshift';
import type { ComponentMapping } from '../../types.js';
import {
  classNameWaitsFor,
  heldAliasMessage,
  heldForRelease,
} from './bestax-floor.js';
import { addTodo, type TransformContext } from './jsx-utils.js';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const nameOf = (node: any): string =>
  typeof node === 'string' ? node : String(node?.name ?? '');

/**
 * Every identifier the file already binds — variables, function and class
 * declarations, parameters (including destructured ones), and imports other
 * than the source library's own (those are pruned by the caller).
 *
 * Importing a bestax component under a name the file already uses would
 * redeclare it, so these names drive the aliasing in `makeReserve`.
 */
export function collectBoundNames(
  j: JSCodeshift,
  root: Collection<any>,
  skipImportSource: string
): Set<string> {
  const bound = new Set<string>();

  const collectPattern = (node: any): void => {
    for (const name of patternNames(node)) bound.add(name);
  };

  // Through `findAll`, so a declaration in a decorator, whose names the
  // value-reference passes reach, counts too.
  const all = (type: any) => findAll(j, root, type);
  all(j.VariableDeclarator).forEach(path => collectPattern(path.node.id));
  // Every function's parameters, a method's and an object method's
  // included, and a catch clause's.
  all(j.Function).forEach(path => {
    for (const param of path.node.params ?? []) collectPattern(param);
  });
  all(j.CatchClause).forEach(path => collectPattern(path.node.param));
  all(j.FunctionDeclaration).forEach(
    path => path.node.id && bound.add(nameOf(path.node.id))
  );
  // A class or function expression's own name binds inside it, where a
  // bestax import of that name would be out of reach.
  all(j.ClassDeclaration).forEach(
    path => path.node.id && bound.add(nameOf(path.node.id))
  );
  all(j.ClassExpression).forEach(
    path => path.node.id && bound.add(nameOf(path.node.id))
  );
  // TypeScript declaration forms that occupy a name an import would collide
  // with. An `enum Button` next to a generated `import { Button }` is a
  // duplicate-identifier build break, and the alias pass could not see it.
  // Interfaces and type aliases share the declaration space with an imported
  // binding of the same name too, so they reserve as well — an unnecessary
  // alias costs nothing, a missed one does not compile.
  for (const kind of [
    'TSEnumDeclaration',
    'TSModuleDeclaration',
    'TSInterfaceDeclaration',
    'TSTypeAliasDeclaration',
  ]) {
    all(j[kind as 'TSEnumDeclaration']).forEach((path: ASTPath<any>) => {
      const id = path.node.id;
      if (id && (id.type === 'Identifier' || id.type === 'StringLiteral')) {
        bound.add(nameOf(id));
      }
    });
  }
  all(j.FunctionExpression).forEach(
    path => path.node.id && bound.add(nameOf(path.node.id))
  );
  root.find(j.ImportDeclaration).forEach(path => {
    if (String(path.node.source.value) === skipImportSource) return;
    for (const spec of path.node.specifiers ?? []) {
      if (spec.local) bound.add(nameOf(spec.local));
    }
  });

  return bound;
}

/**
 * Build the `ctx.reserve` implementation: register a bestax import by its
 * exported name and get back the local name to write in JSX — the plain name
 * when it is free, otherwise `Bulma<Name>` (then `Bulma<Name>2`, …).
 */
export function makeReserve(
  ctx: TransformContext,
  bound: Set<string>
): (importedName: string) => string {
  return (importedName: string): string => {
    const existing = ctx.needed.get(importedName);
    if (existing) return existing;
    let local = importedName;
    if (bound.has(local)) {
      local = `Bulma${importedName}`;
      let suffix = 2;
      const locals = new Set(ctx.needed.values());
      while (bound.has(local) || locals.has(local)) {
        local = `Bulma${importedName}${suffix}`;
        suffix += 1;
      }
    }
    ctx.needed.set(importedName, local);
    return local;
  };
}

/**
 * Tab-indented sources keep tabs when reprinted, so recast's output does not
 * drift from the untouched lines around it.
 */
export function prefersTabs(source: string): boolean {
  let tabs = 0;
  let spaces = 0;
  for (const line of source.split('\n')) {
    if (line.startsWith('\t')) tabs += 1;
    else if (line.startsWith(' ')) spaces += 1;
  }
  return tabs > spaces;
}

/** Whether `path` is still in the tree, which a scope table can outlive. */
function attached(path: any): boolean {
  for (let p = path; p.parentPath; p = p.parentPath) {
    if (p.parentPath.value?.[p.name] !== p.value) return false;
  }
  return true;
}

/**
 * The declaration a statement makes, out of the export around it, if any:
 * `export const …` declares what `const …` does.
 */
const declarationOf = (statement: any): any =>
  statement?.type?.startsWith('Export') ? statement.declaration : statement;

/**
 * Whether the binding at `binding`, an identifier a scope table holds, is a
 * `let`, `const`, class or function declaration's, which binds in its block.
 */
function bindsInBlock(binding: any): boolean {
  const top = patternTop(binding);
  const declarer = top.parent?.node;
  return declarer?.type === 'VariableDeclarator'
    ? top.parent.parent?.node.kind !== 'var'
    : (declarer?.type === 'ClassDeclaration' ||
        declarer?.type === 'FunctionDeclaration') &&
        declarer.id === top.node;
}

/** The statements whose block-scoped declarations bind in `node`. */
function blockStatements(node: any): any[] {
  switch (node.type) {
    case 'Program':
    case 'BlockStatement':
    case 'StaticBlock':
    case 'TSModuleBlock':
      return node.body;
    case 'SwitchStatement':
      return node.cases.flatMap((c: any) => c.consequent);
    case 'ForStatement':
      return [node.init];
    case 'ForInStatement':
    case 'ForOfStatement':
      return [node.left];
    default:
      return [];
  }
}

/** Whether `node` is a block that declares `name` with `let`, `const` or a class or function. */
function declaresInBlock(node: any, name: string): boolean {
  return blockStatements(node).some(statement => {
    const declaration = declarationOf(statement);
    if (declaration?.type === 'VariableDeclaration') {
      return (
        declaration.kind !== 'var' &&
        declaration.declarations.some((d: any) =>
          patternNames(d.id).includes(name)
        )
      );
    }
    return (
      (declaration?.type === 'ClassDeclaration' ||
        declaration?.type === 'FunctionDeclaration') &&
      declaration.id?.name === name
    );
  });
}

/**
 * Whether `node` is a constructor with a TypeScript parameter property
 * named `name` (`constructor(private Tab: string)`), a parameter the scope
 * table doesn't hold.
 */
const declaresParameterProperty = (node: any, name: string): boolean =>
  (node.params ?? []).some(
    (param: any) =>
      param.type === 'TSParameterProperty' &&
      patternNames(param.parameter).includes(name)
  );

/**
 * The node whose scope holds the binding `name` reads at `path`, or
 * undefined when nothing in the file binds it there: a function, a catch
 * clause or the program, or the block for a `let`, `const`, class or
 * function declaration.
 *
 * ast-types' scope table has a scope for each function, catch clause and
 * program, and none for a block: a `const` in any block of a function binds
 * its name across the whole function there. Read through it, a block's
 * `const Footer = 1` hid a module-level `const { Footer } = Card` from every
 * use in the function, and a block's `const Card` hid the library's import
 * (#2391). Here the table answers for the other bindings, and each block
 * around `path` for its own declarations, read off the tree, so the nearest
 * one wins. A class expression's own name, which the table doesn't hold,
 * binds in the class, as a function expression's binds in the function, and
 * a constructor's parameter property binds in the constructor, as any other
 * parameter does.
 *
 * A `catch` with no parameter binds nothing, and ast-types throws reading
 * its scope, which `scope.lookup` read for any name used in its body: a
 * component there stopped the whole file's migration.
 */
export function bindingScopeOf(path: ASTPath<any>, name: string): unknown {
  // A type parameter binds for a type alone (`typeParameterScopeOf`).
  const typeParameter = typeParameterScopeOf(path, name);
  if (typeParameter) return typeParameter;
  const scopes = new Set<unknown>();
  for (let scope = (path as any).scope; scope; scope = scope.parent) {
    if (scope.node.type === 'CatchClause' && !scope.node.param) continue;
    if (!scope.declares(name)) continue;
    // A declaration the plan pruned stays in a table read before it.
    const bindings = scope.getBindings()[name].filter(attached);
    if (bindings.some((binding: any) => !bindsInBlock(binding))) {
      scopes.add(scope.node);
    }
  }
  for (const [node] of enclosing(path)) {
    if (
      scopes.has(node) ||
      declaresInBlock(node, name) ||
      declaresParameterProperty(node, name) ||
      (node.type === 'ClassExpression' && node.id?.name === name)
    ) {
      return node;
    }
  }
  return undefined;
}

/**
 * The nodes from `path` up, each with the node below it on the way. A
 * decorator runs outside what it decorates, so the walk leaves out a class,
 * member or parameter it comes up through a decorator of, and the function
 * whose parameter that is: neither's names, parameters nor type parameters
 * bind in its decorators.
 */
function* enclosing(path: ASTPath<any>): Generator<[any, unknown]> {
  let child: unknown;
  let decorated: unknown;
  for (let at: any = path; at; child = at.node, at = at.parent) {
    const node = at.node;
    if (node.decorators?.includes(child)) {
      decorated = node;
      continue;
    }
    if (decorated !== undefined && node.params?.includes(decorated)) continue;
    yield [node, child];
  }
}

/**
 * Whether the identifier at `path` names a type rather than a value: `Tab`
 * in `x: Tab`, `Tab[]` or `interface I extends Tab`, where `typeof Tab`
 * names the value.
 */
function namesAType(path: ASTPath<any>): boolean {
  const parent = path.parent?.node;
  switch (parent?.type) {
    case 'TSTypeReference':
      return parent.typeName === path.node;
    case 'TSExpressionWithTypeArguments':
    case 'TSInterfaceHeritage':
      return parent.expression === path.node;
    default:
      return false;
  }
}

/** A type parameter's name: a string, or an identifier in later Babels. */
const typeParameterName = (parameter: any): unknown =>
  typeof parameter?.name === 'string' ? parameter.name : parameter?.name?.name;

/**
 * Whether the type `node` holds an `infer` of `name` its conditional type
 * binds: one in a conditional type inside it belongs to that one.
 */
function infers(node: any, name: string): boolean {
  if (Array.isArray(node)) return node.some(item => infers(item, name));
  if (typeof node?.type !== 'string') return false;
  if (node.type === 'TSInferType') {
    // `infer U extends { a: infer Tab }` infers `Tab` for the same conditional.
    return (
      typeParameterName(node.typeParameter) === name ||
      infers(node.typeParameter.constraint, name)
    );
  }
  if (node.type === 'TSConditionalType') {
    return [node.checkType, node.trueType, node.falseType].some(part =>
      infers(part, name)
    );
  }
  return Object.entries(node).some(
    ([key, value]) =>
      key !== 'loc' && typeof value === 'object' && infers(value, name)
  );
}

/**
 * The node whose type parameter `name` is, where the identifier at `path`
 * is a type that reads it: a generic type alias, interface, class or
 * function (`type G<Tab> = Tab[]`), or a conditional type whose `extends`
 * clause infers it, for its true branch (`X extends (infer Tab)[] ? Tab :
 * never`). ast-types scopes neither, so the type read as the import named
 * like it and was rewritten to bestax's (#2446). A type parameter names
 * only types, so a value of the same name inside the declaration still
 * reads the import.
 */
function typeParameterScopeOf(path: ASTPath<any>, name: string): unknown {
  if (!namesAType(path)) return undefined;
  for (const [node, child] of enclosing(path)) {
    if (
      node.typeParameters?.type === 'TSTypeParameterDeclaration' &&
      node.typeParameters.params.some(
        (parameter: any) => typeParameterName(parameter) === name
      )
    ) {
      return node;
    }
    if (
      node.type === 'TSConditionalType' &&
      node.trueType === child &&
      infers(node.extendsType, name)
    ) {
      return node;
    }
    // An `infer`'s own constraint: `infer Tab extends { next?: Tab }`.
    if (
      node.type === 'TSInferType' &&
      typeParameterName(node.typeParameter) === name &&
      child === node.typeParameter
    ) {
      return node;
    }
    // A mapped type's key, outside its own constraint: `{ [Tab in K]: Tab }`.
    if (
      node.type === 'TSMappedType' &&
      typeParameterName(node.typeParameter) === name &&
      child !== node.typeParameter
    ) {
      return node;
    }
  }
  return undefined;
}

/**
 * True when the identifier `name` at `path` really resolves to the binding
 * the import/alias passes recorded, rather than a local that shadows it.
 *
 * Both passes key on identifier TEXT, so a nested `function F({ Card })`
 * parameter looked exactly like the source library's `Card`: its JSX was
 * rewritten to bestax's `Card.FooterItem` and the destructured parameter was
 * renamed alongside it, silently repointing the code at a different object.
 *
 * `expected` is the scope the binding was collected in, the program's for an
 * import, which is always top-level. A block's binding of the name shadows
 * it in that block only (`bindingScopeOf`).
 */
export function resolvesToBinding(
  path: ASTPath<any>,
  name: string,
  expected: unknown
): boolean {
  if (!expected) return true;
  const declaring = bindingScopeOf(path, name);
  // An unresolvable name keeps the old behaviour rather than silently
  // skipping work: a miss here means no rewrite at all, which is worse than
  // the shadowing case it guards against.
  return !declaring || declaring === (expected as { node?: unknown }).node;
}

/** The names a binding pattern (`{ a, b: [c], ...d }`) declares. */
export function patternNames(node: any): string[] {
  switch (node?.type) {
    case 'Identifier':
      return [node.name];
    case 'ObjectPattern':
      return (node.properties ?? []).flatMap((prop: any) =>
        patternNames(prop.value ?? prop.argument)
      );
    case 'ArrayPattern':
      return (node.elements ?? []).flatMap(patternNames);
    case 'RestElement':
      return patternNames(node.argument);
    case 'AssignmentPattern':
      return patternNames(node.left);
    // `constructor(private Tab: string)`
    case 'TSParameterProperty':
      return patternNames(node.parameter);
    default:
      return [];
  }
}

/** Nodes whose `key` names a member, method or signature when not computed. */
const KEYED = new Set([
  'ObjectMethod',
  'ClassMethod',
  'ClassProperty',
  'ClassAccessorProperty',
  'PropertyDefinition',
  'MethodDefinition',
  'TSDeclareMethod',
  'TSPropertySignature',
  'TSMethodSignature',
]);

/** Wrappers TypeScript allows around an assignment's target. */
const TARGET_WRAPPERS = new Set([
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSNonNullExpression',
  'TSTypeAssertion',
  'ParenthesizedExpression',
]);

/**
 * The path of the outermost pattern the identifier at `path` is a binding
 * or a target in (`{ a: [Tab = 1] }`), or `path` itself in none.
 */
function patternTop(path: ASTPath<any>): any {
  let top: any = path;
  for (;;) {
    const up = top.parent;
    const parent = up?.node;
    if (
      parent?.type === 'ObjectPattern' ||
      parent?.type === 'ArrayPattern' ||
      parent?.type === 'RestElement' ||
      (parent?.type === 'AssignmentPattern' && parent.left === top.node) ||
      (TARGET_WRAPPERS.has(parent?.type) && parent.expression === top.node) ||
      ((parent?.type === 'ObjectProperty' || parent?.type === 'Property') &&
        parent.value === top.node &&
        up.parent?.node.type === 'ObjectPattern')
    ) {
      top = up;
    } else {
      return top;
    }
  }
}

/**
 * Whether the identifier at `path` is a binding an assignment writes rather
 * than reads: `Tab = x`, `Tab += 1`, `Tab++`, `[Tab] = a`, `({ Tab } = o)`,
 * `for (Tab of xs)`.
 */
export function assignedAt(path: ASTPath<any>): boolean {
  const top = patternTop(path);
  const parent = top.parent?.node;
  switch (parent?.type) {
    case 'AssignmentExpression':
    case 'ForInStatement':
    case 'ForOfStatement':
      return parent.left === top.node;
    case 'UpdateExpression':
      return true;
    default:
      return false;
  }
}

/**
 * The path of the declaration whose own name the identifier at `path` is: a
 * binding in a `var`, `let` or `const` pattern, or a function or class
 * declaration's name.
 */
function declarationNamed(path: ASTPath<any>): any {
  const top = patternTop(path);
  const parent = top.parent?.node;
  return (parent?.type === 'VariableDeclarator' ||
    parent?.type === 'FunctionDeclaration' ||
    parent?.type === 'ClassDeclaration') &&
    parent.id === top.node
    ? top.parent
    : undefined;
}

/**
 * Whether the identifier at `path` names what a declaration other than
 * `declarator` gives a value: `var Footer = x`, `for (var Footer of xs)`,
 * `function Footer() {}`.
 */
function redeclaredAt(path: ASTPath<any>, declarator: unknown): boolean {
  const declaration = declarationNamed(path);
  if (!declaration || declaration.node === declarator) return false;
  if (declaration.node.type !== 'VariableDeclarator') return true;
  const statement = declaration.parent;
  const loop = statement?.parent?.node;
  return (
    Boolean(declaration.node.init) ||
    ((loop?.type === 'ForInStatement' || loop?.type === 'ForOfStatement') &&
      loop.left === statement.node)
  );
}

/**
 * Whether anything in the file assigns the binding the declaration at `path`
 * gives `name` (`assignedAt`), or declares it again with a value. A name
 * that can come to hold something else reads as no one library path, so it
 * is no alias: `let { Footer } = Card; Footer = x;` became
 * `Card.Footer = x`, writing over bestax's own `Card.Footer`.
 */
export function assignedAnywhere(
  j: JSCodeshift,
  root: Collection<any>,
  path: ASTPath<any>,
  name: string
): boolean {
  const owner = bindingOwner(path, name);
  return findIdentifiers(j, root).some(
    ref =>
      ref.node.name === name &&
      (assignedAt(ref) || redeclaredAt(ref, path.node)) &&
      bindingOwner(ref, name) === owner
  );
}

/**
 * Whether the identifier at `path` is a name that reads no binding: a label
 * and the label of a `break` or `continue`, a private name, a part of
 * `new.target` or `import.meta`, the name a declaration, a TypeScript
 * declaration or a class expression gives itself (`var Footer;` beside
 * `var { Footer } = Card`), a parameter of a type's signature, and a
 * property name in a destructuring pattern. The value-reference passes
 * leave each as written, and the destructuring plan counts none as a use.
 */
function readsNoBinding(path: ASTPath<any>): boolean {
  if (declarationNamed(path)) return true;
  const node = path.node;
  const parent = path.parent?.node;
  switch (parent?.type) {
    case 'LabeledStatement':
    case 'BreakStatement':
    case 'ContinueStatement':
      return parent.label === node;
    case 'PrivateName':
    case 'MetaProperty':
      return true;
    case 'ClassExpression':
      return parent.id === node;
    case 'ObjectProperty':
    case 'Property':
      if (
        parent.key === node &&
        !parent.computed &&
        path.parent.parent?.node.type === 'ObjectPattern'
      ) {
        return true;
      }
  }
  if (parent?.type.startsWith('TS') && parent.id === node) return true;
  const top = patternTop(path);
  const signature = top.parent?.node;
  return Boolean(
    signature?.type.startsWith('TS') &&
    (signature.parameters?.includes(top.node) ||
      signature.params?.includes(top.node))
  );
}

/**
 * Whether the identifier at `path` names something rather than reading a
 * binding, so the value-reference passes leave it:
 * an import specifier, a JSX name (the element pass's), a qualified name in
 * a type, which is erased at runtime, an enum member, the key of a member,
 * method, signature or plain object property, or the property of a member
 * access, `?.` included, and every name `readsNoBinding` lists. An export
 * specifier reads its local, and the passes handle it on their own. An
 * object literal's computed key does read its binding, so a namespace there
 * stays imported, and the passes leave the key as written, retaining what it
 * reads.
 */
export function namesRatherThanReads(path: ASTPath<any>): boolean {
  if (readsNoBinding(path)) return true;
  const node = path.node;
  const parent = path.parent?.node;
  switch (parent?.type) {
    case 'ImportSpecifier':
    case 'ImportDefaultSpecifier':
    case 'ImportNamespaceSpecifier':
    case 'JSXOpeningElement':
    case 'JSXClosingElement':
    case 'JSXMemberExpression':
    case 'TSQualifiedName':
    case 'TSEnumMember':
      return true;
    case 'ObjectProperty':
    case 'Property':
      return parent.key === node && !parent.shorthand && !parent.computed;
    case 'MemberExpression':
    case 'OptionalMemberExpression':
      return parent.property === node && !parent.computed;
    default:
      return KEYED.has(parent?.type) && parent.key === node && !parent.computed;
  }
}

/**
 * Registry of `const { Item } = Card`-style aliases, keyed by the AST node
 * that owns the declaring scope rather than by bare name. Two functions can
 * each destructure `Header` from a different component; a name-keyed map let
 * the second overwrite the first, and both declarations were then pruned
 * while both `<Header…>` references were left resolving to nothing.
 *
 * Resolution walks the reference's ANCESTORS rather than consulting
 * `scope.lookup`, because by the time references are rewritten the alias
 * pass has already pruned the declaration -- so the binding is gone from the
 * scope table, and `path.scope` objects are not identity-stable across
 * traversals either.
 *
 * Source-agnostic: every transform resolves aliases the same way, and #613
 * shipped this block duplicated in two of them.
 */
export interface AliasRegistry {
  /** Record that `local` in the scope owned by `owner` names `target`. */
  register(owner: unknown, local: string, target: string[]): void;
  /**
   * The canonical path `name` aliases at `at` (a reference's path), or
   * undefined when no alias applies to that reference.
   */
  aliasAt(name: string, at?: unknown): string[] | undefined;
  /** Whether ANY scope aliases `name` — regardless of the reference. */
  anyAlias(name: string): boolean;
}

/**
 * The node owning the scope that binds `name` where `path` declares it: the
 * function, the program or the block (`bindingScopeOf`). A declaration in a
 * `catch` body binds in that body, not in the clause, whose own scope holds
 * only its parameter.
 */
export function bindingOwner(path: ASTPath<any>, name: string): unknown {
  return bindingScopeOf(path, name) ?? (path as any).scope?.node;
}

export function makeAliasRegistry(): AliasRegistry {
  const aliasesByOwner = new Map<unknown, Map<string, string[]>>();
  const ownersFor = (name: string): unknown[] => {
    const owners: unknown[] = [];
    for (const [owner, perScope] of aliasesByOwner) {
      if (perScope.has(name)) owners.push(owner);
    }
    return owners;
  };
  const register = (owner: unknown, local: string, target: string[]) => {
    let perScope = aliasesByOwner.get(owner);
    if (!perScope) {
      perScope = new Map<string, string[]>();
      aliasesByOwner.set(owner, perScope);
    }
    perScope.set(local, target);
  };
  const aliasAt = (name: string, at?: unknown): string[] | undefined => {
    const owners = ownersFor(name);
    if (owners.length === 0) return undefined;
    // Without a reference location there is nothing to walk, so the only
    // owner is the best answer available. WITH one, always walk: an unrelated
    // `Header` parameter in another function must not resolve to the alias
    // merely because the alias is the only one by that name. A single-owner
    // shortcut here rewrote such a parameter to `{ Header: Card.Header }`,
    // which is not even valid syntax.
    if (at === undefined) {
      return owners.length === 1
        ? aliasesByOwner.get(owners[0])!.get(name)
        : undefined;
    }
    // The walk finds the nearest OWNER, but a binding can intervene between
    // the reference and that owner: `function F(Header)` under a
    // module-level `const { Header } = Card` shadows the alias, and resolving
    // through it rewrote the parameter itself to `F(Card.Header)`. So does a
    // block's `const Header` around the reference, and only there. The
    // nearest binding wins, whichever is reached first. (Once the plan
    // prunes the alias's declaration, the lookup no longer finds it, and
    // the walk still reaches its owner.)
    const nearest = bindingScopeOf(at as ASTPath<any>, name);
    for (const [node] of enclosing(at as ASTPath<any>)) {
      const hit = aliasesByOwner.get(node)?.get(name);
      if (hit) return hit;
      if (node === nearest) return undefined;
    }
    return undefined;
  };
  const anyAlias = (name: string): boolean => ownersFor(name).length > 0;
  return { register, aliasAt, anyAlias };
}

/**
 * Whether the identifier at `path` is a name in an export specifier that
 * binds nothing here: the public name of `export { Card as Header }`, or any
 * name in `export … from './other'`, which names that module's exports.
 */
export function namesNoLocal(path: ASTPath<any>): boolean {
  const specifier = path.parent;
  const type: string | undefined = specifier?.node?.type;
  if (!type?.startsWith('Export') || !type.endsWith('Specifier')) return false;
  return (
    Boolean(specifier.parent?.node?.source) ||
    specifier.node.local !== path.node
  );
}

/**
 * Visit each `const { … } = Name` declarator, one that destructures an alias
 * after the declarator that makes it one, wherever the two sit in the file.
 * A function can read a destructuring declared further down, since it runs
 * after the module has loaded. Read in source order, one in a function above
 * `const { Footer } = Card` found no alias, so it wasn't taken for a
 * destructuring of the library, and its initialiser was rewritten as a plain
 * reference to a chain bestax doesn't have (#2405). `visit` returns false for
 * a declarator whose initialiser it can't resolve yet; it is visited again
 * after a round that resolved another, until a round resolves none.
 */
export function forEachDestructuring(
  j: JSCodeshift,
  root: Collection<any>,
  visit: (path: ASTPath<any>) => boolean
): void {
  let pending = findAll(j, root, j.VariableDeclarator).filter(
    path =>
      path.node.id?.type === 'ObjectPattern' &&
      path.node.init?.type === 'Identifier'
  );
  while (pending.length > 0) {
    const unresolved = pending.filter(path => !visit(path));
    if (unresolved.length === pending.length) return;
    pending = unresolved;
  }
}

/**
 * Fields of a node that ast-types' definitions can leave out, where Babel
 * puts a class's, a class property's or a parameter's `decorators`, and a
 * call's, `new`'s, tagged template's or JSX element's type arguments
 * (`typeParameters`). `find` never enters a field its node's definition
 * lacks.
 */
const UNDEFINED_FIELDS = ['decorators', 'typeParameters'];

/**
 * Every node of `type` that `root.find(type)` reaches, then every one in a
 * field ast-types leaves out (`UNDEFINED_FIELDS`), which `find` never
 * enters. Read through `find` alone, `@decorate(Tab) class D {}`,
 * `@decorate(<Tab />) class D {}` and `decorate<Tab>()` stayed as written
 * while the import they read was pruned (#2451).
 */
export function findAll(
  j: JSCodeshift,
  root: Collection<any>,
  type: any
): ASTPath<any>[] {
  const found: ASTPath<any>[] = [];
  const pending: Collection<any>[] = [root];
  for (let next = pending.shift(); next; next = pending.shift()) {
    // One walk, in `find`'s order, for both the matches and the fields.
    next.find(j.Node).forEach((path: ASTPath<any>) => {
      const node = path.node;
      if (type.check(node)) found.push(path);
      if (!node.decorators && !node.typeParameters) return;
      const defined = j.types.getFieldNames(node);
      for (const field of UNDEFINED_FIELDS) {
        const value = node[field];
        if (!value || defined.includes(field)) continue;
        if (Array.isArray(value)) {
          value.forEach((_, i) => pending.push(j(path.get(field, i))));
        } else {
          pending.push(j(path.get(field)));
        }
      }
    });
  }
  return found;
}

/** Every identifier, JSX names included, `findAll` reaches. */
export const findIdentifiers = (
  j: JSCodeshift,
  root: Collection<any>
): ASTPath<any>[] => findAll(j, root, j.Identifier);

/**
 * The locals `export { … }` names. Pruning the declaration that binds one of
 * them (`const { Header } = Card; export { Header };`) leaves the specifier
 * naming nothing.
 */
export function reExportedLocals(
  j: JSCodeshift,
  root: Collection<any>
): Set<string> {
  const names = new Set<string>();
  root.find(j.ExportSpecifier).forEach(p => {
    if (p.parent?.node?.source) return;
    const local = p.node.local ?? p.node.exported;
    if (local?.type === 'Identifier') names.add(local.name);
  });
  return names;
}

/**
 * The flat bestax name a re-export of `mapping`'s component is written as
 * (`export { Columns as Group }`), or undefined when it has none to write.
 */
export function flatReExportTarget(
  mapping: ComponentMapping | undefined
): string | undefined {
  return mapping &&
    mapping.status !== 'todo' &&
    mapping.target &&
    !mapping.target.includes('.')
    ? mapping.target
    : undefined;
}

/**
 * The export specifier `specifier` with `local` in place of the name it
 * re-exports, as a new node: recast reprints a specifier whose local was
 * swapped in place in its original shorthand form, dropping the `as`. It
 * keeps the public name's own node, which can be a string
 * (`export { Textarea as 'my-ta' }`), and a `type` on the specifier
 * (`export { type Group }`), so the module exports the same name, the same
 * kind of way.
 */
export function reExportSpecifier(
  j: JSCodeshift,
  specifier: any,
  local: string
): any {
  const rebuilt: any = j.exportSpecifier.from({
    local: j.identifier(local),
    exported: j.identifier(local),
  });
  // The builder takes an identifier only.
  rebuilt.exported = specifier.exported;
  rebuilt.exportKind = specifier.exportKind;
  return rebuilt;
}

/**
 * Whether an element of `mapping`'s component converts: the JSX pass renames
 * it to the target, or its `special` handler rewrites it or says what to do.
 */
export function convertsAsElement(
  mapping: ComponentMapping | undefined
): boolean {
  return Boolean(
    mapping && mapping.status !== 'todo' && (mapping.target || mapping.special)
  );
}

/**
 * Whether a value reference to `mapping`'s component converts: the
 * value-reference pass writes the target, which a `special` handler's
 * component lacks a plain one of.
 */
export function convertsAsValue(
  mapping: ComponentMapping | undefined
): mapping is ComponentMapping & { target: string } {
  return Boolean(
    mapping && mapping.status !== 'todo' && mapping.target && !mapping.special
  );
}

/**
 * What the reference passes do with the identifier at `ref`, a use of a name
 * that destructures the library path `target`: `true` when they leave it as
 * written with a TODO, `'quietly'` when they leave it with none, `false`
 * when they convert it, and undefined when it reads no
 * binding (a member, key, label or private name, a JSX attribute or closing
 * tag, a name a type or class expression declares) or is an export specifier,
 * which the destructuring pass decides about itself. Given a `release`, a use
 * it holds back stays the source's (`{ since }`, the release it waits for):
 * an element `heldForRelease` names, or a value outside a type whose target
 * waits for one (`makeReferenceHold`).
 */
function leavesUse(
  ref: ASTPath<any>,
  target: string[],
  resolveMapping: (parts: string[]) => ComponentMapping | undefined,
  release?: ReleaseHolds
): boolean | 'quietly' | { since: string } | undefined {
  const node = ref.node;
  const parts = [...target];
  if (node.type === 'JSXIdentifier') {
    let top: any = node;
    let up: any = ref.parent;
    while (up?.node?.type === 'JSXMemberExpression' && up.node.object === top) {
      parts.push(nameOf(up.node.property));
      top = up.node;
      up = up.parent;
    }
    if (up?.node?.type !== 'JSXOpeningElement' || up.node.name !== top) {
      return undefined;
    }
    const mapping = resolveMapping(parts);
    if (!convertsAsElement(mapping)) return true;
    // A `special` handler can pick another target, so only a plain one holds.
    const held =
      release &&
      !mapping?.special &&
      heldForRelease(up.parent.node, mapping?.target, release.floor);
    return held ? { since: held.since } : false;
  }
  const parent = ref.parent?.node;
  if (!parent || readsNoBinding(ref)) return undefined;
  switch (parent.type) {
    case 'ImportSpecifier':
    case 'ImportDefaultSpecifier':
    case 'ImportNamespaceSpecifier':
    case 'ExportSpecifier':
      return undefined;
    // The value-reference pass leaves these as written, and says nothing.
    case 'TSQualifiedName':
      return parent.left === node ? 'quietly' : undefined;
    case 'TSEnumMember':
      return 'quietly';
    case 'ObjectProperty':
    case 'Property':
      if (parent.key === node && !parent.shorthand) {
        return parent.computed ? 'quietly' : undefined;
      }
      break;
    case 'MemberExpression':
    case 'OptionalMemberExpression':
      if (parent.property === node && !parent.computed) return undefined;
      break;
  }
  if (parent.key === node && !parent.computed) return undefined;
  // The whole chain the value-reference pass reads: `Footer.Item` is one path.
  let outer: any = ref;
  while (
    outer.parent?.node?.type === 'MemberExpression' &&
    outer.parent.node.object === outer.node &&
    !outer.parent.node.computed &&
    outer.parent.node.property?.type === 'Identifier'
  ) {
    outer = outer.parent;
    parts.push(nameOf(outer.node.property));
  }
  const mapping = resolveMapping(parts);
  if (!convertsAsValue(mapping)) return true;
  const since =
    release &&
    parent.type !== 'TSTypeQuery' &&
    classNameWaitsFor(mapping.target, release.floor);
  return since ? { since } : false;
}

/**
 * What a source whose conversions wait for a bestax-bulma release gives the
 * destructuring plan: the oldest release its file can count on, its own name
 * for the release TODOs, and how its element and value passes resolve a
 * name to a library path. A use counts as held only where they resolve it
 * to the name's own path, so the plan never says a use stays that they
 * convert.
 */
export interface ReleaseHolds {
  floor: string | undefined;
  source: string;
  aliasAt: (name: string, at: ASTPath<any>) => string[] | undefined;
}

/**
 * Why the destructuring at `path`, of the library path `base`, stays for an
 * export, or undefined when it exports nothing as it is. A name the
 * value-reference pass re-exports as bestax's own flat name needs no
 * declaration, but a declaration that is the export
 * (`export const { Header } = Card`) takes the export with it.
 */
export function keptForExport(
  path: ASTPath<any>,
  base: string[],
  reExported: Set<string>,
  resolveMapping: (parts: string[]) => ComponentMapping | undefined
): string | undefined {
  const declaration = path.parent;
  const exported =
    declaration?.parent?.node?.type === 'ExportNamedDeclaration' &&
    declaration.parent.node.declaration === declaration.node;
  const names = path.node.id.properties
    .filter(
      (prop: any) =>
        (prop.type === 'ObjectProperty' || prop.type === 'Property') &&
        prop.value?.type === 'Identifier' &&
        (exported ||
          (reExported.has(prop.value.name) &&
            !flatReExportTarget(resolveMapping([...base, nameOf(prop.key)]))))
    )
    .map((prop: any) => `\`${prop.value.name}\``)
    .join(', ');
  if (!names) return undefined;
  return exported
    ? `kept for the export of ${names}; migrate the modules that import this one, then this declaration, by hand`
    : `kept for the re-export of ${names}; migrate that first`;
}

/** Whether a pattern's property binds one name to one member (`{ A: B }`). */
const namesOnePath = (prop: any): boolean =>
  (prop.type === 'ObjectProperty' || prop.type === 'Property') &&
  !prop.computed &&
  prop.key?.type === 'Identifier' &&
  prop.value?.type === 'Identifier';

/** What the destructuring pass decided about its declarations. */
export interface DestructuringPlan {
  /**
   * The nodes of each kept declaration, which the value-reference pass
   * leaves as written: the pattern's names are bindings, not references, and
   * the initialiser names the library's root, which stays imported for it.
   * Rewriting them as references wrote `{ Header: Card.Header }` into the
   * pattern and pointed the initialiser at bestax's root.
   */
  kept: WeakSet<object>;
  /**
   * Keep the declaration at `path`, destructured from `root`, with a TODO.
   * Given the library path `base` it was destructured from, `settle` also
   * names a release its uses wait for (`ReleaseHolds`).
   */
  keep(
    path: ASTPath<any>,
    root: string,
    message: string,
    base?: string[]
  ): void;
  /**
   * Prune the declaration at `path`, destructured from the library path
   * `base`, in `settle`, unless a use of its names stays as written.
   */
  prune(path: ASTPath<any>, base: string[]): void;
  /**
   * Keep each declaration a use of whose names the reference passes will
   * leave as written (`<Footer.Bogus />`, or a kept declaration that reads
   * it), then prune the rest. It runs once every declaration is decided,
   * before the scope tables change and before the bestax import's locals are
   * chosen from the names the file still binds. A use a release holds back
   * keeps its declaration too, with a TODO naming the release.
   */
  settle(): void;
  /**
   * Whether `name` at `path` reads a declaration kept for a use a release
   * holds back, so that use can stay the source's, as one through the import
   * does. Asked after `settle`, by binding, as `settle` keeps.
   */
  heldAt(path: ASTPath<any>, name: string): boolean;
}

/** A `DestructuringPlan` for the transform whose context is `ctx`. */
export function makeDestructuringPlan(
  ctx: TransformContext,
  root: Collection<any>,
  resolveMapping: (parts: string[]) => ComponentMapping | undefined,
  release?: ReleaseHolds
): DestructuringPlan {
  const kept = new WeakSet<object>();
  const keptPaths: ASTPath<any>[] = [];
  const prunable: { path: ASTPath<any>; base: string[] }[] = [];
  /** Kept declarations whose uses `settle` reads for a release hold. */
  const keptBases: { path: ASTPath<any>; base: string[] }[] = [];
  /** The names, by the scope that binds them, kept for a held use. */
  const held = new Map<unknown, Set<string>>();
  /** Every decided declaration's pattern names and initialiser: no use. */
  const decided = new WeakSet<object>();
  const decide = (path: ASTPath<any>) => {
    for (const prop of path.node.id.properties) {
      // A computed key reads its binding: `{ [Footer]: a }`.
      if (prop.key && !prop.computed) decided.add(prop.key);
      if (prop.value) decided.add(prop.value);
    }
    decided.add(path.node.init);
  };
  const keep = (
    path: ASTPath<any>,
    root: string,
    message: string,
    base?: string[]
  ) => {
    decide(path);
    if (base) keptBases.push({ path, base });
    const declarator = path.node;
    for (const prop of declarator.id.properties) {
      if (prop.value?.type !== 'Identifier') continue;
      kept.add(prop.value);
      if (prop.shorthand) kept.add(prop.key);
    }
    kept.add(declarator.init);
    ctx.retained.add(root);
    keptPaths.push(path);
    addTodo(ctx, path, 'imports', message);
  };
  /**
   * The names of the declaration at `path` a use the passes leave reads,
   * and those a use a release holds back reads, with the first release.
   * `flagSilentUses` says whether to flag a use the passes leave with no TODO of their
   * own, which only a declaration that would otherwise go needs.
   */
  const leftUses = (
    path: ASTPath<any>,
    base: string[],
    refs: any,
    flagSilentUses: boolean
  ) => {
    // By binding, blocks included: a use keeps the declaration it reads,
    // and none a nearer binding hides from it.
    const left: string[] = [];
    const holds: string[] = [];
    let since: string | undefined;
    for (const prop of path.node.id.properties) {
      // A kept declaration can hold a rest element or a nested pattern,
      // which names no single library path.
      if (!namesOnePath(prop)) continue;
      const name: string = prop.value.name;
      const owner = bindingOwner(path, name);
      const own = [...base, nameOf(prop.key)];
      let leaves = false;
      let holding = false;
      for (const ref of refs.get(name) ?? []) {
        if (bindingScopeOf(ref, name) !== owner) continue;
        const use = leavesUse(ref, own, resolveMapping, release);
        if (use === 'quietly' && flagSilentUses) {
          addTodo(
            ctx,
            ref,
            'value-reference',
            `\`${name}\` is read here as written; migrate this use by hand`
          );
        }
        if (typeof use === 'object') {
          // Held only where the passes resolve the use to this path.
          if (release?.aliasAt(name, ref)?.join('.') !== own.join('.')) {
            continue;
          }
          holding = true;
          since ??= use.since;
        } else {
          leaves ||= Boolean(use);
        }
      }
      if (leaves) left.push(`\`${name}\``);
      if (holding) {
        holds.push(`\`${name}\``);
        const names = held.get(owner) ?? new Set<string>();
        names.add(name);
        held.set(owner, names);
      }
    }
    return { left, holds, since };
  };
  const settle = () => {
    // A kept declaration's uses matter only for a release hold.
    const read = release ? [...prunable, ...keptBases] : prunable;
    if (read.length > 0) {
      const names = new Set<string>();
      for (const { path } of read) {
        for (const prop of path.node.id.properties) {
          if (namesOnePath(prop)) names.add(prop.value.name);
        }
      }
      // Every identifier that may read one of those names, JSX ones included.
      const refs = new Map<string, ASTPath<any>[]>();
      findIdentifiers(ctx.j, root).forEach(ref => {
        const name: string = ref.node.name;
        if (!names.has(name) || decided.has(ref.node)) return;
        const list = refs.get(name);
        if (list) list.push(ref);
        else refs.set(name, [ref]);
      });
      for (const { path, base } of release ? keptBases : []) {
        const { holds, since } = leftUses(path, base, refs, false);
        if (since) {
          addTodo(
            ctx,
            path,
            'imports',
            heldAliasMessage(holds, since, (release as ReleaseHolds).source)
          );
        }
      }
      for (let k = prunable.length - 1; k >= 0; k--) {
        const { path, base } = prunable[k];
        const { left, holds, since } = leftUses(path, base, refs, true);
        if (left.length === 0 && !since) continue;
        prunable.splice(k, 1);
        // Each reason it stays gets its TODO, so migrating one of them
        // doesn't read as the end of it.
        const reasons = [
          ...(left.length > 0
            ? [
                `kept for the uses of ${left.join(', ')} that stay as written; migrate them first`,
              ]
            : []),
          ...(since
            ? [heldAliasMessage(holds, since, (release as ReleaseHolds).source)]
            : []),
        ];
        keep(path, base[0], reasons[0]);
        for (const reason of reasons.slice(1)) {
          addTodo(ctx, path, 'imports', reason);
        }
      }
    }
    // Then each declaration a kept one reads (`const { Item, Bogus } = Footer`
    // reads the one that destructures `Footer`), the newly kept ones included.
    for (let i = 0; i < keptPaths.length; i++) {
      const base: string = keptPaths[i].node.init.name;
      const reads = bindingScopeOf(keptPaths[i], base);
      for (let k = prunable.length - 1; k >= 0; k--) {
        const { path, base: from } = prunable[k];
        if (
          !path.node.id.properties.some(
            (p: any) => p.value?.type === 'Identifier' && p.value.name === base
          ) ||
          bindingOwner(path, base) !== reads
        ) {
          continue;
        }
        prunable.splice(k, 1);
        keep(
          path,
          from[0],
          `kept for a destructuring of \`${base}\` that stays; migrate that one first`
        );
      }
    }
    for (const { path } of prunable) {
      const declaration = path.parent;
      if (
        declaration?.node?.type === 'VariableDeclaration' &&
        declaration.node.declarations.length === 1
      ) {
        declaration.prune();
      } else {
        path.prune();
      }
      ctx.dirty = true;
    }
  };
  return {
    kept,
    keep,
    prune: (path, base) => {
      decide(path);
      prunable.push({ path, base });
    },
    settle,
    heldAt: (path, name) =>
      held.get(bindingScopeOf(path, name))?.has(name) ?? false,
  };
}
