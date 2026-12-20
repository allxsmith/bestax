import { createId, outputText } from '../util';

describe('createId', () => {
  it('makes ids that differ, with or without getRandomValues', () => {
    const ids = new Set(Array.from({ length: 50 }, createId));
    expect(ids.size).toBe(50);
    vi.stubGlobal('crypto', undefined);
    try {
      expect(createId()).toMatch(/^[0-9a-z]+$/);
      expect(createId()).not.toBe(createId());
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('outputText', () => {
  it('sends a string as it is, anything else as JSON, and nothing as empty', () => {
    expect(outputText('done')).toBe('done');
    expect(outputText({ a: 1 })).toBe('{"a":1}');
    expect(outputText(undefined)).toBe('');
  });
});
