import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';
import { join, dirname } from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import type { RollupLog } from 'rollup'; // Import RollupLog type

const require = createRequire(import.meta.url);

/** This folder, `.storybook`. */
const CONFIG_DIR = dirname(fileURLToPath(import.meta.url));

/** The library's source entry, which its package name resolves to in here. */
const LIBRARY_SOURCE = join(CONFIG_DIR, '..', 'src', 'index.ts');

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
    // The charts', the AI kit's and the forms package's stories, in this
    // Storybook beside the library's. The story checks in src/__tests__ read
    // these globs to find the files.
    '../../bestax-charts/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    '../../bestax-ai/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    '../../bestax-forms/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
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

  // The docs pages read Storybook's server-side docgen as `docgen.mjs`
  // adjusts it for this library, which its own comment lists. It goes after
  // React's provider, so it wraps React's.
  experimental_docgenProvider: async (existing = []) => [
    ...existing,
    { moduleSpecifier: join(CONFIG_DIR, 'docgen.mjs') },
  ],

  viteFinal: async config => {
    return mergeConfig(config, {
      resolve: {
        alias: [
          { find: '@allxsmith/bestax', replacement: '/src/index.ts' },
          // The charts, the AI kit and the forms package import the library
          // by its package name, which would resolve to bulma-ui's build: a second copy of
          // every component and context beside the source the library's
          // stories use, and one that needs a build the Storybook job never
          // runs. The exact name only, so the package's stylesheet paths
          // resolve as they do.
          { find: /^@allxsmith\/bestax-bulma$/, replacement: LIBRARY_SOURCE },
        ],
        // The charts, the AI kit and the forms package would resolve React
        // from their own package's dependencies. Deduped, their stories and
        // the library's share one copy, as hooks need.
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
        // bestax-charts', bestax-ai's and bestax-forms' stories, loaded
        // beside the library's by `stories` above.
        'Charts',
        'AI',
        'Form',
        'Forms',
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
