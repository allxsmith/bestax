// @vitest-environment node
import { canMeasurePaths, prepareShapes } from '../morph';

describe('measuring shapes on the server', () => {
  it('measures nothing, since there is no page', () => {
    expect(canMeasurePaths()).toBe(false);
    expect(
      prepareShapes([
        { viewBox: '0 0 1 1', paths: [{ d: 'M0 0 L1 0 L1 1 Z' }] },
      ])
    ).toBeNull();
  });
});
