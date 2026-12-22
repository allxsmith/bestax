/**
 * The packages the API reference documents, each with the directory its
 * source lives in, the name it publishes under, and the directories of the
 * packages here it builds on.
 *
 * Each package's `src/index.ts` is its public barrel, and the folder a module
 * sits in under `src/` is the category its page sits in under
 * `docs/docs/api/`, so `bestax-charts/src/charts/BarChart.tsx` is documented
 * by `docs/docs/api/charts/barchart.md`. A page's import line names the
 * package its component comes from.
 *
 * The library comes first, and a package builds only on ones listed before
 * it, the ones its `buildsOn` names: the charts, the AI kit and the forms
 * package take their helper props from the library, and none builds on
 * another. A reader
 * that looks a name up across packages searches the package itself before
 * the ones it builds on, so a declaration of its own wins, and never searches
 * a package its code cannot import from.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const REPO = join(import.meta.dirname, '..', '..');

export const API_PACKAGES = [
  { dir: 'bulma-ui', name: '@allxsmith/bestax-bulma', buildsOn: [] },
  {
    dir: 'bestax-charts',
    name: '@allxsmith/bestax-charts',
    buildsOn: ['bulma-ui'],
  },
  { dir: 'bestax-ai', name: '@allxsmith/bestax-ai', buildsOn: ['bulma-ui'] },
  {
    dir: 'bestax-forms',
    name: '@allxsmith/bestax-forms',
    buildsOn: ['bulma-ui'],
  },
];

/**
 * The library, `@allxsmith/bestax-bulma`. A reader that serves the library
 * alone defaults to it.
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
  const bases = API_PACKAGES.slice(0, at).filter(base =>
    pkg.buildsOn.includes(base.dir)
  );
  return [pkg, ...bases.reverse()];
}

const readManifest = async path => JSON.parse(await readFile(path, 'utf8'));

/** A manifest's peers less its optional ones, as [name, range] pairs. */
function requiredPeers(manifest) {
  const meta = manifest.peerDependenciesMeta ?? {};
  return Object.entries(manifest.peerDependencies ?? {}).filter(
    ([name]) => !meta[name]?.optional
  );
}

/**
 * The majors a range of caret arms takes, lowest first: `^18.0.0 || ^19.0.0`
 * is [18, 19]. Empty for a range of any other shape.
 */
function caretMajors(range) {
  const majors = String(range)
    .split('||')
    .map(arm => arm.trim().match(/^\^(\d+)\.\d+\.\d+$/)?.[1]);
  return majors.every(Boolean) ? majors.map(Number).sort((a, b) => a - b) : [];
}

/**
 * What an app that uses the library installs to use `pkg`, read from the
 * manifests: the package, then each peer it takes that such an app lacks,
 * with the range it takes it over, then each peer those take that the app
 * lacks too, with the peer that takes it. An app using the library has the
 * library and the library's own peers, so the charts come to
 * `@allxsmith/bestax-charts`, `recharts` and `react-is`: Recharts is a peer of
 * the charts, and `react-is` one of Recharts. The library itself comes to its
 * own name. Optional peers are left out.
 *
 * A peer's peer carries no range, since that would be read from the copy
 * installed here rather than from a manifest of ours, and change with it.
 * Where its peer takes it over the range it takes a package the app has,
 * `follows` names that package: Recharts takes `react-is` over the range it
 * takes `react`, so the `react-is` of the app's `react` major is one Recharts
 * takes. `majors` lists the majors of that package the app can have, from the
 * range `pkg` takes it over (or the library's), so a command can pin one: an
 * unpinned `react-is` is the newest, whose checks fail on an older React's
 * elements with no error at install. A peer's manifest is read from the
 * package's own `node_modules`, where its devDependencies install it.
 *
 * `needs` is the other side: each peer of the package that an app using the
 * library already has, with the range the package takes it over, such as the
 * release of the library the charts need at least.
 *
 * @param {object} pkg An API_PACKAGES entry.
 * @param {(path: string) => Promise<object>} [read] A manifest by its path, a
 *   seam for the tests.
 * @returns {Promise<{name: string, homepage?: string, install: Array<{name:
 *   string, range?: string, peerOf?: string, follows?: string, majors?:
 *   number[]}>, needs:
 *   Array<{name: string, range: string}>}>}
 */
export async function installOf(pkg, read = readManifest) {
  const manifest = dir => read(join(REPO, dir, 'package.json'));
  const libraryPeers = requiredPeers(await manifest(LIBRARY.dir));
  const has = [LIBRARY.name, ...libraryPeers.map(([name]) => name)];
  const own = await manifest(pkg.dir);
  // The range each package the app has is taken over, the package's own first.
  const taken = new Map([...libraryPeers, ...requiredPeers(own)]);
  const needs = requiredPeers(own)
    .filter(([name]) => has.includes(name))
    .map(([name, range]) => ({ name, range }));
  const peers = requiredPeers(own).filter(([name]) => !has.includes(name));
  const install = [
    { name: pkg.name },
    ...peers.map(([name, range]) => ({ name, range })),
  ];
  const named = new Set([...has, ...install.map(entry => entry.name)]);
  for (const [peer] of peers) {
    const where = join(pkg.dir, 'node_modules', peer);
    let theirs;
    try {
      theirs = requiredPeers(await manifest(where));
    } catch (err) {
      throw new Error(
        `${pkg.dir} takes ${peer} as a peer, and ${where}/package.json could ` +
          `not be read (${err.message}). Its own peers are what an app adds ` +
          `with it, so run \`pnpm install --frozen-lockfile\`, or give ` +
          `${pkg.dir} ${peer} as a devDependency too.`,
        { cause: err }
      );
    }
    const ranges = new Map(theirs);
    for (const [name, range] of theirs) {
      if (named.has(name)) continue;
      named.add(name);
      const follows = has.find(other => ranges.get(other) === range);
      const majors = follows ? caretMajors(taken.get(follows)) : [];
      install.push({
        name,
        peerOf: peer,
        ...(follows ? { follows } : {}),
        ...(majors.length ? { majors } : {}),
      });
    }
  }
  return {
    name: pkg.name,
    ...(own.homepage ? { homepage: own.homepage } : {}),
    install,
    needs,
  };
}
