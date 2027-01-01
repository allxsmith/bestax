/**
 * What Daylarder says a day drew over the usual
 * (templates/daylarder/src/data/figures.ts), against the exact mean worked out
 * here in whole numbers. Its test/browser.mjs reads the same from the page.
 */
import assert from 'node:assert/strict';
import { afterEach, describe, it, vi } from 'vitest';
import {
  CIRCUIT_IDS,
  GROUPS,
  PAST_DAYS,
} from '../templates/daylarder/src/data/building.ts';
import { whole } from '../templates/daylarder/src/data/write.ts';

const METER = '../templates/daylarder/src/data/meter.ts';
const FIGURES = '../templates/daylarder/src/data/figures.ts';

const tenths = value => Math.round(value * 10);
const shown = over => `${over < 0 ? '-' : ''}${whole(Math.abs(over))}`;

/** The same from whole numbers: a sum of tenths times 12, rounded once. */
function exact(slots, ids, slotAt) {
  let sum = 0;
  for (const { day, half, load } of slots) {
    const weeks = [7, 14, 21, 28].filter(back => day - back >= -PAST_DAYS);
    for (const id of ids) {
      sum += tenths(load[id]) * 12;
      for (const back of weeks)
        sum -= (tenths(slotAt(day - back, half).load[id]) * 12) / weeks.length;
    }
  }
  assert.ok(Number.isInteger(sum));
  return `${sum < 0 ? '-' : ''}${Math.floor((Math.abs(sum) + 60) / 120)}`;
}

afterEach(() => {
  vi.doUnmock(METER);
  vi.resetModules();
});

describe('how far over the usual a day is', () => {
  const choices = [
    ...GROUPS.map(({ name, circuits }) => [name, circuits]),
    ...CIRCUIT_IDS.map(id => [id, [id]]),
  ];

  it('is the exact mean away for every day and every choice of circuits', async () => {
    const { measured, slotAt } = await import(METER);
    const { overUsual } = await import(FIGURES);
    for (const [name, ids] of choices)
      for (let day = -PAST_DAYS; day <= 0; day += 1) {
        const over = overUsual(measured(day), ids);
        if (day < 7 - PAST_DAYS) assert.equal(over, null);
        else
          assert.equal(
            shown(over),
            exact(measured(day), ids, slotAt),
            `${name}, ${day}`
          );
      }
  });

  it('is too for the last seven days together', async () => {
    const { measured, slotAt } = await import(METER);
    const { overUsual } = await import(FIGURES);
    for (const [name, ids] of choices)
      assert.equal(
        shown(overUsual(measured(-6, 0), ids)),
        exact(measured(-6, 0), ids, slotAt),
        name
      );
  });

  // Made up, since no day above lands between the two: 4.5, 4.5, 4.5 and 4.6
  // come to 4.525, so 5.0 is 0.475 over, which is 0. From a mean rounded to
  // 4.5 first it would be 0.5, which is 1.
  it.each([
    ['rounds the difference alone', 5, [4.5, 4.5, 4.5, 4.6], '0'],
    ['rounds a half up', 5, [4.5, 4.5, 4.5, 4.5], '1'],
    ['rounds a half under the same way', 4, [4.5, 4.5, 4.5, 4.5], '-1'],
  ])('%s', async (_, now, before, text) => {
    const slotAt = (day, half) => ({
      day,
      half,
      load: { cafe: day === 0 ? now : before[-day / 7 - 1] },
    });
    vi.doMock(METER, () => ({ slotAt, measured: () => [] }));
    const { overUsual } = await import(FIGURES);
    assert.equal(shown(overUsual([slotAt(0, 0)], ['cafe'])), text);
  });
});
