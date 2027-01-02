// The difference between two payloads when only variables changed: which layer takes which variable now. runtime/links.js puts it
// on the layers that are there already, so nothing is drawn again. What differs in any other way is left to runtime/build.js.
const ORDER = n => [
  ...n.kids.filter(k => k.back),
  ...n.kids.filter(k => !k.back),
];
const FREE = new Set([
  'bg',
  'st',
  'st2',
  'fx',
  'fxs',
  'ol',
  'tv',
  'g',
  'c',
  'ink',
  'inks',
  'oc',
  'gr',
  'kids',
  'sl',
  'alt',
]);
const soft = n =>
  !!n.ol &&
  n.ol.o > -0.5 &&
  typeof n.ol.c === 'number' &&
  (n.bg !== undefined || !!n.gr) &&
  ((!!n.cl && n.ol.o < 0.5) ||
    !!n.fx?.some(f => f.t !== 'I' && !f.b && f.s > 0 && f.s >= n.ol.o - 0.5)); // as in build.js

/** With `copies` it lists the colors every copy of a component has of its own instead, to check them or to set them. */
export function links(P, Q, { copies } = {}) {
  const vars = [],
    dims = [],
    at = (list, n) => {
      const i = list.indexOf(n);
      return i < 0 ? list.push(n) - 1 : i;
    };
  const color = (X, i) => (typeof i === 'number' && i >= 0 ? X.vars[i] : null),
    dim = (X, t) =>
      t === undefined || t === null
        ? null
        : Array.isArray(t)
          ? t.map(x => dim(X, x))
          : t < 0
            ? -1
            : X.dims[t];
  const put = t =>
    t === null || t === undefined
      ? null
      : Array.isArray(t)
        ? t.map(put)
        : t === -1
          ? -1
          : at(dims, t);
  class Draw extends Error {}
  const draw = why => {
    throw new Draw(why);
  };
  /** The effects build.js gives a layer, with names. */
  const effects = (X, n) => {
    const solid = n.k === 't' || n.bg !== undefined || n.gr,
      e = (n.fx ?? [])
        .filter(f => solid || f.s === 0 || f.t === 'I')
        .map(f => ({
          ...f,
          c: color(X, f.c),
          tv: Object.fromEntries(
            Object.entries(f.tv ?? {}).map(([k, t]) => [k, dim(X, t)])
          ),
        }));
    if (soft(n))
      e.push({
        t: 'D',
        x: 0,
        y: 0,
        b: 0,
        s: n.ol.o + n.ol.w,
        c: color(X, n.ol.c),
        tv: n.ol.tv?.[1] >= 0 ? { s: dim(X, n.ol.tv[1]) } : {},
      });
    return n.fxs ? [] : e;
  };
  const rings = (X, n) => [
    ...(n.fx && n.bg === undefined && !n.gr
      ? n.fx
          .filter(f => f.s && f.t !== 'I')
          .map(f => [0, f.s, color(X, f.c), dim(X, f.tv?.s)])
      : []),
    ...(n.ol && !soft(n)
      ? [[n.ol.o, n.ol.w, color(X, n.ol.c), dim(X, n.ol.tv?.[0])]]
      : []),
  ];
  const rest = (X, n) =>
    JSON.stringify(
      Object.fromEntries(Object.entries(n).filter(([k]) => !FREE.has(k)))
    );
  function node(a, b, path, op) {
    if (!b || a.k !== b.k || rest(P, a) !== rest(Q, b))
      draw(`${a.n}: another shape`);
    if (a.fxs !== b.fxs || !a.alt !== !b.alt) draw(`${a.n}: another shadow`);
    if (a.alt) {
      const s = JSON.stringify(a.alt, (k, v) => v),
        t = JSON.stringify(b.alt);
      if (names(P, a.alt) !== names(Q, b.alt)) draw(`${a.n}: the dark version`);
      void s;
      void t;
    }
    const c = new Map(),
      swap = (x, y) => {
        if (x === y) return;
        if (!x || !y) draw(`${a.n}: a color more or less`);
        if (c.has(y) && c.get(y) !== x) draw(`${a.n}: one color becomes two`);
        c.set(y, x);
      },
      o = {};
    const emit = (p, q, extra = {}) => {
      const m = { p, n: q, ...extra };
      if (c.size) m.c = [...c].map(([y, x]) => [at(vars, y), at(vars, x)]);
      if (Object.keys(m).length > 2 + ('d' in m ? 1 : 0)) op(m);
      c.clear();
    };
    if (a.k === 'k') {
      const A = a.oc ?? [],
        B = b.oc ?? [];
      if (copies) {
        const own = A.filter(([, i]) => color(P, i));
        if (own.length)
          op({
            p: path,
            n: a.n,
            oc: own.map(([k, i]) => [k, at(vars, color(P, i))]),
          });
      }
      if (A.length !== B.length || A.some(([k], i) => k !== B[i][0]))
        draw(`${a.n}: other colors inside`);
      A.forEach(([, i], j) => swap(color(P, i), color(Q, B[j][1])));
      emit(path, a.n, { d: 2 });
      for (const [k, t] of Object.entries(a.sl ?? {})) {
        const u = b.sl?.[k];
        if (!u) draw(`${a.n}: another slot`);
        const many = [];
        node(t, u, [...path, [k, t.n]], m => many.push(m));
        if (many.length && t.kids?.length === 1 && t.kids[0].n === t.n)
          draw(`${a.n}: a slot with one name twice`);
        many.forEach(op);
      }
      return;
    }
    if (a.k === 'i') {
      swap(color(P, a.c), color(Q, b.c));
      return emit(path, a.n, { d: 1 });
    }
    if (a.k === 'v') {
      swap(color(P, a.ink), color(Q, b.ink));
      const A = a.inks ?? [],
        B = b.inks ?? [];
      if (A.length !== B.length) draw(`${a.n}: other inks`);
      A.forEach((x, i) => swap(color(P, x[2]), color(Q, B[i][2])));
      return emit(path, a.n, { d: 1 });
    }
    if (a.k === 't') {
      if (a.g.length !== b.g.length) draw(`${a.n}: other words`);
      a.g.forEach(([len, s], i) => {
        const [l2, t] = b.g[i],
          bare = ({ c: _c, dc: _d, ...x }) => JSON.stringify(x);
        if (len !== l2 || bare(s) !== bare(t)) draw(`${a.n}: other words`);
        swap(color(P, s.c), color(Q, t.c));
        if (color(P, s.dc) !== color(Q, t.dc))
          draw(`${a.n}: the color of a line under words`);
      });
    } else {
      swap(color(P, a.bg), color(Q, b.bg));
      const g = (X, n) =>
        (n.gr ?? []).flatMap(g =>
          g.s.map(([, i]) => (typeof i === 'string' ? i : color(X, i)))
        );
      const ga = g(P, a),
        gb = g(Q, b);
      if (ga.length !== gb.length) draw(`${a.n}: another gradient`);
      ga.forEach((x, i) => {
        if (x !== gb[i]) {
          if (!/^Sem/.test(x ?? '') || !/^Sem/.test(gb[i] ?? ''))
            draw(`${a.n}: another gradient`);
          swap(x, gb[i]);
        }
      });
      if (a.st && b.st) {
        const s = ({ c: _c, ...x }) => JSON.stringify(x);
        if (s(a.st) !== s(b.st)) draw(`${a.n}: another line`);
        swap(color(P, a.st.c), color(Q, b.st.c));
      } else if (a.st && a.st.w === 0) o.st = at(vars, color(P, a.st.c));
      else if (a.st || b.st) draw(`${a.n}: a line more or less`);
      const ta = { r: dim(P, a.tv?.r), w: a.st ? dim(P, a.tv?.w) : null },
        tb = { r: dim(Q, b.tv?.r), w: b.st ? dim(Q, b.tv?.w) : null };
      for (const k of ['r', 'w'])
        if (JSON.stringify(ta[k]) !== JSON.stringify(tb[k]))
          o[k] =
            ta[k] === null
              ? draw(`${a.n}: a size without its variable`)
              : put(ta[k]);
    }
    const ea = effects(P, a),
      eb = effects(Q, b);
    if (JSON.stringify(ea) !== JSON.stringify(eb))
      o.fx = ea.map(f => ({
        ...f,
        c: at(vars, f.c),
        tv: Object.fromEntries(
          Object.entries(f.tv).map(([k, t]) => [k, at(dims, t)])
        ),
      }));
    emit(path, a.n, o);
    if (a.k !== 'f') return;
    const A = ORDER(a),
      B = ORDER(b);
    if (A.length !== B.length) draw(`${a.n}: other parts`);
    const more = A.length;
    if (a.st2) {
      if (!b.st2) draw(`${a.n}: another line`);
      swap(color(P, a.st2.c), color(Q, b.st2.c));
      emit([...path, more], 'border');
    }
    const ra = rings(P, a),
      rb = rings(Q, b);
    if (ra.length !== rb.length) draw(`${a.n}: a ring more or less`);
    ra.forEach((r, i) => {
      const s = rb[i];
      if (r[0] !== s[0] || r[1] !== s[1]) draw(`${a.n}: another ring`);
      swap(r[2], s[2]);
      emit(
        [...path, more + (a.st2 ? 1 : 0) + i],
        'focus-ring',
        JSON.stringify(r[3]) !== JSON.stringify(s[3])
          ? { w: put(r[3] ?? -1) }
          : {}
      );
    });
    A.forEach((k, i) => node(k, B[i], [...path, i], op));
  }
  /** A tree as text, with the names of its variables. */
  const names = (X, n) =>
    JSON.stringify(n, function (k, v) {
      return ['bg', 'c', 'ink', 'dc'].includes(k) && typeof v === 'number'
        ? color(X, v)
        : k === 'tv'
          ? (dim(X, v) ?? v)
          : k === 'oc'
            ? v.map(([q, i]) => [q, color(X, i)])
            : k === 'inks'
              ? v.map(([h, r, i]) => [h, r, color(X, i)])
              : v;
    });
  const out = { component: P.component, sets: [], frames: [], vars, dims },
    left = [],
    take = (a, b, where) => {
      const ops = [];
      try {
        if (!b) draw('new');
        node(a, b, [], m => ops.push(m));
        return ops;
      } catch (e) {
        if (!(e instanceof Draw)) throw e;
        left.push(`${where}: ${e.message}`);
        return null;
      }
    };
  const group = list => {
    const m = new Map();
    list.forEach((ops, i) =>
      ops?.forEach(o => {
        const k = JSON.stringify(o);
        (m.get(k) ?? m.set(k, { o, v: [] }).get(k)).v.push(i);
      })
    );
    return [...m.values()].map(({ o, v }) =>
      v.length === list.length ? o : { ...o, v }
    );
  };
  P.sets.forEach((s, i) => {
    const q = Q.sets.find(x => x.name === s.name),
      ops = s.variants.map(v =>
        take(
          v.t,
          q?.variants.find(x => x.v === v.v)?.t,
          `${i} ${s.name} ${v.v}`
        )
      ),
      g = group(ops);
    // what links.js has no way to change
    for (const v of q?.variants ?? [])
      if (!s.variants.some(x => x.v === v.v))
        left.push(`${i} ${s.name} ${v.v}: gone`);
    const head = x => JSON.stringify({ ...x, variants: 0 });
    if (q && head(s) !== head(q))
      left.push(`${i} ${s.name}: other properties or words about it`);
    if (g.length)
      out.sets.push({
        id: P.ids[s.name],
        name: s.name,
        vs: s.variants.map(v => v.v),
        ops: g,
      });
  });
  for (const q of Q.sets)
    if (!P.sets.some(s => s.name === q.name)) left.push(`${q.name}: gone`);
  P.frames.forEach((f, i) => {
    if (!f.t) return;
    const g = take(f.t, Q.frames[i]?.t, `f${i} ${f.name}`);
    if (g?.length)
      out.frames.push({
        name: f.name,
        ops: g,
        ...(P.frames.some(x => x.from === i)
          ? { also: P.frames.filter(x => x.from === i).map(x => x.name) }
          : {}),
      });
  });
  return { out, left };
}
