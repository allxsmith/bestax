// Trestleby's rules (templates/trestleby/src/bakehouse): who waits for an
// answer, who may read whose notes, what an offer and a chair need, and the
// figures the pages work out.
import { describe, expect, it } from 'vitest';
import * as numbers from '../templates/trestleby/src/bakehouse/numbers.ts';
import * as opening from '../templates/trestleby/src/bakehouse/opening.ts';
import * as rules from '../templates/trestleby/src/bakehouse/rules.ts';
import * as seats from '../templates/trestleby/src/bakehouse/seats.ts';
import * as starting from '../templates/trestleby/src/bakehouse/starting.ts';
import * as write from '../templates/trestleby/src/bakehouse/write.ts';

const { FIRST, ME } = opening;
const after = (...steps) => steps.reduce((office, step) => step(office), FIRST);
const find = (office, id) => office.applicants.find(each => each.id === id);
const note = (by, kind = 'trial') => ({
  by,
  kind,
  answers: [
    { said: 'Yes', saw: '' },
    { said: 'Yes', saw: '' },
    { said: 'Not yet', saw: 'Ran out of room' },
  ],
});
const NO = { kind: 'no', what: 'Casey told them no' };
const talk = (on = '2027-02-12') => ({
  kind: 'ask',
  meet: { kind: 'talk', on, at: '14:00', with: [ME, 'dagmar-vesey'] },
  what: 'Casey asked him in for a talk',
});

describe('waiting', () => {
  it('opens on three empty chairs, 14 people waiting and two past the promise', () => {
    expect(write.tableText(FIRST)).toEqual({
      title: 'Three empty chairs, and 14 people waiting for your answer',
      text: 'You promise an answer in five days. Two have waited longer.',
    });
    expect(
      rules
        .waiting(FIRST)
        .slice(0, 6)
        .map(one => [one.name, rules.waitOf(one)])
    ).toEqual([
      ['Amos Drury', 8],
      ['Beatriz Lowell', 6],
      ['Quentin Rusk', 5],
      ['Hester Quaye', 4],
      ['Mabel Fenwick', 3],
      ['Junia Sparrow', 3],
    ]);
  });

  it('goes on when somebody is only moved, since that tells them nothing', () => {
    const office = after(
      rules.read('amos-drury'),
      rules.move('amos-drury', 'Talk')
    );
    expect(find(office, 'amos-drury').stage).toBe('Talk');
    expect(rules.waitOf(find(office, 'amos-drury'))).toBe(8);
  });

  it('ends with an answer somebody wrote', () => {
    const office = after(
      rules.read('amos-drury'),
      rules.answer('amos-drury', talk())
    );
    const amos = find(office, 'amos-drury');
    expect(amos.stage).toBe('Talk');
    expect(rules.waitOf(amos)).toBeUndefined();
    expect(write.nextText(amos)).toBe('Friday, 2 PM');
    expect(write.historyOf(office, amos)[0].what).toBe(
      'Casey asked him in for a talk'
    );
  });

  it('can’t end with a no before the application has been read', () => {
    const office = after(rules.answer('amos-drury', NO));
    expect(find(office, 'amos-drury').ended).toBeUndefined();
    const read = after(
      rules.read('amos-drury'),
      rules.answer('amos-drury', NO)
    );
    expect(find(read, 'amos-drury').ended.how).toBe('no');
    expect(rules.waiting(read)).toHaveLength(13);
  });

  it('keeps everybody in the order they came', () => {
    for (const { id } of FIRST.jobs) {
      const days = rules.askingFor(FIRST, id).map(({ applied }) => applied);
      expect(days).toEqual([...days].sort());
    }
  });
});

describe('notes', () => {
  it('stay shut to somebody who hasn’t sent theirs', () => {
    const mabel = find(FIRST, 'mabel-fenwick');
    expect(rules.canRead(mabel, 'talk')).toBe(false);
    const office = after(rules.note('mabel-fenwick', note(ME, 'talk')));
    expect(rules.canRead(find(office, 'mabel-fenwick'), 'talk')).toBe(true);
  });

  it('are taken once, and only from somebody who was there', () => {
    const office = after(
      rules.note('hester-quaye', note('cormac-fell')),
      rules.note('hester-quaye', note('cormac-fell')),
      rules.note('hester-quaye', note('zainab-rafiq'))
    );
    expect(
      rules.notesOn(find(office, 'hester-quaye'), 'trial').map(({ by }) => by)
    ).toEqual(['dagmar-vesey', 'fionn-tarbuck', 'cormac-fell']);
  });

  it('from two people come before an offer', () => {
    expect(rules.whyNot(FIRST, find(FIRST, 'amos-drury'), 'Talk')).toBe(
      'Read it first'
    );
    expect(rules.whyNot(FIRST, find(FIRST, 'ivo-tremlett'), 'Offer')).toBe(
      'Needs two people’s notes'
    );
    expect(
      rules.whyNot(FIRST, find(FIRST, 'hester-quaye'), 'Offer')
    ).toBeUndefined();
  });
});

describe('an offer', () => {
  const offer = {
    kind: 'offer',
    pay: 30,
    start: '2027-03-01',
    by: '2027-02-17',
    what: 'Casey sent her an offer',
  };
  it.each([false, true])(
    'keeps somebody at that step until it’s answered (said yes: %s)',
    hasSaidYes => {
      const office = after(
        ...(hasSaidYes ? [rules.reply('patience-merrow', true)] : [])
      );
      const patience = find(office, 'patience-merrow');
      for (const stage of ['New', 'Talk', 'Trial shift']) {
        expect(rules.whyNot(office, patience, stage)).toBe(
          'Already has an offer'
        );
        const moved = rules.move(patience.id, stage)(office);
        expect(find(moved, patience.id)).toEqual(patience);
      }
      expect(rules.whyNot(office, patience, 'Offer')).toBeUndefined();
      // Nor is she asked in again, or sent a second one.
      for (const given of [talk(), offer])
        expect(
          find(rules.answer(patience.id, given)(office), patience.id)
        ).toEqual(patience);
    }
  );

  it('goes to one person at a time for each chair', () => {
    const id = 'odessa-vane';
    const ready = {
      ...FIRST,
      applicants: FIRST.applicants.map(each =>
        each.id === id
          ? { ...each, notes: [note(ME), note('zainab-rafiq')] }
          : each
      ),
    };
    const reason = 'Someone else has an offer';
    expect(rules.whyNot(ready, find(ready, id), 'Offer')).toBe(reason);
    for (const step of [rules.move(id, 'Offer'), rules.answer(id, offer)])
      expect(find(step(ready), id)).toEqual(find(ready, id));
    // A yes keeps the chair for whoever gave it, and a no frees it.
    const yes = rules.reply('patience-merrow', true)(ready);
    expect(rules.whyNot(yes, find(yes, id), 'Offer')).toBe(reason);
    const no = rules.reply('patience-merrow', false)(ready);
    expect(find(rules.answer(id, offer)(no), id).offer).toBeDefined();
    // Another chair's offer is nothing to do with it.
    const hester = rules.answer('hester-quaye', offer)(ready);
    expect(find(hester, 'hester-quaye').offer).toBeDefined();
  });
});

describe('meeting somebody', () => {
  const ivo = find(FIRST, 'ivo-tremlett');
  it('leaves out whoever is away that day', () => {
    const hester = find(FIRST, 'hester-quaye');
    expect(rules.whoMeets(FIRST, hester, 'trial', '2027-02-12')).toEqual([
      'dagmar-vesey',
      'fionn-tarbuck',
    ]);
    // Fionn is off from the 19th to the 22nd.
    expect(rules.whoMeets(FIRST, hester, 'trial', '2027-02-20')).not.toContain(
      'fionn-tarbuck'
    );
  });
  it('on another day keeps who was going to be there, and the card’s place', () => {
    const there = rules.whoMeets(FIRST, ivo, 'trial', '2027-02-12');
    expect(there).toContain('cormac-fell');
    const gideon = after(
      rules.move('gideon-marsh', 'Trial shift'),
      rules.answer('gideon-marsh', talk('2027-02-15'))
    );
    expect(find(gideon, 'gideon-marsh').stage).toBe('Trial shift');
  });
  it('again leaves what was written the last time', () => {
    const office = after(
      rules.answer('hester-quaye', {
        kind: 'ask',
        meet: {
          kind: 'trial',
          on: '2027-02-12',
          at: '22:00',
          with: ['dagmar-vesey'],
        },
        what: 'Casey asked her to a paid trial shift',
      })
    );
    const hester = find(office, 'hester-quaye');
    expect(rules.toWrite(hester, 'trial')).toEqual(['cormac-fell']);
    // And an offer is the end of asking her in.
    const offered = rules.answer('hester-quaye', {
      kind: 'offer',
      pay: 21.5,
      start: '2027-03-01',
      by: '2027-02-17',
      what: 'Casey sent her an offer',
    })(office);
    expect(write.whereText(find(offered, 'hester-quaye'))).toBe(
      'Has your offer, and answers by February 17.'
    );
  });
  it('counts from the day they applied, until they’ve met', () => {
    const office = after(rules.move('hester-quaye', 'New'));
    expect(write.whereText(find(office, 'hester-quaye'))).toMatch(
      /^Did a trial shift on Saturday\./
    );
  });
});

describe('the chair', () => {
  const offered = after(
    rules.answer('hester-quaye', {
      kind: 'offer',
      pay: 21.5,
      start: '2027-03-01',
      by: '2027-02-17',
      what: 'Casey sent her an offer',
    }),
    rules.reply('hester-quaye', true)
  );
  it('waits until everybody else has had an answer', () => {
    expect(rules.seat('hester-quaye')(offered)).toBe(offered);
    const others = rules.othersOn(offered, find(offered, 'hester-quaye'));
    const answered = others.reduce(
      (office, { id }) => rules.answer(id, NO)(rules.read(id)(office)),
      offered
    );
    const seated = rules.seat('hester-quaye')(answered);
    expect(rules.openJobs(seated).map(({ id }) => id)).toEqual([
      'shop-lead',
      'driver',
    ]);
    expect(rules.personOf(seated, 'hester-quaye')).toMatchObject({
      job: 'Night baker',
      joined: '2027-03-01',
    });
    expect(write.tableText(seated).title).toMatch(/^Two empty chairs/);
  });
  it('isn’t given to somebody who hasn’t said yes', () => {
    expect(rules.seat('hester-quaye')(FIRST)).toBe(FIRST);
  });
});

describe('people', () => {
  it('each have one seat, and so has each empty chair', () => {
    const { seats: at } = seats.seatsOf(FIRST);
    expect(at).toHaveLength(FIRST.people.length + 3);
    expect(new Set(at.map(({ x, isTop }) => `${x} ${isTop}`)).size).toBe(
      at.length
    );
  });

  it('can share a name without sharing a page', () => {
    const office = after(
      rules.hire({
        name: 'Dagmar Vesey',
        says: 'she',
        team: 'shop',
        job: 'Counter',
        joined: '2027-02-22',
      })
    );
    expect(office.people.at(-1).id).toBe('dagmar-vesey-2');
  });

  it('see a change only once it has Casey’s yes and the owner’s next', () => {
    const office = after(rules.agree(FIRST.changes[0].id));
    expect(office.changes[0].yeses).toBe(1);
    // The next yes is somebody else's to give.
    expect(rules.agree(FIRST.changes[0].id)(office).changes[0].yeses).toBe(1);
  });

  it('say what Joss’s first week still needs, and from whom', () => {
    const joss = rules.personOf(FIRST, 'joss-ibarra');
    expect(
      starting.holdingUp(FIRST, joss).map(id => write.named(FIRST, id))
    ).toEqual(['Gethin']);
  });
});

describe('time off', () => {
  const asked = FIRST.requests[0];
  it('says who else is away and how many that leaves', () => {
    expect(write.requestText(FIRST, asked)).toEqual({
      title: 'Bronwen wants Saturday the 20th off',
      text: expect.stringMatching(/so five of the eight bakers would be in\.$/),
      least:
        'You’ve asked for at least five bakers on a Saturday. This leaves exactly five.',
    });
  });
  it('a yes takes the day, and is given once', () => {
    const office = after(
      rules.answerDaysOff(asked.id, 'yes'),
      rules.answerDaysOff(asked.id, 'no')
    );
    const before = rules.personOf(FIRST, asked.who);
    const now = rules.personOf(office, asked.who);
    expect(now.used).toBe(before.used + 1);
    expect(rules.awayOn(now, asked.from)).toBeTruthy();
    expect(office.requests[0].state).toBe('yes');
  });
});

describe('the numbers', () => {
  it('are worked out from who came and who left', () => {
    const heads = numbers.headsOf(FIRST);
    expect(heads.at(-1).people).toBe(
      FIRST.people.filter(rules.hasStarted).length
    );
    const { joined, left } = numbers.cameAndWent(FIRST);
    expect(heads[0].people + joined - left).toBe(heads.at(-1).people);
    const fills = numbers.fillsOf(FIRST);
    expect(numbers.averageDays(FIRST)).toBe(
      Math.round(fills.reduce((sum, { days }) => sum + days, 0) / fills.length)
    );
  });
  it('count everybody who applied once', () => {
    expect(
      numbers.heardOf(FIRST).reduce((sum, { many }) => sum + many, 0)
    ).toBe(FIRST.applicants.length);
    expect(numbers.waitsOf(FIRST)).toHaveLength(14);
  });
});
