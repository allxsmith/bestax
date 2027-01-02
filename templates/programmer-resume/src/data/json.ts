/** The resume's data as lines of JSON that can fold, and what each part prints as. */
import { isIn, type Pick } from './pick';
import { RESUME } from './resume';
import { and, inWords, years } from './words';

export interface Row {
  id: string;
  depth: number;
  text: string;
  /** A row that opens or shuts a part of the file, and the part's name. */
  fold?: { part: string; name: string; isOpen: boolean };
  /** The parts this row is inside of. */
  inside: string[];
}

type Value = string | number | boolean | Value[] | { [key: string]: Value };
const isNest = (value: Value): value is Value[] | { [key: string]: Value } =>
  typeof value === 'object';

/** All of it on one line. */
function flat(value: Value): string {
  if (Array.isArray(value)) return `[${value.map(flat).join(', ')}]`;
  if (isNest(value))
    return `{ ${Object.entries(value)
      .map(([key, each]) => `"${key}": ${flat(each)}`)
      .join(', ')} }`;
  return JSON.stringify(value);
}

/** What opens and shuts: a list, what's in `about`, and each job. */
const FOLDS = /^(about|work|projects|languages|school|talks)$|^work\.\d+$/;
/** What has a line for each thing in it, and never shuts. */
const IS_LONG = /^$|^work\.\d+\.lines$/;

/** What stands for a part that's shut. */
function shut(value: Value): string {
  if (Array.isArray(value))
    return `[ ${value.length} ${value.length === 1 ? 'item' : 'items'} ]`;
  const [first] = Object.entries(value);
  return `{ "${first![0]}": ${flat(first![1])}, … }`;
}

export function rowsOf(isOpen: (part: string) => boolean): Row[] {
  const rows: Row[] = [];
  const add = (
    value: Value,
    part: string,
    depth: number,
    before: string,
    after: string,
    inside: string[]
  ) => {
    const row = { id: part, depth, inside };
    const folds = FOLDS.test(part);
    if (!isNest(value) || !(folds || IS_LONG.test(part))) {
      rows.push({ ...row, text: `${before}${flat(value)}${after}` });
      return;
    }
    // A job goes by its employer. Every array has an `at` too, its method.
    const name =
      !Array.isArray(value) && 'at' in value ? String(value.at) : part;
    const fold = folds ? { part, name, isOpen: isOpen(part) } : undefined;
    if (fold && !fold.isOpen) {
      rows.push({
        ...row,
        fold,
        text: `${before}${shut(value)}${after}`,
        inside: [...inside, part],
      });
      return;
    }
    const [opens, closes] = Array.isArray(value) ? '[]' : '{}';
    rows.push({ ...row, fold, text: `${before}${opens}` });
    const within = folds ? [...inside, part] : inside;
    const list = Object.entries(value);
    list.forEach(([key, each], index) =>
      add(
        each,
        part ? `${part}.${key}` : key,
        depth + 1,
        Array.isArray(value) ? '' : `"${key}": `,
        index < list.length - 1 ? ',' : '',
        within
      )
    );
    rows.push({ ...row, id: `${part}:end`, text: `${closes}${after}` });
  };
  add(RESUME as unknown as Value, '', 0, '', '', []);
  return rows;
}

const some = (shown: number, all: number, things: string) =>
  shown === all
    ? `all ${inWords(all)} of its ${things}`
    : `${inWords(shown)} of its ${inWords(all)} ${things}`;

/** What a part of the file comes out as on paper: a name, and the rest. */
export function printsAs(part: string, pick: Pick): [string, string] {
  const shown = isIn(pick);
  const [top, index] = part.split('.');
  const job = top === 'work' && index ? RESUME.work[Number(index)] : undefined;
  if (job)
    return [
      job.at,
      `, ${job.role}, ${years(job)}, with ${some(job.lines.filter(shown).length, job.lines.length, 'lines')}`,
    ];
  if (top === 'work')
    return ['Work', `: ${and(RESUME.work.map(({ at }) => at))}`];
  if (top === 'about') return ['', RESUME.about[pick.who]];
  if (top === 'role') return ['', RESUME.role[pick.who]];
  if (top === 'languages')
    return [
      'Languages',
      `: ${inWords(RESUME.languages.length)} bars, with ${and(
        RESUME.languages.flatMap(({ name, mostDays }) =>
          mostDays ? [name] : []
        )
      )} in color`,
    ];
  if (top === 'school')
    return ['School', `: ${and(RESUME.school.map(({ at }) => at))}`];
  const [name, all, names] =
    top === 'projects'
      ? [
          'Projects',
          RESUME.projects.length,
          RESUME.projects.filter(shown).map(each => each.name),
        ]
      : [
          'Talks',
          RESUME.talks.length,
          RESUME.talks.filter(shown).map(each => each.title),
        ];
  if (names.length === 0)
    return ['', `Nothing. All ${inWords(all)} are left out of this one`];
  return [
    name,
    `: ${and(names)}${names.length < all ? `, ${inWords(names.length)} of ${inWords(all)}` : ''}`,
  ];
}
