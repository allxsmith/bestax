import type { ReactNode } from 'react';
import { Block } from '@allxsmith/bestax-bulma';

interface PictureProps {
  /** The width it stops growing at, that of the original's picture. */
  maxWidth: number;
  children: ReactNode;
}

/**
 * The box each section's scene sits in: centered, at most the width of the
 * original's picture, with its corners rounded, since a scene fills its box.
 */
function Picture({ maxWidth, children }: PictureProps) {
  return (
    <Block
      className="rent-picture"
      mx="auto"
      radius="large"
      overflow="hidden"
      style={{ maxWidth }}
    >
      {children}
    </Block>
  );
}

export default Picture;
