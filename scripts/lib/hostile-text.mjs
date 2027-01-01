/**
 * Text an attacker could write, as fast-check arbitraries, for the property
 * tests on the sanitizers and parsers that handle it (`.github/CLAUDE.md`,
 * invariant I2 and rule 9).
 *
 * A plain random string almost never spells `@claude` or `<!--`, so a property
 * over `fc.string()` alone would pass without ever meeting the input it is
 * about. These arbitraries join random code points with fragments taken from
 * what the sanitizers defang and what their consumers act on, in any order and
 * in mixed case, so a generated string can split a token across a line break,
 * hide it behind a zero-width character, or rebuild it from parts that only
 * meet after an earlier rule has run.
 */
import * as fc from 'fast-check';

/**
 * Pieces of the vectors the sanitizers name, and the characters that sit
 * between them: mentions, HTML comment delimiters and machine markers, issue
 * references and the phrases that act on them, fences, the watchdog
 * sentinels, link and autolink syntax, every line separator a parser honors,
 * and the invisible and bidi controls a reader cannot see.
 */
export const HOSTILE_FRAGMENTS = [
  '@',
  '@claude',
  '@coderabbitai',
  '@bestaxbot',
  '@copilot',
  '@org/team',
  'claude',
  '<',
  '>',
  '!',
  '-',
  '--',
  '<!--',
  '-->',
  '--!>',
  '<!-- ai-triage:dedupe -->',
  '<!-- ai-repro:draft -->',
  '#',
  '#1',
  '#123',
  'Duplicate of #',
  'Duplicate of',
  ' of ',
  'Fixes #',
  'GH-',
  'GH-9',
  '`',
  '```',
  '~~~',
  'TRIAGE-RESULT:',
  'SECURITY-SCAN:',
  'SECURITY-SCAN: clean',
  'REPRO-RESULT:',
  'REPRO-DRAFT:',
  '&',
  '&#',
  '&#64;',
  ';',
  '\\',
  '[',
  ']',
  '(',
  ')',
  '_',
  'https://',
  '://',
  'www.',
  ' ',
  '\t',
  '\n',
  '\r',
  '\r\n',
  '\u0085',
  '\u2028',
  '\u2029',
  '\u00AD',
  '\u061C',
  '\u200B',
  '\u200D',
  '\u200E',
  '\u202E',
  '\u2060',
  '\u2066',
  '\uFEFF',
];

/**
 * One fragment, as written or in mixed case. Some rules match without regard
 * to case and some only the exact spelling a consumer reads, so both forms
 * need to come up often.
 */
const fragment = fc.oneof(
  fc.constantFrom(...HOSTILE_FRAGMENTS),
  fc.mixedCase(fc.constantFrom(...HOSTILE_FRAGMENTS))
);

/**
 * What can open a line: nothing, or indentation, which several line-start
 * rules allow before the token they look for.
 */
const indent = fc.constantFrom('', ' ', '   ', '\t');

/** What can end one: each break that some reader treats as a new line. */
const lineBreak = fc.constantFrom('\n', '\r\n', '\r', '\u0085', '\u2028');

/**
 * Lines of hostile fragments and random code points, each line possibly
 * indented. The line structure is there because the rules anchored at a line
 * start would otherwise rarely see their token in that position. `unit` is the
 * fast-check unit for the random code points: `'binary'` covers all of
 * Unicode, and `'binary-ascii'` stays below U+0100, where the C0 and C1
 * controls are.
 */
export function hostileText({ unit = 'binary' } = {}) {
  const piece = fc.oneof(
    fragment,
    fc.string({ unit, minLength: 1, maxLength: 1 })
  );
  const line = fc
    .tuple(indent, fc.string({ unit: piece, maxLength: 12 }))
    .map(([lead, body]) => lead + body);
  return fc
    .tuple(line, fc.array(fc.tuple(lineBreak, line), { maxLength: 3 }))
    .map(([first, rest]) => first + rest.flat().join(''));
}
