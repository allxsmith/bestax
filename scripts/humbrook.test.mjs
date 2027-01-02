/**
 * What Humbrook keeps in the browser (templates/humbrook/src/data/keep.ts,
 * #3386) when storage turns a visit away and another window goes on, and what
 * its forms make of what is typed (data/channels.ts).
 * test/browser.mjs in the template drives the rest in real windows.
 */
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';
import {
  addressesIn,
  channelIdFor,
  isNameTaken,
} from '../templates/humbrook/src/data/channels.ts';
import { openKeep } from '../templates/humbrook/src/data/keep.ts';

const visitOf = text => ({
  at: 1000,
  posts: [{ id: text, who: 'casey', channel: 'orders', text, at: 0, sent: 0 }],
  marks: [],
});
const EMPTY = { at: 0, posts: [], marks: [] };

let isFull;
beforeEach(() => {
  isFull = false;
  const kept = new Map();
  vi.stubGlobal('localStorage', {
    getItem: key => kept.get(key) ?? null,
    setItem: (key, value) => {
      if (isFull) throw new Error('QuotaExceededError');
      kept.set(key, String(value));
    },
    removeItem: key => kept.delete(key),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('a visit that storage has no room for', () => {
  it('lasts in its own window', () => {
    const keep = openKeep('u1');
    keep.saveVisit(visitOf('first'));
    isFull = true;
    keep.saveVisit(visitOf('second'));
    assert.deepEqual(keep.loadVisit(), visitOf('second'));
    assert.deepEqual(openKeep('u1').loadVisit(), visitOf('first'));
  });

  it('gives way once another window starts it again', () => {
    const keep = openKeep('u1');
    keep.saveVisit(visitOf('first'));
    isFull = true;
    keep.saveVisit(visitOf('second'));
    openKeep('u1').saveVisit(EMPTY);
    assert.equal(keep.loadVisit(), undefined);
  });
});

describe('what was read', () => {
  it('keeps the later of two windows for each channel', () => {
    const [one, other] = [openKeep('u1'), openKeep('u1')];
    one.saveVisit(visitOf('first'));
    one.saveReads({ paint: 5, orders: 9 });
    other.saveReads({ orders: 7, frames: 2 });
    assert.deepEqual(openKeep('u1').loadReads(), {
      paint: 5,
      orders: 9,
      frames: 2,
    });
  });
});

describe('a visit with nothing but a channel made', () => {
  it('is kept', () => {
    const keep = openKeep('u1');
    keep.saveVisit({ ...EMPTY, channels: [{ id: 'show' }] });
    assert.deepEqual(openKeep('u1').loadVisit().channels, [{ id: 'show' }]);
    keep.saveVisit(EMPTY);
    assert.equal(openKeep('u1').loadVisit(), undefined);
  });
});

describe('a made channel’s address', () => {
  const CHANNELS = [{ id: 'orders', name: 'Orders' }, { id: 'dm-greer' }].map(
    one => ({ name: '', ...one })
  );
  it('comes from its name, and is never one that is taken', () => {
    for (const [name, id] of [
      ['Autumn show', 'autumn-show'],
      ['Café & tent!', 'cafe-tent'],
      ['Orders', 'orders-2'],
      ['秋の展示', 'channel'],
    ])
      assert.equal(channelIdFor(name, CHANNELS), id);
  });

  it('never reads as a direct message', () => {
    assert.equal(channelIdFor('DM Greer', CHANNELS), 'channel-dm-greer');
    assert.equal(channelIdFor('dm', CHANNELS), 'channel-dm');
  });

  it('is never a word every object answers to', () => {
    assert.equal(channelIdFor('Constructor', CHANNELS), 'channel-constructor');
  });

  it('knows a name in any case', () => {
    assert.equal(isNameTaken(' orders ', CHANNELS), true);
    assert.equal(isNameTaken('Order', CHANNELS), false);
  });
});

describe('the emails someone types', () => {
  it('are each there once, whatever stands between them', () => {
    assert.deepEqual(
      addressesIn(' Nell@example.com, tomas@example.com;\nnell@example.com '),
      ['nell@example.com', 'tomas@example.com']
    );
    assert.deepEqual(addressesIn('  '), []);
  });
});
