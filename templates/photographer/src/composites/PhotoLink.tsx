import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import { Block, Link } from '@allxsmith/bestax-bulma';
import type { Drawing } from '../content';
import { PhotoBox } from './PhotoArt';

/** A photograph that leads somewhere, with its words at its darkened foot. */
export function PhotoLink({
  to,
  drawing,
  shape,
  children,
}: {
  to: string;
  drawing: Drawing;
  shape: 'portrait' | 'strip';
  children: ReactNode;
}) {
  return (
    <Link
      as={RouterLink}
      to={to}
      display="block"
      relative
      radius="normal"
      overflow="hidden"
      textColor="white"
    >
      <PhotoBox drawing={drawing} shape={shape} isSharp isDecorative />
      <Block
        className="scrim"
        overlay
        display="flex"
        flexDirection="column"
        justifyContent="flex-end"
        p="4"
        mb="0"
      >
        {children}
      </Block>
    </Link>
  );
}
