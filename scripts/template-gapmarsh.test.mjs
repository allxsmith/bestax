/**
 * The walk of Gapmarsh's map, templates/gapmarsh/src/walk.ts, on maps its
 * made-up data can't show. Its pages are tested in a browser, by
 * templates/gapmarsh/test/browser.mjs.
 */
import { strict as assert } from 'node:assert';
import { describe, it } from 'vitest';

import { cutBy, endOf, inOrder, walk } from '../templates/gapmarsh/src/walk.ts';

const place = (id, kind) => ({ id, name: id, kind, holds: '' });
const way = (from, to) => ({ from, to, why: '' });
const gate = (id, hours, ...cuts) => ({ id, hours, cuts });

/** The backups can be reached only through the bookings. */
const CHAIN = {
  places: [
    place('outside', 'outside'),
    place('app', 'edge'),
    place('bookings', 'data'),
    place('backups', 'data'),
  ],
  ways: [
    way('outside', 'app'),
    way('app', 'bookings'),
    way('bookings', 'backups'),
  ],
};
const DOOR = gate('door', 4, way('outside', 'app'));
const LAST = gate('last', 1, way('bookings', 'backups'));

describe('an island reached only through another island', () => {
  it('has a way in, and its boardwalk carries it', () => {
    const { routes, reached, carries } = walk(CHAIN);
    assert.deepEqual(routes.map(endOf), ['bookings', 'backups']);
    assert.ok(reached.has('backups'));
    assert.equal(carries.get(CHAIN.ways[2]), 1);
  });

  it('has none once the way between them is closed', () => {
    const { routes, reached, carries } = walk(CHAIN, [LAST]);
    assert.deepEqual(routes.map(endOf), ['bookings']);
    assert.ok(!reached.has('backups'));
    assert.ok(!carries.has(CHAIN.ways[2]));
  });

  it('counts in what each gate cuts, and in the order to close them', () => {
    assert.equal(cutBy(CHAIN, DOOR), 2);
    assert.equal(cutBy(CHAIN, LAST), 1);
    assert.deepEqual(
      inOrder(CHAIN, [LAST, DOOR]).map(({ point, before, after }) => [
        point.id,
        before,
        after,
      ]),
      [['door', 2, 0]]
    );
  });
});

describe('a map with a loop in it', () => {
  it('passes each place once', () => {
    const { routes } = walk({
      ...CHAIN,
      ways: [...CHAIN.ways, way('backups', 'app'), way('backups', 'bookings')],
    });
    assert.deepEqual(routes.map(endOf), ['bookings', 'backups']);
  });
});
