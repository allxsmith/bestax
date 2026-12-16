/**
 * A line diff for the side panel: which lines a version added and removed
 * against the one before, as one listing a CodeBlock marks, and as a
 * unified patch to copy or download. Written for bestax: a longest common
 * subsequence over lines, which is plenty for the files a chat writes.
 */

/** A line of the listing: kept, added or removed. */
export interface DiffLine {
  kind: 'same' | 'added' | 'removed';
  text: string;
}

const linesOf = (text: string) =>
  text === '' ? [] : text.replace(/\n$/, '').split('\n');

/**
 * The listing from `before` to `after`: every line of both, in order, each
 * marked kept, added or removed, removals before the additions they meet.
 */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = linesOf(before);
  const b = linesOf(after);
  // lengths[i][j]: the longest common run of a[i..] and b[j..].
  const lengths = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0)
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      lengths[i][j] =
        a[i] === b[j]
          ? lengths[i + 1][j + 1] + 1
          : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      out.push({ kind: 'same', text: a[i] });
      i++;
      j++;
    } else if (
      i < a.length &&
      (j === b.length || lengths[i + 1][j] >= lengths[i][j + 1])
    ) {
      out.push({ kind: 'removed', text: a[i] });
      i++;
    } else {
      out.push({ kind: 'added', text: b[j] });
      j++;
    }
  }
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
 * header, and each line behind its marker. A file the chat made is diffed
 * from `/dev/null`.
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
    ...lines.map(line => `${marker[line.kind]}${line.text}`),
    '',
  ].join('\n');
}
