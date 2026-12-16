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
  const out: DiffLine[] = a
    .slice(0, head)
    .map(line => ({ kind: 'same', ...line }));
  if ((midA.length + 1) * (midB.length + 1) > MAX_CELLS) {
    out.push(...midA.map(line => ({ kind: 'removed' as const, ...line })));
    out.push(...midB.map(line => ({ kind: 'added' as const, ...line })));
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
        out.push({ kind: 'same', ...midA[i] });
        i++;
        j++;
      } else if (
        i < midA.length &&
        (j === midB.length || lengths[i + 1][j] >= lengths[i][j + 1])
      ) {
        out.push({ kind: 'removed', ...midA[i] });
        i++;
      } else {
        out.push({ kind: 'added', ...midB[j] });
        j++;
      }
    }
  }
  out.push(
    ...a
      .slice(a.length - tail)
      .map(line => ({ kind: 'same' as const, ...line }))
  );
  return out;
}

/** How many lines a listing added and removed. */
export function diffCounts(lines: DiffLine[]) {
  return {
    added: lines.filter(line => line.kind === 'added').length,
    removed: lines.filter(line => line.kind === 'removed').length,
  };
}

/**
 * The listing as a unified patch of one hunk with every line as context,
 * which `git apply` and `patch` take: `--- a/path`, `+++ b/path`, the hunk's
 * header, each line behind its marker, and git's `\ No newline at end of
 * file` after a last line with no line break. A file the chat made is
 * diffed from `/dev/null`.
 */
export function unifiedPatch(
  path: string,
  before: string,
  after: string,
  isNew = false
) {
  const lines = diffLines(before, after);
  const old = lines.filter(line => line.kind !== 'added').length;
  const now = lines.filter(line => line.kind !== 'removed').length;
  const marker = { same: ' ', added: '+', removed: '-' } as const;
  return [
    `--- ${isNew ? '/dev/null' : `a/${path}`}`,
    `+++ b/${path}`,
    `@@ -${old ? 1 : 0},${old} +${now ? 1 : 0},${now} @@`,
    ...lines.flatMap(line => [
      `${marker[line.kind]}${line.text}`,
      ...(line.noNewline ? ['\\ No newline at end of file'] : []),
    ]),
    '',
  ].join('\n');
}
