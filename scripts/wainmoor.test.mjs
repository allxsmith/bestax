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
import { risksIn } from '../templates/wainmoor/src/data/risk.ts';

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

describe("Wainmoor's stops at risk", () => {
  const counted = ({ risks }) =>
    risks.reduce((total, { closes }) => total + closes.length, 0);
  const risksOf = ({ rounds }) =>
    rounds.reduce((total, { mayMiss }) => total + mayMiss, 0);

  it('counts each once, planned and moved', () => {
    for (const day of [AS_PLANNED, SUGGESTED.day]) {
      const { risks, halfHours } = risksIn(day);
      assert.equal(counted({ risks }), day.mayMiss);
      assert.deepEqual(
        risks.map(({ id, color }) => [id, color]),
        [
          ['W07', 'var(--risk-1)'],
          ['W14', 'var(--risk-2)'],
          ['W11', 'var(--risk-3)'],
        ]
      );
      assert.deepEqual(
        halfHours,
        [14.5, 15, 15.5, 16, 16.5, 17, 17.5].map(hour => hour * 60)
      );
    }
  });

  it('takes more late vans than it has colors, and a later hour', () => {
    // Two more vans run late, and a stop of one is promised by 18:00.
    const late = new Set(['W03', 'W06']);
    const rounds = AS_PLANNED.rounds.map(round => {
      if (!late.has(round.van.id)) return round;
      const stops = round.stops.map((stop, index, { length }) =>
        index === length - 1
          ? { ...stop, closes: 18 * 60, at: 18 * 60 + 5 }
          : stop
      );
      return { ...round, stops, mayMiss: round.mayMiss + 1 };
    });
    const edited = { ...AS_PLANNED, rounds };
    for (const planned of [edited, AS_PLANNED]) {
      const { risks, halfHours } = risksIn(edited, planned);
      assert.equal(counted({ risks }), risksOf(edited));
      assert.equal(halfHours.at(-1), 18 * 60);
      for (const { closes } of risks)
        assert.ok(closes.every(end => halfHours.includes(end)));
      assert.equal(new Set(risks.map(({ color }) => color)).size, 4);
      assert.equal(risks.at(-1).label, '2 other vans, 2');
    }
  });

  it('has no half hours on a day with nothing at risk', () => {
    const calm = { ...AS_PLANNED, rounds: [] };
    assert.deepEqual(risksIn(calm, calm), { risks: [], halfHours: [] });
  });
});
