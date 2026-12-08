/**
 * The partials every reader of a component's Sass walks (#2614): the API
 * pages' CSS variables, check:conformance's Sass rules and the theming
 * skill's inventory. The AI kit has no component with a partial yet, so its
 * folder is held to the walk with a fixture partial, and with the empty
 * `_index.scss` it ships today.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'vitest';

import { PARTIAL_FOLDERS, componentPartials } from './lib/scss-partials.mjs';

const KIT = 'bestax-ai/src/scss/ai';

let root;
afterEach(() => {
  if (root) rmSync(root, { recursive: true, force: true });
  root = undefined;
});

/** A tree with every listed folder, each holding an `_index.scss`. */
function fixtureTree(files = {}) {
  root = mkdtempSync(join(tmpdir(), 'scss-partials-'));
  for (const folder of PARTIAL_FOLDERS) {
    mkdirSync(join(root, folder), { recursive: true });
    writeFileSync(join(root, folder, '_index.scss'), '');
  }
  for (const [rel, src] of Object.entries(files)) {
    writeFileSync(join(root, rel), src);
  }
  return root;
}

describe('componentPartials', () => {
  it("reads bestax-bulma's folders and the AI kit's", () => {
    assert.ok(PARTIAL_FOLDERS.includes(KIT));
    const rels = componentPartials().map(p => p.rel);
    assert.ok(rels.includes('bulma-ui/src/scss/components/_collapse.scss'));
    assert.ok(rels.includes('bulma-ui/src/scss/layout/_splitter.scss'));
    assert.deepEqual(
      rels.filter(rel => rel.endsWith('/_index.scss')),
      []
    );
  });

  it('finds no partial in a folder holding only its _index.scss, as the AI kit does today', () => {
    fixtureTree();
    assert.deepEqual(componentPartials({ root }), []);
  });

  it('finds a partial added to the AI kit, by its path from the repo', () => {
    fixtureTree({
      [`${KIT}/_fixture.scss`]: '',
      'bulma-ui/src/scss/form/_zzz.scss': '',
      [`${KIT}/notes.txt`]: '',
    });
    assert.deepEqual(componentPartials({ root }), [
      {
        folder: KIT,
        file: '_fixture.scss',
        rel: `${KIT}/_fixture.scss`,
        full: join(root, KIT, '_fixture.scss'),
      },
      {
        folder: 'bulma-ui/src/scss/form',
        file: '_zzz.scss',
        rel: 'bulma-ui/src/scss/form/_zzz.scss',
        full: join(root, 'bulma-ui/src/scss/form/_zzz.scss'),
      },
    ]);
  });

  it('throws on a listed folder that is not there, naming it', () => {
    fixtureTree();
    rmSync(join(root, KIT), { recursive: true });
    assert.throws(
      () => componentPartials({ root }),
      new RegExp(`${KIT} is not there.*PARTIAL_FOLDERS`)
    );
  });
});
