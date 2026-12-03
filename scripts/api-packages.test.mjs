/**
 * Holds scripts/lib/api-packages.mjs, the list of packages the API reference
 * documents, to the tree: each entry names a real package by its published
 * name, the library first, each builds on the packages its manifest depends
 * on, and the lookups the extractor scopes its readers with answer for every
 * one of them.
 */
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  API_PACKAGES,
  LIBRARY,
  barrelPath,
  installOf,
  packageOfFile,
  packageScope,
  readBarrel,
} from './lib/api-packages.mjs';

const repo = rel => fileURLToPath(new URL(`../${rel}`, import.meta.url));

const manifestOf = async pkg =>
  JSON.parse(await readFile(repo(`${pkg.dir}/package.json`), 'utf8'));

test('each package is a real one, under the name it publishes', async () => {
  assert.equal(LIBRARY, API_PACKAGES[0]);
  assert.equal(LIBRARY.name, '@allxsmith/bestax-bulma');
  for (const pkg of API_PACKAGES) {
    assert.equal((await manifestOf(pkg)).name, pkg.name, pkg.dir);
    assert.match(barrelPath(pkg), new RegExp(`/${pkg.dir}/src/index\\.ts$`));
    // A barrel with nothing to export yet still says `export {}`, so it is a
    // module the checker can read.
    assert.match(await readBarrel(pkg), /^export /m, `${pkg.dir} barrel`);
  }
});

test('each package builds on the listed packages its manifest depends on', async () => {
  for (const [at, pkg] of API_PACKAGES.entries()) {
    const manifest = await manifestOf(pkg);
    const needs = new Set(
      Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies })
    );
    assert.deepEqual(
      pkg.buildsOn,
      API_PACKAGES.filter(other => other !== pkg && needs.has(other.name)).map(
        other => other.dir
      ),
      `${pkg.dir}'s buildsOn`
    );
    // A package builds only on packages listed before it.
    const before = API_PACKAGES.slice(0, at).map(other => other.dir);
    for (const dir of pkg.buildsOn) assert.ok(before.includes(dir), dir);
  }
});

test("a file's package is the one whose source holds it", () => {
  const charts = API_PACKAGES.find(p => p.dir === 'bestax-charts');
  const ai = API_PACKAGES.find(p => p.dir === 'bestax-ai');
  assert.equal(packageOfFile('/r/bulma-ui/src/elements/Button.tsx'), LIBRARY);
  assert.equal(packageOfFile('C:\\r\\bestax-charts\\src\\types.ts'), charts);
  assert.equal(packageOfFile('/r/bestax-ai/src/index.ts'), ai);
  // A build, a dependency and a fixture are no package's source.
  assert.equal(packageOfFile('/r/bulma-ui/dist/types/index.d.ts'), null);
  assert.equal(
    packageOfFile('/r/node_modules/recharts/types/index.d.ts'),
    null
  );
  assert.equal(packageOfFile('fixture.ts'), null);
});

test('a package looks names up in itself, then in what it builds on', () => {
  const charts = API_PACKAGES.find(p => p.dir === 'bestax-charts');
  const ai = API_PACKAGES.find(p => p.dir === 'bestax-ai');
  assert.deepEqual(packageScope(LIBRARY), [LIBRARY]);
  assert.deepEqual(packageScope(charts), [charts, LIBRARY]);
  // Listed after the charts, and never reading them: it does not build on
  // them, so a name of theirs is not one its code can mean.
  assert.deepEqual(packageScope(ai), [ai, LIBRARY]);
  assert.throws(
    () => packageScope({ dir: 'nowhere', name: 'x', buildsOn: [] }),
    /nowhere is not in API_PACKAGES/
  );
});

test('an app using the library adds a package with the peers it lacks (#2454)', async () => {
  // Keyed by the directory each manifest is read from, under the repo.
  const manifests = {
    'bulma-ui': {
      peerDependencies: {
        react: '^18 || ^19',
        'react-dom': '^18 || ^19',
        icons: '^1',
      },
      peerDependenciesMeta: { icons: { optional: true } },
    },
    pkg: {
      homepage: 'https://example.test/pkg',
      peerDependencies: {
        '@allxsmith/bestax-bulma': '^5.0.0',
        react: '^19.0.0 || ^18.0.0',
        chart: '^3.0.0',
        extra: '^1.0.0',
        opt: '*',
      },
      peerDependenciesMeta: { opt: { optional: true } },
    },
    'pkg/node_modules/chart': {
      peerDependencies: {
        react: '^16 || ^19',
        'react-is': '^16 || ^19',
        'react-dom': '^17 || ^18',
        'dom-is': '^17 || ^18',
        extra: '^1.0.0',
        bare: '^2.0.0',
        types: '*',
      },
      peerDependenciesMeta: { types: { optional: true } },
    },
    'pkg/node_modules/extra': {},
  };
  const read = async path => {
    const key = relative(repo(''), dirname(path)).split('\\').join('/');
    if (!Object.hasOwn(manifests, key)) throw new Error(`ENOENT ${key}`);
    return manifests[key];
  };
  const pkg = { dir: 'pkg', name: '@x/pkg', buildsOn: ['bulma-ui'] };
  assert.deepEqual(await installOf(pkg, read), {
    name: '@x/pkg',
    homepage: 'https://example.test/pkg',
    install: [
      { name: '@x/pkg' },
      { name: 'chart', range: '^3.0.0' },
      { name: 'extra', range: '^1.0.0' },
      // Taken over the range `chart` takes `react` at, so it follows `react`,
      // at the majors `pkg` takes `react` over, lowest first.
      {
        name: 'react-is',
        peerOf: 'chart',
        follows: 'react',
        majors: [18, 19],
      },
      // `pkg` takes no `react-dom`, so the library's range counts, and its
      // arms name no full version, so no major is read from it.
      { name: 'dom-is', peerOf: 'chart', follows: 'react-dom' },
      { name: 'bare', peerOf: 'chart' },
    ],
    needs: [
      { name: '@allxsmith/bestax-bulma', range: '^5.0.0' },
      { name: 'react', range: '^19.0.0 || ^18.0.0' },
    ],
  });
  // The library adds itself alone, and needs its own peers.
  assert.deepEqual(await installOf(LIBRARY, read), {
    name: LIBRARY.name,
    install: [{ name: LIBRARY.name }],
    needs: [
      { name: 'react', range: '^18 || ^19' },
      { name: 'react-dom', range: '^18 || ^19' },
    ],
  });
  // A peer that is not installed beside the package stops the build.
  delete manifests['pkg/node_modules/extra'];
  await assert.rejects(
    installOf(pkg, read),
    /pkg takes extra as a peer, and pkg\/node_modules\/extra\/package\.json could not be read/
  );
});

test('the charts come to the package, Recharts and react-is', async () => {
  const charts = API_PACKAGES.find(p => p.dir === 'bestax-charts');
  const { install } = await installOf(charts);
  assert.deepEqual(
    install.map(entry => entry.name),
    ['@allxsmith/bestax-charts', 'recharts', 'react-is']
  );
});
