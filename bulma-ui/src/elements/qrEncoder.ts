// INTERNAL: deliberately not exported from src/index.ts.
//
// A QR code encoder for QRCode: text in, a square of dark and light modules
// out. It's written from how the format works, and has the parts a browser
// app needs: UTF-8 text in byte mode, versions 1 to 40, the four error
// correction levels and the automatic mask. The denser numeric, alphanumeric
// and kanji modes are left out, since a link or a sentence can't use them.
// Whatever can be worked out is, so the only tables are the two the format
// lays down with no rule behind them.

/** How much of a damaged code can still be read, from least to most. */
export type QRErrorCorrection = 'L' | 'M' | 'Q' | 'H';

/** Rows of modules, each 1 for dark or 0 for light, with no quiet zone. */
export type QRMatrix = number[][];

/** Each level's two bits in the format information. */
const LEVEL_BITS = { L: 1, M: 0, Q: 3, H: 2 };

/** Error correction codewords in each block, for versions 1 to 40. */
const ECC_PER_BLOCK = {
  L: [
    7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28,
    28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
    30, 30,
  ],
  M: [
    10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26,
    26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
    28, 28,
  ],
  Q: [
    13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26,
    30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
    30, 30,
  ],
  H: [
    17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26,
    28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
    30, 30,
  ],
};

/** Blocks the codewords are split into, for versions 1 to 40. */
const BLOCKS = {
  L: [
    1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12,
    12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
  ],
  M: [
    1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17,
    18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
  ],
  Q: [
    1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23,
    25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68,
  ],
  H: [
    1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25,
    34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81,
  ],
};

/** The eight masks: whether each flips the module at row `y`, column `x`. */
const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  x => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/**
 * The text's UTF-8 bytes. By hand, since `TextEncoder` is missing from the
 * jsdom environments apps run their tests in, and `encodeURIComponent` throws
 * on half a surrogate pair. That half becomes U+FFFD, as it does in both.
 */
const utf8 = (text: string): number[] => {
  const bytes: number[] = [];
  for (const char of text) {
    let code = char.codePointAt(0) as number;
    if (code >= 0xd800 && code <= 0xdfff) code = 0xfffd;
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    } else if (code < 0x10000) {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 63),
        0x80 | (code & 63)
      );
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 63),
        0x80 | ((code >> 6) & 63),
        0x80 | (code & 63)
      );
    }
  }
  return bytes;
};

/** Modules along one side of a version. */
const sizeOf = (version: number) => 17 + 4 * version;

/**
 * Where the alignment patterns' centers fall, on both axes. The first is
 * always 6 and the last sits 7 in from the far edge; the rest are evenly
 * spaced back from the last, by the smallest even step that covers the gap.
 * Version 32 is the one exception to that.
 */
const alignmentCenters = (version: number): number[] => {
  if (version === 1) return [];
  const gaps = Math.floor(version / 7) + 1;
  const last = sizeOf(version) - 7;
  const step = version === 32 ? 26 : Math.ceil((last - 6) / gaps / 2) * 2;
  const centers = [6];
  for (let left = gaps - 1; left >= 0; left--) centers.push(last - left * step);
  return centers;
};

/** Codewords a version holds, data and error correction together. */
const totalCodewords = (version: number): number => {
  const size = sizeOf(version);
  // Everything but the finders with their separators, the two timing lines,
  // and the format information with its dark module.
  let modules = size * size - 3 * 64 - 2 * (size - 16) - 31;
  if (version > 1) {
    const side = alignmentCenters(version).length;
    // Three corners of the alignment grid belong to the finders, and the
    // patterns on a timing line share five of their modules with it.
    modules -= 25 * (side * side - 3) - 2 * 5 * (side - 2);
  }
  if (version > 6) modules -= 36;
  return Math.floor(modules / 8);
};

const dataCodewords = (version: number, level: QRErrorCorrection): number =>
  totalCodewords(version) -
  ECC_PER_BLOCK[level][version - 1] * BLOCKS[level][version - 1];

/** Bits of the length that follows the mode. */
const lengthBits = (version: number) => (version < 10 ? 8 : 16);

/** The data codewords: mode, length, the bytes, then padding to the end. */
const dataFor = (
  bytes: number[],
  version: number,
  capacity: number
): number[] => {
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1);
  };
  push(4, 4); // byte mode
  push(bytes.length, lengthBits(version));
  bytes.forEach(byte => push(byte, 8));
  // The end marker is four zeros. Mode and length leave a code in byte mode
  // four bits past a whole codeword, so there's always room for it, and it
  // always ends on one.
  push(0, 4);
  for (let pad = 0xec; bits.length < capacity * 8; pad ^= 0xec ^ 0x11) {
    push(pad, 8);
  }
  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    codewords.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  }
  return codewords;
};

/** Product in the field the codewords live in, GF(256) modulo 0x11d. */
const multiply = (a: number, b: number): number => {
  let product = 0;
  for (; b; b >>= 1) {
    if (b & 1) product ^= a;
    a = (a << 1) ^ (a & 0x80 ? 0x11d : 0);
  }
  return product;
};

/**
 * The Reed-Solomon generator with this many roots, 1, 2, 4, 8 and on, from
 * its second highest coefficient down: the highest is always 1.
 */
const generatorOf = (degree: number): number[] => {
  let polynomial = [1];
  for (let i = 0, root = 1; i < degree; i++, root = multiply(root, 2)) {
    polynomial = [...polynomial, 0].map(
      (value, at) => value ^ (at ? multiply(polynomial[at - 1], root) : 0)
    );
  }
  return polynomial.slice(1);
};

/** A block's error correction: what's left dividing it by the generator. */
const correctionFor = (block: number[], generator: number[]): number[] => {
  const remainder = generator.map(() => 0);
  for (const byte of block) {
    const factor = byte ^ (remainder.shift() as number);
    remainder.push(0);
    generator.forEach((value, i) => {
      remainder[i] ^= multiply(value, factor);
    });
  }
  return remainder;
};

/** Every codeword in the order it's drawn, taken from each block in turn. */
const interleave = (
  data: number[],
  version: number,
  level: QRErrorCorrection
): number[] => {
  const count = BLOCKS[level][version - 1];
  const generator = generatorOf(ECC_PER_BLOCK[level][version - 1]);
  const short = Math.floor(data.length / count);
  // The last blocks are one codeword longer, to use up what doesn't divide.
  const shortBlocks = count - (data.length % count);
  const blocks: number[][] = [];
  for (let i = 0, start = 0; i < count; i++) {
    const end = start + short + (i < shortBlocks ? 0 : 1);
    blocks.push(data.slice(start, end));
    start = end;
  }
  const corrections = blocks.map(block => correctionFor(block, generator));
  const result: number[] = [];
  for (const group of [blocks, corrections]) {
    // The last block is never shorter than another.
    for (let i = 0; i < group[count - 1].length; i++) {
      for (const block of group) if (i < block.length) result.push(block[i]);
    }
  }
  return result;
};

/** A value with its BCH check bits after it. */
const withCheck = (value: number, bits: number, generator: number): number => {
  let remainder = value << bits;
  while (remainder >> bits) {
    const shift = Math.clz32(generator) - Math.clz32(remainder);
    remainder ^= generator << shift;
  }
  return (value << bits) | remainder;
};

/** Writes the level and mask, both copies, and the dark module beside them. */
const drawFormat = (
  matrix: QRMatrix,
  level: QRErrorCorrection,
  mask: number
): void => {
  const size = matrix.length;
  const format = withCheck((LEVEL_BITS[level] << 3) | mask, 10, 0x537) ^ 0x5412;
  for (let i = 0; i < 15; i++) {
    const bit = (format >> i) & 1;
    // Around the top left finder, stepping over the timing lines.
    if (i < 8) matrix[i < 6 ? i : i + 1][8] = bit;
    else matrix[8][i === 8 ? 7 : 14 - i] = bit;
    // And split between the other two.
    if (i < 8) matrix[8][size - 1 - i] = bit;
    else matrix[size - 15 + i][8] = bit;
  }
  matrix[size - 8][8] = 1;
};

/** Value of a module that no pattern has claimed. */
const FREE = -1;

/**
 * Everything but the data: the finders, the timing lines, the alignment
 * patterns, the version, and a place held for the format information.
 */
const drawPatterns = (version: number, level: QRErrorCorrection): QRMatrix => {
  const size = sizeOf(version);
  const matrix: QRMatrix = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => FREE)
  );
  // A square of nested rings, dark but for the `light` ones.
  const rings = (cx: number, cy: number, radius: number, light: number[]) => {
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        if (matrix[cy + y]?.[cx + x] === undefined) continue;
        const ring = Math.max(Math.abs(x), Math.abs(y));
        matrix[cy + y][cx + x] = light.includes(ring) ? 0 : 1;
      }
    }
  };
  for (let i = 0; i < size; i++) {
    matrix[6][i] = matrix[i][6] = 1 - (i % 2);
  }
  const centers = alignmentCenters(version);
  const last = size - 7;
  for (const y of centers) {
    for (const x of centers) {
      // Three of the grid's corners are where the finders go.
      const corner = x === 6 ? y === 6 || y === last : y === 6 && x === last;
      if (!corner) rings(x, y, 2, [1]);
    }
  }
  // Over the timing lines' ends. The fourth ring is the light separator.
  rings(3, 3, 4, [2, 4]);
  rings(size - 4, 3, 4, [2, 4]);
  rings(3, size - 4, 4, [2, 4]);
  if (version > 6) {
    const bits = withCheck(version, 12, 0x1f25);
    for (let i = 0; i < 18; i++) {
      const near = Math.floor(i / 3);
      const far = size - 11 + (i % 3);
      matrix[near][far] = matrix[far][near] = (bits >> i) & 1;
    }
  }
  drawFormat(matrix, level, 0);
  return matrix;
};

/** The free modules, as [x, y], in the order the data fills them. */
const dataPath = (patterns: QRMatrix): [number, number][] => {
  const size = patterns.length;
  const path: [number, number][] = [];
  let up = true;
  // Two columns at a time from the right, up and down by turns, stepping
  // over the vertical timing line.
  for (let right = size - 1; right > 0; right -= right === 8 ? 3 : 2) {
    for (let i = 0; i < size; i++) {
      const y = up ? size - 1 - i : i;
      for (const x of [right, right - 1]) {
        if (patterns[y][x] === FREE) path.push([x, y]);
      }
    }
    up = !up;
  }
  return path;
};

/** How hard a code is to read, by the format's four rules. Less is better. */
const penaltyOf = (matrix: QRMatrix): number => {
  const size = matrix.length;
  const rows = matrix.map(row => row.join(''));
  const columns = matrix.map((_, x) => matrix.map(row => row[x]).join(''));
  let penalty = 0;
  for (const line of [...rows, ...columns]) {
    // Runs of five or more of one color.
    for (const run of line.match(/0{5,}|1{5,}/g) ?? []) {
      penalty += run.length - 2;
    }
    // What looks like a finder, with its light margin on either side. The
    // lookahead finds ones that overlap.
    penalty += 40 * (line.match(/(?=10111010000|00001011101)/g) ?? []).length;
  }
  // Two by two squares of one color.
  for (let y = 1; y < size; y++) {
    for (let x = 1; x < size; x++) {
      const sum =
        matrix[y][x] +
        matrix[y - 1][x] +
        matrix[y][x - 1] +
        matrix[y - 1][x - 1];
      if (sum % 4 === 0) penalty += 3;
    }
  }
  // How far the share of dark modules is from half, in steps of 5%.
  const dark = rows.join('').replace(/0/g, '').length / (size * size);
  return penalty + 10 * Math.floor(Math.abs(dark - 0.5) * 20);
};

/**
 * Encodes text as a QR code in the smallest version it fits, or returns
 * `null` when it's too long for the largest. `force` fixes the version or the
 * mask in place of working them out, which the tests use to compare a code
 * with another encoder's module by module.
 */
export const encodeQR = (
  text: string,
  level: QRErrorCorrection,
  force: { version?: number; mask?: number } = {}
): QRMatrix | null => {
  const bytes = utf8(text);
  let version = force.version ?? 1;
  const fits = () =>
    4 + lengthBits(version) + 8 * bytes.length <=
    8 * dataCodewords(version, level);
  while (!fits()) {
    if (force.version || version === 40) return null;
    version++;
  }

  const patterns = drawPatterns(version, level);
  const path = dataPath(patterns);
  const codewords = interleave(
    dataFor(bytes, version, dataCodewords(version, level)),
    version,
    level
  );

  let best: QRMatrix | null = null;
  let lowest = Infinity;
  MASKS.forEach((flips, mask) => {
    if (force.mask !== undefined && force.mask !== mask) return;
    const matrix = patterns.map(row => [...row]);
    drawFormat(matrix, level, mask);
    path.forEach(([x, y], i) => {
      // A few modules can be left after the last codeword, and count as 0.
      const bit = ((codewords[i >> 3] ?? 0) >> (7 - (i & 7))) & 1;
      matrix[y][x] = bit ^ (flips(x, y) ? 1 : 0);
    });
    const penalty = penaltyOf(matrix);
    if (penalty < lowest) {
      lowest = penalty;
      best = matrix;
    }
  });
  return best;
};
