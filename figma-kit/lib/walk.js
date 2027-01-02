// Runs in the page. Turns a rendered element into a tree of plain nodes with
// geometry and raw colors. extract.mjs runs it once in light and once in dark,
// zips the two, names the colors and hands the tree to lib/layout.mjs.
// A color is written '~#rrggbbaa|role|hue' so the zip can find it.

const cv = document
  .createElement('canvas')
  .getContext('2d', { willReadFrequently: true });
const cache = new Map();
export function hex(c) {
  if (!c || c === 'transparent') return '#00000000';
  if (cache.has(c)) return cache.get(c);
  let m = c.match(/^rgba?\(([^)]+)\)$/),
    o;
  if (m) {
    const p = m[1]
      .split(/[,\s/]+/)
      .filter(Boolean)
      .map(Number);
    o = p
      .slice(0, 3)
      .map(v => Math.round(v))
      .concat(Math.round((p[3] ?? 1) * 255));
  } else {
    cv.clearRect(0, 0, 1, 1);
    cv.fillStyle = '#000';
    cv.fillStyle = c;
    cv.fillRect(0, 0, 1, 1);
    const d = cv.getImageData(0, 0, 1, 1).data;
    o = [...d];
  }
  const s = '#' + o.map(v => v.toString(16).padStart(2, '0')).join('');
  cache.set(c, s);
  return s;
}
const clear = h => h.endsWith('00') && h.length === 9;
const px = v => parseFloat(v) || 0;
const HUES = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
  'white',
  'light',
  'dark',
  'black',
  'text',
];
const SKIP = new Set([
  'SCRIPT',
  'STYLE',
  'TEMPLATE',
  'NOSCRIPT',
  'OPTION',
  'OPTGROUP',
  'DATALIST',
  'BR',
  'WBR',
  'COLGROUP',
  'COL',
  'SOURCE',
]);
const warnings = new Set();
export const takeWarnings = () => {
  const w = [...warnings];
  warnings.clear();
  return w;
};
const warn = m => warnings.add(m);

// --- React: which components an element is the root of
const fiberKey = el => Object.keys(el).find(k => k.startsWith('__reactFiber$'));
// after a second render React keeps two fibers per element and component; the one in use is the one whose props and children are
const fiberOf = el => {
  const k = fiberKey(el);
  if (!k) return null;
  const f = el[k],
    now = el[Object.keys(el).find(q => q.startsWith('__reactProps$'))];
  return now &&
    f.alternate &&
    f.memoizedProps !== now &&
    f.alternate.memoizedProps === now
    ? f.alternate
    : f;
};
const holds = (p, c) => {
  for (let q = p.child; q; q = q.sibling) if (q === c) return true;
  return false;
};
const above = c => {
  const p = c.return;
  return p?.alternate && !holds(p, c) && holds(p.alternate, c)
    ? p.alternate
    : p;
};
const isHost = f => typeof f.type === 'string';
function hostKids(f) {
  const o = [];
  const go = c => {
    for (; c; c = c.sibling) {
      if (isHost(c)) o.push(c);
      else if (c.tag === 6) o.push(c);
      else go(c.child);
    }
  };
  go(f.child);
  return o;
}
export function componentsAt(el) {
  const own = fiberOf(el);
  if (!own) return [];
  const out = [];
  for (let f = above(own); f && !isHost(f) && f.tag !== 3; f = above(f)) {
    if (
      f.type &&
      (typeof f.type === 'function' || typeof f.type === 'object')
    ) {
      const h = hostKids(f);
      if (h.length === 1) out.unshift(f);
    }
  }
  return out;
}
function ownerOf(el, type) {
  const own = fiberOf(el);
  if (!own) return null;
  for (let f = above(own); f; f = above(f))
    if (f.type === type || f.elementType === type) return f;
  return null;
}

const propsOfState = {
  hovered: 'isHovered',
  focused: 'isFocused',
  active: 'isActive',
  disabled: 'isDisabled',
  loading: 'isLoading',
};
export function defaultVariant(set, p) {
  const v = {};
  for (const [axis, values] of Object.entries(set.axes ?? {})) {
    const strs = values.map(String);
    if (axis === 'state') {
      let s = 'default';
      for (const [n, key] of Object.entries(propsOfState))
        if ((p[key] || (n === 'disabled' && p.disabled)) && strs.includes(n))
          s = n;
      v.state = s;
      continue;
    }
    const raw = p[axis];
    if (strs.includes('true') && strs.includes('false'))
      v[axis] = raw === undefined ? strs[0] : String(!!raw); // an unset prop is the first value listed
    else
      v[axis] =
        raw === undefined || raw === null
          ? strs.includes('default')
            ? 'default'
            : strs.includes('normal')
              ? 'normal'
              : strs[0]
          : String(raw);
  }
  return v;
}
const spot = el => {
    let p = '';
    for (let e = el; e?.parentElement; e = e.parentElement)
      p = [...e.parentElement.children].indexOf(e) + '.' + p;
    return p;
  },
  been = {};
/** Whether an element looks like the component it is. Under a theme it stays what it was without one, so that the same parts come back. */
const isOne = (s, p, el) => {
  if (!s.when) return true;
  const key = s.name + ' ' + spot(el),
    worn = document.getElementById('kit-theme')?.textContent;
  if (worn && key in been) return been[key];
  const ok = !!s.when(p, el);
  if (!worn) been[key] = ok;
  return ok;
};
/** The kit component an element stands for, or null. */
function kitAt(el, ctx) {
  if (el.closest('[data-kit-raw]')) return null;
  const at = ctx.kits.filter(s => s.at && el.matches(s.at));
  for (const s of at) {
    const f = ownerOf(el, s.of);
    if (f) {
      const p = f.memoizedProps ?? {};
      if (isOne(s, p, el)) return { s, p };
    }
  }
  for (const f of componentsAt(el)) {
    for (const s of ctx.kits) {
      if (s.at || !s.of) continue;
      if ([s.of].flat().some(c => f.type === c || f.elementType === c)) {
        const p = f.memoizedProps ?? {};
        if (isOne(s, p, el)) return { s, p };
      }
    }
  }
  return null;
}

// --- names
function nameOf(el, ctx) {
  for (const [sel, n] of Object.entries(ctx.names ?? {}))
    if (el.matches(sel)) return n;
  if (el.dataset?.kitName) return el.dataset.kitName;
  const c = [...(el.classList ?? [])].find(
    x => !/^(is-|has-|fa|mdi|kit-|m[trblxy]?-|p[trblxy]?-)/.test(x)
  );
  return c ?? el.tagName.toLowerCase();
}
function hueOf(el, root, ctx) {
  for (let e = el; e && e !== root.parentElement; e = e.parentElement)
    for (const h of HUES)
      if (
        e.classList?.contains('is-' + h) ||
        e.classList?.contains('has-background-' + h) ||
        e.classList?.contains('has-text-' + h)
      )
        return h;
  return ctx.hue ?? '';
}

// --- text
const cssOf = (el, pseudo) => getComputedStyle(el, pseudo);
function isPlainInline(el, ctx) {
  if (SKIP.has(el.tagName)) return el.tagName === 'BR' || el.tagName === 'WBR';
  if (
    el.tagName === 'svg' ||
    el.tagName === 'IMG' ||
    (el.tagName === 'I' && iconName(el))
  )
    return false;
  if (
    /^(INPUT|TEXTAREA|SELECT|BUTTON|PROGRESS|CANVAS|VIDEO|IFRAME|METER)$/.test(
      el.tagName
    )
  )
    return false;
  const s = cssOf(el);
  if (s.display === 'none') return true;
  if (!ctx.inGhost && hiddenBox(el, s))
    return el.offsetWidth <= 1 || s.position === 'absolute';
  if (s.display !== 'inline' && s.display !== 'contents') return false;
  if (s.position === 'absolute' || s.position === 'fixed') return false;
  if (ctx.loose)
    return (
      !hasPseudo(el) &&
      [...el.childNodes].every(c => c.nodeType !== 1 || isPlainInline(c, ctx))
    );
  if (!clear(hex(s.backgroundColor)) || s.backgroundImage !== 'none')
    return false;
  if (
    ['Top', 'Right', 'Bottom', 'Left'].some(
      d => px(s[`border${d}Width`]) && s[`border${d}Style`] !== 'none'
    )
  )
    return false;
  if (
    px(s.paddingLeft) ||
    px(s.paddingRight) ||
    px(s.marginLeft) ||
    px(s.marginRight)
  )
    return false;
  if (hasPseudo(el)) return false;
  if (ctx.marks?.has(el) && ctx.marks.get(el).some(m => m.kind !== 'text'))
    return false;
  const undo = globalThis.__kitUndo,
    was = undo?.at(),
    kit = kitAt(el, ctx);
  undo?.back(was);
  if (kit) return false; // asked only, so what it changed to measure goes back
  return [...el.childNodes].every(
    c => c.nodeType !== 1 || isPlainInline(c, ctx)
  );
}
function hiddenBox(el, s, ctx) {
  if (s.visibility === 'hidden' || s.visibility === 'collapse') return true;
  if (parseFloat(s.opacity) === 0) return true;
  if (
    (s.position === 'absolute' || s.position === 'fixed') &&
    el.offsetWidth <= 1 &&
    el.offsetHeight <= 1
  )
    return true;
  if (
    /rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)/.test(s.clip) &&
    s.position === 'absolute'
  )
    return true;
  return false;
}
const wanted = p => {
  const c = p.content;
  return (
    c &&
    c !== 'none' &&
    c !== 'normal' &&
    p.display !== 'none' &&
    parseFloat(p.opacity) !== 0 &&
    p.visibility !== 'hidden'
  );
};
function hasPseudo(el) {
  return wanted(cssOf(el, '::before')) || wanted(cssOf(el, '::after'));
}

const WEIGHT = {
  100: 'Thin',
  200: 'Extra Light',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'Semi Bold',
  700: 'Bold',
  800: 'Extra Bold',
  900: 'Black',
};
const family = f => {
  if (globalThis.__kitFamily) return globalThis.__kitFamily(f);
  const l = f.toLowerCase();
  return /inconsolata|monospace/.test(l.split(',')[0]) ||
    /mono/.test(l.split(',')[0])
    ? 'Inconsolata'
    : 'Inter';
};
function segStyle(s, role, hue, el) {
  const o = {
    f: family(s.fontFamily),
    w: +s.fontWeight || 400,
    s: px(s.fontSize),
    c: `~${hex(s.color)}|${role}|${hue}`,
  };
  if (o.w === 800 && !el?.closest('.title, [data-kit-title]')) o.nt = 1; // as heavy as a title, in the font of the text
  if (s.fontStyle === 'italic') o.i = 1;
  const d = s.textDecorationLine;
  if (/underline/.test(d)) {
    o.d = 'U';
    if (px(s.textUnderlineOffset))
      o.uo = +px(s.textUnderlineOffset).toFixed(
        2
      ); /* its own distance, the usual one is in build.js */
  } else if (/line-through/.test(d)) o.d = 'S';
  const ls = px(s.letterSpacing);
  if (ls) o.ls = +ls.toFixed(3);
  globalThis.__kitWidth?.(o, s.fontStretch);
  if (CASE[s.textTransform]) o.tc = CASE[s.textTransform];
  return o;
}
/** One text node from a run of text and plain inline elements. */
function textRun(nodes, host, root, ctx) {
  const hs = cssOf(host);
  const pre = /pre|break-spaces/.test(hs.whiteSpace);
  const segs = [];
  let text = '';
  const push = (str, el, br) => {
    if (!pre && !br) {
      str = str.replace(/[ \t\n\r\f]+/g, ' ');
      if (!text || text.endsWith(' ') || text.endsWith('\n'))
        str = str.replace(/^ /, '');
    }
    if (!str) return;
    const st = segStyle(cssOf(el), 'text', hueOf(el, root, ctx), el);
    // an inline link or emphasis inherits its decoration from the nearest element that draws one.
    // A line does not reach into an inline-block, a float or a positioned box from outside.
    st.d ??= lineOn(el, root);
    {
      const uo = st.d === 'U' && parseFloat(cssOf(el).textUnderlineOffset);
      if (uo) st.uo = +uo.toFixed(2);
    }
    if (!st.d) delete st.d;
    else if (globalThis.__kitFits) {
      const c = lineOn(el, root, 1);
      if (c && !st.c.startsWith('~' + c)) st.dc = `~${c}|border|`;
    } // a line in a color of its own
    const last = segs[segs.length - 1];
    const key = JSON.stringify(st);
    if (last && last.key === key) last.n += str.length;
    else segs.push({ key, st, n: str.length });
    text += str;
  };
  const used = [];
  const go = n => {
    if (n.nodeType === 3) {
      const was = text.length;
      push(n.data, n.parentElement);
      if (text.length > was) used.push(n);
    } else if (n.nodeType === 1) {
      if (n.tagName === 'BR') {
        if (text.endsWith(' ') && segs.length) {
          text = text.slice(0, -1);
          segs[segs.length - 1].n--;
        }
        push('\n', n.parentElement, 1);
        return;
      }
      const s = cssOf(n);
      if (s.display === 'none' || (!ctx.inGhost && hiddenBox(n, s))) return;
      const gap = m => {
        if (m > 2 && text && !/\s$/.test(text)) push(' ', n.parentElement);
      };
      /* a margin inside a paragraph is a space here */ gap(px(s.marginLeft));
      n.childNodes.forEach(go);
      gap(px(s.marginRight));
    }
  };
  nodes.forEach(go);
  const trimmed = pre ? text.replace(/\n$/, '') : text.replace(/[ \n]+$/, '');
  let cut = text.length - trimmed.length;
  text = trimmed;
  while (cut > 0 && segs.length) {
    const l = segs[segs.length - 1];
    const t = Math.min(cut, l.n);
    l.n -= t;
    cut -= t;
    if (!l.n) segs.pop();
  }
  if (!text.trim()) return null;
  // measure the letters only: a space at either end is the gap to the next box, and hidden text takes no room
  if (!pre) {
    while (used.length && !used[0].data.trim()) used.shift();
    while (used.length && !used[used.length - 1].data.trim()) used.pop();
  }
  if (!used.length) return null;
  const r = document.createRange();
  const rs = used
    .flatMap((t, i) => {
      r.selectNodeContents(t);
      if (!pre && i === 0) r.setStart(t, t.data.search(/[^ \t\n\r\f]/));
      if (!pre && i === used.length - 1)
        r.setEnd(t, t.data.replace(/[ \t\n\r\f]+$/, '').length);
      return [...r.getClientRects()];
    })
    .filter(x => x.width > 0.01);
  if (!rs.length) return null;
  let L = Infinity,
    T = Infinity,
    R = -Infinity,
    B = -Infinity;
  const tops = [];
  for (const x of rs) {
    L = Math.min(L, x.left);
    R = Math.max(R, x.right);
    T = Math.min(T, x.top);
    B = Math.max(B, x.bottom);
    const mid = (x.top + x.bottom) / 2;
    if (!tops.some(t => Math.abs(t - mid) < x.height * 0.45)) tops.push(mid);
  }
  const lines = tops.length;
  const fs = px(hs.fontSize);
  let lh = hs.lineHeight === 'normal' ? 0 : px(hs.lineHeight);
  const mids = tops.sort((a, b) => a - b);
  const seen =
    globalThis.__kitFits && !pre && lines > 1
      ? (mids[lines - 1] - mids[0]) / (lines - 1)
      : 0;
  const step =
    seen - lh > 1
      ? seen
      : /* small words on the lines of a larger text */ lh ||
        (lines > 1 ? (mids[lines - 1] - mids[0]) / (lines - 1) : B - T);
  const y = mids[0] - step / 2,
    h = lines > 1 ? mids[lines - 1] - mids[0] + step : step;
  const clip =
    hs.textOverflow === 'ellipsis' && hs.overflowX !== 'visible' && R - L > 0;
  const hb = host.getBoundingClientRect();
  const cut2 = clip && R > hb.right + 0.5;
  const al =
    {
      center: 'C',
      right: 'R',
      end: hs.direction === 'rtl' ? 'L' : 'R',
      '-webkit-center': 'C',
      '-webkit-right': 'R',
      justify: 'J',
    }[hs.textAlign] ?? 'L';
  const first =
    globalThis.__kitFits && lines > 1 && al === 'L' && !pre
      ? Math.min(
          ...rs
            .filter(
              x => Math.abs((x.top + x.bottom) / 2 - mids[0]) < x.height * 0.45
            )
            .map(x => x.left)
        ) - L
      : 0; // an icon stands before the first line
  let bk = host;
  while (/^inline$/.test(cssOf(bk).display) && bk.parentElement)
    bk = bk.parentElement;
  const bs = cssOf(bk),
    bb = bk.getBoundingClientRect(),
    b0 = bb.left + px(bs.borderLeftWidth) + px(bs.paddingLeft),
    b1 = bb.right - px(bs.borderRightWidth) - px(bs.paddingRight);
  const line1 =
    globalThis.__kitFits && lines > 1 && al === 'C' && !pre
      ? rs.filter(
          x => Math.abs((x.top + x.bottom) / 2 - mids[0]) < x.height * 0.45
        )
      : [];
  const gap = line1.length
    ? Math.min(...line1.map(x => x.left)) +
      Math.max(...line1.map(x => x.right)) -
      b0 -
      b1
    : 0;
  if (gap > 4) {
    L = b0;
    R = b1;
  } // and before a centered one, which is as wide as its block
  let clamp = 0;
  if (globalThis.__kitFits && lines > 1)
    for (let e = host, i = 0; e && i < 3; e = e.parentElement, i++) {
      const c = parseInt(cssOf(e).webkitLineClamp);
      if (c > 0) {
        if (c < lines) clamp = c;
        break;
      }
    } // the lines a box shows of a longer text
  if (clamp)
    return {
      k: 't',
      n: 'text',
      x: L,
      y,
      w: R - L,
      h: step * clamp,
      T: {
        t: text,
        g: segs.map(s => [s.n, s.st]),
        lh: +step.toFixed(3),
        fs,
        al,
        ln: clamp,
        tr: 1,
      },
    };
  return {
    k: 't',
    n: 'text',
    x: L,
    y,
    w: (cut2 ? hb.right : R) - L,
    h,
    T: {
      t: text,
      g: segs.map(s => [s.n, s.st]),
      lh: +step.toFixed(3),
      fs,
      al,
      ln: lines,
      ...(cut2
        ? { tr: 1 }
        : clip &&
            lines === 1 &&
            (hs.whiteSpace.startsWith('nowrap') || hs.textWrapMode === 'nowrap')
          ? { cl: 1 }
          : {}),
      ...(pre ? { pre: 1 } : {}),
      ...(globalThis.__kitFits &&
      lines > 1 &&
      al === 'L' &&
      /balance|pretty/.test(hs.textWrapStyle ?? '')
        ? { bal: 1 }
        : {}),
      ...(first > 2 || gap > 4 ? { in: +(first || gap).toFixed(1) } : {}),
      ...(globalThis.__kitFits && hs.textShadow && hs.textShadow !== 'none'
        ? { fx: shadows({ boxShadow: hs.textShadow }, '') ?? undefined }
        : {}),
      ...(hs.whiteSpace.startsWith('nowrap') || hs.textWrapMode === 'nowrap'
        ? { nw: 1 }
        : {}),
    },
  };
}

// --- boxes
const PROPS = [
  'display',
  'position',
  'flexDirection',
  'flexWrap',
  'justifyContent',
  'alignItems',
  'alignSelf',
  'justifySelf',
  'justifyItems',
  'flexGrow',
  'flexBasis',
  'columnGap',
  'rowGap',
  'textAlign',
  'verticalAlign',
  'float',
  'overflowX',
  'overflowY',
  'direction',
  'boxSizing',
  'writingMode',
  'zIndex',
];
function autos(el) {
  const o = {};
  if (!el.computedStyleMap) return o;
  const m = el.computedStyleMap();
  const g = p => {
    try {
      return m.get(p)?.toString();
    } catch {
      return undefined;
    }
  };
  for (const p of [
    'width',
    'height',
    'margin-left',
    'margin-right',
    'margin-top',
    'margin-bottom',
    'left',
    'right',
    'top',
    'bottom',
    'max-width',
    'min-width',
    'min-height',
  ])
    o[p] = g(p);
  const t = g('grid-template-columns'),
    u = g('grid-auto-columns');
  if (/fr\b/.test(t + u)) {
    o.cols = t;
    if (/fr\b/.test(u)) o.more = u;
  } // as written, so a share of the room can be told from a fixed column
  return o;
}
function radii(s, w, h) {
  const one = v => {
    const a = v.split(' ')[0];
    return a.endsWith('%') ? (Math.min(w, h) * parseFloat(a)) / 100 : px(a);
  };
  let r = [
    s.borderTopLeftRadius,
    s.borderTopRightRadius,
    s.borderBottomRightRadius,
    s.borderBottomLeftRadius,
  ]
    .map(one)
    .map(v => +Math.min(v, 9999).toFixed(2));
  return r.every(v => v === r[0]) ? r[0] : r;
}
function lineOn(el, root, ink) {
  for (let e = el; e; e = e.parentElement) {
    const d = cssOf(e);
    if (/underline|line-through/.test(d.textDecorationLine))
      return ink
        ? hex(d.textDecorationColor)
        : /underline/.test(d.textDecorationLine)
          ? 'U'
          : 'S';
    if (
      /^inline-./.test(d.display) ||
      d.float !== 'none' ||
      /absolute|fixed/.test(d.position) ||
      e === root
    )
      return undefined;
  }
}
function shadows(s, hue) {
  if (!s.boxShadow || s.boxShadow === 'none') return null;
  const out = [];
  for (const l of s.boxShadow.split(/,(?![^(]*\))/)) {
    const c =
      l.match(/(rgba?|color|hsla?|oklab|oklch)\([^)]*\)|#[0-9a-f]+/i)?.[0] ??
      'rgb(0,0,0)';
    const n = (l.replace(c, '').match(/-?[\d.]+px/g) ?? []).map(parseFloat);
    const h = hex(c);
    if (clear(h) || !n.some(Boolean)) continue;
    out.push({
      t: /inset/.test(l) ? 'I' : 'D',
      x: n[0],
      y: n[1],
      b: n[2] ?? 0,
      s: n[3] ?? 0,
      c: `~${h}|shadow|${hue}`,
    });
  }
  return out.length ? out : null;
}
function gradient(img, hue, w, h) {
  const m = img.match(/^(repeating-)?linear-gradient\((.*)\)$/s);
  if (!m) return null;
  const parts = m[2].split(/,(?![^(]*\))/).map(x => x.trim());
  let ang = 180;
  if (/deg$/.test(parts[0])) ang = parseFloat(parts.shift());
  else if (/^to /.test(parts[0]))
    ang =
      {
        'to top': 0,
        'to right': 90,
        'to bottom': 180,
        'to left': 270,
        'to top right': 45,
        'to bottom right': 135,
        'to bottom left': 225,
        'to top left': 315,
      }[parts.shift()] ?? 180;
  const stops = parts
    .map(p => {
      const c = p.match(
        /(rgba?|color|hsla?)\([^)]*\)|#[0-9a-f]+|transparent/i
      )?.[0];
      const fits = globalThis.__kitFits && w,
        a = (ang * Math.PI) / 180,
        len = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)) || 1;
      const ps = [
        ...p
          .replace(c ?? '', '')
          .matchAll(fits ? /(-?[\d.]+)(%|px)/g : /(-?[\d.]+)(%)/g),
      ].map(x => +x[1] / (x[2] === '%' ? 100 : len));
      return { c, ps };
    })
    .filter(x => x.c);
  if (globalThis.__kitFits && stops.some(x => x.ps.length)) {
    stops.forEach((x, i) => {
      if (!x.ps.length && (!i || i === stops.length - 1)) x.ps = [i ? 1 : 0];
    });
    stops.forEach((x, i) => {
      if (x.ps.length) return;
      const a = stops.slice(0, i).at(-1).ps.at(-1);
      let j = i;
      while (!stops[j].ps.length) j++;
      x.ps = [a + (stops[j].ps[0] - a) / (j - i + 1)];
    });
  } // a stop without a place stands between its neighbours
  const out = [];
  stops.forEach((x, i) => {
    const ps = x.ps.length
      ? x.ps
      : [stops.length > 1 ? i / (stops.length - 1) : 0];
    for (const p of ps)
      out.push([
        +Math.max(0, Math.min(1, p)).toFixed(4),
        `~${hex(x.c)}|grad|${hue}`,
      ]);
  });
  return out.length > 1 ? { ang, stops: out } : null;
}
const dataSvg = u => {
  const m = u.match(/url\("?data:image\/svg\+xml([^"]*)"?\)/s);
  if (!m) return null;
  let d = m[1];
  const b = /^;base64,/.test(d);
  d = d.replace(/^[^,]*,/, '');
  try {
    return b ? atob(d) : decodeURIComponent(d.replace(/\\"/g, '"'));
  } catch {
    return null;
  }
};

function paint(node, s, el, root, ctx) {
  const hue = hueOf(el, root, ctx);
  const w = node.w,
    h = node.h;
  const bg = hex(s.backgroundColor);
  const mask =
    s.maskImage && s.maskImage !== 'none'
      ? s.maskImage
      : s.webkitMaskImage && s.webkitMaskImage !== 'none'
        ? s.webkitMaskImage
        : null;
  if (mask) {
    const svg = dataSvg(mask);
    if (svg) {
      node.k = 'v';
      node.svg = svg;
      node.fit = s.maskSize ?? s.webkitMaskSize;
      node.ink = `~${bg}|icon|${hue}`;
      if (parseFloat(s.opacity) < 1) node.o = +parseFloat(s.opacity).toFixed(3);
      return;
    }
    warn(`mask image on .${node.n} not drawn`);
  }
  if (!clear(bg)) node.bg = `~${bg}|bg|${hue}`;
  if (s.backgroundImage !== 'none') {
    const layers = s.backgroundImage.split(
      /,(?=\s*(?:url|linear|radial|conic|repeating))/
    );
    const sizes = s.backgroundSize.split(',');
    for (const [i, l] of layers.entries()) {
      const svg = dataSvg(l);
      const g = gradient(l.trim(), hue, w, h);
      const thin =
          g &&
          globalThis.__kitFits &&
          layers.length === 1 &&
          s.backgroundRepeat === 'no-repeat' &&
          g.stops.every(q => q[1] === g.stops[0][1]) &&
          sizes[0]
            .trim()
            .split(' ')
            .map((v, j) =>
              /px$/.test(v)
                ? parseFloat(v)
                : /%$/.test(v)
                  ? ((j ? h : w) * parseFloat(v)) / 100
                  : 0
            ),
        at =
          thin &&
          s.backgroundPosition
            .split(' ')
            .map((v, j) =>
              /%$/.test(v)
                ? (((j ? h : w) - thin[j]) * parseFloat(v)) / 100
                : parseFloat(v)
            );
      if (
        thin?.length === 2 &&
        thin.every(v => v > 0) &&
        at.every(Number.isFinite) &&
        thin[0] * thin[1] < w * h * 0.5
      ) {
        (node.lines ??= []).push({
          k: 'g',
          n: 'line',
          x: node.x + at[0],
          y: node.y + at[1],
          w: thin[0],
          h: thin[1],
          abs: 1,
          css: {},
          au: {},
          mg: [0, 0, 0, 0],
          pd: [0, 0, 0, 0],
          bg: g.stops[0][1].replace('|grad|', '|border|'),
        });
        continue;
      } // one line, such as a gutter's
      if (
        g &&
        globalThis.__kitFits &&
        sizes[i % sizes.length]
          .trim()
          .split(' ')
          .some((v, j) => /px$/.test(v) && parseFloat(v) < (j ? h : w) - 1.5)
      ) {
        warn(`a pattern of gradients on .${node.n} not drawn`);
        continue;
      } // lines or dots that repeat
      if (svg)
        (node.over ??= []).push({
          svg,
          size: s.backgroundSize,
          pos: s.backgroundPosition,
        });
      else if (g) (node.gr ??= []).push(g);
      else if (/^url/.test(l.trim())) {
        const u = l.match(/url\("?([^")]+)"?\)/)?.[1];
        if (u) node.img = u;
      } else
        warn(`background ${l.trim().slice(0, 50)} on .${node.n} not drawn`);
    }
  }
  const sides = ['Top', 'Right', 'Bottom', 'Left'].map(d => ({
    w:
      s[`border${d}Style`] === 'none' || s[`border${d}Style`] === 'hidden'
        ? 0
        : px(s[`border${d}Width`]),
    c: hex(s[`border${d}Color`]),
    st: s[`border${d}Style`],
  }));
  node.bw = sides.map(x => x.w);
  const vis = sides.filter(x => x.w && !clear(x.c));
  if (vis.length) {
    const inner = [w - sides[1].w - sides[3].w, h - sides[0].w - sides[2].w];
    const colors = [...new Set(vis.map(x => x.c))];
    if (inner[0] < 0.5 && inner[1] < 0.5 && vis.length < 4) {
      // a CSS triangle
      const [t, r, b, l] = sides.map(x => x.w);
      const cx = l,
        cy = t;
      const tri = {
        0: `0,0 ${w},0 ${cx},${cy}`,
        1: `${w},0 ${w},${h} ${cx},${cy}`,
        2: `0,${h} ${w},${h} ${cx},${cy}`,
        3: `0,0 0,${h} ${cx},${cy}`,
      };
      const i = sides.findIndex(x => x.w && !clear(x.c));
      node.k = 'v';
      node.svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polygon points="${tri[i]}" fill="#000"/></svg>`;
      node.ink = `~${sides[i].c}|border|${hue}`;
      delete node.bg;
      return;
    }
    if (
      vis.length < 4 &&
      colors.length === 1 &&
      vis.every(x => x.w === vis[0].w && x.st === 'solid') &&
      Math.abs(w - h) < 0.5 &&
      !node.bg &&
      !node.gr &&
      (/^(after|before)$/.test(node.n) || !el.childNodes.length)
    ) {
      // a spinner: a round box with some of its sides
      const q = radii(s, w, h),
        bw = vis[0].w,
        R = (w - bw) / 2,
        on = sides.map(x => x.w > 0 && !clear(x.c));
      if (!Array.isArray(q) && q >= w / 2 - 0.5 && R > 0) {
        const at = a =>
          `${(w / 2 + R * Math.cos((a * Math.PI) / 180)).toFixed(3)} ${(h / 2 + R * Math.sin((a * Math.PI) / 180)).toFixed(3)}`;
        let d = '';
        on.forEach((v, i) => {
          if (!v || on[(i + 3) % 4]) return;
          let n = 1;
          while (on[(i + n) % 4]) n++;
          const a = i * 90 - 135,
            b = a + n * 90;
          d += `M${at(a)}A${R} ${R} 0 ${n > 2 ? 1 : 0} 1 ${at(b)}`;
        }); // each side covers a quarter turn
        node.k = 'v';
        node.svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="#000" stroke-width="${bw}"/></svg>`;
        node.ink = `~${colors[0]}|border|${hue}`;
        return;
      }
    }
    const main = colors
      .map(c => [c, vis.filter(x => x.c === c).length])
      .sort((a, b) => b[1] - a[1])[0][0];
    node.st = {
      c: `~${main}|border|${hue}`,
      w: sides.map(x =>
        x.c === main || !x.w ? x.w * (x.c === main ? 1 : 0) : 0
      ),
    };
    const d = vis.find(x => x.c === main).st;
    if (d === 'dashed' || d === 'dotted') node.st.d = d === 'dashed' ? 1 : 2;
    for (const c of colors)
      if (c !== main)
        node.st2 = {
          c: `~${c}|border|${hue}`,
          w: sides.map(x => (x.c === c ? x.w : 0)),
        };
  }
  const r = radii(s, w, h);
  if (Array.isArray(r) ? r.some(Boolean) : r) node.r = r;
  const fx = shadows(s, hue);
  if (fx) node.fx = fx;
  const glass =
    globalThis.__kitFits &&
    node.bg &&
    (s.backdropFilter ?? '').match(/blur\(([\d.]+)px\)/);
  if (glass && !/^~#.{6}ff/.test(node.bg))
    (node.fx ??= []).push({ t: 'B', b: 2 * glass[1] }); // what is behind it is blurred
  // Figma gives the shadow of a see-through box to what is inside it, so the box takes the color of the surface it sits on
  if (fx && !node.bg && !node.gr && fx.some(f => f.t === 'D' && f.b > 0))
    for (
      let e = el.parentElement;
      e && e !== document.body;
      e = e.parentElement
    ) {
      const c = hex(cssOf(e).backgroundColor);
      if (c.endsWith('ff') || c.length === 7) {
        node.bg = `~${c}|bg|`;
        break;
      }
    }
  if (
    s.outlineStyle !== 'none' &&
    px(s.outlineWidth) &&
    !clear(hex(s.outlineColor)) &&
    s.outlineStyle !== 'auto'
  )
    node.ol = {
      w: px(s.outlineWidth),
      o: px(s.outlineOffset),
      c: `~${hex(s.outlineColor)}|border|${hue}`,
    };
  if (parseFloat(s.opacity) < 1) node.o = +parseFloat(s.opacity).toFixed(3);
  if (
    /hidden|clip|auto|scroll/.test(s.overflowX) ||
    /hidden|clip|auto|scroll/.test(s.overflowY)
  )
    node.cl = 1;
  if (s.clipPath && s.clipPath !== 'none')
    warn(`clip-path on .${node.n} not drawn`);
}
function rotation(s) {
  if (!s.transform || s.transform === 'none') {
    const r = s.rotate;
    return r && r !== 'none' ? parseFloat(r) : 0;
  }
  const m = s.transform.match(/matrix\(([^)]+)\)/);
  if (!m) return 0;
  const [a, b] = m[1].split(',').map(Number);
  return +((Math.atan2(b, a) * 180) / Math.PI).toFixed(2);
}
function boxOf(el, s) {
  const r = el.getBoundingClientRect();
  const rot = rotation(s);
  const o = { x: r.left, y: r.top, w: r.width, h: r.height };
  if (rot % 180) {
    const w = el.offsetWidth ?? r.width,
      h = el.offsetHeight ?? r.height;
    o.x = r.left + r.width / 2 - w / 2;
    o.y = r.top + r.height / 2 - h / 2;
    o.w = w;
    o.h = h;
  }
  if (rot) o.rot = rot;
  return o;
}
/** The number that counter(name) shows in front of an element. */
function counted(el, name) {
  const at = (e, p) =>
    +(cssOf(e)[p].match(new RegExp(`(?:^| )${name} (-?\\d+)`))?.[1] ?? NaN);
  let top = el.parentElement;
  while (top && isNaN(at(top, 'counterReset'))) top = top.parentElement;
  let n = top ? at(top, 'counterReset') : 0;
  for (const e of (top ?? document.body).querySelectorAll('*')) {
    n += at(e, 'counterIncrement') || 0;
    if (e === el) break;
  }
  return n;
}
function pseudo(el, which, root, ctx) {
  const ps = cssOf(el, which);
  if (!wanted(ps)) return null;
  const span = document.createElement('span');
  let css = '';
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    if (!/^(transition|animation|content|-webkit-locale)/.test(p))
      css += `${p}:${ps.getPropertyValue(p)};`;
  }
  const quotes =
    ps.quotes === 'auto'
      ? ['“', '”']
      : ((ps.quotes ?? '').match(/"[^"]*"/g)?.map(q => q.slice(1, -1)) ?? []);
  const txt = ps.content
    .replace(/^counter\(([\w-]+)\)$/, (_, c) => `"${counted(el, c)}"`)
    .replace(/^open-quote$/, `"${quotes[0] ?? ''}"`)
    .replace(/^close-quote$/, `"${quotes[1] ?? ''}"`)
    .replace(/^no-(open|close)-quote$/, '""')
    .replace(/^("(?:[^"\\]|\\.)*")\s*\/.*$/s, '$1')
    .replace(/^"(.*)"$/s, '$1')
    .replace(/^counter.*$/, '')
    .replace(/^url.*$/, '')
    .replace(/\\a ?/gi, '\n');
  const isText = txt && !/[\ue000-\uf8ff]/.test(txt);
  span.style.cssText = css + 'transition:none;animation:none;';
  span.style.display = ps.display;
  if (txt) span.textContent = txt;
  const host = VOID.has(el.tagName) ? null : el;
  if (!host) return null;
  const hb = host.getBoundingClientRect();
  host.setAttribute('data-kit-np', which);
  if (which === '::before') host.prepend(span);
  else host.append(span);
  const ss = cssOf(span),
    pos = ss.position,
    zi = ss.zIndex; // ps is live and goes blank once the real pseudo-element is hidden
  const ha = host.getBoundingClientRect();
  if (
    (ss.position === 'absolute' || ss.position === 'fixed') &&
    Math.abs(ha.left - hb.left) > 1
  )
    warn(
      `${which} of ${el.className} moves its host while it is measured, look at its place`
    );
  const b = boxOf(span, ss);
  const hue = hueOf(el, root, ctx);
  if (
    globalThis.__kitFits &&
    ss.position === 'absolute' &&
    cssOf(host).position !== 'static'
  )
    b.y -= ha.top - hb.top; // the host itself moved, by a margin that now collapses through it
  const node = {
    k: 'f',
    n: which.slice(2),
    ...b,
    css: pick(ss),
    au: {},
    kids: [],
    pd: pads(ss),
  };
  paint(node, ss, el, root, ctx);
  if (isText && node.k === 'f') {
    const t = textRun([...span.childNodes], span, root, ctx);
    if (t) {
      for (const g of t.T.g) g[1].c = g[1].c.replace(/\|[^|]*$/, '|' + hue);
      if (!node.bg && !node.st && !node.fx) {
        Object.assign(t, { n: which.slice(2), css: node.css });
        span.remove();
        host.removeAttribute('data-kit-np');
        return t;
      }
      node.kids.push(t);
    }
  }
  span.remove();
  host.removeAttribute('data-kit-np');
  if (
    node.k === 'f' &&
    !node.bg &&
    !node.st &&
    !node.fx &&
    !node.ol &&
    !node.gr &&
    !node.kids.length &&
    !node.over &&
    !node.img
  )
    return null;
  if (pos === 'absolute' || pos === 'fixed') node.abs = 1;
  node.z = parseInt(zi) || 0;
  return node;
}
const VOID = new Set([
  'INPUT',
  'IMG',
  'TEXTAREA',
  'SELECT',
  'PROGRESS',
  'HR',
  'CANVAS',
  'VIDEO',
  'IFRAME',
]);
const pick = s => Object.fromEntries(PROPS.map(p => [p, s[p]]));
const pads = s => [
  px(s.paddingTop),
  px(s.paddingRight),
  px(s.paddingBottom),
  px(s.paddingLeft),
];

export function iconName(el) {
  const c = [...el.classList];
  if (
    c.some(x => /^fa(s|r|b|-solid|-regular|-brands)?$/.test(x)) ||
    c.some(x => x.startsWith('fa-'))
  ) {
    const n = c.find(
      x =>
        x.startsWith('fa-') &&
        !/^fa-(solid|regular|brands|fa[srb]|fw|lg|xs|sm|xl|2xl|2xs|\dx|spin|spin-(pulse|reverse)|pulse|beat|beat-fade|fade|bounce|shake|flip|flip-(horizontal|vertical|both)|rotate-(90|180|270|by)|inverse|stack|stack-[12]x|border|pull-(left|right|start|end)|li|ul|width-auto)$/.test(
          x
        )
    );
    const st =
      c.includes('far') || c.includes('fa-regular')
        ? 'regular'
        : c.includes('fab') || c.includes('fa-brands')
          ? 'brands'
          : 'solid';
    return n ? `fa/${st}/${n.slice(3)}` : null;
  }
  return null;
}
/** In a template, a drawing with room around it stands in a frame that has its background. */
function padded(art, el, s, root, ctx) {
  const pd = pads(s);
  if (
    !globalThis.__kitFits ||
    !art ||
    Array.isArray(art) ||
    !pd.some(v => v > 0.5)
  )
    return art;
  const f = {
    k: 'f',
    n: 'drawing',
    ...boxOf(el, s),
    css: pick(s),
    au: autos(el),
    pd,
    kids: [art],
  };
  paint(f, s, el, root, ctx);
  const [t, r, b, l] = pd.map((v, i) => v + (f.bw?.[i] ?? 0));
  Object.assign(art, {
    x: f.x + l,
    y: f.y + t,
    w: f.w - l - r,
    h: f.h - t - b,
    css: {},
    au: {},
    mg: [0, 0, 0, 0],
  });
  art.svg = art.svg
    .replace(/ width="[^"]*"/, ` width="${art.w}"`)
    .replace(/ height="[^"]*"/, ` height="${art.h}"`);
  return f;
}
function svgNode(el, root, ctx) {
  // inline every painted property, so the SVG stands alone
  const c = el.cloneNode(true);
  const a = [el, ...el.querySelectorAll('*')],
    b = [c, ...c.querySelectorAll('*')];
  const hue = hueOf(el, root, ctx);
  const inks = {};
  a.forEach((e, i) => {
    const s = cssOf(e),
      t = b[i];
    if (!t.setAttribute) return;
    if (s.display === 'none' || s.visibility === 'hidden') {
      t.setAttribute('data-gone', '1');
      return;
    }
    if (
      /^(g|svg|defs|clipPath|mask|title|desc|linearGradient|stop)$/.test(
        e.tagName
      )
    ) {
      if (e.tagName === 'stop') t.setAttribute('stop-color', s.stopColor);
      if (parseFloat(s.opacity) < 1) t.setAttribute('opacity', s.opacity);
      return;
    }
    for (const [p, attr] of [
      ['fill', 'fill'],
      ['stroke', 'stroke'],
    ]) {
      const v = s[p];
      if (v === 'none' || /^url/.test(v)) {
        t.setAttribute(
          attr,
          v === 'none' ? 'none' : (e.getAttribute(attr) ?? v)
        );
        continue;
      }
      const h = hex(v);
      const op = parseFloat(s[p + 'Opacity']);
      if (clear(h)) {
        t.setAttribute(attr, 'none');
        continue;
      }
      const key = h.slice(0, 7);
      inks[
        key +
          (e.tagName === 'text' || e.tagName === 'tspan'
            ? '|text'
            : p === 'stroke'
              ? '|border'
              : '|bg')
      ] = 1;
      t.setAttribute(attr, key);
      const al = (parseInt(h.slice(7), 16) / 255) * (isNaN(op) ? 1 : op);
      if (al < 0.999) t.setAttribute(attr + '-opacity', al.toFixed(3));
    }
    if (s.stroke !== 'none') {
      t.setAttribute('stroke-width', px(s.strokeWidth));
      if (s.strokeDasharray !== 'none')
        t.setAttribute(
          'stroke-dasharray',
          s.strokeDasharray.replace(/px/g, '')
        );
      if (s.strokeLinecap !== 'butt')
        t.setAttribute('stroke-linecap', s.strokeLinecap);
      if (s.strokeLinejoin !== 'miter')
        t.setAttribute('stroke-linejoin', s.strokeLinejoin);
    }
    if (parseFloat(s.opacity) < 1) t.setAttribute('opacity', s.opacity);
    if (e.tagName === 'text' || e.tagName === 'tspan') {
      t.setAttribute('font-family', family(s.fontFamily));
      t.setAttribute('font-size', px(s.fontSize));
      t.setAttribute('font-weight', s.fontWeight);
      if (s.textAnchor !== 'start') t.setAttribute('text-anchor', s.textAnchor);
      if (/underline/.test(s.textDecorationLine))
        t.setAttribute('text-decoration', 'underline');
      if (
        globalThis.__kitFits &&
        e.tagName === 'text' &&
        /^stroke/.test(s.paintOrder) &&
        s.stroke !== 'none'
      )
        t.setAttribute('data-halo', '1');
    }
    for (const at of ['class', 'style', 'tabindex', 'role', 'focusable'])
      t.removeAttribute(at);
  });
  // Figma reads neither pathLength nor a dash offset, so a circle drawn as one dash becomes an arc
  a.forEach((e, i) => {
    const s = cssOf(e),
      t = b[i];
    if (
      !e.getTotalLength ||
      s.stroke === 'none' ||
      s.strokeDasharray === 'none' ||
      !t.getAttribute
    )
      return;
    const unit = parseFloat(e.getAttribute('pathLength')),
      real = e.getTotalLength(),
      f = unit ? real / unit : 1;
    let d = s.strokeDasharray.split(/[ ,]+/).map(v => px(v) * f);
    if (d.length % 2) d = [...d, ...d];
    t.removeAttribute('pathLength');
    t.setAttribute('stroke-dasharray', d.map(v => +v.toFixed(3)).join(' '));
    if (e.tagName !== 'circle' || d.length !== 2 || d[0] + d[1] < real - 0.5)
      return;
    if (d[0] >= real - 0.01) {
      t.removeAttribute('stroke-dasharray');
      return;
    }
    if (d[0] < 0.01) {
      t.setAttribute('data-gone', '1');
      return;
    }
    const cx = e.cx.baseVal.value,
      cy = e.cy.baseVal.value,
      R = px(s.r) || e.r.baseVal.value,
      a0 = (-px(s.strokeDashoffset) * f) / R,
      a1 = a0 + d[0] / R,
      at = q =>
        `${(cx + R * Math.cos(q)).toFixed(3)} ${(cy + R * Math.sin(q)).toFixed(3)}`;
    const arc = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    for (const q of t.attributes)
      if (!/^(cx|cy|r|stroke-dasharray|stroke-dashoffset)$/.test(q.name))
        arc.setAttribute(q.name, q.value);
    arc.setAttribute(
      'd',
      `M${at(a0)}A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${at(a1)}`
    );
    t.replaceWith(arc);
  });
  c.querySelectorAll('[data-gone],title,desc,script').forEach(e => e.remove());
  if (globalThis.__kitFits) {
    // two stops at one place, which Figma takes for one, and a middle line it does not know
    for (const g of c.querySelectorAll('linearGradient')) {
      const q = [...g.querySelectorAll('stop')],
        at = s =>
          parseFloat(s.getAttribute('offset')) /
            (/%/.test(s.getAttribute('offset')) ? 100 : 1) || 0;
      if (!q.some((s, i) => i && at(s) === at(q[i - 1]))) continue;
      q.forEach((s, i) => {
        if (q[i + 1] && at(q[i + 1]) === at(s))
          s.setAttribute('offset', Math.max(0, at(s) - 0.0002));
      });
      for (const [s, v] of [
        [q[0], 0],
        [q.at(-1), 1],
      ])
        if (Math.abs(at(s) - v) > 0.001) {
          const o = s.cloneNode();
          o.setAttribute('offset', v);
          g[v ? 'append' : 'prepend'](o);
        }
    }
    for (const t of c.querySelectorAll('text[dominant-baseline]')) {
      const by =
        { central: 0.355, middle: 0.27 }[t.getAttribute('dominant-baseline')] *
        parseFloat(t.getAttribute('font-size'));
      if (by) {
        for (const q of [t, ...t.querySelectorAll('tspan[y]')])
          q.setAttribute('y', (parseFloat(q.getAttribute('y')) || 0) + by);
        t.removeAttribute('dominant-baseline');
      }
    }
  }
  for (const t of c.querySelectorAll('[data-halo]')) {
    t.before(t.cloneNode(true));
    for (const q of [t, ...t.querySelectorAll('tspan')])
      for (const at of [
        'stroke',
        'stroke-width',
        'stroke-linejoin',
        'stroke-linecap',
        'stroke-opacity',
      ])
        q.removeAttribute(at);
  } // its outline lies under the letters, and Figma draws it over them
  const r = el.getBoundingClientRect();
  for (const at of [
    'class',
    'style',
    'role',
    'tabindex',
    'aria-hidden',
    'focusable',
  ])
    c.removeAttribute(at);
  if (!c.getAttribute('viewBox'))
    c.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
  const turn = rotation(cssOf(el));
  if (turn) {
    const [vx, vy, vw, vh] = c
        .getAttribute('viewBox')
        .split(/[ ,]+/)
        .map(Number),
      k = Math.max(
        vw / (px(cssOf(el).width) || r.width),
        vh / (px(cssOf(el).height) || r.height)
      ),
      mx = vx + vw / 2,
      my = vy + vh / 2;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `rotate(${turn} ${mx} ${my})`);
    g.append(...c.childNodes);
    c.append(g);
    c.setAttribute(
      'viewBox',
      `${mx - (r.width * k) / 2} ${my - (r.height * k) / 2} ${r.width * k} ${r.height * k}`
    );
  }
  c.setAttribute('width', r.width);
  c.setAttribute('height', r.height);
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  for (const e of c.querySelectorAll('*')) {
    for (const at of [
      'class',
      'style',
      'tabindex',
      'role',
      'name',
      'focusable',
    ])
      e.removeAttribute(at);
    if (e.tagName === 'path' || e.tagName === 'line') {
      e.removeAttribute('width');
      e.removeAttribute('height');
    }
    if (e.tagName === 'line') {
      e.removeAttribute('x');
      e.removeAttribute('y');
    }
  }
  for (let n = 1; n;) {
    n = 0;
    for (const g of c.querySelectorAll('g'))
      if (!g.children.length) {
        g.remove();
        n++;
      }
  }
  const str = c.outerHTML
    .replace(/ (aria|data)-[\w-]+="[^"]*"/g, '')
    .replace(/&nbsp;/g, '\u00a0');
  const multi = Object.keys(inks);
  // colors stay in the SVG as light hexes; 'inks' pairs each with its dark value through the element order
  const order = a.map(e => {
    const s = cssOf(e);
    return [s.fill, s.stroke].map(v =>
      v === 'none' || /^url/.test(v) ? 0 : hex(v)
    );
  });
  return {
    k: 'v',
    n: 'graphic',
    x: r.left,
    y: r.top,
    w: r.width,
    h: r.height,
    svg: str,
    inks: multi.map(k => k.split('|')),
    order: '^' + JSON.stringify(order),
    hue,
  };
}

function inputText(el, s, root, ctx) {
  const t =
    el.tagName === 'SELECT'
      ? (el.selectedOptions[0]?.textContent ?? '')
      : el.value ||
        el.placeholder ||
        { submit: 'Submit', reset: 'Reset' }[el.type] ||
        '';
  const ph = el.tagName !== 'SELECT' && !el.value;
  if (!t) return null;
  const st = ph ? cssOf(el, '::placeholder') : s;
  const seg = segStyle(s, 'text', hueOf(el, root, ctx), el);
  let col = hex(st.color);
  const op = ph ? parseFloat(st.opacity) : 1;
  if (op < 1)
    col =
      col.slice(0, 7) +
      Math.round(parseInt(col.slice(7), 16) * op)
        .toString(16)
        .padStart(2, '0');
  seg.c = `~${col}|text|${hueOf(el, root, ctx)}`;
  const b = el.getBoundingClientRect(),
    p = pads(s),
    bw = ['Top', 'Right', 'Bottom', 'Left'].map(d => px(s[`border${d}Width`]));
  const lh = px(s.lineHeight) || px(s.fontSize) * 1.5;
  const x = b.left + bw[3] + p[3],
    w = b.width - bw[1] - bw[3] - p[1] - p[3];
  cv.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  const shown = el.type === 'password' && !ph ? '•'.repeat(t.length) : t;
  const lines =
    el.tagName === 'TEXTAREA'
      ? Math.max(
          1,
          shown
            .split('\n')
            .reduce(
              (n, l) => n + Math.max(1, Math.ceil(cv.measureText(l).width / w)),
              0
            )
        )
      : 1;
  const multi = el.tagName === 'TEXTAREA';
  const y = multi
    ? b.top + bw[0] + p[0]
    : b.top + bw[0] + p[0] + (b.height - bw[0] - bw[2] - p[0] - p[2] - lh) / 2;
  const al = { center: 'C', right: 'R', end: 'R' }[s.textAlign] ?? 'L';
  return {
    k: 't',
    n: ph ? 'placeholder' : 'value',
    x,
    y,
    w,
    h: lh * lines,
    fillw: 1,
    T: {
      t: shown,
      g: [[shown.length, seg]],
      lh: +lh.toFixed(3),
      fs: px(s.fontSize),
      al,
      ln: lines,
      tr: multi ? 0 : 1,
    },
  };
}
function nativeCheck(el, s, r) {
  const on = el.checked || el.indeterminate;
  const acc =
    s.accentColor && s.accentColor !== 'auto'
      ? hex(s.accentColor).slice(0, 7)
      : '#0075ff';
  const w = r.width,
    h = r.height;
  const radio = el.type === 'radio';
  const dis = el.disabled;
  const line = dis ? '#c0c0c0' : '#767676';
  const mark = el.indeterminate
    ? '<path d="M3 5.75h7v1.5H3z" fill="#fff"/>'
    : '<path d="M10.5 3.6 5.4 9.1 2.6 6.3" fill="none" stroke="#fff" stroke-width="1.6"/>';
  const svg = radio
    ? `<circle cx="6.5" cy="6.5" r="6" fill="#fff" stroke="${on ? acc : line}"/>${on ? `<circle cx="6.5" cy="6.5" r="4" fill="${acc}"/>` : ''}`
    : on
      ? `<rect width="13" height="13" rx="2.5" fill="${dis ? '#c0c0c0' : acc}"/>${mark}`
      : `<rect x=".5" y=".5" width="12" height="12" rx="2" fill="#fff" stroke="${line}"/>`;
  return {
    k: 'v',
    n: radio ? 'native-radio' : 'native-checkbox',
    x: r.left,
    y: r.top,
    w,
    h,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 13 13">${svg}</svg>`,
    inks: [],
    order: '^[]',
  };
}

const lineCount = el => {
  const r = document.createRange();
  r.selectNodeContents(el);
  const t = [];
  for (const x of r.getClientRects()) {
    const m = (x.top + x.bottom) / 2;
    if (x.width > 0.5 && !t.some(v => Math.abs(v - m) < x.height * 0.6))
      t.push(m);
  }
  return t.length;
};
const roman = n =>
  [
    [1000, 'm'],
    [900, 'cm'],
    [500, 'd'],
    [400, 'cd'],
    [100, 'c'],
    [90, 'xc'],
    [50, 'l'],
    [40, 'xl'],
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ].reduce((o, [v, r]) => {
    while (n >= v) {
      o += r;
      n -= v;
    }
    return o;
  }, '');
const alpha = n => {
  let o = '';
  for (; n > 0; n = Math.floor((n - 1) / 26))
    o = String.fromCharCode(97 + ((n - 1) % 26)) + o;
  return o;
};
/** A list item's bullet or number, placed where Chrome paints an outside marker. */
function marker(el, s, b, root, ctx) {
  const type = s.listStyleType;
  if (type === 'none' || s.listStyleImage !== 'none') return null;
  if (s.listStylePosition !== 'outside') {
    warn('list marker inside the text is not drawn');
    return null;
  }
  const r = document.createRange();
  r.selectNodeContents(el);
  const line = [...r.getClientRects()].find(
    x => x.width > 0.5 && x.height > 0.5
  );
  if (!line) return null;
  const ms = cssOf(el, '::marker'),
    fs = px(ms.fontSize) || px(s.fontSize),
    left = b.x + px(s.borderLeftWidth) + px(s.paddingLeft),
    mid = (line.top + line.bottom) / 2;
  const c = `~${hex(ms.color)}|text|${hueOf(el, root, ctx)}`;
  cv.font = `${ms.fontWeight} ${fs}px ${ms.fontFamily}`;
  const up = Math.round(cv.measureText('x').fontBoundingBoxAscent),
    down = Math.round(cv.measureText('x').fontBoundingBoxDescent);
  const base = { css: {}, au: {}, mg: [0, 0, 0, 0], abs: 1, z: 0 };
  if (/^(disc|circle|square)$/.test(type)) {
    const off = Math.floor((up * 2) / 3),
      d = Math.floor((off + 1) / 2);
    const o = {
      ...base,
      k: 'f',
      n: 'bullet',
      x: left - off - 8,
      y: mid - (up + down) / 2 + Math.floor((3 * (up - off)) / 2),
      w: d,
      h: d,
      pd: [0, 0, 0, 0],
      bw: [0, 0, 0, 0],
      kids: [],
    };
    if (type !== 'square') o.r = 9999;
    if (type === 'circle')
      o.st = { c: c.replace('|text|', '|border|'), w: [1, 1, 1, 1] };
    else o.bg = c.replace('|text|', '|bg|');
    return o;
  }
  const ol = el.parentElement;
  const items = [...ol.children].filter(x => x.tagName === 'LI');
  let n = ol.reversed ? items.length : (ol.start ?? 1);
  if (ol.reversed && ol.hasAttribute('start')) n = ol.start;
  for (const x of items) {
    if (x.hasAttribute('value')) n = x.value;
    if (x === el) break;
    n += ol.reversed ? -1 : 1;
  }
  const str = {
    decimal: n,
    'decimal-leading-zero': String(n).padStart(2, '0'),
    'lower-alpha': alpha(n),
    'lower-latin': alpha(n),
    'upper-alpha': alpha(n).toUpperCase(),
    'upper-latin': alpha(n).toUpperCase(),
    'lower-roman': roman(n),
    'upper-roman': roman(n).toUpperCase(),
  }[type];
  if (str === undefined) {
    warn(`list marker ${type} not drawn`);
    return null;
  }
  const t = str + '.',
    w = cv.measureText(t).width,
    sp = cv.measureText(' ').width,
    lh = px(s.lineHeight) || fs * 1.5;
  const seg = segStyle(ms, 'text', hueOf(el, root, ctx), el);
  delete seg.d;
  return {
    ...base,
    k: 't',
    n: 'number',
    x: left - sp - w,
    y: mid - lh / 2,
    w,
    h: lh,
    T: {
      t,
      g: [[t.length, seg]],
      lh: +lh.toFixed(3),
      fs,
      al: 'R',
      ln: 1,
      nw: 1,
    },
  };
}
function marksFor(el, ctx) {
  return ctx.marks?.get(el) ?? [];
}
export function walk(el, root, ctx, top = false) {
  if (el.nodeType !== 1 || SKIP.has(el.tagName)) return null;
  const s = cssOf(el);
  if (s.display === 'none') return null;
  // a part hidden in place, such as a loading button's label, keeps its room
  const ghost = !top && !ctx.inGhost && hiddenBox(el, s);
  if (
    ghost &&
    (s.position === 'absolute' || s.position === 'fixed' || el.offsetWidth <= 1)
  )
    return null;
  if (ghost) ctx = { ...ctx, inGhost: 1 };
  const mk = marksFor(el, ctx);
  const abs = s.position === 'absolute' || s.position === 'fixed';
  const fin = n => {
    if (!n) return n;
    if (ghost) n.o = 0.0001;
    if (mk.length) n.mk = mk;
    n.css ??= pick(s);
    n.au ??= autos(el);
    n.mg = [s.marginTop, s.marginRight, s.marginBottom, s.marginLeft].map(
      v => parseFloat(v) || 0
    );
    if (abs) {
      n.abs = 1;
    }
    n.z = parseInt(s.zIndex) || 0;
    if (el.dataset?.kitMode) n.mode = el.dataset.kitMode;
    if (el.dataset?.kitTheme) n.tm = el.dataset.kitTheme;
    if (el.dataset?.kitPin) n.pin = el.dataset.kitPin.split(' ');
    if (el.dataset?.kitFill !== undefined) n.kf = 1;
    if (el.dataset?.kitKeep) {
      n.keep = el.dataset.kitKeep.split(' ');
      const most = parseFloat(s.maxWidth);
      if (n.keep.includes('most-width') && most)
        n.most =
          most -
          [
            s.paddingLeft,
            s.paddingRight,
            s.borderLeftWidth,
            s.borderRightWidth,
          ].reduce((a, v) => a + (parseFloat(v) || 0), 0);
    }
    return n;
  };
  if (s.display === 'contents') {
    return [...el.childNodes].flatMap(c =>
      c.nodeType === 1 ? (walk(c, root, ctx) ?? []) : []
    );
  }
  if (!top || ctx.nestTop) {
    const undo = globalThis.__kitUndo,
      at = undo?.at();
    const kit = marksFor(el, ctx).some(m => m.kind === 'text')
      ? null
      : kitAt(el, ctx);
    /* Figma links no property to a layer inside an instance */ const open =
      kit &&
      [...(ctx.marks ?? [])].some(([m, ks]) =>
        m === el ? [ks].flat().some(k => k.kind === 'slot') : el.contains(m)
      ); // a slot is no instance itself
    if (kit && !open && !(top && kit.s.name === ctx.setName)) {
      const n = kitNode(el, kit, root, ctx, s);
      undo?.back(at);
      /* what a spec changed to measure would move the rest of the page */ if (
        n
      )
        return fin(n);
    } else undo?.back(at);
  }
  if (el.tagName === 'svg') {
    const pic = globalThis.__kitPicture?.(el);
    if (pic) {
      const r = el.getBoundingClientRect(),
        pd = pads(s);
      if (pd.some(v => v > 0.5)) {
        const f = {
          k: 'f',
          n: nameOf(el, ctx),
          ...boxOf(el, s),
          css: pick(s),
          au: autos(el),
          pd,
          kids: [],
        };
        paint(f, s, el, root, ctx);
        const [t, a, q, l] = pd.map((v, i) => v + (f.bw?.[i] ?? 0));
        f.kids = [
          {
            k: 'g',
            n: 'picture',
            x: f.x + l,
            y: f.y + t,
            w: f.w - l - a,
            h: f.h - t - q,
            img: pic,
            fitimg: 'cover',
            css: {},
            au: {},
            mg: [0, 0, 0, 0],
          },
        ];
        return fin(f);
      }
      /* a drawing in a frame of its own */ return fin({
        k: 'g',
        n: 'picture',
        x: r.left,
        y: r.top,
        w: r.width,
        h: r.height,
        img: pic,
        fitimg: 'cover',
        ...(parseFloat(s.opacity) < 1 ? { o: parseFloat(s.opacity) } : {}),
      });
    }
    const art = padded(svgNode(el, root, ctx), el, s, root, ctx),
      rd =
        globalThis.__kitFits && art && !Array.isArray(art)
          ? radii(s, el.clientWidth, el.clientHeight)
          : 0;
    if (rd) art.rnd = rd;
    return fin(art);
  }
  const ic = el.tagName === 'I' || el.tagName === 'SPAN' ? iconName(el) : null;
  if (ic) {
    const r = el.getBoundingClientRect();
    const fs = px(s.fontSize);
    const w = fs * 1.25,
      h = fs;
    const rot = rotation(s);
    return fin({
      k: 'i',
      n: 'glyph',
      i: ic,
      x: r.left + r.width / 2 - w / 2,
      y: r.top + r.height / 2 - h / 2,
      w,
      h,
      ...(rot ? { rot } : {}),
      c: `~${hex(s.color)}|icon|${hueOf(el, root, ctx)}`,
    });
  }
  const turn =
    globalThis.__kitFits &&
    el.children.length &&
    s.transform.match(/^matrix\(([^)]+)\)/); // a turned or scaled box is read straight, then turned or scaled in one piece
  if (turn) {
    const [a, b, c, d] = turn[1].split(',').map(Number),
      sc = Math.hypot(a, b),
      rot = +((Math.atan2(b, a) * 180) / Math.PI).toFixed(2);
    if (
      a * d - b * c > 0 &&
      (Math.abs(sc - 1) > 0.005 || Math.abs(rot) > 0.3)
    ) {
      const r = el.getBoundingClientRect(),
        old = el.style.transform;
      el.style.setProperty('transform', 'none', 'important');
      const n = walk(el, root, ctx, top);
      el.style.transform = old;
      if (!n || Array.isArray(n)) return n;
      const X = r.left + r.width / 2,
        Y = r.top + r.height / 2,
        move = (q, x, y) => {
          q.x += x;
          q.y += y;
          for (const k of [...(q.kids ?? []), ...Object.values(q.sl ?? {})])
            move(k, x, y);
        };
      if (Math.abs(sc - 1) < 0.005) {
        move(n, X - n.x - n.w / 2, Y - n.y - n.h / 2);
        n.rot = rot;
        return n;
      }
      const w = n.w * sc,
        h = n.h * sc,
        o = {
          k: 'f',
          n: n.n,
          x: X - w / 2,
          y: Y - h / 2,
          w,
          h,
          css: n.css,
          au: { ...n.au, width: w + 'px', height: h + 'px' },
          mg: n.mg,
          pd: [0, 0, 0, 0],
          bw: [0, 0, 0, 0],
          z: n.z,
          ...(n.abs ? { abs: 1 } : {}),
          ...(n.mk ? { mk: n.mk } : {}),
          ...(rot ? { rot } : {}),
        };
      move(n, o.x - n.x, o.y - n.y);
      delete n.mk;
      return {
        ...o,
        kids: [
          {
            ...n,
            abs: 1,
            z: 0,
            au: {},
            sc: +sc.toFixed(4),
            pin: ['MIN', 'MIN'],
          },
        ],
      };
    }
  }
  const b = boxOf(el, s);
  const node = {
    k: 'f',
    n: nameOf(el, ctx),
    ...b,
    css: pick(s),
    au: autos(el),
    pd: pads(s),
    kids: [],
  };
  if (el.dataset?.kitWrap !== undefined) node.kw = 1; // a spec asks for it: this slot wraps
  if (
    el.tagName === 'IMG' &&
    globalThis.__kitFits &&
    node.pd.some(v => v > 0.5)
  ) {
    paint(node, s, el, root, ctx);
    const [t, r, q, l] = node.pd.map((v, i) => v + (node.bw?.[i] ?? 0));
    node.kids = [
      {
        k: 'g',
        n: 'picture',
        x: node.x + l,
        y: node.y + t,
        w: node.w - l - r,
        h: node.h - t - q,
        img: el.currentSrc || el.src,
        fitimg: s.objectFit,
        css: {},
        au: {},
        mg: [0, 0, 0, 0],
      },
    ];
    return fin(node);
  } // a picture in a frame of its own
  if (el.tagName === 'IMG') {
    node.k = 'g';
    node.img = el.currentSrc || el.src;
    node.fitimg = s.objectFit;
    paint(node, s, el, root, ctx);
    delete node.kids;
    return fin(node);
  }
  if (
    el.tagName === 'INPUT' &&
    /^(checkbox|radio)$/.test(el.type) &&
    s.appearance !== 'none'
  )
    return fin(nativeCheck(el, s, el.getBoundingClientRect()));
  if (el.tagName === 'INPUT' && el.type === 'hidden') return null;
  paint(node, s, el, root, ctx);
  if (node.k === 'v') return fin(node);
  if (el.tagName === 'PROGRESS') {
    // Chrome does not report these two boxes, but their colors come from variables on the element
    const own = n => {
      const i = document.createElement('i');
      i.style.color =
        s.getPropertyValue(`--bulma-progress-${n}-background-color`) ||
        'transparent';
      i.style.transition = 'none';
      el.after(i);
      const c = cssOf(i).color;
      i.remove();
      return { backgroundColor: c };
    };
    const bar = own('bar'),
      val = own('value');
    const hue = hueOf(el, root, ctx);
    node.bg = `~${hex(bar.backgroundColor)}|bg|`;
    node.cl = 1;
    const pct = el.hasAttribute('value') ? el.value / (el.max || 1) : 0;
    if (pct)
      node.kids.push({
        k: 'f',
        n: 'value',
        x: b.x,
        y: b.y,
        w: b.w * pct,
        h: b.h,
        css: pick(s),
        au: {},
        pd: [0, 0, 0, 0],
        kids: [],
        bg: `~${hex(val.backgroundColor)}|bg|${hue}`,
        css2: 1,
      });
    return fin(node);
  }
  if (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT'
  ) {
    if (!/^(range|color|file|image)$/.test(el.type)) {
      const t = inputText(el, s, root, ctx);
      if (t) {
        if (mk.some(m => m.kind === 'text')) {
          t.mk = mk.filter(m => m.kind === 'text');
        }
        node.kids.push(t);
      }
    } else if (el.type !== 'image')
      warn(`native input type=${el.type} drawn as an empty box`);
    return fin(node);
  }
  if (/^(CANVAS|VIDEO|IFRAME)$/.test(el.tagName)) {
    warn(`<${el.tagName.toLowerCase()}> drawn as an empty box`);
    return fin(node);
  }
  // children: runs of text and plain inline elements become one text node
  const bullet = s.display === 'list-item' && marker(el, s, b, root, ctx);
  if (bullet) node.kids.push(bullet);
  if (node.lines) {
    node.kids.push(...node.lines);
    delete node.lines;
  }
  const before = pseudo(el, '::before', root, ctx);
  if (before) node.kids.push(before);
  let run = [];
  const kids = [...el.childNodes].filter(
    c => c.nodeType === 1 || c.nodeType === 3
  );
  const flush = () => {
    if (!run.length) return;
    if (
      run.some(c => (c.nodeType === 3 ? c.data.trim() : c.textContent.trim()))
    ) {
      const t = textRun(run, el, root, ctx);
      if (t) {
        t.css = { display: 'inline' };
        const el1 = run.filter(c => c.nodeType === 1);
        const own =
          el1.length === 1 && run.every(c => c === el1[0] || !c.data?.trim())
            ? marksFor(el1[0], ctx)
            : [];
        if (own.length) t.mk = own;
        if (el1.length === 1 && run.length === 1)
          t.n =
            nameOf(el1[0], ctx) === el1[0].tagName.toLowerCase()
              ? 'text'
              : nameOf(el1[0], ctx);
        node.kids.push(t);
      }
    }
    run = [];
  };
  const flexy = /flex|grid/.test(s.display);
  // text boxes cannot wrap around a pill, so inline code in a paragraph of several lines keeps its font and color only
  if (
    !flexy &&
    kids.length > 1 &&
    kids.some(c => c.nodeType === 3 && c.data.trim()) &&
    kids.some(
      c =>
        c.nodeType === 1 &&
        cssOf(c).display === 'inline' &&
        !isPlainInline(c, ctx)
    ) &&
    lineCount(el) > 1
  )
    ctx = { ...ctx, loose: 1 };
  for (const c of kids) {
    if (c.nodeType === 3) {
      if (c.data.trim() || run.length) run.push(c);
      continue;
    }
    if (isPlainInline(c, ctx)) {
      if (flexy) {
        flush();
        run = [c];
        flush();
      } else run.push(c);
      continue;
    }
    flush();
    const n = walk(c, root, ctx.loose ? { ...ctx, loose: 0 } : ctx);
    if (Array.isArray(n)) node.kids.push(...n.filter(Boolean));
    else if (n) node.kids.push(n);
  }
  flush();
  const after = pseudo(el, '::after', root, ctx);
  if (after) node.kids.push(after);
  if (el.scrollLeft || el.scrollTop)
    for (const k of node.kids)
      if (!k.abs) {
        k.abs = 1;
        k.au = {};
      } // scrolled content starts outside its box
  return fin(node);
}
// Is this box as wide as what is in it? One that fills its parent takes the parent's answer.
function hugs(e, top) {
  for (let q = e; q; q = q.parentElement) {
    const c = cssOf(q),
      p = q.parentElement && cssOf(q.parentElement);
    if (
      !/^(auto|fit-content|max-content|undefined)$/.test(
        String(autos(q)?.width)
      )
    )
      return false;
    if (
      /^inline-(flex|block|grid|table)$/.test(c.display) ||
      /^(absolute|fixed)$/.test(c.position)
    )
      return true;
    if (p && /flex/.test(p.display)) {
      if (
        !/column/.test(p.flexDirection)
          ? !(parseFloat(c.flexGrow) > 0)
          : !/normal|stretch/.test(
              c.alignSelf === 'auto' ? p.alignItems : c.alignSelf
            )
      )
        return true;
      if (!/column/.test(p.flexDirection)) return false;
    }
    if (q === top || !/^(block|flex|grid)$/.test(c.display)) return false;
  }
  return false;
}
// A text property keeps the line breaks the page shows: those of preformatted text, and every <br> (\u0001 until the spaces are collapsed)
function words(str, el) {
  const ws = cssOf(el).whiteSpace;
  if (/^(pre|break)/.test(ws) && /\n/.test(str))
    return (ws === 'pre-line' ? str.replace(/[ \t]+/g, ' ') : str)
      .replace(/\u0001/g, '\n')
      .replace(/\s+$/, '');
  return str
    .replace(/\s+/g, ' ')
    .replace(/ ?\u0001 ?/g, '\n')
    .trim();
}
function textOf(el) {
  return el
    ? words(
        el.tagName === 'SELECT'
          ? (el.selectedOptions[0]?.textContent ?? '')
          : el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'
            ? el.value ||
              el.placeholder ||
              { submit: 'Submit', reset: 'Reset' }[el.type] ||
              ''
            : (el.innerText ?? el.textContent),
        el
      )
    : '';
}
export const query = (root, sel) =>
  typeof sel === 'function'
    ? sel(root)
    : sel === ':root'
      ? root
      : root.querySelector(sel);
const CASE = { uppercase: 'UPPER', capitalize: 'TITLE', lowercase: 'LOWER' };
/** The element that gives a text its look: the one around its first letters. */
function speaker(t) {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return t;
  const it = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
  for (let q; (q = it.nextNode());)
    if (
      q.data.trim() &&
      q.parentElement.getClientRects().length &&
      !hiddenBox(q.parentElement, cssOf(q.parentElement))
    )
      return q.parentElement;
  return t;
}
/** The color of an element's text. An empty field shows its placeholder's. */
function inkOf(t) {
  const ph = t.matches?.('input,textarea') && !t.value && t.placeholder;
  const st = ph ? cssOf(t, '::placeholder') : cssOf(t);
  const c = hex(st.color),
    o = ph ? parseFloat(st.opacity) : 1;
  return o < 1
    ? c.slice(0, 7) +
        Math.round(parseInt(c.slice(7), 16) * o)
          .toString(16)
          .padStart(2, '0')
    : c;
}
const ALIGN = {
  center: 'C',
  '-webkit-center': 'C',
  right: 'R',
  '-webkit-right': 'R',
  justify: 'J',
};
function kitNode(el, { s, p }, root, ctx, cs) {
  const v = {
    ...defaultVariant(s, p),
    ...(s.toVariant ? s.toVariant(p, el) : {}),
  };
  for (const [a, vals] of Object.entries(s.axes ?? {}))
    if (!vals.map(String).includes(v[a])) {
      warn(`${s.name}: no variant ${a}=${v[a]}, drawn as plain layers`);
      return null;
    }
  if (!s.ownSvg && Object.keys(s.swap ?? {}).length) {
    const areas = Object.values(s.slots ?? {})
      .map(d => query(el, d?.sel ?? d))
      .filter(Boolean);
    if (
      [...el.querySelectorAll('svg')].some(v => !areas.some(a => a.contains(v)))
    )
      return null;
  } // its own drawing for an icon, so plain layers
  let b = el.getBoundingClientRect();
  const least = globalThis.__kitFits && el.style?.minWidth;
  if (least) {
    el.style.minWidth = '';
    const q = el.getBoundingClientRect(),
      d = px(least) - q.width;
    if (d > 0 && d < 4)
      b = { left: q.left, top: q.top, width: px(least), height: q.height };
    else el.style.minWidth = least;
  } // the room a spec gives Figma's letters moves nothing on the page
  const menu =
    s.name === 'Form/Select' &&
    el.matches('.control') &&
    el.querySelector(':scope > .select');
  if (menu) {
    const q = menu.getBoundingClientRect();
    if (q.width < b.width - 1 && Math.abs(q.height - b.height) < 1.5) b = q;
  } // the block around a select is as wide as its field, and the select as its words
  const i = s.inset?.(el) ?? [0, 0, 0, 0];
  const r = {
    left: b.left + i[3],
    top: b.top + i[0],
    width: b.width - i[1] - i[3],
    height: b.height - i[0] - i[2],
  };
  const n = {
    k: 'k',
    n: s.name.split('/').pop(),
    set: s.name,
    v,
    x: r.left,
    y: r.top,
    w: r.width,
    h: r.height,
    ...(s.width && !/^inline/.test(cs.display) ? { wide: 1 } : {}),
    tx: {},
    sh: {},
    sw: {},
    sl: {},
    ovc: {},
  };
  for (const [name, sel] of Object.entries(s.text ?? {})) {
    const t = query(el, sel?.sel ?? sel);
    if (t) {
      const str = ownText(t, ctx) ?? textOf(t);
      if (str) {
        const by = speaker(t),
          ts = cssOf(by);
        n.tx[name] = str;
        (n.ts ??= {})[name] = {
          f: family(ts.fontFamily),
          w: +ts.fontWeight || 400,
          s: px(ts.fontSize),
          ...(ts.fontStyle === 'italic' ? { i: 1 } : {}),
          ...(lineOn(by, root) ? { d: lineOn(by, root) } : {}),
          ...(CASE[ts.textTransform] ? { tc: CASE[ts.textTransform] } : {}),
          al:
            ALIGN[ts.textAlign] ??
            (ts.textAlign === 'end' && ts.direction !== 'rtl' ? 'R' : 'L'),
          lh: px(cssOf(t).lineHeight) || 0,
        };
        n.ovc[name] = `~${inkOf(by)}|text|${hueOf(by, root, ctx)}`;
      } else if (/^(INPUT|TEXTAREA)$/.test(t.tagName))
        n.tx[name] =
          ''; /* an empty field, and what is typed into the property shows */
    }
    if (!n.tx[name] && n.tx[name] !== '') (n.no ??= []).push(name);
  }
  for (const [name, d] of Object.entries(s.show ?? {})) {
    const t = query(el, d?.sel ?? d);
    n.sh[name] = !!t && cssOf(t).display !== 'none';
  }
  for (const [name, d] of Object.entries(s.swap ?? {})) {
    const t = query(el, d?.sel ?? d);
    const g = t && (iconName(t) ? t : t.querySelector('i'));
    const i = g && iconName(g);
    if (i) {
      n.sw[name] = i;
      n.ovc[name] = `~${hex(cssOf(g).color)}|icon|${hueOf(g, root, ctx)}`;
    }
  }
  for (const [name, d] of Object.entries(s.slots ?? {})) {
    const t = query(el, d?.sel ?? d);
    if (!t) {
      (n.se ??= []).push(name);
      continue;
    } // no such part here: its slot goes, with the sample in it
    const sub = { ...ctx, marks: new Map(), nestTop: false };
    const w = walk(t, root, sub, true);
    if (w && !Array.isArray(w)) {
      n.sl[name] = w;
      if (globalThis.__kitFits)
        for (let q = t; q && el.contains(q); q = q.parentElement)
          if (
            q.scrollTop > 1 &&
            q.scrollTop + q.clientHeight > q.scrollHeight - 2
          )
            w.end = 1; /* scrolled to its end */
      // the edge a set leaves out (the padding of Bulma's columns) is not the slot's either
      if (w.pd && i.some(v => v > 0)) {
        const c = i.map((v, q) =>
          Math.max(0, t === el ? v : Math.min(v, w.pd[q]))
        );
        w.x += c[3];
        w.y += c[0];
        w.w -= c[1] + c[3];
        w.h -= c[0] + c[2];
        w.pd = w.pd.map((v, q) => Math.max(0, v - c[q]));
      }
      // a slot that is only as wide as what is in it: its one child must not stretch
      const up = t !== el && t.parentElement,
        us = up && cssOf(up),
        tw = t.getBoundingClientRect().width;
      if (
        up &&
        !(parseFloat(cssOf(t).flexGrow) > 0) &&
        /^(auto|fit-content|max-content|undefined)$/.test(
          String(w.au?.width)
        ) &&
        (tw <
          up.getBoundingClientRect().width -
            px(us.paddingLeft) -
            px(us.paddingRight) -
            px(us.borderLeftWidth) -
            px(us.borderRightWidth) -
            2 ||
          (hugs(up, el) &&
            ![...up.children].some(
              q =>
                q !== t &&
                !/^(absolute|fixed)$/.test(cssOf(q).position) &&
                q.getBoundingClientRect().width > tw - 1
            )))
      )
        w.shrink = 1;
    }
  }
  // corners can differ from the component's own: joined to a neighbour, or rounded by a prop that has no variant
  const lined = e =>
      ['Top', 'Right', 'Bottom', 'Left'].some(
        q =>
          px(cssOf(e)[`border${q}Width`]) &&
          !clear(hex(cssOf(e)[`border${q}Color`]))
      ),
    shown = e =>
      (px(cssOf(e).borderTopWidth) && !clear(hex(cssOf(e).borderTopColor))) ||
      !clear(hex(cssOf(e).backgroundColor)) ||
      cssOf(e).backgroundImage !== 'none';
  const box = shown(el)
    ? el
    : lined(el)
      ? null /* a line of its own, such as a panel's row, and not the corners of the field in it */
      : [...el.querySelectorAll('*')].find(shown);
  if (box && (box === el || box.matches('.input,select,.textarea'))) {
    // only when the field is the first box drawn: build.js puts it there
    const c = radii(cssOf(box), box.offsetWidth, box.offsetHeight);
    n.rad = Array.isArray(c) ? c : [c, c, c, c];
  }
  const only =
    el.children.length === 1 &&
    globalThis.__kitFits &&
    Math.abs(
      el.children[0].getBoundingClientRect().width -
        el.getBoundingClientRect().width
    ) < 1.5
      ? el.children[0]
      : null;
  const own =
    box &&
    box !== el &&
    lined(box) &&
    Math.abs(box.getBoundingClientRect().width - n.w) < 1.5 &&
    Math.abs(box.getBoundingClientRect().height - n.h) < 1.5;
  /* the component's box stands a layer deeper, such as a select's */ if (
    !lined(el) &&
    !(only && lined(only)) &&
    !own
  )
    n.nl = 1; // no line here, whatever the component has: the last row of a table
  const rot = rotation(cs);
  if (rot) n.rot = rot;
  if (parseFloat(cs.opacity) < 1) n.op = parseFloat(cs.opacity);
  if (globalThis.__kitFits) {
    if (cs.mixBlendMode !== 'normal')
      n.bm = cs.mixBlendMode.toUpperCase().replace('-', '_');
    if (cs.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1)
      n.cl = 1;
  }
  if (
    globalThis.__kitFits &&
    !globalThis.__kitFits(el, n, s, {
      query,
      iconName,
      hex,
      cssOf,
      shadows,
      lineOn,
    })
  )
    return null; // a template screen: what the copy cannot show is drawn as plain layers
  return n;
}
/** Text that is a direct child of an element with other children, such as a button's label beside an icon. */
function ownText(t, ctx) {
  if (
    !t.children.length ||
    ![...t.childNodes].some(c => c.nodeType === 3 && c.data.trim())
  )
    return null;
  // words in plain inline children belong to it; icons, other components and hidden hints do not
  const keep = c =>
    c.nodeType === 3
      ? c.data
      : c.nodeType !== 1 ||
          !isPlainInline(c, ctx) ||
          cssOf(c).display === 'none' ||
          hiddenBox(c, cssOf(c))
        ? ' '
        : c.tagName === 'BR'
          ? '\u0001'
          : [...c.childNodes].map(keep).join('');
  return words([...t.childNodes].map(keep).join(''), t) || null;
}
