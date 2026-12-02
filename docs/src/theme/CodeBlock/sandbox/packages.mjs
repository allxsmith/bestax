/**
 * The bestax packages beside the library that a live example can use by
 * name: the charts and the AI kit. Each publishes on its own, so a sandbox
 * installs one only for an example that imports from it, along with `peers`,
 * the peers it needs that the create-bestax template does not already have.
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
