import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { walk, query, takeWarnings } from './walk.js';
import { arrange } from './arrange';
import { DocPage } from './docpage';
import type { KitSet, KitSpec, V } from './kit';
export function combos(set: KitSet): V[] {
  let out: V[] = [{}];
  for (const [a, vs] of Object.entries(set.axes ?? {}))
    out = out.flatMap(o => vs.map(x => ({ ...o, [a]: String(x) })));
  return out;
}
const frames = (n = 2) =>
  new Promise<void>(r => {
    const f = (i: number) => (i ? requestAnimationFrame(() => f(i - 1)) : r());
    f(n);
  });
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
class Catch extends React.Component<{
  children: React.ReactNode;
  onError: (e: Error) => void;
}> {
  state = { e: null as Error | null };
  static getDerivedStateFromError(e: Error) {
    return { e };
  }
  componentDidCatch(e: Error) {
    this.props.onError(e);
  }
  render() {
    return this.state.e ? null : this.props.children;
  }
}
export function start(spec: KitSpec, published: KitSet[], record: any) {
  /* Collapsed borders give a cell half of each line, so it measures 40.5 or 41.5 px. Here a line belongs to one cell, which draws the same picture from whole cells. */
  const lines = document.createElement('style');
  lines.textContent =
    '.table, .content table { border-collapse: separate; border-spacing: 0 } .table.is-bordered { border: 0 solid var(--bulma-table-cell-border-color); border-width: 1px 0 0 1px } .table.is-bordered :is(td, th), .table.is-bordered tr:last-child :is(td, th) { border-width: 0 1px 1px 0 } .tooltip-content { --tooltip-arrow-offset: 0px !important } .tooltip:is(.is-left, .is-right) > .tooltip-content { top: 50% !important } .tooltip:not(.is-left, .is-right) > .tooltip-content { left: 50% !important }';
  document.head.append(lines);
  /** Gives the columns of a table whole widths. */
  const whole = (host: HTMLElement) => {
    for (const t of host.querySelectorAll('table')) {
      const r = t.rows[0],
        cs = r ? [...r.cells] : [];
      if (
        getComputedStyle(t).display !== 'table' ||
        cs.length < 2 ||
        t.querySelector('[colspan]')
      )
        continue;
      const w = cs.map(c => c.getBoundingClientRect().width);
      if (w.every(x => Math.abs(x - Math.round(x)) < 0.02)) continue;
      const big = w.indexOf(Math.max(...w)),
        up = w.map(x => Math.ceil(x - 0.02)),
        all = Math.round(t.getBoundingClientRect().width);
      if (
        Math.abs(
          t.getBoundingClientRect().width - (t.parentElement?.clientWidth ?? 0)
        ) < 1
      )
        up[big] += all - t.clientLeft - up.reduce((a, x) => a + x, 0);
      /* a table as wide as its box stays that wide */ cs.forEach((c, i) => {
        c.style.width = up[i] + 'px';
      });
      t.style.width = up.reduce((a, x) => a + x, t.clientLeft) + 'px';
      t.style.tableLayout = 'fixed';
    }
  };
  const errors: string[] = [];
  let live: { root: any; host: HTMLElement }[] = [];
  const stage = document.getElementById('stage')!;
  // each host has a transform, so position: fixed stays inside it
  const mount = async (node: React.ReactNode, width?: number) => {
    const host = document.createElement('div');
    host.style.cssText = `position:absolute;left:0;top:0;width:${width ? width + 'px' : 'max-content'}`;
    stage.append(host);
    const root = createRoot(host);
    flushSync(() =>
      root.render(
        <Catch onError={e => errors.push(String(e?.stack ?? e).slice(0, 400))}>
          {node}
        </Catch>
      )
    );
    const m = { root, host };
    live.push(m);
    return m;
  };
  const clear = async () => {
    for (const m of live) {
      m.root.unmount();
      m.host.remove();
    }
    live = [];
    await frames(1);
  };
  const rootOf = (set: KitSet, host: HTMLElement) =>
    (set.root ? set.root(host) : host.firstElementChild) as HTMLElement | null;
  const force = (host: Element, f?: Record<string, string[]>) => {
    for (const [sel, st] of Object.entries(f ?? {})) {
      const el =
        sel === ':root' ? host.firstElementChild : host.querySelector(sel);
      el?.setAttribute('data-kit-force', st.join(','));
    }
  };
  const marks = (set: KitSet, el: Element) => {
    const m = new Map<Element, any[]>();
    const miss: string[] = [];
    const put = (kind: string, name: string, sel: any) => {
      const t = query(el, sel);
      if (!t) {
        miss.push(`${kind} '${name}'`);
        return;
      }
      m.set(t, [...(m.get(t) ?? []), { kind, name }]);
    };
    for (const [n, s] of Object.entries(set.text ?? {})) put('text', n, s);
    for (const [n, s] of Object.entries(set.show ?? {}))
      put('show', n, (s as any)?.sel ?? s);
    for (const [n, s] of Object.entries(set.swap ?? {})) {
      const t = query(el, s);
      const g = t && (t.matches('i') ? t : t.querySelector('i'));
      if (g) m.set(g, [...(m.get(g) ?? []), { kind: 'swap', name: n }]);
      else miss.push(`swap '${n}'`);
    }
    for (const [n, s] of Object.entries(set.slots ?? {})) put('slot', n, s);
    return { m, miss };
  };
  const names = (o?: Record<string, any>) =>
    Object.fromEntries(
      Object.entries(o ?? {}).map(([k, v]) => [
        k,
        v && typeof v === 'object' && 'def' in v ? v.def : true,
      ])
    );
  const api = {
    meta: () =>
      JSON.parse(
        JSON.stringify({
          page: spec.page,
          docs: !!spec.docs,
          screens: (spec.screens ?? []).map(x => ({
            name: x.name,
            width: x.width,
            height: x.height,
            dark: x.dark !== false,
            fluid: x.fluid,
          })),
          sets: spec.sets.map(x => ({
            name: x.name,
            axes: x.axes,
            cols: x.cols,
            gap: x.gap,
            pad: x.pad,
            solo: x.solo,
            expose: x.expose,
            width: !!x.width,
            board: x.board,
            description: x.description ?? spec.docs?.summary,
            defs: {
              text: Object.keys(x.text ?? {}),
              show: names(x.show),
              swap: Object.keys(x.swap ?? {}),
              slot: Object.keys(x.slots ?? {}),
            },
          })),
        })
      ),
    combos: (i: number) => combos(spec.sets[i]),
    async mountSet(i: number, only?: number) {
      const set = spec.sets[i];
      await clear();
      const vs = combos(set);
      for (const [j, v] of vs.entries()) {
        if (only !== undefined && j !== only) continue;
        const m = await mount(
          set.render(v),
          typeof set.width === 'function' ? set.width(v) : set.width
        );
        m.host.style.transform = 'translate(0,0)';
      }
      await document.fonts.ready;
      await frames(3);
      if (set.settle) await new Promise(r => setTimeout(r, set.settle));
      for (const [k, m] of live.entries()) {
        const v = only !== undefined ? vs[only] : vs[k];
        if (set.act) {
          await set.act(m.host, v);
          await frames(3);
        }
        whole(m.host);
        force(m.host, set.force?.(v));
      }
      if (!set.keepFocus)
        (document.activeElement as HTMLElement | null)?.blur?.(); // a dialog's autofocus is not part of its look
      return live.length;
    },
    sizes(i: number) {
      const set = spec.sets[i];
      return live.map(m => {
        const e = rootOf(set, m.host);
        if (!e) return null;
        const r = e.getBoundingClientRect();
        return [
          r.width,
          r.height,
          r.left - m.host.getBoundingClientRect().left,
          r.top - m.host.getBoundingClientRect().top,
        ];
      });
    },
    place(pos: [number, number][], off: [number, number][]) {
      live.forEach((m, k) => {
        m.host.style.left = pos[k][0] - off[k][0] + 'px';
        m.host.style.top = pos[k][1] - off[k][1] + 'px';
      });
    },
    walkSet(i: number, only?: number) {
      const set = spec.sets[i];
      const kits = [...spec.sets.slice(0, i), ...published];
      const vs = combos(set);
      const miss = new Set<string>();
      const trees = live.map((m, k) => {
        const v = only !== undefined ? vs[only] : vs[k];
        const el = rootOf(set, m.host);
        if (!el) {
          errors.push(`${set.name} ${JSON.stringify(v)}: nothing rendered`);
          return null;
        }
        const mk = marks(set, el);
        mk.miss.forEach(x => miss.add(x));
        return walk(
          el,
          el,
          {
            kits,
            setName: set.name,
            marks: mk.m,
            names: set.names,
            hue: HUES.includes(v.color) ? v.color : '',
          },
          true
        );
      });
      return {
        trees,
        warnings: [
          ...takeWarnings(),
          ...[...miss].map(x => `${set.name}: ${x} not found in some variants`),
        ],
        errors: errors.splice(0),
      };
    },
    /** hide the parts that are off by default, so the reference shows what Figma shows */
    defaults(i: number) {
      const set = spec.sets[i];
      for (const m of live) {
        const el = rootOf(set, m.host);
        if (el)
          for (const d of Object.values(set.show ?? {}))
            if (d && typeof d === 'object' && !(d as any).def) {
              const t = query(el, (d as any).sel) as HTMLElement | null;
              if (t) {
                t.style.setProperty('display', 'none', 'important');
                if (t.matches('.icon.is-left'))
                  t.parentElement?.classList.remove('has-icons-left');
                if (t.matches('.icon.is-right'))
                  t.parentElement?.classList.remove('has-icons-right');
              }
            }
      }
    },
    async mountDoc() {
      await clear();
      const m = await mount(<DocPage spec={spec} record={record} />, 1200);
      m.host.id = 'doc';
      await document.fonts.ready;
      await frames(3);
      const ex = spec.examples ?? [];
      const slow = spec.sets.some(s => s.settle);
      if (slow) await new Promise(r => setTimeout(r, 1500));
      for (const h of m.host.querySelectorAll<HTMLElement>('[data-example]'))
        if (ex[+h.dataset.example!].place === 'fill')
          h.dataset.place = arrange(h, 'fill');
      await frames(2);
      for (const [i, e] of ex.entries())
        if (e.act)
          for (const h of m.host.querySelectorAll<HTMLElement>(
            `[data-example="${i}"]`
          )) {
            await e.act(h, {});
            await frames(2);
          }
      if (!spec.sets.some(s => s.keepFocus))
        (document.activeElement as HTMLElement | null)?.blur?.();
      await frames(2);
      for (const h of m.host.querySelectorAll<HTMLElement>('[data-example]')) {
        const e = ex[+h.dataset.example!];
        if (e.place !== 'fill') h.dataset.place = arrange(h, e.place);
      }
      whole(m.host);
      window.dispatchEvent(new Event('resize'));
      await frames(3);
      return 1;
    },
    walkDoc() {
      const el = live[0].host.firstElementChild!;
      const t = walk(
        el,
        el,
        {
          kits: [...spec.sets, ...published],
          setName: '',
          marks: new Map(),
          names: {},
          hue: '',
        },
        true
      );
      return { trees: [t], warnings: takeWarnings(), errors: errors.splice(0) };
    },
    async mountScreen(i: number) {
      const sc = spec.screens![i];
      await clear();
      const m = await mount(
        <div
          className="screen"
          style={{
            background: 'var(--bulma-body-background-color)',
            minHeight: sc.height,
          }}
        >
          {sc.css ? <style>{sc.css}</style> : null}
          {sc.render()}
        </div>,
        sc.width
      );
      m.host.style.transform = 'translate(0,0)';
      await document.fonts.ready;
      await frames(3);
      if (sc.settle) await new Promise(r => setTimeout(r, sc.settle));
      if (sc.act) {
        await sc.act(m.host, {});
        await frames(3);
      }
      (document.activeElement as HTMLElement | null)?.blur?.();
      return 1;
    },
    /** resolves the component's own CSS variables on a rendered element */
    cssVars(names: string[]) {
      const out: Record<string, string> = {};
      const el = live[0]?.host.querySelector('*');
      if (!el) return out;
      const all = [el, ...live[0].host.querySelectorAll('*')].slice(0, 60);
      const p = document.createElement('i');
      p.style.display = 'none';
      for (const n of names)
        for (const e of all) {
          const raw = getComputedStyle(e).getPropertyValue(n).trim();
          if (!raw || !CSS.supports('color', raw)) continue;
          e.append(p);
          p.style.color = '';
          p.style.color = `var(${n})`;
          out[n] = getComputedStyle(p).color;
          p.remove();
          break;
        }
      return out;
    },
  };
  (window as any).__kit = api;
}
