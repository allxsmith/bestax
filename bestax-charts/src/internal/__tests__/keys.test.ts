import { readKey } from '../keys';

describe('readKey', () => {
  it('reads a key with no dots or brackets as written', () => {
    expect(readKey({ online: 120 }, 'online')).toBe(120);
    expect(readKey({ online: 120 }, 'retail')).toBeUndefined();
    expect(readKey({ '': 1 }, '')).toBe(1);
  });

  it('reads a key with dots as a path when the row has no such key', () => {
    const row = { scores: { ana: 3, ben: { total: 7 } } };
    expect(readKey(row, 'scores.ana')).toBe(3);
    expect(readKey(row, 'scores.ben.total')).toBe(7);
  });

  it('reads the row’s own key first, even one holding nothing', () => {
    expect(readKey({ 'scores.ana': 1, scores: { ana: 2 } }, 'scores.ana')).toBe(
      1
    );
    // An own key whose value is undefined is still the row's answer, as it
    // is for Recharts, so the path is not tried.
    expect(
      readKey({ 'scores.ana': undefined, scores: { ana: 2 } }, 'scores.ana')
    ).toBeUndefined();
  });

  it('steps into arrays by index, in brackets or after a dot', () => {
    const row = { points: [{ y: 4 }, { y: 5 }], 0: 'first' };
    expect(readKey(row, 'points[1].y')).toBe(5);
    expect(readKey(row, 'points.1.y')).toBe(5);
    expect(readKey({ points: [[1, 2]] }, 'points[0][1]')).toBe(2);
    expect(readKey({ points: [{ y: 4 }] }, 'points.[0].y')).toBe(4);
    expect(readKey({ a: [{ b: 6 }] }, 'a[0]b')).toBe(6);
    expect(readKey({ 0: { y: 8 } }, '[0].y')).toBe(8);
  });

  it('takes a quoted name in brackets whole, dots and all', () => {
    const row = { meta: { 'a.b': 1, 'say "hi"': 2, "it's": 3, '\\': 4 } };
    expect(readKey(row, 'meta["a.b"]')).toBe(1);
    expect(readKey(row, "meta['a.b']")).toBe(1);
    expect(readKey(row, 'meta["say \\"hi\\""]')).toBe(2);
    expect(readKey(row, 'meta["it\'s"]')).toBe(3);
    expect(readKey(row, 'meta["\\\\"]')).toBe(4);
  });

  it('splits an unquoted name in brackets at its dots, unless it is a number', () => {
    const row = { a: { b: { c: 1 }, '1.5': 2, '-1': 3, '': 4 } };
    expect(readKey(row, 'a[b.c]')).toBe(1);
    expect(readKey(row, 'a[1.5]')).toBe(2);
    expect(readKey(row, 'a[-1]')).toBe(3);
    expect(readKey(row, 'a[]')).toBe(4);
  });

  it('steps through an empty name between two dots', () => {
    expect(readKey({ a: { '': { b: 1 } } }, 'a..b')).toBe(1);
    expect(readKey({ a: [{ '': { b: 2 } }] }, 'a[0]..b')).toBe(2);
  });

  it('reads what brackets left open hold so far', () => {
    const row = { a: { b: { c: 1, 'x\\': 2 } } };
    expect(readKey(row, 'a.b[c')).toBe(1);
    expect(readKey(row, 'a.b["c')).toBe(1);
    expect(readKey(row, 'a.b["x\\')).toBe(2);
    expect(readKey(row, 'a.b[')).toEqual({ c: 1, 'x\\': 2 });
  });

  it('reads a key that starts or ends with a dot, or has no brackets that close, as written', () => {
    const row = { a: { b: 1 }, b: 2 };
    expect(readKey(row, '.a')).toBeUndefined();
    expect(readKey(row, 'a.')).toBeUndefined();
    expect(readKey(row, 'a[b')).toBeUndefined();
    expect(readKey({ 'a[b': 3 }, 'a[b')).toBe(3);
  });

  it('reads nothing where a path runs out, or names no step', () => {
    expect(readKey({ a: null }, 'a.b')).toBeUndefined();
    expect(readKey({ a: { b: undefined } }, 'a.b.c')).toBeUndefined();
    expect(readKey({}, 'a.b')).toBeUndefined();
    expect(readKey({ a: 1 }, '[.]')).toBeUndefined();
    expect(readKey(undefined, 'a')).toBeUndefined();
    expect(readKey(null, 'a.b')).toBeUndefined();
  });

  it('never reads __proto__', () => {
    expect(readKey({}, '__proto__')).toBeUndefined();
    expect(readKey({ a: {} }, 'a.__proto__')).toBeUndefined();
    expect(readKey({ a: {} }, 'a["__proto__"].b')).toBeUndefined();
  });
});
