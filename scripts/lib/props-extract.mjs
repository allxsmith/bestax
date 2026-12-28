/**
 * Extract prop tables from the library source with the TypeScript compiler API.
 *
 * Two rules do most of the work here, and both exist to keep the output
 * readable rather than exhaustive:
 *
 * 1. OWN MEMBERS ONLY. Every `<X>Props` interface extends a DOM attribute type
 *    plus `Omit<BulmaClassesProps, …>`. Resolving that type yields ~250 DOM
 *    attributes and ~65 helper props — useless in a docs table. We read
 *    `interface.members` (what the author declared) and summarise the rest in a
 *    single catch-all row, which is exactly what the hand-written pages did.
 *
 * 2. TYPES FROM SOURCE TEXT, NOT THE CHECKER. `checker.typeToString` expands
 *    `(typeof validColors)[number]` into a 19-member union — the unreadable
 *    cells that `hero.md` and `card.md` carry today. Printing the type node's
 *    source text keeps `React.ReactNode` and friends intact. Two controlled
 *    substitutions sit on top: short local string-literal aliases are inlined
 *    (`HeroSize`), and `(typeof validColors)[number]` becomes a link to the
 *    Valid values page.
 *
 * Defaults come from the component's parameter destructuring, which is the only
 * place this library states them (there are no defaultProps anywhere). Computed
 * defaults — `Field.tsx`'s `labelSize ?? (horizontal ? 'normal' : undefined)` —
 * are deliberately out of reach; use an explicit `@defaultValue` TSDoc tag.
 *
 * Every package in `API_PACKAGES` (api-packages.mjs) is read the same way, and
 * a component's result names the package it comes from. The readers that take
 * a package default to the library, so a caller that serves the library alone
 * never meets a chart.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  API_PACKAGES,
  LIBRARY,
  barrelPath,
  packageOfFile,
  packageScope,
} from './api-packages.mjs';

const require = createRequire(import.meta.url);
const REPO = join(import.meta.dirname, '..', '..');

let ts;
function loadTs() {
  if (ts) return ts;
  try {
    ts = require('typescript');
  } catch {
    throw new Error(
      'typescript could not be resolved. Run `pnpm install --frozen-lockfile` ' +
        'before generating API docs.'
    );
  }
  return ts;
}

// Max rendered length for inlining a local string-literal union alias. Above
// this the alias name is clearer than its expansion.
const ALIAS_INLINE_MAX = 96;

// Rounds the alias fixpoint may take before it is treated as non-converging.
// Chains in this repo settle in two; the bound only exists to stop a
// mutually-recursive pair spinning.
const ALIAS_FIXPOINT_ROUNDS = 8;

// Type source-text substitutions, applied after alias inlining. `LINK` targets
// are resolved to a page-relative path by the caller.
const TYPE_DISPLAY = [
  {
    from: '(typeof validColors)[number]',
    link: 'helpers/valid-values',
    label: 'Bulma color',
  },
  {
    from: '(typeof validSizes)[number]',
    link: 'helpers/valid-values',
    label: 'Bulma size',
  },
  {
    from: '(typeof validTextSizes)[number]',
    link: 'helpers/valid-values',
    label: 'Bulma text size',
  },
];

// React props inherited by every component that the hand-written tables named
// explicitly rather than leaving to the catch-all row. Tuples of
// [name, type, description].
const DOM_COMMON_PROPS = [
  ['className', 'string', 'Additional CSS classes.'],
  ['children', 'React.ReactNode', 'Content rendered inside the component.'],
  ['ref', 'React.Ref', 'Forwarded to the underlying element.'],
];

// Base types that feed the catch-all row instead of being expanded.
const DOM_ELEMENT_LABELS = {
  HTMLAnchorElement: '`<a>`',
  HTMLButtonElement: '`<button>`',
  HTMLDivElement: '`<div>`',
  HTMLDListElement: '`<dl>`',
  HTMLDataElement: '`<data>`',
  HTMLElement: 'HTML',
  HTMLHRElement: '`<hr>`',
  HTMLHeadingElement: '`<h1>`–`<h6>`',
  HTMLImageElement: '`<img>`',
  HTMLInputElement: '`<input>`',
  HTMLLIElement: '`<li>`',
  HTMLLabelElement: '`<label>`',
  HTMLOListElement: '`<ol>`',
  HTMLParagraphElement: '`<p>`',
  HTMLPreElement: '`<pre>`',
  HTMLProgressElement: '`<progress>`',
  HTMLSelectElement: '`<select>`',
  HTMLSpanElement: '`<span>`',
  HTMLTableCellElement: '`<td>`/`<th>`',
  HTMLTableElement: '`<table>`',
  HTMLTableRowElement: '`<tr>`',
  HTMLTableSectionElement: '`<thead>`/`<tbody>`',
  HTMLTextAreaElement: '`<textarea>`',
  HTMLUListElement: '`<ul>`',
  SVGSVGElement: '`<svg>`',
};

let cachedProgram = null;

/**
 * One Program for the whole run — construction dominates runtime (~3 s).
 *
 * It holds every package's source, compiled with the library's options. A
 * package that imports the library by name reaches its source through
 * `paths` rather than its build: CI checks the generated pages before it
 * builds anything, so there is no `bulma-ui/dist` to resolve to, and a build
 * read instead would hand the readers `.d.ts` declarations outside any
 * package's source, which they do not expand.
 */
export function createProgram() {
  if (cachedProgram) return cachedProgram;
  const ts = loadTs();
  const fileNames = [];
  let options = null;
  for (const pkg of API_PACKAGES) {
    const dir = join(REPO, pkg.dir);
    const configPath = join(dir, 'tsconfig.json');
    const config = ts.readConfigFile(configPath, ts.sys.readFile);
    if (config.error) {
      throw new Error(`cannot read ${configPath}: ${config.error.messageText}`);
    }
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, dir);
    fileNames.push(...parsed.fileNames);
    options ??= parsed.options;
  }
  const program = ts.createProgram(fileNames, {
    ...options,
    noEmit: true,
    paths: { ...options.paths, [LIBRARY.name]: [barrelPath(LIBRARY)] },
  });
  cachedProgram = { ts, program, checker: program.getTypeChecker() };
  return cachedProgram;
}

/**
 * Public barrel -> exported name -> module path. Reusing the barrel (rather
 * than deriving a path from the docs directory) is what makes the
 * `api/form/datetime/*` pages resolve for free: they carry `title: DateInput`,
 * which the barrel maps to `src/form/DateInput.tsx`.
 */
export function exportedModules(pkg = LIBRARY) {
  const src = readFileSync(barrelPath(pkg), 'utf8');
  const out = new Map();
  for (const line of src.split(/\r?\n/)) {
    let m = line.match(/^export \* from '\.\/([^/]+)\/([^'/]+)'/);
    if (m) {
      out.set(m[2], { cat: m[1], mod: m[2] });
      continue;
    }
    m = line.match(/^export \{ ([^}]+) \} from '\.\/([^/]+)\/([^'/]+)'/);
    if (m) {
      for (const raw of m[1].split(',')) {
        const name = raw
          .trim()
          .split(/\s+as\s+/)
          .pop();
        if (name) out.set(name, { cat: m[2], mod: m[3] });
      }
    }
  }
  return out;
}

/**
 * The module a name reaches the barrel through when `exportedModules` has no
 * entry for it, which is a name an `export *` re-exports from a module named
 * something else: `export * from './helpers/Config'` keys `Config`, while the
 * component is `ConfigProvider`. The checker knows every name the barrel
 * exports and where each is declared, so ask it rather than parse the module.
 * Null when the barrel does not export the name.
 */
function starExportedModule(ts, program, checker, name, pkg = LIBRARY) {
  const index = barrelPath(pkg);
  const sf = program.getSourceFiles().find(f => f.fileName === index);
  const barrel = sf && checker.getSymbolAtLocation(sf);
  if (!barrel) return null;
  const symbol = checker
    .getExportsOfModule(barrel)
    .find(s => s.escapedName === name);
  if (!symbol) return null;
  const target =
    symbol.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(symbol)
      : symbol;
  const file = target.declarations?.[0]?.getSourceFile().fileName ?? '';
  const m = file.match(/\/([^/]+)\/src\/([^/]+)\/([^/]+)\.tsx?$/);
  return m && m[1] === pkg.dir ? { cat: m[2], mod: m[3] } : null;
}

/** The symbols a package's barrel exports, `export *` ones included. */
function barrelSymbols(pkg) {
  const { program, checker } = createProgram();
  const index = barrelPath(pkg);
  const sf = program.getSourceFiles().find(f => f.fileName === index);
  const barrel = sf && checker.getSymbolAtLocation(sf);
  if (!barrel) throw new Error(`cannot read the exports of ${index}`);
  return checker.getExportsOfModule(barrel);
}

/**
 * Every value name the barrel exports, `export *` ones included, as the checker
 * reads them. `exportedModules` keys an `export *` by its module, so it knows
 * `Navbar` and not the `NavbarItem` beside it in the same file.
 */
export function barrelExports(pkg = LIBRARY) {
  const { ts, checker } = createProgram();
  return new Set(
    barrelSymbols(pkg)
      .filter(symbol => {
        const target =
          symbol.flags & ts.SymbolFlags.Alias
            ? checker.getAliasedSymbol(symbol)
            : symbol;
        return Boolean(target.flags & ts.SymbolFlags.Value);
      })
      .map(symbol => String(symbol.escapedName))
  );
}

/**
 * Every name a lookup can find in a package: its exports, types included, and
 * the module names its barrel's `export *` lines are keyed by.
 */
function lookupNames(pkg) {
  return [
    ...barrelSymbols(pkg).map(symbol => String(symbol.escapedName)),
    ...exportedModules(pkg).keys(),
  ];
}

/**
 * Each name a package can be asked for, mapped to that package, refusing a
 * name that more than one package answers to. A page is found by its title
 * alone, so a name two barrels export could be documented from either, and
 * its import line would name whichever package was read first.
 *
 * @param {(pkg) => Iterable<string>} [namesOf] A package's names, a test seam.
 * @returns {Map<string, {dir: string, name: string}>}
 */
export function exportOwners(namesOf = lookupNames) {
  const owners = new Map();
  for (const pkg of API_PACKAGES) {
    for (const name of namesOf(pkg)) {
      const other = owners.get(name);
      if (other && other !== pkg) {
        throw new Error(
          `${name} is exported by both ${other.dir}/src/index.ts and ` +
            `${pkg.dir}/src/index.ts. An API page is found by its title ` +
            `alone, so each name may come from one package only: rename one, ` +
            `or stop re-exporting it.`
        );
      }
      owners.set(name, pkg);
    }
  }
  return owners;
}

let ownersCache = null;

/**
 * The package that exports `name`, with the module it reaches that package's
 * barrel through, as `{ pkg, cat, mod }`, or null when no package exports
 * it. The first lookup runs `exportOwners` over every package, so a name two
 * barrels share stops the run whichever name was asked for.
 */
export function locateExport(name) {
  ownersCache ??= exportOwners();
  const pkg = ownersCache.get(name);
  if (!pkg) return null;
  const { ts, program, checker } = createProgram();
  const entry =
    exportedModules(pkg).get(name) ??
    starExportedModule(ts, program, checker, name, pkg);
  return entry ? { pkg, ...entry } : null;
}

function sourceFileFor(program, pkg, cat, mod) {
  const want = join(REPO, pkg.dir, 'src', cat, `${mod}.tsx`).replace(
    /\\/g,
    '/'
  );
  const wantTs = want.replace(/\.tsx$/, '.ts');
  return program
    .getSourceFiles()
    .find(f => f.fileName === want || f.fileName === wantTs);
}

/**
 * `x as T`, `x satisfies T`, `x!` and `(x)` all unwrap to `x`.
 *
 * The polymorphic components (#641) are declared
 * `const Button = forwardRef(…) as PolymorphicComponent<…>` — `forwardRef`
 * cannot express a generic component, so the public signature arrives by cast.
 * Every reader below wants the call, not the cast: without this,
 * `propsInterfaceName` returns null (and the component silently renders with no
 * props table), `componentFunction` loses every destructuring default, and
 * `isForwardRef` goes false so the `ref` row disappears.
 */
function unwrapExpression(ts, node) {
  while (
    node &&
    (ts.isAsExpression(node) ||
      ts.isSatisfiesExpression(node) ||
      ts.isNonNullExpression(node) ||
      ts.isParenthesizedExpression(node))
  ) {
    node = node.expression;
  }
  return node;
}

/**
 * Top-level `const <name> = <init>` initializers in a file, plus each
 * `function <name>(…)` declaration, which stands in as its own initializer.
 *
 * The declarations are what `ClientOnly` and `Portal` are
 * (`export function Portal(props: PortalProps)`). Read as constants only, they
 * resolved no props type and no summary, and their tables came back empty
 * without an error. A constant of the same name wins, as it always has.
 *
 * Only an implementation counts, never an overload signature. TypeScript gives
 * each signature a declaration of its own, ahead of the implementation, and a
 * signature cannot carry parameter initializers, so reading one would resolve
 * the props type and drop every default. Exported for its tests.
 */
export function topLevelInitializers(ts, sf) {
  const out = new Map();
  for (const stmt of sf.statements) {
    if (!ts.isVariableStatement(stmt)) continue;
    for (const decl of stmt.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && decl.initializer) {
        out.set(decl.name.text, decl.initializer);
      }
    }
  }
  for (const stmt of sf.statements) {
    if (
      ts.isFunctionDeclaration(stmt) &&
      stmt.name &&
      stmt.body &&
      !out.has(stmt.name.text)
    ) {
      out.set(stmt.name.text, stmt);
    }
  }
  for (const [name, init] of out) {
    const control = bindableControl(ts, init);
    const controlInit = control && out.get(control);
    if (!controlInit) continue;
    bindableDeclarations.set(controlInit, init.parent);
    out.set(name, controlInit);
  }
  return out;
}

/**
 * `export const Input = bindable(InputControl, …)` puts the props type and the
 * defaults on `InputControl` and the TSDoc on the exported const, so `Input`
 * is read as the control's initializer, and this keeps the declaration its
 * TSDoc is on.
 */
const bindableDeclarations = new WeakMap();

/** The control a `bindable(XControl, …)` call wraps, by name, or null. */
function bindableControl(ts, node) {
  return node &&
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === 'bindable' &&
    node.arguments[0] &&
    ts.isIdentifier(node.arguments[0])
    ? node.arguments[0].text
    : null;
}

/**
 * The node an initializer's TSDoc sits on: the variable declaration for a
 * constant, and the declaration itself for a function.
 */
function declarationOf(ts, init) {
  if (!init) return null;
  if (bindableDeclarations.has(init)) return bindableDeclarations.get(init);
  return ts.isFunctionDeclaration(init) ? init : init.parent;
}

function isWithSubComponents(ts, node) {
  return (
    node &&
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === 'withSubComponents'
  );
}

/**
 * Wrappers that pass a props type through unchanged, member for member. Each
 * resolves to no local declaration, so left alone each would satisfy the
 * loud-failure guard's `ifaceName` test and quietly render an empty table.
 *
 * Only two qualify. `Readonly` and `NonNullable` leave the member list and its
 * optionality exactly as they found it, which is all a props table records.
 */
const TRANSPARENT_PROP_WRAPPERS = /(^|\.)(Readonly|NonNullable)$/;

/**
 * Wrappers that DO change the table, and are refused rather than guessed at.
 *
 * `Partial` and `Required` invert optionality, so unwrapping one would document
 * the inner interface's own `required` flags — `Partial<XProps>` listing props
 * as required that are not.
 *
 * `PropsWithChildren` adds `children`, which unwrapping would drop: the
 * synthesized `children` row only appears for a props type that inherits DOM
 * attributes, so a table could lose the one prop the wrapper was added to
 * provide. Every component here declares `children` on its own interface
 * instead, so refusing this directs a contributor to the house convention
 * rather than to a silently incomplete table.
 */
const UNSUPPORTED_PROP_WRAPPERS = /(^|\.)(Partial|Required|PropsWithChildren)$/;

/** Whether a type-reference name is one of those wrappers. Exported to test. */
export function transparentPropWrapper(name) {
  return TRANSPARENT_PROP_WRAPPERS.test(name);
}

/** Whether a name changes the props table, and so is refused. Exported to test. */
export function unsupportedPropWrapper(name) {
  return UNSUPPORTED_PROP_WRAPPERS.test(name);
}

/**
 * Peel transparent wrappers off a type reference and return the props type's
 * name, or null when there is none to return.
 *
 * Loops rather than unwrapping once: `Readonly<Partial<XProps>>` needs two
 * passes, and stopping early returns "Partial" — a truthy name with no local
 * declaration, which is the silent `listOnly` degradation the loud-failure
 * guard exists to prevent. An inline or intersection argument has no name at
 * all, and that is the case worth failing on.
 */
export function unwrapPropsTypeName(ts, node) {
  let current = node;
  for (;;) {
    const name = current.typeName.getText();
    // A wrapper that changes the table resolves to nothing, so the guard
    // reports it — better than a table that is confidently wrong about which
    // props are required, or silently missing `children`.
    if (unsupportedPropWrapper(name)) return null;
    if (!transparentPropWrapper(name)) return name;
    const inner = current.typeArguments?.[0];
    if (!inner || !ts.isTypeReferenceNode(inner)) return null;
    current = inner;
  }
}

/**
 * The props interface name for a component identifier, read off its
 * declaration's type annotation (`React.FC<HeroProps>`, `forwardRef<T, XProps>`)
 * rather than derived from the name — `Hero`'s implementation is `HeroComponent`
 * but its props are `HeroProps`.
 */
function propsInterfaceName(ts, inits, name) {
  const init = inits.get(name);
  if (!init) return null;

  // The render function's own parameter type. For a polymorphic component this
  // is the ONLY place the props type is named: `forwardRef` infers its type
  // arguments from the render function, and the `as` cast names the COMPONENT
  // type, not the props. Type arguments are dropped — the table documents
  // `ButtonProps`, not `ButtonProps<'button'>`.
  const fn = componentFunction(ts, init);
  const paramType = fn?.parameters?.[0]?.type;
  if (paramType && ts.isTypeReferenceNode(paramType)) {
    // A wrapped props type — `Readonly<XProps>` — names the WRAPPER, which
    // resolves to no local interface. Left alone that reads as a successfully
    // resolved name, skips the loud-failure guard, and renders an empty table.
    //
    // So the reference is peeled, and what happens depends on what it names:
    //
    // - A transparent wrapper (`Readonly`, `NonNullable`) is peeled through,
    //   repeatedly — `Readonly<NonNullable<XProps>>` takes two passes.
    // - A wrapper that CHANGES the table (`Partial`, `Required`,
    //   `PropsWithChildren`) resolves to null, so the guard reports it. The
    //   first two invert optionality and the third adds `children`; unwrapping
    //   any of them would emit a table that is confidently wrong.
    // - Anything else keeps its own name. That is what preserves the
    //   intentional no-table cases: a sub whose props are an inline DOM type
    //   (`React.HTMLAttributes<HTMLHRElement>` on `NavbarDivider`) resolves a
    //   name with no local declaration and takes the `listOnly` path.
    // - An inner type with no name at all — inline, or an intersection —
    //   resolves to null, which is the case worth failing on.
    //
    return unwrapPropsTypeName(ts, paramType);
  }

  // forwardRef<TRef, XProps>((props, ref) => …)
  if (ts.isCallExpression(init) && init.typeArguments?.length >= 2) {
    const expr = init.expression;
    const text = ts.isPropertyAccessExpression(expr)
      ? expr.name.text
      : expr.getText?.();
    if (text === 'forwardRef') return init.typeArguments[1].getText();
  }
  // const X: React.FC<XProps> = …
  const decl = init.parent;
  if (decl?.type) {
    const t = decl.type;
    if (ts.isTypeReferenceNode(t) && t.typeArguments?.length === 1) {
      return t.typeArguments[0].getText();
    }
  }
  return null;
}

/**
 * The type literal a component declares its props with inline, or null:
 * `const ToastContainer: React.FC<{ position?: ToastPosition }>`. Its members
 * are the props, and they read the way an interface's do. Taken as a name,
 * the literal's text found no interface, so the table came back empty and the
 * component read as taking no props of its own.
 */
function inlinePropsLiteral(ts, init) {
  const type = init?.parent?.type;
  const arg =
    type && ts.isTypeReferenceNode(type) && type.typeArguments?.length === 1
      ? type.typeArguments[0]
      : null;
  return arg && ts.isTypeLiteralNode(arg) ? arg : null;
}

/** The arrow/function whose first parameter destructures the props. */
function componentFunction(ts, init) {
  if (!init) return null;
  init = unwrapExpression(ts, init);
  // `const Reveal = RevealImpl as PolymorphicComponentWithoutRef<…>` — the
  // implementation is a sibling function DECLARATION, which is what keeps
  // eslint's react-hooks rules recognising it as a component through the cast.
  // Without following the identifier the props type resolves to nothing.
  if (ts.isIdentifier(init)) {
    const name = init.text;
    const found = init
      .getSourceFile()
      .statements.find(
        st => ts.isFunctionDeclaration(st) && st.name?.text === name
      );
    return found ?? null;
  }
  if (
    ts.isArrowFunction(init) ||
    ts.isFunctionExpression(init) ||
    ts.isFunctionDeclaration(init)
  ) {
    return init;
  }
  if (ts.isCallExpression(init)) {
    const first = init.arguments[0];
    if (
      first &&
      (ts.isArrowFunction(first) || ts.isFunctionExpression(first))
    ) {
      return first;
    }
  }
  return null;
}

/** Destructuring defaults: prop name -> printed initializer. */
function destructuredDefaults(ts, fn) {
  const out = new Map();
  if (!fn) return out;
  const collect = pattern => {
    for (const el of pattern.elements) {
      if (el.dotDotDotToken) continue;
      const key = (el.propertyName ?? el.name).getText();
      if (el.initializer && !out.has(key)) {
        out.set(key, el.initializer.getText());
      }
    }
  };

  const param = fn.parameters?.[0];
  if (param && ts.isObjectBindingPattern(param.name)) collect(param.name);

  // Components that need to narrow before destructuring take `props` whole and
  // unpack it in the body (`Slider`, `TimeInputBase`, the datetime family).
  // Reading only the parameter loses every default they state — `editable`
  // then reads as `false` on timeinput.md when the source says `true`.
  for (const stmt of fn.body && ts.isBlock(fn.body) ? fn.body.statements : []) {
    if (!ts.isVariableStatement(stmt)) continue;
    for (const decl of stmt.declarationList.declarations) {
      if (ts.isObjectBindingPattern(decl.name)) collect(decl.name);
    }
  }
  return out;
}

function jsdocText(ts, node) {
  const docs = ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc);
  for (const doc of docs) {
    const text = ts.getTextOfJSDocComment(doc.comment);
    if (text) return text.replace(/\s+/g, ' ').trim();
  }
  return '';
}

/** Whether a node's TSDoc carries `@tagName`, with or without text. */
function hasJsdocTag(ts, node, tagName) {
  return ts.getJSDocTags(node).some(tag => tag.tagName.text === tagName);
}

function jsdocTag(ts, node, tagName) {
  for (const tag of ts.getJSDocTags(node)) {
    if (tag.tagName.text === tagName) {
      const text = ts.getTextOfJSDocComment(tag.comment);
      if (text) return text.replace(/\s+/g, ' ').trim();
    }
  }
  return null;
}

/**
 * Whether a component implementation reads its own `children`: an AST walk, not
 * a text match. Scanning source text counted the word in a comment or in an
 * unrelated string, which is the one way this check can wrongly restore the
 * synthesized `children` row for a component that never renders it (Divider
 * spreads onto `<hr>`, where React throws on children).
 *
 * It counts `children` read off the props value: `props.children`, a
 * `children` destructured from the props, in the parameter or in the body, and
 * the same through a cast, a non-null assertion, a variable declared as the
 * props or a rest binding of them. The checker resolves each name to its
 * declaration, so `children` read off anything else doesn't count, such as an
 * element's `ref.current.children`, a data node's, or a callback parameter that
 * shadows `props`. Counting another object's gave a component that takes no
 * children the row (#2125).
 *
 * A way of reading the props it doesn't follow, such as passing them to a
 * helper, leaves the row out, which is the safe side: the catch-all row still
 * covers `children`, where a row for a component that takes none is wrong.
 */
export function readsOwnChildren(ts, checker, node) {
  // `memo(forwardRef(...))` and `Object.assign(forwardRef(...), parts)`: the
  // component is the innermost first argument, and a part beside it is a
  // component of its own.
  let fn = componentFunction(ts, node);
  for (
    let call = unwrapExpression(ts, node);
    !fn && call && ts.isCallExpression(call);
    call = unwrapExpression(ts, call.arguments[0])
  ) {
    fn = componentFunction(ts, call.arguments[0]);
  }
  // The props are the first parameter, after any `this` parameter.
  const param = fn?.parameters.find(
    p => !(ts.isIdentifier(p.name) && p.name.text === 'this')
  );
  if (!param) return false;
  const isChildrenKey = key =>
    (ts.isIdentifier(key) || ts.isStringLiteralLike(key)) &&
    key.text === 'children';
  // The props parameter, a variable declared as it, or a rest binding
  // destructured from it.
  const isProps = expr => {
    expr = unwrapExpression(ts, expr);
    if (!expr || !ts.isIdentifier(expr)) return false;
    const decl = checker.getSymbolAtLocation(expr)?.valueDeclaration;
    if (!decl) return false;
    if (decl === param) return true;
    if (ts.isVariableDeclaration(decl) && ts.isIdentifier(decl.name)) {
      return isProps(decl.initializer);
    }
    return (
      ts.isBindingElement(decl) &&
      Boolean(decl.dotDotDotToken) &&
      isPropsPattern(decl.parent)
    );
  };
  // A destructuring pattern that takes the props apart: the parameter's own,
  // or one whose value is the props.
  const isPropsPattern = pattern =>
    pattern === param.name ||
    (ts.isVariableDeclaration(pattern.parent) &&
      isProps(pattern.parent.initializer));
  let found = false;
  const walk = n => {
    if (found || !n) return;
    if (
      (ts.isPropertyAccessExpression(n) &&
        isChildrenKey(n.name) &&
        isProps(n.expression)) ||
      (ts.isElementAccessExpression(n) &&
        isChildrenKey(n.argumentExpression) &&
        isProps(n.expression)) ||
      (ts.isBindingElement(n) &&
        !n.dotDotDotToken &&
        isChildrenKey(n.propertyName ?? n.name) &&
        isPropsPattern(n.parent))
    ) {
      found = true;
      return;
    }
    ts.forEachChild(n, walk);
  };
  walk(fn);
  return found;
}

/**
 * A small interface rendered as its object shape, or null when it is too
 * complex to read as one cell (extends a base, or carries a method/index
 * signature). Property-only and short is the bar — anything else belongs in a
 * table of its own, not inlined into a Type column.
 */
function interfaceShape(ts, decl) {
  if (decl.heritageClauses?.length) return null;
  if (!decl.members.length || decl.members.length > 4) return null;
  const parts = [];
  for (const m of decl.members) {
    if (!ts.isPropertySignature(m) || !m.type || !m.name) return null;
    parts.push(
      `${m.name.getText()}${m.questionToken ? '?' : ''}: ${shownType(ts, m)}`
    );
  }
  return `{ ${parts.join('; ')} }`;
}

/** Local `type X = 'a' | 'b'` aliases, for inlining short unions. */
function localStringUnionAliases(ts, sf) {
  const out = new Map();
  for (const stmt of sf.statements) {
    if (!ts.isTypeAliasDeclaration(stmt)) continue;
    const rendered = unionExpansion(ts, stmt);
    if (rendered && rendered.length <= ALIAS_INLINE_MAX) {
      out.set(stmt.name.text, rendered);
    }
  }
  return out;
}

/**
 * A type alias rendered as its union of simple members, or null when it aliases
 * something that would not read as a list (an object type, a generic, another
 * alias chain). Numbers count: `BulmaGapValue` is `0 | … | 8 | '0' | … | '8'`,
 * and restricting this to string literals is what made columns.md's `gap` cell
 * regress from "number | string (0-8)" to a bare alias name.
 */
function unionExpansion(ts, decl, resolve = () => null) {
  const t = decl.type;
  const isSimple = n =>
    ts.isLiteralTypeNode(n) ||
    n.kind === ts.SyntaxKind.NumberKeyword ||
    n.kind === ts.SyntaxKind.StringKeyword ||
    n.kind === ts.SyntaxKind.BooleanKeyword;
  // `(typeof validSubTitleSizes)[number]` — the dominant shape in this repo.
  // Reading it off the `as const` array is what lets `SubTitleSize` inline as
  // `'1' | … | '6'` instead of leaving a bare name where the page listed six
  // literals. `TYPE_DISPLAY` still intercepts the huge shared arrays first.
  if (t && ts.isIndexedAccessTypeNode(t)) {
    const m = t.getText().match(/^\(typeof (\w+)\)\[number\]$/);
    const arr =
      m &&
      decl
        .getSourceFile()
        .statements.flatMap(st =>
          ts.isVariableStatement(st) ? st.declarationList.declarations : []
        )
        .find(d => d.name.getText() === m[1])?.initializer;
    const literals =
      arr &&
      ts.isAsExpression(arr) &&
      ts.isArrayLiteralExpression(arr.expression)
        ? arr.expression.elements
        : null;
    if (literals?.length && literals.every(e => ts.isStringLiteral(e))) {
      return literals.map(e => e.getText()).join(' | ');
    }
    return null;
  }
  // A one-member "union": `export type CellSpanValue = number`. Not a union
  // node at all, so the check below never saw it and cell.md rendered
  // `colSpan`/`rowSpan` as a bare `CellSpanValue` — strictly less than the
  // `number` the hand-written table said.
  if (t && isSimple(t)) return t.getText();

  const nodes = t && ts.isUnionTypeNode(t) ? t.types : null;
  if (!nodes) return null;
  // Members may be other aliases: `BulmaFixedGridColsProp = BulmaFixedGridCols
  // | 'auto'`. Requiring every member to be simple left grid.md's primary
  // `fixedCols` opaque while its five per-breakpoint siblings — typed with the
  // inner alias directly — expanded to `0 | … | 12` in the same table.
  const parts = nodes.map(n => {
    if (isSimple(n)) return n.getText();
    if (ts.isTypeReferenceNode(n) && ts.isIdentifier(n.typeName)) {
      return resolve(n.typeName.text);
    }
    // A member naming a type we cannot expand — `Intl.DateTimeFormatOptions`
    // is a qualified name, not an identifier we index. Its own source text is
    // what the reader wants: `DateFormatOption` had regressed the three
    // datetime pages from main's `string | Intl.DateTimeFormatOptions` to a
    // bare alias that isn't even exported from the barrel.
    if (ts.isTypeReferenceNode(n)) return n.getText();
    return null;
  });
  if (parts.some(p => !p)) return null;
  return parts.join(' | ');
}

/**
 * The source files of the packages `pkg`'s tables may name, in the order a
 * lookup searches them (`packageScope`), each package's in program order.
 */
function scopeFiles(program, pkg) {
  const files = program.getSourceFiles();
  return packageScope(pkg).flatMap(each =>
    files.filter(sf => packageOfFile(sf.fileName) === each)
  );
}

/**
 * Every type alias a props table of `pkg` might name, keyed by name.
 * Cross-module by design: `BulmaGapValue` is declared in `grid/Grid.tsx` and
 * used by `columns/Columns.tsx`, so a same-file-only index leaves it as a bare
 * name on columns.md — strictly less than the prose it replaced.
 *
 * Read from `pkg` and the packages it builds on, its own first, so a chart's
 * table finds the library's aliases and a library table never finds a
 * chart's.
 */
const aliasIndexes = new Map();
function allAliases(ts, program, pkg = LIBRARY) {
  if (aliasIndexes.has(pkg)) return aliasIndexes.get(pkg);
  const aliasIndex = new Map();
  aliasIndexes.set(pkg, aliasIndex);
  const indirect = new Map(); // alias -> alias it forwards to
  const mixed = new Map(); // alias -> decl, unions naming other aliases
  for (const sf of scopeFiles(program, pkg)) {
    for (const stmt of sf.statements) {
      // A small local INTERFACE named in a type cell, rendered as its object
      // shape. `IconTextItem` is declared (not exported) in IconText.tsx, so a
      // reader meeting `IconTextItem[]` could neither import it nor find it on
      // the page — icontext.md had regressed from main's self-describing
      // `{ iconProps: IconProps, text?: string }[]` to that bare name.
      if (ts.isInterfaceDeclaration(stmt)) {
        const shape = interfaceShape(ts, stmt);
        if (
          shape &&
          shape.length <= ALIAS_INLINE_MAX &&
          !aliasIndex.has(stmt.name.text)
        ) {
          aliasIndex.set(stmt.name.text, {
            expansion: shape,
            summary: jsdocText(ts, stmt),
          });
        }
        continue;
      }
      if (!ts.isTypeAliasDeclaration(stmt)) continue;
      const name = stmt.name.text;
      if (aliasIndex.has(name) || indirect.has(name)) continue;
      const expansion = unionExpansion(ts, stmt);
      if (expansion) {
        aliasIndex.set(name, { expansion, summary: jsdocText(ts, stmt) });
      } else if (stmt.type && ts.isUnionTypeNode(stmt.type)) {
        // Deferred: a member names an alias this pass may not have reached yet.
        // Resolved to a fixpoint below, once every directly-expandable alias
        // is in the index.
        mixed.set(name, stmt);
      } else if (
        ts.isTypeReferenceNode(stmt.type) &&
        ts.isIdentifier(stmt.type.typeName)
      ) {
        // `export type BulmaGapSize = BulmaGapValue` — a rename, not a new
        // type. Without following it, columns.md's six `gapSize*` props show a
        // name with no definition anywhere on the page.
        indirect.set(name, {
          to: stmt.type.typeName.text,
          summary: jsdocText(ts, stmt),
        });
      }
    }
  }
  // Fixpoint over BOTH deferred kinds together. Resolving the mixed unions
  // first and the renames afterwards — as this did originally — leaves a mixed
  // union whose member names a forward-only alias permanently opaque, and a
  // rename pointing at a mixed alias equally so. Interleaving settles both
  // directions. Each round can only widen the index, so it converges; the
  // bound stops a mutually-recursive pair spinning.
  //
  // Running OUT of rounds is different from settling: an alias that genuinely
  // cannot expand stops making progress and the loop exits clean, leaving it to
  // the `**Types:**` footnote. But if the bound cuts the loop off while it is
  // still resolving, the surviving aliases silently degrade to bare names —
  // exactly the regression this generator exists to prevent. Fail instead.
  const resolve = n => aliasIndex.get(n)?.expansion ?? null;
  let progressed = true;
  for (let round = 0; progressed && (mixed.size || indirect.size); round += 1) {
    if (round === ALIAS_FIXPOINT_ROUNDS) {
      throw new Error(
        `alias resolution was still making progress after ` +
          `${ALIAS_FIXPOINT_ROUNDS} rounds — unresolved: ` +
          `${[...mixed.keys(), ...indirect.keys()].sort().join(', ')}. ` +
          `Raise ALIAS_FIXPOINT_ROUNDS or break the alias chain; leaving these ` +
          `unexpanded would render them as bare names.`
      );
    }
    progressed = false;
    for (const [name, stmt] of mixed) {
      const expansion = unionExpansion(ts, stmt, resolve);
      if (!expansion) continue;
      aliasIndex.set(name, { expansion, summary: jsdocText(ts, stmt) });
      mixed.delete(name);
      progressed = true;
    }
    for (const [name, { to, summary }] of indirect) {
      const target = aliasIndex.get(to);
      if (!target) continue;
      // Keep BOTH summaries. The rename usually restates the purpose in the
      // consumer's terms ("Possible values for the Bulma columns gap size")
      // while the target explains the values ("0-8 spacing scale… as a number
      // or a numeric string"); either alone loses half of what the old cell
      // said.
      aliasIndex.set(name, {
        expansion: target.expansion,
        summary: [summary, target.summary].filter(Boolean).join(' '),
      });
      indirect.delete(name);
      progressed = true;
    }
  }
  return aliasIndex;
}

/**
 * Split a type's source text on its TOP-LEVEL union pipes, so pipes nested in
 * generics or object types (`Record<string, A | B>`) stay with their member.
 */
function splitUnion(text) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '<' || ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === '>' || ch === ')' || ch === ']' || ch === '}') depth--;
    else if (ch === '|' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map(p => p.trim()).filter(Boolean);
}

/**
 * The members of a printed union, split on the bars between them. A bar inside
 * a type argument is part of its member, as in `FieldBinding<string | null>`,
 * and an arrow's `>` closes nothing. Exported for its tests.
 */
export function splitMembers(text) {
  const parts = [''];
  let depth = 0;
  for (const piece of text.split(' | ')) {
    const at = parts.length - 1;
    parts[at] = depth > 0 ? `${parts[at]} | ${piece}` : piece;
    for (const ch of piece.replaceAll('=>', '')) {
      if ('<([{'.includes(ch)) depth++;
      else if ('>)]}'.includes(ch)) depth--;
    }
    if (depth <= 0) parts.push('');
  }
  return parts.filter(Boolean);
}

/**
 * `ButtonProps` -> `ButtonOwnProps`. A polymorphic component splits its props in
 * two: the members live on the `*OwnProps` interface, while the public `*Props`
 * alias intersects that with the attributes of whatever `as` renders.
 */
const ownPropsName = name => name && name.replace(/Props$/, 'OwnProps');

/**
 * Source text of `<Interface>['<prop>']`, for lookup types. Indexed lazily over
 * the whole program because the interface usually lives in another module,
 * and per package as `allAliases` is: `pkg` is the package of the member
 * whose type names the lookup.
 */
const interfaceMemberIndexes = new Map();
function lookupMemberType(ts, ifaceName, propName, pkg = LIBRARY) {
  let interfaceMemberIndex = interfaceMemberIndexes.get(pkg);
  if (!interfaceMemberIndex) {
    const { program } = createProgram();
    interfaceMemberIndex = new Map();
    interfaceMemberIndexes.set(pkg, interfaceMemberIndex);
    for (const sf of scopeFiles(program, pkg)) {
      for (const stmt of sf.statements) {
        if (!ts.isInterfaceDeclaration(stmt)) continue;
        if (interfaceMemberIndex.has(stmt.name.text)) continue;
        interfaceMemberIndex.set(stmt.name.text, stmt);
      }
    }
  }
  // A polymorphic component's public `*Props` is a type ALIAS, so the index —
  // which holds interfaces — misses it, and `AvatarProps['size']` renders as
  // itself instead of the seven presets it names. The members live on the
  // `*OwnProps` interface beside it.
  const decl =
    interfaceMemberIndex.get(ifaceName) ??
    interfaceMemberIndex.get(ownPropsName(ifaceName));
  const member = decl?.members.find(
    m => m.name?.getText().replace(/^['"]|['"]$/g, '') === propName
  );
  return member?.type
    ? member.type.getText().replace(/\s+/g, ' ').trim()
    : null;
}

/** `['a', 'b'] as const` -> `'a' | 'b'`, for `(typeof arr)[number]`. */
function typeofArrayExpansion(ts, sf, arrayName) {
  const decl = sf.statements
    .flatMap(st =>
      ts.isVariableStatement(st) ? st.declarationList.declarations : []
    )
    .find(d => d.name.getText() === arrayName);
  const init = decl?.initializer;
  const elements =
    init &&
    ts.isAsExpression(init) &&
    ts.isArrayLiteralExpression(init.expression)
      ? init.expression.elements
      : null;
  if (!elements?.length || !elements.every(e => ts.isStringLiteral(e)))
    return null;
  return elements.map(e => e.getText()).join(' | ');
}

/**
 * The constraint of an enclosing type parameter named `name`, or null if `name`
 * is not one. `T` in `ButtonProps<T extends React.ElementType = 'button'>`
 * resolves to `React.ElementType`.
 */
function typeParamConstraint(ts, member, name) {
  if (!/^[A-Za-z_$][\w$]*$/.test(name)) return null;
  for (let n = member; n; n = n.parent) {
    const param = n.typeParameters?.find(tp => tp.name.text === name);
    if (param) {
      return param.constraint
        ? param.constraint.getText().replace(/\s+/g, ' ')
        : null;
    }
  }
  return null;
}

/**
 * A member's type as its source spells it, less the `undefined` of an optional
 * prop. Props type themselves `T | undefined` so a caller with
 * `exactOptionalPropertyTypes` on can pass `undefined` (#1707), and being
 * optional already says a prop may be left out, so the table shows `T`. Only
 * `undefined`, and only on an optional prop: `null`, and a required prop's
 * `undefined`, are values a caller passes on purpose.
 */
function shownTypeNodes(ts, member) {
  const node = member.type;
  if (!member.questionToken || !ts.isUnionTypeNode(node)) return [node];
  const kept = node.types.filter(
    t => t.kind !== ts.SyntaxKind.UndefinedKeyword
  );
  return kept.length && kept.length < node.types.length ? kept : [node];
}

/**
 * {@link shownTypeNodes} as source text. A function type left on its own loses
 * the parentheses `| undefined` needed.
 */
function shownType(ts, member) {
  const nodes = shownTypeNodes(ts, member);
  if (nodes.length === 1 && ts.isParenthesizedTypeNode(nodes[0])) {
    return nodes[0].type.getText();
  }
  return nodes.map(t => t.getText()).join(' | ');
}

/** A member's type as a props table prints it, one rendered union member at a time. */
export function renderTypeText(ts, member, aliases, linkBase, used, opts = {}) {
  const { markdown = true, refs = null } = opts;
  let text = member.type ? shownType(ts, member) : 'unknown';
  text = text.replace(/\s+/g, ' ').trim();

  // Inline alias references PER UNION MEMBER, not just when the whole type is
  // one alias: `AvatarSize | number` would otherwise leave `AvatarSize` bare
  // where avatar.md listed all seven presets.
  const sf = member.getSourceFile();
  const expandPart = part => {
    // An INLINE `(typeof checkboxColors)[number]`. The named-alias path above
    // only sees these when someone bothered to name the type; several
    // interfaces use the indexed access directly, and the pages listed the
    // literals. TYPE_DISPLAY still intercepts the three big shared arrays.
    const idx = part.match(/^\(typeof (\w+)\)\[number\]$/);
    if (idx) {
      const expanded = typeofArrayExpansion(ts, sf, idx[1]);
      if (expanded && expanded.length <= ALIAS_INLINE_MAX) {
        return splitUnion(expanded);
      }
      return null;
    }
    // `AvatarProps['size']` — a lookup type, used by wrappers that mirror a
    // prop of the component they wrap. avatars.md listed the seven size
    // literals; leaving the lookup unexpanded shows the reader nothing.
    const lookup = part.match(/^(\w+)\[['"](\w+)['"]\]$/);
    if (!lookup) return null;
    const member = lookupMemberType(
      ts,
      lookup[1],
      lookup[2],
      packageOfFile(sf.fileName) ?? LIBRARY
    );
    return member ? splitUnion(member) : null;
  };

  const parts = splitUnion(text).flatMap(part => {
    // `as?: T` on a polymorphic props type. The bare parameter name means
    // nothing to a reader — and it is not an alias either, so it would land in
    // the footnote set with no definition to print. What a caller may actually
    // pass is the parameter's CONSTRAINT, which is what the non-generic form
    // printed before #641.
    const constraint = typeParamConstraint(ts, member, part);
    if (constraint) part = constraint;
    if (aliases.has(part)) return splitUnion(aliases.get(part));
    // `IconTextItem[]` — an ARRAY of a known alias. Looking up the whole cell
    // text missed it, so icontext.md kept a bare name where main spelled the
    // shape out. Only object shapes are re-wrapped: expanding an array of a
    // long union inline would be unreadable, and those keep the footnote.
    const arr = part.match(/^(\w+)\[\]$/);
    if (arr && aliases.has(arr[1])) {
      const inner = aliases.get(arr[1]);
      if (inner.startsWith('{')) return [`${inner}[]`];
    }
    const looked = expandPart(part);
    if (looked) {
      return looked.flatMap(p =>
        aliases.has(p) ? splitUnion(aliases.get(p)) : [p]
      );
    }
    // Too long to inline. Keep the name, and record it so the page can define
    // it once in a footnote under the table — a reader who meets
    // `BulmaGapValue` in a cell otherwise has an identifier and nowhere to
    // look it up.
    if (used) used.add(part.replace(/\[\]$/, ''));
    return [part];
  });

  // Normalise what merging the members of a union PROPS TYPE throws up.
  // `SliderProps` is `SliderSingleProps | SliderRangeProps`, and the branch
  // that forbids a prop types it `never` — so `minDistance` merged to
  // `never | number` and `range` to `false | true`, neither of which means
  // anything to a reader of a props table.
  const seen = new Set();
  let members = parts.filter(p => !seen.has(p) && seen.add(p));
  if (members.length > 1) members = members.filter(p => p !== 'never');
  // And the `undefined` that an expanded lookup or alias brings in, by this
  // prop's optionality, as `shownTypeNodes` does for its own union.
  if (member.questionToken && members.length > 1) {
    members = members.filter(p => p !== 'undefined');
  }
  if (
    members.length === 2 &&
    members.includes('false') &&
    members.includes('true')
  ) {
    members = ['boolean'];
  }

  // Render each union member separately. Working per-member (rather than doing
  // string surgery on the whole type) is what lets a TYPE_DISPLAY label contain
  // spaces — "Bulma color" — without the renderer having to tokenise prose.
  //
  // Pipes are emitted RAW: escapeCell() owns table escaping, and escaping in
  // both places yields a stray backslash that ends the escape and splits the
  // cell into extra columns.
  //
  // `markdown: false` renders the same member list for a consumer that is not
  // a markdown page (the MCP index): no backticks, and a TYPE_DISPLAY hit
  // becomes its bare label plus a structured `refs` entry, because a JSON
  // consumer cannot follow a page-relative link.
  return members
    .map(member => {
      const display = TYPE_DISPLAY.find(d => d.from === member);
      if (display) {
        if (refs) refs.add(display.link);
        return markdown
          ? `[${display.label}](${linkBase}${display.link}.md)`
          : display.label;
      }
      return markdown ? codeSpan(member) : member;
    })
    .join(' | ');
}

/**
 * `text` as a markdown code span, fenced with one more backtick than the
 * longest run inside it, so a template literal type (`` `${number}%` ``)
 * keeps its own backticks. Text with none gets single backticks.
 */
export function codeSpan(text) {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map(r => r.length));
  const fence = '`'.repeat(longest + 1);
  const pad = /^`|`$/.test(text) ? ' ' : '';
  return `${fence}${pad}${text}${pad}${fence}`;
}

/**
 * Heritage bases split into ones we expand (locally declared interfaces, e.g.
 * the module-private `SliderBaseProps`) and ones that become the catch-all row.
 */
/**
 * Resolve a type reference to the interface it names.
 *
 * An IMPORTED interface arrives as an alias symbol whose `declarations` are the
 * import specifier, not the interface — so a plain `declarations.find(isInterface)`
 * silently misses every cross-module base. `DateInputProps extends
 * DateInputBaseProps` lost all 38 of its inherited props that way.
 */
function resolveInterface(ts, checker, node) {
  // Heritage clauses give an ExpressionWithTypeArguments (`.expression`), but an
  // Omit/Pick type argument is a TypeReferenceNode (`.typeName`). Reading only
  // `.expression` silently resolved nothing for the latter.
  const target = ts.isIdentifier(node)
    ? node
    : ts.isTypeReferenceNode(node)
      ? node.typeName
      : (node.expression ?? node);
  let sym = checker.getSymbolAtLocation(target);
  if (sym && sym.flags & ts.SymbolFlags.Alias) {
    try {
      sym = checker.getAliasedSymbol(sym);
    } catch {
      /* not an alias after all */
    }
  }
  const decl = sym?.declarations?.find(
    d => ts.isInterfaceDeclaration(d) || ts.isTypeAliasDeclaration(d)
  );
  if (!decl) return null;
  // Any package's, so a chart's props expand the shared bases in
  // `bestax-charts/src/types.ts` as a library component's expand its own.
  return packageOfFile(decl.getSourceFile().fileName) ? decl : null;
}

/**
 * React's prop-derivation helpers. A props type built on one of these has no
 * element name in its source text at all — the element is whatever `as` says —
 * so the `HTML*Element` substring `catchAllRow` looks for is simply absent.
 */
const REACT_DERIVED_PROPS = new Set([
  'ComponentPropsWithoutRef',
  'ComponentPropsWithRef',
  'ComponentProps',
]);

/**
 * `React.ComponentPropsWithoutRef<T>` -> a `polymorphic` catch-all entry
 * carrying the element `as` defaults to.
 *
 * `''` is a guard against a type-parameter default this reader does not
 * understand, not a supported shape: every polymorphic props type here defaults
 * to a tag, and a test holds them to it. Defaulting to the CONSTRAINT instead
 * would spread `ComponentPropsWithoutRef` across every element at once and
 * accept anything.
 */
function polymorphicBase(ts, node) {
  if (!node || !ts.isTypeReferenceNode(node)) return null;
  const nm = node.typeName;
  const last = ts.isQualifiedName(nm) ? nm.right.text : nm.text;
  if (!REACT_DERIVED_PROPS.has(last)) return null;
  return {
    kind: 'polymorphic',
    element: defaultElement(ts, node.typeArguments?.[0]),
    asKind: asConstraintKind(ts, node.typeArguments?.[0]),
  };
}

/**
 * Whether the type parameter behind `T` is constrained to a closed set of
 * intrinsic TAGS rather than an open `React.ElementType`.
 *
 * It decides one word in the catch-all row. A component narrowed to
 * `'a' | 'div' | 'button'` takes no component at all — `__typetests__` asserts
 * `<Dropdown.Item as={RouterLink}>` is rejected — so promising "the element or
 * component selected by `as`" tells a reader, and the MCP index an assistant
 * answers from, that a shape the compiler refuses is supported.
 *
 * Resolved from source, like the rest of this reader: an inline union of
 * string literals, or a type alias that is one, one hop away, in the same
 * file (`DropdownItemElement`) or imported (`LayoutElement`, which Stack,
 * Group, Center and Flex share).
 *
 * Returns 'tags', 'open' (an explicit `React.ElementType`) or 'unknown'. Both
 * recognized kinds are detected POSITIVELY, and a test holds every polymorphic
 * component to one of them — because 'unknown' has no safe answer. Falling back
 * to the open wording over-promises on a constrained component, which is the
 * defect this helper exists to fix; falling back to the closed wording
 * under-promises on the components that really do take any element. The
 * fallback is 'open' to preserve the long-standing wording, so the test is what
 * actually protects the contract: a constraint this reader can't follow makes
 * the kind 'unknown', and the test says so rather than the docs quietly
 * regressing.
 */
function asConstraintKind(ts, arg) {
  if (!arg || !ts.isTypeReferenceNode(arg) || !ts.isIdentifier(arg.typeName)) {
    return 'unknown';
  }
  const want = arg.typeName.text;
  let constraint = null;
  for (let n = arg; n; n = n.parent) {
    const param = n.typeParameters?.find(tp => tp.name.text === want);
    if (param) {
      constraint = param.constraint;
      break;
    }
  }
  if (!constraint) return 'unknown';
  if (isTagUnion(ts, constraint, arg)) return 'tags';
  if (ts.isTypeReferenceNode(constraint)) {
    const nm = constraint.typeName;
    const last = ts.isQualifiedName(nm) ? nm.right.text : nm.text;
    if (last === 'ElementType') return 'open';
  }
  return 'unknown';
}

/** A union of string-literal types, following one alias hop in the same file. */
function isTagUnion(ts, node, scope, hopped = false) {
  if (!node) return false;
  if (ts.isUnionTypeNode(node)) {
    return node.types.every(
      t => ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal)
    );
  }
  if (ts.isLiteralTypeNode(node) && ts.isStringLiteral(node.literal)) {
    return true;
  }
  if (
    hopped ||
    !ts.isTypeReferenceNode(node) ||
    !ts.isIdentifier(node.typeName)
  ) {
    return false;
  }
  const name = node.typeName.text;
  let file = scope;
  while (file && !ts.isSourceFile(file)) file = file.parent;
  const alias =
    file?.statements?.find(
      st => ts.isTypeAliasDeclaration(st) && st.name.text === name
    ) ?? importedAlias(ts, node);
  return isTagUnion(ts, alias?.type, scope, true);
}

/**
 * The type alias an imported name refers to, through the program's checker.
 * Stack, Group, Center and Flex share `LayoutElement` from
 * `helpers/stackLayout.tsx`, so their constraint is an import, not an alias
 * in their own file.
 */
function importedAlias(ts, node) {
  const decl = resolveInterface(ts, createProgram().checker, node);
  return decl && ts.isTypeAliasDeclaration(decl) ? decl : null;
}

/**
 * A string-literal type, or a type parameter whose DEFAULT is one. `T` in
 * `ButtonProps<T extends React.ElementType = 'button'>` resolves to `button`.
 */
function defaultElement(ts, arg) {
  if (!arg) return '';
  if (ts.isLiteralTypeNode(arg) && ts.isStringLiteral(arg.literal)) {
    return arg.literal.text;
  }
  if (!ts.isTypeReferenceNode(arg) || !ts.isIdentifier(arg.typeName)) return '';
  const want = arg.typeName.text;
  for (let n = arg; n; n = n.parent) {
    const param = n.typeParameters?.find(tp => tp.name.text === want);
    if (param) return defaultElement(ts, param.default);
  }
  return '';
}

/** String-literal keys of an `Omit<T, K>` / `Pick<T, K>` second argument. */
function literalKeys(ts, node) {
  if (!node) return [];
  const nodes = ts.isUnionTypeNode(node) ? node.types : [node];
  return nodes
    .filter(n => ts.isLiteralTypeNode(n) && ts.isStringLiteral(n.literal))
    .map(n => n.literal.text);
}

/**
 * Heritage split into bases we expand and bases that feed the catch-all row.
 *
 * `Omit<T, K>` and `Pick<T, K>` are unwrapped: without this, `LinkButtonProps
 * extends Omit<ButtonProps, 'color' | …>` resolves the symbol of `Omit` — a lib
 * type — so all of ButtonProps vanished into the catch-all. React's attribute
 * types and BulmaClassesProps stay in the catch-all deliberately; they are the
 * ~250 DOM props the hand-written tables never enumerated either.
 */
function classifyTypeNode(ts, checker, node, out, _seen) {
  if (!node) return;
  if (ts.isParenthesizedTypeNode(node)) {
    classifyTypeNode(ts, checker, node.type, out, _seen);
    return;
  }
  // `A | B` and `A & B` both contribute every prop they mention. A docs table
  // is a catalogue, not a type — `SliderProps = SliderSingleProps |
  // SliderRangeProps` documents the props of both modes, which is exactly what
  // slider.md wrote by hand.
  if (ts.isUnionTypeNode(node) || ts.isIntersectionTypeNode(node)) {
    for (const t of node.types) classifyTypeNode(ts, checker, t, out, _seen);
    return;
  }
  // An inline `{ as?: 'div' }` in an intersection — real props with nowhere
  // else to live. ControlProps declares `as` and `ref` this way.
  if (ts.isTypeLiteralNode(node)) {
    out.literals.push(node);
    return;
  }

  const text = node.getText();

  // Omit<T, K> / Pick<T, K> — expand T, then filter its members by K.
  const ref = ts.isTypeReferenceNode(node)
    ? node.typeName
    : (node.expression ?? null);
  const name = ref && ts.isIdentifier(ref) ? ref.text : null;

  // The helper props, matched STRUCTURALLY. A substring test on the node's
  // source text also fired for `Omit<React.HTMLAttributes<HTMLElement>, keyof
  // BulmaClassesProps>` — where the name appears as the omit KEY LIST, not as
  // the base being omitted. That returned before the Omit branch below ever
  // ran, so `HTMLElement` never reached catchAllRow and menu.md's four tables
  // plus dropdown.md's two rendered "Bulma helper props" with the "All standard
  // HTML attributes" half silently dropped.
  const isHelpers =
    name === 'BulmaClassesProps' ||
    ((name === 'Omit' || name === 'Pick') &&
      node.typeArguments?.[0] &&
      ts.isTypeReferenceNode(node.typeArguments[0]) &&
      ts.isIdentifier(node.typeArguments[0].typeName) &&
      node.typeArguments[0].typeName.text === 'BulmaClassesProps');
  if (isHelpers) {
    out.external.push({ kind: 'helpers' });
    return;
  }

  if ((name === 'Omit' || name === 'Pick') && node.typeArguments?.length >= 1) {
    const inner = resolveInterface(ts, checker, node.typeArguments[0]);
    const keys = literalKeys(ts, node.typeArguments[1]);
    if (inner) {
      // `keyof React.HTMLAttributes<…>` yields no literal keys; an empty Omit
      // list keeps everything, which is the right reading — the members it
      // removes are DOM attributes the catch-all row covers anyway.
      const filter =
        name === 'Omit' ? n => !keys.includes(n) : n => keys.includes(n);
      pushExpand(ts, checker, inner, filter, out, _seen);
      return;
    }
    // Not a repo type (Omit of a DOM type) — summarise it instead.
    out.external.push(
      polymorphicBase(ts, node.typeArguments[0]) ?? { kind: 'dom', text }
    );
    return;
  }

  const target = resolveInterface(ts, checker, node);
  if (target) pushExpand(ts, checker, target, () => true, out, _seen);
  else out.external.push(polymorphicBase(ts, node) ?? { kind: 'dom', text });
}

/**
 * Queue an interface for expansion. A type ALIAS has no members of its own, so
 * it is dissolved into whatever it aliases, carrying the caller's filter down.
 */
function pushExpand(ts, checker, decl, filter, out, _seen) {
  if (ts.isTypeAliasDeclaration(decl)) {
    if (_seen.has(decl)) return;
    _seen.add(decl);
    const inner = { expand: [], external: [], literals: [] };
    classifyTypeNode(ts, checker, decl.type, inner, _seen);
    out.external.push(...inner.external);
    out.literals.push(...inner.literals);
    for (const e of inner.expand) {
      out.expand.push({ decl: e.decl, filter: n => filter(n) && e.filter(n) });
    }
    return;
  }
  if (_seen.has(decl)) return;
  _seen.add(decl);
  out.expand.push({ decl, filter });
}

/**
 * Bases split into the repo-local ones we expand, the external ones that feed
 * the catch-all row, and inline type literals whose members are props in their
 * own right.
 *
 * `Omit<T, K>` and `Pick<T, K>` are unwrapped: without this, `LinkButtonProps
 * extends Omit<ButtonProps, 'color' | …>` resolves the symbol of `Omit` — a lib
 * type — so all of ButtonProps vanished into the catch-all. React's attribute
 * types and BulmaClassesProps stay in the catch-all deliberately; they are the
 * ~250 DOM props the hand-written tables never enumerated either.
 *
 * `decl` may be an interface OR a type alias: `ControlProps` and `SliderProps`
 * are unions, and treating a props type as necessarily an interface rendered
 * both pages with no table at all.
 */
function classifyHeritage(ts, checker, decl, _seen = new Set()) {
  const out = { expand: [], external: [], literals: [] };
  if (ts.isTypeAliasDeclaration(decl)) {
    classifyTypeNode(ts, checker, decl.type, out, _seen);
  } else {
    for (const clause of decl.heritageClauses ?? []) {
      for (const typeNode of clause.types) {
        classifyTypeNode(ts, checker, typeNode, out, _seen);
      }
    }
  }
  return { ...out, seen: _seen };
}

function catchAllRow(external, markdown = true) {
  const elements = new Set();
  const polymorphic = new Set();
  let helpers = false;
  for (const e of external) {
    if (e.kind === 'helpers') {
      helpers = true;
      continue;
    }
    if (e.kind === 'polymorphic') {
      // "props", not "attributes": with `as={RouterLink}` what passes through
      // is that component's props, which is exactly what
      // `ComponentPropsWithoutRef<T>` resolves to.
      // "selected by `as`" rather than "`as` renders": the structured mode
      // strips backticks for the MCP index, and "the element or component as
      // renders" reads as a broken sentence there.
      // "Remaining", not "all": this is the catch-all row, and the props type
      // subtracts the component's own keys (plus `color`) from the element's
      // side. `Menu.Item` withholds more still — `title`/`style` document the
      // wrapper `<li>`. Promising "all props of the target" names props the
      // type deliberately does not forward.
      // "element or component" only where `as` really takes both. A closed
      // tag union takes no component, and saying otherwise names a shape the
      // compiler refuses (#663).
      const target = e.asKind === 'tags' ? 'element' : 'element or component';
      polymorphic.add(
        e.element
          ? `remaining props of the ${target} selected by \`as\` (default \`<${e.element}>\`)`
          : `remaining props of the ${target} selected by \`as\``
      );
      continue;
    }
    // Every match, not the first. A component whose base is a UNION of elements
    // — `Level.Item` is `HTMLDivElement | HTMLParagraphElement | HTMLAnchorElement`
    // — was described by whichever one came first, so its page and the MCP index
    // both said "<div> attributes" and named neither the `<p>` nor the `<a>` it
    // also renders.
    for (const m of e.text.matchAll(/(?:HTML|SVG)\w*Element/g)) {
      elements.add(DOM_ELEMENT_LABELS[m[0]] ?? 'HTML');
    }
  }
  // Surfaced so a test can hold every polymorphic component to a RECOGNIZED
  // constraint. 'unknown' silently takes the open wording, which over-promises
  // on a constrained component — the one direction this must not regress in.
  const asKinds = [
    ...new Set(
      external.filter(e => e.kind === 'polymorphic').map(e => e.asKind)
    ),
  ].sort();
  const parts = [];
  if (elements.size) {
    parts.push(`all standard ${[...elements].sort().join(' / ')} attributes`);
  }
  parts.push(...[...polymorphic].sort());
  if (helpers) parts.push('Bulma helper props');
  if (!parts.length) return null;
  // `helpers` records whether BulmaClassesProps is actually in the heritage —
  // a component like Skeleton that only inherits DOM attributes has nowhere
  // to send a "See Helper Props" link, and pointing there anyway describes
  // props the component doesn't accept.
  //
  // DOM_ELEMENT_LABELS carries its own code spans (`<td>`/`<th>` is two of
  // them), so a structured consumer strips them from the finished sentence
  // rather than the table being rebuilt without them.
  // The leading clause is written lowercase so a polymorphic clause can follow
  // one; the sentence is capitalised once, here.
  const joined = parts.join(' and ');
  const text = joined.charAt(0).toUpperCase() + joined.slice(1);
  return {
    text: markdown ? text : text.replace(/`/g, ''),
    helpers,
    ...(asKinds.length ? { asKinds } : {}),
  };
}

/**
 * Destructuring defaults of whatever component implements an interface, found
 * in the interface's own module. Needed because a thin wrapper (`TimeInput` ->
 * `TimeInputBase`) declares none of the defaults it documents.
 */
const interfaceDefaultsCache = new Map();
function defaultsForInterface(ts, decl) {
  if (interfaceDefaultsCache.has(decl)) return interfaceDefaultsCache.get(decl);
  const sf = decl.getSourceFile();
  const inits = topLevelInitializers(ts, sf);
  let found = new Map();
  for (const [name, init] of inits) {
    if (propsInterfaceName(ts, inits, name) !== decl.name.text) continue;
    const fn = componentFunction(ts, init);
    if (!fn) continue;
    found = destructuredDefaults(ts, fn);
    break;
  }
  interfaceDefaultsCache.set(decl, found);
  return found;
}

/**
 * Whether `derived` reaches `base` through its heritage, so that a member
 * `derived` declares overrides the one `base` declares under the same name.
 * `reachedFrom` maps each base to the declaration whose heritage reached it.
 * Two branches of a union props type reach neither the other, so neither
 * overrides. Exported for its tests.
 */
export function overrides(derived, base, reachedFrom) {
  for (let d = reachedFrom.get(base); d; d = reachedFrom.get(d)) {
    if (d === derived) return true;
  }
  return false;
}

/**
 * Whether a member forbids its prop rather than typing it: a property typed
 * exactly `undefined` or `never`, which is how one branch of a union props
 * type says the prop is absent on that path (`name?: undefined`).
 */
function forbidsProp(ts, member) {
  const kind = member.type?.kind;
  return (
    ts.isPropertySignature(member) &&
    (kind === ts.SyntaxKind.UndefinedKeyword ||
      kind === ts.SyntaxKind.NeverKeyword)
  );
}

function memberRows(
  ts,
  decl,
  aliases,
  defaults,
  linkBase,
  inherited = false,
  used = null,
  opts = {}
) {
  // `implied: false` gives an optional boolean no default of `false`: a
  // props table assumes the destructuring default a component gives it, and a
  // plain data interface has none (`DataTableColumn.filterable` is on when
  // left out).
  const { markdown = true, implied = true } = opts;
  const rows = [];
  for (const member of decl.members ?? []) {
    if (!ts.isPropertySignature(member) && !ts.isMethodSignature(member))
      continue;
    const name = member.name.getText().replace(/^['"]|['"]$/g, '');
    // `@internal` is TSDoc's "not part of the public API". A member carrying it
    // exists for the type system — `LinkButton` declares `isOutlined?: never`
    // so a custom `as` target cannot reintroduce a prop `Button` consumes — and
    // documenting it as a prop typed `never` tells a reader nothing.
    if (ts.getJSDocTags(member).some(t => t.tagName.text === 'internal')) {
      continue;
    }
    const explicit = jsdocTag(ts, member, 'defaultValue');
    // An optional prop typed exactly `boolean` with no destructuring default is
    // `undefined`, which every consumer treats as off — the hand-written tables
    // documented these as `false`, and dropping to `—` would lose real
    // information on every boolean flag in the library. Safe because nothing in
    // src/ defaults a boolean to true outside the destructuring pattern (an
    // explicit default or `@defaultValue` still wins).
    //
    // Except in controlled mode, where `undefined` is not "off" — it is what
    // selects UNCONTROLLED. `Collapse`'s `open` says so in its own comment
    // ("If provided, component is controlled"), and documenting `false` there
    // tells the reader the component starts closed and is controlled, which
    // are contradictory. A prop whose description says it controls the
    // component keeps an empty Default.
    const controlled = /\bcontrolled\b/i.test(jsdocText(ts, member));
    const shown = member.type ? shownTypeNodes(ts, member) : [];
    const impliedFalse =
      implied &&
      member.questionToken &&
      shown.length === 1 &&
      shown[0].kind === ts.SyntaxKind.BooleanKeyword &&
      !controlled
        ? 'false'
        : null;
    // `@deprecated` must reach the table. The hand-written pages led these rows
    // with "**Deprecated.** Use `gapMobile` instead."; reading only the comment
    // text would quietly drop the one thing a reader most needs to see.
    const deprecated = ts
      .getJSDocTags(member)
      .find(t => t.tagName.text === 'deprecated');
    const deprecationNote = deprecated
      ? (ts.getTextOfJSDocComment(deprecated.comment) ?? '')
          .replace(/\s+/g, ' ')
          .trim()
      : '';
    const note = deprecated ? `**Deprecated.** ${deprecationNote}`.trim() : '';
    // A TYPE_DISPLAY hit renders as a page-relative link in markdown mode; the
    // structured consumer gets the same information as a `valuesRef` field
    // instead, since it has no page to be relative to.
    const refs = markdown ? null : new Set();
    const type = renderTypeText(ts, member, aliases, linkBase, used, {
      markdown,
      refs,
    });
    rows.push({
      name,
      type,
      default: explicit ?? defaults.get(name) ?? impliedFalse,
      description: markdown
        ? [note, jsdocText(ts, member)].filter(Boolean).join(' ')
        : jsdocText(ts, member),
      inherited,
      node: member,
      ...(markdown
        ? {}
        : {
            deprecated: Boolean(deprecated),
            deprecationNote: deprecated ? deprecationNote : null,
            valuesRef: refs.size ? [...refs].sort()[0] : null,
          }),
    });
  }
  return rows;
}

/**
 * The Bulma root class a component renders, read from its first
 * `usePrefixedClassNames('<literal>')` call. This is what maps a component to
 * its root selector in the SCSS (`.#{iv.$class-prefix}hero`), so the CSS
 * variable table never needs a hand-maintained selector.
 */
function rootClassCandidates(ts, sf) {
  const out = [];
  const walk = node => {
    if (
      ts.isCallExpression(node) &&
      /usePrefixedClassNames$/.test(node.expression.getText()) &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      // `usePrefixedClassNames('', {…})` means "no root class, modifiers only"
      // (Td/Th/Tr colour their cell without a Bulma block class).
      const text = node.arguments[0].text;
      if (text && !out.includes(text)) out.push(text);
    }
    ts.forEachChild(node, walk);
  };
  if (sf) walk(sf);
  return out;
}

const kebab = name => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/**
 * Components whose root class cannot be derived from their name.
 *
 * Each was checked against the component source. Keep this list short: it
 * exists because a wrong root class is silent, so anything the name rule
 * cannot decide is stated explicitly rather than guessed.
 */
/**
 * The CSS-variable FAMILY a component owns, when it differs from its root class.
 *
 * These are two different questions. The root class is what the component
 * renders (`.skeleton-lines`); the variable family is what Bulma names its
 * variables after (`--bulma-skeleton-*`). They usually coincide, and where they
 * do this map stays out of the way.
 *
 * The semantic wrappers have no Bulma class at all — `Code` renders a bare
 * `<code>` — so without an entry here they can never find the variables that
 * `base/generic.scss` very much does define for them.
 */
const VAR_PREFIX_OVERRIDES = {
  Skeleton: 'skeleton', // root class is the `.skeleton-lines` variant
  Code: 'code', // bare <code>, styled by base/generic.scss
  Pre: 'pre',
  SkipLink: 'skip-link', // root class is `.skip-link-anchor`
  Strong: 'strong',
};

const ROOT_CLASS_OVERRIDES = {
  Checkbox: 'styled-checkbox', // renders a styled span, not `.checkbox`
  Radio: 'styled-radio',
  Taginput: 'taginput', // builds its root class via classNames(), not the hook
  Skeleton: 'skeleton-lines', // `.skeleton-lines` / `.skeleton-block` variants
  DateInputBase: 'input', // the trigger is an `.input`
  TimeInputBase: 'input',
  DateTimeInputBase: 'input',
  // Its helper props, className and style go on the container around its
  // `.input`, which registers the toggle's variables too.
  PasswordInputBase: 'password-input-container',
  // The row is Bulma's `.buttons`, the class Buttons renders too. Its segments
  // are Button's `.button`, which SCSS_SOURCES says why it doesn't claim.
  SegmentedControl: 'buttons',
  // Named past `.skip-link`, a class sites write for links of their own.
  SkipLink: 'skip-link-anchor',
  // Its root is `.stats` and Bulma's `.grid` at once, from one class string.
  Stats: 'stats',
  // Not ToggleButton, though it renders a `.button`: that class is Button's,
  // and SCSS_SOURCES in api-sources.mjs says why it stays without one.
  //
  // Stack, Group, Center and Flex all render `.stack` through the shared
  // `StackLayout` (helpers/stackLayout.tsx), so none names it in its own
  // module. Stack and Group claim it, for the gaps `_stack.scss` registers
  // there, which are theirs. Center and Flex have no gap of their own, so
  // they list no variables, the way Buttons doesn't.
  Stack: 'stack',
  Group: 'stack',
  // Its root is drawn by the internal `form/_selectInternals/DialogSelect.tsx`,
  // which it hands the class by name.
  TreeSelect: 'tree-select',
  // Drawn by DialogSelect too, as TreeSelect's is.
  Cascader: 'cascader',
  // Every chart's root is the `.chart` figure bestax-charts' internal
  // ChartFrame draws. Treemap names classes of its own in its module (its
  // breadcrumb), and Heatmap its (its cells and its legend), so the matcher
  // needs telling which is the root.
  Treemap: 'chart',
  Heatmap: 'chart',
};

/**
 * Extra root classes to probe for SCSS variable partials, beyond a
 * component's own `rootClass`/`varPrefix`.
 *
 * The `*Base -> input` entries in ROOT_CLASS_OVERRIDES above are correct for
 * PROPS (the trigger a reader can restyle via className really is an
 * `.input`), but wrong as the sole SCSS mapping: the calendar grid and the
 * time wheels are internal, unexported helpers
 * (`form/_pickerInternals/Calendar.tsx`, `.../TimeWheels.tsx`) that render
 * their OWN prefixed root class (`dateinput`, `timeinput`) and register a
 * whole partial's worth of variables under it. That class reaches neither
 * `pickRootClass` (it never appears in the *Base module's own source, only
 * in the helper it renders) nor the override (which points at `input`
 * instead), so `_dateinput.scss`, `_timeinput.scss` and `_datetimeinput.scss`
 * registered 36 variables no API page could ever show (#543). Kept separate
 * from `rootClass` rather than folded in, so the props page's override-advice
 * sentence keeps naming the actual visible root.
 *
 * `picker-popover` is the same story for a different element: all three
 * pickers open their panel through the shared, unexported `PickerPopover`
 * helper (`form/_pickerInternals/PickerPopover.tsx`), which renders its own
 * `.picker-popover` root and owns none of the three components exclusively.
 * `_picker-popover.scss` registers 8 of its 11 variables there at depth 1 —
 * reachable the same way once each picker probes that root too. The other 3
 * (`picker-trigger-*`) register two levels deep, inside an `@each` over the
 * three pickers' own container classes; `componentVars`' depth-1 filter
 * cannot reach them regardless of root, so they stay exempted in
 * `ORPHAN_EXEMPT` until that walk learns to descend a known-safe loop shape
 * (#543).
 */
export const EXTRA_VAR_ROOTS = {
  // The sort button declares its own variables, so it looks the same in
  // markup built from `useDataTable`'s props with no `.data-table` around it.
  DataTable: ['data-table-sort'],
  DateInput: ['dateinput', 'picker-popover'],
  DateInputBase: ['dateinput', 'picker-popover'],
  // The range picker's own `daterangeinput` root is found by name. Its
  // calendar is DateInput's, its root borrows `dateinput-container`, and its
  // field is a Bulma `.input` holding the two inputs.
  DateRangeInput: ['dateinput', 'picker-popover', 'input'],
  DateRangeInputBase: ['dateinput', 'picker-popover', 'input'],
  // Its root borrows `dateinput-container` too, and registers nothing.
  MultiDateInput: ['dateinput', 'picker-popover', 'input'],
  MultiDateInputBase: ['dateinput', 'picker-popover', 'input'],
  TimeInput: ['timeinput', 'picker-popover'],
  TimeInputBase: ['timeinput', 'picker-popover'],
  // The time range picker's own `timerangeinput` root is found by name. Its
  // field is the range pickers', registered on the `daterangeinput` class its
  // root carries too, its wheels are TimeInput's, and the field is a Bulma
  // `.input` holding the two inputs.
  TimeRangeInput: ['daterangeinput', 'timeinput', 'picker-popover', 'input'],
  TimeRangeInputBase: [
    'daterangeinput',
    'timeinput',
    'picker-popover',
    'input',
  ],
  // The date and time range picker's own `datetimerangeinput` root is found
  // by name. Its field is the range pickers', its panel DateTimeInput's, with
  // that picker's calendar and wheels.
  DateTimeRangeInput: [
    'daterangeinput',
    'datetimeinput',
    'dateinput',
    'timeinput',
    'picker-popover',
    'input',
  ],
  DateTimeRangeInputBase: [
    'daterangeinput',
    'datetimeinput',
    'dateinput',
    'timeinput',
    'picker-popover',
    'input',
  ],
  // DateTimeInputBase renders both the calendar grid AND the time wheels
  // (the "time card" that slides over the calendar), plus its own
  // `datetimeinput` panel class — the latter would resolve on its own via
  // name-matching if ROOT_CLASS_OVERRIDES did not already claim `input` for
  // props purposes first.
  // ColorInput's panel is a ColorPicker, whose page lists its variables, in
  // the shared popover.
  ColorInput: ['picker-popover'],
  ColorInputBase: ['picker-popover'],
  // Bulma's input variables, which its `.input` declares inside the container.
  PasswordInput: ['input'],
  PasswordInputBase: ['input'],
  // TreeSelect's panel is the shared popover, and its tree a TreeView, whose
  // page lists that one's variables.
  TreeSelect: ['picker-popover'],
  // Cascader's panel is the shared popover too.
  Cascader: ['picker-popover'],
  DateTimeInput: ['datetimeinput', 'dateinput', 'timeinput', 'picker-popover'],
  DateTimeInputBase: [
    'datetimeinput',
    'dateinput',
    'timeinput',
    'picker-popover',
  ],
};

/**
 * `(root, prefix)` pairs to try when attributing a SCSS partial's variables to
 * `name` — its own `rootClass`/`varPrefix` first, then each of
 * `EXTRA_VAR_ROOTS[name]` (an extra is the component's own class within a
 * partial it also owns, so root and prefix match). Shared by both the
 * SCSS_SOURCES generator (which candidate found this file at all?) and the
 * docs generator (which candidate's rows does THIS specific file render?) —
 * the two must agree on what counts as a match, or a claimed partial renders
 * no rows on the page that claimed it.
 */
export function varRootCandidates(name, rootClass, varPrefix) {
  return [
    { root: rootClass, prefix: varPrefix },
    ...(EXTRA_VAR_ROOTS[name] ?? []).map(r => ({ root: r, prefix: r })),
  ];
}

/**
 * The Bulma root class a component renders.
 *
 * Taking the FIRST `usePrefixedClassNames` literal is wrong: components that
 * render more than one prefixed element hit the wrong one (`Input` and `Select`
 * would resolve to `help`, `Toast` to `toast-container`). Match the component's
 * own name against its candidates instead, and return null when no candidate is
 * a confident match — callers treat null as "needs an explicit override" rather
 * than guessing, because a wrong root class silently attaches the wrong CSS
 * variables to a page.
 */
function pickRootClass(name, candidates) {
  if (!candidates.length) return null;
  const bare = name.replace(/Base$/, '');
  for (const want of [
    name.toLowerCase(),
    kebab(name),
    bare.toLowerCase(),
    kebab(bare),
  ]) {
    if (candidates.includes(want)) return want;
  }
  return null;
}

/**
 * Where a part's helper props go, from `@helperProps` on its props type or the
 * first base that has one, most-derived first, as `@extraProp` is read, so
 * `Select` says what `SelectBase` does. It says so where that is not where the
 * other attributes go: `Checkbox` puts its helper props on its outer `<label>`
 * and the rest on its `<input>`, and the catch-all row alone, "All standard
 * <input> attributes and Bulma helper props", reads as if both went to the
 * `<input>` (#1273).
 *
 * A tag on a props type that takes no helper props stops the build. Split out,
 * like `unnameablePropsError`, because no fixture can reach that from
 * `extractComponent`, which reads the real source tree.
 *
 * @param {string} impl The component, for the message.
 * @param {Array<string|null>} notes Each owner's tag text, most-derived first.
 * @param {{helpers: boolean}|null} catchAll The part's catch-all row.
 * @returns {string|null}
 */
export function helperPropsNoteOf(impl, notes, catchAll) {
  const note = notes.find(Boolean) ?? null;
  if (note && !catchAll?.helpers) {
    throw new Error(
      `${impl}: @helperProps says where its helper props go, but its props ` +
        `type takes none. Remove the tag, or take BulmaClassesProps.`
    );
  }
  return note;
}

/**
 * The loud-failure message for a component whose props type could not be named,
 * or null when there is nothing wrong.
 *
 * Split out so the decision is testable: it fires only for real source shapes
 * this extractor cannot read, and `extractComponent` is bound to the actual
 * `bulma-ui/src` tree, so there is no way to reach the branch from a fixture.
 * A component that genuinely takes no props (`DropdownDivider: React.FC = () =>
 * …`) declares no first parameter and is not a failure; nor is a sub whose
 * props are an inline DOM type, which resolves a NAME with no local
 * declaration and takes the `listOnly` path instead.
 */
export function unnameablePropsError(impl, ifaceName, fn) {
  if (ifaceName || !fn?.parameters?.length) return null;
  return (
    `${impl}: cannot determine a props type. Annotate the render ` +
    `function's first parameter (\`props: ${impl}Props\`) — reading it ` +
    `is how a polymorphic component's props are resolved.`
  );
}

/**
 * `decl` and the package declarations it is built on, nearest first, each
 * with the filter an `Omit` or a `Pick` on the way puts on its members, and
 * whether any of them reaches a component's props: the helper props, a
 * polymorphic element's props, or React's attribute types. `others` holds
 * the rest of what it is built on, the bases outside the packages, such as
 * `Required<…>`, whose members this reader does not list.
 *
 * A base reached through a `Pick` gives only the keys it names, so what lies
 * behind it outside the packages is neither: picking `dataKey` from a chart's
 * props does not make a props type, and a key picked from the DOM's
 * attributes is not listed.
 */
function packageBases(ts, checker, decl) {
  const owners = [{ decl, filter: () => true, picked: false }];
  const seen = new Set([decl]);
  const others = [];
  let props = false;
  for (let i = 0; i < owners.length; i++) {
    const { decl: owner, filter, picked } = owners[i];
    const nodes = ts.isTypeAliasDeclaration(owner)
      ? [owner.type]
      : (owner.heritageClauses ?? []).flatMap(c => [...c.types]);
    for (const node of nodes) {
      const out = { expand: [], external: [], literals: [] };
      classifyTypeNode(ts, checker, node, out, seen);
      const name = (node.expression ?? node.typeName)?.getText?.();
      const picks = picked || name === 'Pick';
      for (const e of picks ? [] : out.external) {
        if (e.kind !== 'dom' || /Attributes\b|ComponentProps/.test(e.text)) {
          props = true;
        } else {
          others.push(node);
        }
      }
      for (const next of out.expand) {
        owners.push({
          decl: next.decl,
          filter: n => filter(n) && next.filter(n),
          picked: picks,
        });
      }
    }
  }
  return { owners, props, others: [...new Set(others)] };
}

/**
 * The package-declared types a table names but shows by name alone, each
 * with what a reader needs to use it: an interface's fields, read through
 * its bases in the packages, and an alias's definition, each with its TSDoc.
 * A cell that names `BarChartSeries[]`, or a `ChartColor` inside the object
 * shape it inlines, otherwise leaves the reader with a name and no way to
 * learn what it holds.
 *
 * The names are read off each type node through the checker, and then off
 * each footnote's own fields and definition, so a field's type gets a
 * footnote of its own. A name counts where the text shows it: a union member
 * or an array of an object shape that `renderTypeText` spells out from
 * `aliases` shows none, though the names inside the shape it spells out do,
 * and the same alias inside a function or a type argument shows by name.
 * Left out, each for a reason:
 *
 * - a long union `listed` in the table's own `types`, which has its
 *   footnote there;
 * - a component's props type (`IconProps`, `DataTableRowProps`), built on
 *   the helper props or React's attributes, which its own table documents;
 * - a generic alias, whose definition is written in terms of a parameter the
 *   cell fills in (`PolymorphicRef<T>`). A generic interface stays: its
 *   fields read the same whatever the parameter is.
 *
 * @returns {Array<{name, kind: 'alias', definition, summary} |
 *   {name, kind: 'interface', summary, extends?: string[], fields:
 *   Array<{name, type, required, default, description}>}>} sorted by name.
 */
export function typeNotes(ts, checker, nodes, opts) {
  const { aliases, listed, linkBase, markdown } = opts;
  const notes = new Map();
  const queue = [];
  const seen = new Set();
  const localTo = sf =>
    new Map([...aliases, ...localStringUnionAliases(ts, sf)]);
  const byName = node => {
    if (!node) return;
    if (ts.isTypeReferenceNode(node)) {
      const decl = resolveInterface(ts, checker, node);
      if (decl) queue.push(decl);
    }
    // A member's type read off another interface, as `SliceChartProps['data']`
    // reads `readonly ChartSlice[]`: the types that member names, since the
    // interface itself is a props type no list footnotes.
    // The checker finds the member wherever it's declared: on a base, under a
    // quoted name, or on each branch of a union.
    if (
      ts.isIndexedAccessTypeNode(node) &&
      ts.isLiteralTypeNode(node.indexType) &&
      ts.isStringLiteral(node.indexType.literal)
    ) {
      const member = checker
        .getTypeAtLocation(node.objectType)
        .getProperty(node.indexType.literal.text);
      for (const decl of member?.declarations ?? []) {
        if (decl.type) byName(decl.type);
      }
    }
    ts.forEachChild(node, byName);
  };
  // A type as a cell renders it: a union member that `renderTypeText` spells
  // out shows no name, though the members of an object shape it inlines
  // show theirs.
  const shown = node => {
    if (!node) return;
    const local = localTo(node.getSourceFile());
    for (const member of ts.isUnionTypeNode(node) ? node.types : [node]) {
      const ref = ts.isTypeReferenceNode(member)
        ? member
        : ts.isArrayTypeNode(member) &&
            ts.isTypeReferenceNode(member.elementType)
          ? member.elementType
          : null;
      const name =
        ref && ts.isIdentifier(ref.typeName) ? ref.typeName.text : null;
      const expansion = name ? local.get(name) : null;
      if (expansion && (ref === member || expansion.startsWith('{'))) {
        const decl = resolveInterface(ts, checker, ref);
        if (decl && ts.isInterfaceDeclaration(decl)) {
          for (const m of decl.members) byName(m.type);
        }
        continue;
      }
      byName(member);
    }
  };
  nodes.forEach(shown);
  while (queue.length) {
    const decl = queue.shift();
    if (seen.has(decl)) continue;
    seen.add(decl);
    const name = decl.name.text;
    if (listed.has(name) || notes.has(name)) continue;
    const { owners, props, others } = packageBases(ts, checker, decl);
    if (props) continue;
    const local = localTo(decl.getSourceFile());
    if (ts.isTypeAliasDeclaration(decl)) {
      if (decl.typeParameters?.length) continue;
      // The page links a value union's label (`Bulma color`); the index,
      // with no page to link from, names the page that lists its values.
      const refs = markdown ? null : new Set();
      notes.set(name, {
        name,
        kind: 'alias',
        // A definition written across lines keeps no space inside its
        // brackets, as an interface's `extends` text keeps none.
        definition: renderTypeText(ts, decl, local, linkBase, null, {
          markdown,
          refs,
        })
          .replace(/([<([]) /g, '$1')
          .replace(/ ([>)\]])/g, '$1'),
        summary: jsdocText(ts, decl),
        ...(refs?.size ? { valuesRef: [...refs].sort()[0] } : {}),
      });
      shown(decl.type);
      continue;
    }
    // A member the interface declares again wins over the one it inherits.
    const fields = new Map();
    for (const { decl: owner, filter } of owners) {
      if (!ts.isInterfaceDeclaration(owner)) continue;
      const rows = memberRows(
        ts,
        owner,
        local,
        new Map(),
        linkBase,
        false,
        null,
        {
          markdown,
          implied: false,
        }
      );
      for (const row of rows) {
        if (fields.has(row.name) || !filter(row.name)) continue;
        fields.set(row.name, {
          name: row.name,
          type: row.type,
          required: !row.node.questionToken,
          default: row.default,
          description: row.description,
          // In index mode, what a page writes into the description and its
          // links comes as keys of their own, as a props row's does.
          ...(row.deprecated
            ? { deprecated: true, deprecationNote: row.deprecationNote }
            : {}),
          ...(row.valuesRef ? { valuesRef: row.valuesRef } : {}),
        });
        shown(row.node.type);
      }
    }
    if (!fields.size) continue;
    // What else it is built on, so a list of its own fields does not read as
    // all of them (`DataTableResolvedLabels` takes `Required<…>` of
    // DataTableLabels'), with the package types named there footnoted too.
    others.forEach(byName);
    const text = node =>
      node
        .getText()
        .replace(/\s+/g, ' ')
        .replace(/([<([]) /g, '$1')
        .replace(/ ([>)\]])/g, '$1')
        .trim();
    notes.set(name, {
      name,
      kind: 'interface',
      summary: jsdocText(ts, decl),
      fields: [...fields.values()],
      ...(others.length
        ? {
            extends: others.map(n => (markdown ? codeSpan(text(n)) : text(n))),
          }
        : {}),
    });
  }
  return [...notes.values()].sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0
  );
}

/**
 * Extract everything an API page needs for one component.
 *
 * @param {string} name    Exported component name (the page's frontmatter title).
 * @param {object} [opts]
 * @param {number} [opts.depth] Page depth below docs/docs/api, for relative links.
 * @param {boolean} [opts.markdown=true] Render cells for a markdown table —
 *   backticked types, page-relative links for the shared value unions, and
 *   `**Required.**` and `**Deprecated.**` prefixes folded into the
 *   description. Pass `false` for a structured consumer (the MCP index): plain
 *   type text, and `deprecated` / `deprecationNote` / `valuesRef` as their own
 *   row fields. A row carries `required` in both modes. Defaults to `true` so
 *   the docs generator's output is unaffected.
 * @returns {{name, package, tsdoc, rootClass, varPrefix, tables: [{path, rows, catchAll: {text, helpers, helperPropsNote?}|null, extraProps, flexContainer?, helperPropsLeftOut}]}}
 *   `helperPropsLeftOut` names the helper props the part's type doesn't take.
 *   `package` is the name the component's package publishes under, which
 *   its import line names.
 */
export function extractComponent(
  name,
  { depth = 1, _depth = 0, markdown = true } = {}
) {
  const { ts, program, checker } = createProgram();
  const entry = locateExport(name);
  if (!entry) {
    // The code lets a caller that reads a title by choice say what to change.
    throw Object.assign(
      new Error(
        `${name} is not exported from ` +
          `${API_PACKAGES.map(p => `${p.dir}/src/index.ts`).join(' or ')} — ` +
          `the API page's frontmatter title: must match an exported name.`
      ),
      { code: 'BESTAX_NOT_EXPORTED' }
    );
  }
  const { pkg } = entry;
  const mods = exportedModules(pkg);
  const sf = sourceFileFor(program, pkg, entry.cat, entry.mod);
  if (!sf) {
    throw new Error(
      `no source file for ${pkg.dir}/src/${entry.cat}/${entry.mod}`
    );
  }

  const inits = topLevelInitializers(ts, sf);
  // Short aliases inline wherever they are declared: `Avatars` types `shape` as
  // `AvatarShape`, declared in Avatar.tsx, and a same-file-only map left it as
  // a bare name where avatars.md listed the three literals.
  const aliases = new Map([
    ...[...allAliases(ts, program, pkg)]
      .filter(([, a]) => a.expansion.length <= ALIAS_INLINE_MAX)
      .map(([n, a]) => [n, a.expansion]),
    ...localStringUnionAliases(ts, sf),
  ]);
  const interfaces = new Map();
  for (const stmt of sf.statements) {
    if (ts.isInterfaceDeclaration(stmt) || ts.isTypeAliasDeclaration(stmt)) {
      interfaces.set(stmt.name.text, stmt);
    }
  }
  const linkBase = '../'.repeat(depth);

  // Resolve the root implementation and the compound sub-component tree.
  const rootInit = inits.get(name);
  const paths = [];
  // A sub that is itself a compound (`Tabs.Content`) is the constant that
  // composes it (`TabsContent`), while its table is read off that constant's
  // base (`TabsContentComponent`), so the name it is exported by is kept here.
  const compoundNames = new Map();
  const visit = (implName, dotPath) => {
    const init = inits.get(implName);
    if (isWithSubComponents(ts, init)) {
      if (dotPath !== name) compoundNames.set(dotPath, implName);
      const base = init.arguments[0];
      const subs = init.arguments[1];
      const control = bindableControl(ts, base);
      if (control) visit(control, dotPath);
      if (ts.isIdentifier(base)) visit(base.text, dotPath);
      if (subs && ts.isObjectLiteralExpression(subs)) {
        for (const prop of subs.properties) {
          const key = prop.name?.getText();
          const value = ts.isShorthandPropertyAssignment(prop)
            ? prop.name.text
            : prop.initializer && ts.isIdentifier(prop.initializer)
              ? prop.initializer.text
              : null;
          if (key && value) visit(value, `${dotPath}.${key}`);
        }
      }
      return;
    }
    paths.push({ path: dotPath, impl: implName });
  };
  if (isWithSubComponents(ts, rootInit)) visit(name, name);
  else paths.push({ path: name, impl: name });

  const tables = [];
  for (const { path, impl } of paths) {
    const ifaceName = propsInterfaceName(ts, inits, impl);
    const literal = inlinePropsLiteral(ts, inits.get(impl));
    const decl = literal ?? (ifaceName && interfaces.get(ifaceName));
    // A component whose props type could not be named at all. Falling through
    // is silent where it hurts most: `gen-api-docs` skips a `listOnly` SUB
    // outright, so `Navbar.Item` would simply vanish from navbar.md, and the
    // MCP index would commit `props: []`. Refuse instead. A component that
    // genuinely takes no props (`DropdownDivider: React.FC = () => …`) declares
    // no first parameter and is unaffected. It cannot key on `decl` instead:
    // a sub whose props are an inline DOM type (`NavbarDivider`,
    // `Pagination.Ellipsis`) legitimately resolves a NAME with no local
    // declaration, and that is the `listOnly` path below.
    const unresolvable = unnameablePropsError(
      impl,
      ifaceName,
      componentFunction(ts, inits.get(impl))
    );
    if (unresolvable) throw new Error(unresolvable);
    if (!decl) {
      // A sub-component declared in ANOTHER module — Table attaches Thead/Tbody/
      // Tfoot/Tr/Th/Td by importing them. There is no local initializer to read,
      // so resolve the sub through the barrel and reuse its own root table.
      // Without this, Table rendered no sub-tables at all and the six cell
      // components' props vanished from the page.
      //
      // A sub with no initializer here that reaches the barrel from a module
      // named something else, as ContextMenu attaches Dropdown's own
      // `DropdownItem`, is resolved the same way. Without that it fell to
      // neither branch, and `ContextMenu.Item` was missing from its page and
      // from the MCP index.
      if (
        _depth === 0 &&
        impl !== name &&
        (mods.has(impl) ||
          (!inits.get(impl) &&
            starExportedModule(ts, program, checker, impl, pkg)))
      ) {
        const sub = extractComponent(impl, { depth, _depth: 1, markdown });
        const rootTable = sub.tables[0];
        // `component` names the standalone export. Where that export has an API
        // page of its own (`Columns.Column` -> column.md) the generator links to
        // it instead of restating 25 rows; `Table.Thead` and friends have no
        // page, so their table only exists here.
        if (rootTable) {
          tables.push({
            ...rootTable,
            path,
            impl,
            component: impl,
            summary: sub.tsdoc,
          });
        }
      } else if (inits.get(impl)) {
        // A sub whose props are an inline DOM type rather than a named
        // `*Props` interface — `NavbarDivider: React.FC<
        // React.HTMLAttributes<HTMLHRElement>>`. There is no table to render,
        // but dropping it outright left `Navbar.Divider` and
        // `Pagination.Ellipsis` off the Subcomponents list entirely, which is
        // why both pages still carried a hand-written duplicate of it.
        //
        // `noProps` tells those apart from a component that names no props
        // type at all (`DropdownDivider: React.FC = () => …`, which got past
        // the guard above, so it declares no parameter): that one takes
        // nothing, not even its element's attributes.
        tables.push({
          path,
          impl,
          rows: [],
          listOnly: true,
          ...(ifaceName ? {} : { noProps: true }),
          helperPropsLeftOut: helperPropsLeftOut(
            ts,
            checker,
            inits.get(impl),
            null
          ),
          summary:
            jsdocText(ts, inits.get(impl)) ||
            jsdocText(ts, componentFunction(ts, inits.get(impl))),
        });
      }
      continue;
    }

    const defaults = destructuredDefaults(
      ts,
      componentFunction(ts, inits.get(impl))
    );
    const implInit = inits.get(impl);
    // The polymorphic components wrap the forwardRef call in an `as` cast, and
    // reading `.expression` off the cast returns the whole call text, so the
    // regex has to run on the unwrapped call.
    const implCall = unwrapExpression(ts, implInit);
    const isForwardRef =
      implCall &&
      ts.isCallExpression(implCall) &&
      /forwardRef$/.test(implCall.expression.getText());
    const { expand, external, seen, literals } = classifyHeritage(
      ts,
      checker,
      decl
    );
    const used = new Set();
    const rowOpts = { markdown };
    // The declaration each row comes from, and the declaration whose heritage
    // reached each base, so the dedupe below can tell a member an interface
    // redeclares from the one its base declares.
    const origins = new WeakMap();
    const reachedFrom = new Map();
    const from = (origin, list) => {
      for (const row of list) origins.set(row, origin);
      return list;
    };
    const rows = memberRows(
      ts,
      decl,
      aliases,
      defaults,
      linkBase,
      false,
      used,
      rowOpts
    );
    from(decl, rows);
    for (const lit of literals) {
      rows.push(
        ...from(
          decl,
          memberRows(ts, lit, aliases, defaults, linkBase, false, used, rowOpts)
        )
      );
    }
    for (const { decl: base } of expand) reachedFrom.set(base, decl);

    // Bases nest (DateInputProps -> DateInputBaseProps -> …), so walk the chain
    // rather than one level. `seen` is shared, so a diamond is expanded once and
    // a cycle terminates. A prop declared on the interface itself always wins
    // over the inherited one — first row for a name is kept.
    const queue = [...expand];
    const expandedDecls = [];
    // The names each base still gives the table, after every `Omit` and
    // `Pick` on the way to it.
    const keptFrom = new Map();
    while (queue.length) {
      const { decl: base, filter } = queue.shift();
      expandedDecls.push(base);
      keptFrom.set(base, filter);
      const baseAliases = localStringUnionAliases(ts, base.getSourceFile());
      const merged = new Map([...aliases, ...baseAliases]);
      // Defaults for inherited props are destructured by whoever implements the
      // BASE, not the wrapper: `TimeInput` renders `<TimeInputBase>`, so
      // `editable = true` and `incrementMinutes = 1` live there. The wrapper's
      // own destructuring still wins where both name a prop.
      const baseDefaults = new Map([
        ...defaultsForInterface(ts, base),
        ...defaults,
      ]);
      // A polymorphic component's own props are reached through the expand
      // queue (its `*Props` is an alias, so it has no members of its own), but
      // they are not INHERITED — flagging them so would flip every row of the
      // eight polymorphic components to `inherited: true` in the MCP index.
      const ownBase = base.name.text === ownPropsName(ifaceName);
      for (const row of from(
        base,
        memberRows(
          ts,
          base,
          merged,
          baseDefaults,
          linkBase,
          !ownBase,
          used,
          rowOpts
        )
      )) {
        if (filter(row.name)) rows.push(row);
      }
      const nested = classifyHeritage(ts, checker, base, seen);
      external.push(...nested.external);
      for (const lit of nested.literals) {
        for (const row of from(
          base,
          memberRows(
            ts,
            lit,
            merged,
            baseDefaults,
            linkBase,
            true,
            used,
            rowOpts
          )
        ))
          if (filter(row.name)) rows.push(row);
      }
      // A key omitted from an outer Omit stays omitted further up the chain.
      for (const next of nested.expand) {
        reachedFrom.set(next.decl, base);
        queue.push({
          decl: next.decl,
          filter: n => filter(n) && next.filter(n),
        });
      }
    }

    // Deduplicate by prop name, keeping the most-derived declaration.
    //
    // A union branch forbids a prop by typing it `undefined` or `never`, as
    // `IconChildrenProps` says `name?: undefined`. Where another branch takes
    // the prop, the forbidding members add nothing to its row: not a type, and
    // not the description, default or deprecation, which come from the first
    // branch that takes it, at that branch's place in the table, whichever
    // order the union lists its branches in. A prop that every declaration
    // forbids keeps its first row.
    const byName = new Map();
    for (const row of rows) {
      const prev = byName.get(row.name);
      if (!prev) {
        byName.set(row.name, row);
        continue;
      }
      if (forbidsProp(ts, row.node)) continue;
      if (forbidsProp(ts, prev.node)) {
        byName.delete(row.name);
        byName.set(row.name, row);
        continue;
      }
      // A member the declaration it came from redeclares, directly or through
      // the bases between them, is overridden rather than another branch:
      // `BarChartProps` narrows the `series` of the `CartesianChartProps` it
      // extends, and a caller passes the narrower type.
      if (overrides(origins.get(prev), origins.get(row), reachedFrom)) continue;
      // The branches of a discriminated union each declare the prop with their
      // own type — `ControlProps` says `as?: 'div'` in one and `as: 'p'` in the
      // other. The table documents what a user may pass, which is both.
      if (prev.type !== row.type && !prev.type.includes(row.type)) {
        prev.type = `${prev.type} | ${row.type}`;
        // The types this branch's member names are footnoted too, so
        // Calendar's `value` lists the `DateRangeValue` its range branch takes.
        prev.altNodes = [...(prev.altNodes ?? []), row.node];
      }
    }
    // The boolean literals a discriminant contributes read as `boolean`, with
    // or without a branch that takes a plain `boolean` beside them (Combobox's
    // `multiple` is `false`, `true` and `boolean` across its three branches).
    // The literals below are the RENDERED members, so they carry backticks in
    // markdown mode and not in structured mode — compare against whichever
    // this run produced or the normalisation silently stops matching.
    const tick = s => (markdown ? `\`${s}\`` : s);
    const booleans = [tick('false'), tick('true'), tick('boolean')];
    for (const row of byName.values()) {
      const seen = new Set();
      let ms = splitMembers(row.type).filter(m => !seen.has(m) && seen.add(m));
      if (ms.length > 1 && ms.every(m => booleans.includes(m))) {
        ms = [tick('boolean')];
      }
      row.type = ms.join(' | ');
    }
    rows.length = 0;
    rows.push(...byName.values());

    // Whether a caller must pass each prop (#1754): required in every member
    // of the props type, a union's included. The checker answers it, so a
    // branch that leaves a prop out, or forbids it, makes the prop optional,
    // which the rows above can't tell apart. A table marks a required row the
    // way it marks a deprecated one, in front of its description.
    const propsType =
      ts.isInterfaceDeclaration(decl) || ts.isTypeAliasDeclaration(decl)
        ? checker.getDeclaredTypeOfSymbol(
            checker.getSymbolAtLocation(decl.name)
          )
        : checker.getTypeAtLocation(decl);
    const branches = propsType.isUnion() ? propsType.types : [propsType];
    for (const row of rows) {
      row.required = branches.every(branch => {
        const prop = branch.getProperty(row.name);
        return Boolean(prop) && !(prop.flags & ts.SymbolFlags.Optional);
      });
      if (markdown && row.required) {
        row.description = ['**Required.**', row.description]
          .filter(Boolean)
          .join(' ');
      }
    }

    // The React props every component inherits and that the hand-written tables
    // named again and again — className on 18 pages, ref on 13, children on 5.
    // The catch-all row technically covers them, but a reader scanning for
    // "className" should find a row. The other ~250 DOM attributes stay
    // summarised; these three are the ones authors kept writing out. `style`
    // and `id` deliberately are NOT here — no hand-written table named them,
    // and adding two rows to all 87 pages is the table bloat this generator
    // exists to avoid.
    const inheritsDom = external.some(e => e.kind === 'dom');
    // `React.Ref<HTMLInputElement>`, not a bare `React.Ref` — the element is
    // right there in the forwardRef type arguments, and the hand-written tables
    // named it.
    const refTarget = isForwardRef && implCall.typeArguments?.[0]?.getText();
    if (inheritsDom) {
      // `children` is inherited by every DOM-attribute type, but inheriting it
      // is not the same as rendering it. Divider spreads onto `<hr>`, so the
      // synthesized row told readers to do the one thing React throws on
      // ("hr is a void element tag and must neither have `children`…"); Icon
      // always supplies its own JSX children, so anything passed is silently
      // dropped. Emit the row only where the implementation reads its own
      // `children` — the catch-all still covers the pass-through cases.
      const rendersChildren = readsOwnChildren(ts, checker, implInit);
      for (const [name, type, description] of DOM_COMMON_PROPS) {
        if (byName.has(name)) continue;
        if (name === 'ref' && !isForwardRef) continue;
        if (name === 'children' && !rendersChildren) continue;
        const shown =
          name === 'ref' && refTarget ? `React.Ref<${refTarget}>` : type;
        rows.push({
          name,
          type: tick(shown),
          default: null,
          description,
          required: false,
          synthetic: true,
        });
      }
    }
    // `@extraProp {Type} [name] - desc` documents a notable inherited prop that
    // has no own member (the codemod parks unmatched @property lines here).
    // Read from the expanded bases too: `ControlProps` is a type alias, so its
    // documentation lives on `ControlBaseProps` and would otherwise be dropped.
    const extraProps = [];
    // Synthetic rows do NOT claim a name: where the page wrote its own
    // description for `ref` or `children` ("Ref forwarded to the carousel
    // element"), the codemod parked it as an @extraProp and that text is
    // better than this module's one-size-fits-all sentence.
    const takenExtra = new Set(rows.filter(r => !r.synthetic).map(r => r.name));
    for (const owner of [decl, ...expandedDecls]) {
      for (const tag of ts.getJSDocTags(owner)) {
        if (tag.tagName.text !== 'extraProp') continue;
        const raw = ts.getTextOfJSDocComment(tag.comment) ?? '';
        const m = raw.match(
          /^(?:\{([^}]+)\}\s*)?\[?([\w'"-]+)(?:=([^\]]*))?\]?\s*-\s*([\s\S]+)$/
        );
        if (!m) continue;
        const name = m[2].replace(/^['"]|['"]$/g, '');
        // A base's @extraProp is a prop of the base: one the type omits on
        // the way is not a prop of this component. `MultiDateInputProps` omits
        // `autoComplete`, which `DateInputProps` documents this way.
        if (keptFrom.has(owner) && !keptFrom.get(owner)(name)) continue;
        // A real row always wins. Without this a prop documented as an
        // @extraProp on a base AND declared on the interface appears twice.
        if (takenExtra.has(name)) continue;
        takenExtra.add(name);
        extraProps.push({
          name,
          type: m[1] ? splitUnion(m[1]).map(tick).join(' | ') : '',
          default: m[3] ? m[3].trim() : null,
          description: m[4].replace(/\s+/g, ' ').trim(),
          required: false,
        });
      }
    }

    // Type aliases named in this table that were too long to inline, with the
    // definition the page renders as a footnote.
    const defs = allAliases(ts, program, pkg);
    const types = [...used]
      .filter(n => defs.has(n) && !aliases.has(n))
      .sort()
      .map(n => ({ name: n, ...defs.get(n) }));
    // Every other package type the table names by name alone, footnoted
    // beside `types`. Kept apart from it, because the MCP index keeps `types`
    // as a union's members and these as an interface's fields or an alias's
    // definition (`typeDefs`, #2573).
    const typeDefs = typeNotes(
      ts,
      checker,
      rows
        .flatMap(r => [r.node, ...(r.altNodes ?? [])].map(n => n?.type))
        .filter(Boolean),
      {
        aliases,
        listed: new Set(types.map(t => t.name)),
        linkBase,
        markdown,
      }
    );

    // Drop a synthetic row an @extraProp replaced.
    const claimed = new Set(extraProps.map(e => e.name));
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i].synthetic && claimed.has(rows[i].name)) rows.splice(i, 1);
    }

    const catchAll = catchAllRow(external, markdown);
    // `@flexContainer` on the props type or a base: the part's root is a flex
    // container by its own stylesheet, so the flex container helper props
    // apply with no `display` prop (Stack, Group, Center and Flex, through
    // their shared `LayoutOwnProps`). The ESLint plugin's metadata reads it.
    const flexContainer = [decl, ...expandedDecls].some(owner =>
      hasJsdocTag(ts, owner, 'flexContainer')
    );
    const helperPropsNote = helperPropsNoteOf(
      impl,
      [decl, ...expandedDecls].map(owner => jsdocTag(ts, owner, 'helperProps')),
      catchAll
    );

    tables.push({
      path,
      impl,
      types,
      typeDefs,
      interfaceName: literal ? null : ifaceName,
      // The sub-component's own TSDoc summary, which becomes its line in the
      // `**Subcomponents:**` list. The hand-written pages described each sub
      // there ("Top bar for navigation or branding"), so dropping to a bare
      // name list would lose a sentence per sub-component.
      summary:
        jsdocText(ts, declarationOf(ts, implInit)) ||
        jsdocText(ts, componentFunction(ts, implInit)),
      rows,
      extraProps,
      ...(flexContainer ? { flexContainer: true } : {}),
      helperPropsLeftOut: helperPropsLeftOut(ts, checker, implInit, propsType),
      catchAll: catchAll && {
        ...catchAll,
        ...(helperPropsNote ? { helperPropsNote } : {}),
      },
      helpersLink: `${linkBase}helpers/usebulmaclasses.md`,
    });
  }

  // Component-level TSDoc summary, for the generated Overview sentence.
  //
  // `const Reveal = RevealImpl as PolymorphicComponentWithoutRef<…>` puts the
  // TSDoc on the FUNCTION, not on the exported const — so reading the const's
  // declaration returns nothing and the page loses its Overview sentence
  // silently. Fall back to whatever `componentFunction` resolved to.
  const rootImpl = paths[0]?.impl ?? name;
  const rootInitNode = inits.get(rootImpl);
  const rootDecl = declarationOf(ts, rootInitNode);
  const tsdoc =
    (rootDecl ? jsdocText(ts, rootDecl) : '') ||
    jsdocText(ts, componentFunction(ts, rootInitNode)) ||
    '';
  const candidates = rootClassCandidates(ts, sf);
  let rootClass = ROOT_CLASS_OVERRIDES[name] ?? pickRootClass(name, candidates);

  // Convenience wrappers (Input, Select, TextArea, the datetime trio) render a
  // `<XBase>` rather than a prefixed element of their own, so the class that
  // carries their CSS variables lives in the base module. The docs page is the
  // wrapper's, so resolve through. `_depth` stops a Base-of-a-Base chain.
  if (!rootClass && _depth === 0 && mods.has(`${name}Base`)) {
    rootClass = extractComponent(`${name}Base`, {
      depth,
      _depth: 1,
      markdown,
    }).rootClass;
  }

  return {
    name,
    package: pkg.name,
    tsdoc,
    rootClass,
    varPrefix: VAR_PREFIX_OVERRIDES[name] ?? rootClass,
    rootClassCandidates: candidates,
    tables,
    compoundNames,
    sourceFile: sf.fileName,
  };
}

/** The props type every component's helper props come from. */
export const HELPER_PROPS_TYPE = 'BulmaClassesProps';

/**
 * The helper props type's declaration in the library. Throws when the
 * library's barrel exports no such interface, since both readers of it would
 * otherwise go on with nothing.
 */
function helperPropsDecl(type = HELPER_PROPS_TYPE) {
  const { ts, program, checker } = createProgram();
  const where =
    exportedModules().get(type) ??
    starExportedModule(ts, program, checker, type);
  const sf = where && sourceFileFor(program, LIBRARY, where.cat, where.mod);
  const decl = sf?.statements.find(
    s => ts.isInterfaceDeclaration(s) && s.name.text === type
  );
  if (!decl) {
    throw new Error(
      `bulma-ui/src/index.ts exports no ${type} interface, which the helper ` +
        `props are read from.`
    );
  }
  return decl;
}

/**
 * The color helpers a component declares for itself rather than inheriting
 * with `BulmaClassesProps`, and hands to the helpers as `color` and
 * `backgroundColor`.
 */
export const DECLARED_HELPER_PROPS = ['bgColor', 'textColor'];

const helperNamesCache = new Map();

/**
 * Every helper prop's name, sorted: the members of `BulmaClassesProps` as the
 * checker reads them through the interfaces it extends, breakpoint variants
 * included, and `DECLARED_HELPER_PROPS`.
 *
 * @param {string} [type] The interface to read, a test seam.
 * @returns {string[]}
 */
export function helperPropNames(type = HELPER_PROPS_TYPE) {
  if (helperNamesCache.has(type)) return helperNamesCache.get(type);
  const { checker } = createProgram();
  const decl = helperPropsDecl(type);
  const names = [
    ...checker
      .getDeclaredTypeOfSymbol(checker.getSymbolAtLocation(decl.name))
      .getProperties()
      .map(p => p.name),
    ...DECLARED_HELPER_PROPS,
  ].sort();
  helperNamesCache.set(type, names);
  return names;
}

/**
 * The helper props a part's props type leaves out, sorted: the ones it omits,
 * the ones it forbids by typing them `never` or `undefined` (`Button`'s
 * `backgroundColor`), and, on a part whose type doesn't take the helper props
 * type at all, each one its other props don't name.
 *
 * Read off the type the implementation's first parameter has, rather than off
 * the declared props type, because a polymorphic component's declared type is
 * generic: with its `as` unresolved the checker can't see what `Omit` leaves
 * of it, and every helper prop read as left out. The parameter is the type with
 * the default `as`, which is the one the component itself sees. A part with
 * no such parameter falls back to `fallback`, and with neither it takes none.
 * Of a union, a prop any branch takes is taken.
 */
function helperPropsLeftOut(ts, checker, init, fallback) {
  const param = componentFunction(ts, init)?.parameters?.[0];
  const type = param ? checker.getTypeAtLocation(param) : fallback;
  const branches = !type ? [] : type.isUnion() ? type.types : [type];
  const forbidden = ts.TypeFlags.Never | ts.TypeFlags.Undefined;
  const takes = name =>
    branches.some(branch => {
      const prop = branch.getProperty(name);
      return (
        Boolean(prop) && !(checker.getTypeOfSymbol(prop).flags & forbidden)
      );
    });
  return helperPropNames().filter(name => !takes(name));
}

/**
 * The helper props every component takes, `BulmaClassesProps`, as rows with
 * each one's TSDoc, read through the interfaces it extends. A component's
 * table sums them up in its catch-all row, so nothing else lists them one by
 * one with what each does, and `search_bestax` could not find `visibility`
 * for "screen reader only" (#1273).
 *
 * @param {object} [opts]
 * @param {boolean} [opts.markdown=true] As for `extractComponent`.
 * @param {string} [opts.type] The interface to read, a test seam.
 * @returns {Array<{name, type, default, description, inherited}>}
 */
export function extractHelperProps({
  markdown = true,
  type = HELPER_PROPS_TYPE,
} = {}) {
  const { ts, program, checker } = createProgram();
  const decl = helperPropsDecl(type);
  const aliases = new Map(
    [...allAliases(ts, program)]
      .filter(([, a]) => a.expansion.length <= ALIAS_INLINE_MAX)
      .map(([n, a]) => [n, a.expansion])
  );
  const rows = new Map();
  // Breadth first from the interface itself, as a component's bases are, so
  // a member it declares again wins over the one it extends.
  const queue = [{ decl, filter: () => true }];
  const seen = new Set([decl]);
  while (queue.length) {
    const { decl: base, filter } = queue.shift();
    const merged = new Map([
      ...aliases,
      ...localStringUnionAliases(ts, base.getSourceFile()),
    ]);
    for (const row of memberRows(ts, base, merged, new Map(), '', false, null, {
      markdown,
    })) {
      if (filter(row.name) && !rows.has(row.name)) rows.set(row.name, row);
    }
    for (const next of classifyHeritage(ts, checker, base, seen).expand) {
      queue.push({
        decl: next.decl,
        filter: n => filter(n) && next.filter(n),
      });
    }
  }
  // The helper interfaces type most props `(typeof validX)[number]`, from a
  // tuple in another module, which a component's table never shows since its
  // catch-all row stands for them. Here the type is the row, so the values
  // are read from the tuple itself, in its order.
  const tupleValues = member => {
    let query = member.type;
    if (!query || !ts.isIndexedAccessTypeNode(query)) return null;
    query = query.objectType;
    while (ts.isParenthesizedTypeNode(query)) query = query.type;
    if (!ts.isTypeQueryNode(query)) return null;
    let symbol = checker.getSymbolAtLocation(query.exprName);
    if (symbol && symbol.flags & ts.SymbolFlags.Alias) {
      symbol = checker.getAliasedSymbol(symbol);
    }
    const tuple = symbol?.declarations?.[0];
    return tuple
      ? typeofArrayExpansion(
          ts,
          tuple.getSourceFile(),
          query.exprName.getText()
        )
      : null;
  };
  // A breakpoint variant (`visibilityMobile`) is its base prop at one of the
  // values `viewport` takes, and says nothing the base does not. The base
  // answers a search for what it does, and get_helper_props lists them all.
  const viewport = rows.get('viewport');
  const suffixes = splitUnion((viewport && tupleValues(viewport.node)) ?? '')
    .map(v =>
      v
        .replace(/^'|'$/g, '')
        .replace(/(^|-)(\w)/g, (_, _dash, c) => c.toUpperCase())
    )
    .filter(Boolean);
  const variant = name =>
    suffixes.some(s => name.endsWith(s) && rows.has(name.slice(0, -s.length)));
  return [...rows.values()]
    .filter(row => !variant(row.name))
    .map(({ node, ...row }) => {
      const values = tupleValues(node);
      if (!values || values.length > ALIAS_INLINE_MAX) return row;
      const members = splitUnion(values);
      return {
        ...row,
        type: (markdown ? members.map(v => `\`${v}\``) : members).join(' | '),
      };
    });
}
