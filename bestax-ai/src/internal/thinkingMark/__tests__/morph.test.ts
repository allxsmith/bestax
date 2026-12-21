import {
  align,
  canMeasurePaths,
  centroid,
  flowPoints,
  lerpPoints,
  mixColor,
  pairLayers,
  prepareShapes,
  reversed,
  signedArea,
  toPath,
  type MorphPair,
} from '../morph';
import { installPathGeometry } from './geometry';

const SQUARE = 'M0 0 L10 0 L10 10 L0 10 Z';
// The same square, walked the other way.
const SQUARE_BACK = 'M0 0 L0 10 L10 10 L10 0 Z';
const SMALL = 'M4 4 L6 4 L6 6 L4 6 Z';
const points = (...values: number[]) => Float64Array.from(values);

describe('the outline helpers', () => {
  it('reads an outline’s winding from its area, and walks it the other way', () => {
    const square = points(0, 0, 10, 0, 10, 10, 0, 10);
    expect(signedArea(square)).toBe(100);
    expect(signedArea(reversed(square))).toBe(-100);
    expect(Array.from(reversed(square))).toEqual([0, 10, 10, 10, 10, 0, 0, 0]);
  });

  it('finds the middle of an outline', () => {
    expect(centroid(points(0, 0, 10, 0, 10, 10, 0, 10))).toEqual([5, 5]);
  });

  it('turns an outline’s start to where it lines up with another', () => {
    const a = points(0, 0, 10, 0, 10, 10, 0, 10);
    // The same corners, starting two along.
    const b = points(10, 10, 0, 10, 0, 0, 10, 0);
    expect(Array.from(align(a, b))).toEqual(Array.from(a));
  });

  it('goes from one outline to another point by point', () => {
    const a = points(0, 0, 10, 0);
    const b = points(10, 10, 20, 0);
    expect(Array.from(lerpPoints(a, b, 0))).toEqual([0, 0, 10, 0]);
    expect(Array.from(lerpPoints(a, b, 0.5))).toEqual([5, 5, 15, 0]);
    const out = new Float64Array(4);
    expect(lerpPoints(a, b, 1, out)).toBe(out);
    expect(Array.from(out)).toEqual([10, 10, 20, 0]);
  });

  it('writes an outline as a closed path', () => {
    expect(toPath(points(0, 0, 10, 0, 10, 10))).toBe(
      'M0.0 0.0L10.0 0.0L10.0 10.0Z'
    );
  });

  it('mixes two hex colors, and changes any other pair over halfway', () => {
    expect(mixColor('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mixColor('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(mixColor('#000000', '#ffffff', 0.5)).toBe('rgb(128 128 128)');
    expect(mixColor('currentColor', '#ffffff', 0.4)).toBe('currentColor');
    expect(mixColor('currentColor', '#ffffff', 0.6)).toBe('#ffffff');
    expect(mixColor('#ffffff', 'red', 0.2)).toBe('#ffffff');
  });

  it('leaves an outline as it is where the flow’s cycle begins, and ripples it between', () => {
    const square = points(0, 0, 10, 0, 10, 10, 0, 10);
    const at = (phase: number) =>
      Array.from(flowPoints(square, phase, [5, 5])).map(
        value => Math.round(value * 1e6) / 1e6
      );
    expect(at(0)).toEqual(Array.from(square));
    expect(at(1)).toEqual(Array.from(square));
    expect(at(0.5)).not.toEqual(Array.from(square));
    // A stronger flow moves the points further.
    const far = (amount: number) =>
      Math.abs(flowPoints(square, 0.5, [5, 5], amount)[0]);
    expect(far(0.3)).toBeGreaterThan(far(0.11));
  });
});

describe('measuring shapes', () => {
  it('says it can’t where the page has no path geometry, and prepares nothing', () => {
    expect(canMeasurePaths()).toBe(false);
    expect(
      prepareShapes([{ viewBox: '0 0 10 10', paths: [{ d: SQUARE }] }])
    ).toBeNull();
  });

  describe('with path geometry', () => {
    let restore: () => void;
    beforeEach(() => {
      restore = installPathGeometry();
    });
    afterEach(() => restore());

    it('resamples each path to the same count, wound the same way, and leaves nothing in the page', () => {
      expect(canMeasurePaths()).toBe(true);
      const prepared = prepareShapes(
        [
          { viewBox: '0 0 10 10', paths: [{ d: SQUARE, fill: '#112233' }] },
          { viewBox: '0 0 10 10', paths: [{ d: SQUARE_BACK }] },
        ],
        8
      );
      expect(prepared).toHaveLength(2);
      const [first, second] = prepared!;
      expect(first[0].pts).toHaveLength(16);
      expect(first[0].fill).toBe('#112233');
      // A path with no fill takes the text's color.
      expect(second[0].fill).toBe('currentColor');
      expect(Math.sign(signedArea(first[0].pts))).toBe(1);
      expect(Math.sign(signedArea(second[0].pts))).toBe(1);
      expect(document.body.querySelector('svg')).toBeNull();
    });

    it('grows a layer a shape lacks from the middle of its last path, in that path’s fill', () => {
      const prepared = prepareShapes(
        [
          {
            viewBox: '0 0 10 10',
            paths: [
              { d: SQUARE, fill: '#000000' },
              { d: SMALL, fill: '#ffffff' },
            ],
          },
          { viewBox: '0 0 10 10', paths: [{ d: SQUARE, fill: '#ff0000' }] },
        ],
        4
      )!;
      expect(prepared[1]).toHaveLength(2);
      expect(Array.from(prepared[1][1].pts)).toEqual([5, 5, 5, 5, 5, 5, 5, 5]);
      expect(prepared[1][1].fill).toBe('#ff0000');
    });

    it('lines a change’s layers up once, and keeps them for the next time round', () => {
      const prepared = prepareShapes(
        [
          { viewBox: '0 0 10 10', paths: [{ d: SQUARE, fill: '#000000' }] },
          { viewBox: '0 0 10 10', paths: [{ d: SMALL, fill: '#ffffff' }] },
        ],
        4
      )!;
      const cache = new Map<string, MorphPair[]>();
      const pairs = pairLayers(cache, prepared, 0, 1);
      expect(pairs[0].fromFill).toBe('#000000');
      expect(pairs[0].toFill).toBe('#ffffff');
      expect(Array.from(pairs[0].to)).toEqual([4, 4, 6, 4, 6, 6, 4, 6]);
      expect(pairLayers(cache, prepared, 0, 1)).toBe(pairs);
      expect(pairLayers(cache, prepared, 1, 0)).not.toBe(pairs);
    });
  });
});
