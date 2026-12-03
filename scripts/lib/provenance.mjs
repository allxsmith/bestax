import ts from 'typescript';

/**
 * Find the explicit signs that code or prose was carried over from another
 * project: license text, a copyright notice that isn't bestax's, and a comment
 * saying what the code was ported, adapted or copied from that names the
 * source.
 *
 * The rule is the "Other libraries" section of the root CLAUDE.md. This
 * scanner checks only what the text says about itself. Whether code merely
 * looks carried over is left to review, because bestax builds features in
 * other libraries' shapes, with their prop names, on purpose.
 *
 * It reads only comments and prose: the comments of script, style sheet and
 * YAML files, and markdown outside its fenced blocks plus the comments inside
 * them. Scripts are parsed with TypeScript, whose tokens hold every string,
 * template literal, regex literal and run of JSX text, so only the trivia
 * between tokens is read. A string is never read, so a scaffolder that writes a
 * LICENSE file, or a test fixture holding a license header, is not a hit.
 *
 * An origin phrase on its own is not a hit: "copied from create-bestax" and
 * "copied from the other block jobs" are about bestax's own code. It counts
 * when the source it names is outside the repo: a URL, a scoped package, an
 * `owner/repo's`, or a library from KNOWN_LIBRARIES. Comments wrap, so the
 * source may sit on the next line of the same comment.
 *
 * A comment or paragraph carrying `bestax:provenance-ok: <reason>` is skipped,
 * for the credited copies the rule allows. The reason follows the token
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

// The word followed by "(c)" or the sign marks a notice with or without a
// year, as Meta's yearless headers have it. The bare word or the bare sign
// needs a year, so a credit with the sign before a name, and prose about
// notices, are not notices.
const COPYRIGHT = new RegExp(
  '(?:' +
    '\\bcopyright\\b\\s*(?:\\(c\\)|\u00a9)\\s*(?:\\d{4}(?:\\s*[-\\u2013,]\\s*\\d{4})*,?\\s+)?' +
    '|' +
    '(?:\\bcopyright\\b|\u00a9)\\s*\\d{4}(?:\\s*[-\\u2013,]\\s*\\d{4})*,?\\s+' +
    ')\\S',
  'gi'
);

// A notice is bestax's own when its holder, the text right after the year or
// the sign, starts with one of these names. Judging only the start keeps a
// mention of bestax later on the notice's line from passing a third party's.
const OWN_HOLDER = /^(?:the\s+)?(?:alex smith|allxsmith|bestax)\b/i;

const SCRIPT_KINDS = {
  '.ts': ts.ScriptKind.TS,
  '.mts': ts.ScriptKind.TS,
  '.cts': ts.ScriptKind.TS,
  '.tsx': ts.ScriptKind.TSX,
  '.js': ts.ScriptKind.JS,
  '.mjs': ts.ScriptKind.JS,
  '.cjs': ts.ScriptKind.JS,
  '.jsx': ts.ScriptKind.JSX,
};

// What a markdown fence's language is read as. A fence in any other language,
// or none, is read as a style sheet: its `//` and `/* */` comments, outside
// quotes.
const FENCE_KINDS = {
  js: ['script', '.jsx'],
  javascript: ['script', '.jsx'],
  jsx: ['script', '.jsx'],
  mjs: ['script', '.js'],
  cjs: ['script', '.js'],
  ts: ['script', '.ts'],
  typescript: ['script', '.ts'],
  tsx: ['script', '.tsx'],
  yaml: ['yaml'],
  yml: ['yaml'],
  sh: ['shell'],
  bash: ['shell'],
  shell: ['shell'],
  zsh: ['shell'],
  console: ['shell'],
  html: ['html'],
};

/**
 * The comment and prose text of a file, as blocks of consecutive lines. Each
 * block is `{ lines: [{ line, text }] }`, with comment delimiters stripped and
 * two comments on one line joined. A block ends at a line with no comment
 * text (code) or a blank line (prose). `kind` is 'script', 'style', 'yaml',
 * 'shell' or 'markdown'; `ext` picks a script's dialect.
 */
export function textBlocks(src, kind, ext = '.tsx') {
  const blocks = [];
  for (const entry of commentLines(src, kind, ext)) {
    const block = blocks.at(-1);
    const last = block?.lines.at(-1);
    if (last && last.line === entry.line) {
      last.text = `${last.text} ${entry.text}`;
    } else if (last && last.line === entry.line - 1) {
      block.lines.push({ ...entry });
    } else {
      blocks.push({ lines: [{ ...entry }] });
    }
  }
  return blocks;
}

/** Every comment or prose line of `src`, as `{ line, text }`, in order. */
function commentLines(src, kind, ext, lineOffset = 0) {
  if (kind === 'script') return scriptComments(src, ext, lineOffset);
  if (kind === 'markdown') return markdownLines(src);
  const read =
    kind === 'yaml'
      ? yamlReader()
      : kind === 'shell'
        ? shellComment
        : kind === 'html'
          ? htmlReader()
          : styleReader();
  const out = [];
  src.split(/\r?\n/).forEach((raw, i) => {
    const text = read(raw);
    if (text !== null) out.push({ line: i + 1 + lineOffset, text });
  });
  return out;
}

/**
 * A script's comments, found by TypeScript. Every string, template literal,
 * regex literal and run of JSX text is a token, so the gaps between tokens
 * hold only whitespace and comments, and only the gaps are read. JSDoc nodes
 * are left out of the token walk so their comments stay in the gaps.
 */
function scriptComments(src, ext, lineOffset) {
  const sf = ts.createSourceFile(
    `provenance${ext}`,
    src,
    ts.ScriptTarget.Latest,
    true,
    SCRIPT_KINDS[ext]
  );
  const tokens = [];
  const walk = node => {
    const children = node
      .getChildren(sf)
      .filter(
        c =>
          c.kind < ts.SyntaxKind.FirstJSDocNode ||
          c.kind > ts.SyntaxKind.LastJSDocNode
      );
    if (!children.length) tokens.push(node);
    children.forEach(walk);
  };
  walk(sf);
  const out = [];
  let from = 0;
  for (const token of tokens) {
    const to = token.getStart(sf);
    for (const { at, text } of gapComments(src.slice(from, to))) {
      const first = sf.getLineAndCharacterOfPosition(from + at).line;
      text
        .split(/\r?\n/)
        .forEach((part, k) =>
          out.push({ line: first + 1 + k + lineOffset, text: part })
        );
    }
    from = token.end;
  }
  return out;
}

/** The comments in a run of trivia, delimiters and leading stars stripped. */
function gapComments(gap) {
  const out = [];
  let i = 0;
  while (i < gap.length) {
    if (gap.startsWith('//', i)) {
      const end = gap.indexOf('\n', i);
      const stop = end === -1 ? gap.length : end;
      out.push({ at: i, text: gap.slice(i + 2, stop).trim() });
      i = stop;
    } else if (gap.startsWith('/*', i)) {
      const end = gap.indexOf('*/', i + 2);
      const stop = end === -1 ? gap.length : end;
      const body = gap
        .slice(i + 2, stop)
        .split(/\r?\n/)
        .map(stripStar)
        .join('\n');
      out.push({ at: i, text: body });
      i = stop + 2;
    } else {
      i += 1;
    }
  }
  return out;
}

/**
 * Markdown prose outside fences, a line each, and each fence's comments read
 * by its language. A fence closes only on a line of its own character, at
 * least as long, with nothing after it.
 */
function markdownLines(src) {
  const out = [];
  let fence = null;
  src.split(/\r?\n/).forEach((raw, i) => {
    const m = raw.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (m && !fence) {
      const lang = m[2].trim().split(/[\s{]/)[0].toLowerCase();
      fence = {
        char: m[1][0],
        length: m[1].length,
        kind: FENCE_KINDS[lang] ?? ['style'],
        start: i + 1,
        body: [],
      };
    } else if (
      m &&
      fence &&
      m[1][0] === fence.char &&
      m[1].length >= fence.length &&
      !m[2].trim()
    ) {
      out.push(...fenceLines(fence));
      fence = null;
    } else if (fence) {
      fence.body.push(raw);
    } else if (raw.trim()) {
      out.push({ line: i + 1, text: raw.trim() });
    }
  });
  if (fence) out.push(...fenceLines(fence));
  return out;
}

function fenceLines({ kind: [kind, ext], start, body }) {
  return commentLines(body.join('\n'), kind, ext, start);
}

/**
 * A reader for style sheet lines: the text of each line or block comment,
 * outside quoted strings, with a block comment carried to the next line. A
 * `//` or `/*` counts only after whitespace, a bracket or the line start, so
 * the `//` of an unquoted URL is not one.
 */
function styleReader() {
  let block = false;
  return raw => {
    let text = null;
    const take = part => {
      text = text === null ? part : `${text} ${part}`;
    };
    let quote = null;
    let i = 0;
    while (i < raw.length) {
      if (block) {
        const close = raw.indexOf('*/', i);
        take(stripStar(raw.slice(i, close === -1 ? raw.length : close)));
        if (close === -1) return text;
        block = false;
        i = close + 2;
      } else if (quote) {
        if (raw[i] === '\\') i += 1;
        else if (raw[i] === quote) quote = null;
        i += 1;
      } else if (raw[i] === '"' || raw[i] === "'") {
        quote = raw[i];
        i += 1;
      } else if (
        (raw.startsWith('//', i) || raw.startsWith('/*', i)) &&
        (i === 0 || /[\s{(;,]/.test(raw[i - 1]))
      ) {
        if (raw[i + 1] === '/') {
          take(raw.slice(i + 2).trim());
          return text;
        }
        block = true;
        i += 2;
      } else {
        i += 1;
      }
    }
    return text;
  };
}

/**
 * A reader for HTML lines: the text of each `<!-- -->` comment, with an open
 * one carried to the next line. A page's text and its inline scripts aren't
 * read.
 */
function htmlReader() {
  let open = false;
  return raw => {
    const parts = [];
    let i = 0;
    while (i < raw.length) {
      const start = open ? i : raw.indexOf('<!--', i);
      if (start === -1) break;
      const from = open ? start : start + 4;
      const end = raw.indexOf('-->', from);
      parts.push(raw.slice(from, end === -1 ? raw.length : end).trim());
      open = end === -1;
      i = end === -1 ? raw.length : end + 3;
    }
    return parts.length ? parts.join(' ') : null;
  };
}

/** A shell line's `#` comment, outside quotes, or `null`. */
function shellComment(raw) {
  let quote = null;
  for (let i = 0; i < raw.length; i += 1) {
    const c = raw[i];
    if (quote) {
      if (quote === '"' && c === '\\') i += 1;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'") {
      quote = c;
    } else if (c === '#' && (i === 0 || /\s/.test(raw[i - 1]))) {
      return raw.slice(i + 1).trim();
    }
  }
  return null;
}

/**
 * A reader for YAML lines. A `#` starts a comment at the line start or after
 * whitespace, never inside a quoted scalar, and a quoted scalar can run over
 * lines. A quote opens one only where a scalar starts: inside plain text, a
 * double quote is a literal and a single quote an apostrophe. A block scalar's lines
 * are data, except under `run:`, read as shell, and `script:`, read for `//`
 * comments, since those hold code.
 */
function yamlReader() {
  let quote = null;
  let block = null;
  return raw => {
    if (block) {
      const indent = raw.match(/^\s*/)[0].length;
      if (!raw.trim()) return null;
      if (indent > block.indent) {
        const line = raw.trim();
        if (block.key === 'run') return shellComment(line);
        if (block.key === 'script' && line.startsWith('//')) {
          return line.slice(2).trim();
        }
        return null;
      }
      block = null;
    }
    let comment = null;
    let cut = raw.length;
    for (let i = 0; i < raw.length && comment === null; i += 1) {
      const c = raw[i];
      if (quote) {
        if (quote === '"' && c === '\\') i += 1;
        else if (quote === "'" && c === "'" && raw[i + 1] === "'") i += 1;
        else if (c === quote) quote = null;
      } else if (
        (c === '"' || c === "'") &&
        /(?:^|[:\-[{,])\s*$/.test(raw.slice(0, i))
      ) {
        quote = c;
      } else if (c === '#' && (i === 0 || /\s/.test(raw[i - 1]))) {
        comment = raw.slice(i + 1).trim();
        cut = i;
      }
    }
    // A block scalar opens on a key or list item ending in | or >, which a
    // comment may follow.
    const opener =
      !quote &&
      raw
        .slice(0, cut)
        .match(/^(\s*)(?:-\s+)?(?:([\w-]+):\s*)?[|>][+-]?\d*\s*$/);
    if (opener) block = { indent: opener[1].length, key: opener[2] };
    return comment;
  };
}

function stripStar(text) {
  return text.replace(/^\s*\*?\s?/, '').trim();
}

/**
 * Every hit in `src`, as `{ line, text, why }`, where `why` is one of
 * 'license text', 'copyright notice' or 'origin comment'. `kind` is 'script',
 * 'style', 'yaml' or 'markdown', and `ext` picks a script's dialect.
 */
export function scanProvenance(src, { kind, ext = '.tsx' }) {
  const hits = [];
  for (const block of textBlocks(src, kind, ext)) {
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
      const holder = joined.slice(m.index + m[0].length - 1);
      if (!OWN_HOLDER.test(holder)) add(m.index, 'copyright notice', 60);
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
    `${rel} line ${hit.line}: "${hit.text}" is ${what}. Code that ships is ` +
    `bestax's own, and code that doesn't copies only what its license allows, ` +
    `credited (the "Other libraries" section of the root CLAUDE.md). If this ` +
    `isn't a credited copy, write it as bestax's own and drop the line. If it ` +
    `is, it needs a line in NOTICE when its license is permissive, and the ` +
    `maintainer's approval first when it ships; then mark the comment ` +
    `"${ALLOW_TOKEN}: <reason>".`
  );
}
