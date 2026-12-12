import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';
import { join, dirname } from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import type { RollupLog } from 'rollup'; // Import RollupLog type

const require = createRequire(import.meta.url);

/** The library's source entry, which its package name resolves to in here. */
const LIBRARY_SOURCE = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'src',
  'index.ts'
);

/**
 * This function is used to resolve the absolute path of a package.
 * It is needed in projects that use Yarn PnP or are set up within a monorepo.
 */
function getAbsolutePath(value: string): string {
  return dirname(require.resolve(join(value, 'package.json')));
}
const config: StorybookConfig = {
  stories: [
    '../src/**/*.mdx',
    '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    // The charts' and the AI kit's stories, in this Storybook beside the
    // library's. The story checks in src/__tests__ read these globs to find
    // the files.
    '../../bestax-charts/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    '../../bestax-ai/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
  ],

  staticDirs: [{ from: '../images', to: '/img' }],

  addons: [
    getAbsolutePath('@storybook/addon-onboarding'),
    getAbsolutePath('@storybook/addon-docs'),
    getAbsolutePath('@storybook/addon-a11y'),
  ],

  framework: {
    name: getAbsolutePath('@storybook/react-vite'),
    options: {},
  },

  // Keep react-docgen, Storybook 10's docgen, over Storybook 11's server-side
  // default, which documents this library worse: a component built with
  // `withSubComponents` loses its description, since its doc comment is on
  // the base component and not on the export, and each props table also
  // lists every inherited helper prop. `react-docgen` is a devDependency for
  // this. Storybook 12 removes the option, so the move to server docgen has
  // to come before that major.
  features: {
    docgenServer: false,
  },

  viteFinal: async config => {
    return mergeConfig(config, {
      resolve: {
        alias: [
          { find: '@allxsmith/bestax', replacement: '/src/index.ts' },
          // The charts and the AI kit import the library by its package
          // name, which would resolve to bulma-ui's build: a second copy of
          // every component and context beside the source the library's
          // stories use, and one that needs a build the Storybook job never
          // runs. The exact name only, so the package's stylesheet paths
          // resolve as they do.
          { find: /^@allxsmith\/bestax-bulma$/, replacement: LIBRARY_SOURCE },
        ],
        // The charts and the AI kit would resolve React from their own
        // package's dependencies. Deduped, their stories and the library's
        // share one copy, as hooks need.
        dedupe: ['react', 'react-dom'],
      },
      build: {
        rollupOptions: {
          onwarn(warning: RollupLog, warn: (warning: RollupLog) => void) {
            if (
              warning.message.includes('Use of eval') &&
              warning.message.includes('storybook') &&
              warning.message.includes('runtime.js')
            ) {
              return; // Suppress the eval warning from Storybook's runtime.js
            }
            warn(warning); // Pass through other warnings
          },
        },
      },
    });
  },
  // The sidebar's order. Storybook 11 reads it here, not from the preview's
  // `parameters.options.storySort`.
  storySorts: [
    {
      order: [
        'Quick Start',
        'Elements',
        'Components',
        // bestax-charts' and bestax-ai's stories, loaded beside the
        // library's by `stories` above.
        'Charts',
        'AI',
        'Form',
        'Columns',
        'Grid',
        'Layout',
        'Helpers',
        'Skills',
        // The Skills section opens on its Overview, then lists the
        // skills in the default order.
        ['Overview', '*'],
      ],
    },
  ],
};
export default config;
