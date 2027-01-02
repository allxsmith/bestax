// node kit.mjs template <slug> [--pages /,/menu] [--no-dark] [--no-phone]
// Opens a template's own app at each of its pages, desktop and phone, and lays every page out as a screen.
// Its packages come from cache/templates-npm. kit.mjs hands over the tools in K.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { Colors, makeLayout } from './layout.mjs';
import { toSvg } from './payload.mjs';
import { KIT, ROOT, buildCss } from './css.mjs';

const CLOCK = new Date('2027-01-15T18:00:00Z'); // a Friday, 1 pm in New York
const full = h => (h.length === 7 ? h + 'ff' : h);
const toHex = c => {
  const m = c.match(/[\d.]+/g)?.map(Number);
  return m
    ? full(
        '#' +
          m
            .slice(0, 3)
            .map(v => Math.round(v).toString(16).padStart(2, '0'))
            .join('') +
          (m.length > 3 && m[3] < 1
            ? Math.round(m[3] * 255)
                .toString(16)
                .padStart(2, '0')
            : '')
      )
    : null;
};
const tokens = () =>
  JSON.parse(readFileSync(join(KIT, 'cache/tokens.json'), 'utf8')).vars;

// ---------- the app ----------
async function write(slug) {
  const { projectFiles, readTemplates } = await import(
    join(ROOT, 'scripts/lib/templates.mjs')
  );
  const dir = join(KIT, 'cache/templates', slug);
  for (const { path, content } of await projectFiles(ROOT, slug)) {
    const f = join(dir, path);
    if (existsSync(f) && readFileSync(f).equals(Buffer.from(content))) continue;
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, content);
  }
  const record = readTemplates(ROOT).templates.find(t => t.slug === slug);
  if (!record) throw new Error('no template ' + slug);
  return { dir, record };
}
async function bundle(dir, K) {
  const pubs = K.published();
  const NPM = join(KIT, 'cache/templates-npm/node_modules');
  if (!existsSync(NPM))
    throw new Error(
      'install the template packages first, in figma-kit/cache/templates-npm: npm install --ignore-scripts --no-audit --no-fund --legacy-peer-deps --before=<three days ago>, with a package.json that lists the dependencies of every template'
    );
  const src = `import ${JSON.stringify(join(dir, 'src/main.tsx'))};\nimport { start } from ${JSON.stringify(join(KIT, 'lib/page.tsx'))};\n${pubs.map((p, i) => `import p${i} from ${JSON.stringify(join(KIT, 'published', p))};`).join('\n')}\nstart([${pubs.map((_, i) => `...p${i}.sets`).join(',')}]);`;
  const nm = p => join(ROOT, p, 'node_modules');
  const r = await K.esbuild
    .build({
      stdin: { contents: src, resolveDir: KIT, loader: 'tsx' },
      bundle: true,
      write: false,
      outdir: '/out',
      format: 'esm',
      keepNames: true,
      jsx: 'automatic',
      jsxDev: false,
      logLevel: 'silent',
      banner: { js: 'const __glob = () => ({});' },
      define: {
        'process.env.NODE_ENV': '"production"',
        'process.env': '{}',
        'import.meta.glob': '__glob',
        'import.meta.env.BASE_URL': '"/"',
        'import.meta.env.DEV': 'false',
        'import.meta.env.PROD': 'true',
        'import.meta.env.MODE': '"production"',
        'import.meta.env.VITE_API_MOCK': 'undefined',
        'import.meta.env': '{}',
      },
      loader: {
        '.svg': 'dataurl',
        '.png': 'dataurl',
        '.jpg': 'dataurl',
        '.webp': 'dataurl',
        '.woff2': 'dataurl',
        '.woff': 'empty',
        '.ttf': 'empty',
        '.eot': 'empty',
      },
      plugins: [
        {
          name: 'bestax',
          setup(b) {
            b.onResolve(
              { filter: /^@allxsmith\/bestax-(bulma|ai)\/.*\.css$/ },
              a => ({
                path: a.path.includes('bulma')
                  ? join(KIT, 'cache/kit.css')
                  : join(KIT, 'lib/none.css'),
              })
            );
            b.onLoad({ filter: /lib\/none\.css$/ }, () => ({
              contents: '',
              loader: 'css',
            }));
            b.onResolve({ filter: /^@fortawesome\/fontawesome-free\// }, a => ({
              path: join(K.FA, a.path.split('/').slice(2).join('/')),
            }));
          },
        },
      ],
      alias: {
        '@allxsmith/bestax-bulma': join(ROOT, 'bulma-ui/src/index.ts'),
        '@allxsmith/bestax-charts': join(ROOT, 'bestax-charts/src/index.ts'),
        '@allxsmith/bestax-ai': join(ROOT, 'bestax-ai/src/index.ts'),
        '@allxsmith/bestax-forms': join(ROOT, 'bestax-forms/src/index.ts'),
        kit: join(KIT, 'lib/kit.ts'),
        react: join(ROOT, 'bulma-ui/node_modules/react'),
        'react-dom/server': join(
          ROOT,
          'bulma-ui/node_modules/react-dom/server.browser.js'
        ),
        'react-dom': join(ROOT, 'bulma-ui/node_modules/react-dom'),
      },
      nodePaths: [
        NPM,
        nm('bulma-ui'),
        nm('bestax-charts'),
        nm('bestax-ai'),
        nm('bestax-forms'),
      ],
    })
    .catch(e => {
      throw new Error(
        'bundle failed: ' +
          (e.errors ?? [])
            .slice(0, 5)
            .map(x => `${x.location?.file}:${x.location?.line} ${x.text}`)
            .join('\n') || e.message
      );
    });
  const of = x => r.outputFiles.find(f => f.path.endsWith(x))?.text ?? '';
  return { js: of('.js'), css: of('.css') };
}

// ---------- the browser ----------
const STILL = `[data-kit-name=children][data-kit-name]{margin:0!important}*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important;scroll-behavior:auto!important}[data-kit-np='::before']::before,[data-kit-np='::after']::after{content:none!important;display:none!important}html{scrollbar-width:none}html.kit-soloed,html.kit-soloed body{background:transparent!important}html.kit-soloed body{min-height:0!important}html.kit-soloed body>*,html.kit-soloed body>:not(#kit-solo) *{visibility:hidden!important}html.kit-soloed body>#kit-solo,html.kit-soloed body>#kit-solo *{visibility:visible}`;
/** The fonts a template loads from Google, kept in cache/webfonts once they are here. */
async function webFont(url, r) {
  const dir = join(KIT, 'cache/webfonts'),
    f = join(dir, createHash('sha1').update(url).digest('hex')),
    contentType = /gstatic/.test(url) ? 'font/woff2' : 'text/css',
    headers = { 'access-control-allow-origin': '*' };
  if (!existsSync(f)) {
    mkdirSync(dir, { recursive: true });
    const a = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      },
    });
    if (!a.ok) return r.fulfill({ status: 404, body: '' });
    writeFileSync(f, Buffer.from(await a.arrayBuffer()));
  }
  return r.fulfill({ body: readFileSync(f), contentType, headers });
}
async function context(b, dir, app, vp, K) {
  const ctx = await b.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
    isMobile: vp.phone,
    hasTouch: vp.phone,
    reducedMotion: 'reduce',
    colorScheme: 'light',
    locale: 'en-US',
    timezoneId: 'America/New_York',
  });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('bestax-page-viewer', 'hidden');
    } catch {
      /* storage refused */
    }
  });
  const html = readFileSync(join(dir, 'index.html'), 'utf8')
    .replace(
      /<script[^>]*src="\/src\/main\.tsx"[^>]*><\/script>/,
      '<script type="module" src="/bundle.js"></script>'
    )
    .replace(
      '</head>',
      `<link rel="stylesheet" href="/bundle.css"><style>${K.fontFaces()}${STILL}</style></head>`
    );
  await ctx.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (/^(data|blob):/.test(u.protocol)) return r.continue();
    const send = (body, contentType) => r.fulfill({ body, contentType });
    if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))
      return webFont(u.href, r);
    if (u.hostname !== 'localhost') return r.fulfill({ status: 404, body: '' });
    if (u.pathname === '/bundle.js') return send(app.js, 'text/javascript');
    if (u.pathname === '/bundle.css') return send(app.css, 'text/css');
    if (u.pathname.startsWith('/font/')) {
      const [, , fam, file] = u.pathname.split('/');
      return send(readFileSync(join(K.fontDir(fam), file)), 'font/woff2');
    }
    const f = join(dir, 'public', decodeURIComponent(u.pathname));
    if (extname(f) && existsSync(f))
      return send(
        readFileSync(f),
        K.MIME[extname(f)] ?? 'application/octet-stream'
      );
    if (extname(u.pathname)) return r.fulfill({ status: 404, body: '' });
    return send(html, 'text/html');
  });
  return ctx;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function settle(p, step = 500, least = 4) {
  let last = '',
    same = 0;
  for (let i = 0; i < (last.endsWith('busy') ? 150 : 40) && same < 3; i++) {
    if (i < least) await p.clock.runFor(step);
    else await p.clock.runFor(20);
    await wait(40);
    const s = await p.evaluate(() => window.__kit.sign());
    same = s === last && !s.endsWith('busy') ? same + 1 : 0;
    last = s;
  }
  await p.evaluate(() => window.__kit.ready());
}
async function visit(ctx, path, errors) {
  const p = await ctx.newPage();
  if (process.env.KIT_DEBUG) {
    await p.addInitScript(() => {
      window.__kitDebug = 1;
    });
    p.on(
      'console',
      m => m.text().startsWith('MISFIT') && console.error(m.text())
    );
  }
  p.on('pageerror', e => errors.push(`${path}: ${String(e).slice(0, 200)}`));
  await p.clock.install({ time: new Date(CLOCK.getTime() - 1000) });
  await p.clock.pauseAt(CLOCK);
  await p.goto('http://localhost' + path, { waitUntil: 'load' });
  await p
    .waitForFunction(() => window.__kit, null, { timeout: 30000, polling: 100 })
    .catch(() => {
      throw new Error(`${path} never started: ${errors.slice(-3).join(' | ')}`);
    });
  await settle(p);
  return p;
}
const signIn = p =>
  p.evaluate(async () => {
    const a = (await (await fetch('/api/demo/accounts')).json()).accounts?.[0];
    if (!a) throw new Error('the demo lists no account');
    const r = await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: a.email }),
    });
    if (!r.ok) throw new Error('sign-in answered ' + r.status);
  });
async function openPage(ctx, path, errors) {
  const sent = p => new URL(p.url()).pathname.endsWith('/sign-in');
  let p = await visit(ctx, path, errors);
  if (!/^\/sign-in/.test(path) && sent(p)) {
    const go = signIn(p);
    for (let i = 0; i < 40; i++) {
      await p.clock.runFor(200).catch(() => {});
      await wait(25);
    }
    await go;
    await p.close();
    p = await visit(ctx, path, errors);
    if (sent(p)) throw new Error(path + ' still asks to sign in');
  }
  return p;
}

// ---------- light and dark of one page ----------
const NONE = '#00000000';
const isC = v => typeof v === 'string' && v[0] === '~';
const colorOf = s => {
  const [l, role, hue] = s.slice(1).split('|');
  return { l, role, hue };
};
const lit = s => s.replace(/#[0-9a-f]{6}\b/gi, '#'); // an svg without its colors
/** One tree for both schemes. A part that is not the same in both keeps its dark look in `alt`. */
export function pair(a, b) {
  if (!b || !same(a, b)) {
    const l = solo(a, 'l');
    if (b) l.alt = solo(b, 'd');
    return l;
  }
  const o = merge(a, b);
  if (a.kids) o.kids = a.kids.map((k, i) => pair(k, b.kids[i]));
  return o;
}
function same(a, b) {
  if (
    a.k !== b.k ||
    !!a.abs !== !!b.abs ||
    Math.abs(a.w - b.w) > 1.5 ||
    Math.abs(a.h - b.h) > 1.5
  )
    return false;
  if (a.k === 't') return a.T.t === b.T.t && a.T.g.length === b.T.g.length;
  if (a.k === 'i') return a.i === b.i;
  if (a.k === 'v') return lit(a.svg) === lit(b.svg);
  if (a.k === 'g') return a.img === b.img;
  if (a.k === 'k')
    return (
      a.set === b.set &&
      JSON.stringify([a.v, a.tx, a.sw, a.sh]) ===
        JSON.stringify([b.v, b.tx, b.sw, b.sh]) &&
      Object.keys(a.sl).every(k => b.sl[k] && same(a.sl[k], b.sl[k]))
    );
  return (
    a.kids?.length === b.kids?.length &&
    (a.gr?.length ?? 0) === (b.gr?.length ?? 0) &&
    (a.over?.length ?? 0) === (b.over?.length ?? 0) &&
    a.img === b.img
  );
}
function merge(a, b) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (k === 'kids' || k === 'sl') continue;
    const x = a[k],
      y = b[k];
    if (isC(x) || isC(y)) {
      const p = isC(x) ? colorOf(x) : { ...colorOf(y), l: NONE };
      o[k] = { ...p, d: isC(y) ? colorOf(y).l : NONE };
    } else if (k === 'order') {
      const L = JSON.parse(x.slice(1)).flat(),
        D = JSON.parse((y ?? x).slice(1)).flat();
      o.dark = {};
      if (L.length === D.length)
        L.forEach((h, i) => {
          if (h)
            o.dark[h.slice(0, 7)] ??= D[i] ? D[i].slice(0, 7) : h.slice(0, 7);
        });
    } else if (k === 'st' || k === 'st2' || k === 'ol') {
      const s = x ?? y;
      o[k] = { ...s, c: merge({ c: x?.c }, { c: y?.c }).c };
    } else if (k === 'fx') {
      const n = Math.max(x?.length ?? 0, y?.length ?? 0);
      o[k] = Array.from({ length: n }, (_, i) => ({
        ...(x?.[i] ?? y[i]),
        c: merge({ c: x?.[i]?.c }, { c: y?.[i]?.c }).c,
      }));
    } else if (k === 'ovc')
      o[k] = Object.fromEntries(
        Object.keys(x).map(q => [
          q,
          merge({ c: x[q] }, { c: y?.[q] ?? x[q] }).c,
        ])
      );
    else if (k === 'T')
      o[k] = {
        ...x,
        ...(x.fx ? { fx: merge({ fx: x.fx }, { fx: y.fx }).fx } : {}),
        g: x.g.map(([n, s], i) => [n, merge(s, y.g[i][1])]),
      };
    else if (k === 'gr')
      o[k] = x.map((g, i) => ({
        ...g,
        stops: g.stops.map(([p, c], j) => [
          p,
          merge({ c }, { c: y[i].stops[j]?.[1] ?? c }).c,
        ]),
      }));
    else if (x !== undefined) o[k] = x;
  }
  if (a.sl)
    o.sl = Object.fromEntries(
      Object.entries(a.sl).map(([k, w]) => [k, pair(w, b.sl?.[k] ?? w)])
    );
  return o;
}
/** A part seen in one scheme only: both values are that one. */
function solo(a, one) {
  const tag = v =>
    Array.isArray(v)
      ? v.map(tag)
      : v && typeof v === 'object'
        ? 'role' in v && 'l' in v
          ? { ...v, one }
          : Object.fromEntries(
              Object.entries(v).map(([k, x]) => [k, k === 'dark' ? x : tag(x)])
            )
        : v;
  const m = merge(a, a);
  if (a.kids) m.kids = a.kids.map(k => merge2(k));
  return tag(m);
  function merge2(k) {
    const o = merge(k, k);
    if (k.kids) o.kids = k.kids.map(merge2);
    return o;
  }
}

// ---------- colors ----------
const PREF = {
  text: ['text/', 'link/text', 'code/', 'scheme/'],
  icon: ['text/', 'link/text', 'scheme/'],
  bg: ['scheme/', 'surface/', 'border/', 'text/'],
  grad: ['scheme/', 'surface/'],
  border: ['border/', 'scheme/', 'surface/', 'text/'],
  shadow: ['shadow/'],
};
/** The kit's variables where the template leaves them alone, its own under Templates|<slug>/… where it does not. */
class TemplateColors extends Colors {
  constructor(slug, values) {
    super('template-' + slug);
    this.slug = slug;
    this.kept = this.own.filter(o => o.of);
    this.own = this.own.filter(o => !o.of);
    this.sem = tokens().filter(v => v.c === 'Semantic');
    this.over = [];
    this.table = new Map();
    const put = (k, n) => {
      if (!this.table.has(k)) this.table.set(k, []);
      this.table.get(k).push(n);
    };
    for (const v of this.sem) {
      const [l, d] = values[v.css] ?? [];
      const same = !l || (l === full(v.hex[0]) && (!d || d === full(v.hex[1])));
      if (v.c === 'Semantic' && !same && v.css !== '--bulma-shadow') {
        const o = {
          c: 'Templates',
          n: `${slug}/${v.n}`,
          of: v.n,
          l,
          d: d ?? l,
          role: null,
          css: v.css,
          s: v.s,
        };
        this.over.push(o);
        put(o.l + ',' + o.d, o);
      } else put(v.hex.map(full).join(), v);
    }
    this.moved = new Set(this.over.map(o => o.of));
    this.prim = new Map(
      tokens()
        .filter(v => v.c === 'Primitives' && !v.n.includes('/on/'))
        .map(v => [full(v.v[0]), v.n])
    );
  }
  ref(c, node) {
    if (!c) return null;
    const l = full(c.l),
      d = full(c.d);
    if (l.endsWith('00') && d.endsWith('00')) return null;
    const plain = node?.k === 'v' && node.inks;
    if (plain && l === d && !this.table.has(l + ',' + d)) return null; // a drawing's own color stays as it is
    return super.ref(c, node);
  }
  pick(cand, c) {
    const g = c.hue === 'text' ? 'text-color' : c.hue;
    const score = o => {
      const n = o.of ?? o.n;
      let s = 0;
      if (g && n.startsWith(g + '/')) s -= 50;
      const p = (PREF[c.role] ?? []).findIndex(x => n.startsWith(x));
      s += p < 0 ? 20 : p;
      if (
        /^(text\/(label|strong)|surface\/(body|arrow|loading|skeleton)|code\/pre)/.test(
          n
        )
      )
        s += 15;
      if (
        /^(primary|link|info|success|warning|danger)\//.test(n) &&
        !n.startsWith(g + '/')
      )
        s += 8;
      return s;
    };
    return [...cand].sort((a, b) => score(a) - score(b))[0];
  }
  name(o) {
    if (o.of) {
      o.used = 1;
      return 'Templates|' + o.n;
    }
    return 'Semantic|' + o.n;
  }
  match(l, d, c, node) {
    let cand = c.one
      ? [...this.table]
          .filter(
            ([k]) =>
              k.split(',')[c.one === 'l' ? 0 : 1] === (c.one === 'l' ? l : d)
          )
          .flatMap(x => x[1])
      : (this.table.get(l + ',' + d) ?? []);
    if (cand.length) return this.name(this.pick(cand, c));
    if (c.one) {
      l = d = c.one === 'l' ? l : d;
    }
    const key = l + d + c.role;
    let o = this.own.find(x => x.k === key);
    if (!o) {
      const role =
        {
          text: 'text',
          icon: 'icon',
          bg: 'background',
          border: 'border',
          shadow: 'shadow',
          grad: 'gradient',
        }[c.role] ?? c.role;
      const base = `${this.slug}/page/${c.hue || (node?.n ?? 'page').replace(/[^\w-]/g, '').toLowerCase() || 'page'}-${role}`;
      let n = base,
        i = 2;
      while (this.own.some(x => x.n === n)) n = `${base}-${i++}`;
      o = {
        c: 'Templates',
        k: key,
        n,
        l,
        d,
        al: this.prim.get(l) ?? null,
        ad: this.prim.get(d) ?? null,
        role: c.role,
      };
      this.own.push(o);
    }
    o.seen = 1;
    return 'Templates|' + o.n;
  }
  save() {
    const over = this.over.filter(
      o => o.used || this.kept.some(k => k.n === o.n)
    );
    writeFileSync(
      this.file,
      JSON.stringify(
        [
          ...over.map(({ used: _u, ...o }) => o),
          ...this.own.map(({ seen: _s, ...o }) => o),
        ],
        null,
        1
      )
    );
  } // light and dark of every color that is the template's own
}

// ---------- layers ----------
const bare = n =>
  n.k === 'f' &&
  !n.bg &&
  !n.gr &&
  !n.st &&
  !n.fx &&
  !n.ol &&
  !n.o &&
  !n.over &&
  !n.img &&
  !n.rot &&
  !n.mode &&
  !n.alt &&
  !n.mk &&
  !n.r;
const SELF = [
  'flexGrow',
  'alignSelf',
  'justifySelf',
  'position',
  'float',
  'zIndex',
];
/** A wrapper that draws nothing and is the size of its one child is that child. */
function tidy(n) {
  if (!n.kids) {
    if (n.sl) for (const k of Object.keys(n.sl)) n.sl[k] = tidy(n.sl[k]);
    if (n.alt) n.alt = tidy(n.alt);
    return n;
  }
  n.kids = n.kids.map(tidy);
  if (n.alt) n.alt = tidy(n.alt);
  const k = n.kids[0];
  if (
    n.kids.length !== 1 ||
    !bare(n) ||
    k.k !== 'f' ||
    k.abs ||
    k.alt ||
    n.pd.some(v => v > 0.4) ||
    ['x', 'y', 'w', 'h'].some(p => Math.abs(n[p] - k[p]) > 0.6)
  )
    return n;
  return {
    ...k,
    n: /^(div|span|li|a|p)$/.test(k.n) ? n.n : k.n,
    abs: n.abs,
    z: n.z,
    mg: n.mg,
    au: n.au,
    cl: k.cl || n.cl,
    css: { ...k.css, ...Object.fromEntries(SELF.map(p => [p, n.css?.[p]])) },
  };
}
/** Parts off the page, such as a live region's words, are left out. */
/** How far right a part reaches, with what hangs out of it, such as a carousel's strip that has moved on. */
const reach = k =>
  k.cl || !k.kids?.length
    ? k.x + k.w
    : Math.max(k.x + k.w, ...k.kids.map(reach));
function prune(n, w, h) {
  if (n.kids)
    n.kids = n.kids
      .filter(
        k =>
          !(
            reach(k) <= 0.5 ||
            (k.x >= w - 0.5 && k.abs) ||
            k.y + k.h <= 0.5 ||
            k.y >= h + 1
          )
      )
      .map(k => prune(k, w, h));
  return n;
}
const nearest = (has, w) =>
  has.reduce((a, b) =>
    Math.abs(b - w) < Math.abs(a - w) ||
    (Math.abs(b - w) === Math.abs(a - w) && b > a)
      ? b
      : a
  );
/** What each published variant shows by itself: the words and icons no property sets, its box and its padding. */
export function looks(K) {
  const css = Object.fromEntries(
    tokens()
      .filter(v => v.css)
      .map(v => [v.c + '|' + v.n, v.css])
  );
  const all = {};
  for (const r of K.regs()) {
    const P =
      K.json(join(KIT, 'out', r.component, 'payload.json'), null) ??
      K.json(join(KIT, 'cache/pushed', r.component + '.json'), null);
    const own0 = Object.fromEntries(
      K.json(join(KIT, 'registry', r.component + '.vars.json'), []).map(v => [
        'Semantic|' + v.n,
        [v.l, v.d],
      ])
    );
    for (const s of P?.sets ?? []) {
      const o = (all[s.name] = {});
      for (const v of s.variants) {
        if (!v?.t) continue;
        const t = v.t,
          k = {
            text: [],
            pics: [],
            slots: [],
            maybe: 0,
            maybePics: 0,
            gr: t.gr ? 1 : 0,
            w: t.w,
            h: t.h,
            glyph: {},
            boxed: [],
            row: [],
          };
        if (
          t.k === 'f' &&
          t.sh === 'H' &&
          t.kids.length &&
          t.kids.every(q => q.sh === 'F' || q.A)
        )
          k.rigid = 1;
        let w = t;
        while (w.k === 'f' && w.kids.length === 1 && !w.bg) w = w.kids[0];
        if (s.defs.slot.length) k.open = 1;
        else if (w.k === 't' && w.sh !== 'H') k.wrap = 1;
        const go = (n, opt, set) => {
          const mk = n.mk ?? [];
          opt ||= mk.some(m => m.kind === 'show');
          set ||= mk.some(m => m.kind === 'text');
          for (const m of mk) {
            if (m.kind === 'slot' && !opt) k.slots.push(m.name);
            if (m.kind === 'slot' && n.L?.d === 'H' && !n.L.w)
              k.row.push(m.name);
            if (m.kind === 'swap') k.glyph[m.name] = n.h;
            if (
              m.kind === 'text' &&
              n.k === 'f' &&
              n !== t &&
              (n.bg !== undefined || n.st)
            )
              k.boxed.push(m.name);
          }
          if (mk.some(m => m.kind === 'slot')) return;
          const word = x => {
              const q = x.replace(/\s+/g, '');
              if (q) {
                k.text.push(q);
                if (opt) k.maybe += q.length;
              }
            },
            pic = i => {
              k.pics.push(i);
              if (opt) k.maybePics++;
            };
          if (n.k === 't' && !set) word(n.t);
          if (n.k === 'i' && !mk.some(m => m.kind === 'swap')) pic(n.i);
          if (n.k === 'v' && n.n === 'after' && n.ink !== undefined)
            k.mark = css[P.vars[n.ink]];
          if (n.k === 'v') {
            pic('svg');
            if (!opt) k.maybePics++;
          }
          /* a check mark or a spinner is no element on the page */ if (
            n.k === 'g'
          )
            pic('img');
          if (n.k === 'k') {
            Object.values(n.tx ?? {}).forEach(word);
            Object.values(n.sw ?? {}).forEach(pic);
            Object.values(n.sl ?? {}).forEach(q => go(q, opt));
          }
          n.kids?.forEach(q => go(q, opt, set));
        };
        go(t, 0, 0);
        if (
          t.k === 'f' &&
          t.bg === undefined &&
          !t.st &&
          /^(Form\/(Input|Select|TextArea)|Components\/Navbar(\/Mobile)?\/Burger)$/.test(
            s.name
          )
        ) {
          const q = s.name.endsWith('Burger')
            ? t.kids[0]
            : (function find(n) {
                return n.bg !== undefined || n.st
                  ? n
                  : (n.kids ?? []).map(find).find(Boolean);
              })(t);
          if (q)
            k.skin = {
              q: s.name.endsWith('Burger')
                ? 'span'
                : 'input.input,select,textarea.textarea',
              bg:
                q.bg === undefined
                  ? undefined
                  : (css[P.vars[q.bg]] ?? undefined),
              st: q.st ? css[P.vars[q.st.c]] : undefined,
            };
        }
        if (t.k === 'f') {
          k.fx =
            t.fxs === 'Shadow/default'
              ? [
                  { t: 'D', x: 0, y: 8, b: 16, s: -2 },
                  { t: 'D', x: 0, y: 0, b: 0, s: 1 },
                ]
              : t.fxs
                ? undefined
                : (t.fx ?? []);
          k.bg = t.bg === undefined ? null : css[P.vars[t.bg]];
          const own = own0[P.vars[t.bg]];
          if (own && !k.bg) k.bgv = own;
          if (!t.st2)
            k.bw = [0, 1, 2, 3].map(i =>
              !t.st ? 0 : Array.isArray(t.st.w) ? t.st.w[i] : t.st.w
            );
          if (t.st && !Array.isArray(t.st.w)) {
            k.line = { w: t.st.w, c: css[P.vars[t.st.c]] };
            const o = own0[P.vars[t.st.c]];
            if (o && !k.line.c) k.line.v = o;
          }
          if (t.L && t.sh === 'H') k.hug = 1;
          if (t.L)
            k.pad =
              t.L.ns || !t.st
                ? t.L.p
                : t.L.p.map(
                    (q, i) => q + (Array.isArray(t.st.w) ? t.st.w[i] : t.st.w)
                  );
        }
        o[(v.v ?? '').split(', ').sort().join()] = k;
      }
    }
  }
  return all;
}
/** A drawing without its comments, which Figma has no use for. */
const withoutComments = svg =>
  svg
    .split('<!--')
    .map((s, i) => (i ? s.split('-->').slice(1).join('-->') : s))
    .join('');
/** An icon the kit has no component for is drawn from its own shape. */
function glyphs(n, has, K) {
  if (n.k === 'i' && !has[n.i]) {
    const f = join(K.FA, 'svgs', ...n.i.split('/').slice(1)) + '.svg';
    if (/^fa\//.test(n.i) && existsSync(f)) {
      Object.assign(n, {
        k: 'v',
        n: 'glyph',
        svg: withoutComments(readFileSync(f, 'utf8')),
        ink: n.c,
      });
      delete n.i;
      delete n.c;
    }
  }
  n.kids?.forEach(k => glyphs(k, has, K));
  if (n.alt) glyphs(n.alt, has, K);
  for (const w of Object.values(n.sl ?? {})) glyphs(w, has, K);
}
/** Weights and slants the family has in Figma. */
function fonts(n, table, warn) {
  const go = m => {
    if (m.T)
      for (const [, s] of m.T.g) {
        const t = table[s.f];
        if (!t) {
          warn(
            `${s.f} is not in lib/figma-fonts.json, so its text is in Inter`
          );
          s.f = 'Inter';
          continue;
        }
        const has = s.i && t.i.length ? t.i : t.w;
        if (s.i && !t.i.length) delete s.i;
        s.w = nearest(has, s.w);
      }
    for (const s of Object.values(m.ts ?? {})) {
      const t = table[s.f];
      if (!t) s.f = 'Inter';
      else {
        if (!t.i.length) delete s.i;
        s.w = nearest(s.i ? t.i : t.w, s.w);
      }
    }
    m.kids?.forEach(go);
    if (m.alt) go(m.alt);
    for (const w of Object.values(m.sl ?? {})) go(w);
  };
  go(n);
}

export async function template(slug, rest, K) {
  const at = k => rest[rest.indexOf(k) + 1];
  const only = rest.includes('--pages') ? at('--pages').split(',') : null;
  const T0 = Date.now();
  await K.turn();
  await buildCss();
  const name = 'template-' + slug,
    out = K.out(name);
  mkdirSync(join(out, 'img'), { recursive: true });
  const { dir, record } = await write(slug);
  const app = await bundle(dir, K);
  const dark = record.scheme !== 'light' && !rest.includes('--no-dark');
  const views = [
    { key: '', width: 1440, height: 900, phone: false },
    ...(rest.includes('--no-phone')
      ? []
      : [{ key: ' / Phone', width: 390, height: 844, phone: true }]),
  ];
  const pages = record.pages.filter(p => !only || only.includes(p.path));
  if (!pages.length)
    throw new Error('pages are ' + record.pages.map(p => p.path).join(' '));
  const warnings = new Set(),
    warn = m => warnings.add(m),
    errors = [];
  const words =
      K.json(join(KIT, 'registry/template-copy.json'), {})[slug] ?? {},
    said = new Set();
  const table = JSON.parse(
    readFileSync(join(KIT, 'lib/figma-fonts.json'), 'utf8')
  );
  const shots = [];
  const pics = {};
  const plain = {};
  let values = null,
    family = null,
    sys = null;
  const known = [
    looks(K),
    Object.keys(K.json(join(KIT, 'registry/icons.json'), {})),
  ];
  const { chromium } = K.req('playwright');
  const b = await chromium.launch();
  try {
    await Promise.all(
      views.map(async (vp, vi) => {
        const ctx = await context(b, dir, app, vp, K);
        for (const [pi, pg] of pages.entries()) {
          const i = pi * views.length + vi;
          const p = await openPage(ctx, pg.path, errors);
          if (Object.keys(words).length) {
            (await p.evaluate(w => window.__kit.copy(w), words)).forEach(o =>
              said.add(o)
            );
            await settle(p, 20, 1);
          }
          await p.evaluate(([k, ic]) => {
            window.__kit.know(k, ic);
            window.__kit.blur();
            window.__kit.names();
          }, known);
          family ??= await p.evaluate(() => window.__kit.family());
          sys ??= await p.evaluate(() => window.__kit.sys());
          // room for the whole page, so a full-height side bar reaches its end, unless the page grows with the window
          const h0 = await p.evaluate(() => window.__kit.height());
          let H = h0;
          if (h0 > vp.height) {
            await p.setViewportSize({ width: vp.width, height: h0 });
            await settle(p, 20, 1);
            const h1 = await p.evaluate(() => window.__kit.height());
            if (h1 > h0 + 4) {
              await p.setViewportSize({ width: vp.width, height: vp.height });
              await settle(p, 20, 1);
              H = await p.evaluate(() => window.__kit.height());
            } else H = Math.max(h1, vp.height);
          }
          H = Math.max(H, vp.height);
          const look = async mode => {
            await p.emulateMedia({ colorScheme: mode });
            await settle(p, 20, 1);
            await p.screenshot({
              path: join(out, `ref-screen${i}-${mode}.png`),
              clip: { x: 0, y: 0, width: vp.width, height: H },
              fullPage: true,
            });
            const css = tokens()
              .filter(v => v.c === 'Semantic')
              .map(v => v.css);
            const t = values?.[mode]
              ? null
              : await p.evaluate(n => window.__kit.tokens(n), css);
            if (t) (values ??= {})[mode] = t;
            await p.evaluate(m => window.__kit.regions(m), mode);
            const r = await p.evaluate(() => window.__kit.walkPage());
            await p.evaluate(() => window.__kit.regions(null));
            r.warnings.forEach(w => warn(w));
            for (const [k, v] of Object.entries(r.misses))
              plain[k] = Math.max(plain[k] ?? 0, v);
            for (const k of Object.keys(r.pictures))
              if (!pics[k]) {
                pics[k] = { file: join(out, 'img', k + '.png') };
                if (existsSync(pics[k].file)) continue;
                const scale = r.pictures[k].w < 200 ? 3 : 2;
                const [w, h] = await p.evaluate(
                  ([k, s]) => window.__kit.solo(k, s),
                  [k, scale]
                );
                await p.screenshot({
                  path: pics[k].file,
                  clip: { x: 0, y: 0, width: w, height: h },
                  fullPage: true,
                  omitBackground: true,
                });
                await p.evaluate(() => window.__kit.unsolo());
              }
            return r.tree;
          };
          if (process.env.KIT_PROBE)
            console.error('PROBE', i, await p.evaluate(process.env.KIT_PROBE)); // KIT_PROBE='document.title' node kit.mjs template … reads something off the page
          const L = await look('light'),
            D = dark ? await look('dark') : null;
          shots[i] = { page: pg, vp, H, L, D, flow: h0 > vp.height };
          await p.close();
        }
        await ctx.close();
      })
    );
  } finally {
    await b.close();
  }
  for (const o of Object.keys(words))
    if (!said.has(o))
      warn(
        'template-copy.json has words that are not on the page: ' +
          o.slice(0, 60)
      );
  // one set of colors for the whole template
  const vals = Object.fromEntries(
    Object.keys(values.light).map(k => [
      k,
      [toHex(values.light[k]), values.dark ? toHex(values.dark[k]) : null],
    ])
  );
  const colors = new TemplateColors(slug, vals);
  const icons = new Set(),
    deps = new Set(),
    images = new Set();
  const Lay = makeLayout({ colors, warn, icons, deps, images, screen: 1 });
  const P = {
    component: name,
    page:
      K.json(join(KIT, 'registry/page-names.json'), {})[record.title] ??
      record.title,
    before: '--- DEPRECATED ---',
    coll: 'Templates',
    sets: [],
    frames: [],
    ids: {},
  };
  let x = 0;
  const list = [];
  const icset = K.json(join(KIT, 'registry/icons.json'), {});
  const inline = n => {
    if (n.k === 'g' && /\.svg(\?|$)|^data:image\/svg/.test(n.img ?? '')) {
      const u = new URL(n.img, 'http://localhost');
      const svg =
        u.protocol === 'data:'
          ? decodeURIComponent(n.img.replace(/^[^,]*,/, ''))
          : readFileSync(join(dir, 'public', u.pathname), 'utf8');
      Object.assign(n, {
        k: 'v',
        svg: withoutComments(svg.replace(/<\?xml[^>]*>/g, '')).trim(),
      });
      delete n.img;
    }
    n.kids?.forEach(inline);
    if (n.alt) inline(n.alt);
    for (const w of Object.values(n.sl ?? {})) inline(w);
  };
  for (const [i, s] of shots.entries()) {
    prune(s.L, s.vp.width, s.H);
    if (s.D) prune(s.D, s.vp.width, s.H);
    const t = tidy(s.D ? pair(s.L, s.D) : pair(s.L, s.L));
    inline(t);
    glyphs(t, icset, K);
    fonts(t, table, warn);
    t.h = s.H;
    t.n = s.page.title + s.vp.key;
    const d = Lay.draw(t, 'F', s.flow ? 'H' : 'F');
    if (s.D) d.mode = undefined;
    d.cl = 1;
    const from = P.frames.length;
    P.frames.push({ name: t.n, x, y: 0, t: d });
    x += s.vp.width + 120;
    if (s.D && !s.vp.phone) {
      P.frames.push({ name: t.n + ' / Dark', x, y: 0, from, mode: 'Dark' });
      x += s.vp.width + 120;
    }
    if (s.vp.phone || views.length === 1) x += 120;
    let n = 0,
      alt = 0,
      bind = 0;
    const count = q => {
      n++;
      if (q.k === 'k') {
        bind++;
        const w =
          known[0][q.set]?.[
            Object.entries(q.v)
              .map(([a, b]) => `${a}=${b}`)
              .sort()
              .join()
          ];
        if (q.sh !== 'L' && w?.wrap && q.h < w.h + 2)
          Object.assign(q, { sh: 'F', w: Math.ceil(q.w * 1.004) + 1 });
      } // one line of text needs a little room
      else if (
        q.L?.d === 'V' &&
        q.sh === 'H' &&
        q.kids
          .filter(
            c => !c.A && c.sh !== 'L' && c.w > q.w - q.L.p[1] - q.L.p[3] - 2
          )
          .every(
            c =>
              c.k === 'k' &&
              !c.sl &&
              known[0][c.set]?.[
                Object.entries(c.v)
                  .map(([a, b]) => `${a}=${b}`)
                  .sort()
                  .join()
              ]?.wrap &&
              Object.values(c.tx).join('').length *
                (Object.values(c.ts ?? {})[0]?.s ?? 16) *
                0.65 <
                c.w
          )
      ) {
        q.sh = 'F';
        for (const c of q.kids)
          if (!c.A && c.k === 'k' && c.w > q.w - q.L.p[1] - q.L.p[3] - 2)
            c.sh = 'L';
      } // nothing in it holds its width, and a short title as wide as its column doesn't either
      for (const t of Object.values(q.sl ?? {})) {
        const f = (t.kids ?? []).filter(c => !c.A);
        if (
          t.L?.d === 'V' &&
          t.L.c === 'CENTER' &&
          f.every(c => c.sh === 'L' || c.w < t.w - 2)
        )
          for (const c of f)
            if (c.k === 't' && c.sh === 'L' && c.al === 'C' && c.h < c.lh * 1.5)
              c.sh = 'H';
      } // a slot may hug, so a centered word holds its own width there
      if (q.alt) alt++;
      q.kids?.forEach(count);
      Object.values(q.sl ?? {}).forEach(count);
    };
    count(d);
    list.push(
      `screen${i} ${t.n}: ${s.vp.width}x${Math.round(s.H)}, ${n} layers, ${bind} components${alt ? `, ${alt} drawn apart in dark` : ''}`
    );
  }
  colors.save();
  P.vars = colors.list;
  // a component drawn from the kit takes the template's colors where it has its own
  P.re = {};
  for (const d of deps) {
    const f = K.regs().find(r => r.sets?.[d]);
    const vars =
      f && K.json(join(KIT, 'out', f.component, 'payload.json'), {}).vars;
    for (const v of vars ?? []) {
      const o = colors.over.find(q => 'Semantic|' + q.of === v);
      if (o) {
        o.used = 1;
        P.re[v] = 'Templates|' + o.n;
      }
    }
  }
  colors.save();
  P.newVars = [
    ...colors.over.filter(o => o.used),
    ...colors.own.filter(o => o.seen),
  ].map(({ c, n, l, d, al, ad, role, css, s }) => ({
    c,
    n,
    l,
    d,
    al,
    ad,
    role,
    css,
    s,
  }));
  const reg = Object.assign({}, ...K.regs().map(r => r.sets)),
    ic = K.json(join(KIT, 'registry/icons.json'), {}),
    im = K.json(join(KIT, 'registry', name + '.images.json'), {});
  P.deps = Object.fromEntries([...deps].map(d => [d, reg[d]]));
  P.icons = Object.fromEntries([...icons].map(i => [i, ic[i]]));
  P.images = Object.fromEntries([...images].map(i => [i, im[i] ?? null]));
  const ff = new Set();
  const scan = n => {
    if (n.g && n.k === 't')
      for (const [, s] of n.g) ff.add(`${s.f}|${s.w}|${s.i ?? 0}`);
    for (const s of Object.values(n.ts ?? {}))
      ff.add(`${s.f}|${s.w}|${s.i ?? 0}`);
    n.kids?.forEach(scan);
    if (n.alt) scan(n.alt);
    for (const w of Object.values(n.sl ?? {})) scan(w);
  };
  for (const f of P.frames) if (f.t) scan(f.t);
  P.fonts = [...ff];
  if (family !== 'Inter' && table[family]) {
    P.family = family;
    P.weights = Object.fromEntries(
      [300, 400, 500, 600, 700, 800, 900].map(w => [
        w,
        nearest(table[family].w, w),
      ])
    );
    for (const w of new Set(Object.values(P.weights)))
      if (!P.fonts.includes(`${family}|${w}|0`))
        P.fonts.push(`${family}|${w}|0`);
  }
  if (sys) P.sys = 1;
  save(out, P);
  const need = Object.entries(P.images)
    .filter(([, h]) => !h)
    .map(([k]) => k);
  console.log(
    JSON.stringify(
      {
        template: record.title,
        screens: list,
        payloadKB: Math.round(JSON.stringify(P).length / 1024),
        colors: {
          own: P.newVars.filter(v => !v.css).length,
          moved: colors.over.length,
        },
        fonts: P.fonts,
        instances: [...deps],
        missingIcons: Object.entries(P.icons)
          .filter(([, v]) => !v)
          .map(([k]) => k),
        pictures: images.size,
        urlsToAskFor: 1 + need.length,
        seconds: Math.round((Date.now() - T0) / 1000),
        plainLayersFor: plain,
        warnings: [...warnings],
        errors,
      },
      null,
      1
    )
  );
  if (errors.length) process.exitCode = 1;
}
const save = (out, P) => {
  writeFileSync(join(out, 'payload.json'), JSON.stringify(P));
  writeFileSync(join(out, 'payload.svg'), toSvg(P));
};

/** node kit.mjs template-upload <slug> <submitUrl> …   sends the pictures Figma lacks and the payload, prints the PAYLOADS line */
export async function templateUpload(slug, urls, K) {
  const name = 'template-' + slug,
    out = join(KIT, 'out', name),
    f = join(KIT, 'registry', name + '.images.json');
  const P = JSON.parse(readFileSync(join(out, 'payload.json'), 'utf8'));
  const need = Object.entries(P.images)
    .filter(([, h]) => !h)
    .map(([k]) => k);
  if (urls.length < need.length + 1)
    throw new Error(`${need.length + 1} urls needed, ${urls.length} given`);
  const post = async (url, body, type, file) => {
    const fd = new FormData();
    fd.append('file', new Blob([body], { type }), file);
    const r = await fetch(url, { method: 'POST', body: fd });
    return r.json().catch(() => ({ status: r.status }));
  };
  const im = K.json(f, {});
  P.trash = [];
  await Promise.all(
    need.map(async (k, i) => {
      const j = await post(
        urls[i],
        readFileSync(join(out, 'img', k.slice(8) + '.png')),
        'image/png',
        'picture.png'
      );
      if (!j.imageHash)
        throw new Error(`${k}: ${JSON.stringify(j).slice(0, 200)}`);
      im[k] = P.images[k] = j.imageHash;
      if (j.placedOnNodeId) P.trash.push(j.placedOnNodeId);
    })
  );
  if (need.length) writeFileSync(f, JSON.stringify(im, null, 1));
  save(out, P);
  const j = await post(
    urls[need.length],
    readFileSync(join(out, 'payload.svg')),
    'image/svg+xml',
    name + '.svg'
  );
  console.log(
    'const PAYLOADS = ' +
      JSON.stringify([
        j.placedOnNodeId ?? 'FAILED ' + JSON.stringify(j).slice(0, 200),
      ]) +
      ';'
  );
}
