/** A number as a bracket may hold one, which keeps its dot. */
const DECIMAL = /^-?\d+(\.\d+)?$/;

/** A pair of brackets with no bracket between them, such as `[0]`. */
const BRACKETS = /\[[^[\]]*\]/;

/**
 * Whether Recharts reads `key` as a path: it holds a dot or a pair of
 * brackets, and neither starts nor ends with a dot.
 */
const isPath = (key: string) =>
  !key.startsWith('.') &&
  !key.endsWith('.') &&
  (key.includes('.') || BRACKETS.test(key));

/**
 * What a pair of brackets holds, from just after its `[`: the steps it
 * names, and where reading goes on. A quote takes everything up to its
 * match as written, dots and brackets too, with a backslash keeping the
 * character after it. Without a quote, what the brackets hold is one step,
 * unless it holds a dot and isn't a number, when each name between its dots
 * is a step.
 */
const readBrackets = (
  key: string,
  start: number
): { steps: string[]; next: number } => {
  let text = '';
  let quote = '';
  let quoted = false;
  let index = start;
  for (; index < key.length; index += 1) {
    const char = key[index];
    if (quote) {
      if (char === '\\' && index + 1 < key.length) {
        index += 1;
        text += key[index];
      } else if (char === quote) {
        quote = '';
      } else {
        text += char;
      }
    } else if (char === '"' || char === "'") {
      quote = char;
      quoted = true;
    } else if (char === ']') {
      const steps =
        !quoted && text.includes('.') && !DECIMAL.test(text)
          ? text.split('.').filter(Boolean)
          : [text];
      return { steps, next: index + 1 };
    } else {
      text += char;
    }
  }
  // Brackets left open name what they hold so far, if anything.
  return { steps: text ? [text] : [], next: index };
};

/**
 * The steps of a path: each name between dots, and what each pair of
 * brackets holds, so `a.b[0]["c.d"]` steps through `a`, `b`, `0` and `c.d`.
 * Two dots in a row step through the empty name between them.
 */
const stepsOf = (key: string): string[] => {
  const steps: string[] = [];
  let afterDot = false;
  let index = 0;
  while (index < key.length) {
    const char = key[index];
    if (char === '.') {
      if (afterDot) steps.push('');
      afterDot = true;
      index += 1;
    } else if (char === '[') {
      const brackets = readBrackets(key, index + 1);
      steps.push(...brackets.steps);
      afterDot = false;
      index = brackets.next;
    } else {
      let end = index + 1;
      while (end < key.length && key[end] !== '.' && key[end] !== '[') {
        end += 1;
      }
      steps.push(key.slice(index, end));
      afterDot = false;
      index = end;
    }
  }
  return steps;
};

/**
 * Reads the value a chart's caller names by `key` from a row, a point or a
 * node, the way Recharts reads a `dataKey`, so the data table, the tooltip
 * and the labels show what the drawing does. The row's own value under the
 * key comes first. When it has none, a key with dots or brackets is a path:
 * `scores.ana` reads `row.scores.ana`, and `points[0].y` reads
 * `row.points[0].y`. A path that runs out before its end reads nothing, and
 * `__proto__` is never read.
 */
export function readKey(row: unknown, key: string): unknown {
  if (row == null || key === '__proto__') return undefined;
  const own = (row as Record<string, unknown>)[key];
  if (
    own !== undefined ||
    !isPath(key) ||
    Object.prototype.hasOwnProperty.call(row, key)
  ) {
    return own;
  }
  const steps = stepsOf(key);
  if (steps.length === 0) return undefined;
  let value: unknown = row;
  for (const step of steps) {
    if (value == null || step === '__proto__') return undefined;
    value = (value as Record<string, unknown>)[step];
  }
  return value;
}

/**
 * Whether a value read from the data is one to show: anything but `null` and
 * `undefined`, so `0` is a value. A tooltip leaves out a line with none,
 * where the data table keeps its empty cell.
 */
export const isValue = (value: unknown) =>
  value !== null && value !== undefined;
