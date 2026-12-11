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
  '/* @allxsmith/bestax-charts — AI agents: see https://bestax.io/llms.txt */';

/**
 * React, Recharts and bestax-bulma are the app's own copies (peers), and
 * d3-geo is a dependency the app's package manager installs.
 */
const external = id =>
  /^(react|react-dom|recharts|@allxsmith\/bestax-bulma|d3-geo)(\/|$)/.test(id);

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
          // One file per module, so an app's bundler keeps only the charts
          // it imports, and each module can say where it runs.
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
          exclude: ['**/__tests__/**/*', '**/*.test.tsx', '**/*.stories.tsx'],
        }),
        isVisualizerEnabled &&
          visualizer({
            filename: 'dist/stats.html',
            title: 'Bundle Stats - @allxsmith/bestax-charts',
            sourcemap: true,
            gzipSize: true,
          }),
      ].filter(Boolean),
      external,
    },
  ];
};
