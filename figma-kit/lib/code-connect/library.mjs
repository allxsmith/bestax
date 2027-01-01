/**
 * What the packages have: the name each component goes by in code, its props,
 * their values and their defaults. Names come from the packages' exports, the
 * rest from the MCP index (../bestax-mcp/data), which the docs are built from.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PACKAGES, ROOT, readJson } from './specs.mjs';

const DATA = join(ROOT, 'bestax-mcp/data/components');
/** Props an element takes from HTML, which the index does not list. */
const NATIVE =
  /^(aria-.+|href|id|alt|src|name|value|type|role|rows|title|tabIndex|onClick|onChange|onSubmit|placeholder|disabled|required|multiple|rel|target|dateTime|defaultValue|defaultChecked|checked|readOnly)$/;

/** Every helper prop, from the list the ESLint plugin is generated with. */
function helperProps() {
  const source = readFileSync(
    join(ROOT, 'eslint-plugin/src/generated/metadata.ts'),
    'utf8'
  );
  const list = /HELPER_PROPS[^=]*= \[([^\]]*)\]/.exec(source);
  if (!list) throw new Error('no HELPER_PROPS in the ESLint plugin');
  return new Set([...list[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
}

/** The MCP index, a component's file at a time. */
export const readDocs = () =>
  readdirSync(DATA)
    .filter(f => f.endsWith('.json'))
    .map(f => readJson(join(DATA, f)));

const isComponent = x =>
  typeof x === 'function' ||
  (typeof x === 'object' && x !== null && x.$$typeof);

export class Library {
  constructor({ packages, Fragment }, docs = readDocs()) {
    this.Fragment = Fragment;
    this.docs = new Map(docs.map(d => [d.name, d]));
    this.helpers = helperProps();
    /** path to its props, and the component page it is on. */
    this.parts = new Map();
    for (const d of docs)
      for (const p of d.parts ?? [])
        if (!this.parts.has(p.path) || d.name === p.path)
          this.parts.set(p.path, {
            page: d.name,
            props: new Map(p.props.map(x => [x.name, x])),
          });
    /** component to every name it is exported by. */
    this.names = new Map();
    this.packageOf = new Map();
    for (const name of Object.keys(PACKAGES))
      for (const [key, value] of Object.entries(packages[name])) {
        if (!/^[A-Z]/.test(key) || !isComponent(value)) continue;
        if (!this.packageOf.has(key)) this.packageOf.set(key, name);
        this.#walk(value, key);
      }
  }

  #walk(component, path) {
    const all = this.names.get(component) ?? [];
    if (all.includes(path)) return;
    this.names.set(component, [...all, path]);
    if (path.split('.').length > 3) return;
    for (const [key, value] of Object.entries(component))
      if (/^[A-Z]/.test(key) && key !== 'Provider' && isComponent(value))
        this.#walk(value, `${path}.${key}`);
  }

  /** The name to write for a component, as the page of `page` has it if it does. */
  name(component, page) {
    const all = this.names.get(component);
    if (!all) return undefined;
    const depth = s => s.split('.').length * 100 + s.length;
    const rank = s =>
      (this.parts.get(s)?.page === page ? 0 : 1e4) +
      (this.parts.has(s) ? 0 : 1e5) +
      depth(s);
    return [...all].sort((a, b) => rank(a) - rank(b))[0];
  }

  /** Whether a name is a component's or a part's, not an HTML element's. */
  isPart = name => /^[A-Z]/.test(name);

  prop = (name, prop) => this.parts.get(name)?.props.get(prop);

  /** Whether a component asks for a prop, by its type or in its words. */
  needs(name, prop) {
    const p = this.prop(name, prop);
    return !!p?.required || /\bRequired\b/.test(p?.description ?? '');
  }

  /** Whether an undocumented prop is one that every element takes. */
  takes = (name, prop) =>
    this.helpers.has(prop) || NATIVE.test(prop) || !this.parts.has(name);

  /** Whether a prop takes a text. Only a plain list of values says no. */
  allows(prop, value) {
    const all = prop.type.split(/\s*\|\s*/);
    if (!all.every(t => /^('[^']*'|\d+|boolean|number|null)$/.test(t)))
      return true;
    return all.includes(`'${value}'`);
  }

  /** The documented default of a prop as source, or undefined. */
  initial(prop) {
    const d = prop?.default;
    if (d === null || d === undefined) return undefined;
    return d.replace(/^"(.*)"$/, "'$1'");
  }
}
