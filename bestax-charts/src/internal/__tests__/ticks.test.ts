import { niceTicks } from '../ticks';

describe('niceTicks', () => {
  it('steps by 1, 2, 2.5 or 5 times a power of ten, from below the least to above the most', () => {
    expect(niceTicks(96.2, 118.7)).toEqual([90, 100, 110, 120]);
    expect(niceTicks(1234.5, 1290.25)).toEqual([1220, 1240, 1260, 1280, 1300]);
    expect(niceTicks(-5, 5)).toEqual([-5, -2.5, 0, 2.5, 5]);
    expect(niceTicks(0, 100)).toEqual([0, 25, 50, 75, 100]);
  });

  it('writes a decimal tick as it reads, not as the sum that reached it', () => {
    expect(niceTicks(0.1, 0.3)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
    expect(niceTicks(0.00012, 0.00019)).toEqual([
      0.00012, 0.00014, 0.00016, 0.00018, 0.0002,
    ]);
  });

  it('keeps a round end that the range already reaches', () => {
    // 0.3 / 0.1 is a hair under 3 as a number, and still reaches 0.3.
    const ticks = niceTicks(0.3, 0.7);
    expect(ticks[0]).toBe(0.3);
    expect(ticks[ticks.length - 1]).toBe(0.7);
  });

  it('gives a range with no width room around its one value', () => {
    expect(niceTicks(100, 100)).toEqual([90, 95, 100, 105, 110]);
    expect(niceTicks(0, 0)).toEqual([-1, -0.5, 0, 0.5, 1]);
  });

  it('gives about as many ticks as it is asked for, two at the least', () => {
    expect(niceTicks(0, 100, 11)).toEqual([
      0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
    ]);
    expect(niceTicks(0, 100, 3)).toEqual([0, 50, 100]);
    expect(niceTicks(0, 100, 0)).toEqual([0, 100]);
  });

  it('takes its ends in either order', () => {
    expect(niceTicks(3, 1)).toEqual(niceTicks(1, 3));
  });

  it('gives the ends of a range too wide to step through', () => {
    expect(niceTicks(-1e308, 1e308)).toEqual([-1e308, 1e308]);
  });
});
