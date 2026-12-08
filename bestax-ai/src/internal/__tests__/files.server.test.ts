// @vitest-environment node
import { pageOrigin } from '../files';

describe('pageOrigin on the server', () => {
  it('is nothing, since there is no page', () => {
    expect(pageOrigin()).toBeUndefined();
  });
});
