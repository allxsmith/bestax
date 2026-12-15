/**
 * The gallery's collections (templates/collections.json), as the reader in
 * lib/templates.mjs reads them: checked against their schema, each listing
 * only templates there are, and no id twice (#2703).
 */
import assert from 'node:assert/strict';
import { readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, it } from 'vitest';
import {
  COLLECTIONS,
  COLLECTIONS_SCHEMA,
  checkTemplates,
  readCollections,
  readTemplates,
  trackedTemplates,
} from './lib/templates.mjs';
import {
  fixtureRepo,
  stage,
  writeFile,
  writeManifest,
} from './lib/template-fixture.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

const COLLECTION = Object.freeze({
  id: 'ports',
  title: 'Ports',
  description: 'Templates ported from elsewhere.',
  intro: 'Each one rebuilt with bestax components.',
  templates: ['login'],
});

/**
 * A fixture with a login template and, given `collections`, a collections
 * file holding them, with the repo's schema for it.
 */
function fixture(collections) {
  const root = fixtureRepo();
  roots.push(root);
  writeManifest(root, 'login');
  if (collections) {
    writeFile(
      root,
      COLLECTIONS_SCHEMA,
      readFileSync(join(REPO, COLLECTIONS_SCHEMA), 'utf8')
    );
    writeFile(
      root,
      COLLECTIONS,
      JSON.stringify({ $schema: './collections.schema.json', collections })
    );
  }
  stage(root);
  return root;
}

describe('the collections', () => {
  it("are the repo's own, each listing templates there are", () => {
    const { collections, templates, problems } = readTemplates(REPO);
    assert.deepEqual(problems, []);
    assert.ok(collections.length > 0);
    const slugs = templates.map(t => t.slug);
    for (const collection of collections) {
      assert.ok(collection.templates.every(slug => slugs.includes(slug)));
    }
  });

  it('are none when the file is missing', () => {
    const root = fixture();
    assert.deepEqual(readTemplates(root).collections, []);
    assert.deepEqual(
      readCollections(root, { tracked: trackedTemplates(root), slugs: [] }),
      { collections: [], problems: [] }
    );
  });

  it('are read as the file gives them', () => {
    const root = fixture([COLLECTION]);
    const { collections, problems } = readTemplates(root);
    assert.deepEqual(problems, []);
    assert.deepEqual(collections, [COLLECTION]);
  });

  it('may list only a template there is', () => {
    const root = fixture([{ ...COLLECTION, templates: ['login', 'nope'] }]);
    const { collections, problems } = readTemplates(root);
    assert.deepEqual(collections, []);
    assert.deepEqual(problems, [
      `${COLLECTIONS}: "ports" lists nope, which is no template under ` +
        'templates/; drop it or fix the slug',
    ]);
    // The templates test runs checkTemplates, which reads bulma-ui's version.
    writeFile(
      root,
      'bulma-ui/package.json',
      JSON.stringify({ version: '1.0.0' })
    );
    assert.ok(checkTemplates(root).includes(problems[0]));
  });

  it('may not list an id twice', () => {
    const root = fixture([COLLECTION, COLLECTION]);
    assert.deepEqual(readTemplates(root).problems, [
      `${COLLECTIONS}: lists the collection "ports" twice`,
    ]);
  });

  it('are held to their schema', () => {
    const root = fixture([{ ...COLLECTION, intro: undefined, templates: [] }]);
    const { collections, problems } = readTemplates(root);
    assert.deepEqual(collections, []);
    assert.ok(problems.length > 0);
    assert.ok(
      problems.every(p => p.startsWith(`${COLLECTIONS}: `)),
      problems
    );
    assert.match(problems.join('\n'), /intro/);
  });

  it('need their schema and a file that parses', () => {
    const root = fixtureRepo();
    roots.push(root);
    writeManifest(root, 'login');
    writeFile(root, COLLECTIONS, '{ not json');
    stage(root);
    const { problems } = readTemplates(root);
    assert.ok(
      problems.some(p => p.startsWith(`${COLLECTIONS_SCHEMA} is not tracked`)),
      problems
    );
    assert.ok(
      problems.some(p => p.startsWith(`${COLLECTIONS} is not valid JSON`)),
      problems
    );
  });
});
