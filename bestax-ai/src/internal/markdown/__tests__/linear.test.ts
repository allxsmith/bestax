/**
 * Holds the parser to work that grows with the text, not faster: each input
 * here once took work that grew with the square of its length. A reply is
 * untrusted, so a run of one character mustn't freeze the tab.
 *
 * The work is counted, not timed: the parser's loops add up the characters
 * and items they step through in `parseCounter`, so the check gives the same
 * answer on a busy machine as on an idle one. Four times the text may take
 * at most about four times the work.
 */
import { parseCounter } from '../counters';
import { MarkdownStream } from '../stream';

type Counter = keyof typeof parseCounter;

/** How much counted work a parse of the text does. */
function work(counter: Counter, text: string, streaming: boolean): number {
  const before = parseCounter[counter];
  new MarkdownStream().update(text, streaming);
  return parseCounter[counter] - before;
}

const table = (n: number) =>
  '|a'.repeat(n / 8) + '|\n' + '|-'.repeat(n / 8) + '|\n' + 'a\n'.repeat(n / 4);

/**
 * Each input, the counter that measures it, and whether to parse it as a
 * finished reply, as a stream's tail, or both.
 */
const RUNS: Array<[string, Counter, (n: number) => string, boolean[]]> = [
  [
    'closing parentheses after an address',
    'steps',
    n => 'see https://example.com/a' + ')'.repeat(n),
    [false, true],
  ],
  [
    'references after an address',
    'steps',
    n => 'https://example.com/' + '&a;'.repeat(n / 3),
    [false, true],
  ],
  ['at signs', 'steps', n => 'a@'.repeat(n / 2), [false, true]],
  [
    'www addresses with no end',
    'steps',
    n => '(www.a.b'.repeat(n / 8),
    [false, true],
  ],
  ['asterisks at the end', 'steps', n => '*'.repeat(n) + 'x', [false, true]],
  ['backslashes at the end', 'steps', n => '\\'.repeat(n + 1), [false, true]],
  [
    'brackets before links',
    'steps',
    n => '['.repeat(n / 2) + '[a](b)'.repeat(n / 12),
    [false, true],
  ],
  [
    'open images before links',
    'steps',
    n => '!['.repeat(n / 4) + '[a](b)'.repeat(n / 12),
    [false, true],
  ],
  [
    'declarations that never close',
    'steps',
    n => 'x <!A'.repeat(n / 5),
    [false, true],
  ],
  [
    'processing instructions that never close',
    'steps',
    n => 'x <?'.repeat(n / 4),
    [false, true],
  ],
  [
    'CDATA sections that never close',
    'steps',
    n => 'x <![CDATA['.repeat(n / 11),
    [false, true],
  ],
  [
    'comments that never close',
    'steps',
    n => 'x <!--'.repeat(n / 6),
    [false, true],
  ],
  ['unclosed links', 'steps', n => '[a](b'.repeat(n / 5), [false, true]],
  [
    'hashes in a heading',
    'steps',
    n => '# ' + '# '.repeat(n / 2) + 'x',
    [false, true],
  ],
  [
    'spaces before a line break',
    'steps',
    n => ('a' + ' '.repeat(49)).repeat(n / 50) + '\nb',
    [false, true],
  ],
  [
    'emails with no space between them',
    'steps',
    n => 'a@b.c,'.repeat(n / 6) + ' x',
    [false, true],
  ],
  ['short rows under a wide header', 'steps', table, [false, true]],
  ['table cells', 'cells', table, [false, true]],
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

describe('work that grows with the text', () => {
  it.each(RUNS)('for %s', (_, counter, make, modes) => {
    for (const streaming of modes) {
      const small = work(counter, make(4000), streaming);
      const large = work(counter, make(16000), streaming);
      expect(small).toBeGreaterThan(0);
      expect(large).toBeLessThanOrEqual(5 * small + 100);
    }
  });
});
