import typescript from '@rollup/plugin-typescript';
import { visualizer } from 'rollup-plugin-visualizer';
// bulma-ui's build solved the same problems first, so this one reuses its
// answers rather than keeping copies: the `.js` extensions on the emitted
// declarations with their CommonJS mirror in `dist/types-cjs`. Its
// rollup.config.js says why that is needed.
import { declarationExtensions } from '../bulma-ui/rollup.config.js';

const banner =
  '/* @allxsmith/bestax-forms — AI agents: see https://bestax.io/llms.txt */';

/**
 * React, React Hook Form and bestax-bulma are the app's own copies (peers),
 * and the resolver and the Standard Schema types are dependencies the app's
 * package manager installs.
 */
export const external = id =>
  /^(react|react-dom|react-hook-form|@allxsmith\/bestax-bulma|@hookform\/resolvers|@standard-schema\/spec)(\/|$)/.test(
    id
  );

/**
 * With no resolver plugin, Rollup leaves any other bare import in the output
 * as an import and only warns, so it would ship as a dependency the manifest
 * never declares. The build fails instead.
 */
export const onwarn = (warning, warn) => {
  if (warning.code === 'UNRESOLVED_IMPORT') {
    throw new Error(
      `${warning.message} @allxsmith/bestax-forms imports nothing but its ` +
        'peers and its declared dependencies, so this import would ship ' +
        'as a dependency it does not declare.'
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
          // One file per module, so an app's bundler keeps only what it
          // imports, and each module can say where it runs.
          preserveModules: true,
          preserveModulesRoot: 'src',
          entryFileNames: chunk =>
            chunk.isEntry ? 'index.esm.js' : 'esm/[name].js',
          // Every module here is a hook or a component that reads a form's
          // state or context, so each one is a client module, and a Server
          // Component can import any of them through the entry, which only
          // re-exports. bulma-ui's `runsOnClient` decides by a module's
          // imports of React, which would miss one that only calls another
          // module's hook, as FormField does.
          banner: chunk =>
            chunk.isEntry ? banner : `${banner}\n'use client';`,
        },
      ],
      plugins: [
        declarationExtensions(),
        typescript({
          tsconfig: './tsconfig.json',
          declaration: true,
          declarationDir: 'dist/types',
          rootDir: 'src',
          exclude: [
            '**/__tests__/**/*',
            '**/*.test.{ts,tsx}',
            '**/*.stories.{ts,tsx}',
          ],
        }),
        isVisualizerEnabled &&
          visualizer({
            filename: 'dist/stats.html',
            title: 'Bundle Stats - @allxsmith/bestax-forms',
            sourcemap: true,
            gzipSize: true,
          }),
      ].filter(Boolean),
      external,
      onwarn,
    },
  ];
};
