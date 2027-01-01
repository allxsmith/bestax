/**
 * Runs a template without Figma: a stand-in for the `figma` module gives it an
 * instance with the properties it is asked to have, and what comes back is the
 * text of its snippet.
 */
import { join } from 'node:path';
import { KIT, fromStore } from './specs.mjs';

const HELPERS = join(KIT, 'code-connect');

/** A template as a function of the figma module, bundled the way the CLI does. */
export async function compile(files) {
  const esbuild = fromStore('esbuild');
  const names = Object.keys(files).filter(f => f.endsWith('.ts'));
  const { outputFiles } = await esbuild.build({
    stdin: {
      contents: names
        .map(
          (n, i) =>
            `export const t${i} = () => require(${JSON.stringify('template:' + n)}).default;`
        )
        .join('\n'),
      resolveDir: HELPERS,
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'cjs',
    external: ['figma'],
    logLevel: 'silent',
    plugins: [
      {
        name: 'templates',
        setup(build) {
          build.onResolve({ filter: /^template:/ }, ({ path }) => ({
            path: path.slice(9),
            namespace: 'template',
          }));
          build.onLoad({ filter: /.*/, namespace: 'template' }, ({ path }) => ({
            contents: files[path],
            loader: 'ts',
            resolveDir: HELPERS,
          }));
        },
      },
    ],
  });
  const code = outputFiles[0].text;
  // A template reads its instance as it loads, so each run loads it again.
  return (name, instance, batch = {}) => {
    const module = { exports: {} };
    new Function('require', 'module', 'exports', code)(
      () => figmaFor(instance, batch),
      module,
      module.exports
    );
    return module.exports[`t${names.indexOf(name)}`]();
  };
}

const sections = x => {
  if (x === undefined || x === null || x === false) return [];
  if (Array.isArray(x)) return x.flatMap(sections);
  if (x.sections) return x.sections;
  if (x.type) return [x];
  return [{ type: 'CODE', code: String(x) }];
};

/** The `figma` module of one instance. */
function figmaFor(instance, batch) {
  const code = (strings, ...values) => ({
    type: 'SECTIONS',
    sections: strings.flatMap((s, i) => [
      ...(s ? [{ type: 'CODE', code: s }] : []),
      ...sections(values[i]),
    ]),
  });
  return { code, batch, selectedInstance: instance };
}

/** The text of a snippet. A slot is written as `slot(name)` says. */
export const print = (snippet, slot) =>
  sections(snippet)
    .map(s => (s.type === 'SLOT' ? slot(s.propertyName) : s.code))
    .join('');

/**
 * An instance: `variant` and `on` hold its axes and booleans, `text` its texts,
 * `icons` an icon's props by property, `inside` the code in a slot. It is as
 * strict as the check on publishing: a property it does not have is an error.
 */
export function instanceOf({ variant, on, text, icons, slots, inside = {} }) {
  const has = (all, name, kind) => {
    if (!(name in all)) throw new Error(`no ${kind} property "${name}"`);
    return all[name];
  };
  const bool = name =>
    name in on ? on[name] : has(variant, name, 'boolean') === 'true';
  return {
    getString: name => has(text, name, 'text'),
    getBoolean: (name, map) => (map ? map[String(bool(name))] : bool(name)),
    getEnum: (name, map) => {
      const v = has(variant, name, 'variant');
      if (!(v in map)) throw new Error(`"${v}" of "${name}" is not mapped`);
      return map[v];
    },
    getInstanceSwap: name => ({
      type: 'INSTANCE',
      executeTemplate: () => ({
        example: [],
        metadata: { props: has(icons, name, 'icon') },
      }),
    }),
    getSlot: name => {
      if (!slots.includes(name)) throw new Error(`no slot property "${name}"`);
      const list = [{ type: 'SLOT', propertyName: name }];
      list.connectedInstances = (inside[name] ?? []).map(code => ({
        type: 'INSTANCE',
        executeTemplate: () => ({ example: [{ type: 'CODE', code }] }),
      }));
      return list;
    },
  };
}
