/**
 * Loads the specs in Node, without a browser: they are bundled with the
 * packages' own sources, so what they render is what the library has today.
 */
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const KIT = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const ROOT = join(KIT, '..');
/** npm name to the package's directory. */
export const PACKAGES = {
  '@allxsmith/bestax-bulma': 'bulma-ui',
  '@allxsmith/bestax-charts': 'bestax-charts',
  '@allxsmith/bestax-ai': 'bestax-ai',
  '@allxsmith/bestax-forms': 'bestax-forms',
};
/** The day the kit is drawn on (kit.mjs), for a spec that asks for today. */
const TODAY = new Date('2026-12-15T10:00:00-07:00').getTime();
/** Its time zone, which the dates in the code are written in. */
process.env.TZ = 'America/Denver';

const store = join(ROOT, 'node_modules/.pnpm');
/** A package the workspace has installed but this folder does not declare. */
export function fromStore(name) {
  const dir = readdirSync(store).find(d => d.startsWith(name + '@'));
  if (!dir) throw new Error(`${name} is not installed: run pnpm install`);
  return createRequire(join(store, dir, 'node_modules', name, 'package.json'))(
    name
  );
}

export const readJson = file => JSON.parse(readFileSync(file, 'utf8'));

/** What esbuild needs to read the specs and the packages' sources. */
const options = {
  bundle: true,
  write: false,
  keepNames: true,
  jsx: 'automatic',
  jsxDev: false,
  logLevel: 'silent',
  define: {
    'process.env.NODE_ENV': '"development"',
    'import.meta.env': '{}',
  },
  loader: {
    '.css': 'empty',
    '.scss': 'empty',
    '.svg': 'dataurl',
    '.png': 'dataurl',
  },
  alias: {
    ...Object.fromEntries(
      Object.entries(PACKAGES).map(([name, dir]) => [
        name,
        join(ROOT, dir, 'src/index.ts'),
      ])
    ),
    kit: join(KIT, 'lib/kit.ts'),
    react: join(ROOT, 'bulma-ui/node_modules/react'),
    'react-dom': join(ROOT, 'bulma-ui/node_modules/react-dom'),
  },
  nodePaths: Object.values(PACKAGES).map(dir =>
    join(ROOT, dir, 'node_modules')
  ),
};

/** The Date of the day the kit is drawn on. */
function fixedDate(Real) {
  return class Date extends Real {
    constructor(...args) {
      super(...(args.length ? args : [TODAY]));
    }
    static now() {
      return TODAY;
    }
  };
}

/**
 * The specs of `names`, and every export of the packages.
 *
 * `edit(name, source)` can return another source for a spec, which is how the
 * tests see what a changed spec does.
 */
export async function loadSpecs(names, edit) {
  const esbuild = fromStore('esbuild');
  const entry = [
    ...names.map(
      (n, i) =>
        `import s${i} from ${JSON.stringify(join(KIT, 'specs', n + '.tsx'))};`
    ),
    `export const specs = { ${names.map((n, i) => `${JSON.stringify(n)}: s${i}`).join(', ')} };`,
    `export const packages = {};`,
    ...Object.keys(PACKAGES).map(
      (name, i) =>
        `import * as p${i} from '${name}'; packages['${name}'] = p${i};`
    ),
    `export { Fragment, isValidElement } from 'react';`,
  ].join('\n');
  const plugins = edit && [
    {
      name: 'edited-specs',
      setup(build) {
        build.onLoad(
          { filter: /figma-kit\/specs\/[^/]+\.tsx$/ },
          ({ path }) => {
            const name = path.match(/([^/]+)\.tsx$/)[1];
            const contents = edit(name, readFileSync(path, 'utf8'));
            return contents === undefined ? null : { contents, loader: 'tsx' };
          }
        );
      },
    },
  ];
  const { outputFiles } = await esbuild.build({
    ...options,
    stdin: { contents: entry, resolveDir: KIT, loader: 'tsx' },
    format: 'cjs',
    platform: 'node',
    plugins: plugins || [],
  });
  const dir = mkdtempSync(join(tmpdir(), 'figma-kit-code-'));
  const file = join(dir, 'specs.cjs');
  writeFileSync(file, outputFiles[0].text);
  const Real = globalThis.Date;
  globalThis.Date = fixedDate(Real);
  try {
    return createRequire(file)(file);
  } finally {
    globalThis.Date = Real;
    rmSync(dir, { recursive: true });
  }
}
