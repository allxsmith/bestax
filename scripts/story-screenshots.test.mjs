/**
 * Holds story-screenshots.yml's screenshot pipeline to the Storybook it
 * captures. The Storybook (bulma-ui/.storybook/main.ts) holds the stories of
 * several source trees, the workflow's "Changed files" step greps a PR's
 * files for those trees, and bulma-ui/scripts/capture-stories.mjs maps the
 * same trees' files to stories. When the workflow knew only bulma-ui's tree,
 * every bestax-charts PR got "No Storybook stories map to this PR's changed
 * files". These tests read them as text, since the capture script runs
 * on import.
 */
import { test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(REPO, file), 'utf8');

/** Each source tree the Storybook reads stories from, as "pkg/src/". */
function storybookRoots() {
  const main = read('bulma-ui/.storybook/main.ts');
  const block = main.match(/stories:\s*\[([\s\S]*?)\]/);
  assert.ok(block, 'main.ts has a stories array');
  // Comments in the array (whose apostrophes would read as quotes) go first.
  const entries = block[1].replace(/\/\/.*$/gm, '');
  const globs = [...entries.matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.ok(globs.length > 0, 'the stories array lists globs');
  const configDir = path.join(REPO, 'bulma-ui/.storybook');
  return new Set(
    globs.map(glob => {
      const prefix = glob.slice(0, glob.indexOf('/src/') + '/src/'.length);
      // A logical key, so forward slashes on every platform.
      const dir = path.relative(REPO, path.resolve(configDir, prefix));
      return dir.split(path.sep).join('/') + '/';
    })
  );
}

test('the capture script maps every source tree the Storybook reads', () => {
  const script = read('bulma-ui/scripts/capture-stories.mjs');
  const list = script.match(/const STORY_ROOTS = \[([^\]]*)\]/);
  assert.ok(list, 'capture-stories.mjs declares STORY_ROOTS');
  const roots = new Set([...list[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
  assert.deepEqual(roots, storybookRoots());
});

test("the workflow's changed-files gate passes every source tree the Storybook reads", () => {
  const workflow = read('.github/workflows/story-screenshots.yml');
  const gate = workflow.match(/grep -qE '\^\(([^)]*)\)\/src\/'/);
  assert.ok(
    gate,
    'story-screenshots.yml greps the changed files for the trees'
  );
  const roots = new Set(gate[1].split('|').map(pkg => `${pkg}/src/`));
  assert.deepEqual(roots, storybookRoots());
});
