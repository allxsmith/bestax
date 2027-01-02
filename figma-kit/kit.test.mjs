// What can go wrong without anyone noticing: a change that is not seen, and a script that undoes another one's work.
// pnpm -C .. exec vitest run --root figma-kit kit.test.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { canon } from './lib/canon.mjs';
import { KIT } from './lib/css.mjs';
import { links } from './lib/links.mjs';

const text = (c, dc) => ({ k: 't', n: 'label', t: 'Open', c, dc });
const payload = (vars, variants, more = {}) => ({
  component: 'Link',
  vars,
  dims: [],
  deps: {},
  ids: { Link: '1:2' },
  images: {},
  frames: [],
  sets: [{ name: 'Link', variants, ...more }],
});

describe('canon', () => {
  it('sees that the line under words took another color at the same place in the list', () => {
    const a = canon(payload(['text', 'line-a'], [])),
      b = canon(payload(['text', 'line-b'], []));
    expect(a(text(0, 1))).not.toBe(b(text(0, 1)));
  });
  it('sees no change when only the list moved', () => {
    const a = canon(payload(['text', 'line'], [])),
      b = canon(payload(['line', 'text'], []));
    expect(a(text(0, 1))).toBe(b(text(1, 0)));
  });
});

describe('links', () => {
  const box = { k: 'f', n: 'box', kids: [], bg: 0 };
  const v = name => ({ v: name, t: box });
  it('leaves nothing for build.js when only a color moved', () => {
    const { out, left } = links(
      payload(['b'], [v('a')]),
      payload(['a'], [v('a')])
    );
    expect(left).toEqual([]);
    expect(out.sets).toHaveLength(1);
  });
  it('leaves a variant that is gone to build.js', () => {
    const { left } = links(
      payload(['b'], [v('a')]),
      payload(['a'], [v('a'), v('z')])
    );
    expect(left).toEqual(['0 Link z: gone']);
  });
  it('leaves other properties of a set to build.js', () => {
    const { left } = links(
      payload(['a'], [v('a')], { desc: 'new' }),
      payload(['a'], [v('a')], { desc: 'old' })
    );
    expect(left).toHaveLength(1);
  });
});

/** As much of Figma's plugin API as the two scripts that write variables use. */
function fakeFigma() {
  const cols = [],
    vars = [],
    styles = { text: [], effect: [] };
  let id = 0;
  const payloads = {};
  const style = (list, more) => {
    const s = {
      id: `S:${++id}`,
      name: '',
      boundVariables: {},
      setBoundVariable(f, v) {
        s.boundVariables[f] = { id: v.id };
      },
      ...more,
    };
    list.push(s);
    return s;
  };
  const figma = {
    getNodeByIdAsync: async n => ({
      findAllWithCriteria: () => [{ characters: JSON.stringify(payloads[n]) }],
      remove() {},
    }),
    loadFontAsync: async () => {},
    getLocalTextStylesAsync: async () => styles.text,
    getLocalEffectStylesAsync: async () => styles.effect,
    createTextStyle: () => style(styles.text),
    createEffectStyle: () => style(styles.effect, { effects: [] }),
    variables: {
      getLocalVariableCollectionsAsync: async () => cols,
      getLocalVariablesAsync: async () => vars,
      createVariableCollection(name) {
        const c = {
          id: `C:${++id}`,
          name,
          modes: [{ modeId: `m${++id}`, name: 'Mode 1' }],
          get variableIds() {
            return vars
              .filter(v => v.variableCollectionId === c.id)
              .map(v => v.id);
          },
          renameMode(m, n) {
            c.modes.find(x => x.modeId === m).name = n;
          },
          addMode(n) {
            c.modes.push({ modeId: `m${++id}`, name: n });
          },
        };
        cols.push(c);
        return c;
      },
      createVariable(name, c, type) {
        const v = {
          id: `VariableID:${++id}`,
          name,
          variableCollectionId: c.id,
          resolvedType: type,
          valuesByMode: {},
          codeSyntax: {},
          scopes: [],
          setValueForMode(m, x) {
            v.valuesByMode[m] = x;
          },
          setVariableCodeSyntax(p, s) {
            v.codeSyntax[p] = s;
          },
        };
        vars.push(v);
        return v;
      },
      createVariableAlias: v => ({ type: 'VARIABLE_ALIAS', id: v.id }),
      setBoundVariableForEffect: (e, f, v) => ({
        ...e,
        boundVariables: { ...e.boundVariables, [f]: { id: v.id } },
      }),
    },
  };
  const run = (file, P, more = '') => {
    payloads.p = P;
    const src = readFileSync(join(KIT, 'runtime', file), 'utf8');
    const Async = (async () => {}).constructor;
    return new Async('figma', `const PAYLOAD_ID = 'p';${more}\n${src}`)(figma);
  };
  return { cols, vars, styles, run };
}
const tokens = {
  vars: [
    {
      c: 'Semantic',
      n: 'primary/base',
      t: 'COLOR',
      v: ['#1e6c99ff', '#1e6c99ff'],
      s: [],
      css: '--p',
    },
    {
      c: 'Typography',
      n: 'family/primary',
      t: 'STRING',
      v: ['Inter'],
      s: [],
      css: '--f',
    },
    {
      c: 'Typography',
      n: 'family/title',
      t: 'STRING',
      v: ['Inter'],
      s: [],
      css: '--t',
    },
  ],
  text: [
    { n: 'Title/is-1', fam: 'Inter', st: 'Bold', size: 48, lh: 112 },
    { n: 'Text/normal', fam: 'Inter', st: 'Regular', size: 16, lh: 150 },
  ],
  effects: [
    {
      n: 'Shadow/default',
      layers: [{ x: 0, y: 8, blur: 16, spread: -2, cv: 'primary/base' }],
    },
  ],
};
const themes = link => ({
  cols: [
    { name: 'Theme', modes: ['Bestax', 'Fennel'] },
    { name: 'More themes', modes: ['None', 'Mono'] },
  ],
  vars: link
    ? [
        [
          'light/primary/base',
          'COLOR',
          ['#00aa00ff'],
          ['#000000ff'],
          '#1e6c99ff',
          '--p',
        ],
      ]
    : [],
  more: [],
  links: [
    [
      'Semantic|primary/base',
      0,
      link ? 'light/primary/base' : null,
      '#1e6c99ff',
    ],
  ],
});

describe('the scripts that write variables', () => {
  const light = f =>
    f.vars.find(v => v.name === 'primary/base').valuesByMode[
      f.cols.find(c => c.name === 'Semantic').modes[0].modeId
    ];
  it('tokens.js leaves what the themes hold, and the styles tied to them', async () => {
    const f = fakeFigma();
    await f.run('tokens.js', tokens);
    await f.run('themes.js', themes(true), 'const FROM = 0;');
    expect(light(f).type).toBe('VARIABLE_ALIAS');
    const title = f.styles.text.find(s => s.name === 'Title/is-1'),
      own = f.vars.find(v => v.name === 'family/title'),
      shadow = f.styles.effect[0];
    title.setBoundVariable('fontFamily', own);
    shadow.effects = shadow.effects.map(e => ({
      ...e,
      boundVariables: { ...e.boundVariables, radius: { id: own.id } },
    }));
    const out = await f.run('tokens.js', tokens);
    expect(out.themed).toBe(1);
    expect(light(f).type).toBe('VARIABLE_ALIAS');
    expect(title.boundVariables.fontFamily.id).toBe(own.id);
    expect(shadow.effects[0].boundVariables.radius).toBeDefined();
  });
  it('themes.js gives a color its stock value back when no theme changes it any more', async () => {
    const f = fakeFigma();
    await f.run('tokens.js', tokens);
    await f.run('themes.js', themes(true), 'const FROM = 0;');
    const out = await f.run('themes.js', themes(false), 'const FROM = 0;');
    expect(out.freed).toBe(1);
    expect(light(f)).toMatchObject({ a: 1 });
    expect(light(f).b).toBeCloseTo(0x99 / 255, 3);
  });
});
