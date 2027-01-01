/**
 * The figures of Fennelgate's day (templates/fennelgate/src/data): the sums a
 * card, a chart and a list each take from the same visits, before and after
 * people are asked to come later. test/browser.mjs in the template checks that
 * the pages show them.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import {
  axisTo,
  buildingAxis,
  visitsAxis,
} from '../templates/fennelgate/src/data/axis.ts';
import { ROOMS } from '../templates/fennelgate/src/data/clinicians.ts';
import {
  AS_BOOKED,
  comeLater,
  inStage,
  momentsOf,
  NOW,
  OPENS,
  SUGGESTED,
  waitOf,
} from '../templates/fennelgate/src/data/day.ts';
import { HOURS, ROOM_DAYS } from '../templates/fennelgate/src/data/figures.ts';
import {
  byAhead,
  lengthsOf,
  noShowsIn,
} from '../templates/fennelgate/src/data/history.ts';

const STAGES = ['to-come', 'waiting', 'in-room', 'seen-now', 'done'];

describe("Fennelgate's day", () => {
  for (const [name, day] of [
    ['as booked', AS_BOOKED],
    ['once people are asked to come later', SUGGESTED.day],
  ])
    it(`adds up ${name}`, () => {
      const staged = STAGES.flatMap(stage => inStage(day, stage));
      assert.equal(staged.length, day.visits.length);
      for (const { arrives, roomed, starts, ends } of day.visits)
        assert.ok(arrives <= roomed && roomed <= starts && starts < ends);
      for (const { visits } of day.turns) {
        const inOrder = visits.toSorted((one, two) => one.starts - two.starts);
        inOrder.forEach((visit, index) =>
          assert.ok(index === 0 || inOrder[index - 1].ends <= visit.starts)
        );
      }
      for (const { time, seen, ready } of momentsOf(day))
        assert.ok(seen + ready <= ROOMS, time);
      const now = momentsOf(day).find(({ at }) => at === NOW);
      assert.equal(now.waiting, inStage(day, 'waiting').length);
      // No crowd falls between the steps the chart draws.
      const ahead = day.visits.filter(visit => visit.arrives > NOW + 5);
      for (const { arrives } of ahead) {
        const waiting = day.visits.filter(
          one => one.arrives <= arrives && one.roomed > arrives
        ).length;
        const step = momentsOf(day).findLast(({ at }) => at <= arrives);
        assert.ok(step.waiting >= waiting, step.time);
      }
    });

  it('spares people a wait without anyone being seen later', () => {
    const { before, after, minutes, day, waitBefore, waitAfter } = SUGGESTED;
    const seen = one =>
      one.visits.map(({ no, starts, ends }) => [no, starts, ends]);
    assert.deepEqual(seen(day), seen(AS_BOOKED));
    assert.ok(waitAfter < waitBefore);
    after.forEach((visit, index) => {
      assert.equal(visit.asked, before[index].booked + minutes);
      assert.equal(waitOf(visit), waitOf(before[index]) - minutes);
      assert.ok(waitOf(visit) > 0);
    });
    // Worked out again, it's the same move from a day left as it was.
    assert.deepEqual(comeLater(AS_BOOKED).day, day);
    assert.ok(AS_BOOKED.visits.every(visit => visit.asked === undefined));
  });

  it("shares each room's time out, and each visit among the hours", () => {
    for (const { seen, ready, cleaning, empty } of ROOM_DAYS) {
      assert.equal(seen + ready + cleaning + empty, NOW - OPENS);
      assert.ok(empty >= 0);
    }
    const booked = HOURS.reduce((total, hour) => total + hour.booked, 0);
    const own = AS_BOOKED.turns.reduce(
      (total, { visits, noShows }) => total + visits.length + noShows.length,
      0
    );
    assert.equal(booked, own);
  });
});

describe("Fennelgate's last weeks", () => {
  it('lists the no-shows each bar counts', () => {
    for (const period of ['4w', '8w', '12w']) {
      const all = noShowsIn(period);
      assert.equal(new Set(all.map(({ id }) => id)).size, all.length);
      const counted = byAhead(period);
      assert.equal(
        counted.reduce((total, { missed }) => total + missed, 0),
        all.length
      );
      assert.ok(counted.every(({ missed, booked }) => missed < booked));
    }
  });

  it('counts every visit in one stretch of minutes', () => {
    for (const { clinician } of AS_BOOKED.turns) {
      const { bins, total } = lengthsOf(clinician);
      assert.equal(
        bins.reduce((sum, { visits }) => sum + visits, 0),
        total
      );
    }
  });
});

describe("Fennelgate's axes", () => {
  it('are what this day needs, moved or not', () => {
    for (const day of [AS_BOOKED, SUGGESTED.day])
      assert.deepEqual(buildingAxis(day), {
        domain: [-10, 8],
        ticks: [-8, -4, 0, 4, 8],
      });
    for (const { visits } of AS_BOOKED.turns)
      assert.deepEqual(visitsAxis(visits).ticks, [0, 25, 50, 75, 100]);
  });

  it('hold a busier day, with a number near its most', () => {
    // Twice the people, each of them in the building for an hour longer.
    const visits = AS_BOOKED.visits.flatMap(visit => {
      const busier = { ...visit, arrives: visit.arrives - 60 };
      return [busier, busier];
    });
    const busy = { ...AS_BOOKED, visits };
    const { domain, ticks } = buildingAxis(busy);
    const moments = momentsOf(busy);
    const waiting = Math.max(...moments.map(one => one.waiting));
    const inRooms = Math.max(...moments.map(one => one.seen + one.ready));
    assert.ok(waiting > 10 && inRooms > ROOMS);
    assert.ok(-domain[0] >= waiting && domain[1] >= inRooms);
    const step = ticks[1] - ticks[0];
    assert.ok(ticks[0] - domain[0] < step && domain[1] - ticks.at(-1) < step);

    const own = visitsAxis(visits);
    const longest = Math.max(
      ...visits.map(({ arrives, ends }) => ends - arrives)
    );
    assert.ok(longest > 100 && own.domain[1] >= longest);
    assert.equal(own.ticks.at(-1), own.domain[1]);
  });

  it('widen their steps rather than crowd them', () => {
    assert.deepEqual(axisTo([16], 5).ticks, [0, 5, 10, 15, 20]);
    assert.deepEqual(axisTo([47], 5).ticks, [0, 10, 20, 30, 40, 50]);
    assert.deepEqual(axisTo([], 5).ticks, [0, 5]);
  });
});
