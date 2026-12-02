/**
 * Find the explicit signs that code or prose was carried over from another
 * project: license text, a copyright notice that isn't bestax's, and a comment
 * saying what the code was ported, adapted or copied from that names the
 * source.
 *
 * The rule is "Other libraries: references, never sources" in the root
 * CLAUDE.md. This scanner checks only what the text says about itself. Whether
 * code merely looks carried over is left to review, because bestax builds
 * features in other libraries' shapes, with their prop names, on purpose.
 *
 * It reads only comments and prose: the comments of code and YAML files, and
 * markdown outside its fenced blocks plus the comments inside them. A string
 * literal is never read, so a scaffolder that writes a LICENSE file, or a test
 * fixture holding a license header, is not a hit.
 *
 * An origin phrase on its own is not a hit: "copied from create-bestax" and
 * "copied from the other block jobs" are about bestax's own code. It counts when the source
 * it names is outside the repo: a URL, a scoped package, an `owner/repo's`, or
 * a library from KNOWN_LIBRARIES. Comments wrap, so the source may sit on the
 * next line of the same comment.
 *
 * A comment or paragraph carrying `bestax:provenance-ok: <reason>` is skipped,
 * for the credited exceptions the rule allows. The reason follows the token
 * after a colon or a dash, so a bare token excuses nothing, wherever it sits.
 */

export const ALLOW_TOKEN = 'bestax:provenance-ok';

// Libraries a contributor is likely to read while building a bestax feature.
// Matched as whole words, case-insensitively. A miss here only means an origin
// comment naming that library needs a URL or package name to be caught.
const KNOWN_LIBRARIES = [
  'ant design',
  'antd',
  'ariakit',
  'base ui',
  'blueprint',
  'bootstrap',
  'bun',
  'chakra',
  'chart\\.js',
  'daisyui',
  'downshift',
  'embla',
  'floating ui',
  'floating-ui',
  'flowbite',
  'fluent ui',
  'framer motion',
  'headless ui',
  'headlessui',
  'highlight\\.js',
  'lodash',
  'mantine',
  'material ui',
  'material-ui',
  'mui',
  'nivo',
  'primereact',
  'prism',
  'radix',
  'reach ui',
  'react aria',
  'react-aria',
  'react spectrum',
  'react-bootstrap',
  'react-markdown',
  'react-select',
  'recharts',
  'semantic ui',
  'shadcn',
  'shiki',
  'swiper',
  'tailwind ui',
  'tremor',
  'victory',
];

const ORIGIN =
  /\b(?:(?:ported|adapted|copied|borrowed|lifted|vendored)\s+(?:\w+\s+){0,2}?from|port\s+of|fork\s+of)\b/gi;

// How far after the origin phrase the source may be named.
const SOURCE_WINDOW = 100;

const SOURCE_SIGNALS = [
  /https?:\/\/|\bgithub\.com\//i,
  /@[a-z0-9][\w.-]*\/[a-z0-9][\w.-]*/i,
  /\b[a-z0-9][\w.-]*\/[a-z0-9][\w.-]*'s\b/i,
  new RegExp(`(?<![\\w-])(?:${KNOWN_LIBRARIES.join('|')})(?![\\w-])`, 'i'),
];

// Spelled so this file and its tests never match themselves.
const LICENSE_TEXT = [
  /SPDX-License-Identifier\s*:/,
  /permission is hereby granted,\s+free\s+of\s+charge/i,
  /licensed under the apache license/i,
  /redistribution and use in source and binary forms/i,
  /(?:^|\s)@license\b/,
];

const COPYRIGHT =
  /(?:\bcopyright\b\s*(?:\(c\)|©)?|©)\s*\d{4}(?:\s*[-–,]\s*\d{4})*,?\s+([^\s].{0,60})/gi;

const OWN_HOLDERS = /\b(?:alex smith|allxsmith|bestax)\b/i;

/**
 * The comment and prose text of a file, as blocks of consecutive lines. Each
 * block is `{ lines: [{ line, text }] }`, with comment delimiters stripped.
 * A block ends at a line with no comment text (code) or a blank line (prose).
 */
export function textBlocks(src, kind) {
  const blocks = [];
  let current = null;
  const push = (line, text) => {
    if (current && current.end === line - 1) {
      current.lines.push({ line, text });
      current.end = line;
    } else {
      current = { lines: [{ line, text }], end: line };
      blocks.push(current);
    }
  };
  const lines = src.split(/\r?\n/);
  let inBlockComment = false;
  let inFence = false;
  let fenceMark = '';
  lines.forEach((raw, i) => {
    const line = i + 1;
    if (kind === 'markdown') {
      const fence = raw.match(/^\s*(`{3,}|~{3,})/);
      if (fence && (!inFence || fence[1].startsWith(fenceMark))) {
        inFence = !inFence;
        fenceMark = inFence ? fence[1][0].repeat(3) : '';
        inBlockComment = false;
        current = null;
        return;
      }
      if (!inFence) {
        if (raw.trim()) push(line, raw.trim());
        else current = null;
        return;
      }
    }
    if (kind === 'yaml') {
      const m = raw.match(/(?:^|\s)#(.*)$/);
      if (m) push(line, m[1].trim());
      else current = null;
      return;
    }
    // Code, and the fenced blocks of markdown.
    const { text, open } = commentText(raw, inBlockComment);
    inBlockComment = open;
    if (text !== null) push(line, text);
    else current = null;
  });
  return blocks.map(b => ({ lines: b.lines }));
}

/**
 * The comment text on one line of JS, TS or (S)CSS, and whether a block
 * comment is still open after it. `null` when the line has no comment. A `//`
 * counts only after whitespace, a bracket or the line start, so the `//` of a
 * URL is not a comment.
 */
function commentText(raw, inBlock) {
  if (inBlock) {
    const close = raw.indexOf('*/');
    if (close === -1) return { text: stripStar(raw), open: true };
    return { text: stripStar(raw.slice(0, close)), open: false };
  }
  const m = raw.match(/(^|[\s{(;,])(\/\/|\/\*)/);
  if (!m) return { text: null, open: false };
  const start = m.index + m[1].length;
  if (m[2] === '//') return { text: raw.slice(start + 2).trim(), open: false };
  const rest = raw.slice(start + 2);
  const close = rest.indexOf('*/');
  if (close === -1) return { text: stripStar(rest), open: true };
  return { text: stripStar(rest.slice(0, close)), open: false };
}

function stripStar(text) {
  return text.replace(/^\s*\*?\s?/, '').trim();
}

/**
 * Every hit in `src`, as `{ line, text, why }`, where `why` is one of
 * 'license text', 'copyright notice' or 'origin comment'. `kind` is 'code',
 * 'yaml' or 'markdown'.
 */
export function scanProvenance(src, { kind }) {
  const hits = [];
  for (const block of textBlocks(src, kind)) {
    // Joined with single spaces, with each line's start offset kept, so a
    // phrase that wraps onto the next line of the comment is still found.
    let joined = '';
    const starts = [];
    for (const { line, text } of block.lines) {
      starts.push({ at: joined.length, line });
      joined += `${text} `;
    }
    if (hasReasonedMarker(joined)) continue;
    // The first start is offset 0, so every offset has a line.
    const lineAt = offset => starts.filter(s => s.at <= offset).at(-1).line;
    const add = (offset, why, length) =>
      hits.push({
        line: lineAt(offset),
        text: joined.slice(offset, offset + length).trim(),
        why,
      });

    for (const re of LICENSE_TEXT) {
      const m = re.exec(joined);
      if (m) add(m.index, 'license text', 60);
    }
    for (const m of joined.matchAll(COPYRIGHT)) {
      if (!OWN_HOLDERS.test(m[1])) add(m.index, 'copyright notice', 60);
    }
    for (const m of joined.matchAll(ORIGIN)) {
      const after = joined.slice(
        m.index + m[0].length,
        m.index + m[0].length + SOURCE_WINDOW
      );
      if (SOURCE_SIGNALS.some(re => re.test(after))) {
        add(m.index, 'origin comment', 80);
      }
    }
  }
  return hits.sort((a, b) => a.line - b.line);
}

/**
 * Whether the text carries the marker with its reason: a colon or a dash right
 * after the token, then words. Any word after the token was not enough, since
 * a bare marker above the copied text took that text as its reason. The token
 * needs a boundary, so `bestax:provenance-okay` is a typo, not an exemption.
 */
function hasReasonedMarker(text) {
  const m = new RegExp(`${ALLOW_TOKEN}(?![\\w-])`).exec(text);
  return m
    ? /^\s*[:\u2014\u2013-]\s*\w/.test(text.slice(m.index + m[0].length))
    : false;
}

/** The house-format message for one hit, ready for check-conformance. */
export function describeHit(rel, hit) {
  const what = {
    'license text': "another project's license text",
    'copyright notice': "a copyright notice that isn't bestax's",
    'origin comment': 'a comment saying this came from another project',
  }[hit.why];
  return (
    `${rel} line ${hit.line}: "${hit.text}" is ${what}. bestax doesn't copy ` +
    `other projects' code, tests, CSS or docs ("Other libraries: references, ` +
    `never sources" in the root CLAUDE.md): write it as bestax's own and drop ` +
    `the line. For an exception the rule allows, credit it in NOTICE and mark ` +
    `the comment "${ALLOW_TOKEN}: <reason>".`
  );
}
