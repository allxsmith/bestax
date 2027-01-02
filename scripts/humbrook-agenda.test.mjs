/**
 * Humbrook's agenda and its big room (templates/humbrook/src/data, #3389): the
 * calls a visitor plans, the big room's hosts and groups, and that two windows
 * and a reload work out the same calls from what the visit keeps.
 * test/browser.mjs in the template drives the pages.
 */
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';
import { handClock } from '../templates/_blocks/scripted-team/src/clock.ts';
import { marrowby } from '../templates/_blocks/scripted-team/src/marrowby.ts';
import {
  push,
  putIn,
  speakingTime,
} from '../templates/_blocks/scripted-team/src/speech.ts';
import { createTeam } from '../templates/_blocks/scripted-team/src/team.ts';
import {
  AGENDA,
  BIG,
  MINUTES_MAX,
  absentKey,
  actKey,
  newId,
  nudgeKey,
  offKey,
  planKey,
  plansIn,
  pollKey,
  startKey,
} from '../templates/humbrook/src/data/agenda.ts';
import {
  QUESTIONS,
  groupsOf,
  isMuted,
  leadsOf,
  splitAt,
} from '../templates/humbrook/src/data/bigRoom.ts';
import {
  LAUNCH_DAY,
  busyOn,
  timesFor,
} from '../templates/humbrook/src/data/busy.ts';
import { DEALERS } from '../templates/humbrook/src/data/dealers.ts';
import { MONDAY } from '../templates/humbrook/src/data/monday.ts';
import {
  answersAt,
  bestOf,
  plansBefore,
  pollsIn,
  saysOf,
} from '../templates/humbrook/src/data/polls.ts';
import { rulesFor } from '../templates/humbrook/src/data/rules.ts';
import {
  SALTERN,
  asLocal,
  minutesAt,
  momentOf,
} from '../templates/humbrook/src/data/zones.ts';

const SECOND = 1000;
const TWO = Date.UTC(2027, 0, 12, 19, 0);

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

const tools = { push, putIn, speakingTime };
const knock = {
  id: 'teal',
  from: 'mabry',
  to: 'casey',
  at: 40,
  waits: 60,
  reason: 'Can you check the teal with me?',
  minutes: 3,
  channel: 'paint',
  isPrivate: true,
  writeIn: 'paint',
  says: { soon: 'Soon.', writing: 'Fine.', missed: 'I knocked.' },
  lines: ['Thanks for picking up.'],
};
const plain = { ...marrowby, knocks: [knock] };
const script = { ...plain, rules: rulesFor(plain, 'casey', tools) };

/** A visit, started, with the visitor's seat or another's. */
function visit(options = {}) {
  const clock = options.clock ?? handClock();
  const team = createTeam({ script, me: 'casey', ...options, clock });
  const stop = team.start();
  return {
    team,
    clock,
    stop,
    /** Goes on for so many seconds, a look at a time. */
    wait: seconds => clock.advance(seconds * SECOND),
    call: id => team.getCalls().find(one => one.id === id),
    room: () => team.getCalls().find(one => one.id === BIG),
    says: text =>
      team
        .getCalls()
        .flatMap(({ lines }) => lines)
        .filter(line => line.text.includes(text)),
  };
}
let acts = 0;
const act = (team, does) => team.keep(actKey(BIG, `t${++acts}`), does);
const plan = (over = {}) => ({
  title: 'Launch day, hour by hour',
  minutes: 30,
  channel: 'haywain',
  who: ['perrin', 'ludo'],
  at: Date.UTC(2027, 0, 12, 18, 30),
  room: 'long-table',
  ...over,
});
const part = (call, who) => call.people.find(one => one.who === who)?.part;

describe('the big room', () => {
  it('opens at two on its own, with the dealers in the audience', () => {
    const { team, wait, room } = visit();
    wait(42 * 60);
    assert.equal(room(), undefined);
    wait(66);
    const call = room();
    assert.equal(call.openedAt, TWO);
    assert.equal(part(call, 'mabry'), 'talking');
    assert.equal(call.counts.listening, DEALERS.length);
    assert.equal(part(call, 'casey'), undefined);
    assert.ok(
      team.getView().messages.some(({ id }) => id === `${BIG}-open`),
      'Mabry says so in Dealers'
    );
  });

  it('opens early for a host, and says so in Dealers once', () => {
    const { team, wait, room } = visit();
    wait(20);
    team.keep(startKey(BIG), true);
    wait(1);
    const { openedAt } = room();
    assert.equal(openedAt, marrowby.start + 20 * SECOND);
    wait(5);
    // Pressed again, in another window say, it's the same call.
    team.keep(startKey(BIG), true);
    wait(1);
    assert.equal(room().openedAt, openedAt);
    const said = team
      .getView()
      .messages.filter(
        ({ who, channel, at }) =>
          who === 'mabry' && channel === 'dealers' && at >= openedAt
      );
    assert.equal(said.length, 1);
    assert.match(said[0].text, /open early/);
  });

  it('puts off Mabry’s knock until it is over', () => {
    const { team, wait } = visit();
    wait(45);
    assert.equal(team.getView().knocks[0].state, 'waiting');
    team.keep(startKey(BIG), true);
    wait(2);
    assert.deepEqual(
      team.getView().knocks.map(({ state }) => state),
      ['stopped']
    );
    act(team, { does: 'end' });
    wait(7);
    assert.deepEqual(
      team.getView().knocks.map(({ state }) => state),
      ['stopped', 'waiting']
    );
  });

  it('calls everyone with a hand up if nobody running it does', () => {
    const { team, wait, room, says } = visit();
    team.keep(startKey(BIG), true);
    wait(300);
    for (const { asks, text } of Object.values(QUESTIONS)) {
      assert.equal(says(asks).length, 1, asks);
      assert.equal(says(text).length, 1, text);
    }
    assert.deepEqual(room().hands, []);
    assert.equal(part(room(), 'rowan'), 'listening');
  });

  it('has Greer once the calls before it are done', () => {
    const { team, wait, room } = visit();
    team.keep(startKey(BIG), true);
    wait(170);
    assert.equal(part(room(), 'greer'), undefined);
    wait(160);
    assert.equal(part(room(), 'greer'), 'talking');
  });

  it('brings up a hand when a host asks, and hears them once', () => {
    const { team, wait, room, says } = visit();
    team.keep(startKey(BIG), true);
    wait(20);
    assert.deepEqual(
      room().hands.map(({ who }) => who),
      ['rowan']
    );
    act(team, { does: 'up', who: 'rowan' });
    wait(1);
    // They're asked, and come up by themselves.
    assert.equal(part(room(), 'rowan'), 'listening');
    wait(3);
    assert.equal(part(room(), 'rowan'), 'talking');
    assert.deepEqual(room().hands, []);
    wait(300);
    assert.equal(says(QUESTIONS.rowan.asks).length, 1);
    assert.equal(says(QUESTIONS.rowan.text).length, 1);
    assert.equal(says('Rowan, your hand’s up').length, 0);
    assert.equal(part(room(), 'rowan'), 'talking', 'until they’re sent down');
    act(team, { does: 'down', who: 'rowan' });
    wait(1);
    assert.equal(part(room(), 'rowan'), 'listening');
  });

  it('lowers a hand that was answered in writing', () => {
    const { team, wait, room, says } = visit();
    team.keep(startKey(BIG), true);
    wait(20);
    act(team, { does: 'answer', who: 'rowan' });
    wait(1);
    assert.ok(!room().hands.some(({ who }) => who === 'rowan'));
    wait(300);
    assert.equal(says(QUESTIONS.rowan.asks).length, 0);
  });

  it('mutes someone in the middle of a line, until they next speak', () => {
    const { team, wait, room } = visit();
    team.keep(startKey(BIG), true);
    wait(6);
    const { speaking } = room();
    assert.equal(speaking.who, 'mabry');
    act(team, { does: 'mute', who: ['mabry'] });
    wait(1);
    const cut = room().lines.find(({ id }) => id === speaking.line);
    assert.ok(cut.isOver);
    assert.match(cut.text, /…$/);
    assert.ok(isMuted(room(), team.getView().kept, 'mabry'));
    wait(4);
    assert.notEqual(room().speaking?.who, 'mabry');
    wait(30);
    assert.ok(!isMuted(room(), team.getView().kept, 'mabry'));
  });

  it('never moves what was said, whatever is done', () => {
    const { team, wait, room } = visit();
    team.keep(startKey(BIG), true);
    const done = [
      { does: 'up', who: 'rowan' },
      { does: 'mute', who: ['joss', 'mabry'] },
      { does: 'answer', who: 'dealer-maren' },
      { does: 'split', groups: 3, minutes: 5 },
      { does: 'more' },
      { does: 'back' },
      { does: 'down', who: 'joss' },
      { does: 'up', who: 'joss' },
    ];
    for (const one of done) {
      wait(25);
      const before = room().lines.filter(({ isOver }) => isOver);
      act(team, one);
      wait(1);
      const after = room().lines;
      for (const line of before)
        assert.deepEqual(
          after.find(({ id }) => id === line.id),
          line,
          one.does
        );
    }
  });

  it('is quiet while the room is in groups, and back at zero', () => {
    const { team, wait, room, says } = visit();
    team.keep(startKey(BIG), true);
    wait(20);
    act(team, { does: 'split', groups: 3, minutes: 5 });
    wait(20);
    const [pause] = room().breaks;
    assert.equal(pause.to - pause.from, 300);
    const before = room().lines.length;
    team.post('dealers', 'When does it ship?');
    wait(240);
    assert.equal(room().lines.length, before);
    wait(95);
    assert.equal(says('We’re back.').length, 1);
    assert.equal(says('what did yours say').length, 1);
    wait(40);
    assert.equal(
      says('every crate at its shop').length,
      1,
      'then it is answered'
    );
  });

  it('gives the groups two more minutes, or has them back at once', () => {
    const { team, wait, room } = visit();
    team.keep(startKey(BIG), true);
    wait(20);
    act(team, { does: 'split', groups: 2, minutes: 5 });
    wait(60);
    const { from } = room().breaks[0];
    act(team, { does: 'more' });
    wait(1);
    assert.equal(room().breaks[0].to, from + 420);
    act(team, { does: 'back' });
    wait(4);
    const [{ to }] = room().breaks;
    assert.ok(to <= room().seconds, 'they are back');
  });

  it('runs on by the time its groups took, whatever is said after', () => {
    const { team, wait, room, says } = visit();
    team.keep(startKey(BIG), true);
    team.setPart(BIG, 'talking');
    wait(20);
    act(team, { does: 'split', groups: 2, minutes: 10 });
    wait(11 * 60);
    team.setPart(BIG, 'talking');
    team.say(BIG, 'Anything else before we go on?');
    wait(20 * 60);
    assert.ok(room().isLive, 'past the half hour');
    wait(10 * 60);
    assert.equal(room().isLive, false);
    const [bye] = says('That’s our time');
    const last = Math.max(...room().lines.map(({ from }) => from));
    assert.equal(bye.from, last, 'and the goodbye is the last thing said');
  });

  it('closes at the half hour when the groups come back early', () => {
    const { team, wait, room } = visit();
    team.keep(startKey(BIG), true);
    wait(20);
    act(team, { does: 'split', groups: 2, minutes: 15 });
    wait(60);
    act(team, { does: 'back' });
    wait(28 * 60);
    assert.ok(room().isLive);
    wait(2 * 60);
    assert.equal(room().isLive, false);
  });

  it('is split once, however often that is asked before it happens', () => {
    const { team, wait, room } = visit();
    team.keep(startKey(BIG), true);
    wait(20);
    act(team, { does: 'split', groups: 2, minutes: 1 });
    wait(1);
    act(team, { does: 'split', groups: 2, minutes: 5 });
    wait(8 * 60);
    assert.equal(room().breaks.length, 1);
  });

  it('has a fourth group only once Greer is there to lead it', () => {
    const into = before => {
      const { team, wait, room } = visit();
      wait(before);
      team.keep(startKey(BIG), true);
      wait(20);
      act(team, { does: 'split', groups: 4, minutes: 5 });
      wait(30);
      return room().breaks[0].into;
    };
    assert.equal(into(5), 3);
    assert.equal(into(42 * 60), 4);
  });

  it('does things in the order they were done while the team is paused', () => {
    for (let k = 0; k < 2; k += 1) {
      const { team, wait, room } = visit();
      team.keep(startKey(BIG), true);
      wait(20);
      act(team, { does: 'split', groups: 2, minutes: 5 });
      wait(30);
      team.pause();
      // Names that sort the other way around the second time.
      team.keep(actKey(BIG, k ? 'a' : 'b'), { does: 'look', group: 'mabry' });
      team.keep(actKey(BIG, k ? 'b' : 'a'), { does: 'look' });
      const { inside } = splitAt(room(), team.getView().kept, team.getTime(), {
        first: 'Casey',
        speakingTime,
      });
      assert.equal(inside, undefined);
    }
  });

  it('ends for everyone when a host ends it', () => {
    const { team, wait, room } = visit();
    team.keep(startKey(BIG), true);
    wait(30);
    act(team, { does: 'end' });
    wait(1);
    assert.equal(room().isLive, false);
  });
});

describe('the groups', () => {
  it('share the dealers out evenly, each with someone from Marrowby', () => {
    for (const count of [2, 3, 4]) {
      const groups = groupsOf(count);
      const sizes = groups.map(({ dealers }) => dealers.length);
      assert.equal(groups.length, count);
      assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
      assert.equal(new Set(groups.flatMap(({ dealers }) => dealers)).size, 18);
      assert.ok(leadsOf(count).includes('casey'));
    }
  });

  it('let a host who looks in hear only what’s said while there', () => {
    const { team, wait, room } = visit();
    const now = () =>
      splitAt(room(), team.getView().kept, team.getTime(), {
        first: 'Casey',
        speakingTime,
      });
    team.keep(startKey(BIG), true);
    wait(20);
    act(team, { does: 'split', groups: 3, minutes: 5 });
    wait(60);
    assert.deepEqual(now().heard, []);
    const went = team.getTime();
    act(team, { does: 'look', group: 'joss' });
    wait(40);
    const { heard } = now();
    assert.match(heard[0].text, /You came in/);
    assert.ok(heard.length > 2);
    assert.ok(heard.every(({ at }) => at >= went));
    act(team, { does: 'look' });
    wait(1);
    assert.deepEqual(now().heard, []);
    act(team, { does: 'tell', text: 'Two minutes left.' });
    act(team, { does: 'look', group: 'mabry' });
    wait(10);
    assert.ok(now().heard.every(({ who }) => !who || who !== 'joss'));
    assert.equal(now().told[0].text, 'Two minutes left.');
  });
});

describe('a planned call', () => {
  it('has nobody in it who is talking in another', () => {
    const { team, wait } = visit();
    wait(10);
    team.keep(planKey('plan-a'), plan({ who: ['greer', 'yusra', 'perrin'] }));
    team.keep(startKey('plan-a'), true);
    for (let k = 0; k < 90; k += 1) {
      wait(20);
      const talking = team
        .getCalls()
        .filter(({ isLive }) => isLive)
        .flatMap(({ people }) => people)
        .filter(({ part }) => part === 'talking')
        .map(({ who }) => who);
      assert.equal(new Set(talking).size, talking.length, talking.join(' '));
    }
  });

  it('has a knocker knock again only once it is over', () => {
    const { team, wait, call } = visit();
    wait(45);
    team.keep(planKey('plan-a'), plan({ who: ['mabry'], minutes: 5 }));
    team.keep(startKey('plan-a'), true);
    wait(3);
    const waiting = () =>
      team.getView().knocks.filter(({ state }) => state === 'waiting');
    assert.ok(call('plan-a').isLive);
    assert.deepEqual(waiting(), []);
    wait(4 * 60);
    assert.deepEqual(waiting(), []);
    wait(90);
    assert.equal(waiting().length, 1);
  });

  it('is on the agenda and in its channel, and opens at its time', () => {
    const { team, wait, call } = visit();
    wait(10);
    team.keep(planKey('plan-a'), plan());
    wait(1);
    const { kept, messages } = team.getView();
    assert.ok(plansIn(kept).some(({ id }) => id === 'plan-a'));
    const about = messages.find(({ id }) => id === 'about-plan-a');
    assert.equal(about.channel, 'haywain');
    assert.match(about.text, /Perrin and Ludo/);
    wait(13 * 60);
    assert.equal(call('plan-a').openedAt, plan().at);
    assert.equal(part(call('plan-a'), 'perrin'), 'talking');
    assert.equal(part(call('plan-a'), 'casey'), undefined);
  });

  it('can be in a channel the visitor made', () => {
    const { team, wait, call } = visit();
    wait(5);
    const channel = 'autumn-show';
    team.addChannel({
      id: channel,
      name: 'Autumn show',
      icon: 'flag',
      about: 'Two of you.',
      members: ['casey', 'perrin'],
    });
    team.keep(planKey('plan-a'), plan({ channel }));
    wait(1);
    const about = team
      .getView()
      .messages.find(({ id }) => id === 'about-plan-a');
    assert.equal(about?.channel, channel);
    wait(13 * 60);
    assert.equal(call('plan-a').channel, channel);
  });

  it('can be started early, and whoever is busy comes after', () => {
    const { team, wait, call } = visit();
    team.keep(planKey('plan-a'), plan({ who: ['greer', 'joss', 'edda'] }));
    team.keep(startKey('plan-a'), true);
    wait(12);
    assert.equal(part(call('plan-a'), 'joss'), 'talking');
    assert.equal(part(call('plan-a'), 'greer'), undefined);
    wait(400);
    assert.equal(part(call('plan-a'), 'greer'), 'talking');
    assert.equal(part(call('plan-a'), 'edda'), undefined, 'on a train');
  });

  it('that’s off doesn’t open, and its channel is told', () => {
    const { team, wait, call } = visit();
    team.keep(planKey('plan-a'), plan());
    wait(5);
    team.keep(offKey('plan-a'), true);
    wait(1);
    const ids = team.getView().messages.map(({ id }) => id);
    assert.ok(ids.includes('about-plan-a') && ids.includes('off-plan-a'));
    wait(14 * 60);
    assert.equal(call('plan-a'), undefined);
  });

  it('with no channel is read by its people and nobody else', () => {
    const { team, wait, call, clock } = visit();
    team.keep(planKey('plan-a'), plan({ channel: '' }));
    team.keep(startKey('plan-a'), true);
    wait(8);
    assert.ok(call('plan-a').canRead);
    assert.ok(!team.getView().messages.some(({ id }) => /plan-a/.test(id)));
    team.setPart('plan-a', 'talking');
    assert.equal(part(call('plan-a'), 'casey'), 'talking');
    const other = visit({ clock, me: 'yusra' });
    other.wait(1);
    const seen = other.call('plan-a');
    assert.equal(seen.canRead, false);
    assert.equal(seen.title, undefined);
  });
});

describe('what is typed in a call', () => {
  const sees = ({ team }, text) =>
    team.getView().messages.some(one => one.text === text);

  it('in a private one shows to its people and nobody else', () => {
    const mine = visit({ windowId: 'a' });
    const joss = visit({ clock: mine.clock, me: 'joss', windowId: 'b' });
    const yusra = visit({ clock: mine.clock, me: 'yusra', windowId: 'c' });
    mine.team.keep(
      planKey('plan-a'),
      plan({ channel: '', who: ['joss', 'perrin'] })
    );
    mine.team.keep(startKey('plan-a'), true);
    mine.wait(40);
    const { channel } = mine.call('plan-a');
    mine.team.post(channel, 'Who has the van?', { call: 'plan-a' });
    mine.wait(2);
    assert.ok(sees(mine, 'Who has the van?'));
    assert.ok(sees(joss, 'Who has the van?'), 'Joss is in it');
    assert.ok(!sees(yusra, 'Who has the van?'), 'Yusra isn’t');
  });

  it('in an open one shows to the team, and not to a guest', () => {
    const mine = visit({ windowId: 'a' });
    const yusra = visit({ clock: mine.clock, me: 'yusra', windowId: 'b' });
    const guest = visit({ clock: mine.clock, me: 'rowan', windowId: 'c' });
    mine.team.keep(planKey('plan-a'), plan());
    mine.team.keep(startKey('plan-a'), true);
    mine.wait(4);
    assert.equal(guest.call('plan-a').canRead, false);
    mine.team.post('haywain', 'Who has the van?', { call: 'plan-a' });
    mine.wait(2);
    assert.ok(sees(yusra, 'Who has the van?'));
    assert.ok(!sees(guest, 'Who has the van?'));
  });

  it('in the big room shows to the team and to the guest in its audience', () => {
    const mine = visit({ windowId: 'a' });
    const yusra = visit({ clock: mine.clock, me: 'yusra', windowId: 'b' });
    const guest = visit({ clock: mine.clock, me: 'rowan', windowId: 'c' });
    mine.team.keep(startKey(BIG), true);
    mine.wait(4);
    mine.team.post('dealers', 'Ivo, two weeks.', { call: BIG });
    mine.wait(2);
    for (const one of [yusra, guest]) {
      assert.ok(one.room().canRead);
      assert.ok(sees(one, 'Ivo, two weeks.'));
    }
  });
});

describe('what the visit keeps', () => {
  const done = team => {
    team.keep(planKey('plan-a'), plan({ who: ['greer', 'ludo'] }));
    team.keep(startKey(BIG), true);
  };

  it('works out the same calls in another window and after a reload', () => {
    let saved;
    const first = visit({ windowId: 'a', onSave: now => (saved = now) });
    done(first.team);
    first.wait(20);
    act(first.team, { does: 'up', who: 'rowan' });
    first.wait(10);
    act(first.team, { does: 'split', groups: 3, minutes: 5 });
    first.wait(900);
    const second = createTeam({
      script,
      me: 'casey',
      windowId: 'b',
      clock: first.clock,
    });
    const stop = second.start();
    first.wait(1);
    assert.deepEqual(second.getCalls(), first.team.getCalls());
    stop();
    first.stop();
    const again = visit({
      windowId: 'c',
      saved: JSON.parse(JSON.stringify(saved)),
    });
    assert.deepEqual(again.team.getCalls(), first.team.getCalls());
    assert.deepEqual(
      again.team.getView().messages,
      first.team.getView().messages
    );
  });

  it('goes as the day starts again', () => {
    const { team, wait, room } = visit();
    done(team);
    wait(5);
    team.restart();
    wait(1);
    assert.deepEqual(team.getView().kept, []);
    assert.equal(room(), undefined);
  });

  it('leaves out what it can’t read, and goes on', () => {
    const mark = (key, value, over = {}) => ({
      key: JSON.stringify(['kept', key]),
      who: 'casey',
      isOn: true,
      kept: { key, value },
      at: 1000,
      rev: 1,
      by: 'x',
      ...over,
    });
    const bad = [
      mark(planKey('plan-a'), null),
      mark(planKey('plan-b'), { title: 'Half a plan' }),
      mark(planKey('plan-c'), plan({ who: ['nobody'] })),
      mark(planKey('plan-d'), plan({ channel: 4 })),
      mark(planKey('plan-e'), plan({ at: 'noon' })),
      mark(pollKey('p'), { title: 'Days', days: 'all of them' }),
      mark(startKey('pack-last-look'), true),
      mark(actKey(BIG, 'x'), { does: 'mute', who: 'mabry' }),
      mark('something-else', 1),
      mark(startKey(BIG), true, { at: null }),
      { ...mark(startKey(BIG), true), kept: { key: 7, value: true } },
    ];
    const { team, wait, room } = visit({
      saved: { at: 2000, posts: [], marks: bad },
    });
    wait(5);
    assert.deepEqual(team.getView().kept, []);
    assert.equal(room(), undefined);
    assert.ok(team.getCall().isLive);
  });

  it('takes what runs the room from a host, and from no guest', () => {
    const host = visit({ windowId: 'a' });
    host.team.keep(startKey(BIG), true);
    host.wait(20);
    const guest = createTeam({
      script,
      me: 'rowan',
      windowId: 'b',
      clock: host.clock,
    });
    const stop = guest.start();
    for (const does of [
      { does: 'mute', who: ['mabry'] },
      { does: 'up', who: 'dealer-maren' },
      { does: 'split', groups: 3, minutes: 5 },
      { does: 'end' },
    ])
      act(guest, does);
    guest.keep(planKey('plan-z'), plan());
    host.wait(2);
    assert.ok(host.room().isLive);
    assert.deepEqual(
      host.team.getView().kept.map(({ key }) => key),
      [startKey(BIG)]
    );
    // One a window put on the line as its own is refused where it's heard too.
    const forged = new FakeChannel([...open][0].name);
    forged.postMessage({
      from: 'b',
      who: 'rowan',
      isVisible: true,
      sent: host.clock.now(),
      kind: 'hello',
      held: {
        visit: { id: 'z', born: Infinity },
        posts: [],
        marks: [],
        typing: null,
      },
    });
    assert.ok(host.room().isLive);
    stop();
  });
});

describe('the week', () => {
  it('has every call in a channel, with people who are there', () => {
    const channels = marrowby.channels.map(({ id }) => id);
    const people = marrowby.people.map(({ id }) => id);
    for (const { channel, who, hosts, at } of AGENDA) {
      assert.ok(channels.includes(channel));
      assert.ok([...who, ...hosts].every(id => people.includes(id)));
      assert.ok(at > marrowby.start);
    }
    for (const { channel, lines, ends, openedAt } of MONDAY) {
      assert.ok(channels.includes(channel));
      assert.ok(openedAt < marrowby.start);
      assert.ok(lines.at(-1).to <= ends);
      lines.forEach((line, k) => assert.ok(!k || line.from >= lines[k - 1].to));
    }
  });

  it('reads a clock in either workshop, and back', () => {
    assert.equal(momentOf('2027-01-12', 14 * 60), TWO);
    assert.equal(minutesAt(TWO, SALTERN), 11 * 60);
    assert.equal(asLocal(TWO, SALTERN).getHours(), 11);
    // Past the change of clocks in March too.
    assert.equal(momentOf('2027-03-16', 9 * 60), Date.UTC(2027, 2, 16, 13, 0));
  });

  it('has dealers of 18 different names', () => {
    assert.equal(new Set(DEALERS.map(({ id }) => id)).size, 18);
    assert.equal(new Set(DEALERS.map(({ name }) => name)).size, 18);
  });
});

describe('the free hours', () => {
  const TUESDAY = '2027-01-12';
  const now = Date.UTC(2027, 0, 12, 18, 17);
  const four = ['casey', 'greer', 'perrin', 'yusra', 'joss'];
  const hoursOf = (day, who = four) =>
    who.map(one => busyOn(day, one, 'casey', AGENDA));

  it('has the times that suit five on Tuesday, the best first', () => {
    assert.deepEqual(timesFor(TUESDAY, 30, hoursOf(TUESDAY), now), [
      { from: 13 * 60 + 30, needs: undefined, lunch: undefined },
      { from: 15 * 60, needs: 'Desk time', lunch: 'Saltern Bay' },
    ]);
  });

  it('has none that has been, on a weekend or on launch day', () => {
    const late = now + 4 * 60 * 60 * SECOND;
    assert.deepEqual(timesFor(TUESDAY, 30, hoursOf(TUESDAY), late), []);
    assert.deepEqual(timesFor('2027-01-16', 30, [], now), []);
    assert.deepEqual(timesFor(LAUNCH_DAY, 30, hoursOf(LAUNCH_DAY), now), []);
  });

  it('names what fills the visitor’s hours, and nobody else’s', () => {
    const mine = busyOn(TUESDAY, 'casey', 'casey', AGENDA);
    assert.ok(mine.some(({ what }) => what === 'Dealer questions'));
    for (const who of four.slice(1))
      for (const one of busyOn(TUESDAY, who, 'casey', AGENDA))
        assert.equal(one.what, undefined);
  });
});

describe('asking which day suits', () => {
  const days = ['2027-01-14', '2027-01-18', '2027-01-19'];
  const poll = {
    title: 'Photo day for the Haywain',
    minutes: 60,
    channel: 'haywain',
    who: ['greer', 'mabry', 'edda', 'ludo'],
    days: days.map(day => momentOf(day, 13 * 60)),
    by: momentOf('2027-01-13', 17 * 60),
  };

  it('has answers come one at a time, and a nudge bring one sooner', () => {
    const { team, clock, wait } = visit();
    wait(5);
    team.keep(pollKey('p'), poll);
    wait(1);
    const [one] = pollsIn(team.getView().kept);
    assert.equal(one.asker, 'casey');
    const at = who => answersAt(one, who, team.getView().kept);
    assert.ok(at('greer') > clock.now() && at('greer') < at('mabry'));
    const before = at('edda');
    team.keep(nudgeKey('p', 'edda'), true);
    wait(1);
    assert.ok(at('edda') < before);
  });

  it('is never about a day longer than a call can be', () => {
    const { team, wait } = visit();
    wait(5);
    team.keep(pollKey('long'), { ...poll, minutes: MINUTES_MAX + 15 });
    team.keep(pollKey('p'), { ...poll, minutes: MINUTES_MAX });
    wait(1);
    const ids = pollsIn(team.getView().kept).map(({ id }) => id);
    assert.deepEqual(ids, ['p']);
  });

  it('has a name of its own, and so has a call, at the same moment', () => {
    const ids = Array.from({ length: 50 }, () => newId('plan'));
    assert.equal(new Set(ids).size, 50);
    assert.ok(ids.every(id => /^plan-[a-z0-9]+$/.test(id)));
  });

  it('keeps its answers when the day is planned', () => {
    const { team, wait } = visit();
    wait(5);
    team.keep(pollKey('p'), poll);
    wait(60);
    const day = poll.days[1];
    team.keep(
      planKey('plan-photo'),
      plan({ who: poll.who, at: day, minutes: 60 })
    );
    wait(1);
    const { kept } = team.getView();
    const says = plans => saysOf('greer', day, 60, 'casey', plans);
    assert.equal(says(plansIn(kept)), 'no', 'the day is taken now');
    assert.equal(says(plansBefore('p', kept)), 'yes');
  });

  it('finds the day most can come', () => {
    const counts = poll.days.map(
      at =>
        1 +
        poll.who.filter(who => saysOf(who, at, 60, 'casey', AGENDA) === 'yes')
          .length
    );
    assert.equal(bestOf(counts), 1, 'Monday');
    assert.equal(bestOf([1, 1, 1]), undefined);
    assert.deepEqual(
      poll.days.map(at => saysOf('greer', at, 60, 'casey', AGENDA)),
      ['no', 'yes', 'yes'],
      'as Greer’s own afternoons show'
    );
  });
});

describe('saying you can’t make it', () => {
  it('tells the host in a message, and again when you can', () => {
    const { team, wait } = visit();
    const call = AGENDA.find(
      ({ hosts, who, at }) =>
        !hosts.includes('casey') && who.includes('casey') && at > TWO
    );
    wait(5);
    team.keep(absentKey(call.id), true);
    wait(1);
    const said = () =>
      team
        .getView()
        .messages.filter(({ id }) => id === `absent-${call.id}`)
        .map(({ text }) => text);
    assert.match(said()[0], /can’t make it/);
    team.keep(absentKey(call.id), false);
    wait(1);
    assert.equal(said().length, 1);
    assert.match(said()[0], /after all/);
  });
});
