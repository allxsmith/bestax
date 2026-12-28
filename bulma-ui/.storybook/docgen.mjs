/**
 * Storybook's server-side docgen, adjusted for this library. `main.ts` adds
 * this module to `experimental_docgenProvider` after React's, so it wraps
 * React's provider and edits the payload each docs page reads:
 *
 * - A compound component, exported as `withSubComponents(Base, { … })`,
 *   takes its overview and doc tags from Base's doc comment. That's where
 *   the library writes it, and where the API docs pages read it, but the
 *   server docgen reads only the export's own comment.
 * - A props table lists the component's own props. The helper props every
 *   component takes from `BulmaClassesProps` are left out, as the API docs
 *   pages sum them up in one row rather than listing them on every page.
 *   One a story's meta lists in its `argTypes`, as a control, stays.
 * - A deprecated prop's description leads with its `@deprecated` note, and a
 *   polymorphic component's `as` keeps the comment its own props type gives
 *   it, as `propDescription` says.
 * - A page whose story names no component documents none, rather than one
 *   the server docgen guesses from the page's title.
 *
 * Storybook's docgen worker imports this by its path, with no build step in
 * between, so it's plain JavaScript.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readDeclarationDocs } from 'storybook/internal/common';
import ts from 'typescript';

/** The folder that declares the helper props. */
const HELPERS = join(dirname(fileURLToPath(import.meta.url)), '../src/helpers');

/** The props type every component's helper props come from. */
const HELPER_PROPS_TYPE = 'BulmaClassesProps';

/** A payload's fields that describe its component. */
const COMPONENT_DOCGEN = [
  'description',
  'summary',
  'argTypes',
  'reactComponentMeta',
  'subcomponents',
];

const parse = file =>
  ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true
  );

/**
 * The names of `BulmaClassesProps` and every interface it extends, at any
 * depth: the interfaces that declare the helper props. Read from the source
 * in `dir`, so a helper interface added later is picked up with no list to
 * keep. An `Omit<…>` or `Pick<…>` in a heritage clause is read through.
 */
export function helperInterfaces(dir = HELPERS) {
  const declared = new Map();
  for (const file of helperFiles(dir)) {
    for (const statement of parse(join(dir, file)).statements) {
      if (ts.isInterfaceDeclaration(statement)) {
        const name = statement.name.text;
        declared.set(name, [...(declared.get(name) ?? []), statement]);
      }
    }
  }
  const names = new Set();
  const visit = name => {
    if (!declared.has(name) || names.has(name)) return;
    names.add(name);
    for (const declaration of declared.get(name)) {
      for (const clause of declaration.heritageClauses ?? []) {
        for (const type of clause.types) {
          for (const base of typeNames(type)) visit(base);
        }
      }
    }
  };
  visit(HELPER_PROPS_TYPE);
  return names;
}

/** The helper source files in `dir`, without stories and tests. */
function helperFiles(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter(
      entry =>
        entry.isFile() &&
        /\.tsx?$/.test(entry.name) &&
        !/\.(stories|test|spec)\.tsx?$/.test(entry.name)
    )
    .map(entry => entry.name);
}

/**
 * `helperInterfaces()`, read again only when a helper file has changed, so
 * Storybook's dev server picks up an edit without reading every helper for
 * every page.
 */
export function currentHelperInterfaces(cache, dir = HELPERS) {
  const stamp = helperFiles(dir)
    .map(file => `${file}:${statSync(join(dir, file)).mtimeMs}`)
    .join('|');
  if (cache.stamp !== stamp) {
    cache.stamp = stamp;
    cache.names = helperInterfaces(dir);
  }
  return cache.names;
}

/** The interface names a heritage type refers to, through utility types. */
function typeNames(node) {
  const name = ts.isExpressionWithTypeArguments(node)
    ? node.expression.getText()
    : ts.isTypeReferenceNode(node)
      ? node.typeName.getText()
      : null;
  if (!name) return [];
  return [name, ...(node.typeArguments ?? []).flatMap(typeNames)];
}

/**
 * Whether a prop from the server docgen is a helper prop: one that only a
 * helper interface declares, in the library's source or in its built types.
 * A component that declares the prop itself (Box's `color`) keeps it.
 */
export function isHelperProp(prop, helpers) {
  const owners = prop.declarations?.length
    ? prop.declarations
    : prop.parent
      ? [prop.parent]
      : [];
  return (
    owners.length > 0 &&
    owners.every(
      owner =>
        helpers.has(owner.name) && /(^|[\\/])helpers[\\/]/.test(owner.fileName)
    )
  );
}

/**
 * The members a type declares itself, by name: an interface's own members,
 * or those of the object types a type alias joins with `&`. A type it names
 * isn't followed. Empty when `sf` declares no type called `typeName`.
 */
export function ownMembers(sf, typeName) {
  const members = new Map();
  const collect = list => {
    for (const member of list) {
      if (ts.isPropertySignature(member)) {
        members.set(member.name.getText(), member);
      }
    }
  };
  const walk = node => {
    if (ts.isTypeLiteralNode(node)) collect(node.members);
    else if (ts.isIntersectionTypeNode(node)) node.types.forEach(walk);
    else if (ts.isParenthesizedTypeNode(node)) walk(node.type);
  };
  for (const statement of sf.statements) {
    if (statement.name?.text !== typeName) continue;
    if (ts.isInterfaceDeclaration(statement)) collect(statement.members);
    else if (ts.isTypeAliasDeclaration(statement)) walk(statement.type);
  }
  return members;
}

/** A member's `@deprecated` note, as the API docs pages lead its row. */
function deprecationNote(member) {
  const tag = ts
    .getJSDocTags(member)
    .find(t => t.tagName.text === 'deprecated');
  if (!tag) return undefined;
  const note = (ts.getTextOfJSDocComment(tag.comment) ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  return `**Deprecated.** ${note}`.trim();
}

/**
 * A prop's description, given the member that declares it. The server docgen
 * reads a member's comment without its tags, so a deprecated prop's note
 * leads it again. A prop the server docgen finds in a helper's unnamed type,
 * as it does a polymorphic component's `as`, takes the comment the
 * component's own `<Name>Props` gives it.
 */
function propDescription(name, prop, { componentProps, read }) {
  const declared = (prop.declarations ?? [])
    .filter(owner => !/(^|[\\/])node_modules[\\/]/.test(owner.fileName))
    .map(owner => ownMembers(read(owner.fileName), owner.name).get(name))
    .find(Boolean);
  const own = !declared ? componentProps?.get(name) : undefined;
  const member = declared ?? own;
  const text = (own && docText(own)) || prop.description;
  const note = member && deprecationNote(member);
  return note ? [note, text].filter(Boolean).join(' ') : text;
}

/**
 * A docgen entry, a component or one of its parts, as its docs page shows
 * it: without the helper props, but those its story's meta lists in
 * `argTypes` as controls, and with each prop's description as
 * `propDescription` gives it.
 */
function editEntry(entry, helpers, read, listed = new Set()) {
  const meta = entry?.reactComponentMeta;
  if (!meta?.props) return entry;
  const name = meta.displayName ?? meta.exportName;
  const componentProps =
    meta.filePath && name
      ? orElse(
          () =>
            ownMembers(read(meta.filePath), `${name.replace(/\./g, '')}Props`),
          undefined
        )
      : undefined;
  const props = {};
  for (const [key, prop] of Object.entries(meta.props)) {
    if (!listed.has(key) && isHelperProp(prop, helpers)) continue;
    const description = orElse(
      () => propDescription(key, prop, { componentProps, read }),
      prop.description
    );
    props[key] = { ...prop, description };
  }
  // The table reads the argTypes, which the server docgen made from the
  // props. One with no prop behind it stays as it was.
  const argTypes =
    entry.argTypes &&
    Object.fromEntries(
      Object.entries(entry.argTypes).flatMap(([key, argType]) =>
        !(key in meta.props)
          ? [[key, argType]]
          : key in props
            ? [[key, { ...argType, description: props[key].description }]]
            : []
      )
    );
  return {
    ...entry,
    reactComponentMeta: { ...meta, props },
    ...(argTypes ? { argTypes } : {}),
  };
}

/** `expression` without parentheses, `as` and `satisfies` around it. */
function unwrap(expression) {
  let node = expression;
  while (
    node &&
    (ts.isParenthesizedExpression(node) ||
      ts.isAsExpression(node) ||
      ts.isSatisfiesExpression(node) ||
      ts.isNonNullExpression(node))
  ) {
    node = node.expression;
  }
  return node;
}

/** The local name a module export refers to, or undefined. */
function localName(sf, exportName) {
  for (const statement of sf.statements) {
    if (
      exportName === 'default' &&
      ts.isExportAssignment(statement) &&
      !statement.isExportEquals &&
      ts.isIdentifier(unwrap(statement.expression))
    ) {
      return unwrap(statement.expression).text;
    }
    if (
      ts.isExportDeclaration(statement) &&
      !statement.moduleSpecifier &&
      statement.exportClause &&
      ts.isNamedExports(statement.exportClause)
    ) {
      for (const specifier of statement.exportClause.elements) {
        if (specifier.name.text === exportName) {
          return (specifier.propertyName ?? specifier.name).text;
        }
      }
    }
  }
  return exportName === 'default' ? undefined : exportName;
}

/** The top-level declaration of `name`: a variable or a function. */
function declarationOf(sf, name) {
  for (const statement of sf.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === name) {
      return statement;
    }
    if (ts.isVariableStatement(statement)) {
      const declaration = statement.declarationList.declarations.find(
        d => ts.isIdentifier(d.name) && d.name.text === name
      );
      if (declaration) return declaration;
    }
  }
  return undefined;
}

/**
 * The text TypeScript reads as the doc comment nearest a declaration: its
 * prose, before the first block tag.
 */
function docText(declaration) {
  const docs = ts.getJSDocCommentsAndTags(declaration).filter(ts.isJSDoc);
  const nearest = docs[docs.length - 1];
  return (
    (nearest && ts.getTextOfJSDocComment(nearest.comment)?.trim()) || undefined
  );
}

/**
 * A compound component's doc comment: the one on the base that
 * `withSubComponents(Base, …)` attaches its parts to, read as the server
 * docgen reads any other component's, its prose apart from its tags.
 * Undefined when `exportName` in `file` isn't such a call, or its base has
 * no comment.
 */
export function compoundDocs(file, exportName) {
  const sf = parse(file);
  const name = localName(sf, exportName);
  const declaration = name && declarationOf(sf, name);
  const call =
    declaration &&
    ts.isVariableDeclaration(declaration) &&
    unwrap(declaration.initializer);
  if (
    !call ||
    !ts.isCallExpression(call) ||
    !ts.isIdentifier(call.expression) ||
    call.expression.text !== 'withSubComponents'
  ) {
    return undefined;
  }
  let base = unwrap(call.arguments[0]);
  // A form control's base is `bindable(Base, …)`, with the comment on Base.
  if (
    base &&
    ts.isCallExpression(base) &&
    ts.isIdentifier(base.expression) &&
    base.expression.text === 'bindable'
  ) {
    base = unwrap(base.arguments[0]);
  }
  const docs =
    base &&
    ts.isIdentifier(base) &&
    readDeclarationDocs({ path: file, exportName: base.text });
  return docs && (docs.description || Object.keys(docs.tags).length)
    ? { description: docs.description, tags: docs.tags }
    : undefined;
}

/** A property's name, when it's written out: `name` or `'name'`. */
const keyOf = property =>
  property.name &&
  (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))
    ? property.name.text
    : undefined;

/**
 * The module a story file imports `localName` from, when it's a relative
 * import: the file and the name it exports it under.
 */
function importedFrom(sf, localName, storyFile) {
  for (const statement of sf.statements) {
    const clause = ts.isImportDeclaration(statement) && statement.importClause;
    const specifier = clause && statement.moduleSpecifier.text;
    if (!clause || clause.isTypeOnly || !specifier.startsWith('.')) continue;
    const element =
      clause.namedBindings &&
      ts.isNamedImports(clause.namedBindings) &&
      clause.namedBindings.elements.find(e => e.name.text === localName);
    const exportName =
      clause.name?.text === localName
        ? 'default'
        : element && (element.propertyName ?? element.name).text;
    if (!exportName) continue;
    const base = resolve(dirname(storyFile), specifier);
    const file = ['.tsx', '.ts', '/index.tsx', '/index.ts', '']
      .map(extension => base + extension)
      .find(candidate => existsSync(candidate) && statSync(candidate).isFile());
    return file && { file, exportName };
  }
  return undefined;
}

/**
 * What a story file's meta says about its docs page: whether it names a
 * `component`, where that component comes from when the story imports it
 * from a file of its own, and the props the meta lists in its `argTypes`.
 * Undefined for a meta this can't read: one that isn't an object literal,
 * or that spreads another object into it.
 */
export function readStoryMeta(storyFile) {
  const sf = parse(storyFile);
  const assignment = sf.statements.find(
    statement => ts.isExportAssignment(statement) && !statement.isExportEquals
  );
  let meta = assignment && unwrap(assignment.expression);
  if (meta && ts.isIdentifier(meta)) {
    const declaration = declarationOf(sf, meta.text);
    meta =
      declaration &&
      ts.isVariableDeclaration(declaration) &&
      unwrap(declaration.initializer);
  }
  if (
    !meta ||
    !ts.isObjectLiteralExpression(meta) ||
    meta.properties.some(ts.isSpreadAssignment)
  ) {
    return undefined;
  }
  const property = name => meta.properties.find(p => keyOf(p) === name);
  const component = property('component');
  const componentName =
    component &&
    ts.isPropertyAssignment(component) &&
    ts.isIdentifier(unwrap(component.initializer))
      ? unwrap(component.initializer).text
      : undefined;
  const argTypes = property('argTypes');
  const listed =
    argTypes &&
    ts.isPropertyAssignment(argTypes) &&
    ts.isObjectLiteralExpression(unwrap(argTypes.initializer))
      ? unwrap(argTypes.initializer).properties.map(keyOf).filter(Boolean)
      : [];
  return {
    namesComponent: !!component,
    component: componentName && importedFrom(sf, componentName, storyFile),
    argTypes: new Set(listed),
  };
}

/** What `read` returns, or `fallback` when a file it reads can't be read. */
function orElse(read, fallback) {
  try {
    return read();
  } catch {
    return fallback;
  }
}

/** A docs page's payload, edited as the file's comment says. */
export function editPayload(payload, helpers, cwd = process.cwd()) {
  if (!payload) return payload;
  // A story with no `component` in its meta documents none. Storybook
  // would otherwise document a component whose name is in the page's
  // title: Skills/Icons would show Icon's overview and props.
  const story =
    payload.path &&
    orElse(() => readStoryMeta(resolve(cwd, payload.path)), undefined);
  if (story && !story.namesComponent) {
    const page = { ...payload, jsDocTags: {} };
    for (const key of COMPONENT_DOCGEN) delete page[key];
    return page;
  }
  // Each file is read once for the payload, and again for the next one, so
  // a docs page that Storybook's dev server reloads shows the edit.
  const files = new Map();
  const read = file => {
    const path = resolve(cwd, file);
    if (!files.has(path)) files.set(path, parse(path));
    return files.get(path);
  };
  const meta = payload.reactComponentMeta;
  let edited = editEntry(payload, helpers, read, story?.argTypes);
  // A payload at basic detail, which Storybook keeps for its list of
  // components, has no `reactComponentMeta`: the story says where the
  // component comes from instead.
  const source =
    meta?.filePath && meta.exportName
      ? { file: resolve(cwd, meta.filePath), exportName: meta.exportName }
      : story?.component;
  const compound =
    source &&
    orElse(() => compoundDocs(source.file, source.exportName), undefined);
  if (compound) {
    edited = {
      ...edited,
      description: compound.description,
      summary: compound.tags.summary?.[0],
      jsDocTags: compound.tags,
    };
  }
  if (payload.subcomponents) {
    edited = {
      ...edited,
      subcomponents: Object.fromEntries(
        Object.entries(payload.subcomponents).map(([name, sub]) => [
          name,
          editEntry(sub, helpers, read),
        ])
      ),
    };
  }
  return edited;
}

/** The `DocgenWorkerModule` factory the docgen worker calls. */
export function createDocgenProvider() {
  const cache = {};
  return next => async input =>
    editPayload(await next(input), currentHelperInterfaces(cache));
}
