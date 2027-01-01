/**
 * The templates of every component, from the specs, the registry and the MCP
 * index. Nothing here is written to disk: code-connect.mjs does that.
 */
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { Library } from './library.mjs';
import { KIT, ROOT, loadSpecs, readJson } from './specs.mjs';
import { writeTemplate } from './template.mjs';
import { Reader, walk } from './tree.mjs';

const prettier = createRequire(join(ROOT, 'package.json'))('prettier');
const FILE = 'https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax';
const SOURCE = 'https://github.com/allxsmith/bestax/blob/main/';

export const nodeUrl = id => `${FILE}?node-id=${id.replace(':', '-')}`;
const format = async (source, file) =>
  prettier.format(source, {
    ...(await prettier.resolveConfig(join(ROOT, 'package.json'))),
    filepath: file,
  });

/** The registry entry of every component that has a set in Figma. */
export const readRegistry = () =>
  readdirSync(join(KIT, 'registry'))
    .filter(f => f.endsWith('.set.json'))
    .map(f => readJson(join(KIT, 'registry', f)))
    .filter(r => Object.keys(r.sets ?? {}).length);

/**
 * The file of a set. Code Connect reads one Figma link from a file, so each set
 * of a component has its own: Button.Solid.figma.ts.
 */
export function fileOf(component, set) {
  const [, ...path] = set.split('/');
  const rest = path[0] === component ? path.slice(1) : path;
  const words = rest.flatMap(s => s.split(/[^A-Za-z0-9]+/)).filter(Boolean);
  const style = words.map(w => w[0].toUpperCase() + w.slice(1)).join('');
  return `${component}${style && '.' + style}.figma.ts`;
}

/** A text to show in a snippet when no one has typed one. */
function samples(set, cases) {
  const text = {};
  for (const n of Object.keys(set.text ?? {})) text[n] = 'Text';
  for (const { tree } of cases)
    walk(tree, n => {
      if (n.t === 'number') text[n.p] = '5';
      if (n.t === 'date') text[n.p] = '2026-12-18';
    });
  return text;
}

/** The icons of the kit as icons of the library. */
const readIcons = () =>
  Object.entries(readJson(join(KIT, 'registry/icons.json'))).map(
    ([path, id]) => {
      const [, style, name] = path.split('/');
      return { id, name, ...(style !== 'solid' && { variant: style }) };
    }
  );

/**
 * One template for every icon and the list of them: a batch file, since the
 * code of an icon differs only in its name.
 */
async function iconFiles() {
  const entry = ({ id, ...icon }) =>
    JSON.stringify({
      url: nodeUrl(id),
      component: 'Icon',
      source: `${SOURCE}bulma-ui/src/elements/Icon.tsx`,
      ...icon,
    });
  return {
    'Icons.figma.batch.ts': await format(
      [
        `// Every icon of the kit, from registry/icons.json by code-connect.mjs: change that, not this.`,
        `import figma from 'figma';`,
        `import { code, from, jsx } from './jsx';`,
        '',
        `const { name, variant } = figma.batch;`,
        '',
        `export default {`,
        `example: code(jsx('Icon', { name, variant })),`,
        `imports: from('@allxsmith/bestax-bulma', 'Icon'),`,
        `id: 'Icons',`,
        `// what a component that takes an icon by its name reads`,
        `metadata: { nestable: true, props: { name, variant } },`,
        `};`,
        '',
      ].join('\n'),
      'Icons.figma.batch.ts'
    ),
    'Icons.figma.batch.json': `{\n  "templateFile": "./Icons.figma.batch.ts",\n  "components": [\n${readIcons()
      .map(i => `    ${entry(i)}`)
      .join(',\n')}\n  ]\n}\n`,
  };
}

/** The sets that have no code, with the reason each spec gives. */
const onlyInFigma = sets =>
  JSON.stringify(
    Object.fromEntries(sets.filter(s => s.reason).map(s => [s.name, s.reason])),
    null,
    2
  ) + '\n';

/**
 * `{ files, sets, problems, broken }`: the files by name, what is known of each
 * set, what keeps a set from having a file, and the names of those files.
 *
 * `inputs` can replace what is read from disk: `registry`, `docs`, and `edit`
 * for the source of a spec.
 */
export async function generate({
  names,
  registry = readRegistry(),
  docs,
  edit,
} = {}) {
  globalThis.window ??= {
    matchMedia: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }),
  };
  const wanted = registry.filter(
    r => !names?.length || names.includes(r.component)
  );
  const problems = [];
  const specs = wanted.filter(r => {
    const has = existsSync(join(KIT, 'specs', r.component + '.tsx'));
    if (!has) problems.push(`${r.component}: no specs/${r.component}.tsx`);
    return has;
  });
  const bundle = await loadSpecs(
    specs.map(r => r.component),
    edit
  );
  const lib = new Library(bundle, docs);
  const sets = [];
  for (const { component, sets: ids } of specs) {
    const reader = new Reader(lib, component);
    const spec = bundle.specs[component];
    for (const set of spec.sets) {
      const id = ids[set.name];
      if (!id) {
        problems.push(
          `${component}: ${set.name} is not in the registry, so it is not in Figma yet`
        );
        continue;
      }
      let read;
      try {
        read = reader.read(set);
      } catch (error) {
        read = { problems: [`its spec cannot be read: ${error.message}`] };
      }
      for (const p of read.problems ?? [])
        problems.push(`${component}: ${set.name}: ${p}`);
      sets.push({
        component,
        name: set.name,
        id,
        set,
        ...read,
        ...(read.cases && { text: samples(set, read.cases) }),
      });
    }
    for (const name of Object.keys(ids))
      if (!spec.sets.some(s => s.name === name))
        problems.push(
          `${component}: ${name} is in the registry and not in the spec`
        );
  }
  const files = {};
  const broken = new Set();
  for (const s of sets) {
    if (s.reason) continue;
    if (s.problems?.length || !s.cases?.length) {
      broken.add(fileOf(s.component, s.name));
      continue;
    }
    s.file = fileOf(s.component, s.name);
    if (files[s.file]) problems.push(`${s.component}: two sets for ${s.file}`);
    const root = s.cases[0].tree.name;
    const page = lib.docs.get(lib.parts.get(root)?.page ?? s.component);
    files[s.file] = await format(
      writeTemplate({
        ...s,
        lib,
        id: s.name,
        head: [
          `// url=${nodeUrl(s.id)}`,
          ...(page?.sourceFile
            ? [`// source=${SOURCE}${page.sourceFile}`]
            : []),
          `// component=${lib.isPart(root) ? root : s.component}`,
          `// From specs/${s.component}.tsx by code-connect.mjs: change that, not this.`,
        ],
      }),
      s.file
    );
  }
  if (!names?.length)
    Object.assign(files, await iconFiles(), {
      'figma-only.json': onlyInFigma(sets),
    });
  return { files, sets, problems, broken, lib };
}
