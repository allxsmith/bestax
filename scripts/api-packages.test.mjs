/**
 * Holds scripts/lib/api-packages.mjs, the list of packages the API reference
 * documents, to the tree: each entry names a real package by its published
 * name, the library first, and the lookups the extractor scopes its readers
 * with answer for every one of them.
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

test('each package is a real one, under the name it publishes', async () => {
  assert.equal(LIBRARY, API_PACKAGES[0]);
  assert.equal(LIBRARY.name, '@allxsmith/bestax-bulma');
  for (const pkg of API_PACKAGES) {
    const manifest = JSON.parse(
      await readFile(repo(`${pkg.dir}/package.json`), 'utf8')
    );
    assert.equal(manifest.name, pkg.name, pkg.dir);
    assert.match(barrelPath(pkg), new RegExp(`/${pkg.dir}/src/index\\.ts$`));
    assert.match(await readBarrel(pkg), /^export /m, `${pkg.dir} barrel`);
  }
});

test("a file's package is the one whose source holds it", () => {
  const charts = API_PACKAGES.find(p => p.dir === 'bestax-charts');
  assert.equal(packageOfFile('/r/bulma-ui/src/elements/Button.tsx'), LIBRARY);
  assert.equal(packageOfFile('C:\\r\\bestax-charts\\src\\types.ts'), charts);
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
  assert.deepEqual(packageScope(LIBRARY), [LIBRARY]);
  assert.deepEqual(packageScope(charts), [charts, LIBRARY]);
  assert.throws(
    () => packageScope({ dir: 'nowhere', name: 'x' }),
    /nowhere is not in API_PACKAGES/
  );
});
