/**
 * The bestax packages beside the library that a live example can use by
 * name: the charts and the AI kit. Each publishes on its own, so a sandbox
 * installs one only for an example that imports from it, along with `peers`,
 * the peers it needs that the create-bestax template does not already have.
 *
 * `peerNames` lists names from one of those peers that the live scope holds
 * bare as well, for an example to use as an app does once it imports them
 * from the peer: the Recharts elements a chart takes as `children`, such as a
 * `ReferenceLine` or a `Brush`. The scope takes those names rather than the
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
  { name: '@allxsmith/bestax-ai', dir: 'bestax-ai', peers: [] },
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
