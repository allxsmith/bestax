#!/usr/bin/env node
/**
 * Write the ESLint plugin's component metadata from the source of the
 * packages the API reference documents (`API_PACKAGES`): the library, the
 * charts and the AI kit.
 *
 * Several of the plugin's rules need to know things only those packages know,
 * and each goes stale the moment a prop is renamed:
 *
 *   every rule            which packages an element is resolved from, the
 *                         names in `API_PACKAGES`.
 *   valid-helper-value,   which helper props each chart and AI kit element's
 *   no-inert-flex-props   type takes, read with the checker, so a prop its
 *                         type omits (`Markdown`'s `backgroundColor`) is not
 *                         judged there. The library's elements are left out
 *                         of that table, so the rules judge every helper prop
 *                         on them, as they always have.
 *   no-deprecated-props   which props carry `@deprecated`, and what replaces
 *                         them. The replacement is not a separate field — it
 *                         is in the note, phrased "Use `X` instead", which is
 *                         where the autofix comes from.
 *   no-color-as-surface   which elements treat `color` as a TEXT alias rather
 *                         than a filled variant. `<Box color="primary">` sets
 *                         text colour; `<Button color="primary">` fills the
 *                         button. Getting that backwards is the whole point of
 *                         the rule, so the set is read from the TSDoc sentence
 *                         the library states it in, never hand-listed.
 *   no-inert-flex-props   which elements are flex containers by their own
 *                         CSS, so the flex container props render on them with
 *                         no `display` prop. Read from the `@flexContainer`
 *                         tag on an element's props type or one of its bases,
 *                         which the extractor reports as `flexContainer`.
 *   no-bulma-component-class
 *                         which Bulma classes name a bestax component. That is
 *                         not the library's knowledge but bestax-migrate's:
 *                         its bulma-classes table (`class-map.ts`), imported
 *                         directly (node strips its types), the same way
 *                         gen-mcp-index.mjs reads it for lookup_bulma_classes.
 *
 * Source is `scripts/lib/props-extract.mjs` — the same extractor behind
 * gen-mcp-index.mjs and gen-api-docs.mjs, so this adds no new extraction and
 * cannot disagree with the API reference. Reading bestax-mcp/data/ instead
 * would couple two generated artifacts and impose an order between them.
 *
 * Design contract, inherited from gen-component-catalog.mjs: plain node, no
 * build step, deterministic output (code-point sort), and the output is run
 * through prettier before writing so the committed bytes are exactly what
 * `format:check` wants. Staleness is gated by `pnpm gen:eslint-meta:check`.
 *
 * Keys are the JSX element name as written, so a compound part is
 * "Navbar.Brand". That distinction is load-bearing: `<Buttons>` takes a text
 * alias, `<Buttons.Button>` takes a real variant.
 */
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { API_PACKAGES, LIBRARY } from './lib/api-packages.mjs';
import {
  DECLARED_HELPER_PROPS,
  exportedModules,
  extractComponent,
  helperPropNames,
} from './lib/props-extract.mjs';

const require = createRequire(import.meta.url);
const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(REPO, 'eslint-plugin', 'src', 'generated', 'metadata.ts');
const CLASS_MAP = join(
  REPO,
  'bestax-migrate',
  'src',
  'sources',
  'bulma-classes',
  'class-map.ts'
);

/**
 * Classes no-bulma-component-class must keep reporting, with the component it
 * names: a converted root, a part, a root that converts only around its
 * parts, and a family. A table that loses one has lost what the rule is for,
 * whatever else it still holds.
 */
const CLASS_ANCHORS = {
  button: 'Button',
  'hero-body': 'Hero.Body',
  card: 'Card',
  dropdown: 'Dropdown',
};

/**
 * The sentence the library uses to mark a text-alias `color`. Authored
 * identically across those components on purpose (see the TSDoc on Box,
 * Block, Card, …), which is what makes it matchable at all.
 *
 * KNOWN INCOMPLETE, and deliberately so for now. The phrase is prose, not
 * behaviour: other components funnel `color` into the helper's text slot with
 * the same `color: textColor ?? color` construct as `Box`, and emit no
 * `is-<color>` class either, but word their TSDoc "Bulma color modifier" and
 * so are missed. Naming them here would be a closed list that goes stale and
 * reads as exhaustive; the construct is what to grep for, and the miss set
 * includes compound parts whose parent IS in the set. The miss direction is a
 * false negative on an opt-in rule, which is the safe one; the fix is to key
 * on that construct instead of on the sentence, which is its own change with
 * its own dogfooding. Until then the generated comment says the set is
 * partial rather than implying it is exhaustive.
 */
const TEXT_ALIAS_MARKER = /Text color alias/i;

/**
 * Components whose text-alias status is load-bearing for the rule's message.
 *
 * The emptiness guard below only catches a total wipeout; a rewording of ONE
 * component's TSDoc would drop it from the rule with a legitimate-looking diff
 * and no failure. Anchoring on names rather than on a count means a legitimate
 * addition needs no edit here, while a rewording of one of these fails loudly.
 */
const TEXT_ALIAS_ANCHORS = ['Box', 'Card', 'Content'];

/**
 * Elements that must stay in the flex container set, which the extractor
 * reads off the `@flexContainer` tag (`flexContainer` on a table). Without
 * one, `no-inert-flex-props` would report every `alignItems` written on it,
 * which renders. Names rather than a count, so a new flex container needs no
 * edit here.
 */
const FLEX_CONTAINER_ANCHORS = ['Center', 'Flex', 'Group', 'Stack'];

/**
 * What would make the flex container set wrong to write: an anchor missing,
 * which would have `no-inert-flex-props` report props that render.
 *
 * @param {Set<string>} flexContainers
 */
export function flexContainerViolations(flexContainers) {
  const missing = FLEX_CONTAINER_ANCHORS.filter(n => !flexContainers.has(n));
  return missing.length
    ? [
        `${missing.join(', ')} no longer ${
          missing.length === 1 ? 'carries' : 'carry'
        } \`@flexContainer\` on ${
          missing.length === 1 ? 'its' : 'their'
        } props, so no-inert-flex-props would report the flex props written ` +
          `on ${missing.length === 1 ? 'it' : 'them'}, which render. If the ` +
          'tag moved on purpose, update FLEX_CONTAINER_ANCHORS here in the ' +
          'same change.',
      ]
    : [];
}

/**
 * Elements that must take the helper props, one from each package the table
 * covers: a chart (`BarChart`), and the AI kit, whose components omit two of
 * them (`Markdown`). A reading that broke on one would leave every helper prop
 * out there, and the rules would go silent on it.
 */
const HELPER_PROPS_ANCHORS = ['BarChart', 'Markdown'];

/**
 * What would make the helper props table wrong to write: an anchor that is no
 * longer an element, or that leaves out the margin prop, which every one of
 * them takes, and an element whose
 * props type takes the helper props type yet was read as taking none of
 * them. That is the shape of a type the checker couldn't read, such as an
 * implementation whose props parameter has no type and so reads as `{}`.
 * Either would have the rules go silent on an element that takes them.
 *
 * @param {Map<string, string[]>} helperPropsLeftOut element path → the helper
 *   props its type leaves out.
 * @param {object} [opts]
 * @param {Set<string>} [opts.elements] every element path read, to hold the
 *   anchors to; without it they are not looked for.
 * @param {Set<string>} [opts.inheritsHelpers] element paths whose props type
 *   takes the helper props type, whole or in part.
 * @param {string[]} [opts.helperProps] every helper prop's name. Those the
 *   helper props type has are the ones a part that takes it can't leave out
 *   all of.
 */
export function helperPropsViolations(
  helperPropsLeftOut,
  { elements, inheritsHelpers = new Set(), helperProps = [] } = {}
) {
  const inherited = helperProps.filter(
    name => !DECLARED_HELPER_PROPS.includes(name)
  );
  const violations = [];
  const gone = HELPER_PROPS_ANCHORS.filter(n => elements && !elements.has(n));
  if (gone.length) {
    violations.push(
      `${gone.join(', ')}: no longer an element the packages export, so ` +
        'nothing holds the helper props table to that package. Update ' +
        'HELPER_PROPS_ANCHORS here in the same change.'
    );
  }
  const missing = HELPER_PROPS_ANCHORS.filter(n =>
    helperPropsLeftOut.get(n)?.includes('m')
  );
  if (missing.length) {
    violations.push(
      `${missing.join(', ')}: read as leaving out the helper props, so ` +
        `valid-helper-value and no-inert-flex-props would go silent on ${
          missing.length === 1 ? 'it' : 'them'
        }. If that is right, update HELPER_PROPS_ANCHORS here in the same ` +
        'change.'
    );
  }
  const unread = [...inheritsHelpers]
    .filter(
      path =>
        inherited.length > 0 &&
        inherited.every(name => helperPropsLeftOut.get(path)?.includes(name))
    )
    .sort();
  if (unread.length) {
    violations.push(
      `${unread.join(', ')}: the props type takes the helper props, and was ` +
        'read as taking none of them. The type read is the one the ' +
        "implementation's props parameter has, so give that parameter the " +
        'props type, or valid-helper-value and no-inert-flex-props go silent ' +
        `on ${unread.length === 1 ? 'it' : 'them'}.`
    );
  }
  return violations;
}

/**
 * `Use \`isFullwidth\` instead — …` → `isFullwidth`.
 *
 * The capture is restricted to characters a JSX attribute name can actually
 * contain. It previously admitted `.`, which cannot appear in a prop name and
 * so matched only the one shape that can never be a valid fix: the library
 * carries `@deprecated Use \`Tabs.Tab\` with an \`index\` prop instead.` and
 * escaped solely because "with an" sits between the backtick and "instead".
 * Had it not, the rule would have written `Tabs.Tab=` into a consumer's
 * source and `eslint --fix` would have produced a file that does not parse.
 */
export function replacementFrom(note) {
  const m = /^Use `([A-Za-z0-9_]+)` instead/.exec(note ?? '');
  return m ? m[1] : null;
}

/**
 * Everything that must hold before this table is written, as a list rather
 * than as five `throw`s inside `collect()`.
 *
 * Pure so a test can drive it: `collect()` reads the real library, so on the
 * happy path every guard is dead code, and deleting one changed no output and
 * left `gen:eslint-meta:check`, `pnpm all` and the node suite green. The same
 * shape as `manifestViolations` in check-conformance.mjs, and extracted for
 * the same reason.
 *
 * @param {{deprecated: Map, textAlias: Set, knownProps: Map}} collected
 * @returns {string[]} one message per violation, empty when all guards hold
 */
export function guardViolations({ deprecated, textAlias, knownProps }) {
  const violations = [];

  if (!deprecated.size) {
    violations.push(
      'no deprecated props found — props-extract stopped reporting ' +
        '`deprecated`, or every @deprecated tag was removed. Refusing to ' +
        'write a table that would silently disable no-deprecated-props.'
    );
  }
  if (!textAlias.size) {
    violations.push(
      `no text-alias color props found — the TSDoc phrase ${TEXT_ALIAS_MARKER.source} ` +
        'no longer matches. Refusing to write a set that would silently ' +
        'disable no-color-as-surface.'
    );
  }

  // A replacement the rule will write as an attribute name has to be a prop
  // the element actually declares. Parsing English into an edit is only safe
  // while that holds, and this is what keeps it true rather than true by luck.
  for (const [element, props] of deprecated) {
    for (const [prop, { replacement }] of props) {
      if (replacement === null) continue;
      if (!knownProps.get(element)?.has(replacement)) {
        violations.push(
          `${element}.${prop} says its replacement is \`${replacement}\`, ` +
            `which is not a prop ${element} declares. Either the note was ` +
            `reworded or replacementFrom read it wrongly; writing that as an ` +
            `attribute name would corrupt a consumer's source.`
        );
      }
    }
  }

  // `no-color-as-surface` rewrites `color` to `textColor` on every element in
  // this set, so each one has to declare `textColor` — the same guard the
  // deprecation replacements get, rather than a claim about how many do.
  for (const element of textAlias) {
    if (!knownProps.get(element)?.has('textColor')) {
      violations.push(
        `${element} is in the text-alias set but does not declare ` +
          '`textColor`, which is what no-color-as-surface rewrites `color` ' +
          'to. Writing it would produce a prop the element does not accept.'
      );
    }
    // The other half of the message names `bgColor` as the way to get a
    // coloured surface, unconditionally, so that has to be true of every
    // member too. It was true of all ten by luck rather than by check, and
    // #757 nearly added five Navbar parts that `Omit` the background props
    // entirely: an author taking the surface branch there would have written
    // a prop that type-errors, renders nothing, and — via BACKGROUND_PROPS —
    // silences the report that suggested it.
    if (!knownProps.get(element)?.has('bgColor')) {
      violations.push(
        `${element} is in the text-alias set but does not declare ` +
          '`bgColor`, which no-color-as-surface names as the way to get a ' +
          'coloured surface. Reporting it would advise a prop the element ' +
          'does not accept.'
      );
    }
  }

  const missing = TEXT_ALIAS_ANCHORS.filter(n => !textAlias.has(n));
  if (missing.length) {
    violations.push(
      `${missing.join(', ')} no longer ${
        missing.length === 1 ? 'matches' : 'match'
      } ${TEXT_ALIAS_MARKER.source}, so ` +
        'no-color-as-surface would stop reporting them. If the TSDoc was ' +
        'reworded on purpose, update TEXT_ALIAS_MARKER (or the anchors) here ' +
        'in the same change.'
    );
  }

  return violations;
}

/**
 * The Bulma classes that name a bestax component, from bestax-migrate's
 * table, in the order its planner decides an element's component when the
 * element carries several: a family first (its markup is converted by hand,
 * whatever else is on it), then the converted roots by precedence. Each
 * converted root carries its component's own tag and every tag it renders
 * (its own, and the ones `as` reaches), since the planner takes the root
 * that fits the element's tag best, the tag it renders with no `as` before
 * one `as` reaches, before precedence decides; the rule follows that, so the
 * order and the tags are the decision. The tag it renders with no `as` can
 * come from a class beside it (an `.image` ratio's <figure>), so a root whose
 * classes pick it carries them (`retagsOf`). A root with advice of its own
 * for an element another root converts (`.container`'s `mx="auto"`) carries
 * it.
 *
 * Parts of a family are left out: the family's outermost class is the one
 * place the codemod flags it, and the rule follows suit. Classes with nothing
 * to convert to (`plain`) are left out because there is no component to name.
 *
 * @param {() => Promise<any>} [load] the table module, for a test to replace.
 */
export async function bulmaComponentClasses(
  load = () => import(pathToFileURL(CLASS_MAP).href)
) {
  let map;
  try {
    map = await load();
  } catch (err) {
    throw new Error(
      `could not import ${CLASS_MAP}: ${err.message}. It is loaded with ` +
        `node's type stripping, which needs Node 22.18 or later.`,
      { cause: err }
    );
  }
  const roots = Object.entries(map.ROOTS);
  const families = roots.filter(
    ([, entry]) => entry.status === 'todo' && !entry.part
  );
  const rank = cls => {
    const index = map.PRECEDENCE.indexOf(cls);
    return index === -1 ? map.PRECEDENCE.length : index;
  };
  // A `fold` wrapper converts too: into the component inside it.
  const mapped = roots
    .filter(([, entry]) => entry.status === 'mapped' || entry.status === 'fold')
    .sort(([a], [b]) => rank(a) - rank(b));
  return {
    entries: [
      ...families.map(([cls, entry]) => [
        cls,
        { component: entry.target ?? null, converts: false },
      ]),
      ...mapped.map(([cls, entry]) => [
        cls,
        {
          component: entry.target ?? null,
          converts: true,
          ...(entry.tag ? { tag: entry.tag } : {}),
          tags:
            entry.as === 'any'
              ? 'any'
              : [...new Set([entry.tag, ...(entry.as ?? [])])].filter(Boolean),
          ...retagsOf(entry),
          ...(entry.onAnother ? { onAnother: entry.onAnother } : {}),
        },
      ]),
    ],
  };
}

/**
 * The classes beside a root that decide the tag its component renders with
 * no `as`, as the planner reads them: every modifier for the prop a class
 * with a `rendersTag` writes, and for `size` on a heading whose size picks
 * its tag. Each carries the tag it renders, null for the root's own, and,
 * when it converts only on some, the tags it converts on. They take one
 * prop, so the first the element carries on a tag it converts on decides.
 *
 * @param {any} entry a root of the class map.
 */
function retagsOf(entry) {
  const modifiers = Object.entries(entry.modifiers ?? {});
  const props = new Set(
    modifiers.flatMap(([, modifier]) =>
      modifier.rendersTag ? modifier.writes.map(write => write.prop) : []
    )
  );
  if (entry.sizeDrivesTag) props.add('size');
  const retags = modifiers
    .filter(([, modifier]) =>
      modifier.writes.some(write => props.has(write.prop))
    )
    .map(([cls, modifier]) => {
      const size = modifier.writes.find(write => write.prop === 'size');
      const heading =
        entry.sizeDrivesTag && size?.value ? `h${size.value}` : null;
      return [
        cls,
        {
          tag: modifier.rendersTag ?? heading,
          ...(modifier.tagIn ? { on: [...modifier.tagIn] } : {}),
        },
      ];
    });
  return retags.length > 0 ? { retags: Object.fromEntries(retags) } : {};
}

/**
 * Components the class table names that the library does not document as an
 * element, down to the part (`Hero.Bdy` fails where a root check would pass).
 *
 * @param {{entries: Array<[string, {component: string | null}]>}} classes
 * @param {Set<string>} elements every element path `collect()` read.
 */
export function unknownComponents(classes, elements) {
  return classes.entries
    .filter(([, { component }]) => component && !elements.has(component))
    .map(
      ([cls, { component }]) =>
        `\`.${cls}\` names \`${component}\`, which is not an element the ` +
        'library documents. The rule would point people at a component that is ' +
        'not there.'
    );
}

/**
 * What would make the class table wrong to write: empty, a class with no
 * component, a component the library does not export, or a lost anchor.
 * Every one of those would have the rule name something that is not there.
 *
 * @param {{entries: Array<[string, {component: string | null}]>}} classes
 * @param {Map<string, unknown>} exported the library's exports by name.
 */
export function classTableViolations(classes, exported) {
  const violations = [];
  if (!classes.entries.length) {
    violations.push(
      "no Bulma component classes found in bestax-migrate's class-map.ts. " +
        'Refusing to write a table that would silently disable ' +
        'no-bulma-component-class.'
    );
  }
  for (const [cls, { component }] of classes.entries) {
    if (!component) {
      violations.push(
        `\`.${cls}\` names no bestax component in class-map.ts; give it a ` +
          "`target` (a family's `todo(target, why)`), or the rule has " +
          'nothing to name.'
      );
    } else if (!exported.has(component.split('.')[0])) {
      violations.push(
        `\`.${cls}\` names \`${component}\`, which the library does not ` +
          'export. The rule would point people at a component that is not there.'
      );
    }
  }
  const found = new Map(classes.entries);
  for (const [cls, component] of Object.entries(CLASS_ANCHORS)) {
    if (found.get(cls)?.component !== component) {
      violations.push(
        `\`.${cls}\` no longer names \`${component}\`, so ` +
          'no-bulma-component-class would stop reporting it as that. If the ' +
          'table changed on purpose, update CLASS_ANCHORS here in the same change.'
      );
    }
  }
  return violations;
}

/**
 * Read every package and build the tables, refusing to return a bad one.
 *
 * The extractor is a parameter with the real one as its default, which is the
 * only way a test reaches the `throw` below. Everything else here is pure or
 * tested: `replacementFrom` and `guardViolations` have their own suites, and
 * `render` has one. The line that turns a violation list into a failure had
 * none, because on the real library every guard is dead code — deleting it
 * changed no output and left the node suite, `gen:eslint-meta:check` and
 * `pnpm all` green, which is a bad property for the thing standing between a
 * corrupt table and a consumer's source.
 *
 * @param {{exportedModules?: Function, extractComponent?: Function}} [deps]
 */
export function collect(deps = {}) {
  const readModules = deps.exportedModules ?? exportedModules;
  const readComponent = deps.extractComponent ?? extractComponent;
  // No two packages export the same name (props-extract's `exportOwners`
  // refuses one), so the element names stay unqualified.
  const names = [
    ...new Set(API_PACKAGES.flatMap(pkg => [...readModules(pkg).keys()])),
  ]
    .filter(n => /^[A-Z]/.test(n))
    .sort();

  /** element path → prop → { replacement, note } */
  const deprecated = new Map();
  /** element path → every prop name it declares, to validate replacements */
  const knownProps = new Map();
  /** element paths whose `color` is a text alias */
  const textAlias = new Set();
  /** element paths that are flex containers by their own CSS */
  const flexContainers = new Set();
  /**
   * element path → the helper props its type leaves out, where it does, for
   * the elements outside the library
   */
  const helperPropsLeftOut = new Map();
  /** of those, the paths whose props type takes the helper props type */
  const inheritsHelpers = new Set();

  for (const name of names) {
    const info = readComponent(name, { markdown: false });
    // The rules judge every helper prop on a library element, whatever its
    // type takes, as they did before they read the other packages.
    const typed = info.package !== LIBRARY.name;
    for (const table of info.tables ?? []) {
      if (table.flexContainer) flexContainers.add(table.path);
      if (typed && table.helperPropsLeftOut?.length) {
        helperPropsLeftOut.set(table.path, table.helperPropsLeftOut);
      }
      if (typed && table.catchAll?.helpers) inheritsHelpers.add(table.path);
      // Every element's own prop names, so a replacement or a rewrite target
      // can be checked against what the element actually declares.
      knownProps.set(table.path, new Set((table.rows ?? []).map(r => r.name)));
      for (const row of table.rows ?? []) {
        if (row.deprecated) {
          if (!deprecated.has(table.path))
            deprecated.set(table.path, new Map());
          // A prop can appear under two parts of the same component; the first
          // reading wins and the note is identical either way.
          const props = deprecated.get(table.path);
          if (!props.has(row.name)) {
            props.set(row.name, {
              replacement: replacementFrom(row.deprecationNote),
              note: row.deprecationNote ?? null,
            });
          }
          continue;
        }
        if (
          row.name === 'color' &&
          TEXT_ALIAS_MARKER.test(row.description ?? '')
        ) {
          textAlias.add(table.path);
        }
      }
    }
  }

  const violations = guardViolations({ deprecated, textAlias, knownProps });
  if (violations.length) throw new Error(violations.join('\n'));
  // Every element path the library documents, compound parts included, so
  // the class table can be held to real JSX names (`Hero.Body`, not just `Hero`).
  return {
    deprecated,
    textAlias,
    flexContainers,
    helperPropsLeftOut,
    inheritsHelpers,
    elements: new Set(knownProps.keys()),
  };
}

export function render({
  deprecated,
  textAlias,
  flexContainers = new Set(),
  classes = [],
  packages = API_PACKAGES.map(pkg => pkg.name),
  helperProps = [],
  helperPropsLeftOut = new Map(),
}) {
  const entries = [...deprecated.entries()].sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0
  );
  const rows = entries.map(([element, props]) => {
    const inner = [...props.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(
        ([prop, { replacement, note }]) =>
          `    ${JSON.stringify(prop)}: { replacement: ${
            replacement === null ? 'null' : JSON.stringify(replacement)
          }, note: ${JSON.stringify(note)} },`
      )
      .join('\n');
    return `  ${JSON.stringify(element)}: {\n${inner}\n  },`;
  });

  return `// Generated by scripts/gen-eslint-meta.mjs from the source of the packages
// the API reference documents and bestax-migrate's bulma-classes table.
// Do not edit by hand — run \`pnpm gen:eslint-meta\`. CI fails on a stale one.

/**
 * The packages an element is resolved from, by the name each publishes under:
 * the library, and the packages built on it that take its helper props. No
 * two of them export the same name.
 */
export const PACKAGES: readonly string[] = [
${packages.map(n => `  ${JSON.stringify(n)},`).join('\n')}
];

/**
 * Every helper prop: the members of the library's \`BulmaClassesProps\`, and
 * the color helpers components declare for themselves.
 */
export const HELPER_PROPS: readonly string[] = [
${[...helperProps]
  .sort()
  .map(n => `  ${JSON.stringify(n)},`)
  .join('\n')}
];

/**
 * The helper props a chart's or an AI kit element's type leaves out, for the
 * ones that leave any out, keyed by the JSX element name as written. A prop is
 * left out when the type doesn't take it or forbids it with \`never\`. An
 * element missing here, every library element among them, is judged on every
 * helper prop.
 */
export const HELPER_PROPS_LEFT_OUT: ReadonlyMap<string, readonly string[]> =
  new Map<string, readonly string[]>([
${[...helperPropsLeftOut.entries()]
  .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  .map(
    ([element, leftOut]) =>
      `    [${JSON.stringify(element)}, ${JSON.stringify([...leftOut].sort())}],`
  )
  .join('\n')}
  ]);

/** What a deprecated prop should become, and why it was deprecated. */
export interface Deprecation {
  /** The prop to use instead, when the note names one. Drives the autofix. */
  readonly replacement: string | null;
  /** The library's own deprecation note, quoted to the user verbatim. */
  readonly note: string | null;
}

/**
 * Deprecated props, keyed by the JSX element name as written — so a compound
 * part is \`"Navbar.Brand"\`.
 */
export const DEPRECATED_PROPS: Readonly<
  Record<string, Readonly<Record<string, Deprecation>>>
> = {
${rows.join('\n')}
};

/**
 * Elements whose \`color\` prop is a text-colour alias, NOT a filled surface
 * variant. On these, \`color\` renders \`has-text-<color>\` exactly like
 * \`textColor\`, and a coloured background needs \`bgColor\`.
 *
 * NOT exhaustive. Membership is read from the TSDoc sentence the library uses
 * to say so, and components that behave identically while wording it
 * differently are missed, compound parts included. So absence here does NOT
 * mean the element has a real \`is-<color>\` modifier: it means no sentence
 * claimed otherwise. Elements that genuinely do have one are also absent, so
 * this set is evidence of a text alias and never of a real variant.
 */
export const TEXT_ALIAS_COLOR_ELEMENTS: readonly string[] = [
${[...textAlias]
  .sort()
  .map(n => `  ${JSON.stringify(n)},`)
  .join('\n')}
];

/**
 * Elements that are flex containers by their own CSS, so the flex container
 * props (\`alignItems\`, \`justifyContent\` and the rest) render on them with
 * no \`display\` prop, unless a \`display\` prop makes them something else.
 * Read from the \`@flexContainer\` tag on each one's props type or its bases.
 */
export const FLEX_CONTAINER_ELEMENTS: readonly string[] = [
${[...flexContainers]
  .sort()
  .map(n => `  ${JSON.stringify(n)},`)
  .join('\n')}
];

/** A Bulma class that names a bestax component. */
export interface BulmaComponentClass {
  /** The bestax component, dotted for a part (\`Hero.Body\`). */
  readonly component: string;
  /**
   * Whether \`bestax-migrate bulma-classes\` converts the element. False for a
   * family whose component renders its own parts, converted by hand.
   */
  readonly converts: boolean;
  /** For a class that converts: the tag its component renders by itself. */
  readonly tag?: string;
  /**
   * For a class that converts: the tags its component renders, its own and
   * the ones \`as\` reaches, or \`'any'\`. Of the classes an element carries,
   * the codemod decides by the one whose component fits its tag best: the
   * tag it renders with no \`as\`, then one of these, then none.
   */
  readonly tags?: readonly string[] | 'any';
  /**
   * For a class that converts: the classes beside it that decide the tag its
   * component renders with no \`as\` (\`Image\`'s ratios a <figure>, \`Title\`'s
   * sizes their heading), each with that tag, null for its own, and the tags
   * it converts on when not all. The first the element carries that converts
   * on its tag decides.
   */
  readonly retags?: Readonly<Record<string, BulmaRetag>>;
  /**
   * How to keep the class on an element another component renders, where an
   * element of its own is not the answer.
   */
  readonly onAnother?: string;
}

/** A class that decides the tag a component renders with no \`as\`. */
export interface BulmaRetag {
  /** The tag it renders, or null for the component's own. */
  readonly tag: string | null;
  /** The tags it converts on, when not all. */
  readonly on?: readonly string[];
}

/**
 * Bulma classes that name a bestax component, from bestax-migrate's
 * bulma-classes table. In the order the codemod decides an element's
 * component when it carries several: a family first, then by precedence,
 * among the ones whose component fits the element's tag best.
 */
export const BULMA_COMPONENT_CLASSES: ReadonlyMap<string, BulmaComponentClass> =
  new Map<string, BulmaComponentClass>([
${classes
  .map(([cls, { component, converts, tag, tags, retags, onAnother }]) => {
    const fields = [
      `component: ${JSON.stringify(component)}`,
      `converts: ${converts}`,
      ...(tag === undefined ? [] : [`tag: ${JSON.stringify(tag)}`]),
      ...(tags === undefined ? [] : [`tags: ${JSON.stringify(tags)}`]),
      ...(retags === undefined ? [] : [`retags: ${JSON.stringify(retags)}`]),
      ...(onAnother === undefined
        ? []
        : [`onAnother: ${JSON.stringify(onAnother)}`]),
    ];
    return `    [${JSON.stringify(cls)}, { ${fields.join(', ')} }],`;
  })
  .join('\n')}
  ]);
`;
}

/**
 * The class table is checked first, and refuses before the library is read.
 *
 * @param {{loadClassMap?: () => Promise<any>}} [deps] for a test to replace.
 */
export async function build(deps = {}) {
  const classes = await bulmaComponentClasses(deps.loadClassMap);
  const violations = classTableViolations(classes, exportedModules());
  if (violations.length) throw new Error(violations.join('\n'));
  const tables = collect();
  const unknown = [
    ...unknownComponents(classes, tables.elements),
    ...flexContainerViolations(tables.flexContainers),
    ...helperPropsViolations(tables.helperPropsLeftOut, {
      elements: tables.elements,
      inheritsHelpers: tables.inheritsHelpers,
      helperProps: helperPropNames(),
    }),
  ];
  if (unknown.length) throw new Error(unknown.join('\n'));
  const out = render({
    ...tables,
    classes: classes.entries,
    helperProps: helperPropNames(),
  });
  const prettier = require('prettier');
  const config = await prettier.resolveConfig(OUT);
  return prettier.format(out, { ...config, filepath: OUT });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const text = await build();
  await writeFile(OUT, text, 'utf8');
  console.log(`wrote ${OUT}`);
}
