// Runs in a template's own page, beside its app. kit.mjs template drives it. See lib/template.mjs.
import { takeWarnings, walk } from './walk.js';
import type { KitSet } from './kit';
const GENERIC =
  /^(serif|sans-serif|system-ui|ui-[a-z-]+|-apple-system|blinkmacsystemfont|cursive|fantasy|math|emoji)$/i;
const clean = (f: string) => f.trim().replace(/^["']|["']$/g, '');
/** A short content hash, so a picture keeps its name from one run to the next. */
function hash(s: string) {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a =
    Math.imul(a ^ (a >>> 16), 2246822507) ^
    Math.imul(b ^ (b >>> 13), 3266489909);
  b =
    Math.imul(b ^ (b >>> 16), 2246822507) ^
    Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
export function start(all: KitSet[]) {
  const published = all.filter(s => !/^(Layout|Columns|Grid)\//.test(s.name)); // layout on a screen is plain auto layout: a slot inside a slot inside a slot is hard to edit
  const loaded = new Set<string>();
  const pictures = new Map<
    string,
    { html: string; w: number; h: number; color: string; font: string }
  >();
  // the family on screen: the first one of the stack that a stylesheet serves
  // Figma has no width axis: a narrow family of its own where there is one, letters closer together for the rest
  const NARROW: Record<string, string> = { Archivo: 'Archivo Narrow' };
  (globalThis as any).__kitWidth = (o: any, stretch: string) => {
    const k = parseFloat(stretch);
    if (!(k < 97)) return;
    const thin = k < 85 && NARROW[o.f];
    if (thin) o.f = thin;
    else if (o.w > 800) o.w = 800;
    o.ls = +((o.ls ?? 0) - o.s * (thin ? 0.018 : (100 - k) * 0.003)).toFixed(3);
  };
  (globalThis as any).__kitFamily = (stack: string) => {
    for (const f of stack.split(',').map(clean)) {
      if (loaded.has(f)) return f.replace(/ Variable$/, '');
      if (/mono|inconsolata/i.test(f)) return 'Inconsolata';
      if (GENERIC.test(f)) break;
    }
    return /(^|,)\s*serif\s*$/i.test(stack) ? 'Tinos' : 'Inter';
  };
  // a drawing with blur, patterns or very many shapes goes in as a picture, the rest as vectors
  (globalThis as any).__kitPicture = (el: SVGElement) => {
    if (el.closest('.recharts-wrapper,[class*=chart]')) return null;
    const n = el.querySelectorAll('*').length;
    if (n < 120 && !el.querySelector('filter,pattern,mask,foreignObject,image'))
      return null;
    const s = getComputedStyle(el),
      b = el.getBoundingClientRect(),
      e = (a: string) =>
        parseFloat((s as any)['padding' + a]) +
        parseFloat((s as any)[`border${a}Width`]),
      framed = ['Top', 'Right', 'Bottom', 'Left'].some(
        a => parseFloat((s as any)['padding' + a]) > 0.5
      ),
      r = framed
        ? {
            width: b.width - e('Left') - e('Right'),
            height: b.height - e('Top') - e('Bottom'),
          }
        : b;
    if (r.width < 1 || r.height < 1) return null;
    const c = el.cloneNode(true) as SVGElement;
    c.removeAttribute('class');
    c.setAttribute('class', el.getAttribute('class') ?? '');
    // ids React makes differ from one visit to the next
    const ids = new Map<string, string>();
    let html = c.outerHTML.replace(/\bid="([^"]+)"/g, (_, i) => {
      if (!ids.has(i)) ids.set(i, 'p' + ids.size);
      return `id="${i}"`;
    });
    const key = [...ids].reduce((t, [a, b]) => t.split(a).join(b), html);
    const k = hash(
      '2' +
        key +
        (el.hasAttribute('viewBox') ? '' : 'v') +
        s.color +
        Math.round(r.width) +
        'x' +
        Math.round(r.height) +
        (/var\(/.test(html)
          ? getComputedStyle(document.documentElement).colorScheme
          : '')
    );
    pictures.set(k, {
      html,
      w: r.width,
      h: r.height,
      color: s.color,
      font: s.fontFamily,
    });
    return 'picture:' + k;
  };
  // whether a copy of the kit's component shows what the template made of it: the same words, icons, box and padding
  let known: Record<string, any> = {},
    icons = new Set<string>();
  const inkOf = new Map<string, string>();
  const box = (c: string) => {
    let h = inkOf.get(c);
    if (!h) {
      const p = document.createElement('i');
      p.style.cssText = `display:none;color:${c}`;
      document.body.append(p);
      h = getComputedStyle(p).color;
      p.remove();
      inkOf.set(c, h);
    }
    return h;
  };
  // where the lines of text in a cell start and how tall they are. A range measures the letters, which are shorter than their line
  const inked = (el: Element) => {
    const q = document.createRange();
    q.selectNodeContents(el);
    const a = q.getBoundingClientRect(),
      lh = parseFloat(getComputedStyle(el).lineHeight) || a.height,
      h = Math.max(a.height, Math.ceil(a.height / lh - 0.02) * lh);
    return {
      y: a.top - el.getBoundingClientRect().top - (h - a.height) / 2,
      h: a.height && h,
    };
  };
  const tight = (s: string) => s.replace(/\s+/g, '');
  const misfit = (el: HTMLElement, n: any, s: any, W: any) => {
    const way = ({ L: 'left', C: 'centered', R: 'right' } as any)[
      (Object.values(n.ts ?? {})[0] as any)?.al ?? 'L'
    ];
    if (
      n.ts &&
      n.v.isAligned &&
      way !== n.v.isAligned &&
      s.axes?.isAligned?.includes(way)
    )
      n.v.isAligned = way; // aligned by a helper class
    if (
      n.v.hasDelete === 'false' &&
      s.axes?.hasDelete &&
      el.querySelector(':scope > .delete')
    )
      n.v.hasDelete = 'true'; // put in as a child
    if (el.getBoundingClientRect().height < 0.5 && !el.innerText?.trim())
      return 'nothing to show';
    const k =
      known[n.set]?.[
        Object.entries(n.v)
          .map(([a, b]) => `${a}=${b}`)
          .sort()
          .join()
      ];
    if (!k) return known[n.set] ? '' : 'no payload to compare with';
    if (Object.values(n.sw).some(i => !icons.has(i as string)))
      return 'an icon the kit lacks';
    if (k.slots.some((q: string) => !n.sl[q])) return 'an empty slot';
    const seen = (e: Element) => {
      for (
        let q: Element | null = e;
        q && el.contains(q);
        q = q.parentElement
      ) {
        const r = q.getBoundingClientRect(),
          c = W.cssOf(q);
        if (
          c.display === 'none' ||
          c.visibility === 'hidden' ||
          +c.opacity === 0 ||
          ((r.width <= 1.5 || r.height <= 1.5) && c.overflow !== 'visible')
        )
          return false;
      }
      return true;
    };
    const at = (d: any) => W.query(el, d?.sel ?? d) as Element | null;
    const areas = Object.entries(s.slots ?? {})
      .filter(([q]) => n.sl[q])
      .map(([, d]) => at(d)!);
    const words = Object.entries(s.text ?? {})
        .filter(([q, d]) => n.tx[q] && at(d))
        .map(([q, d]) => {
          const a = at(d)!;
          if (
            a.matches('input,select,textarea') ||
            a.querySelector('input,select,textarea')
          )
            return a;
          const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
          let t = '';
          for (let x = w.nextNode(); x; x = w.nextNode())
            if (seen(x.parentElement!)) t += (x as Text).data;
          if (!tight(t)) {
            delete n.tx[q];
            delete n.ts?.[q];
            (n.no ??= []).push(q);
          } else if (!tight(t).includes(tight(n.tx[q])))
            n.tx[q] = t.replace(/\s+/g, ' ').trim();
          return a;
        }),
      swaps = Object.entries(s.swap ?? {})
        .filter(([q]) => n.sw[q])
        .map(([, d]) => at(d)!);
    if (
      areas.some(
        a =>
          !Object.keys(a).some(q => q.startsWith('__reactFiber')) &&
          / /.test(W.cssOf(a.parentElement!).gridTemplateColumns) &&
          /grid/.test(W.cssOf(a.parentElement!).display)
      )
    )
      return 'a grid of its own';
    if (n.set === 'Components/Dropdown') {
      const b = el.querySelector('.dropdown-trigger .button');
      if (b && W.hex(W.cssOf(b).backgroundColor).endsWith('00'))
        return 'a see-through button';
    }
    if (k.boxed.some((q: string) => !n.tx[q]))
      return 'a part the page does not show';
    if (
      !/Badge/.test(n.set) &&
      [...el.querySelectorAll('.badge')].some(
        b => seen(b) && !areas.some(a => a.contains(b))
      )
    )
      return 'a badge in it';
    if (
      /^Elements\/(Tag|Button|Title|SubTitle|Paragraph|Text|Strong|Span|Stat)\b|^Form\/\w+Card$/.test(
        n.set
      ) &&
      [...el.querySelectorAll('*')].some(
        e =>
          !e.textContent!.trim() &&
          !e.querySelector('svg,img,i') &&
          !e.closest('svg') &&
          !e.matches('i,img,svg,.icon,.delete,[class*=-card-check]') &&
          !areas.some(a => a.contains(e)) &&
          seen(e) &&
          e.getBoundingClientRect().width > 2 &&
          (!W.hex(W.cssOf(e).backgroundColor).endsWith('00') ||
            W.cssOf(e).backgroundImage !== 'none')
      )
    )
      return 'a mark of its own in it';
    if (/^Elements\//.test(n.set) && !areas.length) {
      const s = W.cssOf(el);
      if (s.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1)
        return 'words cut short';
    }
    if (/DataTable$/.test(n.set) && !n.tx.caption) {
      const h =
        el.querySelector('caption')?.getBoundingClientRect().height ?? 0;
      if (h > 1) n.dp = [+h.toFixed(1), 0, 0, 0];
    } // a sortable table's caption of hidden words still takes its gap
    if (/DataTable$/.test(n.set)) {
      const a = el.querySelector('.scroll-area-viewport');
      if (a && a.scrollWidth > a.clientWidth + 1) n.cl = 1;
    } // a wide one scrolls sideways
    if (/Table\/Cell$/.test(n.set) && W.cssOf(el).verticalAlign === 'middle') {
      const t = inked(el);
      if (
        t.h &&
        (el.getBoundingClientRect().height - t.h) / 2 -
          parseFloat(W.cssOf(el).paddingTop) >
          0.8
      )
        n.mid = 1;
    } // its words stand in the middle of a taller row
    if (/Navbar\/Mobile\/Item$/.test(n.set)) {
      const t = inked(el),
        d = t.y - parseFloat(W.cssOf(el).paddingTop);
      if (t.h && d > 0.8) n.dp = [+d.toFixed(1), 0, 0, 0];
    } // centered in a taller bar
    if (/Components\/ScrollArea$/.test(n.set) && n.v.showScrollbars !== 'hover')
      n.hb = 1; // the browser shows no bar until someone scrolls
    if (
      n.set === 'Components/Carousel' &&
      (areas[0]?.getBoundingClientRect().left <
        el.getBoundingClientRect().left - 1 ||
        ![0, 3].includes(el.querySelectorAll('.indicator-item').length))
    )
      return 'slides that moved on';
    if (
      /^Elements\/Button\b/.test(n.set) &&
      /^(flex-start|flow-start|start|left)$/.test(W.cssOf(el).justifyContent) &&
      !k.open
    )
      return 'words at the side';
    if (
      words.some(a => {
        const q = new Set<string>(),
          w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
        for (let x = w.nextNode(); x; x = w.nextNode()) {
          const p = x.parentElement!;
          if (
            (x as Text).data.trim() &&
            seen(p) &&
            !/^(OPTION|STYLE|SCRIPT|TITLE)$/.test(p.tagName)
          ) {
            const c = W.cssOf(p);
            q.add(
              [
                c.color,
                c.fontWeight,
                c.fontSize,
                c.fontStyle,
                W.lineOn(p, el),
              ].join()
            );
          }
        }
        return q.size > 1;
      })
    )
      return 'words of more than one look';
    for (const [q, d] of Object.entries(s.swap ?? {})) {
      const a = at(d);
      if (!a || !seen(a)) continue;
      if (!n.sw[q]) return 'an icon the kit lacks';
      const i = W.iconName(a) ? a : a.querySelector('i')!;
      if (
        k.glyph[q] &&
        Math.abs(parseFloat(W.cssOf(i).fontSize) - k.glyph[q]) > 1
      )
        return 'another icon size';
    }
    if (
      areas.some(
        (a, i) => i < areas.length - 1 && parseFloat(W.cssOf(a).marginLeft) > 24
      )
    )
      return 'a part in another place';
    if (/Navbar(\/Mobile)?$/.test(n.set) && areas.length) {
      const o = el.getBoundingClientRect(),
        a = areas[0].getBoundingClientRect(),
        z = areas[areas.length - 1].getBoundingClientRect();
      if (a.left - o.left > 14 || (areas.length > 1 && o.right - z.right > 14))
        return 'a container of its own width';
    }
    const c = W.cssOf(el),
      bw = ['Top', 'Right', 'Bottom', 'Left'].map(
        q => parseFloat(c[`border${q}Width`]) || 0
      ),
      P = ['Top', 'Right', 'Bottom', 'Left'].map(
        (q, i) => (parseFloat(c[`padding${q}`]) || 0) + bw[i]
      );
    const row = el.parentElement!,
      stretched =
        k.pad &&
        k.pad[0] + k.pad[2] > 2 &&
        ([0, 2].every(i => Math.abs(P[i] - k.pad[i]) < 1.6) ||
          (W.cssOf(row).display === 'flex' &&
            W.cssOf(row).flexDirection === 'row' &&
            Math.abs(el.getBoundingClientRect().height - row.clientHeight) <
              1.5));
    const lines = (a: Element) => {
      const r = document.createRange();
      r.selectNodeContents(a);
      const q = r.getBoundingClientRect();
      return [
        q.width,
        q.height > 1.7 * (parseFloat(W.cssOf(a).lineHeight) || 99),
      ] as const;
    };
    for (const [q] of Object.entries(n.sl)) {
      const a = at(s.slots[q]);
      if (a && !seen(a) && !k.slots.includes(q)) delete n.sl[q];
    }
    const size = el.getBoundingClientRect();
    if (k.rigid && Math.abs(size.width - k.w) > 4) return 'another size';
    if (k.hug && !k.open && !k.wrap && words.some(a => lines(a)[1]))
      return 'words on two lines';
    if (
      k.hug &&
      areas.some(a =>
        [...a.children].some(q => parseFloat(W.cssOf(q).flexGrow) > 0)
      )
    )
      return 'parts that share its width';
    if (
      k.row.some((q: string) => {
        const a = n.sl[q] && at(s.slots[q]),
          t =
            a &&
            [...a.children]
              .map(e => e.getBoundingClientRect())
              .filter(r => r.width > 1);
        return t && t.some(r => r.top > t[0].bottom - 1);
      })
    )
      return 'parts on two lines';
    if (
      k.hug &&
      !k.open &&
      words.length === 1 &&
      !Object.keys(s.swap ?? {}).length &&
      size.width - lines(words[0])[0] - P[1] - P[3] > 4
    )
      return 'wider than its words';
    if (
      !k.open &&
      stretched &&
      size.height - k.h > 1.5 &&
      !words.some(a => lines(a)[1])
    )
      n.sz = 1;
    if (
      !k.open &&
      !k.wrap &&
      !stretched &&
      Math.abs(size.height - k.h) > 2 &&
      !words.some(a => lines(a)[1])
    )
      return 'another size';
    const text: string[] = [],
      pics: string[] = [];
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (
      let t = tw.nextNode() as Text | null;
      t;
      t = tw.nextNode() as Text | null
    ) {
      const p = t.parentElement!;
      if (
        !t.data.trim() ||
        /^(OPTION|STYLE|SCRIPT|TITLE)$/.test(p.tagName) ||
        areas.some(a => a.contains(p)) ||
        !seen(p)
      )
        continue;
      if (
        words.some(
          a =>
            a === p ||
            (a.contains(p) &&
              tight(
                n.tx[Object.keys(s.text).find(q => at(s.text[q]) === a)!]
              ).includes(tight(t!.data)))
        )
      )
        continue;
      text.push(tight(t.data));
    }
    for (const e of el.querySelectorAll('i,svg,span,img')) {
      if (
        areas.some(a => a.contains(e)) ||
        swaps.some(a => a.contains(e) || e.contains(a)) ||
        e.parentElement?.closest('svg') ||
        !seen(e)
      )
        continue;
      const i =
        e.tagName === 'svg'
          ? 'svg'
          : e.tagName === 'IMG'
            ? 'img'
            : W.iconName(e);
      if (i) pics.push(i);
    }
    if (
      text.some(t => !k.text.some((q: string) => q.includes(t))) ||
      text.join('').length < k.text.join('').length - k.maybe
    )
      return 'other words';
    if (
      pics.some(i => !k.pics.includes(i)) ||
      k.pics.length - k.maybePics > pics.length
    )
      return 'other icons or pictures';
    const own = !!el.closest('[data-kit-own="1"]');
    /* a region with a theme of its own: the variables have the page's values in Figma, so none of them fits */ const close =
      (a: string, b: string) =>
        (!own &&
          [1, 3, 5, 7].every(
            i =>
              Math.abs(
                parseInt(a.slice(i, i + 2), 16) -
                  parseInt(b.slice(i, i + 2), 16)
              ) <= 3
          )) ||
        (a.endsWith('00') && b.endsWith('00'));
    const val = (v: string | null) =>
      v ? W.hex(box(c.getPropertyValue(v).trim() || `var(${v})`)) : '#00000000';
    const tick = k.mark && el.querySelector('.check'),
      ink = tick && W.hex(W.cssOf(tick, '::after').backgroundColor);
    if (ink && !close(ink, val(k.mark))) n.ovc['@mark'] = `~${ink}|icon|`; // a check mark in a color of the template's own
    const fx = W.shadows(c, '') ?? [],
      flat = (l: any[]) =>
        l
          .map(f =>
            [f.t, f.x, f.y, f.b, f.s].map(v =>
              typeof v === 'number' ? Math.round(v * 2) : v
            )
          )
          .join('|');
    if (k.fx && flat(fx) !== flat(k.fx)) n.fx = fx; // a shadow or a ring of the template's own
    const dim = matchMedia('(prefers-color-scheme: dark)').matches ? 1 : 0;
    if (k.gr === 0 && /gradient/.test(c.backgroundImage))
      return 'a gradient of its own';
    const skin =
        k.skin &&
        (el.matches(k.skin.q)
          ? el
          : [...el.querySelectorAll(k.skin.q)].find(
              e => e.getBoundingClientRect().width > 1
            )),
      sc = skin && W.cssOf(skin); // the box or the bars inside a component whose own frame draws nothing
    if (sc) {
      const b = W.hex(sc.backgroundColor),
        l = W.hex(sc.borderTopColor);
      if (
        k.skin.st &&
        ['Top', 'Right', 'Bottom', 'Left'].every(
          q =>
            !parseFloat(sc[`border${q}Width`]) ||
            W.hex(sc[`border${q}Color`]).endsWith('00')
        )
      )
        n.ovc['@line'] = '~#00000000|border|';
      else if (k.skin.bg !== undefined && !close(b, val(k.skin.bg)))
        n.ovc['@bg'] = `~${b}|bg|`;
      if (
        k.skin.st &&
        parseFloat(sc.borderTopWidth) > 0 &&
        !close(l, val(k.skin.st))
      )
        n.ovc['@line'] = `~${l}|border|`;
    }
    const paintBg = () => {
      const h = W.hex(c.backgroundColor);
      if (h.endsWith('00')) n.nb = 1;
      else n.ovc['@bg'] = `~${h}|bg|`;
    };
    if (
      k.bg !== undefined &&
      !k.gr &&
      el.tagName !== 'PROGRESS' /* its track is a part of its own */ &&
      c.backgroundImage === 'none' &&
      !close(W.hex(c.backgroundColor), val(k.bg))
    )
      paintBg();
    if (
      k.bgv &&
      c.backgroundImage === 'none' &&
      !close(W.hex(c.backgroundColor), k.bgv[dim])
    )
      paintBg();
    if (n.ovc['@bg'] && /Carousel\/Arrow$/.test(n.set))
      n.ovc['@mark'] =
        `~${W.hex(W.cssOf(el.querySelector('svg') ?? el).color)}|icon|`;
    if (
      k.bw &&
      bw.some(
        (w, i) =>
          Math.abs(
            (W.hex(
              c[`border${['Top', 'Right', 'Bottom', 'Left'][i]}Color`]
            ).endsWith('00')
              ? 0
              : w) - k.bw[i]
          ) > 0.6
      )
    )
      return 'another border';
    if (
      (k.line?.w &&
        k.line.w === bw[0] &&
        bw.every(w => w === bw[0]) &&
        !close(
          W.hex(c.borderTopColor),
          k.line.v ? k.line.v[dim] : val(k.line.c)
        )) ||
      (!k.line &&
        k.bg !== undefined &&
        bw.every(Boolean) &&
        !W.hex(c.borderTopColor).endsWith('00'))
    )
      return 'another border';
    if (
      k.hug &&
      !words.length &&
      !k.open &&
      Math.abs(el.getBoundingClientRect().width - k.w) < 2
    )
      return '';
    if (
      (k.hug || !k.open) &&
      k.pad &&
      [1, 3].some(i => Math.abs(P[i] - k.pad[i]) > 1.6)
    )
      return 'other padding';
    if (
      k.open &&
      k.pad &&
      (k.pad.reduce((a: number, b: number) => a + b, 0) > 2 ||
        /Chat(Thread|Entry)$/.test(n.set)) &&
      [0, 1, 2, 3].some(i => Math.abs(P[i] - k.pad[i]) > 1.6)
    )
      n.dp = [0, 1, 2, 3].map(i => +(P[i] - k.pad[i]).toFixed(1));
    return '';
  };
  const revert = (l: MutationRecord[]) => {
    for (const r of l.reverse()) {
      if (r.type === 'attributes') {
        const e = r.target as Element;
        e.getAttribute(r.attributeName!);
        /* writes a style set by script out, or Chrome finds no attribute to remove */ if (
          r.oldValue === null
        )
          e.removeAttributeNS(r.attributeNamespace, r.attributeName!);
        else
          e.setAttributeNS(r.attributeNamespace, r.attributeName!, r.oldValue);
      } else if (r.type === 'characterData')
        (r.target as Text).data = r.oldValue!;
      else {
        r.addedNodes.forEach(n => n.parentNode?.removeChild(n));
        r.removedNodes.forEach(n => r.target.insertBefore(n, r.nextSibling));
      }
    }
  };
  const misses: Record<string, number> = {};
  const took: Record<string, boolean> = {},
    spot = (el: Element) => {
      let p = '';
      for (let e: Element | null = el; e?.parentElement; e = e.parentElement)
        p = [...e.parentElement.children].indexOf(e) + '.' + p;
      return p;
    };
  (globalThis as any).__kitFits = (el: HTMLElement, n: any, s: any, W: any) => {
    const key = s.name + ' ' + spot(el),
      worn = document.getElementById('kit-theme')?.textContent;
    if (worn && key in took) return took[key];
    /* under a theme a part stays what it was without one */ const m = misfit(
      el,
      n,
      s,
      W
    );
    if (!worn) took[key] = !m;
    if (m) {
      const q = `${n.set}: ${m}`;
      misses[q] = (misses[q] ?? 0) + 1;
      if ((window as any).__kitDebug)
        console.log(
          'MISFIT ' +
            q +
            ' ' +
            JSON.stringify(n.v) +
            ' ' +
            el.outerHTML.slice(0, 400)
        );
    }
    return !m;
  };
  const regions = () =>
    [...document.querySelectorAll<HTMLElement>('body [data-theme]')].filter(e =>
      /^(light|dark)$/.test(e.dataset.kitRegion ?? e.dataset.theme!)
    );
  // one whose rules ask for its scheme by name looks like nothing in the other, so it is read as it is, in the page's colors
  const ownLook = (e: HTMLElement) => {
    const was = e.dataset.theme!,
      look = (t: string) => {
        e.dataset.theme = t;
        const s = getComputedStyle(e);
        return s.padding + s.display + /, 0\)$/.test(s.backgroundColor);
      },
      a = look('light'),
      b = look('dark');
    e.dataset.theme = was;
    return a !== b;
  };
  (window as any).__kit = {
    async ready() {
      await document.fonts.ready;
      loaded.clear();
      for (const f of document.fonts as any as Iterable<FontFace>)
        if (f.status === 'loaded') loaded.add(clean(f.family));
      return [...loaded];
    },
    /** What the page looks like now, to tell when it has settled. */
    sign: () =>
      hash(document.body.innerHTML) +
      document.documentElement.scrollHeight +
      (document.querySelector('[aria-busy=true]') ||
      (document.querySelector('.loader') && !document.body.innerText.trim())
        ? 'busy'
        : ''),
    height: () =>
      Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight
      ),
    /** A part with a color scheme of its own is read in both, and keeps its scheme as a mode of its frame. */
    regions(mode: string | null) {
      for (const e of regions()) {
        if (mode && !e.dataset.kitRegion)
          e.dataset.kitOwn ??= ownLook(e) ? '1' : '0';
        if (e.dataset.kitOwn === '1') continue;
        if (mode) {
          e.dataset.kitRegion ??= e.dataset.theme!;
          e.dataset.kitMode = e.dataset.kitRegion === 'dark' ? 'Dark' : 'Light';
          e.dataset.theme = mode;
        } else if (e.dataset.kitRegion) {
          e.dataset.theme = e.dataset.kitRegion;
          delete e.dataset.kitRegion;
        }
      }
    },
    /** Puts the kit's words in place of a template's filler, from registry/template-copy.json. A list gives one each, in the order of the page, and 'a / b' is b right after a. Returns what it found. */
    copy(words: Record<string, string | string[]>) {
      const at: Record<string, number> = {};
      let last = '';
      const say = (o: string) => {
        const old = `${last} / ${o}` in words ? `${last} / ${o}` : o,
          to = words[old];
        last = o;
        if (to === undefined) return null;
        const i = (at[old] = (at[old] ?? -1) + 1);
        return typeof to === 'string' ? to : to[i % to.length];
      };
      const runs: Text[][] = [],
        w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (
        let t = w.nextNode() as Text | null;
        t;
        t = w.nextNode() as Text | null
      )
        if (t.previousSibling instanceof Text) runs.at(-1)!.push(t);
        else runs.push([t]); // React splits a line at each of its values
      for (const r of runs) {
        const s = r.map(t => t.data).join(''),
          to = s.trim() ? say(s.trim().replace(/\s+/g, ' ')) : null;
        if (to !== null)
          r.forEach((t, i) => {
            t.data = i ? '' : s.match(/^\s*/)![0] + to + s.match(/\s*$/)![0];
          });
      }
      for (const e of document.querySelectorAll<HTMLInputElement>(
        '[placeholder]'
      ))
        e.placeholder = say(e.placeholder) ?? e.placeholder;
      return Object.keys(at);
    },
    /** A page's sections are called by their headings. */
    names() {
      for (const e of document.querySelectorAll<HTMLElement>(
        'section,article,aside,header,footer,nav,form,main'
      )) {
        const c = e.classList[0] ?? '';
        if (
          e.dataset.kitName ||
          /^(hero|footer|navbar|card|box|media|menu|modal|panel|level)/.test(c)
        )
          continue;
        const t = (
          e.getAttribute('aria-label') ??
          e.querySelector('h1,h2,h3')?.textContent ??
          ''
        )
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 48);
        const tag = e.tagName.toLowerCase();
        e.dataset.kitName = t && tag !== 'main' ? `${tag} / ${t}` : tag;
      }
    },
    know(k: Record<string, any>, i: string[]) {
      known = k;
      icons = new Set(i);
    },
    family: () =>
      (globalThis as any).__kitFamily(
        getComputedStyle(document.querySelector('#root > *') ?? document.body)
          .fontFamily
      ),
    /** Whether the page's words are in a font of the system, which Figma has not. */
    sys: () =>
      !loaded.has(
        clean(
          getComputedStyle(
            document.querySelector('#root > *') ?? document.body
          ).fontFamily.split(',')[0]
        )
      ),
    blur() {
      (document.activeElement as HTMLElement | null)?.blur?.();
    },
    tokens(names: string[]) {
      const at = document.querySelector('#root > *') ?? document.body;
      const p = document.createElement('i');
      p.style.display = 'none';
      at.append(p);
      const out: Record<string, string> = {};
      for (const n of names) {
        p.style.color = 'rgb(1, 2, 3)';
        p.style.color = `var(${n})`;
        out[n] = getComputedStyle(p).color;
      }
      p.remove();
      return out;
    },
    walkPage() {
      const el = document.body;
      const seen = new MutationObserver(() => {});
      seen.observe(document.documentElement, {
        attributes: true,
        attributeOldValue: true,
        childList: true,
        characterData: true,
        characterDataOldValue: true,
        subtree: true,
      });
      // the specs measure by changing the page (a wrapper for a slot, a width taken away): a component that is refused and, at the end, the whole page go back to what they were
      const log: MutationRecord[] = [];
      const undo = ((globalThis as any).__kitUndo = {
        at: () => {
          log.push(...seen.takeRecords());
          return log.length;
        },
        back: (i: number) => {
          undo.at();
          revert(log.splice(i));
          seen.takeRecords();
        },
      });
      for (const b of document.querySelectorAll('.code-block-actions .button'))
        if (b.querySelector('svg')) b.setAttribute('data-kit-raw', ''); // the code block's own buttons, as its spec marks them
      const t: any = walk(
        el,
        el,
        { kits: published, setName: '', marks: new Map(), names: {}, hue: '' },
        true
      );
      t.n = 'page';
      if (!t.bg) {
        const c = getComputedStyle(document.documentElement).backgroundColor;
        if (!/, 0\)$/.test(c) && c !== 'transparent') {
          const p = document.createElement('div');
          document.body.append(p);
          p.style.cssText = `background:${c};width:1px;height:1px`;
          const q: any = walk(
            p,
            p,
            { kits: [], setName: '', marks: new Map(), names: {}, hue: '' },
            true
          );
          p.remove();
          t.bg = q?.bg;
        }
      }
      // the weight the browser draws: one the page has not loaded becomes the nearest that it has
      const faces: Record<string, [number, number][]> = {};
      for (const f of document.fonts as any as Iterable<FontFace>)
        if (f.status === 'loaded') {
          const w = f.weight
            .replace('normal', '400')
            .replace('bold', '700')
            .split(' ')
            .map(Number);
          (faces[clean(f.family).replace(/ Variable$/, '')] ??= []).push([
            w[0],
            w[1] ?? w[0],
          ]);
        }
      const real = (o: any) => {
        const l = faces[o.f];
        if (!l || l.some(([a, b]) => o.w >= a && o.w <= b)) return;
        const all = l.flat(),
          top = Math.max(...all);
        if (o.w >= 600 && top < 600) return;
        const up = all.filter(v => v > o.w),
          down = all.filter(v => v < o.w);
        o.w =
          o.w > 500
            ? up.length
              ? Math.min(...up)
              : Math.max(...down)
            : down.length
              ? Math.max(...down)
              : Math.min(...up);
      };
      const weigh = (m: any) => {
        if (!m) return;
        m.T?.g.forEach(([, o]: any) => real(o));
        Object.values(m.ts ?? {}).forEach(real);
        m.kids?.forEach(weigh);
        Object.values(m.sl ?? {}).forEach(weigh);
      };
      weigh(t);
      undo.back(0);
      seen.disconnect();
      return {
        tree: t,
        pictures: Object.fromEntries(pictures),
        warnings: takeWarnings(),
        misses,
      };
    },
    /** Shows one picture alone, at `scale`, for a screenshot of it. */
    solo(k: string, scale: number) {
      const p = pictures.get(k)!;
      document.getElementById('kit-solo')?.remove();
      const d = document.createElement('div');
      d.id = 'kit-solo';
      d.innerHTML = p.html
        .replace(/\bid="/g, 'id="solo-')
        .replace(/url\((&quot;|["'])?#/g, '$&solo-')
        .replace(/href="#/g, '$&solo-');
      /* its own ids, since the page's drawing has the same ones */ d.style.cssText = `position:absolute;left:0;top:0;z-index:2147483647;color:${p.color};width:${p.w * scale}px;height:${p.h * scale}px;overflow:hidden`;
      d.style.fontFamily = p.font;
      const s = d.firstElementChild as SVGElement;
      if (!s.hasAttribute('viewBox'))
        s.setAttribute('viewBox', `0 0 ${p.w} ${p.h}`);
      s.style.cssText += `;padding:0;border:0;background:none;box-shadow:none;color:${p.color};position:static;display:block;width:${p.w * scale}px;height:${p.h * scale}px;max-width:none;max-height:none;margin:0;opacity:1`;
      document.body.append(d);
      document.documentElement.classList.add('kit-soloed');
      return [Math.ceil(p.w * scale), Math.ceil(p.h * scale)];
    },
    unsolo() {
      document.getElementById('kit-solo')?.remove();
      document.documentElement.classList.remove('kit-soloed');
    },
  };
}
