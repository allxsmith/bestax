import typescript from '@rollup/plugin-typescript';
import { visualizer } from 'rollup-plugin-visualizer';
// bulma-ui's build solved the same problems first, so this one reuses its
// answers rather than keeping copies: the `.js` extensions on the emitted
// declarations with their CommonJS mirror in `dist/types-cjs`, and which
// modules get `'use client'`. Its rollup.config.js says why each is needed.
import {
  declarationExtensions,
  runsOnClient,
} from '../bulma-ui/rollup.config.js';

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
  ];
};
