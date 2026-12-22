/**
 * The bestax packages beside the library that a live example can use by
 * name: the charts, the AI kit and the forms package. Each publishes on its own, so a sandbox
 * installs one only for an example that imports from it, along with `peers`,
 * the peers it needs that the create-bestax template does not already have.
 *
 * `stylesheets` lists the stylesheets a package exports, by the path it
 * exports each under, its plain build first, each the file of that name under
 * its `dist/`. A sandbox imports the ones an example imports itself, as an
 * app would, and the plain one for an example that draws with it without
 * importing any: one that uses an export `needsNoStylesheet` doesn't list
 * (`packageSheetsFor`).
 *
 * `peerNames` lists names from one of those peers that the live scope holds
 * bare as well, for an example to use as an app does once it imports them
 * from the peer: the Recharts elements a chart takes as `children`, such as a
 * `ReferenceLine` or a `Brush`, zod's `z`, which the forms examples write
 * their schemas with, and the React Hook Form hooks a form is read with from
 * inside (`useWatch`, `useFieldArray`). The scope takes those names rather than the
 * whole module, since Recharts' chart names are the charts' own (`LineChart`)
 * and its `Cell` and `Tooltip` are the library's, and `scope.js` stops the
 * build on a name two sources give (`exportClashes`). A sandbox writes them
 * as imports from the peer and installs the package that names it, which
 * brings the peer along.
 *
 * Pure, with no imports. The live scope (`scope.js`), the sandbox opener
 * (`open.js`, which hands it to the builders in `projects.mjs`),
 * `docusaurus.config.js` and the fence type-check
 * (`scripts/docs-fence-types.test.mjs`) all read it, so a package added here
 * reaches each of them, and `scope.js` stops the build if it does not import
 * one listed here.
 */
export const EXTRA_PACKAGES = [
  {
    name: '@allxsmith/bestax-charts',
    dir: 'bestax-charts',
    // Recharts, and the react-is Recharts reads React's elements through.
    peers: ['recharts', 'react-is'],
    peerNames: {
      recharts: [
        'Area',
        'Bar',
        'Brush',
        'Customized',
        'Label',
        'LabelList',
        'Line',
        'ReferenceArea',
        'ReferenceDot',
        'ReferenceLine',
        'Scatter',
      ],
    },
  },
  {
    name: '@allxsmith/bestax-ai',
    dir: 'bestax-ai',
    peers: [],
    stylesheets: ['bestax-ai.css', 'versions/bestax-ai-prefixed.css'],
    // The exports that draw nothing from the kit's stylesheet: `Markdown`,
    // which keeps its two rules inline, and the hooks and adapters, which
    // draw nothing at all. Every other export draws with it, and reached npm
    // in a release that has it, so a sandbox that imports it for an example
    // that uses one never names a file its release lacks. One left off this
    // list only costs an example an import it doesn't need.
    needsNoStylesheet: [
      'ANTHROPIC_BLOCK',
      'ChatError',
      'Markdown',
      'aiSdkAdapter',
      'anthropicAdapter',
      'createScriptedResponse',
      'openAIAdapter',
      'scriptedAdapter',
      'sseAdapter',
      'textAdapter',
      'useChat',
      'useConvos',
    ],
  },
  {
    name: '@allxsmith/bestax-forms',
    dir: 'bestax-forms',
    // React Hook Form, which the package takes as a peer, and zod, which it
    // doesn't depend on and every example writes its schema with.
    peers: ['react-hook-form', 'zod'],
    peerNames: {
      zod: ['z'],
      // The hooks an example reads its form with. The package re-exports
      // none of them, so an app imports them from React Hook Form.
      'react-hook-form': [
        'useFieldArray',
        'useFormContext',
        'useFormState',
        'useWatch',
      ],
    },
  },
];

/**
 * Each name more than one package exports, with the packages that do. The
 * live scope holds every package's exports under their bare names, so such a
 * name would reach an example as one package's only, and its sandbox could
 * import it from either.
 *
 * @param {Record<string, string[]>} namesByPackage Each package's export
 *   names, by package name.
 * @returns {string[]} One `Name (first, second)` entry per clash, empty when
 *   none.
 */
export function exportClashes(namesByPackage) {
  const owners = new Map();
  for (const [pkg, names] of Object.entries(namesByPackage)) {
    for (const name of names) {
      owners.set(name, [...(owners.get(name) ?? []), pkg]);
    }
  }
  return [...owners]
    .filter(([, pkgs]) => pkgs.length > 1)
    .map(([name, pkgs]) => `${name} (${pkgs.join(', ')})`);
}

/**
 * The names the live scope holds from each peer, by peer, from every
 * package's `peerNames`, once each where two packages name one peer.
 *
 * @param {{ peerNames?: Record<string, string[]> }[]} [packages]
 * @returns {Record<string, string[]>}
 */
export function peerScopeNames(packages = EXTRA_PACKAGES) {
  const byPeer = {};
  for (const { peerNames = {} } of packages) {
    for (const [peer, names] of Object.entries(peerNames)) {
      byPeer[peer] = [...new Set([...(byPeer[peer] ?? []), ...names])];
    }
  }
  return byPeer;
}

/**
 * The packages a sandbox installs for an example that imports from
 * `sources`: each package it imports from, and each package whose
 * `peerNames` give a peer it imports from, since that peer comes with it.
 *
 * @template {{ name: string, peerNames?: Record<string, string[]> }} T
 * @param {string[]} sources The modules the example imports from.
 * @param {T[]} [packages]
 * @returns {T[]}
 */
export function packagesFor(sources, packages = EXTRA_PACKAGES) {
  return packages.filter(({ name, peerNames = {} }) =>
    sources.some(
      source =>
        source === name ||
        Object.prototype.hasOwnProperty.call(peerNames, source)
    )
  );
}

/**
 * A stylesheet of a package beside the library, by the package's name and
 * the path it exports the sheet under.
 *
 * @typedef {object} PackageSheet
 * @property {string} name
 * @property {string} sheet
 */

/**
 * The stylesheets of the packages beside the library that a sandbox imports
 * for an example, in the order of `packages`: each package's stylesheets the
 * example imports itself, such as its prefixed build, as an app with the
 * example would, and otherwise its plain one when the example uses one of its
 * exports beyond those `needsNoStylesheet` lists.
 *
 * @param {Record<string, string[]>} packageImports The names the example
 *   imports from each package (`packageImports` from `toExampleModule`).
 * @param {string[]} [stylesheets] The stylesheets the example imports
 *   (`importedStylesheets` in moduleLines.mjs).
 * @param {{ name: string, stylesheets?: string[], needsNoStylesheet?: string[] }[]} [packages]
 * @returns {PackageSheet[]}
 */
export function packageSheetsFor(
  packageImports,
  stylesheets = [],
  packages = EXTRA_PACKAGES
) {
  return packages.flatMap(
    ({ name, stylesheets: sheets = [], needsNoStylesheet = [] }) => {
      const own = sheets.filter(sheet =>
        stylesheets.includes(`${name}/${sheet}`)
      );
      const draws = (packageImports[name] ?? []).some(
        used => !needsNoStylesheet.includes(used)
      );
      const loaded = own.length > 0 || !draws ? own : sheets.slice(0, 1);
      return loaded.map(sheet => ({ name, sheet }));
    }
  );
}
