// INTERNAL: deliberately not exported from src/index.ts.
import { useCallback, useRef } from 'react';
import { useClientLayoutEffect } from './useClientLayoutEffect';
import { whenFontsLoad } from './whenFontsLoad';

// What decides how tall the textarea's text wraps to, read from it and
// written on the copy that measures it.
const COPIED = [
  'box-sizing',
  'width',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'font-variant',
  'font-stretch',
  'font-kerning',
  'font-feature-settings',
  'font-variation-settings',
  'letter-spacing',
  'word-spacing',
  'line-height',
  'text-indent',
  'text-transform',
  'text-rendering',
  'tab-size',
  'white-space',
  'word-break',
  'overflow-wrap',
  'hyphens',
  'direction',
];

// Hidden, out of the page's flow, and as short as it goes, so its
// `scrollHeight` is the height of the text it holds.
const MEASURING = {
  position: 'absolute',
  top: '0',
  left: '0',
  visibility: 'hidden',
  'pointer-events': 'none',
  overflow: 'hidden',
  height: '0',
  'min-height': '0',
  'max-height': 'none',
};

// Layout can land a fraction of a pixel past the max height, which shouldn't
// count as overflowing.
const SLACK = 1;

/** Whether the browser sizes the textarea to its content in CSS. */
const sizesInCss = (style: CSSStyleDeclaration) =>
  style.getPropertyValue('field-sizing') === 'content';

const px = (value: string) => parseFloat(value) || 0;

/**
 * Grows a `hasAutoSize` textarea with its content in a browser without
 * `field-sizing: content`. It runs wherever the textarea's computed
 * `field-sizing` isn't `content` at mount, so on a page without bestax's CSS
 * the field still grows, though the bounds are that CSS's to give. Where it
 * is `content` it does nothing more, and adds no listeners.
 *
 * Otherwise it sets the textarea's `height` to the height of its text, or of
 * its placeholder while it's empty, as CSS would, held to the `min-height`
 * and `max-height` it computes, and hides its `overflow-y` below the max. It
 * measures a hidden copy, so the page doesn't jump, when the caller calls the
 * function it returns after a render that changed what sets the height, on
 * `input`, after its form resets, in the frame after its width changes, and
 * when the page's fonts finish loading. A textarea with no box, inside
 * `display: none`, waits until it has one. A value set through the element
 * rather than a prop resizes it at the next of those.
 *
 * It changes only the inline `height` and `overflow-y` it wrote itself, so
 * one the caller sets stays.
 *
 * @function useAutoSizeFallback
 * @param ref - The textarea.
 * @param enabled - Whether the textarea grows with its content at all.
 * @returns A stable function that measures it again, which does nothing
 * while the fallback isn't running.
 */
export function useAutoSizeFallback(
  ref: { readonly current: HTMLTextAreaElement | null },
  enabled: boolean
): () => void {
  // How to measure the textarea again, while the fallback runs.
  const measureRef = useRef<(() => void) | null>(null);

  useClientLayoutEffect(() => {
    const el = ref.current;
    /* istanbul ignore next: the effect only runs once it's mounted */
    if (!el) return;
    if (!enabled || sizesInCss(getComputedStyle(el))) return;
    const doc = el.ownerDocument;
    const view = doc.defaultView!;
    const copy = doc.createElement('textarea');
    copy.setAttribute('aria-hidden', 'true');
    copy.tabIndex = -1;
    doc.body.appendChild(copy);

    // The inline values it last wrote, as the element reads them back, so
    // it changes neither a value the caller sets nor one React writes.
    let wroteHeight: string | null = null;
    let wroteOverflow: string | null = null;
    const clear = () => {
      if (el.style.height === wroteHeight) el.style.height = '';
      if (el.style.overflowY === wroteOverflow) el.style.overflowY = '';
      wroteHeight = wroteOverflow = null;
    };
    const measure = () => {
      // No box to size, inside `display: none`: a width change measures it
      // once it has one.
      if (!el.offsetWidth) return;
      const style = getComputedStyle(el);
      // A stylesheet that loaded after mount sizes it now, and an inline
      // height would turn that off.
      if (sizesInCss(style)) return clear();
      for (const name of COPIED) {
        copy.style.setProperty(name, style.getPropertyValue(name));
      }
      for (const [name, value] of Object.entries(MEASURING)) {
        copy.style.setProperty(name, value);
      }
      // Held to the field's width, which a page's own `min-width` or
      // `max-width` for every textarea would change.
      copy.style.minWidth = copy.style.maxWidth = style.width;
      copy.value = el.value || el.placeholder;
      // `scrollHeight` holds the text and the padding. Under `border-box`,
      // as Bulma sizes it, the height holds the border too, and under
      // `content-box` neither.
      const content =
        style.boxSizing === 'border-box'
          ? copy.scrollHeight +
            px(style.borderTopWidth) +
            px(style.borderBottomWidth)
          : copy.scrollHeight - px(style.paddingTop) - px(style.paddingBottom);
      // `none` sets no max, so it never scrolls.
      const max = parseFloat(style.maxHeight) || Infinity;
      // The min wins over a smaller max, as it does in CSS.
      const height = Math.max(Math.min(content, max), px(style.minHeight));
      el.style.height = `${height}px`;
      wroteHeight = el.style.height;
      // Hidden below the max, so no scrollbar shows as it grows, and the
      // stylesheet's at it, so the rest scrolls.
      if (el.style.overflowY === '' || el.style.overflowY === wroteOverflow) {
        el.style.overflowY = content - max > SLACK ? '' : 'hidden';
        wroteOverflow = el.style.overflowY;
      }
    };
    measureRef.current = measure;

    // A controlled field that refuses the edit gets its value back at the
    // end of React's handler, before a microtask runs, and renders nothing,
    // so it's measured again then.
    let live = true;
    const onInput = () => {
      measure();
      queueMicrotask(() => {
        if (live) measure();
      });
    };
    el.addEventListener('input', onInput);
    // Measures in the next frame, once, however often it's asked before then.
    let frame = 0;
    const schedule = () => {
      view.cancelAnimationFrame(frame);
      frame = view.requestAnimationFrame(measure);
    };
    // A form resets its fields after its `reset` event, which doesn't leave
    // a shadow root, so this listens on the textarea's own root and measures
    // once they have.
    const root = el.getRootNode();
    const onReset = (event: Event) => {
      if (event.target === el.form) schedule();
    };
    root.addEventListener('reset', onReset, true);
    const unfont = whenFontsLoad(doc, measure);
    // Its own height changes as it measures, so only a new width, which
    // rewraps the text, measures it again. That's in the next frame, since
    // resizing the field inside the observer's callback would make it report
    // a loop.
    let width = el.offsetWidth;
    const resizes =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            if (el.offsetWidth === width) return;
            width = el.offsetWidth;
            schedule();
          });
    resizes?.observe(el);

    return () => {
      live = false;
      measureRef.current = null;
      el.removeEventListener('input', onInput);
      root.removeEventListener('reset', onReset, true);
      view.cancelAnimationFrame(frame);
      unfont();
      resizes?.disconnect();
      copy.remove();
      clear();
    };
  }, [enabled, ref]);

  return useCallback(() => measureRef.current?.(), []);
}
