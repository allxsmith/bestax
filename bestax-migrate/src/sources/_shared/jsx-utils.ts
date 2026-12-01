/**
 * Small AST helpers shared by every source's transform passes. All functions
 * operate on the babel/tsx AST that jscodeshift's `tsx` parser produces, via
 * the `j` builder API.
 *
 * Nothing here may know which source library is being migrated — this module
 * is imported by all of them (`react-bulma-components`, `rbx`, …), so any
 * library-specific table belongs in that source's own `mapping.ts`.
 */

import type { JSCodeshift } from 'jscodeshift';
import type { ASTPath } from 'jscodeshift';
import type { TodoCollector } from '../../types.js';

/* eslint-disable @typescript-eslint/no-explicit-any -- recast/babel AST nodes
   are structurally typed; the jscodeshift typings do not cover every JSX node
   shape we manipulate, so this module works on `any` nodes at the edges. */

export interface TransformContext {
  j: JSCodeshift;
  file: string;
  collector: TodoCollector | undefined;
  /** Source-library top-level import names that must survive the rewrite. */
  retained: Set<string>;
  /** bestax-bulma imports: imported name → local name (aliased on conflict). */
  needed: Map<string, string>;
  /**
   * Registers a bestax root name for import and returns the local name to use
   * in JSX — an alias like `BulmaField` when the plain name collides with an
   * existing binding in the file.
   */
  reserve: (root: string) => string;
  /**
   * Target overrides set by a parent's structural handler for child elements
   * it has contextual knowledge about (e.g. a Navbar.Dropdown inside a
   * Navbar.Item becomes Navbar.DropdownMenu).
   */
  overrides: WeakMap<object, string>;
  /**
   * Resolves a JSX name node to its canonical source-library path (set by the
   * source's transform).
   */
  resolve?: (name: any) => string[] | null;
  /**
   * What the JSX element at `path` renders, read by binding: a component of
   * the source library or of bestax, or null for anything else, a local that
   * shadows one of them included (set by the source's transform where a
   * handler needs it).
   */
  resolveElement?: (path: any) => ResolvedElement | null;
  dirty: boolean;
}

/** A JSX element's component, as `TransformContext.resolveElement` reads it. */
export interface ResolvedElement {
  /** `source` for the library being migrated from, `bestax` for bestax. */
  library: 'source' | 'bestax';
  /** The component's path in that library, such as `['Field', 'Body']`. */
  parts: string[];
}

/** Flatten a JSXIdentifier / JSXMemberExpression chain into name parts. */
export function jsxNameParts(name: any): string[] | null {
  if (!name) return null;
  if (name.type === 'JSXIdentifier') return [name.name];
  if (name.type === 'JSXMemberExpression') {
    const object = jsxNameParts(name.object);
    if (!object) return null;
    return [...object, name.property.name];
  }
  return null;
}

/** Build a JSXIdentifier / JSXMemberExpression chain from a dotted name. */
export function buildJsxName(j: JSCodeshift, dotted: string): any {
  const parts = dotted.split('.');
  let node: any = j.jsxIdentifier(parts[0]);
  for (const part of parts.slice(1)) {
    node = j.jsxMemberExpression(node, j.jsxIdentifier(part));
  }
  return node;
}

/**
 * Whether `path` no longer leads from the root to its node, because something
 * above it was replaced after the path was collected. A walk that collects
 * every identifier before it rewrites any still reaches the ones a rewrite
 * took out, and such a path's parent is the replacement, so the old name reads
 * as part of the new code: `B.PageEllipsis` beside a named `PageEllipsis`
 * import became `Pagination.Pagination.Ellipsis` (#2370). Each value-reference
 * pass skips such a path, so a rewrite needs no marker. This only reads the
 * tree, and changes no link in it.
 */
export function isDetached(path: ASTPath<any>): boolean {
  for (let p: any = path; p.parentPath; p = p.parentPath) {
    const container = p.parentPath.value;
    // A removed path keeps no node, which every path on the way up from a
    // name holds. A list can have lost an earlier entry, so a node no longer
    // at its index is looked for in the whole list, and only then.
    if (
      p.value === undefined ||
      (container?.[p.name] !== p.value &&
        !(Array.isArray(container) && container.includes(p.value)))
    ) {
      return true;
    }
  }
  return false;
}

/** Rename both the opening and (when present) closing element. */
export function renameElement(
  j: JSCodeshift,
  element: any,
  dotted: string
): void {
  element.openingElement.name = buildJsxName(j, dotted);
  if (element.closingElement) {
    element.closingElement.name = buildJsxName(j, dotted);
  }
}

/** Non-spread attributes of an element. */
export function attributesOf(element: any): any[] {
  return (element.openingElement.attributes ?? []).filter(
    (a: any) => a.type === 'JSXAttribute'
  );
}

export function findAttr(element: any, name: string): any | undefined {
  return attributesOf(element).find((a: any) => a.name.name === name);
}

export function removeAttr(element: any, attr: any): void {
  const attrs = element.openingElement.attributes ?? [];
  const index = attrs.indexOf(attr);
  if (index !== -1) attrs.splice(index, 1);
}

export function addAttr(element: any, attr: any): void {
  element.openingElement.attributes = element.openingElement.attributes ?? [];
  element.openingElement.attributes.push(attr);
}

export type LiteralValue =
  | { kind: 'boolean'; value: boolean }
  | { kind: 'string'; value: string }
  | { kind: 'number'; value: number }
  | { kind: 'expression' };

/**
 * An attribute as the author wrote it, for a TODO that removes it. A dynamic
 * value may be the only reference keeping an import alive, so the message has
 * to carry it -- otherwise the destination is recoverable only from git.
 * Returns '' if the printer cannot render the node.
 */
export function attrSource(j: JSCodeshift, attr: any): string {
  try {
    return j(attr).toSource();
  } catch {
    return '';
  }
}

/** Extract the literal value of a JSX attribute, if it has one. */
export function literalValueOf(attr: any): LiteralValue {
  if (attr.value == null) return { kind: 'boolean', value: true };
  const v = attr.value;
  if (v.type === 'StringLiteral') {
    return { kind: 'string', value: v.value };
  }
  if (v.type === 'JSXExpressionContainer') {
    const e = v.expression;
    if (e.type === 'StringLiteral') return { kind: 'string', value: e.value };
    if (e.type === 'NumericLiteral') return { kind: 'number', value: e.value };
    if (e.type === 'BooleanLiteral') return { kind: 'boolean', value: e.value };
    return { kind: 'expression' };
  }
  return { kind: 'expression' };
}

/**
 * The literal value of an expression node (as opposed to `literalValueOf`,
 * which reads a JSX attribute): a string, number or boolean literal's value,
 * otherwise undefined.
 */
export function literalOf(node: any): string | number | boolean | undefined {
  if (!node) return undefined;
  if (node.type === 'StringLiteral') return node.value;
  if (node.type === 'NumericLiteral') return node.value;
  if (node.type === 'BooleanLiteral') return node.value;
  return undefined;
}

/**
 * Reuse a value node as a JSX attribute value: a string literal can sit bare
 * (`size="one-third"`), anything else needs an expression container.
 */
export function attrValue(j: JSCodeshift, node: any): any {
  return node?.type === 'StringLiteral'
    ? j.stringLiteral(node.value)
    : j.jsxExpressionContainer(node);
}

/** The static key of an object property (`{ tablet: … }`, `{ 'inline-block': … }`). */
export function propKey(prop: any): string | undefined {
  const key = prop.key?.name ?? prop.key?.value;
  return typeof key === 'string' ? key : undefined;
}

/** The ObjectExpression inside a JSX attribute value, or null. */
export function objectExpressionOf(value: any): any | null {
  return value?.type === 'JSXExpressionContainer' &&
    value.expression?.type === 'ObjectExpression'
    ? value.expression
    : null;
}

/** The ArrayExpression inside a JSX attribute value, or null. */
export function arrayExpressionOf(value: any): any | null {
  return value?.type === 'JSXExpressionContainer' &&
    value.expression?.type === 'ArrayExpression'
    ? value.expression
    : null;
}

export type Booleanish = 'truthy' | 'falsy' | 'expression';

/**
 * Classify a JSX attribute by the truthiness the source library evaluates it
 * with at runtime (`!!value`): every statically-known literal (boolean,
 * string, or number) resolves to `'truthy'`/`'falsy'`; only a genuine
 * expression is `'expression'`. This is the single place every call site that
 * branches on a "booleanish" prop (RBC's Button `remove`, Heading
 * `heading`/`subtitle`, `booleanToProp`, the `active` ladders, Field
 * `multiline`; rbx's bare-boolean modifiers) agrees on what counts as
 * resolvable, so they can't drift out of sync with each other.
 */
export function resolveBooleanish(attr: any): Booleanish {
  const literal = literalValueOf(attr);
  if (literal.kind === 'expression') return 'expression';
  return literal.value ? 'truthy' : 'falsy';
}

/**
 * A JSX attribute value holding `value`. A JSX attribute string has no
 * escapes, so the printer's `\"` would end the string early and its `\\` would
 * double a backslash: a value holding either goes in an expression
 * (`name={"…"}`), where the escaping means what it says.
 */
export function jsxStringValue(j: JSCodeshift, value: string): any {
  const literal = j.stringLiteral(value);
  return /["\\]/.test(value) ? j.jsxExpressionContainer(literal) : literal;
}

/** Create `name` (bare boolean) or `name="value"` attribute. */
export function makeAttr(j: JSCodeshift, name: string, value?: string): any {
  if (value === undefined) return j.jsxAttribute(j.jsxIdentifier(name), null);
  return j.jsxAttribute(j.jsxIdentifier(name), jsxStringValue(j, value));
}

/**
 * Call on the root just before `toSource`. recast reuses the original text of
 * whatever an edit left alone, but it cannot patch a JSX element the source
 * wrapped in parentheses (the usual `return ( … )`), so an edit anywhere in
 * one reprints the whole element. Its printer trims the whitespace at the
 * edges of every text child and decodes entities, so `</b> ends` came back as
 * `</b>ends` and `&lt;` as a raw `<`: visible text changed, and some files no
 * longer parsed. Dropping the parenthesized marker from the node and from
 * recast's copy of the original lets it patch; the parentheses themselves are
 * still in the reused text.
 */
export function forgetJsxParens(j: JSCodeshift, root: any): void {
  const clear = (node: any) => {
    for (const copy of [node, node.original]) {
      if (copy?.extra?.parenthesized) {
        delete copy.extra.parenthesized;
        delete copy.extra.parenStart;
      }
    }
  };
  root.find(j.JSXElement).forEach((path: any) => clear(path.node));
  root.find(j.JSXFragment).forEach((path: any) => clear(path.node));
}

/**
 * Call on the root just before `toSource`. When a statement is added at the
 * top level (a new import), recast reprints the program: it reuses each
 * directive's original text, semicolon included, and then adds a semicolon of
 * its own, so `'use client';` came back as `'use client';;`. A new directive
 * node has no original text to reuse, and carrying the raw string keeps its
 * quotes as written.
 */
export function reprintDirectives(j: JSCodeshift, root: any): void {
  const program = root.find(j.Program).paths()[0]?.node;
  if (!program?.directives?.length) return;
  program.directives = program.directives.map((directive: any) => {
    const literal: any = j.directiveLiteral(directive.value.value);
    const raw = directive.value.extra?.raw;
    if (typeof raw === 'string') {
      literal.extra = { raw, rawValue: directive.value.value };
    }
    const fresh: any = j.directive(literal);
    fresh.comments = directive.comments;
    return fresh;
  });
}

/**
 * Attach a `// TODO(bestax-migrate): ...` leading comment to the closest
 * enclosing statement (comments inside JSX children are not valid JS, so the
 * statement is the nearest place a line comment can live), and mirror the
 * entry into the report collector with the element's original line number.
 */
export function addTodo(
  ctx: TransformContext,
  path: ASTPath<any>,
  rule: string,
  message: string
): void {
  const { j } = ctx;
  let statement: ASTPath<any> | null = null;
  let current: ASTPath<any> | null = path;
  while (current && current.node) {
    if (
      /Statement$|Declaration$/.test(current.node.type) &&
      current.node.type !== 'Program'
    ) {
      statement = current;
      break;
    }
    current = current.parent;
  }
  // A comment on the declaration inside `export const x = …` prints between
  // `export` and `const`; hoist it to the export statement itself.
  if (
    statement?.parent?.node &&
    /^Export(Named|Default)Declaration$/.test(statement.parent.node.type)
  ) {
    statement = statement.parent;
  }
  // A `//` comment ends at the first newline, so any line break inside the
  // message would leave the rest of it as bare code and the file unparseable.
  // Messages quote source text -- an attribute value, a tag name -- and JSX
  // permits a newline inside both, so this is folded here rather than at each
  // of the callers that interpolate one.
  //
  // Line terminators only. Collapsing all whitespace rewrote the very thing
  // the quote exists to preserve: `href="/a  b"` came back as `href="/a b"`,
  // a different URL.
  const text = ` TODO(bestax-migrate): ${message.replace(/[\r\n\u2028\u2029]+/g, ' ').trim()}`;
  if (statement) {
    const node = statement.node;
    node.comments = node.comments ?? [];
    const exists = node.comments.some((c: any) => c.value === text);
    if (!exists) {
      const comment = j.commentLine(text, true, false);
      node.comments.push(comment);
    }
  }
  ctx.collector?.add({
    file: ctx.file,
    line: path.node?.loc?.start?.line ?? null,
    rule,
    message,
  });
  ctx.dirty = true;
}

/** Build a plain HTML element (used where bestax has no component). */
export function plainElement(
  j: JSCodeshift,
  tag: string,
  className: string | undefined,
  attrs: any[],
  children: any[],
  selfClosing = false
): any {
  const allAttrs = [...attrs];
  if (className) {
    // After the LAST spread, so a `className` inside one cannot replace the
    // class this element exists for, while every other attribute keeps the
    // place (and so the precedence) it had in the source.
    const lastSpread = allAttrs.reduce(
      (last: number, a: any, i: number) =>
        a.type === 'JSXSpreadAttribute' ? i : last,
      -1
    );
    allAttrs.splice(lastSpread + 1, 0, makeAttr(j, 'className', className));
  }
  const opening = j.jsxOpeningElement(
    j.jsxIdentifier(tag),
    allAttrs,
    selfClosing
  );
  const closing = selfClosing
    ? null
    : j.jsxClosingElement(j.jsxIdentifier(tag));
  return j.jsxElement(opening, closing, selfClosing ? [] : children);
}
