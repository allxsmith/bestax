/**
 * Holds bestax-ai's build to its no-dependencies rule: an import of anything
 * but its peers fails the build rather than shipping.
 *
 * Its rollup config has no resolver plugin, so Rollup leaves a bare import it
 * cannot resolve in the output and only warns. The config's `onwarn` turns
 * that warning into an error. These run Rollup itself, with the config's own
 * `external` and `onwarn`, over a module that imports what the package may
 * and one that imports a third-party package.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';
import assert from 'node:assert/strict';

const PACKAGE = fileURLToPath(new URL('../bestax-ai/', import.meta.url));
const { rollup } = createRequire(join(PACKAGE, 'package.json'))('rollup');
const { default: configs } = await import('../bestax-ai/rollup.config.js');
const [{ external, onwarn }] = configs();

/**
 * Rollup's bundle of one module, with the package's external and onwarn. The
 * module's folder goes once Rollup has read it: generating from the bundle
 * reads no file.
 */
async function bundle(source) {
  const dir = await mkdtemp(join(tmpdir(), 'bestax-ai-build-'));
  try {
    const input = join(dir, 'index.js');
    await writeFile(input, source);
    return await rollup({ input, external, onwarn });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('the peers and their subpaths stay imports', async () => {
  const built = await bundle(
    [
      "export { jsx } from 'react/jsx-runtime';",
      "export { useState } from 'react';",
      "export { createRoot } from 'react-dom/client';",
      "export { Button } from '@allxsmith/bestax-bulma';",
    ].join('\n')
  );
  const { output } = await built.generate({ format: 'es' });
  assert.deepEqual(output[0].imports.sort(), [
    '@allxsmith/bestax-bulma',
    'react',
    'react-dom/client',
    'react/jsx-runtime',
  ]);
});

test('any other import fails the build', async () => {
  await assert.rejects(
    bundle("export { default } from 'left-pad';"),
    /"left-pad" is imported by .* would ship as a dependency it does not declare/
  );
  // A name that only starts like a peer is not one.
  await assert.rejects(
    bundle("export { default } from 'react-markdown';"),
    /"react-markdown" is imported/
  );
});

test('other warnings still reach Rollup', () => {
  const seen = [];
  onwarn({ code: 'EMPTY_BUNDLE', message: 'empty' }, w => seen.push(w.code));
  assert.deepEqual(seen, ['EMPTY_BUNDLE']);
});
