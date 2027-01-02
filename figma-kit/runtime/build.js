// use_figma: draws the payloads uploaded to the Build page. Set PAYLOADS to their node ids first. The rest is in NOTES.md.
const T0 = Date.now(),
  BUDGET = 60000;
const results = [];
const live = {};
const cache = {};
const WN = {
  300: ['Light', 'Light'],
  400: ['Regular', 'Regular'],
  500: ['Medium', 'Medium'],
  600: ['Semi Bold', 'SemiBold'],
  700: ['Bold', 'Bold'],
  800: ['Extra Bold', 'ExtraBold'],
  900: ['Black', 'Black'],
};
const font = (f, w, i) => {
  const s = WN[w][f === 'Inter' ? 0 : 1];
  return {
    family: f,
    style:
      i && f !== 'Inconsolata' ? (w === 400 ? 'Italic' : s + ' Italic') : s,
  };
};
const cols = await figma.variables.getLocalVariableCollectionsAsync(),
  CN = Object.fromEntries(cols.map(c => [c.id, c.name])),
  SEM = cols.find(c => c.name === 'Semantic');
/** Shows a part under a ready-made theme: 'Theme/Fennel'. */
const themed = async (x, t) => {
  const [a, b] = t.split('/'),
    c = cols.find(c => c.name === a);
  for (let k = 0; ; k++)
    try {
      return x.setExplicitVariableModeForCollection(
        c,
        c.modes.find(m => m.name === b).modeId
      );
    } catch (e) {
      const m = [
        ...String(e.message).matchAll(/family: "([^"]+)", style: "([^"]+)"/g),
      ];
      if (!m.length || k > 30) throw e;
      await Promise.all(
        m.map(([, family, style]) => figma.loadFontAsync({ family, style }))
      );
    }
};
let TPL = cols.find(c => c.name === 'Templates'),
  AUDIT = [],
  ALTS = [],
  DARK = false,
  FRAME = false;
const modeOf = (x, m) => {
  for (const c of [SEM, P.coll && TPL])
    if (c)
      x.setExplicitVariableModeForCollection(
        c,
        c.modes.find(q => q.name === m).modeId
      );
};
const VAR = {};
for (const v of await figma.variables.getLocalVariablesAsync())
  VAR[CN[v.variableCollectionId] + '|' + v.name] = v;
const rgba = h => ({
  r: parseInt(h.slice(1, 3), 16) / 255,
  g: parseInt(h.slice(3, 5), 16) / 255,
  b: parseInt(h.slice(5, 7), 16) / 255,
  a: h.length > 7 ? parseInt(h.slice(7, 9), 16) / 255 : 1,
});
const STY = {};
for (const s of await figma.getLocalTextStylesAsync()) STY[s.name] = s.id;
const FX = {};
for (const s of await figma.getLocalEffectStylesAsync()) FX[s.name] = s.id;
let P,
  page,
  warn,
  pc,
  count = 0;
const BY = {};
for (const v of Object.values(VAR)) BY[v.id] = v;
const raw = v => {
  let x = v;
  for (let i = 0; i < 9; i++) {
    const q = Object.values(x.valuesByMode)[0];
    if (q?.type !== 'VARIABLE_ALIAS')
      return q?.r === undefined
        ? { r: 0.5, g: 0.5, b: 0.5 }
        : { r: q.r, g: q.g, b: q.b };
    x = BY[q.id];
    if (!x) break;
  }
  return { r: 0.5, g: 0.5, b: 0.5 };
};
const paint = i =>
  (pc[i] ??= (() => {
    const v = VAR[P.vars[i]];
    if (!v) throw new Error('no variable ' + P.vars[i]);
    return figma.variables.setBoundVariableForPaint(
      { type: 'SOLID', color: raw(v) },
      'color',
      v
    );
  })());
const fillOf = i => (i === undefined || i === null || i < 0 ? [] : [paint(i)]);
const solid = (v, c) =>
  figma.variables.setBoundVariableForPaint(
    { type: 'SOLID', color: { r: c, g: c, b: c } },
    'color',
    v
  );
const D = n => VAR['Dimensions|' + n];
const SP = {
    4: 'spacing/1',
    8: 'spacing/2',
    12: 'spacing/3',
    16: 'spacing/4',
    24: 'spacing/5',
    48: 'spacing/6',
  },
  RA = {
    4: 'radius/small',
    6: 'radius/normal',
    8: 'radius/medium',
    12: 'radius/large',
    9999: 'radius/rounded',
  },
  FS = {
    48: 'size/1',
    40: 'size/2',
    32: 'size/3',
    24: 'size/4',
    20: 'size/5',
    16: 'size/6',
    12: 'size/7',
  };
const EDGE = [
  'strokeTopWeight',
  'strokeRightWeight',
  'strokeBottomWeight',
  'strokeLeftWeight',
];
const con = (horizontal, vertical = horizontal) => ({ horizontal, vertical });
const CORNER = [
    'topLeftRadius',
    'topRightRadius',
    'bottomRightRadius',
    'bottomLeftRadius',
  ],
  AL = { L: 'LEFT', C: 'CENTER', R: 'RIGHT', J: 'JUSTIFIED' };
const LH = 'layoutSizingHorizontal',
  PAD = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'],
  num = (x, p, v, m) => {
    x[p] = v;
    if (m[v]) x.setBoundVariable(p, D(m[v]));
  };
const node = async id => (cache[id] ??= await figma.getNodeByIdAsync(id));
const FOUND = {};
const setNode = async n =>
  live[n] ??
  ((P.deps[n] ?? P.ids[n])
    ? await node(P.deps[n] ?? P.ids[n])
    : (FOUND[P.page + n] ??= page.findOne(
        q => q.name === n && /^COMPONENT/.test(q.type)
      )));
const VM = {};
let defsOf = {},
  OWN = {};
const defs = s => (defsOf[s.id] ??= s.componentPropertyDefinitions);
const keyOf = (s, n, t) =>
  Object.keys(defs(s)).find(
    k => (k === n || k.startsWith(n + '#')) && (!t || defs(s)[k].type === t)
  );
function radius(x, r) {
  if (r === undefined) return;
  if (Array.isArray(r)) CORNER.forEach((p, i) => num(x, p, r[i], RA));
  else {
    x.cornerRadius = r;
    if (RA[r])
      for (const p of [
        'topLeftRadius',
        'topRightRadius',
        'bottomLeftRadius',
        'bottomRightRadius',
      ])
        x.setBoundVariable(p, D(RA[r]));
  }
}
function gradient(g, w, h) {
  const a = (g.a * Math.PI) / 180,
    s = Math.sin(a),
    c = Math.cos(a),
    L = Math.abs(w * s) + Math.abs(h * c) || 1;
  return {
    type: 'GRADIENT_LINEAR',
    gradientTransform: [
      [(w * s) / L, (-h * c) / L, 0.5 - (w * s - h * c) / (2 * L)],
      [(w * c) / L, (h * s) / L, 0.5 - (w * c + h * s) / (2 * L)],
    ],
    gradientStops: g.s.map(([p, i]) => {
      if (typeof i === 'string') return { position: p, color: rgba(i) };
      const v = i < 0 ? null : VAR[P.vars[i]],
        own =
          v &&
          P.unset?.length &&
          P.newVars.find(o => P.vars[i] === (o.c ?? 'Semantic') + '|' + o.n);
      if (
        own &&
        /0[01]$/.test(own.l) &&
        P.unset.some(u => u.startsWith(own.n + ' '))
      )
        return { position: p, color: rgba(own.l) };
      return v
        ? {
            position: p,
            color: { r: 0.5, g: 0.5, b: 0.5, a: 1 },
            boundVariables: { color: { type: 'VARIABLE_ALIAS', id: v.id } },
          }
        : { position: p, color: { r: 1, g: 1, b: 1, a: 0 } };
    }),
  };
}
const tieTo = i =>
    i === undefined || i === null || i < 0 ? null : VAR[P.dims[i]],
  tie = (x, fields, i) =>
    fields.forEach((f, k) => {
      const j = Array.isArray(i) ? i[k] : i,
        v = tieTo(j);
      if (
        j === undefined ||
        j === null ||
        (x.boundVariables?.[f]?.id ?? null) === (v?.id ?? null)
      )
        return;
      x.setBoundVariable(f, v);
      writes++;
    }); // n.tv names the variable of a corner, a line or a ring: -1 is none, null leaves the usual one
const ties = (x, n) => {
  if (!n.tv) return;
  tie(x, CORNER, n.tv.r);
  if (n.st) tie(x, EDGE, n.tv.w);
};
function strokes(x, st) {
  x.strokes = fillOf(st.c);
  x.strokeAlign = 'INSIDE';
  if (Array.isArray(st.w))
    [
      x.strokeTopWeight,
      x.strokeRightWeight,
      x.strokeBottomWeight,
      x.strokeLeftWeight,
    ] = st.w;
  else x.strokeWeight = st.w;
  if (st.d) x.dashPattern = st.d === 1 ? [4, 4] : [1, 2];
}

let RINGS = [];
function straight() {
  for (const [q, off] of RINGS) {
    const p = !q.removed && q.parent;
    if (!p) continue;
    const w = Math.max(1, p.width + off * 2),
      h = Math.max(1, p.height + off * 2),
      t = q.relativeTransform;
    if (
      t[0][0] > 0 &&
      t[1][1] > 0 &&
      [q.width - w, q.height - h, q.x + off, q.y + off].every(
        v => Math.abs(v) < 0.6
      )
    )
      continue;
    q.relativeTransform = [
      [1, 0, -off],
      [0, 1, -off],
    ];
    q.resize(w, h);
  }
  RINGS = [];
}
function ring(parent, w, h, off, sw, c, r, i) {
  const q = figma.createRectangle();
  q.name = 'focus-ring';
  RINGS.push([q, off]);
  parent.appendChild(q);
  if (parent.layoutMode !== 'NONE') q.layoutPositioning = 'ABSOLUTE';
  q.resize(Math.max(1, w + off * 2), Math.max(1, h + off * 2));
  q.x = -off;
  q.y = -off;
  q.constraints = con('STRETCH');
  q.fills = [];
  q.strokes = fillOf(c);
  q.strokeAlign = 'OUTSIDE';
  q.strokeWeight = sw;
  const rr = Array.isArray(r) ? r[0] : (r ?? 0);
  q.cornerRadius = rr ? Math.max(0, rr + off) : 0;
  tie(q, EDGE, i);
  count++;
}
const fxOf = fx =>
  [...fx]
    .reverse()
    .map(f =>
      f.t === 'B'
        ? {
            type: 'BACKGROUND_BLUR',
            blurType: 'NORMAL',
            visible: true,
            radius: f.b,
          }
        : figma.variables.setBoundVariableForEffect(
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
            VAR[P.vars[f.c]]
          )
    )
    .map((e, i, a) => {
      const f = fx[a.length - 1 - i];
      for (const [k, j] of Object.entries(f.tv ?? {}))
        e = figma.variables.setBoundVariableForEffect(
          e,
          { x: 'offsetX', y: 'offsetY', b: 'radius', s: 'spread' }[k],
          tieTo(j)
        );
      return e;
    });

const soft = n =>
  !!n.ol &&
  n.ol.o > -0.5 &&
  typeof n.ol.c === 'number' &&
  (n.bg !== undefined || !!n.gr) &&
  ((!!n.cl && n.ol.o < 0.5) ||
    !!n.fx?.some(f => f.t !== 'I' && !f.b && f.s > 0 && f.s >= n.ol.o - 0.5));
function deco(x, n) {
  x.fills = [];
  x.fills = [
    ...fillOf(n.bg),
    ...(n.gr ?? []).map(g => gradient(g, n.w, n.h)).reverse(),
  ];
  if (n.st) strokes(x, n.st);
  radius(x, n.r);
  if (n.o !== undefined) x.opacity = n.o < 0.001 ? 0 : n.o;
  if ('clipsContent' in x) x.clipsContent = !!n.cl;
  if (n.img) {
    const h = P.images[n.img];
    if (h)
      x.fills = [
        {
          type: 'IMAGE',
          imageHash: h,
          scaleMode: n.fit === 'contain' ? 'FIT' : 'FILL',
        },
      ];
    else x.fills = [solid(VAR['Semantic|surface/background-active'], 0.9)];
  }
  if (n.fx || soft(n)) {
    const solid = n.bg !== undefined || n.gr;
    const eff = (n.fx ?? []).filter(f => solid || f.s === 0 || f.t === 'I');
    if (soft(n))
      eff.push({
        t: 'D',
        x: 0,
        y: 0,
        b: 0,
        s: n.ol.o + n.ol.w,
        c: n.ol.c,
        tv: n.ol.tv?.[1] >= 0 ? { s: n.ol.tv[1] } : {},
      });
    x.effects = fxOf(eff);
    if ('clipsContent' in x && eff.some(f => f.s && f.t === 'D'))
      x.clipsContent = true;
  }
  ties(x, n);
}
/** A line of no width stays: some themes give it one. */
const lined = x => x.strokes.length && EDGE.some(e => x[e] > 0);
/** Figma draws the spread of a shadow only on a layer that clips, and some themes draw a box's edge with spread. The same as runtime/clip.js. */
const juts = (x, n, d) => {
  const b = x.absoluteBoundingBox;
  return (
    b &&
    (n.children ?? []).some(c => {
      const q = c.visible && c.absoluteBoundingBox;
      return (
        q &&
        (q.x < b.x - 0.6 ||
          q.y < b.y - 0.6 ||
          q.x + q.width > b.x + b.width + 0.6 ||
          q.y + q.height > b.y + b.height + 0.6 ||
          (d < 6 && !c.clipsContent && juts(x, c, d + 1)))
      );
    })
  );
};
const spread = (x, n) => {
  if (
    !P.coll &&
    x.clipsContent === false &&
    (n.bg !== undefined || n.gr) &&
    x.effects.some(
      e => e.type === 'DROP_SHADOW' && (e.spread || e.boundVariables?.spread)
    ) &&
    !juts(x, x, 0)
  )
    x.clipsContent = true;
};
const rings = (x, n) => {
  if (n.fx && n.bg === undefined && !n.gr)
    for (const f of n.fx)
      if (f.s && f.t !== 'I') ring(x, n.w, n.h, 0, f.s, f.c, n.r, f.tv?.s);
};
const said = n => n.t ?? n.kids?.map(said).find(t => t !== undefined),
  mark = (x, n, ctx) => {
    for (const m of n.mk ?? []) ctx?.refs.push({ x, t: said(n), ...m });
  };
const fam = s =>
  P.coll || !/^Incon|^Inter$/.test(s.f)
    ? null
    : [
        'family/' +
          (s.f === 'Inter'
            ? s.w === 800 && !s.nt
              ? 'title'
              : 'primary'
            : 'code'),
        ...(s.f === 'Inter' && s.w === 800
          ? ['weight/' + (s.nt ? 'extrabold' : 'title')]
          : []),
      ].map(n => VAR['Typography|' + n]);
const pix = value => ({ unit: 'PIXELS', value });
const under = (x, a, b, s) => {
  x.setRangeTextDecorationOffset(
    a,
    b,
    pix(s.uo ?? Math.max(1, Math.round(s.s / 16)))
  );
  x.setRangeTextDecorationThickness(
    a,
    b,
    pix(Math.max(1, Math.round(s.s * 0.078)))
  );
};
async function text(n, parent, ctx) {
  const x = figma.createText();
  count++;
  x.name = n.n;
  const url = n.n.match(/^link (https:.*)/);
  const g0 = n.g[0][1];
  x.fontName = font(g0.f, g0.w, g0.i);
  x.characters = n.t;
  x.fontSize = g0.s;
  x.lineHeight = pix(P.scr && n.h < n.lh * 1.5 ? Math.round(n.lh) : n.lh);
  if (n.fx) x.effects = fxOf(n.fx);
  let i = 0;
  const one = n.g.length === 1,
    bare = n.g.some(g => g[1].d);
  for (const [len, s] of n.g) {
    const a = i,
      b = Math.min(n.t.length, i + len);
    i = b;
    if (b <= a) continue;
    if (!one) {
      x.setRangeFontName(a, b, font(s.f, s.w, s.i));
      x.setRangeFontSize(a, b, s.s);
    }
    if (s.y && STY[s.y] && !s.i && n.lh && !bare) {
      if (one) await x.setTextStyleIdAsync(STY[s.y]);
      else await x.setRangeTextStyleIdAsync(a, b, STY[s.y]);
    } else {
      if (one && FS[s.s]) x.setBoundVariable('fontSize', D(FS[s.s]));
      (fam(s) ?? []).forEach((v, k) => {
        const f = ['fontFamily', 'fontWeight'][k];
        if (one) x.setBoundVariable(f, v);
        else x.setRangeBoundVariable(a, b, f, v);
      });
    }
    if (one) x.fills = fillOf(s.c);
    else x.setRangeFills(a, b, fillOf(s.c));
    if (s.d)
      x.setRangeTextDecoration(
        a,
        b,
        s.d === 'U' ? 'UNDERLINE' : 'STRIKETHROUGH'
      );
    if (s.d === 'U') under(x, a, b, s);
    if (s.dc >= 0) x.setRangeTextDecorationColor(a, b, { value: paint(s.dc) });
    if (s.ls) x.setRangeLetterSpacing(a, b, pix(s.ls));
    if (s.tc) x.setRangeTextCase(a, b, s.tc);
  }
  if (n.in && n.al === 'C') {
    x.insertCharacters(0, '\u00a0', 'AFTER');
    x.setRangeLetterSpacing(0, 1, pix(n.in - g0.s * 0.28));
  } else if (n.in) x.paragraphIndent = n.in;
  x.textAlignHorizontal = AL[n.al];
  parent.appendChild(x);
  if (n.sh === 'H') x.textAutoResize = 'WIDTH_AND_HEIGHT';
  else {
    x.textAutoResize = 'HEIGHT';
    x.resize(Math.max(1, Math.ceil(n.w)), x.height);
  }
  if (n.tr) {
    x.textAutoResize = 'HEIGHT';
    x.textTruncation = 'ENDING';
    x.maxLines = n.tr;
  }
  if (url) x.hyperlink = { type: 'URL', value: url[1] };
  if (P.sys)
    space(
      x,
      n,
      n.sh !== 'H' ? 0.033 * g0.s : Math.max(0, x.width - n.w) / n.t.length
    );
  mark(x, n, ctx);
  return x;
}
const space = (x, n, v) => {
  x.letterSpacing = pix((n.g[0][1].ls ?? 0) - v);
};
const hexOf = c =>
  '#' +
  [c.r, c.g, c.b]
    .map(v =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
function svg(n) {
  const round = q => {
    if (n.r) {
      radius(q, n.r);
      q.clipsContent = true;
    }
    return q;
  };
  const f = figma.createNodeFromSvg(n.svg);
  count++;
  f.name = n.n;
  f.fills = [];
  f.clipsContent = false;
  const all = f.findAll(() => true);
  const map = {};
  for (const [h, role, i] of n.inks ?? []) map[h + role] = i;
  const ts = n.svg.match(/<text\b[^>]*>/g) ?? [];
  all
    .filter(q => q.type === 'TEXT')
    .forEach((q, i) => {
      const t = ts[i] ?? '',
        value = parseFloat(t.match(/letter-spacing[=:]\s*"?([\d.-]+)/)?.[1]);
      try {
        if (value) q.letterSpacing = pix(value);
        if (/n="underline/.test(t)) q.textDecoration = 'UNDERLINE';
      } catch {
        warn.add('words in a picture');
      }
    });
  for (const v of [...all])
    if (
      v.fills?.length &&
      v.strokes?.length &&
      [...v.fills, ...v.strokes].some(q => q.type === 'SOLID' && q.opacity < 1)
    ) {
      const c = v.clone();
      v.parent.insertChild(v.parent.children.indexOf(v) + 1, c);
      c.fills = [];
      v.strokes = [];
      all.push(c);
    }
  for (const v of all) {
    count++;
    for (const p of ['fills', 'strokes'])
      if (p in v && Array.isArray(v[p]) && v[p].length) {
        const was = v[p];
        if (!was.some(q => q.type === 'SOLID')) continue;
        const dim = was.length === 1 ? (was[0].opacity ?? 1) : 1;
        if (
          was.some(q => q.opacity < 1) &&
          (dim === 1 || v[p === 'fills' ? 'strokes' : 'fills']?.length)
        )
          continue;
        v[p] = was.map(q => {
          if (q.type !== 'SOLID') return q;
          const role =
            v.type === 'TEXT' ? 'text' : p === 'strokes' ? 'border' : 'bg';
          const h = hexOf(q.color);
          const i =
            n.ink !== undefined
              ? n.ink
              : (map[h + role] ??
                map[h + 'bg'] ??
                map[h + 'border'] ??
                map[h + 'text']);
          if (i === undefined || i === null) return q;
          return paint(i);
        });
        if (dim < 1 && v[p][0].boundVariables?.color) v.opacity *= dim;
      }
  }
  const s = Math.min(n.w / f.width, n.h / f.height);
  const scale =
    typeof n.fit === 'string' && /%/.test(n.fit) ? parseFloat(n.fit) / 100 : 1;
  if (n.ink !== undefined || Math.abs(s - 1) > 0.01) {
    f.rescale(Math.max(0.01, s * scale));
    const o = figma.createFrame();
    count++;
    o.name = n.n;
    o.fills = [];
    o.resize(n.w, n.h);
    o.clipsContent = false;
    f.name = 'shape';
    o.appendChild(f);
    f.x = (n.w - f.width) / 2;
    f.y = (n.h - f.height) / 2;
    f.constraints = con('SCALE');
    return round(o);
  }
  if (n.sh === 'L')
    for (const q of all)
      if ('constraints' in q) q.constraints = con('SCALE', 'MIN');
  return round(f);
}
async function icon(n) {
  const id = P.icons[n.i];
  if (!id) {
    warn.add('no icon ' + n.i);
    const f = figma.createFrame();
    f.resize(n.w, n.h);
    f.name = 'glyph';
    f.fills = [];
    return f;
  }
  const x = (await node(id)).createInstance();
  count++;
  x.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
  x.name = 'glyph';
  if (n.c !== null && n.c !== undefined)
    for (const v of x.findAllWithCriteria({
      types: ['VECTOR', 'BOOLEAN_OPERATION'],
    }))
      v.fills = fillOf(n.c);
  return x;
}
const mine = (x, key, type) =>
  (OWN[x.mainComponent.id + key] ??= (() => {
    figma.skipInvisibleInstanceChildren = false;
    const t = x.mainComponent
      .findAllWithCriteria({ types: [type] })
      .find(t =>
        Object.values(t.componentPropertyReferences ?? {}).includes(key)
      );
    return (
      (type === 'TEXT'
        ? t
        : t
            ?.findAllWithCriteria({ types: ['VECTOR'] })
            .find(q => q.fills.length)
      )?.fills ?? []
    );
  })());
/** A swapped icon takes its variant's color, in every state, as long as nobody wrote one into it. After a reset, or when it is set to the icon it has, Figma shows the icon's own color, so it goes by way of another icon. */
function again(x, ts, key, s) {
  const now = x.componentProperties[key].value,
    by = [defs(s)[key].defaultValue, ...Object.values(P.icons)].find(
      i => i && i !== now
    );
  if (!by) return;
  for (const t of ts) t.resetOverrides();
  x.setProperties({ [key]: by });
  x.setProperties({ [key]: now });
}
function looks(x, n, s) {
  for (const [k, c] of n.oc ?? []) {
    if (k === '@bg' || k === '@line') {
      const f = k === '@bg' ? 'fills' : 'strokes',
        all = x
          .findAllWithCriteria({ types: ['FRAME', 'RECTANGLE'] })
          .filter(q => q[f].length);
      for (const q of x[f].length || !all.length || /Image$/.test(n.set)
        ? [x]
        : /Burger/.test(n.set)
          ? all
          : [all[0]])
        q[f] = fillOf(c);
      continue;
    }
    if (k === '@mark') {
      for (const q of x.findAllWithCriteria({ types: ['VECTOR'] }))
        for (const f of ['fills', 'strokes'])
          if (q[f].length) q[f] = [paint(c)];
      continue;
    }
    const v = VAR[P.vars[c]];
    const key = keyOf(s, k);
    const same = q => q.fills?.[0]?.boundVariables?.color?.id === v.id;
    const all = type =>
        x.findAllWithCriteria({ types: [type] }).filter(t => {
          const r = t.componentPropertyReferences ?? {};
          return key && (r.characters === key || r.mainComponent === key);
        }),
      own = type => mine(x, key, type),
      is = f => f?.[0]?.boundVariables?.color?.id === v.id;
    for (const t of all('TEXT'))
      if (!same(t)) t.fills = is(own('TEXT')) ? own('TEXT') : [paint(c)];
    const ink = t => t.findAllWithCriteria({ types: ['VECTOR'] });
    if (all('INSTANCE').some(t => !ink(t).every(same)) && is(own('INSTANCE')))
      again(x, all('INSTANCE'), key, s);
    for (const t of all('INSTANCE'))
      for (const q of ink(t)) if (!same(q)) q.fills = [paint(c)];
  }
  if (n.no || n.ts) {
    const own = {};
    for (const t of x.findAllWithCriteria({ types: ['TEXT'] })) {
      const r = t.componentPropertyReferences?.characters;
      if (r) (own[r] ??= []).push(t);
    }
    const of = k => own[keyOf(s, k, 'TEXT')] ?? [];
    for (const k of n.no ?? [])
      for (const t of of(k)) {
        if (t.removed) continue;
        const up = [];
        for (
          let q = t.parent;
          q && q.id !== x.id && q.type === 'FRAME';
          q = q.parent
        )
          up.push(q);
        t.visible = false;
        for (const q of up) {
          if (
            q.fills.length ||
            q.strokes.length ||
            !q.children.every(c => !c.visible)
          )
            break;
          q.visible = false;
        }
      }
    for (const [k, w] of Object.entries(n.ts ?? {}))
      for (const t of of(k)) {
        const now = t.fontName,
          f = font(w.f, w.w, w.i);
        if (
          (P.coll || now.family === f.family) &&
          (now.family !== f.family || now.style !== f.style)
        )
          t.fontName = f;
        if (
          typeof t.fontSize === 'number' &&
          Math.abs(t.fontSize - w.s) > 0.3
        ) {
          t.fontSize = w.s;
          if (w.lh) t.lineHeight = pix(w.lh);
        }
        if (t.textCase !== (w.tc ?? 'ORIGINAL'))
          t.textCase = w.tc ?? 'ORIGINAL';
        const ln = !w.d ? 'NONE' : w.d === 'U' ? 'UNDERLINE' : 'STRIKETHROUGH';
        if ((w.d || P.scr) && t.textDecoration !== ln) {
          t.textDecoration = ln;
          if (w.d === 'U') under(t, 0, t.characters.length, w);
        }
        const al = AL[w.al];
        if (
          t.textAutoResize !== 'WIDTH_AND_HEIGHT' &&
          t.textAlignHorizontal !== al
        )
          t.textAlignHorizontal = al;
      }
  }
}
async function kit(n, parent, ctx) {
  const s = await setNode(n.set);
  if (!s) {
    warn.add('no component ' + n.set);
    const f = figma.createFrame();
    f.name = n.n + ' (missing)';
    f.resize(n.w, n.h);
    return f;
  }
  const want = Object.entries(n.v)
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join();
  const main =
    s.type === 'COMPONENT'
      ? s
      : (VM[s.id] ??= new Map(
          s.children.map(c => [c.name.split(', ').sort().join(), c])
        )).get(want);
  if (!main) {
    warn.add(`no variant ${want} of ${n.set}`);
    return figma.createFrame();
  }
  const x = main.createInstance();
  count++;
  x.name = n.n;
  if (n.sl || n.se) parent.appendChild(x);
  const p = {};
  for (const [k, v] of Object.entries(n.tx)) {
    const key = keyOf(s, k, 'TEXT');
    if (key && v !== null) p[key] = v;
  }
  for (const [k, v] of Object.entries(n.vis)) {
    const key = keyOf(s, k, 'BOOLEAN');
    if (key) p[key] = v;
  }
  for (const [k, v] of Object.entries(n.sw)) {
    const key = keyOf(s, k, 'INSTANCE_SWAP');
    if (key && P.icons[v] && x.componentProperties[key].value !== P.icons[v])
      p[key] = P.icons[v];
  }
  if (Object.keys(p).length) x.setProperties(p);
  if (n.nb) x.fills = [];
  if (n.nl && lined(x)) x.strokes = [];
  if (n.dp)
    PAD.forEach((p, i) => {
      if (n.dp[i]) x[p] = Math.max(0, x[p] + n.dp[i]);
    });
  if (n.mid)
    x[
      x.layoutMode === 'HORIZONTAL'
        ? 'counterAxisAlignItems'
        : 'primaryAxisAlignItems'
    ] = 'CENTER';
  if (n.fx) {
    x.effects = fxOf(n.fx);
    if (n.fx.some(f => f.s && f.t === 'D')) x.clipsContent = true;
  }
  if (n.cl) x.clipsContent = true;
  if (n.bm) x.blendMode = n.bm;
  if (n.hb)
    for (const q of x.findAll(q => q.name === 'scrollbar')) q.visible = false;
  looks(x, n, s);
  if (n.r) {
    const box = [x, ...x.findAllWithCriteria({ types: ['FRAME'] })].find(
      q => q.strokes.length || q.fills.length
    );
    const cap = Math.min(n.w, n.h) / 2,
      far = (a, b) => Math.abs(Math.min(a, cap) - Math.min(b, cap)) > 0.5;
    if (box)
      CORNER.forEach((q, i) => {
        if (far(box[q], n.r[i])) num(box, q, n.r[i], RA);
      });
  }
  if (n.sl || n.se) {
    if (
      !n.A &&
      n.sh === 'L' &&
      parent.layoutMode &&
      parent.layoutMode !== 'NONE'
    ) {
      x[LH] = 'FILL';
      if (n.mw) x.maxWidth = n.mw;
    } else {
      const w = x[LH] === 'FIXED' ? n.w : x.width,
        h = x.layoutSizingVertical === 'FIXED' ? n.h : x.height;
      if (Math.abs(w - x.width) > 0.6 || Math.abs(h - x.height) > 0.6)
        x.resize(w, h);
    }
    const slots = {};
    for (const q of x.findAllWithCriteria({ types: ['SLOT'] })) {
      let p = q.parent;
      while (p !== x && p.id !== x.id && p.type !== 'INSTANCE') p = p.parent;
      if (p.id === x.id) slots[q.name] ??= q;
    }
    for (const k of n.se ?? []) if (slots[k]) slots[k].visible = false;
    for (const [k, t] of Object.entries(n.sl ?? {})) {
      const sl = slots[k];
      if (!sl) {
        warn.add(`${n.set}: no slot ${k}`);
        continue;
      }
      if (
        P.fl &&
        t.sh === 'L' &&
        n.sh === 'L' &&
        sl.parent.id === x.id &&
        sl[LH] === 'HUG' &&
        Math.abs(n.w - x.paddingLeft - x.paddingRight - t.w) < 3
      )
        sl[LH] = 'FILL';
      const same =
          sl.parent.id === x.id &&
          Math.abs(t.w - n.w) < 3 &&
          Math.abs(t.h - n.h) < 1,
        full = q => q.fills.length || q.strokes.length || q.effects.length,
        skin = (t.st || t.bg !== undefined) && full(sl),
        alone =
          P.scr &&
          (t.k !== 'f' ||
            (t.fw && sl[LH] === 'HUG') ||
            ((t.bg !== undefined ||
              t.st ||
              t.gr ||
              t.fx ||
              t.fxs ||
              t.img ||
              t.ol ||
              t.o !== undefined) &&
              !(same && full(x)) &&
              !skin)),
        self = t.L && same && !alone,
        inner =
          P.scr &&
          !self &&
          sl.width - t.w > 1.5 &&
          Math.abs(sl.width - sl.paddingLeft - sl.paddingRight - t.w) < 1.5,
        wide = P.scr && !(P.fl && self) && t.w > sl.width + 1.5,
        high =
          P.scr && (t.mh || t.sv === 'F') && sl.layoutSizingVertical === 'HUG';
      if (P.scr && skin) deco(sl, t);
      if (wide)
        sl[
          sl.layoutMode === 'HORIZONTAL'
            ? 'primaryAxisAlignItems'
            : 'counterAxisAlignItems'
        ] = 'MIN';
      if (P.scr && t.L && !inner)
        PAD.forEach((p, i) => {
          if (sl[p] > t.L.p[i] + 0.8) sl[p] = t.L.p[i];
        });
      const dp = PAD.map(p => sl[p] ?? 0).map((v, i) =>
        t.L ? Math.max(0, t.L.p[i] - (inner ? 0 : v)) : 0
      );
      if (P.scr && t.L && !self && !inner && !alone && sl[LH] !== 'HUG') {
        const l = t.sx - sl.absoluteTransform[0][2] + x.absoluteTransform[0][2],
          r = sl.width - t.w - l;
        if (l > 1.5 && r > 1.5) {
          dp[3] += l;
          dp[1] += r;
        }
      }
      if (self)
        PAD.forEach((p, i) => {
          if (!P.scr) {
            dp[i] = Math.max(0, dp[i] - x[p]);
            return;
          }
          if (Math.abs(x[p] - dp[i]) > 1) num(x, p, dp[i], SP);
          dp[i] = 0;
        });
      const was = sl.width;
      for (const c of [...sl.children]) c.remove();
      if (t.end) {
        const v = sl.parent;
        try {
          v.layoutSizingVertical = 'FILL';
          v.primaryAxisAlignItems = 'MAX';
        } catch {
          warn.add(n.set + ': not scrolled to its end');
        }
      }
      if (alone) {
        await draw(
          sl[LH] === 'HUG' && t.sh === 'L'
            ? {
                ...t,
                sh: t.k === 'f' && (t.fw || !t.L || t.sv === 'F') ? 'F' : 'H',
              }
            : t,
          sl,
          null,
          n
        );
        continue;
      }
      const ks = (t.kids ?? (t.k === 't' ? [t] : [])).map(c =>
        P.scr && self && c.A
          ? { ...c, x: c.x - t.L.p[3], y: c.y - t.L.p[0] }
          : c
      );
      const more = ks.length > 1,
        own =
          t.L &&
          ks.length &&
          (high ||
            dp.some(v => v > 0.8) ||
            (more &&
              (Math.abs(t.L.g - sl.itemSpacing) > 0.5 ||
                (t.L.d === 'H' ? 'HORIZONTAL' : 'VERTICAL') !== sl.layoutMode ||
                t.L.w)) ||
            ((more || (P.scr && ks[0].sh !== 'L')) &&
              (t.L.m !== sl.primaryAxisAlignItems ||
                t.L.c !== sl.counterAxisAlignItems)));
      if (own)
        await draw(
          {
            k: 'f',
            n: 'content',
            sh: sl[LH] === 'HUG' ? 'H' : wide ? 'F' : 'L',
            sv: high && !t.mh ? 'F' : 'H',
            mh: t.mh && t.mh - t.L.p[0] - t.L.p[2] + dp[0] + dp[2],
            w: t.w - t.L.p[1] - t.L.p[3] + dp[1] + dp[3],
            h: t.h - t.L.p[0] - t.L.p[2] + dp[0] + dp[2],
            L: { ...t.L, p: dp },
            kids: ks,
          },
          sl,
          null,
          t
        );
      else {
        for (const c of ks)
          await draw(wide && c.sh === 'L' ? { ...c, sh: 'F' } : c, sl, null, t);
        behind(sl, ks);
        if (!P.scr) snug(sl, t.w, was);
      }
    }
  }
  if (
    P.scr &&
    n.sh === 'H' &&
    !Object.keys(n.tx).length &&
    !n.sl &&
    Math.abs(x.width - n.w) > 1.5
  ) {
    const d = (x.width - n.w) / 2;
    for (const p of ['paddingLeft', 'paddingRight'])
      x[p] = Math.max(0, x[p] - d);
  }
  if (P.sys && n.sh === 'H' && n.tx.children && x.width - n.w > 1.5) {
    tight(x, (n.w - x.width) / n.tx.children.length);
  }
  if (P.coll) retheme(x, n, s);
  return x;
}
/** A hugging slot whose parts all fill it has nothing to take its width from: Figma gives it back the one its set has (was), if only when the file is opened again. The widest part, down to its innermost box, hugs instead and holds the width. */
function snug(x, w, was) {
  const vis = n =>
      n.children.filter(c => c.visible && c.layoutPositioning !== 'ABSOLUTE'),
    ks = vis(x);
  if (
    !ks.length ||
    x[LH] !== 'HUG' ||
    was - w < 1 ||
    (ks.length > 1 && x.layoutMode !== 'VERTICAL') ||
    ks.some(q => q[LH] !== 'FILL')
  )
    return;
  const S = [],
    hug = q => {
      if (q[LH] !== 'FILL' || !/AL$/.test(q.layoutMode)) return;
      const k = q.type === 'INSTANCE' ? [] : vis(q);
      if (k.length === 1) hug(k[0]);
      S.unshift(q);
      q[LH] = 'HUG';
    };
  ks.forEach(hug);
  const low = w - x.width > 1;
  for (const q of S)
    if (
      low ||
      q.parent.width - q.parent.paddingLeft - q.parent.paddingRight - q.width >
        1
    )
      q[LH] = 'FILL';
}
const behind = (x, ks) => {
  for (const c of [...x.children].filter((_, i) => ks[i]?.back).reverse())
    x.insertChild(0, c);
};
const tight = (x, v) => {
  for (const t of x.findAllWithCriteria({ types: ['TEXT'] }))
    t.letterSpacing = pix(v);
};
function widen(x) {
  if (x.mainComponent?.[LH] !== 'HUG') return;
  for (let q = x; q;) {
    const f = (q.children ?? []).filter(
      c => c.visible && c.layoutPositioning !== 'ABSOLUTE'
    );
    if (
      f.length !== 1 ||
      f[0].type !== 'FRAME' ||
      f[0][LH] !== 'HUG' ||
      q.primaryAxisAlignItems !== 'MIN' ||
      q.width - q.paddingLeft - q.paddingRight - f[0].width < 1.5
    )
      return;
    f[0][LH] = 'FILL';
    q = f[0];
  }
}
function retheme(x, n, s) {
  const re = (P.reIds ??= Object.fromEntries(
    Object.entries(P.re ?? {}).map(([a, b]) => [VAR[a].id, VAR[b]])
  ));
  const any = Object.keys(re).length,
    own = new Set(Object.keys(n.ts ?? {}).map(k => keyOf(s, k, 'TEXT')));
  if (!any && !P.family) return;
  const swap = ps => {
    let hit = 0;
    const o = ps.map(p => {
      if (p.gradientStops?.some(g => re[g.boundVariables?.color?.id])) {
        hit = 1;
        return {
          ...p,
          gradientStops: p.gradientStops.map(g => {
            const v = re[g.boundVariables?.color?.id];
            return v
              ? {
                  ...g,
                  boundVariables: {
                    color: { type: 'VARIABLE_ALIAS', id: v.id },
                  },
                }
              : g;
          }),
        };
      }
      const v = re[p.boundVariables?.color?.id];
      if (!v || p.type !== 'SOLID') return p;
      hit = 1;
      return {
        ...figma.variables.setBoundVariableForPaint(p, 'color', v),
        opacity: p.opacity ?? 1,
      };
    });
    return hit ? o : null;
  };
  for (const q of [x, ...x.findAll(() => true)]) {
    if (any)
      for (const p of ['fills', 'strokes'])
        if (Array.isArray(q[p]) && q[p].length) {
          const o = swap(q[p]);
          if (o) q[p] = o;
        }
    if (
      P.family &&
      q.type === 'TEXT' &&
      q.fontName.family === 'Inter' &&
      !own.has(q.componentPropertyReferences?.characters)
    )
      q.fontName = font(
        P.family,
        P.weights[
          Object.keys(WN).find(k => WN[k].includes(q.fontName.style)) ?? 400
        ]
      );
  }
}
const turned = n => {
  const a = (n.rot * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    cx = n.x + n.w / 2,
    cy = n.y + n.h / 2;
  return [
    [c, -s, cx - (c * n.w - s * n.h) / 2],
    [s, c, cy - (s * n.w + c * n.h) / 2],
  ];
};
async function draw(n, parent, ctx, pn, into) {
  const a0 = AUDIT.length;
  if (DARK && n.alt)
    n = {
      ...n.alt,
      A: n.A,
      x: n.x,
      y: n.y,
      ...(n.mode ? { mode: n.mode } : {}),
    };
  let x;
  if (n.k === 't') x = await text(n, parent, ctx);
  else {
    if (n.k === 'v') x = svg(n);
    else if (n.k === 'i') x = await icon(n);
    else if (n.k === 'k') x = await kit(n, parent, ctx);
    else if (n.k === 'g') {
      x = figma.createRectangle();
      count++;
    } else {
      x = into ?? figma.createFrame();
      count++;
    }
    if (!into) {
      x.name = n.n;
      if (x.parent !== parent) parent.appendChild(x);
    }
    if ((n.k === 'k' || n.k === 'v') && n.o !== undefined) x.opacity = n.o;
    if (n.k === 'g') {
      x.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
      deco(x, n);
    }
    mark(x, n, ctx);
    if (n.k === 'f') {
      x.layoutMode = 'NONE';
      x.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
      if (x.effects.length) x.effects = [];
      x.strokes = [];
      deco(x, n);
      if (n.fxs) await x.setEffectStyleIdAsync(FX[n.fxs]);
      if (n.L) {
        const l = n.L;
        x.layoutMode = l.d === 'H' ? 'HORIZONTAL' : 'VERTICAL';
        x.primaryAxisSizingMode = 'FIXED';
        x.counterAxisSizingMode = 'FIXED';
        x.strokesIncludedInLayout = !l.ns;
        num(x, 'itemSpacing', l.g, SP);
        PAD.forEach((p, i) => num(x, p, l.p[i], SP));
        x.primaryAxisAlignItems = l.m;
        x.counterAxisAlignItems = l.c;
        if (l.w) {
          x.layoutWrap = 'WRAP';
          num(x, 'counterAxisSpacing', l.cg, SP);
        }
        if (l.z) x.itemReverseZIndex = true;
        x.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
      }
      for (const o of n.over ?? []) {
        const s = figma.createNodeFromSvg(o.svg);
        s.name = 'background';
        x.appendChild(s);
        if (x.layoutMode !== 'NONE') s.layoutPositioning = 'ABSOLUTE';
        const m = /%/.test(o.size)
          ? (n.w * parseFloat(o.size)) / 100
          : /px|em/.test(o.size)
            ? parseFloat(o.size)
            : Math.min(n.w, n.h);
        s.rescale(Math.max(0.01, m / s.width));
        const [px, py] = o.pos.split(' ');
        const at = (v, a, b) =>
          /%/.test(v) ? ((a - b) * parseFloat(v)) / 100 : parseFloat(v);
        s.x = at(px, n.w, s.width);
        s.y = at(py, n.h, s.height);
        count++;
      }
      for (const k of n.kids) await draw(k, x, ctx, n);
      behind(x, n.kids);
      if (n.st2) {
        const q = figma.createFrame();
        q.name = 'border';
        x.appendChild(q);
        if (x.layoutMode !== 'NONE') q.layoutPositioning = 'ABSOLUTE';
        q.resize(n.w, n.h);
        q.x = 0;
        q.y = 0;
        q.fills = [];
        strokes(q, n.st2);
        radius(q, n.r);
        q.constraints = con('STRETCH');
        count++;
      }
      rings(x, n);
      if (n.ol && n.cl && !soft(n) && n.ol.o + n.ol.w > 0.5)
        warn.add('ring cut off by its own box: ' + n.n);
      if (n.ol && !soft(n))
        ring(x, n.w, n.h, n.ol.o, n.ol.w, n.ol.c, n.r, n.ol.tv?.[0]);
      if (n.L) {
        if (n.sh === 'H') x[LH] = 'HUG';
        if (n.sv === 'H') x.layoutSizingVertical = 'HUG';
        if (n.mh) x.minHeight = n.mh;
        if (n.mn) x.minWidth = n.mn;
        if (n.h === 40 && n.sv === 'F')
          x.setBoundVariable('height', D('control/height'));
      }
      spread(x, n);
      if (n.mode) modeOf(x, n.mode);
      if (n.tm) await themed(x, n.tm);
    }
  }
  if (P.scr) AUDIT.push([x, n, pn]);
  if (n.alt) ALTS.push([x, { ...n.alt, A: n.A, x: n.x, y: n.y }]);
  if (into) return x;
  const auto = parent.layoutMode && parent.layoutMode !== 'NONE';
  if (n.A) {
    if (auto) x.layoutPositioning = 'ABSOLUTE';
    if (n.k === 'k') {
      const fit = (a, now, want, sz) =>
        a === 'STRETCH' || sz === 'FIXED' ? want : now;
      const w = fit(n.A[0], x.width, n.w, x[LH]),
        h = fit(n.A[1], x.height, n.h, x.layoutSizingVertical);
      if (Math.abs(w - x.width) > 0.6 || Math.abs(h - x.height) > 0.6)
        x.resize(w, h);
    }
    if (n.rot) x.relativeTransform = turned(n);
    else {
      x.x = n.x;
      x.y = n.y;
    }
    if (n.sc) {
      x.rescale(n.sc);
      x.x = n.x;
      x.y = n.y;
      AUDIT.length = a0;
    }
    try {
      x.constraints = con(...n.A);
    } catch {}
  } else if (auto) {
    if (n.sh === 'L') x[LH] = 'FILL';
    else if (
      n.k === 'k' &&
      (n.sh === 'F' || x[LH] === 'FIXED') &&
      Math.abs(x.width - n.w) > 0.6
    )
      x.resize(n.w, x.height);
    if (n.sv === 'L') x.layoutSizingVertical = 'FILL';
    else if (
      n.k === 'k' &&
      (n.sv === 'F' || x.layoutSizingVertical === 'FIXED') &&
      Math.abs(x.height - n.h) > 0.6
    )
      x.resize(x.width, n.h);
    if (n.k === 't' && n.sh === 'H') x[LH] = 'HUG';
  }
  const fill = P.fl && auto && !n.A && n.sh === 'L';
  if (auto && !n.A) {
    if (n.mw) x.maxWidth = n.mw;
    if (n.mn) x.minWidth = n.mn;
  }
  if (n.k === 'k' && !n.sl) {
    if (P.scr && n.set === 'Form/Select' && n.sh === 'H' && n.w - x.width > 1.5)
      x.resize(n.w, x.height);
    if (P.scr || n.sh === 'L') widen(x);
    const t = fill && pn?.sh !== 'H' && n.tx.children && x.children.at(-1);
    if (
      t?.type === 'TEXT' &&
      t[LH] === 'HUG' &&
      t.textAlignHorizontal === 'LEFT'
    ) {
      const h = x.height;
      t[LH] = 'FILL';
      if (x.height > h + 2) t[LH] = 'HUG';
    }
  }
  if (P.scr && n.k === 'k' && !n.A && n.sv === 'H' && x.height < n.h - 1)
    if (P.fl && x.layoutSizingVertical === 'HUG') x.minHeight = n.h;
    else {
      x.resize(x.width, n.h);
      if (auto && n.sh === 'L') x[LH] = 'FILL';
    }
  if ((P.scr || FRAME) && n.k === 't' && n.sh !== 'H' && !n.tr)
    for (
      let i = 1, d = Math.sign(x.height - n.h);
      i < 7 &&
      Math.abs(x.height - n.h) > n.lh / 2 &&
      Math.sign(x.height - n.h) === d;
      i++
    ) {
      if (fill && d < 0) {
        x.maxWidth = Math.round(n.w * (1 - i * 0.01));
        continue;
      }
      if (P.sys || fill || n.al === 'J') {
        space(x, n, ((P.sys ? 0.033 : 0) + d * i * 0.006) * n.g[0][1].s);
        continue;
      }
      if (pn?.sh === 'H') pn.sh = 'F';
      if (auto && !n.A) x[LH] = 'FIXED';
      x.resize(Math.round(n.w * (1 + d * i * 0.01)), x.height);
    }
  if (
    P.scr &&
    n.k === 't' &&
    n.sh !== 'H' &&
    !n.tr &&
    n.h < n.lh * 1.5 &&
    x.height > n.lh * 1.5
  ) {
    x.textAutoResize = 'WIDTH_AND_HEIGHT';
    if (auto && !n.A) x[LH] = 'HUG';
  }
  const wider = w => {
    if (auto && !n.A) x[LH] = 'FIXED';
    x.resize(Math.round(w), x.height);
    x.layoutSizingVertical = 'HUG';
  };
  if (
    P.scr &&
    n.k === 'k' &&
    !n.sl &&
    x.height > n.h + 8 &&
    Object.keys(n.tx).length &&
    x.layoutSizingVertical === 'HUG'
  )
    for (let i = 1; i < 7 && x.height > n.h + 8; i++) {
      if (fill) tight(x, -0.1 * i);
      else wider(n.w * (1 + i * 0.01));
    }
  if (
    P.scr &&
    n.k === 'k' &&
    !n.sl &&
    x.height < n.h - 8 &&
    x.height > 8 &&
    Object.keys(n.tx).length &&
    x.layoutSizingVertical === 'HUG'
  ) {
    const w = x.width;
    for (let i = 1; i < 7 && x.height < n.h - 8; i++) {
      if (fill) x.maxWidth = Math.round(w * (1 - i * 0.01));
      else wider(w * (1 - i * 0.01));
    }
  }
  return x;
}
let writes = 0,
  redrawn = {};
const no = (r, n) => {
  const k = r + ' ' + n.k + ' ' + n.n;
  redrawn[k] = (redrawn[k] ?? 0) + 1;
  return false;
};
const r3 = v => +(v ?? 0).toFixed(2);
const sig = ps =>
  Array.isArray(ps)
    ? JSON.stringify(
        ps.map(p => [
          p.type,
          p.boundVariables?.color?.id ??
            (p.color ? hexOf(p.color) : p.imageHash),
          p.boundVariables?.color ? '' : r3(p.opacity ?? 1),
          p.scaleMode,
          p.gradientStops?.map(s => [
            s.boundVariables?.color?.id,
            r3(s.position),
          ]),
          p.gradientTransform?.flat().map(r3),
        ])
      )
    : 'mixed';
const sigE = es =>
  JSON.stringify(
    es.map(e => [
      e.type,
      ...['color', 'spread', 'offsetY', 'radius', 'offsetX'].map(
        k => e.boundVariables?.[k]?.id
      ),
      r3(e.offset?.x),
      r3(e.offset?.y),
      r3(e.radius),
      r3(e.spread),
      !!e.showShadowBehindNode,
    ])
  );
const put = (x, k, v) => {
  const o = x[k];
  if (
    typeof v === 'number' && typeof o === 'number'
      ? Math.abs(o - v) > 0.01
      : o !== v
  ) {
    x[k] = v;
    writes++;
  }
};
const puts = (x, k, v) => {
  if (sig(x[k]) !== sig(v)) {
    x[k] = v;
    writes++;
  }
};
const putn = (x, p, v, m) => {
  put(x, p, v);
  const q = m[v] && D(m[v]);
  if (q && x.boundVariables?.[p]?.id !== q.id) {
    x.setBoundVariable(p, q);
    writes++;
  }
};
const size = (x, w, h) => {
  w = Math.max(0.01, w);
  h = Math.max(0.01, h);
  if (Math.abs(x.width - w) > 0.05 || Math.abs(x.height - h) > 0.05) {
    x.resize(w, h);
    writes++;
  }
};
function redeco(x, n) {
  const t = figma.createFrame();
  deco(t, n);
  for (const p of ['fills', 'strokes']) puts(x, p, t[p]);
  if (t.strokes.length) {
    put(x, 'strokeAlign', 'INSIDE');
    if (EDGE.some(e => Math.abs(x[e] - t[e]) > 0.01)) {
      EDGE.forEach(e => {
        x[e] = t[e];
      });
      EDGE.forEach(e => put(x, e, t[e]));
      writes++;
    }
    /* all four, since a side can read 1 and turn 0 once another is set */ if (
      JSON.stringify(x.dashPattern) !== JSON.stringify(t.dashPattern)
    ) {
      x.dashPattern = t.dashPattern;
      writes++;
    }
  }
  CORNER.forEach((c, i) => {
    const v = Array.isArray(n.r) ? n.r[i] : n.r;
    putn(x, c, v ?? 0, v && !(n.tv && 'r' in n.tv) ? RA : {});
  });
  ties(x, n);
  put(x, 'opacity', t.opacity);
  if ('clipsContent' in x) put(x, 'clipsContent', t.clipsContent);
  if (!n.fxs && sigE(x.effects) !== sigE(t.effects)) {
    x.effects = t.effects;
    writes++;
  }
  t.remove();
}
function place(x, n, parent) {
  const auto = parent.layoutMode && parent.layoutMode !== 'NONE';
  if (n.A) {
    if (auto) put(x, 'layoutPositioning', 'ABSOLUTE');
    if (n.rot) {
      const t = turned(n);
      if (
        x.relativeTransform
          .flat()
          .some((v, i) => Math.abs(v - t.flat()[i]) > 0.01)
      ) {
        x.relativeTransform = t;
        writes++;
      }
    } else {
      if (Math.abs(x.rotation) > 0.01) {
        x.rotation = 0;
        writes++;
      }
      put(x, 'x', n.x);
      put(x, 'y', n.y);
    }
    const c = x.constraints;
    if (c.horizontal !== n.A[0] || c.vertical !== n.A[1]) {
      try {
        x.constraints = con(...n.A);
        writes++;
      } catch {}
    }
  } else if (auto) put(x, 'layoutPositioning', 'AUTO');
}
function sameText(x, n, pn) {
  if (
    n.g.length !== 1 ||
    (x.characters !== n.t &&
      !(
        x.componentPropertyReferences?.characters &&
        [...(n.mk ?? []), ...(pn?.mk ?? [])].some(m => m.kind === 'text')
      ))
  )
    return false;
  const s = n.g[0][1],
    f = font(s.f, s.w, s.i),
    bare = s.d;
  if (
    x.fontName.family !== f.family ||
    x.fontName.style !== f.style ||
    Math.abs(x.fontSize - s.s) > 0.1 ||
    Math.abs(
      (x.lineHeight.unit === 'PERCENT'
        ? (x.lineHeight.value * x.fontSize) / 100
        : (x.lineHeight.value ?? 0)) - n.lh
    ) > 0.1
  )
    return false;
  if (
    (x.textStyleId || '') !==
      (s.y && STY[s.y] && !s.i && n.lh && !bare ? STY[s.y] : '') ||
    x.textDecoration !==
      (s.d ? (s.d === 'U' ? 'UNDERLINE' : 'STRIKETHROUGH') : 'NONE') ||
    x.textCase !== (s.tc ?? 'ORIGINAL') ||
    (s.ls && Math.abs(x.letterSpacing.value - s.ls) > 0.01) ||
    (x.textTruncation === 'ENDING') !== !!n.tr ||
    (n.tr && x.maxLines !== n.tr)
  )
    return false;
  return (x.textAutoResize === 'WIDTH_AND_HEIGHT') === (n.sh === 'H' && !n.tr);
}
const fit = (n, pn, parent) => {
  if (!n.A || !pn) return n;
  const dw = parent.width - pn.w,
    dh = parent.height - pn.h,
    at = (a, v, d) => v + (a === 'MAX' ? d : a === 'CENTER' ? d / 2 : 0);
  return {
    ...n,
    x: at(n.A[0], n.x, dw),
    y: at(n.A[1], n.y, dh),
    w: n.w + (n.A[0] === 'STRETCH' ? dw : 0),
    h: n.h + (n.A[1] === 'STRETCH' ? dh : 0),
  };
};
const inside = (q, top) => {
  for (let p = q; p && p.type !== 'PAGE'; p = p.parent)
    if (p.id === top.id) return true;
  return false;
};
/** A component that changes direction swaps width and height in the settings of its copies: one that filled its box hugs. `noteSizes` writes them down before, `keepSizes` gives them back. */
const AX = [
    [LH, 'width'],
    ['layoutSizingVertical', 'height'],
  ],
  TURNS = [];
async function noteSizes(c, l) {
  if (
    !l ||
    c.layoutMode === 'NONE' ||
    c.layoutMode === (l.d === 'H' ? 'HORIZONTAL' : 'VERTICAL')
  )
    return;
  const rows = (await c.getInstancesAsync()).map(i => [
    i.id,
    AX.map(([f, d]) =>
      i[f] !== c[f] || (i[f] === 'FIXED' && Math.abs(i[d] - c[d]) > 0.6)
        ? [i[f], i[d]]
        : null
    ),
  ]);
  if (rows.length)
    TURNS.push([c, rows.sort((a, b) => (a[0][0] === 'I') - (b[0][0] === 'I'))]);
}
async function keepSizes(name) {
  let n = 0;
  for (const [c, rows] of TURNS.splice(0))
    for (const [id, was] of rows) {
      const i = await node(id);
      if (i)
        try {
          AX.forEach(([f, d], k) => {
            const v = was[k];
            if (
              i[f] === (v?.[0] ?? c[f]) &&
              !(v?.[0] === 'FIXED' && Math.abs(i[d] - v[1]) > 0.6)
            )
              return;
            i[f] = v?.[0] ?? c[f];
            if (v?.[0] === 'FIXED')
              k ? i.resize(i.width, v[1]) : i.resize(v[1], i.height);
            n++;
          });
        } catch (e) {
          warn.add(
            `${name}: the size of copy ${id}: ${String(e).slice(0, 80)}`
          );
        }
    }
  if (n) redrawn['size kept in copies'] = n;
}
async function patch(x, n0, ctx, parent, root, pn) {
  const n = fit(n0, pn, parent);
  if (n.alt || n.over || n.mode || n.img) return no('kind', n);
  if (
    !root &&
    Object.keys(x.componentPropertyReferences ?? {}).filter(
      k => k !== 'characters'
    ).length > (n.mk ?? []).filter(m => m.kind !== 'text').length
  )
    return no('links', n);
  if (n.k === 't') {
    if (x.type !== 'TEXT' || !sameText(x, n, pn)) return no('text', n);
    puts(x, 'fills', fillOf(n.g[0][1].c));
    put(x, 'textAlignHorizontal', AL[n.al]);
    if (!n.A && n.sh === 'L' && parent.layoutMode !== 'NONE')
      put(x, LH, 'FILL');
    else if (n.sh !== 'H') {
      if (x[LH] === 'FILL') put(x, LH, 'FIXED');
      const w = Math.max(1, Math.ceil(n.w));
      if (Math.abs(x.width - w) > 0.05) {
        x.resize(w, x.height);
        writes++;
      }
    }
  } else if (n.k === 'i') {
    if (
      x.type !== 'INSTANCE' ||
      !P.icons[n.i] ||
      x.mainComponent?.id !== P.icons[n.i]
    )
      return no('icon', n);
    size(x, n.w, n.h);
    if (n.c !== null && n.c !== undefined)
      for (const v of x.findAllWithCriteria({
        types: ['VECTOR', 'BOOLEAN_OPERATION'],
      }))
        puts(v, 'fills', fillOf(n.c));
  } else if (n.k === 'g') {
    if (x.type !== 'RECTANGLE') return no('box', n);
    redeco(x, n);
    size(x, n.w, n.h);
  } else if (n.k === 'f') {
    const W = [...n.kids.filter(k => k.back), ...n.kids.filter(k => !k.back)],
      R = [
        ...(n.fx && n.bg === undefined && !n.gr
          ? n.fx
              .filter(f => f.s && f.t !== 'I')
              .map(f => [0, f.s, f.c, f.tv?.s])
          : []),
        ...(n.ol && !soft(n) ? [[n.ol.o, n.ol.w, n.ol.c, n.ol.tv?.[0]]] : []),
      ];
    const K = [...(x.children ?? [])];
    if (
      !/^(FRAME|SLOT|COMPONENT)$/.test(x.type) ||
      K.length !== W.length + (n.st2 ? 1 : 0) + R.length ||
      K.some(
        (c, i) =>
          i >= W.length !== /^(border|focus-ring)$/.test(c.name) &&
          !(i < W.length && W[i].n === c.name)
      ) ||
      x.name === 'glyph'
    )
      return no('tree', n);
    redeco(x, n);
    if (n.fxs && x.effectStyleId !== FX[n.fxs]) {
      await x.setEffectStyleIdAsync(FX[n.fxs]);
      writes++;
    }
    const l = n.L;
    put(x, 'layoutMode', !l ? 'NONE' : l.d === 'H' ? 'HORIZONTAL' : 'VERTICAL');
    const fill = !root && !n.A && parent.layoutMode !== 'NONE',
      sh = n.sh === 'H' && l ? 'HUG' : n.sh === 'L' && fill ? 'FILL' : 'FIXED',
      sv = n.sv === 'H' && l ? 'HUG' : n.sv === 'L' && fill ? 'FILL' : 'FIXED';
    if (l) {
      put(x, 'strokesIncludedInLayout', !l.ns);
      putn(x, 'itemSpacing', l.g, SP);
      PAD.forEach((p, i) => putn(x, p, l.p[i], SP));
      put(x, 'primaryAxisAlignItems', l.m);
      put(x, 'counterAxisAlignItems', l.c);
      put(x, 'layoutWrap', l.w ? 'WRAP' : 'NO_WRAP');
      if (l.w) putn(x, 'counterAxisSpacing', l.cg, SP);
      put(x, 'itemReverseZIndex', !!l.z);
    }
    const Z = f => {
      if (l || fill) {
        if (!f || sh === f) put(x, LH, sh);
        if (!f || sv === f) put(x, 'layoutSizingVertical', sv);
      }
    };
    Z('FIXED');
    size(x, sh === 'FIXED' ? n.w : x.width, sv === 'FIXED' ? n.h : x.height);
    for (let i = 0; i < W.length; i++)
      if (!(await patch(K[i], W[i], ctx, x, false, n0))) {
        ctx.refs = ctx.refs.filter(q => q.x !== K[i] && !inside(q.x, K[i]));
        const q = await draw(fit(W[i], n0, x), x, ctx, n);
        x.insertChild(i, q);
        K[i].remove();
        writes++;
      }
    if (n.st2) {
      const q = K[W.length];
      puts(q, 'strokes', fillOf(n.st2.c));
      EDGE.forEach((e, i) =>
        put(q, e, Array.isArray(n.st2.w) ? n.st2.w[i] : n.st2.w)
      );
      CORNER.forEach((c, i) => {
        const v = Array.isArray(n.r) ? n.r[i] : n.r;
        putn(q, c, v ?? 0, v ? RA : {});
      });
    }
    Z();
    if (
      l &&
      n.h === 40 &&
      n.sv === 'F' &&
      x.boundVariables?.height?.id !== D('control/height').id
    ) {
      x.setBoundVariable('height', D('control/height'));
      writes++;
    }
    spread(x, n);
    K.slice(W.length).forEach((q, i) => {
      const g = R[i - (n.st2 ? 1 : 0)],
        off = g?.[0] ?? 0;
      if (g) RINGS.push([q, off]);
      size(q, Math.max(1, x.width + off * 2), Math.max(1, x.height + off * 2));
      put(q, 'x', -off);
      put(q, 'y', -off);
      if (g) {
        puts(q, 'strokes', fillOf(g[2]));
        put(q, 'strokeWeight', g[1]);
        tie(q, EDGE, g[3]);
        const rr = Array.isArray(n.r) ? n.r[0] : (n.r ?? 0);
        put(q, 'cornerRadius', rr ? Math.max(0, rr + off) : 0);
      }
    });
  } else if (n.k === 'k') {
    const s = await node(P.deps[n.set] ?? P.ids[n.set]);
    if (!s || x.type !== 'INSTANCE') return no('instance', n);
    const want = Object.entries(n.v)
        .map(([k, v]) => `${k}=${v}`)
        .sort()
        .join(),
      m = x.mainComponent;
    if (
      !m ||
      (m.parent?.type === 'COMPONENT_SET' ? m.parent : m).id !== s.id ||
      (s.type !== 'COMPONENT' && m.name.split(', ').sort().join() !== want)
    )
      return no('variant', n);
    if (n.sl || n.se || n.r || n.nb) return no('instance with more', n);
    if (n.nl && lined(x)) {
      x.strokes = [];
      writes++;
    }
    const p = x.componentProperties,
      get = (k, t) =>
        p[
          Object.keys(p).find(
            q => q.replace(/#[^#]*$/, '') === k && p[q].type === t
          )
        ]?.value;
    for (const [k, v] of Object.entries(n.tx))
      if (v !== null && get(k, 'TEXT') !== undefined && get(k, 'TEXT') !== v)
        return no('words ' + k, n);
    for (const [k, v] of Object.entries(n.vis))
      if (get(k, 'BOOLEAN') !== undefined && get(k, 'BOOLEAN') !== v)
        return no('shown ' + k, n);
    for (const [k, v] of Object.entries(n.sw))
      if (
        P.icons[v] &&
        get(k, 'INSTANCE_SWAP') !== undefined &&
        get(k, 'INSTANCE_SWAP') !== P.icons[v]
      )
        return no('icon ' + k, n);
    if (
      !n.oc &&
      !Object.keys(n.sw).length &&
      x.overrides.some(o => o.overriddenFields.includes('fills'))
    )
      return no('an old color', n);
    looks(x, n, s);
    if (n.o !== undefined) put(x, 'opacity', n.o);
    if (!n.A && parent.layoutMode !== 'NONE') {
      if (n.sh === 'L') put(x, LH, 'FILL');
      if (n.sv === 'L') put(x, 'layoutSizingVertical', 'FILL');
    }
    const w = n.sh === 'L' || x[LH] !== 'FIXED' ? x.width : n.w,
      h =
        n.sv !== 'L' &&
        (n.sv === 'F' || x.layoutSizingVertical === 'FIXED') &&
        Math.abs(x.height - n.h) > 0.05
          ? n.h
          : x.height;
    if (Math.abs(w - x.width) > 0.05 || Math.abs(h - x.height) > 0.05)
      size(x, w, h);
    if (n.sh === 'L') widen(x);
  } else return no('other', n);
  if (!root) {
    if (x.type !== 'SLOT') put(x, 'name', n.n);
    place(x, n, parent);
  }
  if (n.L || (!root && !n.A && parent.layoutMode !== 'NONE'))
    for (const [k, v] of [
      ['minWidth', n.mn],
      ['maxWidth', n.mw],
      ['minHeight', n.mh],
    ])
      put(x, k, v ?? null);
  mark(x, n, ctx);
  return true;
}
async function run(entry, made) {
  const [pid, pick] = entry.split('#');
  const pn = await figma.getNodeByIdAsync(pid);
  if (!pn) throw new Error('no payload ' + pid);
  P = JSON.parse(
    pn
      .findAllWithCriteria({ types: ['TEXT'] })
      .map(t => t.characters)
      .join('')
  );
  P.scr ??= P.coll ? 1 : 0;
  warn = new Set();
  pc = {};
  count = 0;
  defsOf = {};
  OWN = {};
  const R = figma.root.children,
    lo = P.before ? R.findIndex(p => p.name === '--- TEMPLATES ---') + 1 : 0,
    hi = P.before ? R.findIndex(p => p.name === P.before) : R.length;
  page = R.slice(lo, hi).find(p => p.name === P.page);
  if (!page && P.before) {
    page = figma.createPage();
    page.name = P.page;
    let i = lo;
    while (i < hi && R[i].name.localeCompare(P.page) < 0) i++;
    figma.root.insertChild(i, page);
  }
  if (!page) throw new Error('no page ' + P.page);
  if (P.coll && !TPL) {
    TPL = figma.variables.createVariableCollection(P.coll);
    TPL.renameMode(TPL.modes[0].modeId, 'Light');
    TPL.addMode('Dark');
  }
  await figma.setCurrentPageAsync(page);
  await Promise.all(
    [...new Set([...P.fonts, 'Inter|400|0', 'Inter|500|0', 'Inter|600|0'])].map(
      x => {
        const [f, w, i] = x.split('|');
        return figma.loadFontAsync(font(f, +w, i === '1'));
      }
    )
  );
  for (const n of P.newVars) {
    const C = n.c ? TPL : SEM,
      k = (n.c ?? 'Semantic') + '|' + n.n;
    const v = (VAR[k] ??= figma.variables.createVariable(n.n, C, 'COLOR'));
    BY[v.id] = v;
    [
      [n.l, n.al],
      [n.d, n.ad],
    ].forEach(([h, a], i) => {
      const m = C.modes[i].modeId,
        to = a
          ? figma.variables.createVariableAlias(VAR['Primitives|' + a])
          : rgba(h),
        is = v.valuesByMode[m];
      if (is?.id && CN[BY[is.id]?.variableCollectionId] === 'Theme') return;
      if (
        is &&
        (a
          ? is.id === to.id
          : is.r !== undefined &&
            ['r', 'g', 'b', 'a'].every(
              q => Math.abs((is[q] ?? 1) - to[q]) < 0.002
            ))
      )
        return;
      try {
        v.setValueForMode(m, to);
      } catch (e) {
        (P.unset ??= []).push(n.n + ' ' + C.modes[i].name);
      }
    });
    v.scopes =
      []; /* a color of one component or template stays out of the pickers, runtime/pages/pickers.js */
    if (n.css) v.setVariableCodeSyntax('WEB', `var(${n.css})`);
  }
  if (P.unset?.length)
    warn.add(
      `no value written: ${P.unset.length} of them, ${P.unset.slice(0, 4).join(', ')}`
    );
  const out = { sets: {}, page: P.page, t: [] };
  const X0 = 1400;
  const picks = pick?.split(',');
  const todo = picks
      ? picks.filter(x => x[0] !== 'f').map(Number)
      : P.sets.map((_, i) => i),
    ftodo = picks
      ? picks.filter(x => x[0] === 'f').map(x => +x.slice(1))
      : P.frames.map((_, i) => i);
  let left = [];
  if (SETS)
    for (const si of todo) {
      const s = P.sets[si];
      if (Date.now() - T0 > BUDGET) {
        left.push(si);
        continue;
      }
      const t0 = Date.now();
      const single = s.variants.length === 1 && !s.variants[0].v;
      let cs =
        (P.ids[s.name] && (await node(P.ids[s.name]))) ||
        page.findOne(
          n =>
            n.name === s.name &&
            (n.type === 'COMPONENT_SET' ||
              (n.type === 'COMPONENT' && n.parent === page))
        );
      if (cs && (!P.ids[s.name] || (cs.type === 'COMPONENT') !== single)) {
        if (P.ids[s.name])
          warn.add(
            `${s.name} changed between one variant and many: removed and redrawn`
          );
        cs.remove();
        cs = null;
      }
      writes = 0;
      redrawn = {};
      const ctx = { refs: [] };
      const comps = [];
      const had = cs ? (single ? [cs] : [...cs.children]) : [];
      const HAD = new Map(had.map(q => [q.name, q])),
        fresh = [],
        kept = s.variants.some(v => v.same);
      for (const v of s.variants) {
        const nm = single ? s.name : v.v;
        if (v.same) {
          const c = HAD.get(nm);
          if (!c)
            throw new Error(`${s.name} ${nm} is gone: upload again with --all`);
          comps.push(c);
          continue;
        }
        const old = HAD.has(nm);
        if (old) await noteSizes(HAD.get(nm), v.t.L);
        if (
          old &&
          v.t.k === 'f' &&
          (await patch(HAD.get(nm), v.t, ctx, page, true))
        ) {
          comps.push(HAD.get(nm));
          fresh.push(HAD.get(nm));
          continue;
        }
        const c = HAD.get(nm) ?? figma.createComponent();
        let w = c;
        fresh.push(c);
        if (!old) {
          made.push(c);
          c.name = nm;
          if (cs && !single) cs.appendChild(c);
        } else {
          w = figma.createComponent();
          made.push(w);
        }
        const solo = v.t.k !== 'f';
        if (!solo) await draw(v.t, page, ctx, null, w);
        else {
          w.layoutMode = 'HORIZONTAL';
          w.primaryAxisSizingMode = 'AUTO';
          w.counterAxisSizingMode = 'AUTO';
          w.fills = [];
          const q = await draw(v.t, w, ctx, null);
          if (v.t.k !== 't') {
            w.layoutMode = 'NONE';
            w.resize(v.t.w, v.t.h);
            q.x = 0;
            q.y = 0;
            if ('constraints' in q) q.constraints = con('SCALE');
          }
        }
        if (old) {
          if (!solo) {
            await draw(
              { ...v.t, kids: [], st2: undefined, ol: undefined },
              page,
              null,
              null,
              c
            );
          } else {
            c.fills = [];
            c.strokes = [];
            c.effects = [];
            c.cornerRadius = 0;
          }
          for (const k of [...c.children]) k.remove();
          const at = [...w.children].map(k => [
            k,
            k.layoutPositioning === 'ABSOLUTE',
            k.x,
            k.y,
            k.width,
            k.height,
          ]);
          for (const [k] of at) c.appendChild(k);
          for (const [k, abs, x, y, kw, kh] of at)
            if (abs) {
              if (Math.abs(k.width - kw) > 0.1 || Math.abs(k.height - kh) > 0.1)
                k.resize(kw, kh);
              if (k.x !== x) k.x = x;
              if (k.y !== y) k.y = y;
            }
          for (const r of ctx.refs) if (r.x === w) r.x = c;
          w.remove();
        }
        comps.push(c);
      }
      await keepSizes(s.name);
      const t1 = Date.now();
      if (!cs) {
        cs = single ? comps[0] : figma.combineAsVariants(comps, page);
        cs.name = s.name;
      } else for (const h of had) if (!comps.includes(h)) h.remove();
      const t2 = Date.now();
      const d0 = cs.componentPropertyDefinitions;
      const find = (n, t) =>
        Object.keys(d0).find(
          k => k.replace(/#[^#]*$/, '') === n && d0[k].type === t
        );
      const used = new Set();
      const wire = async (name, type, kind, def, field) => {
        const rs = ctx.refs
          .filter(r => r.kind === kind && r.name === name)
          .map(r =>
            kind === 'text' && r.x.type !== 'TEXT'
              ? { ...r, x: r.x.findOne?.(q => q.type === 'TEXT') }
              : r
          )
          .filter(r => r.x);
        let k = find(name, type);
        if (!rs.length) {
          if (k && kept) used.add(k);
          else warn.add(`${s.name}: ${kind} ${name} has no layer`);
          return;
        }
        if (!k)
          k =
            type === 'SLOT'
              ? cs.addComponentProperty(name, 'SLOT', '')
              : cs.addComponentProperty(name, type, def(rs));
        used.add(k);
        for (const r of rs)
          try {
            if (r.x.componentPropertyReferences?.[field] === k) continue;
            const line = field === 'characters' ? r.x.textDecoration : 'NONE';
            if (line !== 'NONE' && r.x.textStyleId)
              await r.x.setTextStyleIdAsync('');
            r.x.componentPropertyReferences = {
              ...(r.x.componentPropertyReferences ?? {}),
              [field]: k,
            };
            if (line === 'UNDERLINE' || line === 'STRIKETHROUGH')
              r.x.textDecoration = line;
          } catch (e) {
            warn.add(`${s.name}: ${kind} ${name}: ${String(e).slice(0, 140)}`);
          }
      };
      for (const n of s.defs.text)
        await wire(
          n,
          'TEXT',
          'text',
          rs => rs[0].t || rs[0].x.characters || n,
          'characters'
        );
      for (const [n, t] of Object.entries(s.said ?? {})) {
        const k = find(n, 'TEXT');
        if (k && d0[k].defaultValue !== t)
          cs.editComponentProperty(k, { defaultValue: t });
      }
      for (const [n, def] of Object.entries(s.defs.show))
        await wire(n, 'BOOLEAN', 'show', () => def, 'visible');
      for (const n of s.defs.swap)
        await wire(
          n,
          'INSTANCE_SWAP',
          'swap',
          rs => rs[0].x.mainComponent?.id,
          'mainComponent'
        );
      for (const n of s.defs.slot)
        await wire(n, 'SLOT', 'slot', null, 'slotContentId');
      for (const k of Object.keys(d0))
        if (d0[k].type !== 'VARIANT' && !used.has(k))
          try {
            cs.deleteComponentProperty(k);
          } catch {}
      straight();
      if (s.expose !== false)
        for (const q of fresh.flatMap(c =>
          c.findAllWithCriteria({ types: ['INSTANCE'] })
        ))
          if (
            q.name !== 'glyph' &&
            q.parent &&
            !q.id.includes(';') &&
            !q.isExposedInstance
          )
            try {
              q.isExposedInstance = true;
            } catch {}
      cs.descriptionMarkdown = s.desc;
      if (s.link) cs.documentationLinks = [{ uri: s.link }];
      if (!single) {
        if (comps.some(c => !had.includes(c))) {
          /* sheets.js lays out what is there already */ comps.forEach(
            (c, i) => {
              put(c, 'x', s.pos[i][0]);
              put(c, 'y', s.pos[i][1]);
            }
          );
          cs.resizeWithoutConstraints(s.size[0], s.size[1]);
          out.sheets = true;
        }
        cs.fills = [solid(VAR['Semantic|' + s.board], 1)];
        cs.cornerRadius = 12;
      }
      live[s.name] = cs;
      delete VM[cs.id];
      out.sets[s.name] = cs.id;
      out.t.push(
        [t1 - t0, t2 - t1, Date.now() - t2].join('/') +
          (writes ? ` ${writes} writes` : '')
      );
      const again = Object.entries(redrawn);
      if (again.length)
        (out.redrawn ??= {})[s.name] = again
          .slice(0, 6)
          .map(e => e[1] + ' ' + e[0]);
    }
  if (left.length && left.length === todo.length) {
    out.left = pid + '#' + [...left, ...ftodo.map(i => 'f' + i)].join(',');
    return out;
  }
  let y = 120;
  for (const s of P.sets) {
    const c = live[s.name];
    if (!c) {
      y += s.size[1] + 140;
      continue;
    }
    const nm = 'Label / ' + s.name;
    if (page.findChild(n => n.name === nm)) {
      y = Math.max(y, c.y + c.height + 140);
      continue;
    }
    const t = figma.createText();
    t.name = nm;
    t.characters = s.name;
    await t.setTextStyleIdAsync(STY['Text/size-4/semibold']);
    t.fills = [solid(VAR['Semantic|text/text-strong'], 0)];
    page.appendChild(t);
    t.x = X0;
    t.y = y - 48;
    c.x = X0;
    c.y = y;
    y += c.height + 140;
  }
  const drawn = {};
  for (const i of ftodo) {
    const f = P.frames[i];
    if (left.length || Date.now() - T0 > BUDGET) {
      left.push('f' + i);
      continue;
    }
    page.findChild(n => n.name === f.name && n.type === 'FRAME')?.remove();
    let fr;
    const src = drawn[f.from];
    if (src && !src.alts.some(a => a[0] === src.fr)) {
      fr = src.fr.clone();
      page.appendChild(fr);
      modeOf(fr, f.mode);
      const at = src.alts.map(([x, n]) => {
        const p = [];
        for (let q = x; q !== src.fr; q = q.parent)
          p.unshift(q.parent.children.indexOf(q));
        return [p.reduce((q, k) => q.children[k], fr), n];
      });
      for (const [x, n] of at) {
        const pa = x.parent,
          k = pa.children.indexOf(x);
        const q = await draw(n, pa, { refs: [] }, null);
        pa.insertChild(k, q);
        x.remove();
      }
    } else {
      fr = figma.createFrame();
      page.appendChild(fr);
      ALTS = [];
      AUDIT = [];
      DARK = !f.t;
      FRAME = true;
      await draw(
        f.t ?? { ...P.frames[f.from].t, mode: f.mode },
        page,
        { refs: [] },
        null,
        fr
      );
      DARK = FRAME = false;
      if (P.coll && f.t) drawn[i] = { fr, alts: ALTS };
    }
    if (P.scr && f.t) {
      const dh = (x, n) => Math.abs(x.height - n.h) > 1.5,
        off = AUDIT.filter(
          ([x, n]) =>
            !x.removed &&
            n.n !== 'spacer' &&
            ((dh(x, n) && n.sv !== 'L') ||
              (n.k !== 't' && Math.abs(x.width - n.w) > 4))
        ).sort((a, b) => dh(...b) - dh(...a)),
        up = new Set(off.map(a => a[2]));
      const o = off
        .filter(a => !up.has(a[1]))
        .map(
          ([x, n]) =>
            `${n.n}${n.t ? ' "' + n.t.slice(0, 24) + '"' : ''} ${Math.round(x.width)}x${Math.round(x.height)} not ${Math.round(n.w)}x${Math.round(n.h)}`
        );
      if (o.length) (out.off ??= {})[f.name] = [o.length, ...o.slice(0, 20)];
    }
    straight();
    fr.name = f.name;
    fr.x = f.x ?? 0;
    fr.y = f.y ?? 0;
    out[f.name] = fr.id;
  }
  if (left.length) out.left = pid + '#' + left.join(',');
  else {
    for (const id of P.trash ?? [])
      (await figma.getNodeByIdAsync(id))?.remove();
    pn.remove();
  }
  return { ...out, nodes: count, warnings: [...warn] };
}
for (const pid of PAYLOADS) {
  const made = [];
  FRAME = false;
  const t = Date.now();
  if (t - T0 > BUDGET) {
    results.push({ left: pid });
    continue;
  }
  try {
    results.push({ ...(await run(pid, made)), ms: Date.now() - t });
  } catch (e) {
    for (const c of made)
      if (!c.removed && c.parent?.type === 'PAGE') c.remove();
    results.push({
      payload: pid,
      page: P?.page,
      error: (String(e?.message ?? e) + ' ' + String(e?.stack ?? '')).slice(
        0,
        600
      ),
    });
  }
}
return { ms: Date.now() - T0, results };
