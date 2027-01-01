/**
 * QRCode's encoder against `qr`, a separate encoder and decoder that's here
 * for these tests alone. A code that's a little wrong may still scan on one
 * phone and not on another, so matching module for module is the bar, not
 * looking right.
 */
import referenceEncode from 'qr';
import decode from 'qr/decode.js';
import { encodeQR, type QRErrorCorrection, type QRMatrix } from '../qrEncoder';

const LEVELS: QRErrorCorrection[] = ['L', 'M', 'Q', 'H'];
const VERSIONS = Array.from({ length: 40 }, (_, i) => i + 1);
const MASKS = Array.from({ length: 8 }, (_, i) => i);
const REFERENCE_LEVEL = {
  L: 'low',
  M: 'medium',
  Q: 'quartile',
  H: 'high',
} as const;

const print = (matrix: QRMatrix | null) =>
  matrix?.map(row => row.join('')).join('\n');

/** The same code from `qr`, whose smallest border is one module. */
const reference = (
  text: string,
  level: QRErrorCorrection,
  force: { version?: number; mask?: number }
) =>
  referenceEncode(text, 'raw', {
    ecc: REFERENCE_LEVEL[level],
    encoding: 'byte',
    border: 1,
    ...force,
  })
    .slice(1, -1)
    .map(row => row.slice(1, -1).map(Number).join(''))
    .join('\n');

/** Reads a matrix the way a scanner would, from pixels with a quiet zone. */
const read = (matrix: QRMatrix, scale = 3) => {
  const size = (matrix.length + 8) * scale;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const row = matrix[Math.floor(y / scale) - 4];
      if (row?.[Math.floor(x / scale) - 4]) {
        data.fill(0, (y * size + x) * 4, (y * size + x) * 4 + 3);
      }
    }
  }
  return decode(
    { width: size, height: size, data },
    { effort: Infinity, timeLimit: Infinity }
  );
};

/** Text of a length, with nothing regular about it. */
const textOf = (length: number) =>
  Array.from({ length }, (_, i) =>
    String.fromCharCode(33 + ((i * i * 7 + i * 31) % 94))
  ).join('');

/** The most bytes a version holds, found by asking the encoder. */
const capacityOf = (version: number, level: QRErrorCorrection) => {
  let low = 1;
  let high = 3000;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (encodeQR('a'.repeat(middle), level, { version, mask: 0 })) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  return low;
};

/**
 * The format's four penalty rules, written out the slow way, module by
 * module, rather than as the encoder's own patterns.
 */
const penaltyOf = (matrix: QRMatrix) => {
  const size = matrix.length;
  const FINDERS = [
    [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1],
  ];
  let penalty = 0;
  let dark = 0;
  for (const at of [
    (line: number, i: number) => matrix[line][i],
    (line: number, i: number) => matrix[i][line],
  ]) {
    for (let line = 0; line < size; line++) {
      let run = 0;
      for (let i = 0; i < size; i++) {
        run = i > 0 && at(line, i) === at(line, i - 1) ? run + 1 : 1;
        if (run === 5) penalty += 3;
        if (run > 5) penalty += 1;
        for (const finder of FINDERS) {
          if (
            i + finder.length <= size &&
            finder.every((value, k) => at(line, i + k) === value)
          ) {
            penalty += 40;
          }
        }
      }
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      dark += matrix[y][x];
      const square = [
        matrix[y][x],
        matrix[y][x + 1],
        matrix[y + 1]?.[x],
        matrix[y + 1]?.[x + 1],
      ];
      if (square.every(value => value === square[0])) penalty += 3;
    }
  }
  const percent = (dark * 100) / (size * size);
  return penalty + 10 * Math.floor(Math.abs(percent - 50) / 5);
};

describe('encodeQR', () => {
  describe.each(LEVELS)('at level %s', level => {
    it.each(VERSIONS)(
      'matches another encoder in version %i, full and nearly empty',
      version => {
        const capacity = capacityOf(version, level);
        const full = textOf(capacity);
        // Every mask on a full code, and the other lengths under one each.
        for (const mask of MASKS) {
          expect(print(encodeQR(full, level, { version, mask }))).toBe(
            reference(full, level, { version, mask })
          );
        }
        for (const [i, length] of [1, capacity - 1].entries()) {
          const text = textOf(length);
          const mask = (version + i) % 8;
          expect(print(encodeQR(text, level, { version, mask }))).toBe(
            reference(text, level, { version, mask })
          );
        }
        // One byte more fits neither encoder.
        const over = textOf(capacity + 1);
        expect(encodeQR(over, level, { version })).toBeNull();
        expect(() => reference(over, level, { version })).toThrow();
      }
    );

    it('steps up to the next version at the edge of each one', () => {
      for (const version of [1, 6, 9, 10, 26, 39]) {
        const capacity = capacityOf(version, level);
        const sizeFor = (length: number) =>
          encodeQR(textOf(length), level)?.length;
        expect(sizeFor(capacity)).toBe(17 + 4 * version);
        expect(sizeFor(capacity + 1)).toBe(17 + 4 * (version + 1));
      }
    });
  });

  // The largest code's byte capacity at each level, as the format gives it.
  it.each([
    ['L', 2953],
    ['M', 2331],
    ['Q', 1663],
    ['H', 1273],
  ] as const)('at level %s holds %i bytes and no more', (level, most) => {
    expect(encodeQR('a'.repeat(most), level)).toHaveLength(177);
    expect(encodeQR('a'.repeat(most + 1), level)).toBeNull();
  });

  it.each(['https://bestax.io', 'a', 'Hello, world', textOf(130), textOf(700)])(
    'picks the mask that scores best, and no worse than another encoder',
    text => {
      for (const level of LEVELS) {
        const picked = encodeQR(text, level)!;
        const forced = MASKS.map(mask => encodeQR(text, level, { mask })!);
        expect(forced.map(print)).toContain(print(picked));
        const score = penaltyOf(picked);
        expect(score).toBe(Math.min(...forced.map(penaltyOf)));
        const theirs = reference(text, level, {})
          .split('\n')
          .map(row => [...row].map(Number));
        expect(score).toBeLessThanOrEqual(penaltyOf(theirs));
      }
    }
  );

  it.each([
    ['a link', 'https://bestax.io/docs/api/elements/qrcode?a=1&b=2#usage'],
    ['one accented letter', 'é'],
    ['accents', 'Café à la crème, señor Müller'],
    ['two-byte text', 'Привет, мир'],
    ['three-byte text', '日本語のテキスト'],
    ['emoji', 'Hello 👋🏽 from 🇨🇦 🎉'],
    ['line breaks and a null', 'one\ntwo\r\n\u0000three'],
    [
      'a two-factor link',
      `otpauth://totp/Example%20Co:someone%40example.com?secret=${'JBSWY3DPEHPK3PXP'.repeat(4)}&issuer=Example%20Co&algorithm=SHA256&digits=6&period=30`,
    ],
  ])('reads back %s', (_, text) => {
    for (const level of LEVELS) {
      expect(read(encodeQR(text, level)!)).toBe(text);
    }
  });

  it('still reads with a patch of it destroyed, more of it at a higher level', () => {
    const text = textOf(60);
    const damaged = (level: QRErrorCorrection, side: number) =>
      encodeQR(text, level)!.map((row, y) =>
        row.map((bit, x) =>
          x >= 12 && x < 12 + side && y >= 12 && y < 12 + side ? 1 - bit : bit
        )
      );
    expect(read(damaged('L', 4))).toBe(text);
    expect(read(damaged('H', 11))).toBe(text);
    expect(() => read(damaged('L', 11))).toThrow();
  });

  it('writes half of a surrogate pair as the replacement character', () => {
    expect(read(encodeQR('a\ud83db', 'M')!)).toBe('a\ufffdb');
    expect(read(encodeQR('a\udc00', 'M')!)).toBe('a\ufffd');
  });

  it('needs no TextEncoder, which some test environments lack', () => {
    vi.stubGlobal('TextEncoder', undefined);
    try {
      expect(encodeQR('é', 'M')).not.toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
