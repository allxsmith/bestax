import type { ReactNode } from 'react';
import { Box, Title } from '@allxsmith/bestax-bulma';

/**
 * A white card with a heading, and something small at its end. It can take the
 * focus, for when the button that had it is done and gone.
 */
export function Sheet({
  title,
  aside,
  className = '',
  id,
  children,
}: {
  title?: string;
  aside?: ReactNode;
  className?: string;
  id?: string;
  children?: ReactNode;
}) {
  return (
    <Box id={id} tabIndex={-1} className={`sheet ${className}`}>
      {title && (
        <div className="sheet-head">
          <Title as="h2">{title}</Title>
          {aside}
        </div>
      )}
      {children}
    </Box>
  );
}
