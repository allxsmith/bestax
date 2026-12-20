// INTERNAL: deliberately not exported from src/index.ts.

/**
 * Calls `onLoad` once the fonts the document is loading now, or starts
 * loading later, are ready, and returns the function that stops it. It waits
 * on `ready` rather than listening for `loadingdone`, which not every browser
 * fires for a stylesheet's font, and waits on each `ready` once, since a load
 * that is under way already also fires `loading` as it starts. Where the Font
 * Loading API is missing it does nothing.
 *
 * A web font that loads after an element was measured can widen or narrow its
 * text without resizing the element, which no ResizeObserver reports, so
 * whatever measures text calls this to measure again.
 *
 * @function whenFontsLoad
 * @param doc - The document whose fonts to wait on.
 * @param onLoad - Called each time a load finishes.
 * @returns The function that stops it.
 */
export function whenFontsLoad(doc: Document, onLoad: () => void): () => void {
  const fonts: FontFaceSet | undefined = doc.fonts;
  if (!fonts) return () => {};
  // Cleared on stop, so a load still pending holds no element.
  let callback: (() => void) | null = onLoad;
  let waitingOn: Promise<FontFaceSet> | undefined;
  const wait = () => {
    if (fonts.ready === waitingOn) return;
    waitingOn = fonts.ready;
    waitingOn.then(() => callback?.());
  };
  if (fonts.status === 'loading') wait();
  fonts.addEventListener('loading', wait);
  return () => {
    callback = null;
    fonts.removeEventListener('loading', wait);
  };
}
