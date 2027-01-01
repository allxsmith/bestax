#!/usr/bin/env node
// figma-kit CLI. See README.md.
//   node kit.mjs extract <Name> [--no-doc]   render, walk, lay out; writes out/<Name>/payload.svg and ref-*.png
//   node kit.mjs record '<json>'             record the ids Figma returned and publish each spec for reuse
//   node kit.mjs diff <Name> <set#|doc> <figma.png>   compare a Figma screenshot with the browser's
import { createRequire } from 'node:module';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { KIT, ROOT, buildCss } from './lib/css.mjs';
import { templateParts } from './lib/blocks-plugin.mjs';
import { Colors, makeLayout, zip } from './lib/layout.mjs';
import { readable } from './lib/types.mjs';
import { toSvg } from './lib/payload.mjs';
const req = createRequire(join(ROOT, 'bulma-ui/package.json'));
const pnpmDir = n => join(ROOT, 'node_modules/.pnpm', readdirSync(join(ROOT, 'node_modules/.pnpm')).find(d => d.startsWith(n)), 'node_modules');
const esbuild = createRequire(join(pnpmDir('esbuild@'), 'esbuild/package.json'))('esbuild');
const { PNG } = createRequire(join(pnpmDir('pngjs@'), 'pngjs/package.json'))('pngjs');
const json = (p, d) => existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : d;
const [, , cmd, name, ...rest] = process.argv; const out = n => { const d = join(KIT, 'out', n); mkdirSync(d, { recursive: true }); return d; };
const FA = join(ROOT, 'bulma-ui/node_modules/@fortawesome/fontawesome-free');
/** A component's entry in the MCP index. Where the props are a union (Collapses, Calendar, Slider) the index calls every one inherited, so there they all count as the component's own. */
const catalog = n => { const r = json(join(ROOT, 'bestax-mcp/data/components', n + '.json'), null) ?? {}; for (const p of r.parts ?? []) if (p.props?.length && p.props.every(x => x.inherited)) for (const x of p.props) x.inherited = false; for (const x of (r.parts ?? []).flatMap(p => p.props ?? [])) x.values = readable(x.type, r.package === '@allxsmith/bestax-bulma' ? 'bulma-ui' : r.package?.split('/')[1]); return r; };
const regs = () => readdirSync(join(KIT, 'registry')).filter(f => f.endsWith('.set.json')).map(f => json(join(KIT, 'registry', f)));

async function bundle(spec) {
  const build = async pubs => {
    const src = `import spec from ${JSON.stringify(join(KIT, 'specs', spec + '.tsx'))};\nimport { start } from ${JSON.stringify(join(KIT, 'lib/harness.tsx'))};\n${pubs.map((p, i) => `import p${i} from ${JSON.stringify(join(KIT, 'published', p))};`).join('\n')}\nstart(spec, [${pubs.map((_, i) => `...p${i}.sets`).join(',')}], ${JSON.stringify(catalog(spec))});`;
    return esbuild.build({ stdin: { contents: src, resolveDir: KIT, loader: 'tsx' }, bundle: true, write: false, format: 'iife', keepNames: true, jsx: 'automatic', jsxDev: false, plugins: [templateParts(ROOT)], sourcemap: false, logLevel: 'silent', define: { 'process.env.NODE_ENV': '"development"', 'process.env': '{}', 'import.meta.env': '{}' }, loader: { '.css': 'empty', '.scss': 'empty', '.svg': 'dataurl', '.png': 'dataurl' },
      alias: { '@allxsmith/bestax-bulma': join(ROOT, 'bulma-ui/src/index.ts'), '@allxsmith/bestax-charts': join(ROOT, 'bestax-charts/src/index.ts'), '@allxsmith/bestax-ai': join(ROOT, 'bestax-ai/src/index.ts'), '@allxsmith/bestax-forms': join(ROOT, 'bestax-forms/src/index.ts'), kit: join(KIT, 'lib/kit.ts'), react: join(ROOT, 'bulma-ui/node_modules/react'), 'react-dom': join(ROOT, 'bulma-ui/node_modules/react-dom') }, nodePaths: [join(ROOT, 'bulma-ui/node_modules'), join(ROOT, 'bestax-charts/node_modules'), join(ROOT, 'bestax-ai/node_modules'), join(ROOT, 'bestax-forms/node_modules'), join(KIT, 'cache/templates-npm/node_modules')] });
  };
  const pubs = readdirSync(join(KIT, 'published')).filter(f => f.endsWith('.tsx') && f[0] !== '_' && f !== spec + '.tsx');
  const r = await build(pubs); return r.outputFiles[0].text;
}
const MIME = { '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.html': 'text/html', '.json': 'application/json', '.avif': 'image/avif' };
const fdir = f => { const d = readdirSync(join(KIT, 'cache/fonts')).find(x => x.startsWith('fontsource-' + f) && !x.endsWith('.tgz')); return join(KIT, 'cache/fonts', d, 'package/files'); };
const face = (fam, f, w, i) => `@font-face{font-family:'${fam}';font-weight:${w};font-style:${i ? 'italic' : 'normal'};src:url(/font/${f}/${f}-latin-${w}-${i ? 'italic' : 'normal'}.woff2)}`;
const fonts = () => [300, 400, 500, 600, 700, 800].flatMap(w => [face('Inter', 'inter', w), face('Inter', 'inter', w, 1)]).concat([300, 400, 500, 600, 700].map(w => face('Inconsolata', 'inconsolata', w))).join('');
async function open(js) {
  const { chromium } = req('playwright'); await buildCss(); const b = await chromium.launch();
  const pages = [];
  for (const mode of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: mode, locale: 'en-US', timezoneId: 'America/Denver' }); const p = await ctx.newPage();
    p.on('pageerror', e => console.error(`[${mode}] page error:`, String(e).slice(0, 300)));
    await p.clock.setFixedTime(new Date('2026-12-15T10:00:00-07:00'));
    await p.route('**/*', async r => { const u = new URL(r.request().url()); if (u.protocol === 'data:' || u.protocol === 'blob:') return r.continue(); let f; const send = (body, type) => r.fulfill({ body, contentType: type });
      if (u.pathname === '/') return send(`<!doctype html><html lang="en" data-theme="${mode}"><head><link rel=stylesheet href=/kit.css><link rel=stylesheet href=/fa/css/all.min.css><style>${fonts()}*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}html{overflow:visible!important}body{background:var(--bulma-body-background-color);min-height:100vh}#stage{position:absolute;left:0;top:0;width:100%}[data-kit-np]::before,[data-kit-np]::after{content:none!important;display:none!important}</style></head><body><div id=stage></div><script src=/bundle.js></script></body></html>`, 'text/html');
      if (u.pathname === '/bundle.js') return send(js, 'text/javascript'); if (u.pathname === '/kit.css') f = join(KIT, 'cache/kit.css'); else if (u.pathname.startsWith('/fa/')) f = join(FA, u.pathname.slice(4)); else if (u.pathname.startsWith('/font/')) { const [, , fam, file] = u.pathname.split('/'); f = join(fdir(fam), file); } else if (u.hostname === 'kit.local') f = [join(ROOT, 'docs/static', u.pathname), join(ROOT, 'bulma-ui/public', u.pathname), join(KIT, 'assets', u.pathname)].find(existsSync);
      else f = (json(join(KIT, 'registry/images.json'), {})[u.href] ?? {}).file && join(KIT, json(join(KIT, 'registry/images.json'), {})[u.href].file);
      if (!f || !existsSync(f)) return r.fulfill({ status: 404, body: '' }); return send(readFileSync(f), MIME[extname(f)] ?? 'application/octet-stream'); });
    await p.goto('http://kit.local/'); await p.waitForFunction(() => window.__kit); pages.push(p);
  }
  return { b, pages };
}
async function forceStates(p) {
  const n = await p.evaluate(() => { const e = [...document.querySelectorAll('[data-kit-force]')]; e.forEach((x, i) => x.setAttribute('data-kit-fid', i)); return e.map(x => x.dataset.kitForce); }); if (!n.length) return;
  const c = p.__cdp ??= await p.context().newCDPSession(p); await c.send('DOM.enable'); await c.send('CSS.enable'); const { root } = await c.send('DOM.getDocument', { depth: 0 });
  for (const [i, s] of n.entries()) { const { nodeId } = await c.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-kit-fid="${i}"]` }); await c.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: s.split(',') }); }
}
function grid(set, vs, sizes) {
  const axes = Object.entries(set.axes ?? {}); const col = set.cols ?? axes.at(-1)?.[0]; const cv = axes.find(a => a[0] === col)?.[1].map(String) ?? ['']; const rowKey = v => JSON.stringify({ ...v, [col]: 0 }); const rows = [...new Set(vs.map(rowKey))]; const gap = set.gap ?? 32, pad = set.pad ?? 40; const W = cv.map(() => 0), H = rows.map(() => 0);
  const at = vs.map((v, i) => { const c = Math.max(0, cv.indexOf(v[col] ?? '')), r = rows.indexOf(rowKey(v)); W[c] = Math.max(W[c], Math.ceil(sizes[i]?.[0] ?? 0)); H[r] = Math.max(H[r], Math.ceil(sizes[i]?.[1] ?? 0)); return [c, r]; });
  const X = W.map((_, i) => pad + W.slice(0, i).reduce((a, b) => a + b + gap, 0)), Y = H.map((_, i) => pad + H.slice(0, i).reduce((a, b) => a + b + gap, 0));
  return { pos: at.map(([c, r]) => [X[c], Y[r]]), size: [X.at(-1) + W.at(-1) + pad, Y.at(-1) + H.at(-1) + pad] };
}
/** At most four extracts run at once on this machine; the rest wait their turn. */
async function turn() {
  const base = join(KIT, 'cache/turns'); mkdirSync(base, { recursive: true });
  for (;;) { for (let i = 0; i < 4; i++) { const f = join(base, String(i)); try { writeFileSync(f, String(process.pid), { flag: 'wx' }); process.on('exit', () => rmSync(f, { force: true })); return; } catch { let alive = true; try { process.kill(+readFileSync(f, 'utf8'), 0); } catch (e) { alive = e.code === 'EPERM'; } if (!alive) rmSync(f, { force: true }); } } await new Promise(r => setTimeout(r, 300 + Math.random() * 400)); }
}
async function extract() {
  await turn(); const dir = out(name); const js = await bundle(name); const { b, pages } = await open(js); const warnings = new Set(), warn = m => warnings.add(m); const errors = [];
  const rec = catalog(name); const colors = new Colors(name); const icons = new Set(), deps = new Set(), images = new Set(); const P = { component: name, page: name, sets: [], frames: [] };
  const specMeta = await pages[0].evaluate(() => window.__kit.meta()); P.page = specMeta.page ?? name; const L = makeLayout({ colors, warn, icons, deps, images });
  const both = async (fn, ...a) => Promise.all(pages.map(p => p.evaluate(([fn, a]) => window.__kit[fn](...a), [fn, a])));
  /** where a picture shows dark panels, for diff */
  const panels = async n => writeFileSync(join(dir, `dark-${n}.json`), JSON.stringify(await pages[0].evaluate(() => [...document.querySelectorAll('[data-kit-mode=Dark]')].map(e => { const b = e.getBoundingClientRect(); return [b.left + scrollX, b.top + scrollY, b.right + scrollX, b.bottom + scrollY].map(Math.round); }))));
  for (const [i, set] of specMeta.sets.entries()) {
    const vs = await pages[0].evaluate(i => window.__kit.combos(i), i); let trees = [], sizes, g;
    if (set.solo) { const A = [], B = []; sizes = []; for (let j = 0; j < vs.length; j++) { await both('mountSet', i, j); for (const p of pages) await forceStates(p); sizes.push((await both('sizes', i))[0][0]); const [x, y] = await both('walkSet', i, j); A.push(x.trees[0]); B.push(y.trees[0]); x.warnings.forEach(warn); errors.push(...x.errors); await both('defaults', i); if (sizes[j]) { const r = A[j]; const clip = { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.max(1, r.w), height: Math.max(1, r.h) }; await Promise.all(['', '-dark'].map((m, k) => pages[k].screenshot({ path: join(dir, `solo-${i}-${j}${m}.png`), clip, fullPage: true }))); } } trees = A.map((t, j) => [t, B[j]]); g = grid(set, vs, sizes); }
    else {
      await both('mountSet', i); for (const p of pages) await forceStates(p); const sz = await both('sizes', i); sizes = sz[0]; g = grid(set, vs, sizes); await both('place', g.pos, sizes.map(s => s ? [s[2], s[3]] : [0, 0])); const [x, y] = await both('walkSet', i); x.warnings.forEach(warn); errors.push(...x.errors); trees = x.trees.map((t, j) => [t, y.trees[j]]);
      await both('defaults', i); await Promise.all(['', '-dark'].map(async (m, k) => { const p = pages[k], [width, height] = g.size.map(Math.ceil); await p.setViewportSize({ width: Math.min(8000, width), height: Math.min(8000, height) }).catch(() => {}); await p.screenshot({ path: join(dir, `ref-${i}${m}.png`), clip: { x: 0, y: 0, width, height }, fullPage: true }); await p.setViewportSize({ width: 1440, height: 1000 }); }));
    }
    const variants = trees.map(([l, d], j) => { if (!l) return null; const t = zip(l, d ?? l, warn); colors.ctx = { hue: ['primary', 'link', 'info', 'success', 'warning', 'danger', 'white', 'light', 'dark', 'black', 'text'].includes(vs[j].color) ? vs[j].color : '', state: vs[j].state }; const hug = a => a === undefined || a === 'auto' || /content/.test(a); const wide = set.width && !/^inline/.test(t.css?.display ?? ''); return { v: Object.entries(vs[j]).map(([k, v]) => `${k}=${v}`).join(', '), t: L.draw(t, t.k !== 'f' && t.k !== 't' || wide || !hug(t.au?.width) ? 'F' : 'H', hug(t.au?.height) ? 'H' : 'F') }; });
    P.sets.push({ name: set.name, desc: set.description ?? rec.parts?.[0]?.summary?.replace(/`/g, '') ?? '', link: rec.docsUrl, pos: g.pos, size: g.size, board: set.board ?? 'surface/body', ...(set.expose === false ? { expose: false } : {}), defs: set.defs, variants });
  }
  colors.ctx = {}; let doc = null;
  if (!rest.includes('--no-doc') && (specMeta.docs || specMeta.sets.length)) { await both('mountDoc'); const [x, y] = await both('walkDoc'); x.warnings.forEach(warn); errors.push(...x.errors); const t = zip(x.trees[0], y.trees[0], warn); doc = L.draw(t, 'F', 'H'); const h = Math.ceil(x.trees[0].h); for (const [k, m] of ['light', 'dark'].entries()) await pages[k].screenshot({ path: join(dir, `ref-doc-${m}.png`), clip: { x: 0, y: 0, width: 1200, height: h }, fullPage: true }); await panels('doc'); P.frames.push({ name: 'Docs', t: doc }); }
  let top = 0; const X = P.sets.length ? 1600 + Math.max(...P.sets.map(x => x.size[0])) : doc ? 1400 : 0;
  const LS = makeLayout({ colors, warn, icons, deps, images, screen: true }), { pair } = specMeta.screens?.length ? await import('./lib/template.mjs') : {};
  for (const [i, sc] of (specMeta.screens ?? []).entries()) {
    for (const p of pages) await p.setViewportSize({ width: sc.width, height: sc.height ?? 900 }); await both('mountScreen', i); const [x, y] = await both('walkDoc'); x.warnings.forEach(warn); errors.push(...x.errors); const t = pair(x.trees[0], y.trees[0]); const h = Math.ceil(x.trees[0].h);
    for (const [k, m] of ['light', 'dark'].entries()) await pages[k].screenshot({ path: join(dir, `ref-screen${i}-${m}.png`), clip: { x: 0, y: 0, width: sc.width, height: h }, fullPage: true }); await panels('screen' + i);
    const at = P.frames.length; P.frames.push({ name: sc.name, x: X, y: top, t: LS.draw(t, 'F', 'H') }); if (sc.dark) P.frames.push({ name: sc.name + ' / Dark', x: X + sc.width + 120, y: top, from: at, mode: 'Dark' }); top += h + 160;
  } if (specMeta.screens?.length) P.scr = 1; /* screens are fitted to the browser's sizes, see build.js */ if (P.scr) for (const p of pages) await p.setViewportSize({ width: 1440, height: 1000 });
  // real CSS variable names for the component's own colors
  const own = (rec.cssVars ?? []).map(v => v.css).filter(Boolean); if (own.length && specMeta.sets.length) { await both('mountSet', 0, ...(specMeta.sets[0].solo ? [0] : [])); const [cl, cd] = await both('cssVars', own); const hx = c => { const m = c?.match(/[\d.]+/g)?.map(Number); return m ? '#' + m.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('') + Math.round((m[3] ?? 1) * 255).toString(16).padStart(2, '0') : null; }; const roleOk = { text: /color$/, icon: /color$/, bg: /background/, border: /border/, shadow: /shadow/ }; for (const o of colors.own) { if (o.css) continue; const hit = Object.keys(cl).find(n => hx(cl[n]) === o.l && hx(cd[n]) === o.d && roleOk[o.role]?.test(n)); if (hit) o.css = hit; } }
  await b.close(); colors.save(); P.vars = colors.list; P.newVars = colors.own.filter(o => colors.used.has('Semantic|' + o.n)).map(({ k, ...o }) => o);
  const reg = Object.assign({}, ...regs().map(r => r.sets)); const ic = json(join(KIT, 'registry/icons.json'), {}); const im = json(join(KIT, 'registry/images.json'), {}); const own2 = new Set(P.sets.map(s => s.name));
  P.deps = Object.fromEntries([...deps].filter(d => !own2.has(d)).map(d => [d, reg[d]])); P.icons = Object.fromEntries([...icons].map(i => [i, ic[i]])); P.images = Object.fromEntries([...images].map(i => [i, im[new URL(i, 'http://kit.local').href]?.hash]));
  const noIcon = Object.entries(P.icons).filter(([, v]) => !v).map(([k]) => k), noImg = Object.entries(P.images).filter(([, v]) => !v).map(([k]) => k); const fonts = new Set(); const s = JSON.stringify(P); for (const m of s.matchAll(/"f":"(Inter|Inconsolata)","w":(\d+)(?:[^{}]*?"i":(1))?/g)) fonts.add(`${m[1]}|${m[2]}|${m[3] ?? 0}`); P.fonts = [...fonts]; P.ids = Object.fromEntries(Object.entries(json(join(KIT, 'registry', name + '.set.json'), { sets: {} }).sets));
  writeFileSync(join(dir, 'payload.json'), JSON.stringify(P)); const svg = toSvg(P); writeFileSync(join(dir, 'payload.svg'), svg);
  console.log(JSON.stringify({ ...(specMeta.screens?.length ? { screens: P.frames.filter(f => f.t && f.name !== 'Docs').map((f, i) => `screen${i} ${f.name}: ${Math.round(f.t.w)}x${Math.round(f.t.h)}`) } : {}), sets: P.sets.map(x => `${x.name}: ${x.variants.length} variants ${x.size.map(Math.round).join('x')}`), payloadKB: Math.round(svg.length / 1024), newVars: P.newVars.length, instances: [...deps], missingIcons: noIcon, missingImages: noImg, warnings: [...warnings], errors }, null, 1)); if (errors.length || P.sets.some(x => x.variants.some(v => !v))) process.exitCode = 1;
}
/** node kit.mjs record '<the JSON build.js returned>'   keeps the ids and publishes each spec for reuse */
function record() {
  const raw = name === '-' ? readFileSync(0, 'utf8') : name; const j = JSON.parse(raw); for (const r of j.results ?? [j]) {
    const { page: pg, sets: ss, t: _t, nodes: _n, warnings: _w, ms: _m, left: _l, error: _e, payload: _p, Docs: _d, ...frames } = r; if ((!ss || !Object.keys(ss).length) && !r.Docs && !Object.keys(frames).length) { console.log(pg ?? r.payload ?? r.left, r.error ?? 'nothing drawn'); continue; }
    const comp = readdirSync(join(KIT, 'out')).find(d => { const p = json(join(KIT, 'out', d, 'payload.json'), null); return p && (Object.keys(r.sets).length ? p.sets.some(x => x.name in r.sets) : p.page === r.page && p.frames.some(x => x.name in r)); }); if (!comp) { console.log('no spec for', r.page); continue; }
    const f = join(KIT, 'registry', comp + '.set.json'); const old = json(f, { sets: {} }); const sets = { ...old.sets, ...r.sets }; const names = new Set(json(join(KIT, 'out', comp, 'payload.json')).sets.map(x => x.name)); for (const n of Object.keys(sets)) if (!names.has(n)) { console.log(`${comp}: ${n} is no longer in the spec; its id ${sets[n]} stays in Figma until removed`); delete sets[n]; }
    writeFileSync(f, JSON.stringify({ component: comp, page: r.page, docs: r.Docs ?? old.docs, sets, ...(Object.keys(frames).length || old.frames ? { frames: { ...old.frames, ...frames } } : {}) }, null, 1)); if (!r.left && existsSync(join(KIT, 'cache/sent', comp + '.json'))) { mkdirSync(join(KIT, 'cache/pushed'), { recursive: true }); copyFileSync(join(KIT, 'cache/sent', comp + '.json'), join(KIT, 'cache/pushed', comp + '.json')); } if (!r.left && Object.keys(sets).length && existsSync(join(KIT, 'specs', comp + '.tsx'))) { /* a spec without components has nothing to reuse */ copyFileSync(join(KIT, 'specs', comp + '.tsx'), join(KIT, 'published', comp + '.tsx')); for (const [, h] of readFileSync(join(KIT, 'specs', comp + '.tsx'), 'utf8').matchAll(/from '\.\/(_[\w-]+)'/g)) copyFileSync(join(KIT, 'specs', h + '.tsx'), join(KIT, 'published', h + '.tsx')); } console.log(comp, 'recorded', Object.keys(r.sets).length, 'sets', r.left ? 'left: ' + r.left : 'and published'); } }
function diff() {
  const [all, shot] = rest; const dark = /^\d+dark$/.test(all) ? '-dark' : '', which = all.replace(/^(\d+)dark$/, '$1'); const dir = join(KIT, 'out', name); const P = json(join(dir, 'payload.json')); let ref, alt;
  const scr = which.match(/^(screen\d+)(dark)?$/); const boxes = json(join(dir, `dark-${which}.json`), null); if (scr) { ref = PNG.sync.read(readFileSync(join(dir, `ref-${scr[1]}-${scr[2] ?? 'light'}.png`))); if (boxes?.length) alt = PNG.sync.read(readFileSync(join(dir, `ref-${scr[1]}-dark.png`))); } else if (which === 'doc') { ref = PNG.sync.read(readFileSync(join(dir, 'ref-doc-light.png'))); alt = PNG.sync.read(readFileSync(join(dir, 'ref-doc-dark.png'))); } else { const s = P.sets[+which]; const f = join(dir, `ref-${which}${dark}.png`); if (existsSync(f)) ref = PNG.sync.read(readFileSync(f)); else { ref = new PNG({ width: Math.ceil(s.size[0]), height: Math.ceil(s.size[1]) }); ref.data.fill(255); if (dark) for (let i = 0; i < ref.data.length; i += 4) ref.data.set([20, 22, 26], i); s.variants.forEach((_, j) => { const q = join(dir, `solo-${which}-${j}${dark}.png`); if (!existsSync(q)) return; const a = PNG.sync.read(readFileSync(q)); PNG.bitblt(a, ref, 0, 0, Math.min(a.width, ref.width - Math.round(s.pos[j][0])), Math.min(a.height, ref.height - Math.round(s.pos[j][1])), Math.round(s.pos[j][0]), Math.round(s.pos[j][1])); }); } }
  const got = PNG.sync.read(readFileSync(shot)); const k = got.width / ref.width, sc = Math.abs(k - 1) < .1 ? 1 : k; const W = Math.min(ref.width, Math.round(got.width / sc)), H = Math.min(ref.height, Math.round(got.height / sc)); const o = new PNG({ width: W * 3 + 40, height: H }); o.data.fill(255); const at = (p, x, y, s = 1) => { const i = (Math.min(p.height - 1, Math.floor(y * s)) * p.width + Math.min(p.width - 1, Math.floor(x * s))) * 4; return [p.data[i], p.data[i + 1], p.data[i + 2]]; }; const bad = new Uint8Array(W * H); const either = alt && [ref, alt]; /* dark inside the dark panels, light elsewhere, either one at a panel's round corners */ const refs = !alt ? () => [ref] : !boxes ? () => either : (x, y) => { const b = boxes.find(b => x >= b[0] && x < b[2] && y >= b[1] && y < b[3]); return !b ? [ref] : Math.min(x - b[0], b[2] - 1 - x) < 13 && Math.min(y - b[1], b[3] - 1 - y) < 13 ? either : [alt]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const R = refs(x, y), a = at(R[0], x, y), b = at(got, x, y, sc); let d = 255 * 3; for (const r of R) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = at(r, Math.max(0, x + dx), Math.max(0, y + dy)); d = Math.min(d, Math.abs(q[0] - b[0]) + Math.abs(q[1] - b[1]) + Math.abs(q[2] - b[2])); } const hit = d > 90; bad[y * W + x] = hit ? 1 : 0; const put = (X, c) => { const i = (y * o.width + X) * 4; o.data[i] = c[0]; o.data[i + 1] = c[1]; o.data[i + 2] = c[2]; o.data[i + 3] = 255; }; put(x, a); put(W + 20 + x, b); put(W * 2 + 40 + x, hit ? [230, 0, 60] : a.map(v => 200 + v * 0.2)); }
  const f = join(dir, `diff-${which}${dark}.png`); writeFileSync(f, PNG.sync.write(o)); const res = { file: f, size: `${ref.width}x${ref.height}`, figma: `${Math.round(got.width / sc)}x${Math.round(got.height / sc)}`, overall: +(bad.reduce((a, b) => a + b, 0) / (W * H) * 100).toFixed(3) + '%' };
  if (/^\d+$/.test(which)) { const s = P.sets[+which]; res.worst = s.variants.map((v, j) => { const [x0, y0] = s.pos[j].map(Math.round); let n = 0, t = 0; for (let y = y0; y < Math.min(H, y0 + Math.ceil(v.t.h)); y++) for (let x = x0; x < Math.min(W, x0 + Math.ceil(v.t.w)); x++) { t++; n += bad[y * W + x]; } return [v.v, +(n / Math.max(1, t) * 100).toFixed(1)]; }).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([a, b]) => `${b}% ${a}`); } console.log(JSON.stringify(res, null, 1));
}
/** A drawn tree with names in place of this payload's own variable numbers, so two payloads can be compared. */
function canon(P) {
  const v = i => typeof i === 'number' ? P.vars[i] ?? i : i; const go = n => Array.isArray(n) ? n.map(go) : n && typeof n === 'object' ? Object.fromEntries(Object.entries(n).map(([k, x]) => [k, k === 'bg' || k === 'ink' || k === 'c' ? (typeof x === 'number' ? v(x) : go(x)) : k === 'oc' ? x.map(([a, c]) => [a, v(c)]) : k === 'inks' ? x.map(([h, r, i]) => [h, r, v(i)]) : k === 'gr' ? x.map(g => ({ ...g, s: g.s.map(([p, i]) => [p, v(i)]) })) : k === 'set' ? x + '@' + (P.deps[x] ?? P.ids[x] ?? '') : k === 'img' ? x + '@' + P.images[x] : go(x)])) : n;
  return n => JSON.stringify(go(n));
}
/** What has to be drawn: everything the first time, then only the variants and frames that differ from the last push. */
function changes(n, all) {
  const P = json(join(KIT, 'out', n, 'payload.json')), f = join(KIT, 'cache/pushed', n + '.json'); if (all || !existsSync(f)) return { P, pick: '' }; const Q = json(f), a = canon(P), b = canon(Q); const pick = [], note = [];
  P.sets.forEach((s, i) => { const o = Q.sets.find(x => x.name === s.name); if (!o || !P.ids[s.name]) { pick.push(i); return; } const was = new Map(o.variants.map(v => [v.v, b(v.t)])); let same = 0; s.variants = s.variants.map(v => { if (was.get(v.v) !== a(v.t)) return v; same++; return { v: v.v, same: 1 }; }); const head = x => JSON.stringify({ ...x, variants: 0 }); if (same < s.variants.length || o.variants.length !== s.variants.length || head(s) !== head(o)) { pick.push(i); note.push(`${s.name}: ${s.variants.length - same} of ${s.variants.length}`); } });
  P.frames.forEach((x, i) => { const o = Q.frames.find(y => y.name === x.name); if (!o || a(x) !== b(o) || x.from !== undefined && pick.includes('f' + x.from)) pick.push('f' + i); });
  return { P, pick: pick.length === P.sets.length + P.frames.length ? '' : pick.length ? '#' + pick.join(',') : null, note };
}
/** node kit.mjs upload <Name,Name…> <submitUrl>… [--all]   posts payloads in parallel, prints the node ids for PAYLOADS. A component
 * that was recorded sends only what changed since; --all draws everything again. */
async function upload() {
  const all = rest.includes('--all'); if (all) rest.splice(rest.indexOf('--all'), 1); const names = name.split(','); mkdirSync(join(KIT, 'cache/sent'), { recursive: true }); if (rest.length < names.length) throw new Error(`${names.length} payloads, ${rest.length} urls`);
  const lane = [Promise.resolve()]; /* one at a time, or Figma's server times out while others upload */ const ids = (await Promise.all(names.map(async (n, i) => { const c = changes(n, all); if (c.pick === null) { console.log('// ' + n + ' has not changed since the last push'); return null; } if (c.note?.length) console.log('// ' + n + ' draws ' + c.note.join(', ')); copyFileSync(join(KIT, 'out', n, 'payload.json'), join(KIT, 'cache/sent', n + '.json')); const f = new FormData(); f.append('file', new Blob([toSvg(c.P)], { type: 'image/svg+xml' }), n + '.svg'); const sent = lane[0].then(() => fetch(rest[i], { method: 'POST', body: f })); lane[0] = sent.catch(() => {}); const r = await sent; const j = await r.json().catch(() => ({})); return j.placedOnNodeId ? j.placedOnNodeId + c.pick : `FAILED ${n}: ${r.status} ${JSON.stringify(j).slice(0, 200)}`; }))).filter(Boolean);
  console.log('const PAYLOADS = ' + JSON.stringify(ids) + ';');
}
/** node kit.mjs check <Name>:<set#|doc>=<url> …   downloads Figma screenshots and diffs each one */
async function check() { const { spawnSync } = await import('node:child_process'); await Promise.all([name, ...rest].map(async a => { const [, n, w, u] = a.match(/^([\w-]+):(\w+)=(.+)$/); const f = join(KIT, 'out', n, `fig-${w}.png`); writeFileSync(f, Buffer.from(await (await fetch(u)).arrayBuffer())); const r = JSON.parse(spawnSync(process.execPath, [join(KIT, 'kit.mjs'), 'diff', n, w, f], { encoding: 'utf8' }).stdout || '{"overall":"diff failed"}'); console.log(`${n}:${w}  ${r.overall}  ${r.size === r.figma ? r.size : `SIZE browser ${r.size} figma ${r.figma}`}${r.worst ? '  worst ' + r.worst.slice(0, 3).join(' | ') : ''}`); })); }
/** node kit.mjs image <src>=<submitUrl> …   uploads pictures specs use; src is the address in the spec, such as /img/logo.png */
async function image() {
  const f = join(KIT, 'registry/images.json'); const got = await Promise.all([name, ...rest].map(async a => { const k = a.lastIndexOf('=https://mcp.figma.com'); const href = new URL(a.slice(0, k), 'http://kit.local').href, path = new URL(href).pathname; const file = [join(ROOT, 'docs/static', path), join(ROOT, 'bulma-ui/public', path), join(KIT, 'assets', path)].find(existsSync); if (!file) return [href, null, 'no file for ' + path]; const r = await fetch(a.slice(k + 1), { method: 'POST', headers: { 'content-type': MIME[extname(file)] }, body: readFileSync(file) }); const j = await r.json().catch(() => ({})); return [href, j.imageHash, j.placedOnNodeId ?? JSON.stringify(j).slice(0, 200)]; }));
  const im = json(f, {}); for (const [h, hash] of got) if (hash) im[h] = { ...im[h], hash }; writeFileSync(f, JSON.stringify(im, null, 1)); console.log('saved', got.filter(g => g[1]).length, 'of', got.length, '. Remove these frames from the Build page:', JSON.stringify(got.map(g => g[2])));
}
/** node kit.mjs shot <url> <file>   downloads a Figma screenshot */
async function shot() { const r = await fetch(name); writeFileSync(rest[0], Buffer.from(await r.arrayBuffer())); console.log(r.status, rest[0]); }
/** node kit.mjs props <Name>   the component's props, parts and CSS variables, in short */
function props() { const r = catalog(name); console.log(`${r.name ?? name}  ${r.category ?? ''}\n${r.import ?? ''}\n${r.docsUrl ?? ''}\n${r.purpose ?? ''}`); for (const p of r.parts ?? []) { console.log(`\n${p.path}: ${p.summary ?? ''}`); for (const x of p.props ?? []) if (!x.inherited && !x.deprecated) console.log(`  ${x.name}: ${String(x.type).slice(0, 160)}${x.default ? ' = ' + x.default : ''}  ${String(x.description ?? '').split(/(?<=\.)\s/)[0].slice(0, 120)}`); } const a = r.accessibility; if (a) console.log('\nAccessibility:\n' + (typeof a === 'string' ? a : JSON.stringify(a)).slice(0, 1800)); }
/** node kit.mjs template <slug> [--pages /,/menu]   and   template-upload <slug> <url> …   see lib/template.mjs */
const tools = { json, esbuild, req, FA, MIME, turn, out, regs, fontDir: fdir, fontFaces: fonts, published: () => readdirSync(join(KIT, 'published')).filter(f => f.endsWith('.tsx') && f[0] !== '_') };
const template = async () => (await import('./lib/template.mjs')).template(name, rest, tools), templateUpload = async () => (await import('./lib/template.mjs')).templateUpload(name, rest, tools);
const cmds = { props, extract, record, diff, upload, shot, check, image, template, 'template-upload': templateUpload }; if (!cmds[cmd]) { console.error('usage: kit.mjs props|extract|upload|record|check|diff|image|shot …'); process.exit(2); } await cmds[cmd]();
