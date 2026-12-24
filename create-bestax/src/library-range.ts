import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { FORMS_PACKAGE } from './constants.js';

/** The library every template is built on. */
export const LIBRARY = '@allxsmith/bestax-bulma';

const WORKSPACE = 'workspace:';

// dist/ and src/ both sit directly under the package root.
const PACKAGE_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);

interface Manifest {
  version: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

function readManifest(dir: string): Manifest {
  return JSON.parse(
    readFileSync(path.join(dir, 'package.json'), 'utf8')
  ) as Manifest;
}

/**
 * The range a scaffolded app gives @allxsmith/bestax-bulma: the one this
 * CLI's own manifest declares, so the app is floored at the release the CLI
 * was built with (#1240). The manifest spells it `workspace:^`, which
 * `pnpm publish` rewrites to a caret on the library's version in the checkout
 * it packs, and CI releases bulma-ui first in the same job. A published CLI
 * therefore reads a plain range, the one `npm create bestax` installed the
 * library from beside it. Run from this repo, the protocol is still there,
 * and it is resolved the way `pnpm publish` resolves it, from the version of
 * the library the workspace links, so a scaffold made with a checkout's build
 * gets that checkout's release.
 */
export function libraryRange(packageRoot: string = PACKAGE_ROOT): string {
  return declaredRange(packageRoot, 'dependencies', LIBRARY);
}

/**
 * The range a scaffold made with `--forms` gives @allxsmith/bestax-forms,
 * read the way the library's is, but from this manifest's devDependencies.
 * The scaffolder doesn't need the forms package to run, so `npm create
 * bestax` doesn't install it, and `pnpm publish` rewrites a `workspace:`
 * devDependency all the same. The app is floored at the forms release the
 * checkout held when the CLI was packed.
 */
export function formsRange(packageRoot: string = PACKAGE_ROOT): string {
  return declaredRange(packageRoot, 'devDependencies', FORMS_PACKAGE);
}

function declaredRange(
  packageRoot: string,
  section: 'dependencies' | 'devDependencies',
  name: string
): string {
  const declared = readManifest(packageRoot)[section]?.[name];
  if (declared === undefined) {
    throw new Error(
      `${path.join(packageRoot, 'package.json')} declares no ${name} ${
        section === 'dependencies' ? 'dependency' : 'devDependency'
      }.`
    );
  }
  if (!declared.startsWith(WORKSPACE)) return declared;

  const { version } = readManifest(
    path.join(packageRoot, 'node_modules', name)
  );
  // What pnpm publish writes for each form: `*` the version itself, `^` and
  // `~` that operator on it, and a range as written.
  const spec = declared.slice(WORKSPACE.length);
  if (spec === '*') return version;
  if (spec === '^' || spec === '~') return `${spec}${version}`;
  return spec;
}
