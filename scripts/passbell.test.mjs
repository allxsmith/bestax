// Passbell's arithmetic (templates/passbell/src/lunch): finding an order room in
// the kitchen, moving it back when something's late, and the money.
import { describe, expect, it } from 'vitest';
import * as bills from '../templates/passbell/src/lunch/bills.ts';
import * as day from '../templates/passbell/src/lunch/day.ts';
import * as menu from '../templates/passbell/src/lunch/menu.ts';
import * as cash from '../templates/passbell/src/lunch/money.ts';
import * as opening from '../templates/passbell/src/lunch/opening.ts';
import * as schedule from '../templates/passbell/src/lunch/schedule.ts';
import * as write from '../templates/passbell/src/lunch/write.ts';

const { FIRST_ORDERS, FIRST_TABS, OPENS_AT } = opening;
const { cooking, offerFor, orderOf, replan } = schedule;
const table7 = FIRST_TABS.find(({ place }) => place === 'table-7');
const line = (item, count = 1, way = {}) => ({
  id: item,
  item,
  count,
  adds: [],
  without: [],
  note: '',
  ...way,
});
const send = (lines, orders, now, no = 90) =>
  orderOf({ no, tab: 'x', name: 'Table 1', lines }, orders, now);

/** No spot has two things on it at once, and nobody's food is split up. */
function expectSound(orders, now) {
  const open = orders.filter(({ servedAt }) => servedAt === undefined);
  const slots = open.flatMap(({ jobs }) =>
    jobs
      .filter(({ isDone }) => !isDone)
      .map(job => ({
        at: `${menu.itemOf(job.item).station} ${job.spot}`,
        from: job.from,
        // Something that should be done and isn't is still in its place.
        to: job.isOn ? Math.max(job.to, now + 1) : job.to,
      }))
  );
  slots.forEach((one, index) =>
    slots
      .slice(index + 1)
      .forEach(other =>
        expect(
          one.at === other.at && one.from < other.to && other.from < one.to
        ).toBe(false)
      )
  );
  for (const order of open) {
    for (const { item, spot, isOn, isDone, to, from } of order.jobs) {
      const { station, minutes } = menu.itemOf(item);
      expect(to - from).toBe(minutes);
      expect(spot).toBeLessThan(menu.stationOf(station).spots);
      if (!isOn && !isDone) expect(to).toBeLessThanOrEqual(order.due);
    }
    // Two for one spot go one after the other, and the last of them is done as
    // the order is.
    if (order.jobs.every(({ isOn, isDone }) => !isOn && !isDone))
      expect(Math.max(...order.jobs.map(({ to }) => to))).toBe(order.due);
    expect(order.due).toBeGreaterThanOrEqual(order.told);
  }
}

describe('the kitchen’s room', () => {
  it('opens with nothing on top of anything', () =>
    expectSound(FIRST_ORDERS, OPENS_AT));

  it('tells Table 7 12:46, and what holds it', () => {
    const offer = offerFor(table7.draft, FIRST_ORDERS, OPENS_AT);
    expect(write.clock(offer.due)).toBe('12:46');
    expect(offer.heldBy).toBe('grill');
    expect(write.offerText(offer, OPENS_AT)).toBe(
      '22 minutes. The grill can’t take it all sooner.'
    );
  });

  it('offers nothing for nothing', () =>
    expect(offerFor([], FIRST_ORDERS, OPENS_AT)).toBeUndefined());

  it('takes as long as the slowest thing when nobody is waiting', () => {
    const offer = offerFor([line('chicken'), line('slaw')], [], OPENS_AT);
    expect(offer.due - OPENS_AT).toBe(menu.itemOf('chicken').minutes);
    expect(offer.isHeld).toBe(false);
    expect(new Set(offer.jobs.map(({ to }) => to)).size).toBe(1);
  });

  it('says which counter two things wait their turn at', () => {
    const offer = offerFor([line('slaw'), line('tomato')], [], OPENS_AT);
    expect(write.offerText(offer, OPENS_AT)).toBe(
      '5 minutes. The cold counter can’t take it all sooner.'
    );
  });

  it('undoes a slip only while its spot is free', () => {
    const [job] = send([line('fries')], [], OPENS_AT).jobs;
    const done = {
      ...send([line('fries')], [], OPENS_AT),
      jobs: [{ ...job, isDone: true }],
    };
    expect(schedule.canUndo(done, 'fries', [done])).toBe(true);
    const next = send([line('rings')], [done], OPENS_AT, 91);
    expect(next.jobs[0].spot).toBe(job.spot);
    expect(schedule.canUndo(done, 'fries', [done, next])).toBe(false);
  });

  it('stays sound however many orders come', () => {
    let orders = FIRST_ORDERS;
    menu.MENU.forEach(({ id }, at) => {
      const other = menu.MENU[(at * 5 + 3) % menu.MENU.length].id;
      const lines = id === other ? [line(id)] : [line(id), line(other, 2)];
      orders = [...orders, send(lines, orders, OPENS_AT, 100 + at)];
    });
    expectSound(orders, OPENS_AT);
  });
});

describe('when something is late', () => {
  const later = (orders, minutes, now = OPENS_AT) => {
    for (let at = 1; at <= minutes; at += 1) {
      orders = replan(orders, now + at);
      expectSound(orders, now + at);
    }
    return orders;
  };

  it('moves what’s behind it back, all of each order together', () => {
    const orders = later(FIRST_ORDERS, 5);
    const nine = orders.find(({ name }) => name === 'Table 9');
    expect(write.clock(nine.told)).toBe('12:33');
    expect(write.clock(nine.due)).toBe('12:36');
    expect(nine.due).toBeGreaterThan(nine.told);
  });

  it('never brings an order forward', () => {
    let orders = FIRST_ORDERS;
    for (let at = 1; at < 30; at += 1) {
      const next = replan(orders, OPENS_AT + at);
      next.forEach((order, index) =>
        expect(order.due).toBeGreaterThanOrEqual(orders[index].due)
      );
      orders = next;
    }
  });

  it('leaves everybody’s time alone when each thing is done on time', () => {
    let orders = FIRST_ORDERS.map(order =>
      order.name === 'Table 6'
        ? {
            ...order,
            servedAt: OPENS_AT,
            jobs: order.jobs.map(job => ({ ...job, isDone: true })),
          }
        : order
    );
    for (let now = OPENS_AT + 1; now < OPENS_AT + 20; now += 1) {
      orders = orders.map(order => {
        if (order.servedAt !== undefined) return order;
        const jobs = order.jobs.map(job =>
          job.isOn && job.to <= now ? { ...job, isDone: true } : job
        );
        return jobs.every(({ isDone }) => isDone)
          ? { ...order, jobs, servedAt: now }
          : { ...order, jobs };
      });
      orders = replan(orders, now);
      orders
        .filter(({ name }) => name !== 'Table 6')
        .forEach(order => expect(order.due).toBe(order.told));
    }
    expect(cooking(orders)).toEqual([]);
  });
});

describe('the money', () => {
  const bill = (tab, taken = []) => bills.billOf(tab, FIRST_ORDERS, taken);

  it('reads what was typed, and nothing that isn’t an amount', () => {
    expect(cash.centsOf('52.5')).toBe(5250);
    expect(cash.centsOf('$1,052')).toBe(105_200);
    for (const text of ['', 'x', '-5', '1.234', '5 6'])
      expect(cash.centsOf(text)).toBeNaN();
  });

  it('gives change in the fewest, and says it', () => {
    expect(write.changeText(140)).toBe(
      'One $1, one quarter, one dime and one nickel.'
    );
    for (let cents = 0; cents < 4000; cents += 37)
      expect(
        cash
          .changeOf(cents)
          .reduce((sum, { coin, count }) => sum + coin.cents * count, 0)
      ).toBe(cents);
  });

  it('never offers less cash than the bill', () => {
    for (let cents = 1; cents < 20_000; cents += 333)
      for (const note of cash.likelyCash(cents))
        expect(note).toBeGreaterThanOrEqual(cents);
  });

  it('takes a discount off a bill', () => {
    const neighbors = opening.DISCOUNTS.find(({ percent }) => percent === 10);
    expect(bill({ ...table7, discount: neighbors.id })).toMatchObject({
      sum: 5400,
      off: 540,
      total: 4860,
      owed: 4860,
    });
  });

  it('splits it so the parts always come to the bill', () => {
    const table3 = FIRST_TABS.find(({ place }) => place === 'table-3');
    const pieces = bills.piecesOf(bill(table3).lines);
    for (const discount of opening.DISCOUNTS.map(({ id }) => id))
      for (let people = 1; people <= 8; people += 1)
        for (const isEven of [true, false]) {
          const whose = Object.fromEntries(
            pieces.slice(1).map(({ key }, at) => [key, at])
          );
          let tab = { ...table3, people, discount, split: { isEven, whose } };
          const taken = [];
          // Each in turn, and whoever's left still comes to what's owed.
          for (let person = people - 1; person >= 0; person -= 1) {
            const owed = bill(tab, taken).owed;
            const shares = bills.sharesOf(tab, bill(tab, taken), taken);
            const left = shares.filter(({ how }) => !how);
            expect(left.reduce((sum, { cents }) => sum + cents, 0)).toBe(owed);
            expect(left.every(({ cents }) => cents >= 0)).toBe(true);
            taken.push({
              id: String(person),
              tab: tab.id,
              cents: shares[person].cents,
              how: 'cash',
              at: OPENS_AT,
              person,
            });
          }
          expect(bill(tab, taken).owed).toBe(0);
        }
  });

  it('shares what’s ordered once everybody has paid', () => {
    const tab = { ...table7, people: 2, draft: [line('coffee')] };
    const paid = [0, 1].map(person => ({
      id: String(person),
      tab: tab.id,
      cents: 100,
      how: 'cash',
      at: OPENS_AT,
      person,
    }));
    const shares = bills.sharesOf(tab, bill(tab, paid), paid);
    expect(shares.map(({ cents }) => cents)).toEqual([38, 37]);
    expect(shares.some(({ how }) => how)).toBe(false);
  });

  it('shares it with somebody who had nothing to pay before', () => {
    const before = line('coffee');
    const tab = {
      ...table7,
      people: 2,
      draft: [before],
      split: { isEven: false, whose: { [`${before.id}:0`]: 0 } },
    };
    expect(bills.sharesOf(tab, bill(tab), []).map(each => each.cents)).toEqual([
      275, 0,
    ]);
    const paid = [
      {
        id: 'a',
        tab: tab.id,
        cents: 275,
        how: 'cash',
        at: OPENS_AT,
        person: 0,
        isLast: true,
      },
    ];
    expect(bills.sharesOf(tab, bill(tab, paid), paid)).toEqual([
      { person: 0, cents: 275, how: 'cash' },
      { person: 1, cents: 0 },
    ]);
    expect(
      write.splitText(bills.sharesOf(tab, bill(tab, paid), paid), false).text
    ).toBe('Everybody has paid.');
    const more = { ...tab, draft: [before, { ...before, id: 'later' }] };
    expect(bills.sharesOf(more, bill(more, paid), paid)).toEqual([
      { person: 0, cents: 138 },
      { person: 1, cents: 137 },
    ]);
  });

  it('shares what was everybody’s as evenly as the whole', () => {
    const table3 = FIRST_TABS.find(({ place }) => place === 'table-3');
    const cents = isEven =>
      bills
        .sharesOf({ ...table3, split: { isEven, whose: {} } }, bill(table3), [])
        .map(each => each.cents);
    expect(cents(false)).toEqual(cents(true));
    expect(cents(true)).toEqual([909, 908, 908]);
  });
});

describe('the day', () => {
  const till = { taken: [], givenBack: opening.FIRST_GIVEN_BACK };

  it('adds up', () => {
    expect(cash.money(day.dayTotal([]))).toBe('$1,032.90');
    expect(day.drawerOf(till).expect).toBe(55_085);
    expect(day.countOf(opening.FIRST_COUNT)).toBe(54_885);
    expect(write.drawerTitle(till, opening.FIRST_COUNT)).toBe(
      'The drawer is $2.00 short'
    );
  });

  it('counts a payment in its hour, and only cash in the drawer', () => {
    const taken = [
      { id: 'a', tab: 'x', cents: 1000, how: 'cash', at: OPENS_AT },
      { id: 'b', tab: 'x', cents: 500, how: 'card', at: OPENS_AT + 60 },
    ];
    const before = day.hoursOf([], OPENS_AT + 60);
    const after = day.hoursOf(taken, OPENS_AT + 60);
    expect(after.find(({ hour }) => hour === 13).cents).toBe(500);
    expect(after.find(({ hour }) => hour === 12).cents).toBe(
      before.find(({ hour }) => hour === 12).cents + 1000
    );
    expect(day.drawerOf({ ...till, taken }).expect).toBe(56_085);
  });
});

describe('the words', () => {
  it('say what the screens show', () => {
    expect(write.kitchenTitle(FIRST_ORDERS, OPENS_AT)).toBe(
      'Six orders to finish. Table 6 is waiting on its fries.'
    );
    expect(write.nextUp(FIRST_ORDERS).title).toBe('3 chicken plates at 12:26');
    expect(write.menuText(opening.FIRST_LEFT).title).toBe(
      'Cherry pie has run out'
    );
  });
});
