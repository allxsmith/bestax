/**
 * A line diff for the side panel: which lines a version added and removed
 * against the one before, as one listing a CodeBlock marks, and as a
 * unified patch to copy or download. Written for bestax: the lines both
 * versions start and end with are kept as they are, and a longest common
 * subsequence finds the rest, which is plenty for the files a chat writes.
 */

/** A line of the listing: kept, added or removed. */
export interface DiffLine {
  kind: 'same' | 'added' | 'removed';
  text: string;
  /** The line ends its file with no line break after it. */
  noNewline?: boolean;
}

/**
 * Past this many cells, the middle that differs is shown as removed then
 * added, whole, rather than matched line by line, so a huge rewrite can't
 * hold the page up.
 */
export const MAX_CELLS = 2_000_000;

/** A file's lines, the last one marked when no line break ends the file. */
function linesOf(text: string): { text: string; noNewline?: boolean }[] {
  if (text === '') return [];
  const ends = text.endsWith('\n');
  const lines = (ends ? text.slice(0, -1) : text).split('\n');
  return lines.map((line, i) =>
    !ends && i === lines.length - 1
      ? { text: line, noNewline: true }
      : { text: line }
  );
}

const sameLine = (
  a: { text: string; noNewline?: boolean },
  b: { text: string; noNewline?: boolean }
) => a.text === b.text && Boolean(a.noNewline) === Boolean(b.noNewline);

/**
 * The listing from `before` to `after`: every line of both, in order, each
 * marked kept, added or removed, removals before the additions they meet.
 * A last line that gains or loses its line break counts as changed.
 */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = linesOf(before);
  const b = linesOf(after);
  let head = 0;
  while (head < a.length && head < b.length && sameLine(a[head], b[head]))
    head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    sameLine(a[a.length - 1 - tail], b[b.length - 1 - tail])
  )
    tail++;
  const midA = a.slice(head, a.length - tail);
  const midB = b.slice(head, b.length - tail);
  // Lines go on one at a time: a spread of a long file's lines can pass more
  // arguments than a call takes.
  const out: DiffLine[] = [];
  const push = (kind: DiffLine['kind'], line: (typeof a)[number]) => {
    out.push({ kind, ...line });
  };
  for (let i = 0; i < head; i++) push('same', a[i]);
  if ((midA.length + 1) * (midB.length + 1) > MAX_CELLS) {
    for (const line of midA) push('removed', line);
    for (const line of midB) push('added', line);
  } else {
    // lengths[i][j]: the longest common run of midA[i..] and midB[j..].
    const lengths = Array.from({ length: midA.length + 1 }, () =>
      new Array<number>(midB.length + 1).fill(0)
    );
    for (let i = midA.length - 1; i >= 0; i--)
      for (let j = midB.length - 1; j >= 0; j--)
        lengths[i][j] = sameLine(midA[i], midB[j])
          ? lengths[i + 1][j + 1] + 1
          : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    let i = 0;
    let j = 0;
    while (i < midA.length || j < midB.length) {
      if (i < midA.length && j < midB.length && sameLine(midA[i], midB[j])) {
        push('same', midA[i]);
        i++;
        j++;
      } else if (
        i < midA.length &&
        (j === midB.length || lengths[i + 1][j] >= lengths[i][j + 1])
      ) {
        push('removed', midA[i]);
        i++;
      } else {
        push('added', midB[j]);
        j++;
      }
    }
  }
  for (let i = a.length - tail; i < a.length; i++) push('same', a[i]);
  return out;
}

/** How many listings `diffLinesCached` keeps. */
const CACHED = 8;
const cache = new Map<string, DiffLine[]>();

/**
 * How many pairs' counts `diffCountsCached` keeps: Files counts every
 * changed file on each render. An entry is two numbers under a short key
 * (`hashKeyOf`), so many cost little.
 */
const COUNTED = 256;
const counted = new Map<string, { added: number; removed: number }>();

/** The answer `known` holds for `key`, or `make`'s, kept as the newest. */
function remember<T>(
  known: Map<string, T>,
  limit: number,
  key: string,
  make: () => T
): T {
  const hit = known.get(key);
  if (hit !== undefined) {
    known.delete(key);
    known.set(key, hit);
    return hit;
  }
  const made = make();
  known.set(key, made);
  if (known.size > limit) known.delete(known.keys().next().value!);
  return made;
}

const keyOf = (before: string, after: string) =>
  `${before.length}:${before}\u0000${after}`;

/** A 32-bit FNV-1a hash of a string's UTF-16 code units. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * A pair's key as each text's length and hash, so the counts cache holds
 * no copy of the texts. Two pairs share one only if both texts match the
 * other pair's in length and hash, which leaves the counts no real chance
 * of being another pair's.
 */
const hashKeyOf = (before: string, after: string) =>
  `${before.length}:${hash(before)}:${after.length}:${hash(after)}`;

/**
 * `diffLines`, remembering its last few answers, so a panel that renders
 * again, as it does beside a reply that streams, diffs each pair once.
 */
export function diffLinesCached(before: string, after: string): DiffLine[] {
  return remember(cache, CACHED, keyOf(before, after), () =>
    diffLines(before, after)
  );
}

/**
 * `diffCounts` of `diffLines`, remembering many more pairs than
 * `diffLinesCached` keeps listings, so Files, which counts every changed
 * file, diffs each pair once however many files a chat changed. It diffs
 * past the listing cache, so counting every file never pushes out the
 * listing of the one on show.
 */
export function diffCountsCached(before: string, after: string) {
  return remember(counted, COUNTED, hashKeyOf(before, after), () =>
    diffCounts(diffLines(before, after))
  );
}

/** How many lines a listing added and removed. */
export function diffCounts(lines: DiffLine[]) {
  return {
    added: lines.filter(line => line.kind === 'added').length,
    removed: lines.filter(line => line.kind === 'removed').length,
  };
}

/** The C escapes git writes in a quoted path. */
const ESCAPES: Record<string, string> = {
  '\x07': '\\a',
  '\b': '\\b',
  '\t': '\\t',
  '\n': '\\n',
  '\v': '\\v',
  '\f': '\\f',
  '\r': '\\r',
  '"': '\\"',
  '\\': '\\\\',
};

/** Whether git quotes a path for a character: a control one, a quote or a backslash. */
const needsQuote = (char: string) =>
  char < ' ' || char === '\x7f' || char === '"' || char === '\\';

/**
 * A path as git writes it in a patch's headers: as it is, or, when it holds
 * a quote, a backslash or a control character, in double quotes with those
 * escaped, so a tab or a line break in a name can't split a header.
 */
export function quotePath(path: string) {
  const chars = [...path];
  if (!chars.some(needsQuote)) return path;
  const quoted = chars.map(char =>
    needsQuote(char)
      ? (ESCAPES[char] ??
        `\\${char.charCodeAt(0).toString(8).padStart(3, '0')}`)
      : char
  );
  return `"${quoted.join('')}"`;
}

/**
 * The listing as a git patch of one hunk with every line as context, which
 * `git apply` takes: `diff --git` with the paths (quoted as git quotes
 * them), a new file's mode, `---` and `+++`, the hunk's header, each line
 * behind its marker, and git's `\ No newline at end of file` after a last
 * line with no line break. An empty file the chat made is its header alone,
 * and a version that changes nothing is no patch: an empty string. Pass the
 * listing when you have it, to save diffing again.
 */
export function unifiedPatch(
  path: string,
  before: string,
  after: string,
  isNew = false,
  listing?: DiffLine[]
) {
  const lines = listing ?? diffLinesCached(before, after);
  const changed = lines.some(line => line.kind !== 'same');
  if (!isNew && !changed) return '';
  const a = quotePath(`a/${path}`);
  const b = quotePath(`b/${path}`);
  const head = [
    `diff --git ${a} ${b}`,
    ...(isNew ? ['new file mode 100644'] : []),
  ];
  if (isNew && lines.length === 0) return `${head.join('\n')}\n`;
  const old = lines.filter(line => line.kind !== 'added').length;
  const now = lines.filter(line => line.kind !== 'removed').length;
  const marker = { same: ' ', added: '+', removed: '-' } as const;
  const out = [
    ...head,
    `--- ${isNew ? '/dev/null' : a}`,
    `+++ ${b}`,
    `@@ -${old ? 1 : 0},${old} +${now ? 1 : 0},${now} @@`,
  ];
  for (const line of lines) {
    out.push(`${marker[line.kind]}${line.text}`);
    if (line.noNewline) out.push('\\ No newline at end of file');
  }
  out.push('');
  return out.join('\n');
}
