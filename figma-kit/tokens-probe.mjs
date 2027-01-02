import { createRequire } from 'node:module';
import { join } from 'node:path';
import { buildCss, KIT, ROOT } from './lib/css.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(ROOT + '/bulma-ui/package.json')(
  'playwright'
);
const css = readFileSync(await buildCss(), 'utf8');
const b = await chromium.launch();
const p = await b.newPage();
await p.setContent(
  `<!doctype html><html data-theme="light"><head><style>${css}</style><style>*{transition:none!important}</style></head><body><div id=x></div></body></html>`
);
const read = mode =>
  p.evaluate(mode => {
    document.documentElement.dataset.theme = mode;
    const names = new Set();
    for (const s of document.styleSheets) {
      const walk = rs => {
        for (const r of rs) {
          if (r.cssRules?.length) walk(r.cssRules);
          if (
            r.style &&
            /(^|,)\s*(:root|\[data-theme)/.test(r.selectorText || '')
          )
            for (const n of r.style) if (n.startsWith('--')) names.add(n);
        }
      };
      walk(s.cssRules);
    }
    const x = document.getElementById('x');
    const cs = getComputedStyle(document.documentElement);
    const o = {};
    const cv = document
      .createElement('canvas')
      .getContext('2d', { willReadFrequently: true });
    for (const n of names) {
      const raw = cs.getPropertyValue(n).trim();
      const e = { raw: raw.slice(0, 120) };
      x.style.color = '';
      x.style.color = 'rgb(1, 2, 3)';
      x.style.color = `var(${n})`;
      if (CSS.supports('color', raw)) {
        const c = getComputedStyle(x).color;
        e.color = c;
      } else {
        x.style.width = '';
        x.style.position = 'absolute';
        if (
          CSS.supports('width', raw) &&
          !/^(auto|none|inherit|initial|unset)$/.test(raw)
        ) {
          x.style.width = `var(${n})`;
          e.px = getComputedStyle(x).width;
          x.style.width = '';
        }
      }
      o[n] = e;
    }
    return o;
  }, mode);
const shadow = mode =>
  p.evaluate(mode => {
    document.documentElement.dataset.theme = mode;
    const x = document.getElementById('x');
    x.style.fontSize = '16px';
    x.style.boxShadow = 'var(--bulma-shadow)';
    const s = getComputedStyle(x).boxShadow;
    x.style.boxShadow = '';
    return s.split(/,(?![^(]*\))/).map(l => {
      const color = l.match(/rgba?\([^)]*\)/)[0];
      const [X, y, blur, spread] = l
        .replace(color, '')
        .match(/-?[\d.]+px/g)
        .map(parseFloat);
      return { x: X, y, blur, spread, color };
    });
  }, mode);
writeFileSync(
  join(KIT, 'cache/shadows.json'),
  JSON.stringify(
    { light: await shadow('light'), dark: await shadow('dark') },
    null,
    1
  )
);
const light = await read('light'),
  dark = await read('dark');
await b.close();
const rows = Object.keys(light).map(n => ({ n, l: light[n], d: dark[n] }));
writeFileSync(
  join(KIT, 'cache/tokens-probe.json'),
  JSON.stringify(rows, null, 1)
);
const col = rows.filter(r => r.l.color);
const dim = rows.filter(r => r.l.px);
const rest = rows.filter(r => !r.l.color && !r.l.px);
console.log(
  rows.length,
  'colors',
  col.length,
  'dims',
  dim.length,
  'rest',
  rest.length
);
console.log('COL');
console.log(
  col
    .map(
      r =>
        r.n.slice(8) +
        ' ' +
        r.l.color.replace(/rgba?|\s/g, '') +
        (r.l.color !== r.d.color
          ? ' D' + r.d.color.replace(/rgba?|\s/g, '')
          : '')
    )
    .join('\n')
);
console.log('DIM');
console.log(
  dim
    .map(
      r =>
        r.n.slice(8) + '=' + r.l.px + (r.l.px !== r.d.px ? '/D' + r.d.px : '')
    )
    .join('  ')
);
console.log('REST');
console.log(
  rest
    .map(
      r =>
        r.n.slice(8) +
        '=' +
        r.l.raw.slice(0, 50) +
        (r.l.raw !== r.d.raw ? ' /D ' + r.d.raw.slice(0, 30) : '')
    )
    .join(' | ')
);
