/**
 * Character classes and small readers the block and inline parsers share:
 * what counts as whitespace and punctuation, backslash escapes, character
 * references, link labels and the percent-encoding a link's address gets.
 */

import { parseCounter } from './counters';

/** A space or a tab, the only whitespace that indents a line. */
export const isSpaceOrTab = (ch: string | undefined): boolean =>
  ch === ' ' || ch === '\t';

/** Whether a line holds nothing but spaces and tabs. */
export const isBlank = (text: string): boolean => /^[ \t]*$/.test(text);

/** The ASCII punctuation a backslash escapes. */
const ESCAPABLE = new Set('!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~');

/** Whether a backslash before `ch` makes it a literal character. */
export const isEscapable = (ch: string | undefined): boolean =>
  ch !== undefined && ESCAPABLE.has(ch);

const UNICODE_WHITESPACE = /^[\t\n\f\r\p{Zs}]$/u;
const UNICODE_PUNCTUATION = /^[\p{P}\p{S}]$/u;

/**
 * Whether a character is whitespace for emphasis: a space separator, a tab
 * or a line ending. A missing character, at either end of the text, counts.
 */
export const isUnicodeWhitespace = (ch: string | undefined): boolean =>
  ch === undefined || UNICODE_WHITESPACE.test(ch);

/** Whether a character is punctuation or a symbol, for emphasis. */
export const isUnicodePunctuation = (ch: string | undefined): boolean =>
  ch !== undefined && UNICODE_PUNCTUATION.test(ch);

/**
 * The character before `index` and the one at it, each a whole code point,
 * so an emoji or another character outside the basic plane is read as one.
 */
export function charBefore(text: string, index: number): string | undefined {
  if (index <= 0) return undefined;
  const low = text.charCodeAt(index - 1);
  if (low >= 0xdc00 && low <= 0xdfff && index >= 2) {
    const high = text.charCodeAt(index - 2);
    if (high >= 0xd800 && high <= 0xdbff) return text.slice(index - 2, index);
  }
  return text[index - 1];
}

export function charAt(text: string, index: number): string | undefined {
  if (index >= text.length) return undefined;
  const point = text.codePointAt(index)!;
  return String.fromCodePoint(point);
}

// Named character references. This is the set HTML 4 defined, the ones
// writers actually use, plus a few marks from HTML 5. A name outside it stays
// as written, which is what CommonMark does with a name it doesn't know.
const LATIN_1 =
  'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy ' +
  'reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm ' +
  'raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring ' +
  'AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde ' +
  'Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml ' +
  'Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil ' +
  'egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve ' +
  'oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute ' +
  'thorn yuml';
const GREEK =
  'Alpha Beta Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi ' +
  'Omicron Pi Rho - Sigma Tau Upsilon Phi Chi Psi Omega';
const OTHERS: Record<string, number> = {
  quot: 0x22,
  amp: 0x26,
  apos: 0x27,
  lt: 0x3c,
  gt: 0x3e,
  OElig: 0x152,
  oelig: 0x153,
  Scaron: 0x160,
  scaron: 0x161,
  Yuml: 0x178,
  fnof: 0x192,
  circ: 0x2c6,
  tilde: 0x2dc,
  thetasym: 0x3d1,
  upsih: 0x3d2,
  piv: 0x3d6,
  ensp: 0x2002,
  emsp: 0x2003,
  thinsp: 0x2009,
  zwnj: 0x200c,
  zwj: 0x200d,
  lrm: 0x200e,
  rlm: 0x200f,
  ndash: 0x2013,
  mdash: 0x2014,
  lsquo: 0x2018,
  rsquo: 0x2019,
  sbquo: 0x201a,
  ldquo: 0x201c,
  rdquo: 0x201d,
  bdquo: 0x201e,
  dagger: 0x2020,
  Dagger: 0x2021,
  bull: 0x2022,
  hellip: 0x2026,
  permil: 0x2030,
  prime: 0x2032,
  Prime: 0x2033,
  lsaquo: 0x2039,
  rsaquo: 0x203a,
  oline: 0x203e,
  frasl: 0x2044,
  euro: 0x20ac,
  image: 0x2111,
  weierp: 0x2118,
  real: 0x211c,
  trade: 0x2122,
  alefsym: 0x2135,
  larr: 0x2190,
  uarr: 0x2191,
  rarr: 0x2192,
  darr: 0x2193,
  harr: 0x2194,
  crarr: 0x21b5,
  lArr: 0x21d0,
  uArr: 0x21d1,
  rArr: 0x21d2,
  dArr: 0x21d3,
  hArr: 0x21d4,
  forall: 0x2200,
  part: 0x2202,
  exist: 0x2203,
  empty: 0x2205,
  nabla: 0x2207,
  isin: 0x2208,
  notin: 0x2209,
  ni: 0x220b,
  prod: 0x220f,
  sum: 0x2211,
  minus: 0x2212,
  lowast: 0x2217,
  radic: 0x221a,
  prop: 0x221d,
  infin: 0x221e,
  ang: 0x2220,
  and: 0x2227,
  or: 0x2228,
  cap: 0x2229,
  cup: 0x222a,
  int: 0x222b,
  there4: 0x2234,
  sim: 0x223c,
  cong: 0x2245,
  asymp: 0x2248,
  ne: 0x2260,
  equiv: 0x2261,
  le: 0x2264,
  ge: 0x2265,
  sub: 0x2282,
  sup: 0x2283,
  nsub: 0x2284,
  sube: 0x2286,
  supe: 0x2287,
  oplus: 0x2295,
  otimes: 0x2297,
  perp: 0x22a5,
  sdot: 0x22c5,
  lceil: 0x2308,
  rceil: 0x2309,
  lfloor: 0x230a,
  rfloor: 0x230b,
  lang: 0x27e8,
  rang: 0x27e9,
  loz: 0x25ca,
  spades: 0x2660,
  clubs: 0x2663,
  hearts: 0x2665,
  diams: 0x2666,
  starf: 0x2605,
  star: 0x2606,
  check: 0x2713,
  cross: 0x2717,
};

const NAMED = new Map<string, string>();
LATIN_1.split(' ').forEach((name, index) =>
  NAMED.set(name, String.fromCharCode(0xa0 + index))
);
GREEK.split(' ').forEach((name, index) => {
  if (name === '-') return;
  NAMED.set(name, String.fromCharCode(0x391 + index));
  NAMED.set(name.toLowerCase(), String.fromCharCode(0x3b1 + index));
});
NAMED.set('sigmaf', 'ς');
for (const [name, point] of Object.entries(OTHERS)) {
  NAMED.set(name, String.fromCharCode(point));
}

/** A character reference at the start of the text, `&` included. */
export const ENTITY =
  /^&(?:#[xX]([0-9a-fA-F]{1,6})|#([0-9]{1,7})|([A-Za-z][A-Za-z0-9]{1,31}));/;

/**
 * What a character reference stands for, or `null` for a name this doesn't
 * know. A number outside Unicode, a surrogate or zero stands for U+FFFD.
 */
export function decodeEntity(match: RegExpExecArray): string | null {
  const [, hex, decimal, name] = match;
  if (name !== undefined) return NAMED.get(name) ?? null;
  const point = hex !== undefined ? parseInt(hex, 16) : parseInt(decimal!, 10);
  if (point === 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) {
    return '�';
  }
  return String.fromCodePoint(point);
}

/**
 * Text with its backslash escapes and character references read, as a link's
 * address, its title and a code fence's info string are.
 */
export function unescapeString(text: string): string {
  if (!/[\\&]/.test(text)) return text;
  let out = '';
  let index = 0;
  while (index < text.length) {
    parseCounter.steps += 1;
    const ch = text[index]!;
    if (ch === '\\' && isEscapable(text[index + 1])) {
      out += text[index + 1];
      index += 2;
    } else if (ch === '&') {
      const match = ENTITY.exec(text.slice(index, index + 40));
      const decoded = match ? decodeEntity(match) : null;
      if (match && decoded !== null) {
        out += decoded;
        index += match[0].length;
      } else {
        out += ch;
        index += 1;
      }
    } else {
      out += ch;
      index += 1;
    }
  }
  return out;
}

/**
 * A link label as references are matched: trimmed, its whitespace runs
 * collapsed to one space and its case folded, so `[Foo  Bar]` finds
 * `[foo bar]: …`. Lowering then raising folds `ẞ` and `ß` to `SS` together.
 */
export const normalizeLabel = (label: string): string =>
  label
    .trim()
    .replace(/[ \t\r\n]+/g, ' ')
    .toLowerCase()
    .toUpperCase();

/**
 * Reads a link label, `[` to `]`, starting at `start`. Returns the index
 * after the `]` and the text between, or `null` when there's no valid label
 * there: one with an unescaped `[` inside, over 999 characters, or nothing
 * but whitespace. `-1` for the end means the text ran out before the `]`,
 * which a stream reads as a label still arriving.
 */
export function readLabel(
  text: string,
  start: number
): { end: number; label: string } | null {
  if (text[start] !== '[') return null;
  let index = start + 1;
  while (index < text.length) {
    parseCounter.steps += 1;
    const ch = text[index];
    if (ch === '\\' && index + 1 < text.length) {
      index += 2;
    } else if (ch === '[') {
      return null;
    } else if (ch === ']') {
      const label = text.slice(start + 1, index);
      if (label.length > 999 || isBlank(label.replace(/[\r\n]/g, ' '))) {
        return null;
      }
      return { end: index + 1, label };
    } else {
      index += 1;
    }
    if (index - start > 1001) return null;
  }
  return { end: -1, label: '' };
}

/** Characters a link's address keeps as they are; the rest is percent-encoded. */
const URL_SAFE = /[A-Za-z0-9;/?:@&=+$,\-_.!~*'()#]/;

/**
 * A link's address with the characters a URL can't hold percent-encoded as
 * UTF-8, keeping any `%XX` already there, the way CommonMark renders an
 * `href`.
 */
export function encodeUrl(url: string): string {
  let out = '';
  for (let index = 0; index < url.length; index++) {
    const ch = url[index]!;
    if (
      ch === '%' &&
      /^[0-9a-fA-F]{2}$/.test(url.slice(index + 1, index + 3))
    ) {
      out += url.slice(index, index + 3);
      index += 2;
    } else if (URL_SAFE.test(ch)) {
      out += ch;
    } else {
      const code = url.charCodeAt(index);
      let char = ch;
      if (code >= 0xd800 && code <= 0xdbff) {
        const next = url.charCodeAt(index + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          char = url.slice(index, index + 2);
          index += 1;
        } else {
          char = '�';
        }
      } else if (code >= 0xdc00 && code <= 0xdfff) {
        char = '�';
      }
      out += encodeURIComponent(char);
    }
  }
  return out;
}
