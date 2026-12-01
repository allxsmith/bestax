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
import { fileURLToPath } from 'node:url';

import {
  API_PACKAGES,
  LIBRARY,
  barrelPath,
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
