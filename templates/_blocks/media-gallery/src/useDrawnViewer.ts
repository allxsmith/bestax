/**
 * A Lightbox for pictures a page draws. The Lightbox shows an image by its
 * address, so each drawn picture becomes a file as the viewer opens
 * (`pictureUrl`), and shows the picture as it is then. The files stay in
 * memory until the next opening replaces them or the page lets go of them.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { LightboxItem } from '@allxsmith/bestax-bulma';
import { pictureUrl } from './pictureUrl';
import type { MediaItem } from './types';

/**
 * `openAt(index)` draws the pictures and opens on that one, and `viewer` is
 * what the Lightbox takes: `<Lightbox {...viewer} ariaLabel="Photos" />`.
 * Focus the button that opens it first, since Safari leaves a clicked one
 * without the focus, which the viewer gives back to whatever had it.
 */
export function useDrawnViewer(
  items: MediaItem[],
  {
    value,
    onChange,
  }: {
    /** The index of the picture on show (controlled). */
    value?: number;
    /** Called with the new index when the viewer changes the picture. */
    onChange?: (value: number) => void;
  } = {}
) {
  const [own, setOwn] = useState(0);
  const index = value ?? own;
  const show = (next: number) => {
    setOwn(next);
    if (next !== index) onChange?.(next);
  };

  const [drawn, setDrawn] = useState<LightboxItem[]>([]);
  const [open, setOpen] = useState(false);
  const filesRef = useRef<string[]>([]);
  const drawingRef = useRef(false);
  const mountedRef = useRef(true);
  const release = useCallback(() => {
    filesRef.current.forEach(file => URL.revokeObjectURL(file));
    filesRef.current = [];
  }, []);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      release();
    };
  }, [release]);

  const openAt = async (at: number) => {
    if (drawingRef.current) return;
    drawingRef.current = true;
    const made = await Promise.all(
      items.map(async ({ src, picture, alt, caption }) => {
        if (src !== undefined) return { src, alt, caption, file: false };
        // A picture that can't be drawn shows as an image that didn't
        // load, and the rest of the viewer still opens.
        const file = await pictureUrl(picture).catch(() => '');
        return { src: file, alt, caption, file: file !== '' };
      })
    );
    drawingRef.current = false;
    release();
    filesRef.current = made.filter(({ file }) => file).map(({ src }) => src);
    if (!mountedRef.current) return release();
    setDrawn(made.map(({ src, alt, caption }) => ({ src, alt, caption })));
    show(at);
    setOpen(true);
  };

  return {
    openAt,
    viewer: {
      items: drawn,
      open,
      onOpenChange: setOpen,
      value: index,
      onChange: show,
    },
  };
}
