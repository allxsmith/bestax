/**
 * Writes a set's template: one expression that gives the code of every variant.
 *
 * It starts from the code of all of them (tree.mjs) and looks, at each place in
 * the element, for the fewest properties that decide what stands there. A prop
 * that follows one axis becomes a map of that axis's values, one that follows a
 * boolean a condition, and a part that is the same everywhere is written once.
 */
import { walk } from './tree.mjs';

const ID = /^[A-Za-z_$][\w$]*$/;
const quote = s =>
  `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
const key = s => (ID.test(s) ? s : quote(s));
const camel = s =>
  s
    .replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ?? '').toUpperCase())
    .replace(/^(\d)/, '_$1')
    .replace(/^./, c => c.toLowerCase());
const hash = x => (x === undefined ? '' : JSON.stringify(x));
/** Words a template's own variables must not take. */
const TAKEN = ['instance', 'figma', 'default', 'code', 'from', 'jsx', 'slot'];

/** The smallest groups of keys that decide a value. */
function decidedBy(keys, rows) {
  const decides = some => {
    const seen = new Map();
    return rows.every(([env, h]) => {
      const k = some.map(x => env[x]).join('\u0000');
      if (!seen.has(k)) seen.set(k, h);
      return seen.get(k) === h;
    });
  };
  for (let size = 0; size <= keys.length; size++) {
    const pick = (start, some) => {
      if (some.length === size) return decides(some) ? some : null;
      for (let i = start; i < keys.length; i++) {
        const r = pick(i + 1, [...some, keys[i]]);
        if (r) return r;
      }
      return null;
    };
    const r = pick(0, []);
    if (r) return r;
  }
  return keys;
}

class Writer {
  constructor(set, switches, orders) {
    this.orders = orders;
    this.axes = set.axes ?? {};
    this.keys = [...switches, ...Object.keys(this.axes)];
    this.switches = new Set(switches);
    /** Lines that read a property into a variable, by what they read. */
    this.reads = new Map();
    this.used = new Set();
    this.helpers = new Set(['code', 'from']);
  }

  #isBoolean(k) {
    if (this.switches.has(k)) return true;
    const v = this.axes[k].map(String);
    return v.length === 2 && v.includes('true') && v.includes('false');
  }

  /** A property in a variable. */
  #variable(kind, p, source) {
    const id = `${kind}:${p}`;
    if (!this.reads.has(id)) {
      const names = new Set([...this.reads.values()].map(r => r.name));
      let name = camel(p);
      if (TAKEN.includes(name) || names.has(name) || this.#clash(kind, name))
        name += { axis: 'Axis', text: 'Text', icon: 'Glyph' }[kind];
      this.reads.set(id, { name, source });
    }
    return this.reads.get(id).name;
  }

  /** An axis keeps its name, and a text of the same name steps aside. */
  #clash(kind, name) {
    return kind !== 'axis' && this.keys.some(k => camel(k) === name);
  }

  #axis(k) {
    this.used.add(k);
    return this.#variable(
      'axis',
      k,
      this.#isBoolean(k)
        ? `instance.getBoolean(${quote(k)})`
        : `instance.getEnum(${quote(k)}, { ${this.axes[k].map(v => `${key(String(v))}: ${quote(String(v))}`).join(', ')} })`
    );
  }

  #help(name) {
    this.helpers.add(name);
    return name;
  }

  /** One node as source. */
  #node(n) {
    switch (n.t) {
      case 'str':
        return n.v === '' ? `${this.#help('raw')}("''")` : quote(n.v);
      case 'code':
        if (n.v === 'true' || /^-?\d+(\.\d+)?$/.test(n.v)) return n.v;
        return `${this.#help('raw')}(${quote(n.v)})`;
      case 'ref':
        return `${this.#help('raw')}(${quote(n.v)})`;
      case 'text':
      case 'number': {
        const text = this.#variable(
          'text',
          n.p,
          `instance.getString(${quote(n.p)})`
        );
        const value =
          n.t === 'text' ? text : `${this.#help('number')}(${text})`;
        return n.unless === undefined
          ? value
          : `${text} !== ${quote(String(n.unless))} && ${value}`;
      }
      case 'date':
        return `${this.#help('date')}(${this.#variable('text', n.p, `instance.getString(${quote(n.p)})`)}${n.list ? ', true' : ''})`;
      case 'icon': {
        const icon = this.#icon(n.p);
        const value = n.either
          ? `${this.#help('short')}(${icon})`
          : `${icon}.name`;
        return n.unless === undefined
          ? value
          : `${icon}.name !== ${quote(n.unless)} && ${value}`;
      }
      case 'slot':
        return `${this.#help(n.inline ? 'parts' : 'slot')}(instance, ${quote(n.p)})`;
      case 'group':
        return `${this.#help('jsx')}('', {}, [${n.v.map(c => this.#node(c)).join(', ')}])`;
      case 'join':
        return `[${n.v.map(c => this.#node(c)).join(', ')}].join('')`;
      case 'data':
        return this.#data(
          Array.isArray(n.v),
          Object.entries(n.v).map(([k, v]) => [k, v && this.#node(v)])
        );
      case 'el':
        return this.#element(
          n.name,
          n.glyph,
          Object.entries(n.props).map(([k, v]) => [k, this.#node(v)]),
          n.children.filter(Boolean).map(c => this.#node(c))
        );
      default:
        throw new Error(`no code for ${n.t}`);
    }
  }

  #data(list, entries) {
    return list
      ? `[${entries.map(([, v]) => v ?? 'undefined').join(', ')}]`
      : `{ ${entries
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => `${key(k)}: ${v}`)
          .join(', ')} }`;
  }

  #icon(p) {
    return this.#variable(
      'icon',
      p,
      `${this.#help('glyph')}(instance, ${quote(p)})`
    );
  }

  #element(name, glyph, props, children) {
    const attrs = props.map(([k, v]) => (k === v ? k : `${key(k)}: ${v}`));
    const icon = glyph && this.#icon(glyph);
    const args = [quote(name)];
    if (icon && !attrs.length) args.push(icon);
    else if (attrs.length || children.length)
      args.push(
        `{ ${[icon && `...${icon}`, ...attrs].filter(Boolean).join(', ')} }`
      );
    if (children.length) args.push(`[${children.join(', ')}]`);
    return `${this.#help('jsx')}(${args.join(', ')})`;
  }

  /** What stands in one place over all cases, as an expression. */
  write(rows) {
    const e = this.#expression(rows);
    return e === undefined ? undefined : this.#source(e);
  }

  /**
   * An expression: source text, undefined for nothing, or a choice
   * `{ when, yes, no }` between two of them.
   */
  #expression(rows) {
    const first = hash(rows[0][1]);
    if (rows.every(r => hash(r[1]) === first))
      return rows[0][1] === undefined || rows[0][1] === null
        ? undefined
        : this.#node(rows[0][1]);
    // the same element everywhere: go into it
    const shape = n =>
      !n
        ? ''
        : n.t === 'el'
          ? `el ${n.name} ${n.glyph ?? ''}`
          : n.t === 'data'
            ? `data ${Array.isArray(n.v)}`
            : hash(n);
    const shapes = new Set(rows.map(r => shape(r[1])));
    if (shapes.size === 1)
      return rows[0][1].t === 'data'
        ? this.#insideData(rows)
        : this.#inside(rows);
    const by = decidedBy(
      this.keys,
      rows.map(([env, n]) => [env, shape(n)])
    );
    return this.#choose(by, rows, shape);
  }

  /** An element with props or children that differ. */
  #inside(rows) {
    const nodes = rows.map(r => r[1]);
    const names = [];
    for (const n of nodes)
      for (const k of Object.keys(n.props))
        if (!names.includes(k)) names.push(k);
    const order = this.orders.get(nodes[0].name) ?? [];
    names.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    const props = names.map(k => [
      k,
      this.write(rows.map(([env, n]) => [env, n.props[k]])),
    ]);
    const lengths = new Set(nodes.map(n => n.children.length).filter(Boolean));
    let children = [];
    if (lengths.size === 1)
      children = Array.from({ length: [...lengths][0] }, (_, i) =>
        this.write(rows.map(([env, n]) => [env, n.children[i] ?? undefined]))
      ).filter(c => c !== undefined);
    else if (lengths.size > 1)
      children = [
        this.write(
          rows.map(([env, n]) => [
            env,
            n.children.some(Boolean)
              ? { t: 'group', v: n.children.filter(Boolean) }
              : undefined,
          ])
        ),
      ];
    return this.#element(nodes[0].name, nodes[0].glyph, props, children);
  }

  /** An array or object with values that differ. */
  #insideData(rows) {
    const keys = [
      ...new Set(
        rows
          .map(([, n]) => Object.keys(n.v))
          .sort((a, b) => b.length - a.length)
          .flat()
      ),
    ];
    return this.#data(
      Array.isArray(rows[0][1].v),
      keys.map(k => [k, this.write(rows.map(([env, n]) => [env, n.v[k]]))])
    );
  }

  #choose(by, rows, shape) {
    // the property that leaves the fewest different cases goes first
    const groups = k => {
      const all = new Map();
      for (const r of rows) {
        const v = String(r[0][k]);
        all.set(v, [...(all.get(v) ?? []), r]);
      }
      const same = new Map(); // what happens for a value, to the values
      for (const [v, rs] of all) {
        const rest = by.filter(x => x !== k);
        const h = [
          ...new Set(
            rs.map(([env, n]) => rest.map(x => env[x]).join() + shape(n))
          ),
        ]
          .sort()
          .join('\n');
        const g = same.get(h) ?? { values: [], rows: [] };
        g.values.push(v);
        g.rows.push(...rs);
        same.set(h, g);
      }
      return [...same.values()];
    };
    const ranked = by
      .map(k => ({ k, groups: groups(k) }))
      .sort((a, b) => a.groups.length - b.groups.length);
    const { k, groups: parts } = ranked[0];
    const inner = parts.map(g => ({
      values: g.values,
      e: this.#expression(g.rows),
    }));
    if (this.#isBoolean(k)) {
      const on = inner.find(g => g.values.includes('true'));
      const off = inner.find(g => g.values.includes('false'));
      return join({ when: this.#axis(k), yes: on.e, no: off?.e });
    }
    const total = this.axes[k].length;
    const leaf = inner.every(g => typeof g.e !== 'object');
    const named = inner.every(
      g => !g.e || (g.values.length === 1 && g.e === quote(g.values[0]))
    );
    if (leaf && (inner.length > 2 || named)) {
      this.used.add(k);
      const of = new Map(inner.flatMap(g => g.values.map(v => [v, g.e])));
      return `instance.getEnum(${quote(k)}, { ${this.axes[k].map(v => `${key(String(v))}: ${of.get(String(v)) ?? 'undefined'}`).join(', ')} })`;
    }
    // one condition after the other, the part with the most values last
    inner.sort((a, b) => a.values.length - b.values.length);
    const last = inner.pop();
    const test = values => {
      const axis = this.#axis(k);
      if (values.length === 1) return `${axis} === ${quote(values[0])}`;
      const others = this.axes[k].map(String).filter(v => !values.includes(v));
      const few = values.length < total / 2 + 1;
      const list = (few ? values : others).map(quote).join(', ');
      return `${few ? '' : '!'}${this.#help('isOneOf')}(${axis}, ${list})`;
    };
    return inner.reduceRight(
      (no, g) => join({ when: test(g.values), yes: g.e, no }),
      last.e
    );
  }

  #source(e, nested) {
    if (e === undefined) return 'undefined';
    if (typeof e === 'string') return e;
    const { when, yes, no } = e;
    let s;
    if (no === undefined)
      s = yes === 'true' ? when : `${and(when)} && ${this.#source(yes, true)}`;
    else if (yes === undefined)
      s =
        no === 'true'
          ? negate(when)
          : `${and(negate(when))} && ${this.#source(no, true)}`;
    else s = `${when} ? ${this.#source(yes, true)} : ${this.#source(no, true)}`;
    return nested ? `(${s})` : s;
  }
}

const and = when => (/\|\|/.test(when) ? `(${when})` : when);
const negate = when => {
  if (/[|&]/.test(when)) return `!(${when})`;
  if (/^!isOneOf\(/.test(when)) return when.slice(1);
  return /^\w+ === /.test(when) ? when.replace('===', '!==') : `!${when}`;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Two conditions with the same outcome become one. */
function join(e) {
  if (same(e.yes, e.no)) return e.yes;
  if (e.no?.when && same(e.yes, e.no.yes))
    return { when: `${e.when} || ${e.no.when}`, yes: e.yes, no: e.no.no };
  if (e.yes?.when && same(e.no, e.yes.no))
    return {
      when: `${and(e.when)} && ${and(e.yes.when)}`,
      yes: e.yes.yes,
      no: e.no,
    };
  return e;
}

/** The components a tree uses, by the name to import. */
function imported(tree) {
  const all = new Set();
  walk(tree, n => {
    if (n.t === 'el' && /^[A-Z]/.test(n.name)) all.add(n.name.split('.')[0]);
    if (n.t === 'icon' && n.either) all.add(`short ${n.p}`);
  });
  return all;
}

/** The axes that change no code, and the values that do not, as `state=hovered`. */
function silent(set, cases) {
  const all = new Map(cases.map(c => [hash(c.env), hash(c.tree)]));
  return Object.entries(set.axes ?? {}).flatMap(([axis, values]) => {
    const [first, ...others] = values.map(String);
    const same = others.filter(v =>
      cases.every(
        ({ env, tree }) =>
          env[axis] !== first ||
          all.get(hash({ ...env, [axis]: v })) === hash(tree)
      )
    );
    return same.length === others.length
      ? [axis]
      : same.map(v => `${axis}=${v}`);
  });
}

/**
 * The source of a template, before Prettier.
 *
 * `head` is the lines above it, `id` its name for other templates.
 */
export function writeTemplate({ set, cases, switches, orders, lib, head, id }) {
  const w = new Writer(set, switches, orders);
  const example = w.write(cases.map(c => [c.env, c.tree]));
  // one line for each package, with what this variant uses of it
  const packages = new Map();
  const uses = cases.map(c => imported(c.tree));
  const names = [...new Set(uses.flatMap(u => [...u]))].sort((a, b) =>
    a.localeCompare(b)
  );
  for (const name of names) {
    const icon = name.startsWith('short ') && name.slice(6);
    const pkg = lib.packageOf.get(icon ? 'Icon' : name);
    const when = w.write(
      cases.map((c, i) => [
        c.env,
        uses[i].has(name) ? { t: 'code', v: 'true' } : undefined,
      ])
    );
    const what = icon
      ? `${when === 'true' ? '' : `${and(when)} && `}${w.reads.get(`icon:${icon}`).name}.variant && 'Icon'`
      : when === 'true'
        ? quote(name)
        : `${/\?/.test(when) ? `(${when})` : and(when)} && ${quote(name)}`;
    packages.set(pkg, [...(packages.get(pkg) ?? []), what]);
  }
  const unused = silent(set, cases);
  return [
    ...head,
    ...(unused.length ? [`// In Figma only: ${unused.join(', ')}`] : []),
    `import figma from 'figma';`,
    `import { ${[...w.helpers].sort().join(', ')} } from './jsx';`,
    '',
    `const instance = figma.selectedInstance;`,
    ...[...w.reads.values()].map(r => `const ${r.name} = ${r.source};`),
    '',
    `export default {`,
    `example: code(${example}),`,
    `imports: [${[...packages].map(([pkg, what]) => `...from(${quote(pkg)}, ${what.join(', ')})`).join(', ')}],`,
    `id: ${quote(id)},`,
    `metadata: { nestable: true },`,
    `};`,
    '',
  ].join('\n');
}
