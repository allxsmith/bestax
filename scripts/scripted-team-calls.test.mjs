// Tests what visitors do in the scripted team's calls: a question answered out
// loud, something said, a hand up, how they're in it, knocks and their three
// answers, and what a private call keeps to itself.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';
import { handClock } from '../templates/_blocks/scripted-team/src/clock.ts';
import { marrowby } from '../templates/_blocks/scripted-team/src/marrowby.ts';
import {
  callHearing,
  push,
} from '../templates/_blocks/scripted-team/src/speech.ts';
import { createTeam } from '../templates/_blocks/scripted-team/src/team.ts';

const SECOND = 1000;
const LABEL = marrowby.call.id;
const LAUNCH = marrowby.call.channel;

/** Every channel open on the line between windows. */
let open;
class FakeChannel {
  constructor(name) {
    this.name = name;
    open.add(this);
  }
  postMessage(note) {
    for (const other of [...open])
      if (other !== this && other.name === this.name)
        other.onmessage?.({ data: structuredClone(note) });
  }
  close() {
    open.delete(this);
  }
}

beforeEach(() => {
  open = new Set();
  const page = new EventTarget();
  page.visibilityState = 'visible';
  vi.stubGlobal('BroadcastChannel', FakeChannel);
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', page);
});
afterEach(() => vi.unstubAllGlobals());

const teal = {
  id: 'teal',
  from: 'mabry',
  to: 'casey',
  at: 40,
  waits: 60,
  reason: 'Can you check the teal with me?',
  minutes: 3,
  channel: 'dm-mabry',
  isPrivate: true,
  writeIn: 'dm-mabry',
  says: {
    soon: 'Ten minutes, then.',
    writing: 'In writing is fine.',
    missed: 'I knocked about the teal.',
  },
  lines: ['Thanks for picking up.', 'I’ve got the panel in front of me.'],
};
const people = marrowby.people.filter(
  ({ id, isGuest }) => id !== 'casey' && !isGuest
);
const script = {
  ...marrowby,
  channels: [
    ...marrowby.channels,
    ...people.map(({ id, name }) => ({
      id: `dm-${id}`,
      name,
      icon: 'user',
      about: '',
      members: ['casey', id],
    })),
  ],
  replies: {
    ...marrowby.replies,
    ...Object.fromEntries(
      people.map(({ id }) => [
        `dm-${id}`,
        {
          topics: [],
          asked: [{ who: id, text: 'I think so.' }],
          told: [{ who: id, text: 'Good.' }],
        },
      ])
    ),
  },
  knocks: [teal],
};

function visit(clock, me = 'casey', options = {}) {
  const team = createTeam({ script, me, clock, windowId: me, ...options });
  const stop = team.start();
  return Object.assign(team, { stop });
}
/** A window alone, some seconds in, out of earshot of those before it. */
const at = (seconds, options) => {
  open.clear();
  const clock = handClock();
  const team = visit(clock, 'casey', options);
  clock.advance(seconds * SECOND);
  return { clock, team };
};
const callOf = (team, id = LABEL) => team.getCalls().find(one => one.id === id);
const knockOf = (team, id) =>
  team.getView().knocks.find(one => one.id === id)?.state;
const written = (team, channel) =>
  team
    .getView()
    .messages.filter(message => message.channel === channel)
    .map(({ who, text }) => `${who}: ${text}`);
const ask = (to, more = {}) => ({
  to,
  reason: 'Where should the rack label sit?',
  minutes: 5,
  channel: `dm-${to}`,
  isPrivate: true,
  writeIn: `dm-${to}`,
  ...more,
});

describe('a question in the call', () => {
  it('is answered out loud by someone talking in it, and not in writing', () => {
    const { clock, team } = at(40);
    const id = team.post('haywain', 'How heavy is the bike itself?');
    clock.advance(20 * SECOND);
    const line = team.getCall().lines.find(one => one.id === `${id}-aloud`);
    assert.equal(line.who, 'greer');
    assert.match(line.text, /^Casey’s asking what the bike weighs/);
    clock.advance(30 * SECOND);
    const messages = team.getView().messages;
    assert.ok(messages.some(message => message.id === id));
    assert.ok(!messages.some(message => message.id === `${id}-answer`));
  });

  it('holds back what follows, and never moves what was said or is being said', () => {
    for (let second = 0; second < 160; second += 3) {
      const { clock, team } = at(second);
      const before = team.getCall().lines;
      team.post('haywain', 'What does it weigh?');
      const after = team.getCall().lines;
      assert.deepEqual(after.slice(0, before.length), before);
      clock.advance(300 * SECOND);
      const { lines } = team.getCall();
      lines.forEach((line, k) => {
        if (k) assert.ok(lines[k - 1].to <= line.from, `${second} ${line.id}`);
      });
      for (const line of marrowby.call.lines)
        assert.ok(lines.some(({ id }) => id === line.id));
    }
  });

  it('runs on no longer than the call said it would take', () => {
    const { clock, team } = at(2);
    for (let k = 0; k < 30; k += 1) {
      team.post('haywain', 'Is that so?');
      clock.advance(5 * SECOND);
    }
    clock.advance(200 * SECOND);
    const { seconds, lines } = team.getCall();
    assert.ok(seconds > marrowby.call.ends && seconds <= 300, String(seconds));
    assert.equal(lines.at(-1).text, 'Nearly.');
    // What the call left over is answered in writing.
    const ids = team.getView().messages.map(({ id }) => id);
    assert.ok(ids.some(id => id.endsWith('-answer')));
  });

  it('leaves a remark, a thread and another channel to be answered in writing', () => {
    const { clock, team } = at(5);
    team.post('haywain', 'The right one looks good to me.');
    team.post('haywain', 'Is it dry?', { thread: 'teal-sample' });
    team.post('paint', 'Is it dry?');
    clock.advance(100 * SECOND);
    assert.ok(team.getCall().lines.every(({ id }) => !id.endsWith('-aloud')));
    assert.equal(team.getCall().lines.length > 10, true);
  });

  it('has what waits for the call come after it, however long it ran', () => {
    const { clock, team } = at(5);
    for (let k = 0; k < 6; k += 1) team.post('haywain', 'Is that so?');
    clock.advance(400 * SECOND);
    const { seconds } = team.getCall();
    const ended = (marrowby.call.openedAt - marrowby.start) / 1000 + seconds;
    const yes = team.getView().messages.find(({ id }) => id === 'printer-yes');
    assert.ok((yes.at - marrowby.start) / 1000 > ended);
    assert.ok(callOf(team, 'between-two').openedAt > yes.at);
  });
});

describe('a part in the call', () => {
  it('is counted for everyone, in both windows', () => {
    const clock = handClock();
    const casey = visit(clock);
    const rowan = visit(clock, 'rowan');
    casey.setPart(LABEL, 'listening');
    rowan.setPart(LABEL, 'talking');
    for (const team of [casey, rowan]) {
      const { people, counts } = callOf(team);
      const part = who => people.find(person => person.who === who)?.part;
      assert.deepEqual(
        [part('casey'), part('rowan')],
        ['listening', 'talking']
      );
      assert.deepEqual(counts, { talking: 4, listening: 2, reading: 1 });
    }
    rowan.stop();
    clock.advance(SECOND);
    assert.equal(callOf(casey).counts.talking, 3);
  });

  it('lets someone leave and come back, and a host bring someone up', () => {
    const { team } = at(1);
    team.setPart(LABEL, null);
    assert.ok(!callOf(team).people.some(({ who }) => who === 'casey'));
    team.setPart(LABEL, 'reading');
    team.setPart(LABEL, 'talking', 'mabry');
    const { people } = callOf(team);
    assert.equal(people.find(({ who }) => who === 'mabry').part, 'talking');
    assert.equal(people.find(({ who }) => who === 'casey').part, 'reading');
  });

  it('is kept over a reload, and the hand with it', () => {
    let kept;
    const { team } = at(5, { onSave: visit => (kept = visit) });
    team.setPart(LABEL, 'listening');
    team.setHand(true);
    team.stop();
    const again = visit(handClock(), 'casey', {
      saved: JSON.parse(JSON.stringify(kept)),
    });
    const me = callOf(again).people.find(({ who }) => who === 'casey');
    assert.equal(me.part, 'listening');
    assert.equal(me.handAt, 65);
  });

  it('takes a visit kept before any of this', () => {
    const { team } = at(0, {
      saved: {
        at: 9000,
        posts: [
          {
            id: 'old-1',
            who: 'casey',
            channel: 'haywain',
            text: 'Is it dry?',
            at: 4000,
            sent: 1,
          },
        ],
        marks: [
          {
            key: 'hand:casey',
            who: 'casey',
            isOn: true,
            at: 5000,
            rev: 1,
            by: 'old',
          },
        ],
      },
    });
    assert.ok(team.getView().messages.some(({ id }) => id === 'old-1'));
    assert.deepEqual(
      team.getCall().hands.map(({ who }) => who),
      ['casey']
    );
  });

  it('has what they say heard, and answered', () => {
    const { clock, team } = at(5);
    assert.equal(team.say(LABEL, 'Hello'), undefined);
    team.setPart(LABEL, 'talking');
    const id = team.say(LABEL, 'Does the weight include the battery?');
    clock.advance(20 * SECOND);
    const { lines } = team.getCall();
    const mine = lines.findIndex(line => line.id === id);
    assert.equal(lines[mine].who, 'casey');
    assert.equal(lines[mine + 1].id, `${id}-aloud`);
    assert.ok(!team.getView().messages.some(message => message.id === id));
  });

  it('calls on a hand once, and takes it down as they talk', () => {
    const { clock, team } = at(5);
    team.setHand(true);
    clock.advance(SECOND);
    assert.ok(callOf(team).people.some(({ handAt }) => handAt === 65));
    clock.advance(15 * SECOND);
    const called = () =>
      team.getCall().lines.filter(({ text }) => /^Casey, your hand/.test(text));
    assert.equal(called().length, 1);
    team.setPart(LABEL, 'talking');
    assert.deepEqual(team.getCall().hands, []);
    team.setHand(true);
    clock.advance(20 * SECOND);
    assert.equal(called().length, 1);
  });
});

describe('a knock on a visitor’s door', () => {
  it('waits, and becomes a message when nobody answers', () => {
    const { clock, team } = at(39);
    assert.equal(knockOf(team, 'teal'), undefined);
    clock.advance(SECOND);
    assert.equal(knockOf(team, 'teal'), 'waiting');
    clock.advance(61 * SECOND);
    assert.equal(knockOf(team, 'teal'), 'missed');
    clock.advance(10 * SECOND);
    assert.deepEqual(written(team, 'dm-mabry'), [`mabry: ${teal.says.missed}`]);
  });

  it('opens the call now, for as long as it said', () => {
    const { clock, team } = at(45);
    team.answerKnock('teal', 'now');
    clock.advance(4 * SECOND);
    const call = callOf(team, 'teal');
    assert.equal(call.title, teal.reason);
    assert.deepEqual(call.counts, { talking: 2, listening: 0, reading: 0 });
    assert.equal(call.lines[0].text, teal.lines[0]);
    const id = team.say('teal', 'Is it greener under the lamp?');
    clock.advance(20 * SECOND);
    const aloud = callOf(team, 'teal').lines.find(
      line => line.id === `${id}-aloud`
    );
    assert.equal(aloud.who, 'mabry');
    clock.advance(160 * SECOND);
    const ended = callOf(team, 'teal');
    assert.deepEqual([ended.isLive, ended.seconds], [false, 180]);
    assert.equal(ended.lines.at(-1).text, marrowby.doors.mabry.bye);
  });

  it('ends the call as either of them leaves, in the middle of a line', () => {
    const { clock, team } = at(45);
    team.answerKnock('teal', 'now');
    clock.advance(2 * SECOND);
    team.setPart('teal', null);
    clock.advance(SECOND);
    const call = callOf(team, 'teal');
    assert.equal(call.isLive, false);
    assert.match(call.lines[0].text, /^Thanks.*…$/);
    clock.advance(200 * SECOND);
    assert.equal(callOf(team, 'teal').lines.length, 1);
  });

  it('is put off ten minutes, and comes back then', () => {
    const { clock, team } = at(45);
    team.answerKnock('teal', 'soon');
    clock.advance(10 * SECOND);
    assert.deepEqual(written(team, 'dm-mabry'), [`mabry: ${teal.says.soon}`]);
    clock.advance(589 * SECOND);
    assert.equal(knockOf(team, 'teal~2'), undefined);
    clock.advance(SECOND);
    assert.equal(knockOf(team, 'teal~2'), 'waiting');
    team.answerKnock('teal~2', 'now');
    clock.advance(SECOND);
    assert.equal(callOf(team, 'teal~2').isLive, true);
  });

  it('goes on in writing, and takes one answer', () => {
    const { clock, team } = at(45);
    team.answerKnock('teal', 'writing');
    team.answerKnock('teal', 'now');
    clock.advance(10 * SECOND);
    assert.equal(knockOf(team, 'teal'), 'writing');
    assert.deepEqual(written(team, 'dm-mabry'), [
      `mabry: ${teal.says.writing}`,
    ]);
    assert.equal(callOf(team, 'teal'), undefined);
  });

  it('is held without running out, until it’s let go', () => {
    const { clock, team } = at(45);
    team.holdKnock('teal');
    clock.advance(500 * SECOND);
    assert.equal(knockOf(team, 'teal'), 'held');
    assert.deepEqual(written(team, 'dm-mabry'), []);
    team.releaseKnocks();
    assert.equal(knockOf(team, 'teal'), 'waiting');
    clock.advance(61 * SECOND);
    assert.equal(knockOf(team, 'teal'), 'missed');
  });
});

describe('a visitor’s knock', () => {
  const after = (to, seconds = 0) => {
    const { clock, team } = at(seconds);
    const id = team.knock(ask(to));
    assert.equal(knockOf(team, id), 'waiting');
    clock.advance(12 * SECOND);
    return { clock, team, id };
  };

  it('is answered by what they’re doing', () => {
    // Reading along, talking, loading vans, and on a train.
    for (const [to, answer] of [
      ['mabry', 'now'],
      ['greer', 'soon'],
      ['ludo', 'soon'],
      ['joss', 'writing'],
      ['edda', 'writing'],
    ]) {
      const { team, id } = after(to);
      assert.equal(knockOf(team, id), answer, to);
      assert.equal(Boolean(callOf(team, id)), answer === 'now', to);
      const said = answer === 'now' ? [] : [marrowby.doors[to][answer]];
      assert.deepEqual(
        written(team, `dm-${to}`),
        said.map(text => `${to}: ${text}`)
      );
    }
    assert.equal(knockOf(...Object.values(after('edda', 30)).slice(1)), 'soon');
  });

  it('can be taken back, before the answer or before they knock back', () => {
    const { clock, team } = at(1);
    const id = team.knock(ask('mabry'));
    clock.advance(SECOND);
    team.stopKnock(id);
    clock.advance(20 * SECOND);
    assert.equal(knockOf(team, id), 'stopped');
    assert.equal(callOf(team, id), undefined);

    const later = after('greer');
    later.team.stopKnock(later.id);
    later.clock.advance(700 * SECOND);
    assert.equal(knockOf(later.team, `${later.id}~2`), undefined);
  });

  it('is knocked back in ten minutes', () => {
    const { clock, team, id } = after('greer');
    clock.advance(600 * SECOND);
    const back = team.getView().knocks.find(one => one.id === `${id}~2`);
    assert.deepEqual(
      [back.from, back.to, back.state],
      ['greer', 'casey', 'waiting']
    );
  });

  it('opens a call a channel can read along with', () => {
    const { clock, team } = at(5);
    const id = team.knock(ask('mabry', { channel: 'paint', isPrivate: false }));
    clock.advance(10 * SECOND);
    team.post('paint', 'Is anyone reading this?');
    const message = team.getView().messages.at(-1);
    assert.equal(message.call, id);
    assert.equal(callOf(team, id).canRead, true);
    const stranger = visit(clock, 'joss');
    assert.equal(callOf(stranger, id).title, ask('mabry').reason);
  });

  it('leaves the call they were listening to', () => {
    const { clock, team } = at(5);
    team.setPart(LABEL, 'talking');
    const id = team.knock(ask('mabry'));
    clock.advance(10 * SECOND);
    team.setPart(id, 'talking');
    team.setPart(LABEL, 'listening');
    assert.equal(callOf(team, id).isLive, false);
  });
});

describe('a private call', () => {
  const REASON = 'Is the long rack too long?';
  const WORDS = 'I think we measured it twice and wrote it down once.';

  it('shows others who is in it and for how long, and nothing else', () => {
    const clock = handClock();
    const casey = visit(clock);
    const ludo = visit(clock, 'ludo');
    const rowan = visit(clock, 'rowan');
    const id = casey.knock(ask('mabry', { reason: REASON }));
    clock.advance(6 * SECOND);
    casey.say(id, WORDS);
    clock.advance(20 * SECOND);
    assert.match(JSON.stringify(casey.getCalls()), /measured it twice/);
    for (const team of [ludo, rowan]) {
      const call = callOf(team, id);
      assert.equal(call.canRead, false);
      assert.deepEqual(
        call.people.map(({ who }) => who),
        ['casey', 'mabry']
      );
      assert.ok(call.seconds > 20);
      const shown = JSON.stringify([
        team.getCalls(),
        team.getCall(),
        team.getView(),
      ]);
      assert.ok(!shown.includes(REASON));
      assert.ok(!shown.includes('measured'));
      assert.ok(!shown.includes(marrowby.doors.mabry.now));
      const person = team.getView().people.find(one => one.id === 'mabry');
      assert.equal(person.now, 'In a private call');
    }
    ludo.setPart(id, 'reading');
    assert.equal(callOf(ludo, id).canRead, false);
    // A guest it was shared with reads it once they come in.
    rowan.setPart(id, 'reading');
    assert.equal(callOf(rowan, id).title, REASON);
  });

  it('keeps what is typed in it from everyone outside, in a shared channel', () => {
    const clock = handClock();
    const casey = visit(clock);
    const ludo = visit(clock, 'ludo');
    const id = casey.knock(ask('mabry', { channel: LAUNCH, reason: REASON }));
    clock.advance(6 * SECOND);
    assert.equal(callOf(casey, id).channel, LAUNCH);
    const typed = casey.post(LAUNCH, 'Is the secret crate too long?', {
      call: id,
    });
    clock.advance(SECOND);
    const [line] = callOf(casey, id).lines;
    casey.post(LAUNCH, 'The secret drawing says so.', { quotes: line.id });
    casey.post(LAUNCH, 'And a secret thread.', { thread: typed });
    clock.advance(60 * SECOND);
    const mine = casey.getView().messages;
    assert.equal(mine.find(one => one.id === typed).call, id);
    assert.equal(mine.filter(({ text }) => /secret/.test(text)).length, 3);
    const secret = mine.filter(
      one => one.quotes === line.id || one.thread === typed || one.id === typed
    );
    const seen = ludo.getView().messages;
    for (const { id } of secret) assert.ok(!seen.some(one => one.id === id));
    assert.ok(
      !JSON.stringify([ludo.getView(), ludo.getCalls()]).match(/secret/)
    );
  });

  it('and any other holds what is typed in it from a guest outside', () => {
    const clock = handClock();
    const script = {
      ...marrowby,
      calls: [
        ...(marrowby.calls ?? []),
        {
          ...marrowby.call,
          id: 'open-one',
          channel: 'orders',
          openedAt: marrowby.start,
          lines: marrowby.call.lines.map(one => ({
            ...one,
            id: `open-${one.id}`,
          })),
          moves: [{ at: 0, who: 'greer', part: 'talking' }],
        },
      ],
    };
    const open = me => visit(clock, me, { script });
    const casey = open('casey');
    const ludo = open('ludo');
    const rowan = open('rowan');
    clock.advance(40 * SECOND);
    assert.equal(callOf(rowan, 'open-one').canRead, false);
    const typed = casey.post('orders', 'A secret order number?', {
      call: 'open-one',
    });
    const [line] = callOf(casey, 'open-one').lines;
    const quoting = casey.post('orders', 'As you said.', { quotes: line.id });
    const reply = casey.post('orders', 'The secret one.', { thread: typed });
    const beside = casey.post('orders', 'Crate nine is packed.');
    const isTypingTo = team =>
      team.getView().typing.some(one => one.channel === 'orders');
    let wasTyping = false;
    for (let k = 0; k < 90; k++) {
      clock.advance(SECOND);
      wasTyping ||= isTypingTo(ludo);
      // Nor is there a sign of an answer that only the others will see.
      for (const { id } of rowan.getView().messages)
        assert.ok(![typed, quoting, reply].includes(id));
    }
    const ids = team => team.getView().messages.map(({ id }) => id);
    // The team sees all of it, and the channel's own goes on for everyone.
    for (const id of [typed, quoting, reply, beside])
      assert.ok(ids(ludo).includes(id));
    assert.ok(ids(rowan).includes(beside));
    const held = ids(ludo).filter(id => !ids(rowan).includes(id));
    const answers = ids(ludo).filter(id => /^casey.*-answer$/.test(id));
    assert.ok(answers.length > 0, 'the team answered in writing');
    for (const id of answers)
      assert.equal(held.includes(id), id !== `${beside}-answer`);
    // A guest asked into a call reads what is typed in it.
    const { channel, id } = marrowby.call;
    const asked = casey.post(channel, 'Rowan, is it warm enough?', {
      call: id,
    });
    clock.advance(SECOND);
    assert.equal(callOf(rowan, id).canRead, true);
    assert.ok(ids(rowan).includes(asked));
    assert.ok(wasTyping);
  });

  it('keeps what was said in it too late to be heard', () => {
    const clock = handClock();
    const casey = visit(clock);
    const ludo = visit(clock, 'ludo');
    const id = casey.knock(ask('mabry', { channel: LAUNCH, minutes: 3 }));
    clock.advance(6 * SECOND);
    while (callOf(casey, id).seconds < 177) clock.advance(SECOND);
    // The second has to wait for the first, which is past the end.
    casey.say(id, 'One more thing about the rack before we have to go.');
    const said = casey.say(id, 'And one last secret.');
    clock.advance(20 * SECOND);
    assert.ok(casey.getView().messages.some(one => one.id === said));
    assert.ok(!ludo.getView().messages.some(one => one.id === said));
  });

  it('holds nothing of what the channel writes meanwhile', () => {
    const clock = handClock();
    const casey = visit(clock);
    const ludo = visit(clock, 'ludo');
    const id = casey.knock(ask('mabry', { channel: 'frames' }));
    clock.advance(6 * SECOND);
    const beside = ludo.post('frames', 'The long jig is free.');
    const own = casey.post('frames', 'Thanks, I’ll take it.');
    clock.advance(SECOND);
    assert.equal(callOf(casey, id).isLive, true);
    for (const team of [casey, ludo])
      for (const post of [beside, own]) {
        const message = team.getView().messages.find(one => one.id === post);
        assert.equal(message.call, undefined);
      }
  });

  it('between two of the team is there after the label call', () => {
    const { clock, team } = at(200);
    assert.equal(callOf(team, 'between-two'), undefined);
    clock.advance(10 * SECOND);
    const call = callOf(team, 'between-two');
    assert.deepEqual(
      [call.isLive, call.canRead, call.title, call.channel],
      [true, false, undefined, 'front-desk']
    );
  });
});

it('hears nothing in a call nobody added to', () => {
  const { call, said, answered } = callHearing(script, script.call, [], []);
  assert.deepEqual(call, script.call);
  assert.deepEqual([said.size, answered.size], [0, 0]);
});

describe('calls that would run into each other', () => {
  const knocked = (to, seconds, more) => {
    const { clock, team } = at(seconds);
    const id = team.knock(ask(to, more));
    clock.advance(6 * SECOND);
    assert.equal(callOf(team, id).isLive, true);
    return { clock, team, id };
  };

  it('keep what was answered once one of them has left', () => {
    const { clock, team, id } = knocked('mabry', 5, { minutes: 3 });
    clock.advance(10 * SECOND);
    const mine = team.say(id, 'Is it greener under the lamp?');
    const isAnswered = () =>
      callOf(team, id).lines.some(
        line => line.id === `${mine}-aloud` && line.isOver
      );
    for (let k = 0; k < 40 && !isAnswered(); k++) clock.advance(SECOND / 2);
    assert.ok(isAnswered());
    team.setPart(id, null);
    clock.advance(SECOND);
    assert.equal(callOf(team, id).isLive, false);
    assert.ok(isAnswered());
  });

  it('keep what is said as they end', () => {
    const { clock, team } = at(167);
    team.setPart(LABEL, 'talking');
    const last = team.say(LABEL, 'Thanks all');
    clock.advance(8 * SECOND);
    assert.equal(callOf(team).lines.find(({ id }) => id === last).isOver, true);

    // Left before it could be said, so it's written down instead.
    const { clock: later, team: two, id } = knocked('mabry', 5);
    later.advance(2 * SECOND);
    const unsaid = two.say(id, 'One more thing');
    two.setPart(id, null);
    later.advance(SECOND);
    assert.ok(two.getView().messages.some(message => message.id === unsaid));
  });

  it('hold back the knock of someone who is talking with them', () => {
    const { clock, team, id } = knocked('mabry', 5);
    clock.advance(60 * SECOND);
    assert.equal(knockOf(team, 'teal'), undefined);
    team.setPart(id, null);
    clock.advance(6 * SECOND);
    assert.equal(knockOf(team, 'teal'), 'waiting');
    // In the order they were made, so the last is the one to show.
    assert.deepEqual(
      team.getView().knocks.map(one => one.id),
      [id, 'teal']
    );
  });

  it('drop a knock that waits, once they’re in a call together', () => {
    const { clock, team } = at(41);
    const id = team.knock(ask('mabry'));
    clock.advance(6 * SECOND);
    assert.equal(callOf(team, id).isLive, true);
    assert.equal(knockOf(team, 'teal'), 'stopped');
    clock.advance(100 * SECOND);
    assert.deepEqual(
      written(team, 'dm-mabry').filter(text => text.includes('knocked')),
      []
    );
  });

  it('hold back a call of the team’s own', () => {
    const { clock, team, id } = knocked('greer', 172);
    clock.advance(60 * SECOND);
    assert.equal(callOf(team, 'between-two'), undefined);
    team.setPart(id, null);
    clock.advance(6 * SECOND);
    assert.equal(callOf(team, 'between-two').isLive, true);
  });

  it('answer a question once', () => {
    const { clock, team } = at(5);
    const id = team.knock(ask('mabry', { channel: LAUNCH, isPrivate: false }));
    clock.advance(12 * SECOND);
    const asked = team.post(LAUNCH, 'Does the weight include the battery?');
    clock.advance(20 * SECOND);
    const aloud = team
      .getCalls()
      .filter(({ lines }) => lines.some(line => line.id === `${asked}-aloud`));
    assert.deepEqual(
      aloud.map(call => call.id),
      [LABEL]
    );
    const message = team.getView().messages.find(one => one.id === asked);
    assert.equal(message.call, LABEL);
    assert.equal(callOf(team, id).isLive, true);
  });

  it('end only as one of the two leaves', () => {
    const clock = handClock();
    const casey = visit(clock);
    const rowan = visit(clock, 'rowan');
    clock.advance(5 * SECOND);
    const id = casey.knock(ask('mabry', { channel: LAUNCH, isPrivate: false }));
    clock.advance(8 * SECOND);
    rowan.setPart(id, 'listening');
    clock.advance(SECOND);
    rowan.setPart(id, null);
    clock.advance(SECOND);
    assert.equal(callOf(casey, id).isLive, true);
  });
});

describe('what a call leaves behind', () => {
  it('hangs a reply and its answer on one spoken line', () => {
    const { clock, team: casey } = at(200);
    casey.post(LAUNCH, 'How many boxes is that?', { quotes: 'said-27' });
    casey.post(LAUNCH, 'In the thread, then.', {
      thread: 'printer-yes',
      quotes: 'said-25',
    });
    clock.advance(40 * SECOND);
    const hung = casey.getView().messages.filter(({ quotes }) => quotes);
    const mine = hung.filter(({ who }) => who === 'casey');
    assert.deepEqual(
      mine.map(({ quotes, thread }) => [quotes, thread]),
      [
        ['said-27', undefined],
        ['said-25', 'printer-yes'],
      ]
    );
    const answer = id => hung.find(one => one.id === `${id}-answer`);
    assert.equal(answer(mine[0].id).quotes, 'said-27');
    assert.equal(answer(mine[1].id).quotes, 'said-25');
  });

  it('keeps a decision, changes it and takes it back, in every window', () => {
    const saves = [];
    const clock = handClock();
    const casey = visit(clock, 'casey', { onSave: kept => saves.push(kept) });
    const edda = visit(clock, 'edda');
    casey.setDecision('ten-back', { state: 'confirmed', owner: 'perrin' });
    const [decided] = edda.getView().decisions;
    assert.equal(decided.state, 'confirmed');
    assert.equal(decided.owner, 'perrin');
    assert.equal(decided.who, 'casey');
    const saved = structuredClone(saves.at(-1));
    edda.setDecision('ten-back', { state: 'declined' });
    assert.equal(casey.getView().decisions.length, 1);
    assert.equal(casey.getView().decisions[0].state, 'declined');
    casey.setDecision('ten-back', null);
    assert.deepEqual(edda.getView().decisions, []);
    casey.setDecision('ten-back', { state: 'confirmed' });
    casey.restart();
    assert.deepEqual(casey.getView().decisions, []);
    open.clear();
    const again = createTeam({ script, me: 'casey', clock, saved });
    assert.equal(again.getView().decisions[0].owner, 'perrin');
  });

  it('puts nobody’s hand up as they settle a decision', () => {
    const { team: casey } = at(60);
    casey.setPart('talking');
    casey.setDecision('ten-back', { state: 'confirmed' });
    assert.deepEqual(callOf(casey).hands, []);
  });

  it('answers a reply to one sentence in writing while a call is live', () => {
    const { clock, team: casey } = at(60);
    casey.post(LAUNCH, 'How many boxes is that?', { quotes: 'said-7' });
    clock.advance(40 * SECOND);
    const [mine] = casey
      .getView()
      .messages.filter(({ who, quotes }) => who === 'casey' && quotes);
    assert.ok(!callOf(casey).lines.some(({ id }) => id === `${mine.id}-aloud`));
    const answer = casey
      .getView()
      .messages.find(({ id }) => id === `${mine.id}-answer`);
    assert.equal(answer.quotes, 'said-7');
  });

  it('leaves alone what was never decided', () => {
    const saves = [];
    const casey = visit(handClock(), 'casey', {
      onSave: kept => saves.push(kept),
    });
    casey.setDecision('ten-back', null);
    assert.equal(saves.length, 0);
  });

  it('opens to a guest only the calls they were asked into', () => {
    const other = { ...marrowby.call, id: 'dealer-call', channel: 'dealers' };
    const clock = handClock();
    const guest = marrowby.people.find(({ isGuest }) => isGuest).id;
    const rowan = visit(clock, guest, {
      script: { ...script, calls: [other] },
    });
    assert.equal(callOf(rowan).canRead, true);
    const shut = callOf(rowan, 'dealer-call');
    assert.equal(shut.canRead, false);
    assert.equal(shut.title, undefined);
    assert.deepEqual(shut.lines, []);
  });
});

describe('what an app keeps in the visit', () => {
  const meeting = {
    ...marrowby.call,
    id: 'stand-up',
    title: 'Stand-up',
    lines: [
      { id: 'up-1', who: 'ludo', from: 2, to: 5, text: 'Morning.' },
      { id: 'up-2', who: 'ludo', from: 30, to: 33, text: 'Anything else?' },
    ],
    moves: [{ at: 0, who: 'ludo', part: 'talking' }],
    shares: [],
    hands: [],
    soundOnly: [],
    breaks: [],
    callsOn: undefined,
    minutes: 10,
    ends: 600,
  };
  const rules = {
    accepts: ({ key, value, who }) =>
      who !== 'rowan' &&
      ((key === 'meet' && value === true) ||
        (key === 'pause' && Number.isFinite(value))),
    adds: kept =>
      kept
        .filter(({ key }) => key === 'meet')
        .map(({ at: openedAt, who }) => ({
          calls: [{ ...meeting, openedAt }],
          messages: [
            {
              id: 'met',
              channel: LAUNCH,
              who,
              at: openedAt,
              text: 'Meet now.',
            },
          ],
        }))[0] ?? {},
    during: (call, { key, value }, seconds) =>
      key === 'pause' && call.id === 'stand-up'
        ? {
            ...push(call, seconds, value),
            breaks: [{ from: seconds, to: seconds + value }],
          }
        : call,
  };
  const ruled = { ...script, rules };
  const keys = team => team.getView().kept.map(({ key }) => key);

  it('turns into a call and a message, and goes when it is let go', () => {
    const { clock, team } = at(5, { script: ruled });
    team.keep('meet', true);
    clock.advance(SECOND);
    assert.ok(callOf(team, 'stand-up').isLive);
    assert.ok(written(team, LAUNCH).includes('casey: Meet now.'));
    team.keep('meet', null);
    clock.advance(SECOND);
    assert.deepEqual(keys(team), []);
    assert.equal(callOf(team, 'stand-up'), undefined);
  });

  it('keeps nothing the rules refuse, or with no rules at all', () => {
    const { team } = at(5, { script: ruled });
    team.keep('meet', 'yes');
    team.keep('other', true);
    assert.deepEqual(keys(team), []);
    const plain = at(5).team;
    plain.keep('meet', true);
    assert.deepEqual(keys(plain), []);
  });

  it('is from when it was first kept, however often it is', () => {
    const { clock, team } = at(5, { script: ruled });
    team.keep('meet', true);
    const [{ at: first }] = team.getView().kept;
    clock.advance(4 * SECOND);
    team.keep('meet', true);
    assert.equal(team.getView().kept[0].at, first);
  });

  it('changes what is still to come, and nobody speaks in a break', () => {
    const { clock, team } = at(5, { script: ruled });
    team.keep('meet', true);
    clock.advance(20 * SECOND);
    team.keep('pause', 60);
    clock.advance(40 * SECOND);
    const during = callOf(team, 'stand-up');
    assert.deepEqual(
      during.lines.map(({ id }) => id),
      ['up-1']
    );
    assert.equal(during.breaks.length, 1);
    clock.advance(40 * SECOND);
    assert.ok(callOf(team, 'stand-up').lines.some(({ id }) => id === 'up-2'));
  });

  it('is the same in another window, and a guest’s is refused there too', () => {
    const { clock, team } = at(5, { script: ruled });
    const guest = visit(clock, 'rowan', { script: ruled });
    guest.keep('meet', true);
    clock.advance(SECOND);
    assert.deepEqual(keys(team), []);
    team.keep('meet', true);
    clock.advance(SECOND);
    assert.deepEqual(keys(guest), ['meet']);
    assert.equal(
      callOf(guest, 'stand-up').openedAt,
      callOf(team, 'stand-up').openedAt
    );
  });

  it('comes back from storage, less what can’t be read', () => {
    let saved;
    const { clock, team } = at(5, {
      script: ruled,
      onSave: now => (saved = now),
    });
    team.keep('meet', true);
    clock.advance(10 * SECOND);
    team.stop();
    const [good] = saved.marks.filter(({ kept }) => kept);
    const bad = [
      { ...good, key: 'a', kept: { key: 'pause', value: 'long' } },
      { ...good, key: 'b', kept: { key: 3, value: true } },
      { ...good, key: 'c', kept: null },
      { ...good, key: 'd', who: 'nobody' },
    ];
    const again = at(1, {
      script: ruled,
      saved: { ...saved, marks: [...saved.marks, ...bad] },
    }).team;
    assert.deepEqual(keys(again), ['meet']);
    assert.ok(callOf(again, 'stand-up').isLive);
  });

  it('takes a knocker’s call first, and they knock again after it', () => {
    const { clock, team } = at(45, {
      script: {
        ...ruled,
        rules: {
          ...rules,
          adds: kept => ({
            calls: kept.map(({ at: openedAt }) => ({
              ...meeting,
              openedAt,
              minutes: 1,
              ends: 60,
              lines: [],
              moves: [{ at: 0, who: 'mabry', part: 'talking' }],
            })),
          }),
        },
      },
    });
    assert.equal(knockOf(team, 'teal'), 'waiting');
    team.keep('meet', true);
    clock.advance(2 * SECOND);
    assert.equal(knockOf(team, 'teal'), 'stopped');
    clock.advance(70 * SECOND);
    assert.equal(team.getView().knocks.at(-1).state, 'waiting');
  });
});
