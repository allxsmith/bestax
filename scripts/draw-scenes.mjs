#!/usr/bin/env node
/**
 * Draws the scene library's reference pictures and their records
 * (scripts/lib/template-scenes.mjs says what they are).
 *
 * Usage:
 *   pnpm draw:scenes [name...]
 *   node scripts/draw-scenes.mjs [name...]
 *
 * With no name it draws every scene in templates/_scenes. Each run writes a
 * scene's `test/<name>.svg`, a `test/<name>-<kind>.svg` for each other kind
 * of a scene with kinds, and its `image-provenance.json`, and the record
 * keeps the day each picture was made while the picture stays the same.
 */
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainModule } from './lib/main-module.mjs';
import { drawScene, pictureScenes } from './lib/template-scenes.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));

/** Draws `names`, or every scene, in the checkout at `root`, and says what changed. */
export async function main(names, { root = REPO, log = console.log } = {}) {
  const all = pictureScenes(root);
  const unknown = names.filter(name => !all.includes(name));
  if (unknown.length) {
    throw new Error(
      `no scene called ${unknown.join(', ')} in templates/_scenes; the scenes are ${all.join(', ')}`
    );
  }
  for (const name of names.length ? names : all) {
    const changed = await drawScene(root, name);
    log(`${name}: ${changed ? 'drawn' : 'unchanged'}`);
  }
}

if (isMainModule(import.meta.url)) {
  main(process.argv.slice(2)).catch(err => {
    console.error(err.message);
    process.exit(1);
  });
}
