/**
 * Reads the code of a set out of its spec, for every variant.
 *
 * The element a spec renders is the code a developer writes, once what only the
 * drawing needs is taken out. The set's Figma properties go where the code has
 * them: a text on the prop of its name, an icon on the prop that takes it, a
 * slot on its prop or the children. Where the element does not tell, the set's
 * `code` does (lib/kit.ts), and a property with no place is an error: the
 * snippet would leave out something the designer set.
 *
 * A tree is plain data, so that two variants can be compared:
 *
 *   { t: 'el', name, glyph?, props, children }   an element
 *   { t: 'str', v }                              a string
 *   { t: 'code', v }                             an expression as it is written
 *   { t: 'ref', v, prop, of, sample? }           a name for a value too long to show
 *   { t: 'data', v }                             an array or object of these
 *   { t: 'join', v }                             a string made of these
 *   { t: 'text' | 'number' | 'date' | 'icon' | 'slot', p, … }   a Figma property
 */
const OPEN = '\u27e6';
const CLOSE = '\u27e7';
const token = (kind, ...args) => OPEN + JSON.stringify([kind, ...args]) + CLOSE;
const TOKEN = new RegExp(`${OPEN}(.*?)${CLOSE}`);

/** What the kit sets to draw a component still, in place, or without its page. */
const DRAWN = {
  portal: false,
  lockScroll: false,
  skipLink: false,
  animation: false,
  animated: false,
};
/** A value longer than this is shown as a name, and so is a picture in place of its address. */
const LONG = 60;

const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const isEl = (n, name) => n?.t === 'el' && (!name || n.name === name);
const quote = s =>
  `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
const isDate = x => Object.prototype.toString.call(x) === '[object Date]';

/** A value as source, or null when it holds a function or an element. */
export function literal(x) {
  if (typeof x === 'string') return TOKEN.test(x) ? null : quote(x);
  if (typeof x === 'number' || typeof x === 'boolean' || x == null)
    return String(x);
  if (isDate(x)) {
    const time = [x.getHours(), x.getMinutes()];
    return `new Date(${[x.getFullYear(), x.getMonth(), x.getDate(), ...(time[0] || time[1] ? time : [])].join(', ')})`;
  }
  if (typeof x !== 'object' || x.$$typeof) return null;
  const list = Array.isArray(x);
  const items = [];
  for (const [k, v] of Object.entries(x)) {
    if (v === undefined) continue;
    const s = literal(v);
    if (s === null) return null;
    items.push(
      list ? s : `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : quote(k)}: ${s}`
    );
  }
  return list
    ? `[${items.join(', ')}]`
    : items.length
      ? `{ ${items.join(', ')} }`
      : '{}';
}

/** Every variant of a set, as axis to value. */
export function variants(set) {
  let all = [{}];
  for (const [axis, values] of Object.entries(set.axes ?? {}))
    all = all.flatMap(v => values.map(x => ({ ...v, [axis]: String(x) })));
  return all;
}

/** Every combination of the booleans on and off. */
const switches = names =>
  names.reduce(
    (all, n) => all.flatMap(o => [false, true].map(x => ({ ...o, [n]: x }))),
    [{}]
  );

export class Reader {
  /** `lib` is what library.mjs knows about the packages. */
  constructor(lib, component) {
    this.lib = lib;
    this.component = component;
  }

  /**
   * The code of a set: `{ reason }` when it has none, else its `cases`, one tree
   * for each variant and switch, and the `switches` that change the code.
   */
  read(set) {
    this.set = set;
    this.problems = new Set();
    /** The order each element's props are written in. */
    this.orders = new Map();
    if (typeof set.code === 'string') return { reason: set.code };
    const all = variants(set);
    const shows = Object.keys(set.show ?? {});
    const own = new Set();
    const read = new Set();
    if (set.code)
      for (const on of [false, true])
        for (const v of all) {
          const r = this.#call(set, v, () => on, own, read);
          // an element says everything itself
          if (r?.$$typeof || Array.isArray(r) || typeof r === 'string')
            this.whole = true;
        }
    const whole = set.code && this.whole;
    this.whole = false;
    const names = shows.filter(n => read.has(n) || (!whole && !own.has(n)));
    const cases = [];
    for (const v of all)
      for (const on of switches(names)) {
        const tree = this.#tree(set, v, n => on[n] ?? false, own, whole);
        if (!tree) break;
        cases.push({ env: { ...v, ...on }, tree });
      }
    const placed = new Set(own);
    for (const { tree } of cases)
      walk(tree, n => {
        if (n.glyph) placed.add(n.glyph);
        if (n.p) placed.add(n.p);
      });
    for (const kind of ['text', 'swap', 'slots'])
      for (const n of Object.keys(set[kind] ?? {}))
        if (!placed.has(n))
          this.#problem(
            `no code shows the ${{ text: 'text', swap: 'icon', slots: 'slot' }[kind]} "${n}"`
          );
    if (whole)
      for (const n of shows)
        if (!read.has(n) && !own.has(n))
          this.#problem(`the code does not say what "${n}" turns on`);
    return {
      cases,
      switches: names,
      orders: this.orders,
      problems: [...this.problems],
    };
  }

  #problem(text) {
    this.problems.add(text);
  }

  /** Calls the spec's `code`, noting the properties it uses. */
  #call(set, v, on, own, read) {
    const uses =
      make =>
      (name, ...rest) => {
        own?.add(name);
        return make(name, ...rest);
      };
    return set.code(v, {
      text: uses((n, unless) => token('text', n, unless)),
      number: uses((n, unless) => token('number', n, unless)),
      date: uses((n, list) => token('date', n, list)),
      icon: uses((n, unless) => token('icon', n, unless)),
      slot: uses(n => token('slot', n)),
      parts: uses(n => token('slot', n, true)),
      none: (...names) => (names.forEach(n => own?.add(n)), {}),
      on: n => {
        own?.add(n);
        read?.add(n);
        if (!(n in (set.show ?? {})))
          this.#problem(
            `the code asks for "${n}", which is no boolean property`
          );
        return on(n);
      },
    });
  }

  /** The code of one variant. */
  #tree(set, v, on, own, whole) {
    const extra = set.code ? this.#call(set, v, on) : undefined;
    if (whole) {
      const list = this.#children(extra).filter(Boolean);
      if (list.length !== 1 || !isEl(list[0])) {
        this.#problem('the code is not one element');
        return null;
      }
      return this.#tidy(list[0]);
    }
    const drawn = this.#find(set.render(v), set.of);
    if (!drawn) {
      this.#problem(
        set.of
          ? 'render does not show the element it stands for'
          : 'render does not start with a component'
      );
      return null;
    }
    const root = this.#element(drawn);
    if (!isEl(root)) {
      this.#problem('it is drawn with a component of the spec itself');
      return null;
    }
    this.#place(root, set, on, own);
    this.#order(
      root.name,
      Object.keys(extra ?? {}).filter(k => k !== 'children')
    );
    for (const [name, x] of Object.entries(extra ?? {}))
      if (name === 'children') root.children = this.#children(x);
      else if (x === undefined) delete root.props[name];
      else root.props[name] = this.#value(x, name, root.name);
    return this.#tidy(root);
  }

  /** The element of a set in what its spec renders. */
  #find(x, of) {
    if (!x || typeof x !== 'object') return null;
    if (Array.isArray(x)) {
      for (const y of x) {
        const r = this.#find(y, of);
        if (r) return r;
      }
      return null;
    }
    if (!x.$$typeof) return null;
    if (of ? x.type === of : this.lib.name(x.type, this.component)) return x;
    const inside = this.#find(x.props?.children, of);
    if (inside) return inside;
    const local = this.#expand(x);
    if (local !== undefined) return this.#find(local, of);
    for (const [k, y] of Object.entries(x.props ?? {}))
      if (k !== 'children') {
        const r = this.#find(y, of);
        if (r) return r;
      }
    return null;
  }

  /** What a component of the spec itself renders. */
  #expand(x) {
    if (typeof x.type !== 'function' || this.lib.name(x.type, this.component))
      return undefined;
    const { error } = console;
    console.error = () => {}; // React says at length what the catch is for
    try {
      return x.type(x.props) ?? null;
    } catch {
      return undefined; // it uses hooks, so only React can call it
    } finally {
      console.error = error;
    }
  }

  /** An element's children. One that is off leaves a hole, so the others keep their place. */
  #children(x) {
    const nothing = y =>
      y === null || y === undefined || typeof y === 'boolean';
    if (nothing(x)) return [];
    if (Array.isArray(x))
      return x.flatMap(y => (nothing(y) ? [null] : this.#children(y)));
    if (typeof x === 'string') return [this.#string(x)];
    if (typeof x === 'number') return [{ t: 'str', v: String(x) }];
    if (typeof x === 'function') {
      const name = x.name || 'children';
      return [{ t: 'ref', v: name, prop: 'children' }];
    }
    if (x.type === this.lib.Fragment) return this.#children(x.props.children);
    const el = this.#element(x);
    return Array.isArray(el) ? el : [el];
  }

  #string(x) {
    const m = TOKEN.exec(x);
    if (!m) return { t: 'str', v: x };
    if (m[0] !== x)
      return {
        t: 'join',
        v: x
          .split(new RegExp(`(${OPEN}.*?${CLOSE})`))
          .filter(Boolean)
          .map(part => this.#string(part)),
      };
    const [t, p, more] = JSON.parse(m[1]);
    if (t === 'date') return { t, p, ...(more && { list: true }) };
    if (t === 'slot') return { t, p, ...(more && { inline: true }) };
    return { t, p, ...((more ?? null) !== null && { unless: more }) };
  }

  #element(x) {
    const host = typeof x.type === 'string';
    const name = host ? x.type : this.lib.name(x.type, this.component);
    if (!name) {
      const local = this.#expand(x);
      if (local === undefined) {
        this.#problem(
          `cannot read <${x.type?.displayName ?? x.type?.name ?? '?'}>`
        );
        return { t: 'str', v: '' };
      }
      return this.#children(local);
    }
    const { children, ...rest } = x.props;
    this.#order(name, Object.keys(rest));
    const props = {};
    for (const [k, v] of Object.entries(rest)) {
      if (v === undefined || v === null) continue;
      if (k === 'style' || k === 'ref' || k.startsWith('data-')) continue;
      if (k === 'className' && /\bkit-|^kit\b/.test(v)) continue;
      if (k in DRAWN && DRAWN[k] === v) continue;
      if (k === 'aria-label' && !this.lib.needs(name, k)) continue;
      props[k] = this.#value(v, k, name);
    }
    const el = { t: 'el', name, props, children: this.#children(children) };
    if (/(^|\.)Icon$/.test(name) && props.name?.t === 'icon') {
      el.glyph = props.name.p;
      delete props.name;
      delete props.variant;
    }
    return el;
  }

  /** Notes the order of an element's props: a new one goes behind the one before it. */
  #order(name, keys) {
    const all = this.orders.get(name) ?? [];
    let at = 0;
    for (const k of keys) {
      const i = all.indexOf(k);
      if (i < 0) all.splice(at++, 0, k);
      else at = i + 1;
    }
    this.orders.set(name, all);
  }

  #value(x, prop, of) {
    if (typeof x === 'string' && !x.startsWith('data:')) {
      const text = this.#string(x);
      return text.t === 'icon' ? this.#named(text, prop, of) : text;
    }
    if (typeof x === 'function' || typeof x === 'string')
      return {
        t: 'ref',
        v: prop.replace(/^on(?=[A-Z])/, 'handle'),
        prop,
        of,
      };
    if (x?.$$typeof) {
      const list = this.#children(x).filter(Boolean);
      return list.length === 1 ? list[0] : { t: 'group', v: list };
    }
    const source = literal(x);
    if (source !== null)
      return source.length > LONG
        ? { t: 'ref', v: prop, prop, of, sample: source }
        : { t: 'code', v: source };
    // a function or an element inside: short when a property is in it
    const data = this.#data(x, prop, of);
    let has = false;
    walk(data, n => (has ||= !!(n.p || n.glyph)));
    return has ? data : { t: 'ref', v: prop, prop, of };
  }

  /** An icon on a prop by its name, or as an element where the prop takes one and the icon is not a solid one. */
  #named(icon, prop, of) {
    const either = /ReactNode/.test(this.lib.prop(of, prop)?.type);
    return { ...icon, ...(either && { either }) };
  }

  #data(x, prop, of) {
    if (x && typeof x === 'object' && !x.$$typeof && !isDate(x)) {
      if (Array.isArray(x))
        // one that is off leaves a hole, as with children
        return {
          t: 'data',
          v: x.map(y =>
            (y ?? false) === false ? undefined : this.#data(y, prop, of)
          ),
        };
      return {
        t: 'data',
        v: Object.fromEntries(
          Object.entries(x)
            .filter(([, y]) => y !== undefined)
            .map(([k, y]) => [k, this.#data(y, k, of)])
        ),
      };
    }
    return this.#value(x, prop, of);
  }

  /** Puts the set's Figma properties into the element it renders. */
  #place(root, set, on, own) {
    const open = kind => Object.keys(set[kind] ?? {}).filter(n => !own.has(n));
    const off = new Map(); // what a boolean takes out when it is off
    const swaps = open('swap');
    const icons = [];
    each(root, (n, put) => {
      if (isEl(n, 'Icon') && n.props.name?.t === 'str') icons.push([n, put]);
    });
    const late = [];
    for (const swap of swaps) {
      const want = norm(swap);
      const key = Object.keys(root.props).find(k =>
        [want, want + 'name', want.replace(/name$/, '')].includes(norm(k))
      );
      if (root.name === 'Icon' && key === 'name') {
        root.glyph = swap;
        delete root.props.name;
        delete root.props.variant;
      } else if (key && isEl(root.props[key], 'Icon')) {
        const el = root.props[key];
        el.glyph = swap;
        delete el.props.name;
        delete el.props.variant;
        off.set(want, () => delete root.props[key]);
      } else if (key && root.props[key].t === 'str') {
        root.props[key] = this.#named({ t: 'icon', p: swap }, key, root.name);
        off.set(want, () => delete root.props[key]);
      } else late.push(swap);
    }
    const left = icons.filter(([n]) => !n.glyph && n.props.name);
    if (late.length && late.length === left.length)
      late.forEach((swap, i) => {
        const [el, put] = left[i];
        el.glyph = swap;
        delete el.props.name;
        delete el.props.variant;
        off.set(norm(swap), () => put(null));
      });

    for (const slot of open('slots')) {
      if (slot === 'children') {
        root.children = root.children.filter(Boolean);
        const [first, ...others] = root.children;
        if (
          !others.length &&
          first?.children?.length > 1 &&
          first.name?.startsWith(root.name + '.')
        ) {
          this.#problem(`the children are in a ${first.name}: say so`);
          continue;
        }
        const inline =
          root.children.length > 0 &&
          root.children.every(n => isEl(n) && this.lib.isPart(n.name));
        root.children = [{ t: 'slot', p: slot, ...(inline && { inline }) }];
      } else if (root.props[slot]) root.props[slot] = { t: 'slot', p: slot };
      else continue;
      off.set(norm(slot), () =>
        slot === 'children' ? (root.children = []) : delete root.props[slot]
      );
    }

    for (const text of open('text')) {
      const was = root.props[text];
      if (was?.t === 'str' || was?.t === 'code') {
        const number = was.t === 'code';
        root.props[text] = { t: number ? 'number' : 'text', p: text };
        off.set(norm(text), () => delete root.props[text]);
      } else if (text === 'children') {
        const found = [];
        root.children.forEach((_, i) =>
          each(root, (n, put) => n.t === 'str' && found.push(put), i)
        );
        if (found.length !== 1) continue;
        found[0]({ t: 'text', p: text });
        off.set('children', () => (root.children = []));
      }
    }

    for (const show of open('show')) {
      const want = norm(show);
      const part = want.replace(/^(has|show)/, '');
      const prop = this.lib.prop(root.name, show);
      if (off.has(want)) {
        if (!on(show)) off.get(want)();
      } else if (prop?.type === 'boolean') {
        root.props[show] = { t: 'code', v: String(on(show)) };
      } else if (off.has(part)) {
        if (!on(show)) off.get(part)();
      } else {
        const key = Object.keys(root.props).find(k =>
          [want, part].includes(norm(k))
        );
        if (key) {
          if (!on(show)) delete root.props[key];
        } else this.#problem(`the code does not say what "${show}" turns on`);
      }
    }
  }

  /** Takes out what a developer would not write: wrappers, and props at their default. */
  #tidy(root) {
    each(root, n => {
      if (!isEl(n)) return;
      const only = () => n.children.filter(Boolean);
      while (
        only().length === 1 &&
        isEl(only()[0]) &&
        /^(span|div)$/.test(only()[0].name) &&
        !Object.keys(only()[0].props).length
      )
        n.children = spread(n.children, only()[0]);
      for (const [k, v] of Object.entries(n.props)) {
        const prop = this.lib.prop(n.name, k);
        if (this.lib.isPart(n.name) && !prop && !/^(aria-|href$|id$)/.test(k))
          if (!this.lib.takes(n.name, k))
            this.#problem(`${n.name} has no prop "${k}"`);
        if (v.t !== 'str' && v.t !== 'code') continue;
        const source = v.t === 'str' ? quote(v.v) : v.v;
        let initial = this.lib.initial(prop);
        const other = this.lib.prop(n.name, initial); // the default is another prop's value
        if (other)
          initial = n.props[initial]?.v ?? this.lib.initial(other) ?? 'false';
        if (
          source === initial ||
          source === '{}' ||
          (source === 'false' && initial === undefined) ||
          (source === "'normal'" && /size$/i.test(k) && initial === undefined)
        )
          delete n.props[k];
        else if (v.t === 'str' && prop && !this.lib.allows(prop, v.v))
          this.#problem(`"${v.v}" is no value of ${n.name}'s ${k}`);
      }
    });
    return root;
  }
}

/** The children with a wrapper's own in its place. One child keeps its position, so variants still line up. */
function spread(children, wrapper) {
  return wrapper.children.length === 1
    ? children.map(c => (c === wrapper ? wrapper.children[0] : c))
    : wrapper.children;
}

/** Every node of a tree, parents first. `put` replaces the one visited. */
function each(root, visit, only) {
  const go = (n, put) => {
    if (!n) return;
    visit(n, put);
    if (n.t === 'el') {
      for (const k of Object.keys(n.props))
        go(n.props[k], x => (x ? (n.props[k] = x) : delete n.props[k]));
      n.children.forEach((c, i) => go(c, x => (n.children[i] = x)));
    } else if (['group', 'data', 'join'].includes(n.t))
      for (const k of Object.keys(n.v)) go(n.v[k], x => (n.v[k] = x));
  };
  if (only === undefined) go(root, () => {});
  else go(root.children[only], x => (root.children[only] = x));
}
export const walk = (root, visit) => each(root, n => visit(n));
