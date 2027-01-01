/**
 * Says what is out of date in the committed templates, by the property it is
 * about: two sources are read into the pieces a person would name, such as the
 * `color` of Button, and the pieces that differ are listed.
 */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ROOT } from './specs.mjs';

const ts = createRequire(join(ROOT, 'package.json'))('typescript');
const flat = s => s.replace(/\s+/g, ' ');

/** A template as name to source, one for each piece. */
function pieces(source) {
  const all = new Map();
  const add = (name, text) =>
    all.set(name, [...(all.get(name) ?? []), flat(text)]);
  for (const line of source.split('\n')) {
    const [, name, value] =
      /^\/\/ (url|source|component|In Figma only)[=:] ?(.*)/.exec(line) ?? [];
    if (name) add(`the "${name}" line`, value);
    else if (!line.startsWith('//')) break;
  }
  const file = ts.createSourceFile(
    't.ts',
    source,
    ts.ScriptTarget.Latest,
    true
  );
  const text = n => n.getText(file);
  const name = n => text(n).replace(/^'|'$/g, '');
  /** The elements inside an expression, each written as its name. */
  const without = n => {
    let s = text(n);
    for (const c of calls(n).reverse())
      s =
        s.slice(0, c.getStart(file) - n.getStart(file)) +
        `<${name(c.arguments[0])}>` +
        s.slice(c.end - n.getStart(file));
    return s;
  };
  /** The outermost calls of `jsx` in a node. */
  const calls = n => {
    const found = [];
    const go = x => {
      if (ts.isCallExpression(x) && text(x.expression) === 'jsx') found.push(x);
      else ts.forEachChild(x, go);
    };
    ts.forEachChild(n, go);
    return found;
  };
  const element = call => {
    const [tag, props, children] = call.arguments;
    const of = name(tag) || 'a fragment';
    if (props && ts.isObjectLiteralExpression(props))
      for (const p of props.properties)
        if (ts.isPropertyAssignment(p))
          add(`${of}'s ${name(p.name)}`, without(p.initializer));
        else add(`${of}'s ${name(p.name ?? p.expression)}`, text(p));
    else if (props) add(`${of}'s props`, text(props));
    if (children) add(`what is in ${of}`, without(children));
    for (const inner of calls(call)) element(inner);
  };
  const visit = n => {
    if (ts.isVariableDeclaration(n)) {
      const property = /^(?:instance\.\w+\(|glyph\(instance, )'([^']*)'/.exec(
        n.initializer ? text(n.initializer) : ''
      );
      add(property ? `the property "${property[1]}"` : name(n.name), text(n));
    } else if (ts.isPropertyAssignment(n) && name(n.name) === 'imports')
      add('the imports', text(n.initializer));
    else if (ts.isPropertyAssignment(n) && name(n.name) === 'example')
      for (const c of calls(n)) element(c);
    else ts.forEachChild(n, visit);
  };
  visit(file);
  return all;
}

const short = s => (s.length > 160 ? s.slice(0, 157) + '…' : s);

/** What differs between two sources of a template, one line for each piece. */
export function differences(was, now) {
  const [a, b] = [pieces(was), pieces(now)];
  const lines = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const [x, y] = [a.get(k)?.join(' … '), b.get(k)?.join(' … ')];
    if (x === y) continue;
    lines.push(
      !x
        ? `${k} is new: ${short(y)}`
        : !y
          ? `${k} is gone, it was: ${short(x)}`
          : `${k} was ${short(x)} and is now ${short(y)}`
    );
  }
  return lines.length ? lines : ['it is written another way'];
}

/**
 * The problems of the committed files against the generated ones. Both are
 * name to source, and `of` is name to the component a file belongs to.
 */
export function outOfDate(committed, generated, of) {
  const lines = [];
  for (const [file, source] of Object.entries(generated)) {
    const at = of.get(file) ?? file;
    if (!(file in committed)) lines.push(`${at}: ${file} is missing`);
    else if (committed[file] !== source)
      for (const d of file.endsWith('.json')
        ? ['its list of parts changed']
        : differences(committed[file], source))
        lines.push(`${at}: ${file}: ${d}`);
  }
  for (const file of Object.keys(committed))
    if (!(file in generated))
      lines.push(
        `${file.split('.')[0]}: ${file} is for a set that no longer has code`
      );
  return lines;
}
