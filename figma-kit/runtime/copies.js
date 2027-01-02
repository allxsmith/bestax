// use_figma: a copy of a component can take its color from where it stands, such as a word in a menu item. This looks at every
// copy a payload gives such colors, and sets those that show another variable. Payloads come from `node kit.mjs copies <Name,Name…> <url>…`.
// Set LINKS to the uploaded nodes and DRY to true to only count. What does not fit in the time budget comes back as left.
figma.skipInvisibleInstanceChildren = false;
const T0 = Date.now(),
  BUDGET = 95000,
  cols = Object.fromEntries(
    (await figma.variables.getLocalVariableCollectionsAsync()).map(c => [
      c.id,
      c.name,
    ])
  ),
  V = {},
  NAME = {};
for (const v of await figma.variables.getLocalVariablesAsync()) {
  V[cols[v.variableCollectionId] + '|' + v.name] = v;
  NAME[v.id] = v;
}
const raw = v => {
  for (let i = 0, x = v; i < 9 && x; i++) {
    const q = Object.values(x.valuesByMode)[0];
    if (q?.type !== 'VARIABLE_ALIAS') return { r: q.r, g: q.g, b: q.b };
    x = NAME[q.id];
  }
  return { r: 0.5, g: 0.5, b: 0.5 };
};
const paint = v =>
    figma.variables.setBoundVariableForPaint(
      { type: 'SOLID', color: raw(v) },
      'color',
      v
    ),
  RAW = {
    td: 'cell',
    th: 'header cell',
    span: 'text',
    p: 'paragraph',
    li: 'item',
    ul: 'list',
    a: 'link',
    div: 'box',
  },
  results = [],
  left = [],
  kinds = {},
  seen = (...k) => {
    k = k.join(' ');
    kinds[k] = (kinds[k] ?? 0) + 1;
  };
const find = (top, path) => {
  let x = top;
  for (const s of path) {
    if (typeof s === 'number') x = x?.children?.[s];
    else {
      const q = x?.findAllWithCriteria?.({ types: ['SLOT'] }).find(q => {
        if (q.name !== s[0]) return false;
        let p = q.parent;
        while (p && p.id !== x.id && p.type !== 'INSTANCE') p = p.parent;
        return p?.id === x.id;
      });
      x =
        q &&
        q.children.length === 1 &&
        (q.children[0].name === s[1] || q.children[0].name === 'content')
          ? q.children[0]
          : q;
    }
    if (!x) return null;
  }
  return x;
};
for (const pid of LINKS) {
  const [id, from] = pid.split('#'),
    pn = await figma.getNodeByIdAsync(id),
    list = JSON.parse(
      pn
        .findAllWithCriteria({ types: ['TEXT'] })
        .map(t => t.characters)
        .join('')
    );
  let [at, job] = (from ?? '0.0').split('.').map(Number);
  for (; at < list.length; at++, job = 0) {
    if (Date.now() - T0 > BUDGET) {
      left.push(`${id}#${at}.${job}`);
      break;
    }
    const P = list[at],
      miss = [];
    let n = 0,
      set = 0;
    const one = (q, f, v, where) => {
      const a = q[f];
      if (!Array.isArray(a)) {
        seen(P.component, 'several colors in one text');
        return;
      }
      if (a[0]?.boundVariables?.color?.id === v.id) return;
      seen(
        P.component,
        where,
        a[0]
          ? (NAME[a[0].boundVariables?.color?.id]?.name ?? a[0].type)
          : 'nothing',
        '->',
        v.name
      );
      set++;
      if (!DRY)
        q[f] = [
          {
            ...paint(v),
            ...(a[0]?.opacity !== undefined && a[0].opacity < 1
              ? { opacity: a[0].opacity }
              : {}),
          },
        ];
    };
    /** The color its own variant gives: the copy takes it back, so that it changes with the state again. */
    const follow = (x, t, key, mine, where) => {
      seen(P.component, where, 'follows its component again');
      set++;
      if (DRY) return;
      if (t.type === 'TEXT') {
        t.fills = mine.fills;
        return;
      }
      const main = x.mainComponent,
        now = x.componentProperties[key].value,
        first = (main.parent.type === 'COMPONENT_SET' ? main.parent : main)
          .componentPropertyDefinitions[key].defaultValue,
        by = [first, '3:873', '3:333'].find(i => i !== now);
      t.resetOverrides();
      /* by way of another icon (folder, book), see `again` in build.js */ x.setProperties(
        { [key]: by }
      );
      x.setProperties({ [key]: now });
    };
    const apply = (top, o, root) => {
      const x = find(top, o.p);
      if (x?.type !== 'INSTANCE') {
        miss.push(
          `${root} ${o.n}: ${x ? x.type + ' ' + x.name : 'nothing'} there`
        );
        return;
      }
      n++;
      const keys = Object.keys(x.componentProperties);
      for (const [k, i] of o.oc) {
        const v = V[P.vars[i]];
        if (!v) {
          miss.push('no variable ' + P.vars[i]);
          continue;
        }
        if (k === '@bg' || k === '@line') {
          const f = k === '@bg' ? 'fills' : 'strokes',
            all = x
              .findAllWithCriteria({ types: ['FRAME', 'RECTANGLE'] })
              .filter(q => q[f].length);
          for (const q of x[f].length || !all.length || /Image$/.test(o.n)
            ? [x]
            : /Burger/.test(o.n)
              ? all
              : [all[0]])
            one(q, f, v, o.n + k);
          continue;
        }
        if (k === '@mark') {
          for (const q of x.findAllWithCriteria({ types: ['VECTOR'] }))
            for (const f of ['fills', 'strokes'])
              if (q[f].length) one(q, f, v, o.n + k);
          continue;
        }
        const key = keys.find(q => q === k || q.startsWith(k + '#'));
        if (!key) continue;
        const has = q => {
            const r = q.componentPropertyReferences ?? {};
            return r.characters === key || r.mainComponent === key;
          },
          of = y =>
            y.findAllWithCriteria({ types: ['TEXT', 'INSTANCE'] }).filter(has),
          ink = t =>
            t.type === 'TEXT'
              ? [t]
              : t.findAllWithCriteria({ types: ['VECTOR'] }),
          is = q => q?.fills?.[0]?.boundVariables?.color?.id === v.id;
        const mine = of(x.mainComponent)[0],
          own = mine && is(ink(mine).find(q => q.fills.length));
        for (const t of of(x))
          if (own && !ink(t).every(is)) follow(x, t, key, mine, o.n);
          else for (const q of ink(t)) one(q, 'fills', v, o.n);
      }
    };
    const jobs = [];
    for (const s of P.sets) {
      const cs = await figma.getNodeByIdAsync(s.id);
      if (!cs) {
        miss.push('no ' + s.name);
        continue;
      }
      const by =
        cs.type === 'COMPONENT_SET'
          ? Object.fromEntries(cs.children.map(c => [c.name, c]))
          : { [s.vs[0]]: cs };
      const per = s.vs.map(() => []);
      for (const o of s.ops)
        (o.v ?? s.vs.map((_, i) => i)).forEach(i => per[i].push(o));
      per.forEach(
        (ops, i) => ops.length && jobs.push([by[s.vs[i]], ops, s.vs[i]])
      );
    }
    for (const f of P.frames)
      for (const id of f.ids)
        jobs.push([await figma.getNodeByIdAsync(id), f.ops, f.name]);
    let i = job;
    for (; i < jobs.length && Date.now() - T0 < BUDGET; i++) {
      const [top, ops, root] = jobs[i];
      if (!top) {
        miss.push('no ' + root);
        continue;
      }
      for (const o of ops)
        try {
          apply(top, o, root);
        } catch (e) {
          miss.push(`${root} ${o.n}: ${String(e.message).slice(0, 120)}`);
        }
    }
    if (set || miss.length)
      results.push([P.component, n, set, miss.length, ...miss.slice(0, 3)]);
    if (i < jobs.length) {
      left.push(`${id}#${at}.${i}`);
      break;
    }
  }
  if (at >= list.length && !DRY) pn.remove();
}
return { ms: Date.now() - T0, left, results, kinds };
