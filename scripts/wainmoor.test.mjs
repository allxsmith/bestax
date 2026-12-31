/**
 * The figures of Wainmoor's board (templates/wainmoor/src/data): the sums a
 * card, a chart and a list each take from the same stops, before and after
 * the move. test/browser.mjs in the template checks that the pages show them.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import {
  AS_PLANNED,
  bestMove,
  isLate,
  NOW,
  SUGGESTED,
  TARGET,
} from '../templates/wainmoor/src/data/day.ts';
import {
  daysIn,
  failuresByReason,
  PAST_DAYS,
} from '../templates/wainmoor/src/data/history.ts';

const stopsOf = day => day.rounds.flatMap(round => round.stops);

describe("Wainmoor's day", () => {
  for (const [name, day] of [
    ['as planned', AS_PLANNED],
    ['once the stops have moved', SUGGESTED.day],
  ])
    it(`adds up ${name}`, () => {
      const stops = stopsOf(day);
      const missing = stops.filter(isLate);
      assert.equal(day.stops, stops.length);
      assert.equal(day.reached, stops.filter(stop => stop.at <= NOW).length);
      assert.equal(day.mayMiss + day.missed, missing.length);
      assert.equal(day.onTime, 1 - missing.length / stops.length);
      for (const round of day.rounds) {
        const times = round.stops.map(stop => stop.at);
        assert.deepEqual(
          times,
          times.toSorted((one, two) => one - two)
        );
        assert.equal(round.finish, times.at(-1));
      }
    });

  it('gets to its target by the move alone', () => {
    assert.ok(AS_PLANNED.onTime < TARGET && SUGGESTED.day.onTime > TARGET);
    assert.ok(SUGGESTED.day.late < AS_PLANNED.late);
  });

  it('moves stops without losing one, or touching the day before the move', () => {
    const { given, taken, day } = SUGGESTED;
    const names = one => stopsOf(one).map(stop => stop.address);
    assert.deepEqual(names(day).toSorted(), names(AS_PLANNED).toSorted());
    assert.deepEqual(
      taken.map(stop => [stop.from.no, stop.address]),
      given.map(stop => [stop.no, stop.address])
    );
    assert.ok(taken.every(stop => stop.at >= stop.opens && !isLate(stop)));
    assert.ok(given.every(stop => stop.no > SUGGESTED.meetingStop.no));
    // Worked out again, it's the same move from the same day.
    assert.deepEqual(names(bestMove(AS_PLANNED).day), names(day));
  });
});

describe("Wainmoor's last weeks", () => {
  it('has no more stops out of time than stops not on time', () => {
    for (const { date, stops, onTime, failures } of PAST_DAYS) {
      const out = failures.filter(one => one.reason === 'Ran out of time');
      assert.ok(out.length <= stops - onTime, date);
    }
  });

  it('counts each failure once, by its reason', () => {
    for (const period of ['1w', '2w', '4w']) {
      const days = daysIn(period);
      const all = days.flatMap(day => day.failures);
      assert.equal(new Set(all.map(one => one.id)).size, all.length);
      assert.equal(
        failuresByReason(days).reduce((total, one) => total + one.stops, 0),
        all.length
      );
    }
  });
});
