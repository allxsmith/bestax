/**
 * Holds the parser to time that grows with the text, not faster: each input
 * here once took time that grew with the square of its length. A reply is
 * untrusted, so a run of one character mustn't freeze the tab.
 */
import { parseCounter } from '../counters';
import { MarkdownStream } from '../stream';

/** How long a parse takes, in milliseconds. */
function time(text: string, streaming: boolean): number {
  const start = performance.now();
  new MarkdownStream().update(text, streaming);
  return performance.now() - start;
}

/**
 * The fastest of several parses of each text, taken in turn, so a busy
 * machine slows both about alike.
 */
function fastest(small: string, large: string, streaming: boolean) {
  let a = Infinity;
  let b = Infinity;
  for (let round = 0; round < 5; round++) {
    a = Math.min(a, time(small, streaming));
    b = Math.min(b, time(large, streaming));
  }
  return { small: a, large: b };
}

const RUNS: Array<[string, (n: number) => string]> = [
  [
    'closing parentheses after an address',
    n => 'see https://example.com/a' + ')'.repeat(n),
  ],
  [
    'references after an address',
    n => 'https://example.com/' + '&a;'.repeat(n / 3),
  ],
  ['at signs', n => 'a@'.repeat(n / 2)],
  ['www addresses with no end', n => '(www.a.b'.repeat(n / 8)],
  ['asterisks at the end', n => '*'.repeat(n) + 'x'],
  ['backslashes at the end', n => '\\'.repeat(n + 1)],
  ['brackets before links', n => '['.repeat(n / 2) + '[a](b)'.repeat(n / 12)],
  ['declarations', n => 'x <!A'.repeat(n / 5) + '>'],
  ['processing instructions', n => 'x <?'.repeat(n / 4) + '?>'],
  ['CDATA sections', n => 'x <![CDATA['.repeat(n / 11) + ']]>'],
  ['comments', n => '<!--'.repeat(n / 4) + '-->'],
  ['unclosed links', n => '[a](b'.repeat(n / 5)],
  ['hashes in a heading', n => '# ' + '# '.repeat(n / 2) + 'x'],
  [
    'spaces before a line break',
    n => ('a' + ' '.repeat(49)).repeat(n / 50) + '\nb',
  ],
  ['emails with no space between them', n => 'a@b.c,'.repeat(n / 6) + ' x'],
  [
    'short rows under a wide header',
    n =>
      '|a'.repeat(n / 8) +
      '|\n' +
      '|-'.repeat(n / 8) +
      '|\n' +
      'a\n'.repeat(n / 4),
  ],
];

/**
 * Inputs whose work a counter in the loop that does it can measure, which
 * holds steady on a busy machine where a time doesn't.
 */
const COUNTED: Array<
  [string, keyof typeof parseCounter, (n: number) => string, boolean[]]
> = [
  [
    'table cells',
    'cells',
    n =>
      '|a'.repeat(n / 8) +
      '|\n' +
      '|-'.repeat(n / 8) +
      '|\n' +
      'a\n'.repeat(n / 4),
    [false, true],
  ],
  // An email reads ahead only in a stream's tail, to see whether its address
  // runs to the end.
  [
    'characters an email address reads ahead',
    'scanned',
    n => 'a@b.c,'.repeat(n / 6) + ' x',
    [true],
  ],
  [
    'characters a web address reads ahead',
    'scanned',
    n => '(www.a.b)x'.repeat(n / 10) + ' x',
    [false, true],
  ],
];

/** How much of the counted work a parse of the text does. */
function work(
  counter: keyof typeof parseCounter,
  text: string,
  streaming: boolean
) {
  const before = parseCounter[counter];
  new MarkdownStream().update(text, streaming);
  return parseCounter[counter] - before;
}

describe('work that grows with the text', () => {
  it.each(COUNTED)('in %s', (_, counter, make, modes) => {
    for (const streaming of modes) {
      const small = work(counter, make(4000), streaming);
      const large = work(counter, make(16000), streaming);
      expect(small).toBeGreaterThan(0);
      // Four times the text: at most about four times the work.
      expect(large).toBeLessThanOrEqual(5 * small + 100);
    }
  });
});

describe('time that grows with the text', () => {
  it.each(RUNS)('for a run of %s', (_, make) => {
    for (const streaming of [false, true]) {
      const { small, large } = fastest(make(5000), make(20000), streaming);
      // Four times the text: about four times as long, not sixteen.
      expect(large).toBeLessThan(10 * Math.max(small, 1));
    }
  });
});
