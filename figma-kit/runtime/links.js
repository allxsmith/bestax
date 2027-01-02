// use_figma: gives layers that are there already their new variables, from the payloads of `node kit.mjs links <Name,Name…> <url>…`.
// Set LINKS to the uploaded nodes first. A layer with another name than expected is a miss, and its component goes through build.js.
// What does not fit in the time budget comes back as left: pass it as LINKS in the next call.
figma.skipInvisibleInstanceChildren = false; // the icons of a button are hidden and still have a color
const T0 = Date.now(),
  BUDGET = 100000,
  took = { color: 0, size: 0, effect: 0 },
  timed = (k, f) => {
    const t = Date.now();
    f();
    took[k] += Date.now() - t;
  },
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
  CORNER = [
    'topLeftRadius',
    'topRightRadius',
    'bottomRightRadius',
    'bottomLeftRadius',
  ],
  EDGE = [
    'strokeTopWeight',
    'strokeRightWeight',
    'strokeBottomWeight',
    'strokeLeftWeight',
  ];
const results = [],
  left = [];
let writes = 0;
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
      miss = [],
      dim = i => V[P.dims[i]],
      t1 = Date.now(),
      w1 = writes;
    let n = 0;
    const gone = [...P.vars, ...P.dims].filter(k => !V[k]);
    if (gone.length) {
      results.push({
        [P.component]: 'no variable ' + gone.slice(0, 5).join(),
        of: gone.length,
      });
      continue;
    }
    const swapPaint = (p, to) => {
      if (p.type === 'SOLID') {
        const q = to[p.boundVariables?.color?.id];
        return q
          ? {
              ...paint(q),
              ...(p.opacity !== undefined && p.opacity < 1
                ? { opacity: p.opacity }
                : {}),
            }
          : p;
      }
      if (!p.gradientStops) return p;
      let hit = 0;
      const s = p.gradientStops.map(g => {
        const q = to[g.boundVariables?.color?.id];
        if (!q) return g;
        hit++;
        return {
          ...g,
          boundVariables: { color: { type: 'VARIABLE_ALIAS', id: q.id } },
        };
      });
      return hit ? { ...p, gradientStops: s } : p;
    };
    const swap = (x, to) => {
      let hit = 0;
      for (const f of ['fills', 'strokes']) {
        if (!(f in x)) continue;
        const a = x[f];
        if (!Array.isArray(a)) {
          for (const s of x.getStyledTextSegments(['fills'])) {
            const b = s.fills.map(p => swapPaint(p, to));
            if (b.some((p, i) => p !== s.fills[i])) {
              x.setRangeFills(s.start, s.end, b);
              hit++;
              writes++;
            }
          }
          continue;
        }
        const b = a.map(p => swapPaint(p, to));
        if (b.some((p, i) => p !== a[i])) {
          x[f] = b;
          hit++;
          writes++;
        }
      }
      return hit;
    };
    const tie = (x, fields, i) => {
      if (fields === EDGE && !Array.isArray(i) && i >= 0) {
        if (fields.some(f => x.boundVariables?.[f]?.id !== dim(i).id)) {
          x.setBoundVariable('strokeWeight', dim(i));
          writes++;
        }
        return;
      }
      fields.forEach((f, k) => {
        const j = Array.isArray(i) ? i[k] : i;
        if (j === null) return;
        const v = j < 0 ? null : dim(j);
        if ((x.boundVariables?.[f]?.id ?? null) === (v?.id ?? null)) return;
        x.setBoundVariable(f, v);
        writes++;
      });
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
    const RAW = {
      td: 'cell',
      th: 'header cell',
      span: 'text',
      p: 'paragraph',
      li: 'item',
      ul: 'list',
      a: 'link',
      div: 'box',
    };
    const apply = (top, o, root) => {
      const x = find(top, o.p);
      if (
        !x ||
        (o.p.length &&
          typeof o.p.at(-1) === 'number' &&
          x.name !== o.n &&
          x.type !== 'SLOT' /* a slot has the name of its property */ &&
          !(RAW[x.name] === o.n)) /* drawn before layers got plain names */
      ) {
        miss.push(`${root} ${o.n}: ${x?.name ?? 'nothing'} there`);
        return;
      }
      n++;
      if (o.c)
        timed('color', () => {
          const to = Object.fromEntries(
            o.c.map(([a, b]) => [V[P.vars[a]].id, V[P.vars[b]]])
          );
          let hit = 0;
          if (!o.d) hit = swap(x, to);
          else {
            const mine =
              o.d === 2 &&
              new Set(
                x.overrides
                  .filter(q =>
                    q.overriddenFields.some(
                      f => f === 'fills' || f === 'strokes'
                    )
                  )
                  .map(q => q.id)
              );
            for (const q of [x, ...x.findAll(() => true)])
              if (!mine || mine.has(q.id) || q.type === 'VECTOR')
                hit += swap(
                  q,
                  to
                ); /* an icon that was swapped has its own color, not one of the instance */
          }
          if (!hit) {
            const now = new Set(Object.values(to).map(v => v.id)),
              all = [x, ...(x.findAll?.(() => true) ?? [])];
            if (
              !all.some(q =>
                ['fills', 'strokes'].some(
                  f =>
                    Array.isArray(q[f]) &&
                    q[f].some(p => now.has(p.boundVariables?.color?.id))
                )
              )
            )
              miss.push(`${root} ${o.n}: not ${P.vars[o.c[0][0]]}`);
          }
        });
      if (o.st !== undefined && !x.strokes.length) {
        x.strokes = [paint(V[P.vars[o.st]])];
        x.strokeAlign = 'INSIDE';
        for (const f of EDGE) x[f] = 0;
        writes++;
      }
      timed('size', () => {
        if (o.r !== undefined) tie(x, CORNER, o.r);
        if (o.w !== undefined) tie(x, EDGE, o.w);
      });
      if (o.fx)
        timed('effect', () => {
          x.effects = [...o.fx].reverse().map(f => {
            if (f.t === 'B')
              return {
                type: 'BACKGROUND_BLUR',
                blurType: 'NORMAL',
                visible: true,
                radius: f.b,
              };
            let e = figma.variables.setBoundVariableForEffect(
              {
                type: f.t === 'I' ? 'INNER_SHADOW' : 'DROP_SHADOW',
                visible: true,
                blendMode: 'NORMAL',
                offset: { x: f.x, y: f.y },
                radius: f.b,
                spread: f.s,
                color: { r: 0, g: 0, b: 0, a: 0.2 },
                ...(f.t === 'I' ? {} : { showShadowBehindNode: false }),
              },
              'color',
              V[P.vars[f.c]]
            );
            for (const [k, i] of Object.entries(f.tv))
              e = figma.variables.setBoundVariableForEffect(
                e,
                { x: 'offsetX', y: 'offsetY', b: 'radius', s: 'spread' }[k],
                dim(i)
              );
            return e;
          });
          writes++;
        });
    };
    // a job is one operation on one variant, and a run can stop between two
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
          miss.push(`${root} ${o.n}: ${String(e.message).slice(0, 160)}`);
        }
    }
    results.push({
      [P.component]: `${n} links on ${jobs.length} parts, ${writes - w1} writes, ${Date.now() - t1} ms`,
      ...(miss.length ? { misses: miss.length, miss: miss.slice(0, 6) } : {}),
    });
    if (i < jobs.length) {
      left.push(`${id}#${at}.${i}`);
      break;
    }
  }
  if (at >= list.length) pn.remove();
}
return { ms: Date.now() - T0, took, left, results };
