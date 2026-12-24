// The query: `service:checkout-api and level:error,warn and "timed out"`. A
// line matches when it has one of the values of every field, and all the
// words. The fields' boxes and the chips under the query change its text, so
// the text is all there is to keep.
import { fieldsOf, type Line } from './lines.ts';

export type Term =
  | { kind: 'field'; field: string; values: string[] }
  | { kind: 'words'; words: string };

/** A value, in quotes if it holds a space or a comma. A quote left open runs to the end. */
const VALUE = String.raw`(?:"[^"]*"?|[^\s",]+)`;
/** The comma before another value. A space after it is fine, unless what follows is a term of its own. */
const NEXT = String.raw`,(?:\s+(?!and\s|[\w-]+:))?`;
/** A field with its values, words in quotes, or a word on its own. */
const TERM = new RegExp(
  String.raw`([\w-]+):(${VALUE}(?:${NEXT}${VALUE})*),?|"([^"]*)"?|([^\s"]+)`,
  'g'
);

/** The terms of a query, each once. A field named twice asks for the values of both, and letter case makes no difference to one. */
export function parse(query: string): Term[] {
  const terms: Term[] = [];
  const say = (words: string) => {
    if (!terms.some(term => term.kind === 'words' && term.words === words))
      terms.push({ kind: 'words', words });
  };
  for (const [, name, list, quoted, word] of query.matchAll(TERM)) {
    if (name) {
      const field = name.toLowerCase();
      const values = [...list.matchAll(/"([^"]*)"?|[^\s",]+/g)].map(
        ([value, inside]) => (inside ?? value).toLowerCase()
      );
      const same = terms.find(
        term => term.kind === 'field' && term.field === field
      );
      if (same?.kind === 'field')
        same.values = [...new Set([...same.values, ...values])];
      else terms.push({ kind: 'field', field, values: [...new Set(values)] });
    } else if (quoted) say(quoted);
    else if (word && word.toLowerCase() !== 'and') say(word);
  }
  return terms;
}

const quote = (value: string) =>
  value === '' || /[\s,]/.test(value) ? `"${value}"` : value;

/** The terms as a query's text, which parses back to the same ones. */
export const write = (terms: readonly Term[]) =>
  terms
    .map(term =>
      term.kind === 'words'
        ? `"${term.words}"`
        : `${term.field}:${term.values.map(quote).join(',')}`
    )
    .join(' and ');

/** A term in words, for its chip. */
export const describe = (term: Term) =>
  term.kind === 'words'
    ? `message has "${term.words}"`
    : `${term.field} is ${term.values.map(value => value || 'missing').join(' or ')}`;

/** Whether a line matches every term. */
export function matcher(terms: readonly Term[]) {
  const checks = terms.map(term => {
    if (term.kind === 'words') {
      const words = term.words.toLowerCase();
      return (line: Line) => line.message.toLowerCase().includes(words);
    }
    const { field } = term;
    const values = new Set(term.values);
    return (line: Line) => {
      const fields = fieldsOf(line);
      const own = Object.hasOwn(fields, field) ? fields[field] : '';
      return values.has(own.toLowerCase());
    };
  });
  return (line: Line) => checks.every(check => check(line));
}

/** The values the terms ask one field for. */
export const valuesOf = (terms: readonly Term[], field: string) =>
  terms.flatMap(term =>
    term.kind === 'field' && term.field === field ? term.values : []
  );

/** The terms with one value of a field asked for, or no longer. */
export function toggle(terms: readonly Term[], field: string, value: string) {
  const values = valuesOf(terms, field);
  const next = values.includes(value)
    ? values.filter(other => other !== value)
    : [...values, value];
  const at = terms.findIndex(
    term => term.kind === 'field' && term.field === field
  );
  const rest = terms.filter(
    term => term.kind !== 'field' || term.field !== field
  );
  if (next.length > 0)
    rest.splice(at === -1 ? rest.length : at, 0, {
      kind: 'field',
      field,
      values: next,
    });
  return rest;
}

/** How many lines have each value of a field, among those that match the other terms. */
export function countValues(
  lines: readonly Line[],
  terms: readonly Term[],
  field: 'level' | 'service' | 'host'
) {
  const matches = matcher(
    terms.filter(term => term.kind !== 'field' || term.field !== field)
  );
  const counts = new Map<string, number>();
  for (const line of lines)
    if (matches(line))
      counts.set(line[field], (counts.get(line[field]) ?? 0) + 1);
  return counts;
}
