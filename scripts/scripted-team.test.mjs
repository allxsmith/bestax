/**
 * The scripted team (templates/_blocks/scripted-team, #3384), with its clock
 * moved by hand: two runs of a visit come out the same, an answer suits the
 * channel, pausing stops everything, two windows keep in step without
 * repeating each other, and the script holds together. Each window here is a
 * team of its own on a stand-in for the browser's BroadcastChannel, which
 * delivers at once, so nothing waits for real time. test/browser.mjs drives
 * two real windows.
 */
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';
import {
  answersTo,
  typingTime,
} from '../templates/_blocks/scripted-team/src/answers.ts';
import { callAt } from '../templates/_blocks/scripted-team/src/call.ts';
import { handClock } from '../templates/_blocks/scripted-team/src/clock.ts';
import {
  firstMade,
  laterMark,
  laterVisit,
} from '../templates/_blocks/scripted-team/src/link.ts';
import { marrowby } from '../templates/_blocks/scripted-team/src/marrowby.ts';
import { createTeam } from '../templates/_blocks/scripted-team/src/team.ts';
import { timelineOf } from '../templates/_blocks/scripted-team/src/view.ts';

const SECOND = 1000;

/** The notes sent on the line, and the channels open on it. */
let notes;
let open;
/** A page's events and whether it's in view, one for each window. */
let page;

class FakeChannel {
  constructor(name) {
    this.name = name;
    open.add(this);
  }
  postMessage(note) {
    notes.push(note);
    // A window hears the others and never itself, as the browser has it.
    for (const other of [...open])
      if (other !== this && other.name === this.name)
        other.take({ data: structuredClone(note) });
  }
  /** Hears a note, or keeps it for later while its window stands still. */
  take(event) {
    if (this.waiting) this.waiting.push(event);
    else this.onmessage?.(event);
  }
  close() {
    open.delete(this);
  }
}

function fakePage() {
  const target = new EventTarget();
  target.visibilityState = 'visible';
  return target;
}

function fakeStorage() {
  const kept = new Map();
  return {
    getItem: key => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, String(value)),
    removeItem: key => kept.delete(key),
  };
}

beforeEach(() => {
  notes = [];
  open = new Set();
  page = fakePage();
  vi.stubGlobal('BroadcastChannel', FakeChannel);
  vi.stubGlobal('localStorage', fakeStorage());
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', page);
});
afterEach(() => vi.unstubAllGlobals());

/**
 * A started team in a window of its own: its page, which can be hidden, or go
 * away and come back, and its timers and notes, which can stand still.
 */
function visit(clock, me = 'casey', windowId = me, options = {}) {
  const document = fakePage();
  const window = new EventTarget();
  const inWindow = run => {
    vi.stubGlobal('document', document);
    vi.stubGlobal('window', window);
    return run();
  };
  let isStalled = false;
  const own = {
    now: clock.now,
    every: (ms, run) => clock.every(ms, () => isStalled || run()),
  };
  const team = createTeam({
    script: marrowby,
    me,
    clock: own,
    windowId,
    ...options,
  });
  const { start } = team;
  let stop = inWindow(start);
  const channel = [...open].at(-1);
  const look = isVisible =>
    inWindow(() => {
      document.visibilityState = isVisible ? 'visible' : 'hidden';
      document.dispatchEvent(new Event('visibilitychange'));
    });
  const page = type => inWindow(() => window.dispatchEvent(new Event(type)));
  return Object.assign(team, {
    start: () => (stop = inWindow(start)),
    stop: () => inWindow(stop),
    hide: () => look(false),
    show: () => look(true),
    away: () => {
      page('pagehide');
      look(false);
    },
    // The browser shows the page before it says the page is back.
    back: () => {
      look(true);
      page('pageshow');
    },
    stall: () => {
      isStalled = true;
      channel.waiting = [];
    },
    resume: () => {
      isStalled = false;
      const { waiting } = channel;
      channel.waiting = undefined;
      waiting.forEach(event => channel.take(event));
    },
  });
}

const texts = (team, channel) =>
  team
    .getView()
    .messages.filter(message => message.channel === channel)
    .map(({ who, text }) => `${who}: ${text}`);
const last = (team, channel) => texts(team, channel).at(-1);
const elapsed = team => team.getTime() - marrowby.start;
const post = (id, at, text, more = {}) => ({
  id,
  who: 'casey',
  channel: 'orders',
  text,
  at,
  sent: at,
  ...more,
});

describe('a noticeboard', () => {
  const board = {
    ...marrowby,
    replies: {
      ...marrowby.replies,
      board: {
        topics: [],
        asked: [],
        told: [
          { who: 'mabry', text: 'Lovely.' },
          { who: 'joss', text: 'Seen it.' },
        ],
        inReplies: true,
      },
    },
  };
  const picture = { kind: 'picture', picture: 'page-one', alt: 'Page one' };

  it('answers each post in its own replies', () => {
    const clock = handClock();
    const team = visit(clock, 'casey', 'casey', { script: board });
    const one = team.post('board', 'Page one is done');
    // Before anyone has begun to answer the first.
    clock.advance(SECOND);
    const two = team.post('board', 'And page two');
    clock.advance(40 * SECOND);
    const answers = team
      .getView()
      .messages.filter(
        ({ channel, who }) => channel === 'board' && who !== 'casey'
      );
    assert.deepEqual(
      answers.map(({ thread }) => thread).sort(),
      [one, two].sort()
    );
  });

  it('carries a picture to the other window and into what is kept', () => {
    const clock = handClock();
    let kept;
    const onSave = saved => (kept = structuredClone(saved));
    const one = visit(clock, 'casey', 'one', { script: board, onSave });
    const two = visit(clock, 'casey', 'two', { script: board });
    const id = one.post('board', '', { attachments: [picture] });
    assert.ok(id, 'a picture can go without words');
    assert.equal(one.post('board', ' ', { attachments: [] }), undefined);
    const held = team =>
      team.getView().messages.find(message => message.id === id)?.attachments;
    assert.deepEqual(held(two), [picture]);
    one.stop();
    two.stop();
    const later = visit(clock, 'casey', 'later', {
      script: board,
      saved: kept,
    });
    assert.deepEqual(held(later), [picture]);
  });
});

describe('a topic of one message', () => {
  const script = {
    ...marrowby,
    replies: {
      orders: {
        topics: [
          {
            hears: ['number'],
            thread: 'names',
            says: [{ who: 'perrin', text: 'Just the number, then.' }],
          },
        ],
        asked: [],
        told: [{ who: 'joss', text: 'Noted.' }],
      },
    },
  };
  const answerTo = options => {
    const clock = handClock();
    const team = visit(clock, 'casey', 'casey', { script });
    team.post('orders', 'The number on order 1042', options);
    clock.advance(40 * SECOND);
    return team
      .getView()
      .messages.filter(({ id }) => id.endsWith('-answer'))
      .map(({ text }) => text);
  };

  it('is heard in the replies to it', () =>
    assert.deepEqual(answerTo({ thread: 'names' }), [
      'Just the number, then.',
    ]));

  it('is not heard in the channel, or in the replies to another', () => {
    assert.deepEqual(answerTo(), ['Noted.']);
    assert.deepEqual(answerTo({ thread: 'other' }), ['Noted.']);
  });
});

describe('one clock', () => {
  it('starts every visit at the same moment', () => {
    for (const now of [0, 1_800_000_000_000]) {
      const team = visit(handClock(now), 'casey', `at-${now}`);
      assert.equal(team.getTime(), Date.UTC(2027, 0, 12, 18, 17));
      assert.equal(team.getCall().seconds, 60);
      team.stop();
    }
  });

  it('plays two runs of a visit the same', () => {
    const run = windowId => {
      const clock = handClock(windowId.length * 9999);
      const team = visit(clock, 'casey', windowId);
      const seen = [];
      const note = () =>
        seen.push(
          JSON.stringify([team.getTime(), team.getView(), team.getCall()])
        );
      team.subscribe(note);
      clock.advance(5 * SECOND);
      team.post('orders', 'Can one Haywain be ready before the launch?');
      clock.advance(40 * SECOND);
      team.post('tea-break', 'Who finished the ginger biscuits?');
      clock.advance(400 * SECOND);
      team.stop();
      return seen.map(one => one.replaceAll(windowId, 'window'));
    };
    const first = run('tab-1');
    const second = run('tab-two');
    assert.ok(first.length > 1000);
    // The moment they part, which reads better than the two runs whole.
    assert.equal(
      first.findIndex((one, k) => one !== second[k]),
      -1
    );
    assert.equal(second.length, first.length);
  });

  it('comes to the same page however long the steps are', () => {
    const [small, large] = [100, 4000].map(step => {
      const clock = handClock();
      const team = visit(clock, 'casey', `step-${step}`);
      for (let k = 0; k < 40_000 / step; k++) clock.advance(step);
      const page = JSON.stringify([team.getView(), team.getCall()]);
      team.stop();
      return page;
    });
    assert.equal(small, large);
  });

  it('keeps the view the same object while nothing in it changes', () => {
    const clock = handClock();
    const team = visit(clock);
    const before = team.getView();
    clock.advance(10 * SECOND);
    assert.equal(team.getView(), before);
    assert.equal(elapsed(team), 10 * SECOND);
    clock.advance(3 * SECOND);
    assert.notEqual(team.getView(), before);
    assert.deepEqual(team.getView().typing, [
      { who: 'greer', channel: 'haywain' },
    ]);
  });

  it('goes on from where it was after a laptop sleeps', () => {
    const clock = handClock();
    const team = visit(clock);
    clock.advance(10 * SECOND);
    clock.jump(3600 * SECOND);
    clock.advance(SECOND);
    assert.ok(elapsed(team) <= 12 * SECOND, String(elapsed(team)));
    // And a post made as it wakes, before the clock has been looked at.
    clock.jump(3600 * SECOND);
    team.post('orders', 'Back again');
    assert.ok(elapsed(team) <= 12 * SECOND, String(elapsed(team)));
  });

  it('waits while its page is hidden', () => {
    const clock = handClock();
    const team = visit(clock);
    clock.advance(10 * SECOND);
    team.hide();
    clock.advance(60 * SECOND);
    team.show();
    assert.equal(elapsed(team), 10 * SECOND);
    clock.advance(2 * SECOND);
    assert.equal(elapsed(team), 12 * SECOND);
  });

  it('starts once shown when it opens in the background', () => {
    const clock = handClock();
    const own = fakePage();
    own.visibilityState = 'hidden';
    vi.stubGlobal('document', own);
    const team = createTeam({ script: marrowby, me: 'casey', clock });
    team.start();
    clock.advance(60 * SECOND);
    assert.equal(elapsed(team), 0);
    own.visibilityState = 'visible';
    own.dispatchEvent(new Event('visibilitychange'));
    clock.advance(2 * SECOND);
    assert.equal(elapsed(team), 2 * SECOND);
  });

  it('carries on when it is stopped and started again, as StrictMode does', () => {
    const clock = handClock();
    const team = visit(clock);
    clock.advance(4 * SECOND);
    team.stop();
    clock.advance(30 * SECOND);
    const stop = team.start();
    clock.advance(2 * SECOND);
    assert.equal(elapsed(team), 6 * SECOND);
    stop();
  });
});

describe('answers', () => {
  it('shows someone typing two seconds after a post, and the answer after', () => {
    const clock = handClock();
    const team = visit(clock);
    clock.advance(4 * SECOND);
    team.post(
      'orders',
      'Can one Haywain be ready before the launch on the 22nd?'
    );
    clock.advance(1.75 * SECOND);
    assert.deepEqual(team.getView().typing, []);
    clock.advance(0.25 * SECOND);
    assert.deepEqual(team.getView().typing, [
      { who: 'greer', channel: 'orders' },
    ]);
    clock.advance(4 * SECOND);
    assert.deepEqual(team.getView().typing, []);
    assert.equal(
      last(team, 'orders'),
      'greer: Yes, if paint starts Thursday. I’ll hold the second frame for it.'
    );
    clock.advance(2 * SECOND);
    assert.deepEqual(team.getView().messages.at(-1).reactions, [
      { emoji: '👍', who: ['perrin'] },
    ]);
  });

  it('gives the same words an answer of their own in each channel', () => {
    const answers = marrowby.channels.map(({ id: channel }) => {
      const [answer] = answersTo(marrowby, [
        post('a', 0, 'What do you all think?', { channel }),
      ]);
      const { members } = marrowby.channels.find(({ id }) => id === channel);
      assert.ok(members.includes(answer.who), `${answer.who} in ${channel}`);
      return answer.text;
    });
    assert.equal(new Set(answers).size, marrowby.channels.length);
  });

  it('answers what was asked rather than the next line on a list', () => {
    const answer = (channel, text) =>
      answersTo(marrowby, [post('a', 0, text, { channel })])[0].text;
    assert.match(answer('tea-break', 'Who ate the BISCUITS'), /tin was empty/);
    assert.match(answer('tea-break', 'Anyone for coffee?'), /mug with paint/);
    assert.match(answer('orders', 'What does it cost?'), /deposit/);
    assert.match(answer('haywain', 'Is it heavy?'), /400 lb/);
    // "hi" is a word here and not the start of one.
    assert.doesNotMatch(answer('haywain', 'The hinge sticks'), /Hello/);
  });

  it('does not repeat itself until everything else has been said', () => {
    const posts = Array.from({ length: 4 }, (_, k) =>
      post(`p${k}`, k * 20_000, 'Any biscuits left?', { channel: 'tea-break' })
    );
    const said = answersTo(marrowby, posts).map(({ text }) => text);
    assert.equal(new Set(said).size, 4);
  });

  it('prefers whoever the post names', () => {
    const { asked } = marrowby.replies.haywain;
    assert.equal(asked[1].who, 'greer');
    const [answer] = answersTo(marrowby, [
      post('a', 0, 'Greer, is that right?', { channel: 'haywain' }),
    ]);
    assert.equal(answer.text, asked[1].text);
  });

  it('gives two quick posts one answer, to both of them', () => {
    const answers = answersTo(marrowby, [
      post('a', 0, 'About the racks'),
      post('b', 1500, 'how many are left?'),
      // Somebody else's question, which has an answer of its own.
      post('c', 1600, 'Can we take a deposit?', { who: 'rowan' }),
    ]);
    assert.deepEqual(
      answers.map(({ id }) => id),
      ['b-answer', 'c-answer']
    );
    assert.match(answers[0].text, /long racks/);
  });

  it('never changes an answer that has begun', () => {
    const posts = [];
    let before = [];
    for (let k = 0; k < 12; k++) {
      const at = k * 1700;
      posts.push(post(`p${k}`, at, `Rack ${k}?`));
      const now = answersTo(marrowby, posts);
      for (const answer of before)
        if (answer.typingFrom <= at)
          assert.deepEqual(
            now.find(({ id }) => id === answer.id),
            answer
          );
      before = now;
    }
  });

  it('gives one answer to all that is posted while someone is busy', () => {
    // Greer types in Haywain launch until 19 seconds in, so the answer waits.
    const posts = [
      post('a', 12_000, 'Can one Haywain be ready before the launch?'),
      post('b', 16_000, 'The 22nd, I mean.'),
    ];
    const answers = answersTo(marrowby, posts);
    assert.deepEqual(
      answers.map(({ id, who, typingFrom }) => [id, who, typingFrom]),
      [['b-answer', 'greer', 19_800]]
    );
    // Once Greer is typing, what comes next has an answer of its own.
    posts.push(post('c', 19_800, 'And the racks?'));
    const after = answersTo(marrowby, posts);
    assert.deepEqual(after[0], answers[0]);
    assert.deepEqual(
      after.map(({ id }) => id),
      ['b-answer', 'c-answer']
    );
  });

  it('never changes one that has begun when an earlier one is taken back', () => {
    const channels = ['orders', 'haywain', 'tea-break'];
    const texts = [
      'Can it be ready?',
      'Any biscuits?',
      'Paint',
      'Hello',
      'Why?',
    ];
    let takenBack = 0;
    for (let seed = 1; seed <= 200; seed++) {
      let state = seed;
      const pick = below => (state = (state * 48_271) % 2_147_483_647) % below;
      const posts = [];
      let before = [];
      let at = pick(60_000);
      for (let k = 0; k < 10; k++) {
        at += pick(3500);
        posts.push(
          post(`p${k}`, at, texts[pick(texts.length)], {
            who: ['guest', 'rowan'][pick(2)],
            channel: channels[pick(channels.length)],
          })
        );
        const now = answersTo(marrowby, posts);
        for (const answer of before) {
          const still = now.find(({ id }) => id === answer.id);
          if (answer.typingFrom <= at) assert.deepEqual(still, answer);
          else if (!still) takenBack++;
        }
        before = now;
      }
    }
    assert.ok(takenBack > 0);
  });

  it('has nobody type in two places at once, whenever a post comes', () => {
    const questions = {
      orders: 'Can one Haywain be ready before the launch?',
      'tea-break': 'Any biscuits?',
      haywain: 'Is it heavy?',
      frames: 'Is the jig free?',
      wheels: 'Brakes?',
    };
    for (let first = 0; first < 60; first++) {
      const posts = Object.entries(questions).map(([channel, text], k) =>
        post(`p${k}`, first * 5000 + k * 700, text, { channel })
      );
      const { typing } = timelineOf(marrowby, posts);
      assert.ok(typing.length > posts.length);
      for (const a of typing)
        for (const b of typing)
          if (a !== b && a.who === b.who)
            assert.ok(
              a.to <= b.from || b.to <= a.from,
              `${a.who} in ${a.channel} and ${b.channel}, from ${a.from}`
            );
    }
  });

  it('has someone finish what they are typing before they answer', () => {
    // Greer types in Haywain launch from 12 to 19 seconds in.
    const [answer] = answersTo(marrowby, [
      post('a', 12_000, 'Can one Haywain be ready before the launch?'),
    ]);
    assert.equal(answer.who, 'greer');
    assert.equal(answer.typingFrom, 19_800);
  });

  it('keeps an answer in a thread off the typing line', () => {
    const clock = handClock();
    const team = visit(clock);
    team.post('haywain', 'Same plug?', { thread: 'wiring' });
    clock.advance(3 * SECOND);
    assert.deepEqual(team.getView().typing, []);
    clock.advance(8 * SECOND);
    assert.equal(team.getView().messages.at(-1).thread, 'wiring');
  });

  it('answers in the thread a post is in', () => {
    const [answer] = answersTo(marrowby, [
      post('a', 0, 'Same plug?', { channel: 'haywain', thread: 'wiring' }),
    ]);
    assert.equal(answer.thread, 'wiring');
  });

  it('leaves a channel with no replies, and a blank post, alone', () => {
    assert.deepEqual(
      answersTo(marrowby, [post('a', 0, 'Hi', { channel: 'nowhere' })]),
      []
    );
    const team = visit(handClock());
    const before = team.getView().messages.length;
    assert.equal(team.post('orders', '  \n'), undefined);
    assert.equal(team.getView().messages.length, before);
  });

  it('takes longer over a longer answer, within reason', () => {
    assert.equal(typingTime('Yes.'), 2500);
    assert.ok(typingTime('word '.repeat(15)) > typingTime('word '.repeat(8)));
    assert.equal(typingTime('word '.repeat(90)), 7000);
  });
});

describe('the pause', () => {
  it('stops everything, and goes on from there', () => {
    const clock = handClock();
    const team = visit(clock);
    clock.advance(15 * SECOND);
    assert.equal(team.getView().typing.length, 1);
    team.pause();
    assert.equal(team.getView().isPaused, true);
    // Nobody is left typing on a page that stands still.
    assert.deepEqual(team.getView().typing, []);
    const before = JSON.stringify([team.getView(), team.getCall()]);
    let told = 0;
    team.subscribe(() => (told += 1));
    clock.advance(600 * SECOND);
    assert.equal(told, 0);
    assert.equal(JSON.stringify([team.getView(), team.getCall()]), before);
    team.play();
    clock.advance(4 * SECOND);
    assert.equal(elapsed(team), 19 * SECOND);
    assert.match(last(team, 'haywain'), /^greer: The printed proof/);
  });

  it('keeps a post made meanwhile, and answers it after', () => {
    const clock = handClock();
    const team = visit(clock);
    clock.advance(4 * SECOND);
    team.pause();
    team.post('orders', 'One more question');
    clock.advance(60 * SECOND);
    team.post('orders', 'Can we swap the seat?');
    clock.advance(60 * SECOND);
    assert.deepEqual(texts(team, 'orders').slice(-2), [
      'casey: One more question',
      'casey: Can we swap the seat?',
    ]);
    team.play();
    clock.advance(10 * SECOND);
    assert.equal(texts(team, 'orders').at(-2), 'casey: Can we swap the seat?');
    assert.match(last(team, 'orders'), /^(joss|perrin): /);
  });

  it('is kept for the next visit, and taken off with Play', () => {
    const first = visit(handClock());
    first.pause();
    first.stop();
    const clock = handClock();
    // Paused before it starts, so a page has no change to announce.
    const unstarted = createTeam({ script: marrowby, me: 'casey', clock });
    assert.equal(unstarted.getView().isPaused, true);
    const second = visit(clock, 'casey', 'second');
    clock.advance(10 * SECOND);
    assert.equal(second.getView().isPaused, true);
    assert.equal(elapsed(second), 0);
    second.play();
    second.stop();
    const third = visit(handClock(), 'casey', 'third');
    assert.equal(third.getView().isPaused, false);
  });

  it('works for the visit where the browser blocks storage', () => {
    vi.stubGlobal('localStorage', undefined);
    const clock = handClock();
    const team = visit(clock);
    team.pause();
    clock.advance(10 * SECOND);
    assert.equal(elapsed(team), 0);
    team.play();
    clock.advance(10 * SECOND);
    assert.equal(elapsed(team), 10 * SECOND);
  });
});

describe('the call', () => {
  const { call } = marrowby;
  const at = (seconds, options) => callAt(call, seconds, options);

  it('says each line a word at a time', () => {
    const line = call.lines.find(({ id }) => id === 'said-9');
    const words = [68, 71, 75, 79].map(
      seconds => at(seconds).lines.find(({ id }) => id === line.id).heard
    );
    assert.equal(words[0], 'On');
    assert.ok(words[1].length < words[2].length);
    assert.ok(line.text.startsWith(words[2]));
    assert.equal(words[3], line.text);
    assert.equal(at(70).speaking.who, 'perrin');
    assert.equal(at(80).speaking, undefined);
  });

  it('gives a line whole and at one loudness under reduced motion', () => {
    const still = at(69, { isStill: true });
    assert.equal(still.lines.at(-1).heard, still.lines.at(-1).text);
    assert.equal(still.speaking.level, 1);
    assert.equal(at(133, { isStill: true }).speaking.level, 0.5);
  });

  it('hears a quieter voice as quieter, moving as it speaks', () => {
    const levels = (from, to) =>
      Array.from(
        { length: (to - from) * 4 },
        (_, k) => at(from + k / 4).speaking.level
      );
    const quiet = levels(132, 137);
    const usual = levels(68, 79);
    assert.ok(Math.max(...quiet) <= 0.5);
    assert.ok(Math.min(...usual) > 0.5 && Math.max(...usual) <= 1);
    assert.ok(new Set(usual).size > 5);
  });

  it('shares a screen, raises a hand and drops to sound only for a while', () => {
    assert.deepEqual(at(100).sharing, {
      who: 'perrin',
      what: 'The two labels',
    });
    assert.equal(at(151).sharing, undefined);
    assert.deepEqual(
      at(106).hands.map(({ who }) => who),
      ['ludo']
    );
    assert.deepEqual(at(112).hands, []);
    const edda = seconds =>
      at(seconds).people.find(({ who }) => who === 'edda');
    assert.equal(edda(79), undefined);
    assert.equal(edda(136).isSoundOnly, false);
    assert.equal(edda(150).isSoundOnly, true);
    assert.equal(edda(172).isSoundOnly, false);
  });

  it('counts the people it shows', () => {
    const team = visit(handClock());
    assert.deepEqual(team.getCall().counts, {
      talking: 3,
      listening: 1,
      reading: 2,
    });
    const { people } = team.getView();
    for (const [part, now] of [
      ['talking', 'Talking in the call'],
      ['listening', 'Listening to the call'],
      ['reading', 'Reading the call'],
    ])
      assert.equal(
        people.filter(person => person.now === now).length,
        team.getCall().counts[part]
      );
  });

  it('ends, and lets everyone go', () => {
    const clock = handClock();
    const team = visit(clock);
    clock.advance(168 * SECOND);
    // Up too late for anyone to call on it before the call ends.
    team.setHand(true);
    clock.advance(SECOND);
    assert.equal(team.getCall().isLive, true);
    assert.deepEqual(
      team.getCall().hands.map(({ who }) => who),
      ['casey']
    );
    clock.advance(2 * SECOND);
    const call = team.getCall();
    assert.equal(call.isLive, false);
    assert.equal(call.seconds, 230);
    assert.equal(call.lines.length, marrowby.call.lines.length);
    assert.deepEqual([call.people, call.hands], [[], []]);
    const edda = team.getView().people.find(({ id }) => id === 'edda');
    assert.equal(edda.state, 'away');
  });

  it('marks what was typed in its channel while it was live', () => {
    const marked = visit(handClock())
      .getView()
      .messages.filter(({ duringCall }) => duringCall);
    assert.deepEqual(
      marked.map(({ id }) => id),
      ['label-vote', 'keep-address']
    );
  });
});

describe('two windows', () => {
  /** Casey's window, ten seconds in, and then a guest's. */
  function two() {
    const clock = handClock(5000);
    const casey = visit(clock);
    clock.advance(10 * SECOND);
    const rowan = visit(clock, 'rowan');
    return { clock, casey, rowan };
  }
  const same = (a, b) => {
    const page = team => {
      const { messages, people, isPaused } = team.getView();
      return [messages, people, isPaused, team.getCall(), team.getTime()];
    };
    assert.deepEqual(page(a), page(b));
  };

  it('has the second join the first where it is', () => {
    const { clock, casey, rowan } = two();
    assert.equal(elapsed(rowan), 10 * SECOND);
    same(casey, rowan);
    clock.advance(30 * SECOND);
    same(casey, rowan);
  });

  it('shows a message from one in both, once, with one answer', () => {
    const { clock, casey, rowan } = two();
    rowan.post('haywain', 'Will the old labels still be right?');
    clock.advance(12 * SECOND);
    casey.post('haywain', 'Rowan sells a lot of these.');
    clock.advance(12 * SECOND);
    same(casey, rowan);
    const said = texts(casey, 'haywain');
    assert.equal(said.length, new Set(said).size);
    const ids = casey.getView().messages.map(({ id }) => id);
    assert.equal(ids.length, new Set(ids).size);
    // The question is answered out loud, in the call, and the remark in writing.
    assert.equal(ids.filter(id => id.endsWith('-answer')).length, 1);
    const aloud = casey.getCall().lines.filter(({ id }) => /-aloud$/.test(id));
    assert.equal(aloud.length, 1);
  });

  it('sends each thing once and never passes on what it heard', () => {
    const { clock, casey, rowan } = two();
    visit(clock, 'casey', 'third');
    notes.length = 0;
    rowan.post('haywain', 'Hello');
    rowan.setHand(true);
    casey.react('second-coat', '👍');
    clock.advance(60 * SECOND);
    assert.deepEqual(
      notes.map(({ kind, from }) => `${from} ${kind}`),
      ['rowan post', 'rowan mark', 'casey mark']
    );
  });

  it('shows the other window that someone is typing, until they stop', () => {
    const { clock, casey, rowan } = two();
    clock.advance(10 * SECOND);
    notes.length = 0;
    rowan.setTyping('haywain', true);
    clock.advance(SECOND);
    rowan.setTyping('haywain', true);
    assert.equal(notes.length, 1);
    assert.deepEqual(casey.getView().typing, [
      { who: 'rowan', channel: 'haywain' },
    ]);
    assert.deepEqual(rowan.getView().typing, []);
    // A person typing is no part of the script, so a pause leaves them be.
    casey.pause();
    assert.equal(casey.getView().typing.length, 1);
    clock.advance(3.5 * SECOND);
    assert.equal(casey.getView().typing.length, 1);
    clock.advance(SECOND);
    assert.deepEqual(casey.getView().typing, []);
    rowan.setTyping('haywain', true);
    rowan.post('haywain', 'There');
    assert.deepEqual(casey.getView().typing, []);
  });

  it('shares a raised hand and a reaction, up and down', () => {
    const { casey, rowan } = two();
    rowan.setHand(true);
    assert.deepEqual(
      casey.getCall().hands.map(({ who }) => who),
      ['rowan']
    );
    rowan.setHand(false);
    assert.deepEqual(casey.getCall().hands, []);
    const thumbs = team =>
      team
        .getView()
        .messages.find(({ id }) => id === 'launch-pack')
        .reactions.find(({ emoji }) => emoji === '👍').who;
    // Casey chose it before the visit, and takes it back.
    casey.react('launch-pack', '👍');
    assert.deepEqual(thumbs(rowan), ['greer', 'ludo', 'perrin']);
    rowan.react('launch-pack', '👍');
    assert.deepEqual(thumbs(casey), ['greer', 'ludo', 'perrin', 'rowan']);
  });

  it('pauses and plays in both', () => {
    const { clock, casey, rowan } = two();
    rowan.pause();
    clock.advance(30 * SECOND);
    assert.equal(casey.getView().isPaused, true);
    assert.equal(elapsed(casey), 10 * SECOND);
    casey.play();
    clock.advance(5 * SECOND);
    assert.equal(elapsed(rowan), 15 * SECOND);
    same(casey, rowan);
  });

  it('goes on while either is in view, and waits while neither is', () => {
    const { clock, casey, rowan } = two();
    casey.hide();
    clock.advance(20 * SECOND);
    casey.show();
    assert.equal(elapsed(casey), 30 * SECOND);
    same(casey, rowan);
    casey.hide();
    rowan.hide();
    clock.advance(600 * SECOND);
    rowan.show();
    clock.advance(SECOND);
    assert.equal(elapsed(rowan), 31 * SECOND);
    casey.show();
    same(casey, rowan);
  });

  it('counts the guest in while their window is open', () => {
    const { casey, rowan } = two();
    const isHere = () =>
      casey.getView().people.some(({ id }) => id === 'rowan');
    assert.equal(isHere(), true);
    assert.equal(casey.getCall().counts.reading, 3);
    rowan.setHand(true);
    rowan.stop();
    assert.equal(isHere(), false);
    assert.equal(casey.getCall().counts.reading, 2);
    assert.deepEqual(casey.getCall().hands, []);
  });

  it('waits when the one in view closes and leaves a hidden one', () => {
    const { clock, casey, rowan } = two();
    casey.hide();
    rowan.stop();
    clock.advance(60 * SECOND);
    casey.show();
    assert.equal(elapsed(casey), 10 * SECOND);
  });

  it('gives a window the team to itself where windows are kept apart', () => {
    vi.stubGlobal(
      'BroadcastChannel',
      class {
        constructor() {
          throw new Error('blocked');
        }
      }
    );
    const { clock, casey, rowan } = two();
    assert.equal(casey.getView().isShared, false);
    assert.equal(elapsed(rowan), 0);
    casey.post('orders', 'Any news?');
    clock.advance(10 * SECOND);
    assert.match(last(casey, 'orders'), /^perrin: /);
    assert.doesNotMatch(last(rowan, 'orders'), /^perrin: I’ll check/);
  });

  it('comes back into the visit when Back restores its page', () => {
    const { clock, casey, rowan } = two();
    casey.away();
    clock.advance(20 * SECOND);
    rowan.post('orders', 'Any news?');
    casey.back();
    assert.equal(casey.getView().isShared, true);
    same(casey, rowan);
    casey.pause();
    assert.equal(rowan.getView().isPaused, true);
  });

  it('joins the visit under way rather than bringing back its own', () => {
    const clock = handClock();
    const casey = visit(clock);
    clock.advance(10 * SECOND);
    casey.post('orders', 'From the first visit');
    casey.stop();
    clock.advance(60 * SECOND);
    const rowan = visit(clock, 'rowan');
    clock.advance(100 * SECOND);
    rowan.post('haywain', 'From the second visit');
    casey.start();
    assert.equal(elapsed(rowan), 100 * SECOND);
    assert.equal(last(rowan, 'haywain'), 'rowan: From the second visit');
    same(casey, rowan);
    assert.ok(!texts(casey, 'orders').includes('casey: From the first visit'));
  });

  it('is not taken back by a window that stood still for a while', () => {
    const { clock, casey, rowan } = two();
    // Casey's window stops, as a print dialog stops one, and Rowan's goes on.
    const { stall, resume } = casey;
    stall();
    clock.advance(20 * SECOND);
    rowan.post('haywain', 'Still here');
    resume();
    clock.advance(SECOND);
    assert.equal(elapsed(rowan), 31 * SECOND);
    assert.ok(texts(rowan, 'haywain').includes('rowan: Still here'));
    same(casey, rowan);
  });

  it('has a tab that was frozen join what went on without it', () => {
    const clock = handClock();
    const casey = visit(clock);
    clock.advance(10 * SECOND);
    casey.hide();
    casey.stall();
    clock.advance(600 * SECOND);
    const rowan = visit(clock, 'rowan');
    clock.advance(30 * SECOND);
    rowan.post('haywain', 'Hello?');
    casey.resume();
    assert.equal(elapsed(rowan), 30 * SECOND);
    assert.equal(last(rowan, 'haywain'), 'rowan: Hello?');
    same(casey, rowan);
  });

  it('waits, once a frozen tab wakes, for a window that closed meanwhile', () => {
    const { clock, casey, rowan } = two();
    casey.hide();
    clock.advance(5 * SECOND);
    casey.stall();
    rowan.post('haywain', 'Off now');
    clock.advance(5 * SECOND);
    rowan.stop();
    clock.advance(30 * SECOND);
    casey.resume();
    clock.advance(3 * SECOND);
    assert.ok(!casey.getView().people.some(({ id }) => id === 'rowan'));
    const before = elapsed(casey);
    clock.advance(60 * SECOND);
    casey.show();
    assert.equal(elapsed(casey), before);
  });

  it('lets go of a window that crashed', () => {
    const { clock, casey, rowan } = two();
    rowan.stall();
    casey.hide();
    clock.advance(3 * SECOND);
    assert.ok(!casey.getView().people.some(({ id }) => id === 'rowan'));
    clock.advance(60 * SECOND);
    casey.show();
    assert.ok(elapsed(casey) <= 13 * SECOND, String(elapsed(casey)));
  });

  it('settles on one clock and one mark in whichever order they arrive', () => {
    const clock = { id: 'a', born: 1, rev: 1, by: 'x' };
    const clocks = [
      clock,
      { ...clock, rev: 2 },
      { ...clock, rev: 2, by: 'y' },
      { ...clock, id: 'b' },
      { ...clock, id: 'c', born: 0 },
    ];
    for (const a of clocks)
      for (const b of clocks) assert.equal(laterVisit(a, b), laterVisit(b, a));
    const marks = [
      { rev: 1, by: 'x' },
      { rev: 1, by: 'y' },
      { rev: 2, by: 'x' },
    ];
    for (const a of marks)
      for (const b of marks) assert.equal(laterMark(a, b), laterMark(b, a));
  });
});

describe('a visit that is kept', () => {
  /** Casey's window, and what it last handed over to keep. */
  function keeping(clock, windowId = 'casey', options = {}) {
    let saved;
    const casey = visit(clock, 'casey', windowId, {
      ...options,
      onSave: given => (saved = structuredClone(given)),
    });
    return { casey, saved: () => saved };
  }
  const messageOf = (team, id) =>
    team.getView().messages.find(message => message.id === id);

  it('goes on after a reload with its posts, edits, reactions and time', () => {
    const clock = handClock();
    const { casey, saved } = keeping(clock);
    clock.advance(10 * SECOND);
    const id = casey.post('orders', 'Can one be redy before the launch?');
    casey.edit(id, 'Can one be ready before the launch?');
    casey.react('morning-orders', '🎉');
    clock.advance(20 * SECOND);
    const before = casey.getView().messages;
    casey.away();
    clock.advance(60 * SECOND);
    const again = keeping(clock, 'reloaded', { saved: saved() }).casey;
    assert.equal(elapsed(again), 30 * SECOND);
    assert.deepEqual(again.getView().messages, before);
    const mine = messageOf(again, id);
    assert.equal(mine.text, 'Can one be ready before the launch?');
    assert.equal(mine.isEdited, true);
    clock.advance(5 * SECOND);
    assert.equal(elapsed(again), 35 * SECOND);
  });

  it('is there from the first look, before it starts', () => {
    const saved = { at: 9000, posts: [post('p', 5000, 'Hello')], marks: [] };
    const team = createTeam({ script: marrowby, me: 'casey', saved });
    assert.equal(last(team, 'orders'), 'casey: Hello');
    assert.equal(elapsed(team), 9000);
  });

  it('hands over the visit as something is done, and as its window is left', () => {
    const clock = handClock();
    const { casey, saved } = keeping(clock);
    assert.equal(saved(), undefined);
    casey.post('orders', 'Hello');
    assert.equal(saved().posts.length, 1);
    clock.advance(3 * SECOND);
    assert.equal(saved().at, 0);
    casey.hide();
    assert.equal(saved().at, 3 * SECOND);
  });

  it('leaves the keeping to the window in view', () => {
    const clock = handClock();
    const { casey, saved } = keeping(clock);
    casey.hide();
    const kept = saved();
    casey.away();
    assert.equal(saved(), kept);
  });

  it('gives way to a visit that is open in another window', () => {
    const clock = handClock();
    const { casey } = keeping(clock);
    clock.advance(10 * SECOND);
    casey.post('orders', 'From the open window');
    const saved = { at: 0, posts: [post('old', 0, 'Kept')], marks: [] };
    const second = keeping(clock, 'second', { saved }).casey;
    assert.equal(last(second, 'orders'), 'casey: From the open window');
    assert.equal(messageOf(second, 'old'), undefined);
  });

  it('leaves out what was sent before its window heard of the restart', () => {
    const clock = handClock();
    const casey = visit(clock);
    const rowan = visit(clock, 'rowan');
    clock.advance(SECOND);
    casey.stall();
    rowan.post('orders', 'Sent just too soon');
    rowan.react('morning-orders', '🎉');
    casey.restart();
    casey.resume();
    const fresh = createTeam({ script: marrowby, me: 'casey' });
    for (const team of [casey, rowan])
      assert.deepEqual(team.getView().messages, fresh.getView().messages);
  });

  it('takes along what was done before the open visit answered', () => {
    const clock = handClock();
    const casey = visit(clock);
    clock.advance(10 * SECOND);
    casey.stall();
    const second = visit(clock, 'casey', 'second');
    second.stall();
    const id = second.post('orders', 'Quick off the mark');
    second.react('morning-orders', '🎉');
    casey.resume();
    second.resume();
    for (const team of [casey, second]) {
      assert.equal(elapsed(team), 10 * SECOND);
      assert.equal(messageOf(team, id)?.text, 'Quick off the mark');
      assert.ok(
        messageOf(team, 'morning-orders').reactions.some(
          ({ emoji, who }) => emoji === '🎉' && who.includes('casey')
        )
      );
    }
  });

  describe('in a window that comes back after another has gone on', () => {
    /** Two windows that keep one visit in one place. */
    function sharing() {
      const clock = handClock();
      let kept;
      const options = {
        saved: () => structuredClone(kept),
        onSave: given => {
          kept =
            given.posts.length || given.marks.length
              ? structuredClone(given)
              : undefined;
        },
      };
      const one = visit(clock, 'casey', 'one', options);
      const two = visit(clock, 'casey', 'two', options);
      return { clock, one, two, kept: () => kept };
    }

    it('takes up what the other kept, and keeps it', () => {
      const { clock, one, two, kept } = sharing();
      two.away();
      clock.advance(10 * SECOND);
      one.post('orders', 'Written while you were away');
      clock.advance(SECOND);
      one.away();
      clock.advance(60 * SECOND);
      two.back();
      assert.equal(last(two, 'orders'), 'casey: Written while you were away');
      assert.equal(elapsed(two), 11 * SECOND);
      two.hide();
      assert.equal(kept().posts.length, 1);
    });

    it('goes by the clock of a window that stayed open', () => {
      const { clock, one, two } = sharing();
      two.away();
      clock.advance(10 * SECOND);
      one.post('orders', 'Kept at ten seconds');
      clock.advance(10 * SECOND);
      two.back();
      assert.equal(elapsed(two), 20 * SECOND);
      one.post('orders', 'And one more');
      assert.equal(last(two, 'orders'), 'casey: And one more');
      clock.advance(30 * SECOND);
      assert.equal(elapsed(two), elapsed(one));
    });

    it('starts again when the other did', () => {
      const { clock, one, two, kept } = sharing();
      two.post('orders', 'Before the restart');
      clock.advance(10 * SECOND);
      two.away();
      one.restart();
      one.away();
      two.back();
      assert.equal(elapsed(two), 0);
      assert.equal(two.getRestarts(), 1);
      two.hide();
      assert.equal(kept(), undefined);
    });

    it('goes on as it was when nothing was ever kept', () => {
      const { clock, one, two } = sharing();
      one.away();
      clock.advance(10 * SECOND);
      two.away();
      two.back();
      assert.equal(elapsed(two), 10 * SECOND);
    });
  });

  it('changes only the words of a message of your own', () => {
    const clock = handClock();
    const casey = visit(clock);
    const rowan = visit(clock, 'rowan');
    const id = casey.post('orders', 'Two');
    const theirs = messageOf(casey, 'morning-orders').text;
    casey.edit('morning-orders', 'Mine now');
    rowan.edit(id, 'Rowan was here');
    casey.edit(id, '   ');
    assert.equal(messageOf(casey, 'morning-orders').text, theirs);
    assert.equal(messageOf(casey, id).text, 'Two');
    assert.equal(messageOf(casey, id).isEdited, undefined);
    casey.edit(id, 'Three');
    assert.equal(messageOf(rowan, id).text, 'Three');
    casey.edit(id, 'Two');
    assert.equal(messageOf(rowan, id).text, 'Two');
    assert.equal(messageOf(rowan, id).isEdited, undefined);
  });

  it('answers what a message first said, and raises no hand for an edit', () => {
    const clock = handClock();
    const casey = visit(clock);
    const id = casey.post('tea-break', 'Who had the biscuits?');
    const hands = casey.getCall().hands.length;
    casey.edit(id, 'What about the weather?');
    clock.advance(20 * SECOND);
    assert.match(last(casey, 'tea-break'), /The tin was empty/);
    assert.equal(casey.getCall().hands.length, hands);
  });

  it('starts again in every window, and stays started again', () => {
    const clock = handClock();
    const { casey, saved } = keeping(clock);
    const rowan = visit(clock, 'rowan');
    casey.post('orders', 'Hello');
    rowan.react('morning-orders', '🎉');
    clock.advance(30 * SECOND);
    casey.restart();
    for (const team of [casey, rowan]) {
      assert.equal(team.getRestarts(), 1);
      assert.equal(elapsed(team), 0);
      assert.equal(
        last(team, 'orders'),
        last(createTeam({ script: marrowby, me: 'casey' }), 'orders')
      );
    }
    assert.deepEqual(saved(), { at: 0, posts: [], marks: [] });
    clock.advance(10 * SECOND);
    const third = visit(clock, 'casey', 'third');
    for (const team of [casey, rowan, third])
      assert.equal(elapsed(team), 10 * SECOND);
    assert.equal(third.getRestarts(), 0);
  });
});

describe('a channel a visitor makes', () => {
  const SHOW = {
    id: 'autumn-show',
    name: 'Autumn show',
    icon: 'tent',
    about: 'One line',
    members: ['casey', 'edda', 'mabry'],
  };
  const says = (who, ...texts) => texts.map(text => ({ who, text }));
  const script = {
    ...marrowby,
    anywhere: {
      edda: { asked: says('edda', 'E1', 'E2'), told: says('edda', 'E3') },
      mabry: { asked: says('mabry', 'M1'), told: says('mabry', 'M2') },
      joss: { asked: says('joss', 'J1'), told: says('joss', 'J2') },
    },
  };
  const made = team => team.getView().channels.slice(marrowby.channels.length);
  const ask = (team, clock) => {
    team.post(SHOW.id, 'Where does the tent go?');
    clock.advance(20 * SECOND);
  };

  it('stands after the script’s own, which stay as they were', () => {
    const casey = visit(handClock());
    assert.deepEqual(casey.getView().channels, marrowby.channels);
    casey.addChannel(SHOW);
    assert.deepEqual(made(casey), [SHOW]);
    assert.ok(!marrowby.channels.some(({ id }) => id === SHOW.id));
  });

  it('is answered by whoever is in it, each in turn', () => {
    const clock = handClock();
    const casey = visit(clock, 'casey', 'casey', { script });
    casey.addChannel(SHOW);
    for (let time = 0; time < 3; time += 1) ask(casey, clock);
    assert.deepEqual(
      texts(casey, SHOW.id).filter(text => !text.startsWith('casey')),
      ['edda: E1', 'mabry: M1', 'edda: E2']
    );
  });

  it('stays quiet in a script that says nothing of it', () => {
    const clock = handClock();
    const casey = visit(clock);
    casey.addChannel(SHOW);
    ask(casey, clock);
    assert.equal(texts(casey, SHOW.id).length, 1);
  });

  it('changes nothing under an id that is taken', () => {
    const casey = visit(handClock());
    casey.addChannel({ ...SHOW, id: 'orders' });
    assert.deepEqual(made(casey), []);
    casey.addChannel(SHOW);
    casey.addChannel({ ...SHOW, name: 'Another' });
    assert.deepEqual(made(casey), [SHOW]);
  });

  it('shows in every window, and goes from them all with a restart', () => {
    const clock = handClock();
    const casey = visit(clock);
    const second = visit(clock, 'casey', 'second');
    second.addChannel(SHOW);
    const third = visit(clock, 'casey', 'third');
    for (const team of [casey, second, third])
      assert.deepEqual(made(team), [SHOW]);
    casey.restart();
    for (const team of [casey, second, third]) assert.deepEqual(made(team), []);
  });

  it('comes along when it was made before the open visit answered', () => {
    const clock = handClock();
    const casey = visit(clock);
    casey.stall();
    const second = visit(clock, 'casey', 'second');
    second.stall();
    second.addChannel(SHOW);
    casey.resume();
    second.resume();
    for (const team of [casey, second]) assert.deepEqual(made(team), [SHOW]);
  });

  it('is kept with the visit, and a visit kept without any still loads', () => {
    const clock = handClock();
    let saved;
    const onSave = given => (saved = structuredClone(given));
    const casey = visit(clock, 'casey', 'casey', { onSave });
    casey.addChannel(SHOW);
    casey.away();
    const again = visit(clock, 'casey', 'reloaded', { saved });
    assert.deepEqual(made(again), [SHOW]);
    again.away();
    const old = visit(clock, 'casey', 'old', {
      saved: { at: 0, posts: [post('p', 0, 'Hello')], marks: [] },
    });
    assert.equal(last(old, 'orders'), 'casey: Hello');
    assert.deepEqual(made(old), []);
  });

  it('joins a window that knows nothing of made channels', () => {
    const clock = handClock();
    const casey = visit(clock);
    const line = [...open].at(-1);
    const hear = line.onmessage;
    // As a page opened before this was written sends what it holds.
    line.onmessage = ({ data }) => {
      const held = data.held && { ...data.held };
      delete held?.channels;
      hear({ data: held ? { ...data, held } : data });
    };
    visit(clock, 'casey', 'second');
    assert.deepEqual(made(casey), []);
  });

  it('keeps the one made first when two windows make it at once', () => {
    const first = { ...SHOW, at: 5, by: 'b' };
    const later = { ...SHOW, at: 9, by: 'a' };
    const beside = { ...SHOW, at: 5, by: 'a' };
    for (const [one, other, stands] of [
      [first, later, first],
      [first, beside, beside],
    ]) {
      assert.equal(firstMade(one, other), stands);
      assert.equal(firstMade(other, one), stands);
    }
  });
});

describe('the Marrowby script', () => {
  const { people, channels, earlier, beats, replies, call } = marrowby;
  const channelOf = id => channels.find(channel => channel.id === id);
  const typed = [...earlier, ...beats.filter(({ kind }) => kind === 'post')];
  const answers = Object.entries(replies).flatMap(([channel, given]) =>
    [
      ...given.topics.flatMap(({ says }) => says),
      ...given.asked,
      ...given.told,
    ].map(answer => ({ channel, ...answer }))
  );

  it('has nobody speak or react where they are not', () => {
    for (const { channel, who, text } of [...typed, ...answers])
      assert.ok(channelOf(channel).members.includes(who), `${who}: ${text}`);
    for (const { channel, react } of answers)
      if (react) assert.ok(channelOf(channel).members.includes(react.who));
    const channelOfMessage = new Map(typed.map(m => [m.id, m.channel]));
    for (const beat of beats.filter(({ kind }) => kind === 'react')) {
      const channel = channelOfMessage.get(beat.message);
      assert.ok(channelOf(channel).members.includes(beat.who), beat.message);
    }
  });

  it('never acts for a visitor', () => {
    const visitors = ['casey', 'rowan'];
    const acts = [
      ...beats,
      ...answers,
      ...answers.flatMap(({ react }) => react ?? []),
      ...call.lines,
    ];
    for (const { who } of acts) assert.ok(!visitors.includes(who));
  });

  it('counts each channel as its line does, and has it answer', () => {
    for (const { id, about, members } of channels) {
      assert.equal(Number.parseInt(about), members.length, id);
      assert.equal(new Set(members).size, members.length);
      for (const member of members)
        assert.ok(people.some(person => person.id === member));
      assert.ok(replies[id].asked.length && replies[id].told.length, id);
    }
  });

  it('names each message once, and threads and quotes that exist', () => {
    const ids = typed.map(({ id }) => id);
    assert.equal(new Set(ids).size, ids.length);
    for (const { thread, quotes } of typed) {
      if (thread) assert.ok(ids.includes(thread));
      if (quotes) assert.ok(call.lines.some(({ id }) => id === quotes));
    }
  });

  it('has one person speak at a time, all of them in the call', () => {
    call.lines.forEach((line, k) => {
      assert.ok(line.from < line.to, line.id);
      if (k > 0) assert.ok(call.lines[k - 1].to <= line.from, line.id);
      const { people } = callAt(call, line.from);
      const speaker = people.find(({ who }) => who === line.who);
      assert.equal(speaker?.part, 'talking', line.id);
    });
    assert.equal(call.ends, call.lines.at(-1).to);
  });

  it('has nobody type here while they are still typing elsewhere', () => {
    const spells = beats
      .filter(({ kind }) => kind === 'post')
      .map(({ who, at, typing }) => ({ who, from: at - typing, to: at }));
    for (const a of spells)
      for (const b of spells)
        if (a !== b && a.who === b.who)
          assert.ok(a.to <= b.from || b.to <= a.from);
    for (const { from } of spells) assert.ok(from >= 0);
  });
});
