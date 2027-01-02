/**
 * The templates that send a visitor's changes one after another, through the
 * `inTurn` in their `src/data/inTurn.ts`. The demos' own stores keep
 * everything in the browser and don't fail, so a browser test never sees what
 * happens with a real one that does. Each copy is held to it here.
 */
import { strict as assert } from 'node:assert';
import { globSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const COPIES = globSync('templates/*/src/data/inTurn.ts', { cwd: REPO }).sort();

/** Lets every change and read that's under way finish. */
const settle = () => new Promise(resolve => setTimeout(resolve, 20));

/** A store that can be turned off, with what was sent to it and what was told. */
async function start(copy) {
  const { inTurn } = await import(join(REPO, copy));
  const store = { isUp: true, sent: [], told: [] };
  const change = inTurn(
    async () => {
      if (!store.isUp) throw new Error('no answer');
      return [...store.sent];
    },
    held => store.told.push(held)
  );
  store.make = name =>
    change(async () => {
      if (!store.isUp || name.startsWith('bad')) throw new Error('not saved');
      store.sent.push(name);
    });
  return store;
}

describe('changes sent in turn', () => {
  it('finds the templates that do', () => {
    assert.ok(COPIES.length > 0);
  });

  describe.each(COPIES)('%s', copy => {
    it('sends them in the order they were made, and says nothing', async () => {
      const store = await start(copy);
      store.make('one');
      store.make('two');
      await settle();
      assert.deepEqual(store.sent, ['one', 'two']);
      assert.deepEqual(store.told, []);
    });

    it('sends nothing that was waiting behind one that failed', async () => {
      const store = await start(copy);
      store.make('one');
      store.make('bad');
      store.make('three');
      await settle();
      assert.deepEqual(store.sent, ['one']);
      assert.deepEqual(store.told, [['one']]);
    });

    it('doesn’t report a good one after a failed one', async () => {
      const store = await start(copy);
      store.make('bad');
      await settle();
      store.make('two');
      await settle();
      assert.deepEqual(store.sent, ['two']);
      assert.deepEqual(store.told, [[]]);
    });

    it('after an outage, never reports a change it saved', async () => {
      const store = await start(copy);
      store.isUp = false;
      store.make('one');
      await settle();
      assert.deepEqual(store.told, [null]);
      store.isUp = true;
      // Made on a page that may show what isn't held, so it isn't sent, and
      // it's reported because it really wasn't saved.
      store.make('two');
      await settle();
      assert.deepEqual(store.sent, []);
      assert.deepEqual(store.told, [null, []]);
      store.make('three');
      await settle();
      assert.deepEqual(store.sent, ['three']);
      assert.deepEqual(store.told, [null, []]);
    });
  });
});

describe('the writes of one change', () => {
  const files = globSync('templates/*/src/data/together.ts', { cwd: REPO });

  it('finds the templates that have several', () => {
    assert.ok(files.length > 0);
  });

  it.each(files)('%s waits for all of them before it fails', async file => {
    const { together } = await import(join(REPO, file));
    const ended = [];
    const slow = settle().then(() => ended.push('slow'));
    await assert.rejects(
      together([Promise.reject(new Error('not saved')), slow]),
      /not saved/
    );
    assert.deepEqual(ended, ['slow']);
    await together([Promise.resolve(), Promise.resolve()]);
  });
});
