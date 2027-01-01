// Runs in a template's own page, beside its app. kit.mjs template drives it. See lib/template.mjs.
import { takeWarnings, walk } from './walk.js';
import type { KitSet } from './kit';
const GENERIC = /^(serif|sans-serif|system-ui|ui-[a-z-]+|-apple-system|blinkmacsystemfont|cursive|fantasy|math|emoji)$/i;
const clean = (f: string) => f.trim().replace(/^["']|["']$/g, '');
/** A short content hash, so a picture keeps its name from one run to the next. */
function hash(s: string) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
export function start(all: KitSet[]) {
  const published = all.filter(s => !/^(Layout|Columns|Grid)\//.test(s.name)); // layout on a screen is plain auto layout: a slot inside a slot inside a slot is hard to edit
  const loaded = new Set<string>(); const pictures = new Map<string, { html: string; w: number; h: number; color: string; font: string }>();
  // the family on screen: the first one of the stack that a stylesheet serves
  (globalThis as any).__kitFamily = (stack: string) => { for (const f of stack.split(',').map(clean)) { if (loaded.has(f)) return f.replace(/ Variable$/, ''); if (/mono|inconsolata/i.test(f)) return 'Inconsolata'; if (GENERIC.test(f)) break; } return /(^|,)\s*serif\s*$/i.test(stack) ? 'Tinos' : 'Inter'; };
  // a drawing with blur, patterns or very many shapes goes in as a picture, the rest as vectors
  (globalThis as any).__kitPicture = (el: SVGElement) => {
    if (el.closest('.recharts-wrapper,[class*=chart]')) return null; const n = el.querySelectorAll('*').length; if (n < 120 && !el.querySelector('filter,pattern,mask,foreignObject,image')) return null;
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return null; const s = getComputedStyle(el); const c = el.cloneNode(true) as SVGElement; c.removeAttribute('class'); c.setAttribute('class', el.getAttribute('class') ?? '');
    // ids React makes differ from one visit to the next
    const ids = new Map<string, string>(); let html = c.outerHTML.replace(/\bid="([^"]+)"/g, (_, i) => { if (!ids.has(i)) ids.set(i, 'p' + ids.size); return `id="${i}"`; }); const key = [...ids].reduce((t, [a, b]) => t.split(a).join(b), html);
    const k = hash('2' + key + s.color + Math.round(r.width) + 'x' + Math.round(r.height) + (/var\(/.test(html) ? getComputedStyle(document.documentElement).colorScheme : '')); pictures.set(k, { html, w: r.width, h: r.height, color: s.color, font: s.fontFamily }); return 'picture:' + k;
  };
  // whether a copy of the kit's component shows what the template made of it: the same words, icons, box and padding
  let known: Record<string, any> = {}, icons = new Set<string>(); const inkOf = new Map<string, string>();
  const box = (c: string) => { let h = inkOf.get(c); if (!h) { const p = document.createElement('i'); p.style.cssText = `display:none;color:${c}`; document.body.append(p); h = getComputedStyle(p).color; p.remove(); inkOf.set(c, h); } return h; };
  const tight = (s: string) => s.replace(/\s+/g, '');
  const misfit = (el: HTMLElement, n: any, s: any, W: any) => {
    const k = known[n.set]?.[Object.entries(n.v).map(([a, b]) => `${a}=${b}`).sort().join()]; if (!k) return ''; if (Object.values(n.sw).some(i => !icons.has(i as string))) return 'an icon the kit lacks'; if (k.slots.some((q: string) => !n.sl[q])) return 'an empty slot';
    const seen = (e: Element) => { for (let q: Element | null = e; q && el.contains(q); q = q.parentElement) { const r = q.getBoundingClientRect(), c = W.cssOf(q); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0 || (r.width <= 1.5 || r.height <= 1.5) && c.overflow !== 'visible') return false; } return true; };
    const at = (d: any) => W.query(el, d?.sel ?? d) as Element | null; const areas = Object.entries(s.slots ?? {}).filter(([q]) => n.sl[q]).map(([, d]) => at(d)!); const words = Object.entries(s.text ?? {}).filter(([q, d]) => n.tx[q] && at(d)).map(([q, d]) => { const a = at(d)!; if (a.matches('input,select,textarea') || a.querySelector('input,select,textarea')) return a; const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); let t = ''; for (let x = w.nextNode(); x; x = w.nextNode()) if (seen(x.parentElement!)) t += (x as Text).data; if (!tight(t)) { delete n.tx[q]; delete n.ts?.[q]; (n.no ??= []).push(q); } else if (!tight(t).includes(tight(n.tx[q]))) n.tx[q] = t.replace(/\s+/g, ' ').trim(); return a; }), swaps = Object.entries(s.swap ?? {}).filter(([q]) => n.sw[q]).map(([, d]) => at(d)!);
    if (k.boxed.some((q: string) => !n.tx[q])) return 'a part the page does not show';
    for (const [q, d] of Object.entries(s.swap ?? {})) { const a = at(d); if (!a || !seen(a)) continue; if (!n.sw[q]) return 'an icon the kit lacks'; const i = W.iconName(a) ? a : a.querySelector('i')!; if (k.glyph[q] && Math.abs(parseFloat(W.cssOf(i).fontSize) - k.glyph[q]) > 1) return 'another icon size'; }
    if (areas.some((a, i) => i < areas.length - 1 && parseFloat(W.cssOf(a).marginLeft) > 24)) return 'a part in another place';
    const c = W.cssOf(el), bw = ['Top', 'Right', 'Bottom', 'Left'].map(q => parseFloat(c[`border${q}Width`]) || 0), P = ['Top', 'Right', 'Bottom', 'Left'].map((q, i) => (parseFloat(c[`padding${q}`]) || 0) + bw[i]); const row = el.parentElement!, stretched = k.pad && k.pad[0] + k.pad[2] > 2 && ([0, 2].every(i => Math.abs(P[i] - k.pad[i]) < 1.6) || W.cssOf(row).display === 'flex' && W.cssOf(row).flexDirection === 'row' && Math.abs(el.getBoundingClientRect().height - row.clientHeight) < 1.5);
    const lines = (a: Element) => { const r = document.createRange(); r.selectNodeContents(a); const q = r.getBoundingClientRect(); return [q.width, q.height > 1.7 * (parseFloat(W.cssOf(a).lineHeight) || 99)] as const; }; for (const [q] of Object.entries(n.sl)) { const a = at(s.slots[q]); if (a && !seen(a) && !k.slots.includes(q)) delete n.sl[q]; }
    const size = el.getBoundingClientRect(); if (k.rigid && Math.abs(size.width - k.w) > 4) return 'another size'; if (k.hug && !k.open && !k.wrap && words.some(a => lines(a)[1])) return 'words on two lines'; if (k.hug && areas.some(a => [...a.children].some(q => parseFloat(W.cssOf(q).flexGrow) > 0))) return 'parts that share its width'; if (k.hug && !k.open && words.length === 1 && !Object.keys(s.swap ?? {}).length && size.width - lines(words[0])[0] - P[1] - P[3] > 4) return 'wider than its words';
    if (!k.open && stretched && size.height - k.h > 1.5 && !words.some(a => lines(a)[1])) n.sz = 1;
    if (!k.open && !k.wrap && !stretched && Math.abs(size.height - k.h) > 2 && !words.some(a => lines(a)[1])) return 'another size';
    const text: string[] = [], pics: string[] = []; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let t = tw.nextNode() as Text | null; t; t = tw.nextNode() as Text | null) { const p = t.parentElement!; if (!t.data.trim() || /^(OPTION|STYLE|SCRIPT|TITLE)$/.test(p.tagName) || areas.some(a => a.contains(p)) || !seen(p)) continue; if (words.some(a => a === p || a.contains(p) && tight(n.tx[Object.keys(s.text).find(q => at(s.text[q]) === a)!]).includes(tight(t!.data)))) continue; text.push(tight(t.data)); }
    for (const e of el.querySelectorAll('i,svg,span,img')) { if (areas.some(a => a.contains(e)) || swaps.some(a => a.contains(e) || e.contains(a)) || e.parentElement?.closest('svg') || !seen(e)) continue; const i = e.tagName === 'svg' ? 'svg' : e.tagName === 'IMG' ? 'img' : W.iconName(e); if (i) pics.push(i); }
    if (text.some(t => !k.text.some((q: string) => q.includes(t))) || text.join('').length < k.text.join('').length - k.maybe) return 'other words'; if (pics.some(i => !k.pics.includes(i)) || k.pics.length - k.maybePics > pics.length) return 'other icons or pictures';
    const close = (a: string, b: string) => [1, 3, 5, 7].every(i => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= 3) || a.endsWith('00') && b.endsWith('00'); const val = (v: string | null) => v ? W.hex(box(c.getPropertyValue(v).trim() || `var(${v})`)) : '#00000000';
    const fx = W.shadows(c, '') ?? [], flat = (l: any[]) => l.map(f => [f.t, f.x, f.y, f.b, f.s].map(v => typeof v === 'number' ? Math.round(v * 2) : v)).join('|'); if (k.fx && flat(fx) !== flat(k.fx)) n.fx = fx; // a shadow or a ring of the template's own
    const dim = matchMedia('(prefers-color-scheme: dark)').matches ? 1 : 0;
    const paintBg = () => { const h = W.hex(c.backgroundColor); if (h.endsWith('00')) n.nb = 1; else n.ovc['@bg'] = `~${h}|bg|`; };
    if (k.bg !== undefined && !k.gr && c.backgroundImage === 'none' && !close(W.hex(c.backgroundColor), val(k.bg))) paintBg();
    if (k.bgv && c.backgroundImage === 'none' && !close(W.hex(c.backgroundColor), k.bgv[dim])) paintBg();
    if (k.bw && bw.some((w, i) => Math.abs((W.hex(c[`border${['Top', 'Right', 'Bottom', 'Left'][i]}Color`]).endsWith('00') ? 0 : w) - k.bw[i]) > 0.6)) return 'another border';
    if (k.line && k.line.w === bw[0] && bw.every(w => w === bw[0]) && !close(W.hex(c.borderTopColor), k.line.v ? k.line.v[dim] : val(k.line.c)) || !k.line && k.bg !== undefined && bw.every(Boolean) && !W.hex(c.borderTopColor).endsWith('00')) return 'another border';
    if (k.hug && !words.length && !k.open && Math.abs(el.getBoundingClientRect().width - k.w) < 2) return ''; if ((k.hug || !k.open) && k.pad && [1, 3].some(i => Math.abs(P[i] - k.pad[i]) > 1.6)) return 'other padding'; return '';
  };
  const misses: Record<string, number> = {}; (globalThis as any).__kitFits = (el: HTMLElement, n: any, s: any, W: any) => { const m = misfit(el, n, s, W); if (m) { const q = `${n.set}: ${m}`; misses[q] = (misses[q] ?? 0) + 1; if ((window as any).__kitDebug) console.log('MISFIT ' + q + ' ' + JSON.stringify(n.v) + ' ' + el.outerHTML.slice(0, 400)); } return !m; };
  const regions = () => [...document.querySelectorAll<HTMLElement>('body [data-theme]')].filter(e => /^(light|dark)$/.test(e.dataset.kitRegion ?? e.dataset.theme!));
  (window as any).__kit = {
    async ready() { await document.fonts.ready; loaded.clear(); for (const f of document.fonts as any as Iterable<FontFace>) if (f.status === 'loaded') loaded.add(clean(f.family)); return [...loaded]; },
    /** What the page looks like now, to tell when it has settled. */
    sign: () => hash(document.body.innerHTML) + document.documentElement.scrollHeight + (document.querySelector('[aria-busy=true]') || document.querySelector('.loader') && !document.body.innerText.trim() ? 'busy' : ''),
    height: () => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
    /** A part with a color scheme of its own is read in both, and keeps its scheme as a mode of its frame. */
    regions(mode: string | null) { for (const e of regions()) { if (mode) { e.dataset.kitRegion ??= e.dataset.theme!; e.dataset.kitMode = e.dataset.kitRegion === 'dark' ? 'Dark' : 'Light'; e.dataset.theme = mode; } else if (e.dataset.kitRegion) { e.dataset.theme = e.dataset.kitRegion; delete e.dataset.kitRegion; } } },
    /** A page's sections are called by their headings. */
    names() { for (const e of document.querySelectorAll<HTMLElement>('section,article,aside,header,footer,nav,form,main')) { const c = e.classList[0] ?? ''; if (e.dataset.kitName || /^(hero|footer|navbar|card|box|media|menu|modal|panel|level)/.test(c)) continue; const t = (e.getAttribute('aria-label') ?? e.querySelector('h1,h2,h3')?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 48); const tag = e.tagName.toLowerCase(); e.dataset.kitName = t && tag !== 'main' ? `${tag} / ${t}` : tag; } },
    know(k: Record<string, any>, i: string[]) { known = k; icons = new Set(i); },
    family: () => (globalThis as any).__kitFamily(getComputedStyle(document.querySelector('#root > *') ?? document.body).fontFamily),
    blur() { (document.activeElement as HTMLElement | null)?.blur?.(); },
    tokens(names: string[]) { const at = document.querySelector('#root > *') ?? document.body; const p = document.createElement('i'); p.style.display = 'none'; at.append(p); const out: Record<string, string> = {}; for (const n of names) { p.style.color = 'rgb(1, 2, 3)'; p.style.color = `var(${n})`; out[n] = getComputedStyle(p).color; } p.remove(); return out; },
    walkPage() {
      const el = document.body; const seen = new MutationObserver(() => {}); seen.observe(document.documentElement, { attributes: true, attributeOldValue: true, childList: true, characterData: true, characterDataOldValue: true, subtree: true }); const t: any = walk(el, el, { kits: published, setName: '', marks: new Map(), names: {}, hue: '' }, true); t.n = 'page';
      if (!t.bg) { const c = getComputedStyle(document.documentElement).backgroundColor; if (!/, 0\)$/.test(c) && c !== 'transparent') { const p = document.createElement('div'); document.body.append(p); p.style.cssText = `background:${c};width:1px;height:1px`; const q: any = walk(p, p, { kits: [], setName: '', marks: new Map(), names: {}, hue: '' }, true); p.remove(); t.bg = q?.bg; } }
      // the specs measure by changing the page (a wrapper for a slot, a width taken away): it goes back to what it was, so the dark walk sees the same page
      for (const r of seen.takeRecords().reverse()) { if (r.type === 'attributes') { const e = r.target as Element; if (r.oldValue === null) e.removeAttributeNS(r.attributeNamespace, r.attributeName!); else e.setAttributeNS(r.attributeNamespace, r.attributeName!, r.oldValue); } else if (r.type === 'characterData') (r.target as Text).data = r.oldValue!; else { r.addedNodes.forEach(n => n.parentNode?.removeChild(n)); r.removedNodes.forEach(n => r.target.insertBefore(n, r.nextSibling)); } } seen.disconnect();
      return { tree: t, pictures: Object.fromEntries(pictures), warnings: takeWarnings(), misses };
    },
    /** Shows one picture alone, at `scale`, for a screenshot of it. */
    solo(k: string, scale: number) { const p = pictures.get(k)!; document.getElementById('kit-solo')?.remove(); const d = document.createElement('div'); d.id = 'kit-solo'; d.innerHTML = p.html.replace(/\bid="/g, 'id="solo-').replace(/url\((&quot;|["'])?#/g, '$&solo-').replace(/href="#/g, '$&solo-'); /* its own ids, since the page's drawing has the same ones */ d.style.cssText = `position:absolute;left:0;top:0;z-index:2147483647;color:${p.color};width:${p.w * scale}px;height:${p.h * scale}px;overflow:hidden`; d.style.fontFamily = p.font; const s = d.firstElementChild as SVGElement; s.style.cssText += `;position:static;display:block;width:${p.w * scale}px;height:${p.h * scale}px;max-width:none;max-height:none;margin:0;opacity:1`; document.body.append(d); document.documentElement.classList.add('kit-soloed'); return [Math.ceil(p.w * scale), Math.ceil(p.h * scale)]; },
    unsolo() { document.getElementById('kit-solo')?.remove(); document.documentElement.classList.remove('kit-soloed'); },
  };
}
