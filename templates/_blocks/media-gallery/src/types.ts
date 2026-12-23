import type { ReactNode } from 'react';

export interface MediaItem {
  /**
   * What the picture shows. It names the picture's thumbnail, and the
   * viewer reads it out.
   */
  alt: string;
  /** The picture as the page draws it: a scene, or an Image. */
  picture: ReactNode;
  /** The thumbnail's own drawing, such as a closer crop. Left out, it's `picture`. */
  thumb?: ReactNode;
  /**
   * The address of the image the viewer shows. Left out, the viewer shows
   * `picture` itself, which then has to be one `<svg>` that carries its own
   * colors, as a scene is (`pictureUrl`).
   */
  src?: string;
  /** A line under the picture in the viewer. */
  caption?: ReactNode;
}
