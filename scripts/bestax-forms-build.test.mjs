/**
 * Holds bestax-forms' build to its dependency rules: an import of anything
 * but its peers and its declared dependencies fails the build rather than
 * shipping, and every module but the entry is a client module.
 *
 * Its rollup config has no resolver plugin, so Rollup leaves a bare import it
 * cannot resolve in the output and only warns. The config's `onwarn` turns
 * that warning into an error. These run Rollup itself, with the config's own
 * `external` and `onwarn`, over a module that imports what the package may
 * and one that imports a third-party package. It follows
 * bestax-ai-build.test.mjs, which holds the AI kit's build the same way.
 */
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';
import assert from 'node:assert/strict';

const PACKAGE = fileURLToPath(new URL('../bestax-forms/', import.meta.url));
const { rollup } = createRequire(join(PACKAGE, 'package.json'))('rollup');
const { default: configs } = await import('../bestax-forms/rollup.config.js');
const [{ external, onwarn, output }] = configs();
const manifest = JSON.parse(
  await readFile(join(PACKAGE, 'package.json'), 'utf8')
);

/**
 * Rollup's bundle of one module, with the package's external and onwarn. The
 * module's folder goes once Rollup has read it: generating from the bundle
 * reads no file.
 */
async function bundle(source) {
  const dir = await mkdtemp(join(tmpdir(), 'bestax-forms-build-'));
  try {
    const input = join(dir, 'index.js');
    await writeFile(input, source);
    return await rollup({ input, external, onwarn });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('the peers, the dependencies and their subpaths stay imports', async () => {
  const built = await bundle(
    [
      "export { jsx } from 'react/jsx-runtime';",
      "export { useState } from 'react';",
      "export { createRoot } from 'react-dom/client';",
      "export { Button } from '@allxsmith/bestax-bulma';",
      "export { useController } from 'react-hook-form';",
      "export { standardSchemaResolver } from '@hookform/resolvers/standard-schema';",
    ].join('\n')
  );
  const { output: chunks } = await built.generate({ format: 'es' });
  assert.deepEqual(chunks[0].imports.sort(), [
    '@allxsmith/bestax-bulma',
    '@hookform/resolvers/standard-schema',
    'react',
    'react-dom/client',
    'react-hook-form',
    'react/jsx-runtime',
  ]);
});

test('what the build leaves as an import is what the manifest declares', () => {
  const declared = [
    ...Object.keys(manifest.peerDependencies),
    ...Object.keys(manifest.dependencies),
  ];
  for (const name of declared) {
    assert.ok(external(name), `${name} is declared, so it stays an import`);
    assert.ok(external(`${name}/sub/path`), `${name}'s subpaths do too`);
  }
});

test('any other import fails the build', async () => {
  await assert.rejects(
    bundle("export { default } from 'left-pad';"),
    /"left-pad" is imported by .* would ship as a dependency it does not declare/
  );
  // A validator is the app's choice, so the package itself imports none.
  await assert.rejects(bundle("export { z } from 'zod';"), /"zod" is imported/);
  // A name that only starts like a peer is not one.
  await assert.rejects(
    bundle("export { default } from 'react-hook-form-persist';"),
    /"react-hook-form-persist" is imported/
  );
});

test('other warnings still reach Rollup', () => {
  const seen = [];
  onwarn({ code: 'EMPTY_BUNDLE', message: 'empty' }, w => seen.push(w.code));
  assert.deepEqual(seen, ['EMPTY_BUNDLE']);
});

test("every ES module but the entry is marked 'use client'", () => {
  const esm = output.find(o => o.format === 'esm');
  assert.match(esm.banner({ isEntry: false }), /\n'use client';$/);
  // The entry only re-exports, so a Server Component can import through it.
  assert.doesNotMatch(esm.banner({ isEntry: true }), /use client/);
  // One file per module is what lets each carry the directive.
  assert.equal(esm.preserveModules, true);
});
