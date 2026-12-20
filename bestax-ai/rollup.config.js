import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import typescript from '@rollup/plugin-typescript';
import { visualizer } from 'rollup-plugin-visualizer';
// bulma-ui's build solved the same problems first, so this one reuses its
// answers rather than keeping copies: the `.js` extensions on the emitted
// declarations with their CommonJS mirror in `dist/types-cjs`, which modules
// get `'use client'`, and how a stylesheet is built from its Sass. Its
// rollup.config.js says why each is needed.
import {
  declarationExtensions,
  runsOnClient,
  stylesheetBuild,
} from '../bulma-ui/rollup.config.js';

const PACKAGE = dirname(fileURLToPath(import.meta.url));

/**
 * The kit's stylesheets: each Sass entry point under `src/scss`, by the file
 * it builds under `dist`, which the exports map in package.json names.
 */
export const STYLESHEETS = {
  'bestax-ai.scss': 'bestax-ai.css',
  'versions/bestax-ai-prefixed.scss': 'versions/bestax-ai-prefixed.css',
};

/** How a partial here names bestax-bulma's Sass: its `./scss` exports. */
const LIBRARY_SCSS = '@allxsmith/bestax-bulma/scss';

/** Resolves bestax-bulma's paths as this package, which takes it as a peer. */
const requireHere = createRequire(join(PACKAGE, 'package.json'));

/**
 * bestax-bulma's folder and its exports map. The map doesn't export
 * package.json, so the folder is found above a file it does export.
 */
const libraryManifest = () => {
  let dir = dirname(requireHere.resolve(LIBRARY_SCSS));
  while (!existsSync(join(dir, 'package.json'))) {
    if (dirname(dir) === dir) {
      throw new Error(`No package.json above ${LIBRARY_SCSS}'s file.`);
    }
    dir = dirname(dir);
  }
  return {
    dir,
    ...JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')),
  };
};

/**
 * Loads bestax-bulma's Sass for a partial that names it by a path its exports
 * map gives it, such as `@allxsmith/bestax-bulma/scss/mixins-only`, as an app's
 * Sass does. Sass on its own looks for that path on disk, where the file sits
 * under `src/scss` instead. A path the map names outright resolves through
 * it. A partial, which `./scss/*` names without Sass's `_` and extension,
 * becomes the path that pattern maps it to, and Sass finds the partial from
 * there. Anything else is Sass's to load. It takes the place of
 * rollup-plugin-scss's own importer, which reads an exports map but finds no
 * partial through one.
 *
 * @param {string} url
 * @returns {{ file: string } | null}
 */
export const libraryScss = url => {
  if (url !== LIBRARY_SCSS && !url.startsWith(`${LIBRARY_SCSS}/`)) {
    return null;
  }
  try {
    return { file: requireHere.resolve(url) };
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
  }
  const { dir, exports } = libraryManifest();
  const pattern = exports['./scss/*'].default;
  const path = url.slice(`${LIBRARY_SCSS}/`.length);
  return { file: join(dir, pattern.replaceAll('*', path)) };
};

/**
 * The stylesheet builds, from the Sass in `root`'s `src/scss` to its `dist`.
 * `root` is the package, unless a test builds a copy of the Sass. Bulma loads
 * from this package's own `node_modules`, where it's a dev dependency. A watch
 * rebuilds them when the kit's Sass or bestax-bulma's changes, since the
 * plugin doesn't follow `@use`.
 *
 * @param {string} [root]
 */
export const stylesheetBuilds = (root = PACKAGE) => {
  const scss = join(root, 'src', 'scss');
  return Object.entries(STYLESHEETS).map(([entry, sheet]) =>
    stylesheetBuild(join(scss, entry), join(root, 'dist', sheet), {
      includePaths: [scss, join(PACKAGE, 'node_modules')],
      importer: libraryScss,
      watch: [scss, dirname(requireHere.resolve(LIBRARY_SCSS))],
    })
  );
};

const banner =
  '/* @allxsmith/bestax-ai — AI agents: see https://bestax.io/llms.txt */';

/**
 * React, React DOM and bestax-bulma, with their subpaths such as
 * `react/jsx-runtime`, are the app's own copies (peers). The package has no
 * runtime dependencies of its own, and `src/__tests__/manifest.test.ts` keeps
 * the manifest from declaring one.
 */
const external = id =>
  /^(react|react-dom|@allxsmith\/bestax-bulma)(\/|$)/.test(id);

/**
 * With no resolver plugin, Rollup leaves any other bare import in the output
 * as an import and only warns, so a third-party import would ship as a
 * runtime dependency the manifest never declares. The build fails instead.
 */
const onwarn = (warning, warn) => {
  if (warning.code === 'UNRESOLVED_IMPORT') {
    throw new Error(
      `${warning.message} @allxsmith/bestax-ai imports nothing but its ` +
        'peers (react, react-dom and @allxsmith/bestax-bulma), so this ' +
        'import would ship as a dependency it does not declare.'
    );
  }
  warn(warning);
};

export default () => {
  // `--environment BUNDLE_STATS`, not bulma-ui's `--configPlugin` flag: a
  // config plugin makes rollup bundle this file into this directory first,
  // where the bulma-ui helpers above can't find bulma-ui's own plugins.
  const isVisualizerEnabled = process.env.BUNDLE_STATS === 'true';
  return [
    {
      input: 'src/index.ts',
      output: [
        {
          dir: 'dist',
          format: 'cjs',
          sourcemap: true,
          // `.cjs`: this package is `"type": "module"`, so Node would read a
          // `.js` file as ESM (#688).
          entryFileNames: 'index.cjs',
          chunkFileNames: '[name]-[hash].cjs',
          banner,
        },
        {
          dir: 'dist',
          format: 'esm',
          sourcemap: true,
          // One file per module, so an app's bundler keeps only the
          // components it imports, and each module can say where it runs.
          preserveModules: true,
          preserveModulesRoot: 'src',
          entryFileNames: chunk =>
            chunk.isEntry ? 'index.esm.js' : 'esm/[name].js',
          banner: chunk =>
            runsOnClient(chunk) ? `${banner}\n'use client';` : banner,
        },
      ],
      plugins: [
        declarationExtensions(),
        typescript({
          tsconfig: './tsconfig.json',
          declaration: true,
          declarationDir: 'dist/types',
          rootDir: 'src',
          // A test or story beside its module, as well as one in
          // `__tests__`, stays out of the build and the published types.
          exclude: [
            '**/__tests__/**/*',
            '**/*.test.{ts,tsx}',
            '**/*.stories.{ts,tsx}',
          ],
        }),
        isVisualizerEnabled &&
          visualizer({
            filename: 'dist/stats.html',
            title: 'Bundle Stats - @allxsmith/bestax-ai',
            sourcemap: true,
            gzipSize: true,
          }),
      ].filter(Boolean),
      external,
      onwarn,
    },
    ...stylesheetBuilds(),
  ];
};
