// Corners, line widths and focus rings that a theme changes, as variables. A part keeps its stock number, and `tv` names the
// variable next to it. Shared sizes are in lib/themes.mjs; what only one component has is in registry/<Name>.sizes.json.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KIT } from './css.mjs';
import { sizes as shared } from './themes.mjs';

const near = (a, b) => a === b || Math.abs(a - b) < 0.06;
/** What build.js ties a corner to without being told. */
const USUAL = {
  4: 'radius/small',
  6: 'radius/normal',
  8: 'radius/medium',
  12: 'radius/large',
};
const half = (a, warn, what) =>
  a.slice(0, 12).map((x, i) => {
    const y = a[i + 12];
    if (x === null || x === undefined) return y ?? null;
    if (y !== null && y !== undefined && !near(x, y))
      warn?.(`${what} differs between light and dark in a theme`);
    return x;
  });

export class Sizes {
  constructor(component, warn) {
    this.comp = component.toLowerCase();
    this.warn = warn;
    this.file = join(KIT, 'registry', component + '.sizes.json');
    this.own = existsSync(this.file)
      ? JSON.parse(readFileSync(this.file, 'utf8'))
      : [];
    this.all = shared().filter(z => z.c === 'Dimensions');
    this.list = [];
    this.used = new Set();
  }
  index(n) {
    const k = 'Dimensions|' + n,
      i = this.list.indexOf(k);
    return i < 0 ? this.list.push(k) - 1 : i;
  }
  /** The index of the variable for a number that is `stock` now and `looks` (24) in the themes. -1: no variable, undefined: the usual one. */
  of(kind, stock, looks, part) {
    const v = half(looks, this.warn, `${kind} of ${part}`);
    if (v.every(x => x === null)) return undefined;
    const fit = z =>
      near(z.v[0], stock) &&
      v.every((x, i) => x === null || near(x, z.v[i + 1]));
    const usual = kind === 'radius' && this.all.find(z => z.n === USUAL[stock]);
    if (usual && fit(usual)) return undefined;
    if (v.every(x => x === null || near(x, stock)))
      return usual ? -1 : undefined;
    const z = this.all.find(z => z.kind === kind && fit(z));
    if (z) return this.index(z.n);
    let o = this.own.find(
      z =>
        z.kind === kind &&
        near(z.v[0], stock) &&
        v.every(
          (x, i) => x === null || z.v[i + 1] === null || near(x, z.v[i + 1])
        )
    );
    if (o) o.v = o.v.map((x, i) => x ?? v[i - 1]);
    else {
      const base = `component/${this.comp}/${kind}`;
      let n = base,
        i = 2;
      while (this.own.some(z => z.n === n)) n = `${base}-${i++}`;
      o = {
        c: 'Dimensions',
        n,
        kind,
        v: [stock, ...v],
        s: [
          kind === 'radius'
            ? 'CORNER_RADIUS'
            : kind === 'ring'
              ? 'EFFECT_FLOAT'
              : 'STROKE_FLOAT',
        ],
      };
      this.own.push(o);
    }
    this.used.add(o.n);
    return this.index(o.n);
  }
  /** Four corners or sides: one index when they agree. */
  four(kind, stock, looks, part) {
    const at = (x, i) => (Array.isArray(x) ? x[i] : (x ?? null)),
      r = [0, 1, 2, 3].map(i =>
        this.of(
          kind,
          at(stock, i) ?? 0,
          looks.map(x => at(x, i)),
          part
        )
      );
    return r.every(x => x === r[0]) ? r[0] : r.map(x => x ?? null);
  }
  save() {
    const keep = this.own.filter(z => this.used.has(z.n));
    if (keep.length)
      writeFileSync(
        this.file,
        '[\n' +
          keep
            .map(
              z =>
                ' ' +
                JSON.stringify({ ...z, v: z.v.map((x, i) => x ?? z.v[0]) })
            )
            .join(',\n') +
          '\n]\n'
      );
    else if (existsSync(this.file)) rmSync(this.file);
  }
}
