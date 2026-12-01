/**
 * The packages the API reference documents, each with the directory its
 * source lives in and the name it publishes under.
 *
 * Each package's `src/index.ts` is its public barrel, and the folder a module
 * sits in under `src/` is the category its page sits in under
 * `docs/docs/api/`, so `bestax-charts/src/charts/BarChart.tsx` is documented
 * by `docs/docs/api/charts/barchart.md`. A page's import line names the
 * package its component comes from.
 *
 * The library comes first, and a package builds only on the ones listed
 * before it, as the charts take their helper props from the library. A reader
 * that looks a name up across packages searches the package itself before
 * the ones it builds on, so a declaration of its own wins.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const REPO = join(import.meta.dirname, '..', '..');

export const API_PACKAGES = [
  { dir: 'bulma-ui', name: '@allxsmith/bestax-bulma' },
  { dir: 'bestax-charts', name: '@allxsmith/bestax-charts' },
];

/**
 * The library, `@allxsmith/bestax-bulma`. A reader that serves the library
 * alone, as the ESLint plugin's metadata does, defaults to it.
 */
export const LIBRARY = API_PACKAGES[0];

/** The absolute path of a package's barrel, with forward slashes. */
export function barrelPath(pkg) {
  return join(REPO, pkg.dir, 'src', 'index.ts').replace(/\\/g, '/');
}

/** A package's barrel source. */
export function readBarrel(pkg) {
  return readFile(barrelPath(pkg), 'utf8');
}

/** The package whose source `file` is part of, or null. */
export function packageOfFile(file) {
  const path = String(file).replace(/\\/g, '/');
  return API_PACKAGES.find(pkg => path.includes(`/${pkg.dir}/src/`)) ?? null;
}

/**
 * The packages whose declarations `pkg`'s tables may name, in the order a
 * lookup searches them: `pkg` itself, then the packages it builds on,
 * nearest first.
 */
export function packageScope(pkg) {
  const at = API_PACKAGES.indexOf(pkg);
  if (at < 0) throw new Error(`${pkg?.dir} is not in API_PACKAGES`);
  return [pkg, ...API_PACKAGES.slice(0, at).reverse()];
}
