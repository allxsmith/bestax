// For specs made of screens. A copy of a kit component goes on a screen only where it can show what the page shows;
// the rest is drawn as plain layers. The check is the one the template screens use, lib/page.tsx.
import type { ReactNode } from 'react';
import type { KitSpec } from 'kit';
import { start } from '../lib/page';
import plain from '../cache/plain';
import looks from '../cache/looks.json';
const w = globalThis as any;
let on = 0;
w.__kitDebug ??= false;
function check() {
  if (on++) return;
  const harness = w.__kit;
  start([]);
  const page = w.__kit,
    fits = w.__kitFits;
  page.know((looks as any).known, (looks as any).icons);
  w.__kit = harness;
  /* Gelasio has Georgia's widths */ w.__kitFamily = (f: string) =>
    /^\W*georgia/i.test(f)
      ? 'Gelasio'
      : /mono|inconsolata/i.test(f.split(',')[0])
        ? 'Inconsolata'
        : 'Inter';
  delete w.__kitPicture;
  w.__names = page.names;
  for (const s of plain) s.when = () => false; // layout is plain auto layout: a slot inside a slot inside a slot is hard to edit
  w.__kitFits = (el: HTMLElement, n: any, s: any, W: any) => {
    const look = (looks as any).known[n.set]?.[
      Object.entries(n.v)
        .map(([a, b]) => `${a}=${b}`)
        .sort()
        .join()
    ];
    if (
      (n.set === 'Form/Select' && el.closest('.is-fullwidth, .is-expanded')) ||
      (n.set === 'Form/Select' && el.querySelector('.is-fullwidth'))
    ) {
      if (w.__kitDebug) console.log('MISFIT Select fullwidth');
      return false;
    } // its box hugs the text
    const parts = [...Object.values(s.slots ?? {}), '']
      .map((d: any) => d && W.query(el, d?.sel ?? d))
      .filter(Boolean) as Element[];
    const no = (why: string) => {
      if (w.__kitDebug)
        console.log(`MISFIT ${n.set}: ${why} ${el.outerHTML.slice(0, 200)}`);
      return false;
    };
    if (
      n.set === 'Components/Navbar' &&
      el.querySelector('[data-kit-name=space]')
    )
      return no('a centered start');
    if (/^Elements\/Tag/.test(n.set) && el.querySelector('.delete'))
      return no('a delete button');
    if (
      /^Elements\/Button\//.test(n.set) &&
      /start|left/.test(getComputedStyle(el).justifyContent)
    ) {
      const r = document.createRange();
      r.selectNodeContents(el);
      if (
        el.getBoundingClientRect().right - r.getBoundingClientRect().right >
        parseFloat(getComputedStyle(el).paddingRight) + 4
      )
        return no('words at its start');
    }
    if (n.set === 'Form/Field') {
      const q = el.querySelector('.label'),
        a = q?.getBoundingClientRect(),
        b = (
          q?.nextElementSibling ?? q?.parentElement?.nextElementSibling
        )?.getBoundingClientRect();
      if (
        a &&
        b &&
        a.width > 2 &&
        b.width > 2 &&
        b.left >= a.right - 1 &&
        b.top < a.bottom
      )
        return no('its label beside the control');
    }
    if (n.set === 'Components/ScrollArea') {
      const v = el.querySelector('.scroll-area-viewport');
      if (
        v &&
        v.scrollWidth <= v.clientWidth + 1 &&
        v.scrollHeight <= v.clientHeight + 1
      )
        return no('nothing to scroll');
    } // the kit's shows its bar
    for (const [q, d] of Object.entries(s.text ?? {}) as [string, any][]) {
      const a = n.tx[q] && (W.query(el, d?.sel ?? d) as HTMLElement | null);
      if (!a || a.matches('input,select,textarea')) continue;
      // one text property can't hold two texts side by side, or capitals
      const row = [a, ...a.querySelectorAll<HTMLElement>('*')].find(
        e =>
          /flex|grid/.test(getComputedStyle(e).display) &&
          [...e.children].filter(
            c =>
              c.textContent?.trim() &&
              !parts.some(p => p.contains(c)) &&
              c.getBoundingClientRect().width > 2
          ).length > 1
      );
      if (
        row &&
        !Object.values(s.text).some(
          (o: any) => o !== d && row.contains(W.query(el, o?.sel ?? o))
        )
      )
        return no('two texts side by side');
      const css = (e: Element) => {
          const c = getComputedStyle(e);
          return [c.color, c.fontWeight, c.fontSize, c.fontStyle].join();
        },
        line = (e: Element) => getComputedStyle(e).textDecorationLine;
      const inner = [...a.querySelectorAll<HTMLElement>('*')].filter(
          e =>
            [...e.childNodes].some(
              t => t.nodeType === 3 && t.nodeValue!.trim()
            ) &&
            !parts.some(p => p.contains(e)) &&
            e.getBoundingClientRect().width > 2
        ),
        own = [...a.childNodes].some(
          t => t.nodeType === 3 && t.nodeValue!.trim()
        ),
        looks = [...(own ? [a] : []), ...inner];
      if (
        looks.some(e => css(e) !== css(looks[0])) ||
        inner.some(
          e => !/, 0\)$|^transparent/.test(getComputedStyle(e).backgroundColor)
        )
      )
        return no('a text in two styles');
      if (
        n.ts?.[q] &&
        n.ts[q].f !== 'Inter' &&
        !/Code|Markdown|Kbd/.test(n.set)
      )
        return no('another font');
      if (
        !/Link|Breadcrumb|Markdown/.test(n.set) &&
        looks.some(e => /underline|line-through/.test(line(e)))
      )
        return no('a line under or through the text');
      if (
        !n.ts?.[q]?.tc &&
        getComputedStyle(a).textTransform === 'uppercase' &&
        !/menu-label|heading/.test(a.className)
      )
        return no('capitals');
    }
    // an empty field shows an empty text, and an output that is turned off needs no words
    if (/^Form\/(Input|TextArea|PasswordInput|Slider)/.test(n.set))
      for (const q of look?.boxed ?? [])
        if (!n.tx[q] && (!/Slider/.test(n.set) || n.sh?.showOutput === false)) {
          n.tx[q] = '\u00a0';
          n.no = n.no?.filter((o: string) => o !== q);
          if (!n.no?.length) delete n.no;
        }
    // a see-through part that is wider than its words looks the same when it fills the row, as long as the words start at its left
    const see0 =
      /^(Form\/(Checkbox|Radio|Switch\/Solid)|Elements\/(Strong|Span|IconText|Link))$/.test(
        n.set
      ) &&
      /, 0\)$/.test(getComputedStyle(el).backgroundColor) &&
      !/center|right|end/.test(
        getComputedStyle(el).textAlign.replace('start', '')
      ) &&
      !/center|end/.test(getComputedStyle(el).justifyContent);
    const next = el.nextElementSibling,
      row = getComputedStyle(el.parentElement!),
      beside =
        !!next &&
        /flex/.test(row.display) &&
        /^row/.test(row.flexDirection) &&
        parseFloat(getComputedStyle(el).minWidth) > 0;
    /* a column of its own width */ const was = el.getAttribute('style');
    const see = see0 && !beside;
    if (see) {
      el.style.setProperty('width', 'fit-content', 'important');
      el.style.setProperty('flex', 'none', 'important');
    }
    const ok = fits(
      el,
      n,
      see ? { ...s, swap: { ...s.swap, '-': '.kit-none' } } : s,
      W
    );
    if (see) {
      if (was === null) el.removeAttribute('style');
      else el.setAttribute('style', was);
    }
    if (!ok) return false;
    // a thread with a padding of its own: the kit's has none around its slot
    if (n.set === 'AI/ChatThread' || n.set === 'AI/ChatEntry') {
      const q = getComputedStyle(el),
        dp = [q.paddingTop, q.paddingRight, q.paddingBottom, q.paddingLeft].map(
          parseFloat
        );
      if (dp.some(v => v > 1)) n.dp = dp;
    }
    // one line of text needs a little more room than the browser gives it
    const up = el.parentElement!;
    if (
      look?.wrap &&
      n.h < look.h + 2 &&
      el.getBoundingClientRect().width < up.clientWidth - 3 &&
      /flex/.test(getComputedStyle(up).display)
    ) {
      const q = getComputedStyle(up);
      n.w = Math.min(
        Math.ceil(n.w * 1.004) + 1,
        /^column/.test(q.flexDirection)
          ? up.clientWidth -
              parseFloat(q.paddingLeft) -
              parseFloat(q.paddingRight)
          : Infinity
      );
    }
    return true;
  };
}
/** The line numbers and the gutter rule are CSS pseudo-elements and a background: here they become layers, as in the kit's CodeBlock. */
const numbered = (h: HTMLElement) => {
  for (const b of h.querySelectorAll(
    '.code-block-actions .button, .code-block-footer .button'
  ))
    if (b.querySelector('svg')) b.setAttribute('data-kit-raw', '');
  for (const l of h.querySelectorAll('.skeleton-lines'))
    if (l.children.length > 1) l.setAttribute('data-kit-raw', ''); // the kit's short last line has a set width
  for (const k of h.querySelectorAll('button kbd'))
    for (const w of k.closest('button')!.children as any as HTMLElement[])
      if (
        !w.querySelector('kbd,i,svg') &&
        !w.matches('kbd') &&
        w.textContent!.trim().length > 8
      ) {
        w.setAttribute('data-kit-raw', '');
        w.style.cssText +=
          ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;text-align:left';
      } // the words of a search button are cut when it gets narrow
  for (const c of h.querySelectorAll<HTMLElement>('.code-block-code')) {
    const lines = [...c.querySelectorAll<HTMLElement>('.code-block-line')];
    if (!lines.length) continue;
    for (const l of lines) l.style.marginInline = '0';
    c.style.paddingInline = '0';
    if (c.closest('.code-block.has-line-numbers'))
      for (const l of lines) {
        const code = document.createElement('span');
        code.className = 'code';
        code.append(...l.childNodes);
        l.append(code);
        const s = getComputedStyle(l),
          p = getComputedStyle(l, '::before'),
          n = document.createElement('span'),
          g = document.createElement('span');
        n.className = 'number';
        n.textContent = l.dataset.line ?? '';
        n.style.cssText = `display:inline-block;width:${p.width};margin-inline-start:${p.marginInlineStart};margin-inline-end:${p.marginInlineEnd};color:var(--bulma-code-block-line-number-color);text-align:end;white-space:pre;font-style:normal`;
        g.className = 'gutter';
        g.style.cssText = `position:absolute;top:0;bottom:0;left:${s.backgroundPositionX};width:1px;box-sizing:border-box;border-left:1px solid var(--bulma-code-block-gutter-border-color)`;
        l.style.position = 'relative';
        l.style.backgroundImage = 'none';
        l.setAttribute('data-kit-np', '');
        l.prepend(n);
        l.append(g);
      }
  }
};
const SVG = 'http://www.w3.org/2000/svg';
/** Figma has no svg patterns: a hatched cell gets its lines, and a wave its tiles. */
const unpattern = (h: HTMLElement) => {
  for (const e of h.querySelectorAll<SVGRectElement>('svg rect')) {
    const u = e.getAttribute('fill')?.match(/^url\(#(.+)\)$/),
      pat =
        u &&
        e.ownerSVGElement!.querySelector<SVGPatternElement>(
          `pattern[id="${u[1]}"]`
        );
    if (!pat) continue;
    const { x, y, width: w, height: ht } = e.getBBox(),
      line = pat.querySelector('line'),
      p = document.createElementNS(SVG, 'path');
    let d = '',
      ink = line;
    if (line)
      for (let i = Math.floor((x + y) / 8.485); ; i++) {
        const m = (6 * i + 0.5) * Math.SQRT2;
        if (m > x + w + y + ht) break;
        if (m < x + y) continue;
        const a = Math.max(x, m - y - ht),
          b = Math.min(x + w, m - y);
        if (b > a)
          d += `M${a.toFixed(1)},${(m - a).toFixed(1)}L${b.toFixed(1)},${(m - b).toFixed(1)}`;
      }
    else {
      ink = pat.querySelector('path') as any;
      const t = pat.height.baseVal.value,
        q = ink!.getAttribute('d')!;
      for (let i = 0; i < Math.round(ht / t); i++)
        d += q.replace(
          /([A-Z])([^A-Z]*)/g,
          (_, c, v) =>
            c +
            (v.match(/-?[\d.]+/g) ?? [])
              .map((n: string, k: number) => +n + (k % 2 ? y + i * t : x))
              .join(' ')
        );
    }
    p.setAttribute('d', d);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', getComputedStyle(ink!).stroke);
    p.setAttribute(
      'stroke-width',
      line ? '1' : (ink!.getAttribute('stroke-width') ?? '1')
    );
    e.before(p);
    e.setAttribute('fill', 'none');
  }
  h.querySelectorAll('svg pattern').forEach(e => {
    const d = e.closest('defs');
    e.remove();
    if (d && !d.children.length) d.remove();
  });
};
/** A first letter as tall as two or three lines, which float beside it: a row of the letter and those lines, and the other lines under it. */
const dropCap = (h: HTMLElement) => {
  for (const p of h.querySelectorAll('p')) {
    const f = getComputedStyle(p, '::first-letter'),
      t = p.firstChild;
    if (f.float !== 'left' || t?.nodeType !== 3 || p.childNodes.length > 1)
      continue;
    const s = getComputedStyle(p),
      at = (i: number) => {
        const r = document.createRange();
        r.setStart(t, i);
        r.setEnd(t, i + 1);
        return r.getBoundingClientRect();
      },
      text = t.nodeValue!,
      box = p.getBoundingClientRect(),
      cap = at(0),
      x = at(1).left,
      lh = parseFloat(s.lineHeight);
    let cut = 1,
      lines = 1,
      top = at(1).top;
    for (const m of text.slice(1).matchAll(/\S+/g)) {
      const r = at(m.index + 1);
      if (r.top > top + lh / 2) {
        if (r.left < box.left + 2) {
          cut = m.index + 1;
          break;
        }
        top = r.top;
        lines++;
      }
    }
    const all = document.createElement('p'),
      row = document.createElement('div'),
      big = document.createElement('span'),
      one = document.createElement('div'),
      two = document.createElement('div'); // still a paragraph, so the style sheet's first-of-type holds
    all.dataset.kitName = 'paragraph';
    row.dataset.kitName = 'first lines';
    all.style.cssText = `display:flex;flex-direction:column;margin-bottom:${s.marginBottom}`;
    row.style.cssText = `display:flex;position:relative;min-height:${lines * lh}px;padding-left:${x - box.left}px`;
    big.textContent = text[0];
    big.style.cssText = `position:absolute;left:0;top:0;width:${x - box.left}px;font:${f.fontWeight} ${f.fontSize}/${2 * (cap.top - box.top) + cap.height}px ${f.fontFamily};color:${f.color}`;
    for (const q of [one, two]) {
      q.style.cssText = `margin:0;font-size:${s.fontSize};line-height:${s.lineHeight};color:${s.color}`;
    }
    one.style.flex = '1 1 0';
    one.textContent = text.slice(1, cut).trim();
    two.textContent = text.slice(cut);
    row.append(big, one);
    all.append(row, two);
    p.replaceWith(all);
  }
};
/** Plain code brings its own padding, because the code slot of a CodeBlock has none. */
const tidy = (h: HTMLElement) => {
  for (const q of h.querySelectorAll('q')) {
    q.prepend('\u201c');
    q.append('\u201d');
  }
  if (h.querySelector('q')) {
    const s = document.createElement('style');
    s.textContent = 'q::before,q::after{content:none!important}';
    document.head.append(s);
  } /* quote marks are pseudo-elements */
  for (const r of h.querySelectorAll<HTMLElement>('.channel-list-row')) {
    const k = [...r.children].filter(
      e => getComputedStyle(e).position !== 'absolute'
    ) as HTMLElement[];
    if (
      k.length !== 2 ||
      k[1].getBoundingClientRect().left < k[0].getBoundingClientRect().right
    )
      continue;
    r.style.display = 'flex';
    k[0].style.flex = '1 1 0';
  } // a grid whose first column takes the room
  for (const v of h.querySelectorAll<HTMLElement>('.message-feed-voice'))
    v.style.lineHeight = '26px'; // 26.1 in the browser, which Figma rounds up to 27 for each entry
  // two lines drawn by ::before and ::after that share a row: as elements they get half of it each
  for (const c of h.querySelectorAll<HTMLElement>('.league-standings-cut')) {
    const line = () => {
      const b = document.createElement('span');
      b.dataset.kitName = 'line';
      b.style.cssText =
        'flex:1 1 0;height:2px;border-top:2px dashed hsla(var(--bulma-primary-h),var(--bulma-primary-s),var(--bulma-primary-on-scheme-l),.6)';
      return b;
    };
    c.prepend(line());
    c.append(line());
    const s = document.createElement('style');
    s.textContent =
      '.league-standings-cut::before,.league-standings-cut::after{content:none!important}';
    document.head.append(s);
  }
  // the slides of a carousel that are out of view paint over the one in view once their pictures are not cut off
  for (const c of h.querySelectorAll<HTMLElement>('.carousel-item'))
    if (c.querySelector('svg')) c.style.overflow = 'hidden';
  // radios in a grid of their own get a box around them when the kit's Radios is tried: it takes the whole width of that grid
  for (const c of h.querySelectorAll<HTMLElement>('.radios,.checkboxes'))
    if (/grid/.test(getComputedStyle(c).display)) c.dataset.grid = '';
  if (h.querySelector('[data-grid]')) {
    const s = document.createElement('style');
    s.textContent = '[data-grid]>[data-kit-name=children]{grid-column:1/-1}';
    document.head.append(s);
  }
  for (const c of h.querySelectorAll<HTMLElement>('*')) {
    const s = getComputedStyle(c);
    if (
      !/^(inline-)?flex$/.test(s.display) ||
      !/^row/.test(s.flexDirection) ||
      s.flexWrap !== 'nowrap' ||
      c.closest('svg')
    )
      continue;
    const kids = [...c.children].filter(
      e =>
        !/absolute|fixed/.test(getComputedStyle(e).position) &&
        e.getBoundingClientRect().width > 1
    ) as HTMLElement[];
    if (
      kids.length < 2 ||
      kids.some(e => parseFloat(getComputedStyle(e).flexGrow) > 0)
    )
      continue;
    const e = kids[kids.length - 1],
      r = e.getBoundingClientRect(),
      box = c.getBoundingClientRect();
    if (
      Math.abs(
        box.right -
          parseFloat(s.paddingRight) -
          parseFloat(s.borderRightWidth) -
          r.right
      ) > 0.6 ||
      e.style.width ||
      ![...e.querySelectorAll('p')].some(
        p =>
          p.getBoundingClientRect().height >
          parseFloat(getComputedStyle(p).lineHeight) * 1.5
      )
    )
      continue;
    e.style.flexGrow = '1';
    if (Math.abs(e.getBoundingClientRect().width - r.width) > 0.6)
      e.style.flexGrow = '';
    else if (w.__kitDebug)
      console.log('MISFIT MOVED grows ' + (e.textContent ?? '').slice(0, 60));
  } // words that were squeezed to the room that is left take all of it
  for (const c of h.querySelectorAll<HTMLElement>(
    '.device-frame-screen .button.is-fullwidth'
  )) {
    c.style.width = c.offsetWidth + 'px';
    c.style.flexShrink = '0';
    const u = c.parentElement!;
    u.style.setProperty(
      'padding-right',
      Math.max(0, parseFloat(getComputedStyle(u).paddingRight) - 2) + 'px',
      'important'
    );
  } // a part that fills its row comes out too narrow when Figma scales the phone
  if (h.querySelector('.field')) {
    const q = document.createElement('style');
    q.textContent = '.field>.field[data-kit-name=children]{margin:0!important}';
    document.head.append(q);
  } // the box that the kit's field puts around its parts repeats its margin helpers in the picture
  // a caption that only screen readers see still takes its padding: the room moves to the box around the table
  for (const c of h.querySelectorAll<HTMLElement>('caption')) {
    const t = c.parentElement!,
      w = t.parentElement!,
      high = c.getBoundingClientRect().height;
    if (
      !high ||
      [...c.childNodes].some(
        q =>
          !(q instanceof HTMLElement) || q.getBoundingClientRect().width > 1.5
      )
    )
      continue;
    c.style.display = 'none';
    w.style.paddingTop = `${parseFloat(getComputedStyle(w).paddingTop) + high}px`;
  }
  numbered(h);
  unpattern(h);
  dropCap(h);
  for (const c of h.querySelectorAll<HTMLElement>('.code-block-code')) {
    if (c.querySelector('.code-block-line')) continue;
    const b = document.createElement('span');
    b.style.cssText = `display:block;padding-inline:${getComputedStyle(c).paddingLeft}`;
    b.dataset.kitName = 'code';
    b.append(...c.childNodes);
    c.append(b);
    c.style.paddingInline = '0';
  }
  // an empty progress bar paints its track in a part of its own, which the kit takes for a bar without a track
  for (const c of h.querySelectorAll<HTMLProgressElement>(
    'progress[value="0"]'
  ))
    c.style.backgroundColor = 'var(--bulma-progress-bar-background-color)';
  // code among words has room at its sides, which a text in Figma does not have: a space of that font is as wide
  for (const c of h.querySelectorAll<HTMLElement>('code')) {
    const s = getComputedStyle(c),
      up = c.parentElement!;
    if (
      s.display !== 'inline' ||
      c.children.length ||
      /, 0\)$/.test(s.backgroundColor) ||
      c.closest('.markdown,pre,.code-block') ||
      ![...up.childNodes].some(q => q.nodeType === 3 && q.nodeValue!.trim())
    )
      continue;
    c.textContent = `\u00a0${c.textContent}\u00a0`;
    c.style.setProperty('padding-inline', '0', 'important');
    c.dataset.kitMark = '';
  }
  // a marked line in a code block: its box lies under the lines only inside a box of their own
  for (const c of h.querySelectorAll<HTMLElement>('.code-block-code')) {
    if (!c.querySelector('mark')) continue;
    const b = document.createElement('span');
    b.style.cssText = 'display:block;position:relative';
    b.dataset.kitName = 'lines';
    b.append(...c.childNodes);
    c.append(b);
  }
  // Figma has no color behind a few words of a text, so a box of that color goes under them
  for (const c of h.querySelectorAll<HTMLElement>('mark,[data-kit-mark]')) {
    const up = c.parentElement!;
    if (up.matches('[data-kit-name=marked]')) continue;
    let box: HTMLElement = up;
    while (getComputedStyle(box).display === 'inline') box = box.parentElement!;
    const r = c.getBoundingClientRect(),
      q = box.getBoundingClientRect();
    const b = document.createElement(c.tagName);
    b.dataset.kitName = 'highlight';
    if (getComputedStyle(box).position === 'static')
      box.style.position = 'relative';
    box.style.isolation = 'isolate';
    b.style.cssText = `position:absolute;z-index:-1;left:${r.left - q.left}px;top:${r.top - q.top}px;width:${r.width}px;height:${r.height}px;padding:0;margin:0`;
    for (const a of ['borderRadius', 'backgroundColor'] as const)
      b.style[a] = getComputedStyle(c)[a];
    b.style.backgroundColor = '';
    b.className = c.className;
    const w = document.createElement('span');
    w.dataset.kitName = 'marked';
    c.before(w);
    w.append(c);
    c.style.setProperty('background', 'none', 'important');
    c.style.setProperty('box-shadow', 'none', 'important');
    const last = box.lastElementChild as HTMLElement,
      m = getComputedStyle(last).marginBottom;
    box.append(b);
    if (getComputedStyle(last).marginBottom !== m)
      last.style.setProperty('margin-bottom', m, 'important');
  }
  // centered parts in a column that is only as wide as its words: with a width of its own, what is in it can be centered
  for (const c of h.querySelectorAll<HTMLElement>('.empty-state')) {
    const r = c.getBoundingClientRect();
    const p = getComputedStyle(c.parentElement!),
      room =
        c.parentElement!.clientWidth -
        parseFloat(p.paddingLeft) -
        parseFloat(p.paddingRight);
    if (r.width < room - 2 && getComputedStyle(c).display === 'flex') {
      c.style.setProperty('width', '100%', 'important');
      c.style.setProperty(
        'max-width',
        `${p.display === 'flex' && p.justifyContent === 'center' ? room : r.width + 0.5}px`,
        'important'
      );
      c.style.setProperty('flex', '0 1 auto', 'important');
    }
  }
  // a start that is centered between the brand and the end: three auto margins share the room, and Figma would share it in two
  for (const c of h.querySelectorAll<HTMLElement>('.navbar-start')) {
    const at =
      c.getBoundingClientRect().left -
      c.parentElement!.getBoundingClientRect().left;
    if (at < 1 || getComputedStyle(c.parentElement!).display !== 'flex')
      continue;
    const b = document.createElement('div');
    b.style.cssText = `flex:none;width:${at}px;height:1px`;
    b.dataset.kitName = 'space';
    c.before(b);
    c.style.setProperty('margin-left', '0', 'important');
  }
  // a row of columns reaches out over its own padding with negative margins, which Figma does not have: the padding gives way instead
  const inner = (c: Element) => {
      const e = c.firstElementChild!;
      return (
        e.getBoundingClientRect().top +
        parseFloat(getComputedStyle(e).paddingTop)
      );
    },
    sets = [...h.querySelectorAll<HTMLElement>('.columns')].filter(
      c => c.firstElementChild
    ),
    was = sets.map(inner);
  for (const c of h.querySelectorAll<HTMLElement>('.columns')) {
    const s = getComputedStyle(c),
      up = parseFloat(s.marginTop),
      down = parseFloat(s.marginBottom),
      cols = [...c.children].filter(
        e => e.getBoundingClientRect().width > 0
      ) as HTMLElement[];
    if (s.display !== 'flex' || !cols.length) continue;
    const r = cols.map(e => e.getBoundingClientRect()),
      pad = cols.map(e => [
        parseFloat(getComputedStyle(e).paddingTop),
        parseFloat(getComputedStyle(e).paddingBottom),
      ]),
      plain = cols.every(e =>
        /, 0\)$/.test(getComputedStyle(e).backgroundColor)
      ),
      top = Math.min(...r.map(q => q.top)),
      end = Math.max(...r.map(q => q.bottom)),
      set = (e: HTMLElement, k: string, v: number) =>
        e.style.setProperty(k, `${v}px`, 'important');
    const mid =
        s.alignItems === 'center' &&
        Math.max(...r.map(q => q.top)) < Math.min(...r.map(q => q.bottom)),
      first = cols.map((_, i) => i).filter(i => mid || r[i].top - top < 1),
      last = cols.map((_, i) => i).filter(i => mid || end - r[i].bottom < 1); // centered columns all give way, or the next tallest would set the height
    const left = parseFloat(s.marginLeft),
      right = parseFloat(s.marginRight),
      box = getComputedStyle(c.parentElement!); // in a row the same at the sides; elsewhere centering does it
    if (
      left < 0 &&
      plain &&
      /flex/.test(box.display) &&
      /^row/.test(box.flexDirection)
    ) {
      const lines = [...new Set(r.map(q => Math.round(q.top)))].map(t =>
        cols.map((_, i) => i).filter(i => Math.round(r[i].top) === t)
      );
      const wide = c.getBoundingClientRect(),
        W = cols.map((_, i) => r[i].width),
        L = cols.map(e => parseFloat(getComputedStyle(e).paddingLeft)),
        R = cols.map(e => parseFloat(getComputedStyle(e).paddingRight));
      for (const l of lines) {
        const a = l[0],
          z = l[l.length - 1];
        W[a] += left;
        set(cols[a], 'padding-left', L[a] + left);
        if (wide.right - r[z].right < 1) {
          W[z] += right;
          set(cols[z], 'padding-right', R[z] + right);
        }
      }
      set(c, 'margin-left', 0);
      set(c, 'margin-right', 0);
      cols.forEach((e, i) => {
        e.style.setProperty('flex', `0 0 ${W[i]}px`, 'important');
        e.style.setProperty('width', 'auto', 'important');
      });
    }
    if (up < 0 && plain && first.every(i => pad[i][0] >= -up - 0.1)) {
      set(c, 'margin-top', 0);
      first.forEach(i => set(cols[i], 'padding-top', pad[i][0] + up));
    }
    if (
      up < 0 &&
      down >= 0 &&
      plain &&
      s.alignItems === 'center' &&
      last.every(i => pad[i][1] >= -up - 0.1)
    ) {
      set(c, 'margin-bottom', down - up);
      last.forEach(i => set(cols[i], 'padding-bottom', pad[i][1] + up));
    } // the same below, so that centered columns stay where they are
    if (down < 0 && plain && last.every(i => pad[i][1] >= -down - 0.1)) {
      set(c, 'margin-bottom', 0);
      last.forEach(i => set(cols[i], 'padding-bottom', pad[i][1] + down));
    }
  }
  sets.forEach((c, i) => {
    const d = was[i] - inner(c);
    if (d > 0.5)
      c.style.setProperty(
        'padding-top',
        `${parseFloat(getComputedStyle(c).paddingTop) + d}px`,
        'important'
      );
  }); // two negative margins that met counted once
  // parts that grow on several lines
  for (const c of h.querySelectorAll<HTMLElement>('*')) {
    const s = getComputedStyle(c);
    if (
      !/flex/.test(s.display) ||
      !/^row/.test(s.flexDirection) ||
      c.closest('svg')
    )
      continue;
    const kids = [...c.children].filter(
      e =>
        e instanceof HTMLElement &&
        parseFloat(getComputedStyle(e).flexGrow) > 0 &&
        e.getBoundingClientRect().width > 1
    ) as HTMLElement[];
    if (kids.length < 2) continue;
    const w = kids.map(e => e.getBoundingClientRect());
    if (
      s.flexWrap === 'wrap' &&
      !c.matches('.columns') &&
      w.some(q => q.top - w[0].top > w[0].height - 1)
    ) {
      kids.forEach((e, i) => {
        e.style.setProperty('flex', `0 0 ${w[i].width - 0.1}px`, 'important');
        e.style.setProperty('width', `${w[i].width - 0.1}px`, 'important');
      });
      continue;
    } // on several lines each keeps its width, or Figma would put them on one
  }
};
type Screen = NonNullable<KitSpec['screens']>[number];
/** In a trial run: says where tidy() moved something, since the browser's picture is taken after it. */
const kept = (h: HTMLElement) => {
  if (!w.__kitDebug) {
    tidy(h);
    return;
  }
  const all = [...h.querySelectorAll<HTMLElement>('*')].filter(
      e => !e.closest('svg') && !e.matches('br,option,mark')
    ),
    at = (e: Element) => {
      const r = e.getBoundingClientRect(),
        s = getComputedStyle(e);
      return [
        r.left + parseFloat(s.paddingLeft),
        r.top + parseFloat(s.paddingTop),
        r.right - parseFloat(s.paddingRight),
        r.bottom - parseFloat(s.paddingBottom),
      ];
    };
  const a = all.map(at);
  tidy(h);
  let n = 0;
  all.forEach((e, i) => {
    const b = at(e),
      d = Math.max(
        Math.abs(b[0] - a[i][0]),
        Math.abs(b[1] - a[i][1]),
        e.children.length ? 0 : Math.abs(b[2] - a[i][2]),
        e.children.length ? 0 : Math.abs(b[3] - a[i][3])
      );
    if (
      d > 0.7 &&
      !e.matches('.columns,.code-block-code,.empty-state') &&
      n++ < 6
    )
      console.log(
        `MISFIT MOVED ${d.toFixed(1)} ${e.tagName}.${e.className} "${e.textContent?.slice(0, 30)}"`
      );
  });
};
export const screen = (
  name: string,
  render: () => ReactNode,
  more: Partial<Screen> = {}
): Screen => ({
  name,
  width: 1280,
  fluid: true,
  render,
  ...more,
  act: async (h, v) => {
    check();
    await more.act?.(h, v);
    kept(h);
    w.__names();
  },
});
type Act = NonNullable<Screen['act']>;
/** A visitor's words in place of a demo's own, which often tell about the block. A key is a whole text, a part of one, or an icon's class (`fa-a,fa-b` for the first and the next ones). `a|b` is either of two, where light and dark differ. One that is nowhere stops the run, so a demo that changes gets noticed. */
export const say =
  (words: Record<string, string>, first?: Act): Act =>
  async (h, v) => {
    await first?.(h, v);
    h.normalize();
    const texts: Text[] = [],
      all = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    while (all.nextNode()) texts.push(all.currentNode as Text);
    const hints = [...h.querySelectorAll<HTMLInputElement>('[placeholder]')];
    for (const [from, to] of Object.entries(words)) {
      if (/^fa-/.test(from)) {
        const e = from
          .split('|')
          .flatMap(c => [...h.getElementsByClassName(c)]);
        e.forEach((i, n) =>
          i.classList.replace(
            from.split('|').find(c => i.classList.contains(c))!,
            to.split(',')[n] ?? to.split(',').pop()!
          )
        );
        if (!e.length) throw new Error(`no icon ${from}`);
        continue;
      }
      const any = from.split('|'),
        whole = texts.filter(t => any.includes(t.data.trim())),
        hit = whole.length
          ? whole
          : texts.filter(t => any.some(q => t.data.includes(q))),
        hint = hints.filter(i => i.placeholder === from);
      if (!hit.length && !hint.length)
        throw new Error(`nowhere on the screen: ${from}`);
      for (const t of hit)
        t.data = t.data.replace(
          any.find(q => t.data.includes(q))!,
          () => to
        );
      for (const i of hint) i.placeholder = to;
    }
  };
/** Takes out the part around a text that only the demo needs, such as its test numbers. */
export const drop = (h: Element, text: string, up: string) => {
  const e = [...h.querySelectorAll('*')].find(
    q => q.textContent!.trim() === text && q.closest(up)
  );
  if (!e) throw new Error(`nothing to take out: ${text}`);
  e.closest(up)!.remove();
};
/** A picture drawn for the templates, in the place of an element. */
export const picture = async (
  at: Element | null,
  name: string,
  alt: string,
  style = 'width:100%;height:100%;object-fit:cover'
) => {
  const i = document.createElement('img');
  i.src = `/img/scenes/${name}.jpg`;
  i.alt = alt;
  i.style.cssText = 'display:block;' + style;
  at!.replaceWith(i);
  await i.decode();
};
