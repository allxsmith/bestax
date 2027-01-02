// The named types and value lists of the packages, written out: BulmaGapStep becomes '0' | '1' | … so that a docs page shows values.
// node lib/types.mjs   writes registry/types.json
import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, KIT } from './css.mjs';
const file = join(KIT, 'registry/types.json');
let known;
const WORDS = {
  ReactNode: 'any content',
  ElementType: 'element',
  ElementRef: 'element',
  DateRangeValue: 'start and end date',
  DateTimeRangeValue: 'start and end date and time',
  TimeRangeValue: 'start and end time',
  ChartSize: 'number | percentage',
  ChartColor: 'color',
  CSSProperties: 'style',
  Date: 'date',
  File: 'file',
  IconProps: 'icon',
  ReactElement: 'element',
  TimeSlot: 'time',
  TourTarget: 'element',
  CandlestickChartVolumeHeight: 'percentage',
};
// what a list of them is called, by the end of the type's name
const LISTS = {
  ReactNode: 'any content',
  Row: 'rows',
  Slice: 'slices',
  Tag: 'tags',
  ReferenceLine: 'lines',
  Band: 'bands',
  Node: 'nodes',
  Link: 'links',
  Swatch: 'colors',
  Action: 'actions',
  Column: 'columns',
  Event: 'events',
  Frame: 'frames',
  Series: 'series',
  File: 'files',
  Date: 'dates',
  TimeSlot: 'times',
  Item: 'items',
  ItemProps: 'items',
  ItemData: 'items',
  string: 'strings',
  number: 'numbers',
};
const listed = n =>
  LISTS[
    Object.keys(LISTS)
      .sort((a, b) => b.length - a.length)
      .find(k => n.endsWith(k))
  ];
/** A type only code needs, as words: BarChartSeries[] is a list of series, and an object is the names of its fields. */
function plain(t) {
  return t
    .replace(/\bIntl\.DateTimeFormatOptions\b/g, 'date format')
    .replace(/\bIntl\.NumberFormatOptions\b/g, 'number format')
    .replace(/\b(\w+)CodeBlockProps\b/g, 'the props of CodeBlock')
    .replace(/\b[A-Z]\w*Labels\b/g, 'texts')
    .replace(/\bFieldPath<\w+>/g, 'string')
    .replace(/\bFieldPathValue<[\w, ]+>/g, 'any value')
    .replace(/\bUseFormFieldOptions<[\w, ]+>\['(\w+)'\]/g, '$1')
    .replace(/\((?:string \| )?(\w+)\)\[\]/g, '$1[]')
    .replace(/\b(\w+)(?:<\w+>)?\[\]/g, (m, n) =>
      listed(n) ? 'list of ' + listed(n) : m
    )
    .replace(
      /\{([^{}]+)\}(\[\])?/g,
      (m, x, l) =>
        (l ? 'list of ' : '') +
        '{ ' +
        x
          .split(';')
          .map(f => f.match(/^\s*(\w+)\??:/)?.[1])
          .filter(Boolean)
          .join(', ') +
        ' }'
    );
}
/** Numbers in order and as a range, a number and its text once. */
function tidy(list) {
  const q = s => s.replace(/^'|'$/g, ''),
    num = s => q(s) !== '' && !isNaN(q(s));
  const n = [...new Set(list.filter(num).map(s => +q(s)))].sort(
      (a, b) => a - b
    ),
    rest = list.filter(s => !num(s));
  if (n.length < 5) return [...n.map(v => `'${v}'`), ...rest];
  const step = n[1] - n[0],
    even = n.every((v, i) => !i || Math.abs(v - n[i - 1] - step) < 1e-9),
    whole = n.filter(v => v % 1 === 0),
    halves = n.length > whole.length;
  return [
    (even && step === 1) ||
    (halves && whole.every((v, i) => !i || v === whole[i - 1] + 1))
      ? `${n[0]} to ${n.at(-1)}${halves ? ', halves too' : ''}`
      : n.join(', '),
    ...rest.filter(s => s !== 'number'),
  ];
}
/** A prop's type as a designer can read it: named types become their values. */
export function readable(type, pkg) {
  known ??= existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const look = n => known[pkg]?.[n] ?? known['bulma-ui']?.[n];
  if (/=>/.test(type)) return type;
  const t = plain(type.replace(/React\.|\breadonly (?=\w+\[)/g, ''))
    .replace(/\bExclude<(.+), undefined>/g, '$1')
    .replace(/\(typeof (\w+)\)\[number\]/g, (m, n) => look('typeof ' + n) ?? m)
    .replace(/(?<!')\b[A-Z]\w+\b(?![\w']*')/g, m => WORDS[m] ?? look(m) ?? m);
  if (/[{<(]/.test(t)) return t;
  const list = [...new Set(t.split(/\s*\|\s*/))].filter(
    x => x && x !== 'null' && x !== 'undefined'
  );
  return tidy(
    list.includes('any content')
      ? list.filter(x => x !== 'string' && x !== 'list of any content')
      : list
  ).join(' | ');
}
if (process.argv[1]?.endsWith('types.mjs')) {
  const ts = createRequire(join(ROOT, 'bulma-ui/package.json'))('typescript');
  const out = {};
  for (const pkg of [
    'bulma-ui',
    'bestax-charts',
    'bestax-ai',
    'bestax-forms',
  ]) {
    const dir = join(ROOT, pkg),
      entry = ['src/index.ts', 'src/index.tsx']
        .map(f => join(dir, f))
        .find(existsSync);
    if (!entry) continue;
    const conf = ts.parseJsonConfigFileContent(
      ts.readConfigFile(join(dir, 'tsconfig.json'), ts.sys.readFile).config,
      ts.sys,
      dir
    );
    const prog = ts.createProgram([entry], {
        ...conf.options,
        noEmit: true,
        skipLibCheck: true,
      }),
      check = prog.getTypeChecker();
    const t = (out[pkg] = {});
    const values = type => {
      const l = (type.isUnion() ? type.types : [type]).filter(
        x => !(x.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null))
      );
      if (!l.length || l.length > 60) return null;
      const o = [];
      for (const x of l) {
        if (x.isStringLiteral()) o.push(`'${x.value}'`);
        else if (x.isNumberLiteral()) o.push(String(x.value));
        else if (x.flags & ts.TypeFlags.BooleanLiteral) o.push('boolean');
        else if (x.flags & ts.TypeFlags.Number) o.push('number');
        else if (
          x.flags & ts.TypeFlags.String ||
          (x.isIntersection() &&
            x.types.some(y => y.flags & ts.TypeFlags.String))
        )
          o.push('string');
        else return null;
      }
      return [...new Set(o)].join(' | ');
    };
    for (const f of prog.getSourceFiles()) {
      if (!f.fileName.startsWith(join(dir, 'src'))) continue;
      ts.forEachChild(f, function go(n) {
        if (ts.isTypeAliasDeclaration(n) && !n.typeParameters) {
          const v = values(check.getTypeAtLocation(n.name));
          if (v) t[n.name.text] = v;
        } else if (
          ts.isVariableDeclaration(n) &&
          ts.isIdentifier(n.name) &&
          /^valid|^[A-Z_]+$/.test(n.name.text)
        ) {
          const el = check.getTypeAtLocation(n.name).getNumberIndexType?.();
          const v = el && values(el);
          if (v) t['typeof ' + n.name.text] = v;
        } else ts.forEachChild(n, go);
      });
    }
  }
  writeFileSync(file, JSON.stringify(out, null, 1));
  console.log(
    Object.entries(out)
      .map(([k, v]) => `${k}: ${Object.keys(v).length}`)
      .join(', ')
  );
}
