/**
 * The Lightbox shows an image by its address, and a picture a page draws
 * inline, as a scene is, has none. This writes such a picture out as an SVG
 * file the browser keeps in memory, and gives that file's address.
 */
import type { ReactNode } from 'react';

const SVG = 'http://www.w3.org/2000/svg';

/** The width the file says it has, so the viewer has pixels to zoom into. */
const WIDTH = 1600;

/**
 * The address of `picture` as an SVG file, or `''` for a picture that isn't
 * one `<svg>`, which the viewer then shows as an image that didn't load. The
 * file stands alone, so the picture carries its own colors: a CSS variable
 * or `currentColor` in it reads nothing there. Hand each address to
 * `URL.revokeObjectURL` once the viewer is done with it.
 */
export async function pictureUrl(picture: ReactNode): Promise<string> {
  // Loaded when a viewer first opens, so a page that never opens one never
  // fetches it.
  const { renderToStaticMarkup } = await import('react-dom/server');
  const parsed = new DOMParser().parseFromString(
    renderToStaticMarkup(picture),
    'image/svg+xml'
  );
  const svg =
    parsed.documentElement.localName === 'svg'
      ? parsed.documentElement
      : parsed.querySelector('svg');
  if (!svg || parsed.querySelector('parsererror')) return '';
  // An image sizes itself by the file's own width and height, where the
  // page sized the drawing with CSS.
  const [, , width, height] = (svg.getAttribute('viewBox') ?? '')
    .split(/[\s,]+/)
    .map(Number);
  if (width > 0 && height > 0) {
    svg.setAttribute('width', String(WIDTH));
    svg.setAttribute('height', String(Math.round((WIDTH * height) / width)));
  }
  svg.removeAttribute('style');
  if (!svg.getAttribute('xmlns')) svg.setAttribute('xmlns', SVG);
  return URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(svg)], {
      type: 'image/svg+xml',
    })
  );
}
