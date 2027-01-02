/**
 * What Humbrook keeps in the browser (templates/humbrook/src/data/keep.ts,
 * #3386) when storage turns a visit away and another window goes on, how its
 * search finds things (search.ts, #3390), what its forms make of what is typed
 * (data/channels.ts), and that what it points at is there.
 * test/browser.mjs in the template drives the rest in real windows.
 */
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';
import { marrowby } from '../templates/_blocks/scripted-team/src/marrowby.ts';
import {
  BOARD_BEATS,
  BOARD_POSTS,
} from '../templates/humbrook/src/data/board.ts';
import {
  CATCH_UPS,
  LEFT,
  jotReads,
} from '../templates/humbrook/src/data/catchup.ts';
import {
  addressesIn,
  channelIdFor,
  isNameTaken,
} from '../templates/humbrook/src/data/channels.ts';
import { DIRECT } from '../templates/humbrook/src/data/direct.ts';
import { EARLIER } from '../templates/humbrook/src/data/earlier.ts';
import {
  hasRoomFor,
  openKeep,
  savedSeen,
  saveSeen,
} from '../templates/humbrook/src/data/keep.ts';
import {
  ASKED,
  ASKED_TOPICS,
  NEEDS,
} from '../templates/humbrook/src/data/needs.ts';
import {
  alsoFor,
  findIn,
  isNear,
  marked,
} from '../templates/humbrook/src/data/search.ts';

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

describe('whether it is kept', () => {
  it('says so once storage is full, and until there is room', () => {
    const keep = openKeep('u1');
    keep.saveVisit(visitOf('first'));
    assert.equal(keep.isKept(), true);
    isFull = true;
    keep.saveVisit(visitOf('second'));
    assert.equal(keep.isKept(), false);
    assert.equal(hasRoomFor(10), false);
    isFull = false;
    keep.saveVisit(visitOf('second'));
    assert.equal(keep.isKept(), true);
    assert.equal(hasRoomFor(10), true);
    assert.equal(localStorage.getItem('humbrook:room'), null);
  });

  it('shows only that someone is around until they say more', () => {
    assert.deepEqual(savedSeen('u1'), { state: 'here', saysWhat: false });
    saveSeen('u1', { state: 'quiet', saysWhat: true });
    assert.deepEqual(savedSeen('u1'), { state: 'quiet', saysWhat: true });
    assert.deepEqual(savedSeen('u2'), { state: 'here', saysWhat: false });
    localStorage.setItem('humbrook:seen:u3', '{"state":"asleep"}');
    assert.deepEqual(savedSeen('u3'), { state: 'here', saysWhat: false });
  });
});

describe('a search', () => {
  const item = (id, text, at = 0) => ({
    id,
    kind: 'message',
    text,
    who: 'greer',
    at,
  });
  const items = [
    item('load', 'Loaded to 400 lb it twists 4 mm.', 1),
    item('tin', 'There are ginger biscuits in the tin.', 2),
    item('line', 'I’d take the weight line up one size.', 3),
    item('exact', 'How heavy is it with the long rack?', 0),
  ];
  const ids = query => findIn(items, query).map(({ item }) => item.id);

  it('finds other words for the same thing, the exact ones first', () => {
    assert.deepEqual(ids('how heavy is it'), ['exact', 'line', 'load']);
    assert.deepEqual(alsoFor(findIn(items, 'heavy'), 'heavy'), [
      'lb',
      'loaded',
      'weight',
    ]);
  });

  it('forgives a letter, and finds a word being typed', () => {
    assert.deepEqual(ids('biscits'), ['tin']);
    assert.deepEqual(ids('ging'), ['tin']);
    assert.equal(isNear('label', 'lable'), true);
    assert.equal(isNear('label', 'later'), false);
  });

  it('finds a letter with its accent, whichever way it is typed', () => {
    const found = ['r\u00e9sum\u00e9', 're\u0301sume\u0301'];
    for (const text of found)
      for (const query of found) {
        const [hit] = findIn([item('accent', `The ${text} came.`, 1)], query);
        assert.ok(hit, JSON.stringify([text, query]));
        assert.deepEqual(
          marked(hit.item.text, hit.words).filter(({ isFound }) => isFound),
          [{ text, isFound: true }]
        );
      }
  });

  it('finds nothing for nothing, and for what nobody said', () => {
    assert.deepEqual(ids('  '), []);
    assert.deepEqual(ids('submarine'), []);
    assert.deepEqual(ids('ginger submarine'), []);
  });

  it('marks the words that found it and loses none', () => {
    const [{ item: found, words }] = findIn(items, 'weight');
    const pieces = marked(found.text, words);
    assert.equal(pieces.map(({ text }) => text).join(''), found.text);
    assert.deepEqual(
      pieces.filter(({ isFound }) => isFound).map(({ text }) => text),
      ['weight']
    );
  });
});

describe('what the pages point at', () => {
  const all = [
    ...EARLIER,
    ...marrowby.earlier,
    ...DIRECT,
    ...ASKED,
    ...BOARD_POSTS,
  ];
  const byId = new Map(all.map(message => [message.id, message]));

  it('has each message once', () => assert.equal(byId.size, all.length));

  it('asks about messages that are there, with no answer yet', () => {
    for (const { message } of NEEDS) {
      assert.ok(byId.has(message), message);
      const answers = all.filter(
        ({ thread, who }) => thread === message && who === 'casey'
      );
      assert.deepEqual(answers, [], message);
    }
  });

  it('hears an answer where the question was asked, and nowhere else', () => {
    for (const [channel, topics] of Object.entries(ASKED_TOPICS))
      for (const { thread } of topics)
        if (thread) assert.equal(byId.get(thread)?.channel, channel, thread);
        else assert.equal(channel, 'dm-joss');
    const { answers } = NEEDS.find(
      ({ message }) => message === 'joss-crate-side'
    );
    assert.ok(answers.test('The long side, please.'));
    assert.ok(!answers.test('When would five minutes suit you? No hurry.'));
    assert.ok(!answers.test('How long will the crates take?'));
  });

  it('notes only what its channel was told since they left', () => {
    for (const { channel, notes } of CATCH_UPS)
      for (const { message } of notes) {
        assert.equal(byId.get(message)?.channel, channel, message);
        assert.ok(byId.get(message).at > LEFT, message);
      }
  });

  it('notes nothing of a channel Jot doesn’t read', () => {
    assert.ok(CATCH_UPS.every(({ channel }) => jotReads(channel)));
    assert.equal(jotReads('dealers'), false);
    assert.equal(jotReads('dm-joss'), false);
  });

  it('replies on the noticeboard to posts that are there', () => {
    const all = [...BOARD_POSTS, ...BOARD_BEATS];
    const posts = new Set(all.map(({ id }) => id));
    for (const { thread, message } of all) {
      const to = thread ?? message;
      assert.ok(!to || posts.has(to), to);
    }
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

  it('leaves the noticeboard its own', () => {
    assert.equal(channelIdFor('Board', CHANNELS), 'board-2');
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
