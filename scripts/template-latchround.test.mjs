/**
 * What Latchround works out from a scan, templates/latchround/src/reach.ts,
 * and where it puts rooms it has no drawing for, on sites its made-up data
 * can't show. Its pages are tested in a browser, by
 * templates/latchround/test/browser.mjs.
 */
import { strict as assert } from 'node:assert';
import { describe, it } from 'vitest';

import { layOut } from '../templates/latchround/src/plan/spots.ts';
import { inARow } from '../templates/latchround/src/plan/tags.ts';
import {
  gain,
  lastLook,
  lookAt,
  reached,
  stops,
} from '../templates/latchround/src/reach.ts';

const room = (id, ...pages) => ({
  id,
  name: id,
  pages: pages.map(([address, ...needs]) => ({ address, needs })),
});

/** The vault needs a sign-in and a card. */
const ROOMS = [
  room('hall', ['/']),
  room('desk', ['/desk', 'signin']),
  room(
    'vault',
    ['/vault', 'signin', 'card'],
    ['/vault/back', 'signin', 'card']
  ),
];
const KEYS = [{ id: 'signin' }, { id: 'card' }];

describe('a page that needs two keys', () => {
  it('is reached only with both', () => {
    assert.equal(reached(ROOMS, []), 1);
    assert.equal(reached(ROOMS, ['card']), 1);
    assert.equal(reached(ROOMS, ['signin']), 2);
    assert.equal(reached(ROOMS, ['signin', 'card']), 4);
  });

  it('counts for each key that was missing, and not as either one’s gain', () => {
    assert.deepEqual(
      stops(ROOMS, KEYS, []).map(({ key, count }) => [key.id, count]),
      [
        ['signin', 3],
        ['card', 2],
      ]
    );
    assert.equal(gain(ROOMS, KEYS[0], []), 1);
    assert.equal(gain(ROOMS, KEYS[1], []), 0);
    assert.equal(gain(ROOMS, KEYS[1], ['signin']), 2);
  });
});

describe('a finding a scan went back for', () => {
  const finding = { id: 'X', room: 'desk', page: '/desk' };
  const dark = { id: '3', keys: [], saw: [] };
  const clear = { id: '2', keys: ['signin'], saw: [] };
  const found = { id: '1', keys: ['signin'], saw: ['X'] };

  it('was last looked at by the scan that got there, seen or not', () => {
    assert.equal(lastLook(ROOMS, finding, [dark, clear, found]), clear);
    assert.deepEqual(
      [dark, clear, found].map(scan => lookAt(ROOMS, finding, scan)),
      ['not reached', 'not seen', 'seen']
    );
  });

  it('was never looked at once its page is off the plan', () => {
    const gone = { ...finding, page: '/old' };
    assert.equal(lastLook(ROOMS, gone, [dark, clear]), undefined);
  });
});

describe('rooms the plan has no drawing for', () => {
  for (const isTall of [false, true])
    it(`stand in rows, each inside the ${isTall ? 'tall' : 'wide'} plan and clear of the rest`, () => {
      const many = Array.from({ length: 9 }, (_, at) =>
        room(`r${at}`, ...Array.from({ length: at * 3 }, (_, n) => [`/${n}`]))
      );
      const { width, height, boxes, doors } = layOut(many, isTall);
      assert.deepEqual(doors, []);
      const all = [...boxes.values()];
      assert.equal(all.length, many.length);
      for (const [x, y, wide, high] of all)
        assert.ok(x >= 0 && y >= 0 && x + wide <= width && y + high <= height);
      all.forEach(([x, y, wide, high], at) =>
        all
          .slice(at + 1)
          .forEach(([otherX, otherY, otherWide, otherHigh]) =>
            assert.ok(
              x + wide <= otherX ||
                otherX + otherWide <= x ||
                y + high <= otherY ||
                otherY + otherHigh <= y
            )
          )
      );
    });
});

describe('a room with many findings', () => {
  const row = { from: 16, to: 284, gap: 8, least: 64, letter: 10 };
  const tags = (...ids) => ids.map(text => ({ text, isSeen: false }));

  it('shows the ones that fit, and counts the rest', () => {
    const five = inARow(tags('F-1?', 'F-2?', 'F-3?', 'F-4?', 'F-5?'), row);
    assert.deepEqual(
      five.map(({ text }) => text),
      ['F-1?', 'F-2?', '+3']
    );
    for (const { left, width } of five)
      assert.ok(left >= row.from && left + width <= row.to);
  });

  it('makes room for a long id, or only counts it', () => {
    const [long] = inARow(tags('VULN-10293?'), row);
    assert.ok(long.width > 11 * row.letter);
    assert.equal(inARow(tags('VULN-10293?'), { ...row, to: 90 })[0].text, '+1');
  });

  it('draws nothing for none', () => {
    assert.deepEqual(inARow([], row), []);
  });
});
