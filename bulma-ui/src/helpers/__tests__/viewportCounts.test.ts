import {
  VIEWPORT_COUNT_SUFFIXES,
  viewportCountStyle,
  wholeCount,
} from '../viewportCounts';

describe('wholeCount', () => {
  it('leaves an unset count unset', () => {
    expect(wholeCount(undefined)).toBeUndefined();
  });

  it('rounds down and never goes below 1', () => {
    expect(wholeCount(3)).toBe(3);
    expect(wholeCount(2.9)).toBe(2);
    expect(wholeCount(0)).toBe(1);
    expect(wholeCount(-4)).toBe(1);
    expect(wholeCount(NaN)).toBe(1);
  });
});

describe('viewportCountStyle', () => {
  it('writes each count that is set under its viewport suffix', () => {
    expect(
      viewportCountStyle('thing-columns', [6, undefined, 4, undefined, 2, 3])
    ).toEqual({
      '--bulma-thing-columns-fullhd': 6,
      '--bulma-thing-columns-desktop': 4,
      '--bulma-thing-columns-mobile': 2,
      '--bulma-thing-columns': 3,
    });
  });

  it('writes nothing when no count is set', () => {
    expect(
      viewportCountStyle(
        'thing-columns',
        VIEWPORT_COUNT_SUFFIXES.map(() => undefined)
      )
    ).toEqual({});
  });
});
