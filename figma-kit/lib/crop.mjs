// node lib/crop.mjs in.png out.png x y w h [scale]   cuts a piece out to look at closely
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './css.mjs';
const d = join(ROOT, 'node_modules/.pnpm');
const { PNG } = createRequire(
  join(
    d,
    readdirSync(d).find(x => x.startsWith('pngjs@7')),
    'node_modules/pngjs/package.json'
  )
)('pngjs');
const [, , a, b, ...n] = process.argv;
const [x, y, w, h, s = 1] = n.map(Number);
const p = PNG.sync.read(readFileSync(a));
const o = new PNG({ width: w * s, height: h * s });
for (let j = 0; j < h * s; j++)
  for (let i = 0; i < w * s; i++) {
    const sx = x + Math.floor(i / s),
      sy = y + Math.floor(j / s);
    const k = (j * o.width + i) * 4;
    if (sx >= p.width || sy >= p.height) {
      o.data[k + 3] = 255;
      continue;
    }
    const q = (sy * p.width + sx) * 4;
    for (let c = 0; c < 4; c++) o.data[k + c] = p.data[q + c];
  }
writeFileSync(b, PNG.sync.write(o));
