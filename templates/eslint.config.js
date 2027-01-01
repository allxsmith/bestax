/**
 * Lint for the code templates ship (templates/CLAUDE.md), run by the root
 * `pnpm lint`: each template's `src/` and its tests, each block's and
 * scene's `src/`, its preview and its tests, and the base's preview shells. A block's `root/`
 * holds config, like a template's top, and is left out with it.
 *
 * ESLint reads the config nearest each file, so this one, not the root's,
 * covers everything under templates/. It is the root config plus the bestax
 * plugin's `recommended` rules and `no-bulma-component-class` at error: a
 * template is the bestax version of a Bulma page, so a raw Bulma component
 * class left in one is a port that stopped short. The same lookup is why a
 * template folder carries no eslint.config.js of its own, which
 * scripts/templates.test.mjs checks.
 *
 * The plugin comes from its build, the way `scripts/eslint-plugin-docs.test.mjs`
 * loads it, so linting a template needs that build first. ESLint loads this
 * file whenever the lint walks templates/, even with no template in it.
 */
import { existsSync } from 'node:fs';
import root from '../eslint.config.js';

const PLUGIN = new URL('../eslint-plugin/dist/index.js', import.meta.url);
if (!existsSync(PLUGIN)) {
  throw new Error(
    'eslint-plugin/dist is absent, so the templates cannot be linted with ' +
      'the bestax rules. Build first ' +
      '(`pnpm exec turbo run build --filter=@allxsmith/eslint-plugin-bestax`), ' +
      'or run `pnpm all`.'
  );
}
const { default: bestax } = await import(PLUGIN.href);

const SOURCES = [
  '*/{src,test}/**/*.{ts,tsx}',
  '_blocks/*/{src,preview,test}/**/*.{ts,tsx}',
  '_scenes/*/{src,preview,test}/**/*.{ts,tsx}',
  '_base/preview/**/*.{ts,tsx}',
  '_base/scene-preview/**/*.{ts,tsx}',
];

/** A path from the host's root, `/team`, and not `//host`, in a selector's regex. */
const ROOTED = String.raw`/^\u002F(?!\u002F)/`;

/**
 * What ties a template to the root of its host. Vite's `base` serves one from
 * a folder, as the live demos will be and a reader's own site may be, and the
 * router adds that folder to the paths it's given. These are the ones it
 * never sees, which would open the host's root instead.
 */
const ROOT_ONLY = [
  ...['Literal', 'JSXExpressionContainer > Literal'].map(node => ({
    selector: `JSXAttribute[name.name=/^(href|src|poster)$/] > ${node}[value=${ROOTED}]`,
    message:
      'This opens the root of the host, not the folder the app is in. Use a router Link, useHref(path), or `${import.meta.env.BASE_URL}file.svg` for a file in public/.',
  })),
  {
    selector: `JSXAttribute[name.name=/^(href|src|poster)$/] > JSXExpressionContainer > TemplateLiteral[quasis.0.value.raw=${ROOTED}]`,
    message:
      'This opens the root of the host, not the folder the app is in. Use a router Link or useHref(path).',
  },
  {
    selector: `Property[key.name='src'] > Literal[value=${ROOTED}]`,
    message:
      'A file in public/ is under the folder the app is in: `${import.meta.env.BASE_URL}file.svg`.',
  },
  {
    selector: `TemplateLiteral[expressions.0.property.name='origin'][quasis.1.value.raw=${ROOTED}]`,
    message:
      "The origin leaves out the folder the app is in. Use new URL(useHref(path), window.location.href).href, or the auth kit's wholeAddress(path).",
  },
  {
    selector: `NewExpression[callee.name='URL'] > Literal[value=${ROOTED}]`,
    message:
      'This is an address at the root of the host, not in the folder the app is in. Resolve useHref(path) instead.',
  },
  {
    selector: `BinaryExpression[left.property.name='pathname'][left.object.property.name='location'] > Literal[value=${ROOTED}]`,
    message:
      "The router's and the window's location hold the whole address, with the folder the app is in. Compare it with useHref(path).",
  },
  {
    selector:
      "CallExpression[callee.name='createBrowserRouter']:not(:has(Property[key.name='basename']))",
    message:
      'Give the router the folder the app is served from: createBrowserRouter(routes, { basename: import.meta.env.BASE_URL }).',
  },
];

export default [
  ...root,
  // A template's own config files are not linted, only what it ships in src/
  // and its tests, and the same for each part and the base.
  {
    ignores: [
      '*/*',
      '!*/src',
      '!*/test',
      '!_blocks/*',
      '!_scenes/*',
      '!_base/preview',
      '!_base/scene-preview',
      '_blocks/*/root',
      '_scenes/*/root',
    ],
  },
  { ...bestax.configs.recommended, files: SOURCES },
  {
    files: SOURCES,
    languageOptions: {
      // The root config's typed-lint program does not hold these files, and
      // no rule that reaches them reads types.
      parserOptions: { project: null },
    },
    rules: {
      '@allxsmith/bestax/no-bulma-component-class': 'error',
      'no-restricted-syntax': ['error', ...ROOT_ONLY],
    },
  },
];
